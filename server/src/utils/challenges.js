/**
 * Challenge system — daily and weekly challenges.
 * Challenges are seeded at server start for the current day/week.
 * Progress is tracked per user via ChallengeProgress.
 */
const prisma = require('../db');

// Challenge templates (rotated by day of week / week number)
const DAILY_TEMPLATES = [
  { title: 'First Win of the Day',   desc: 'Win any match today',                    metric: 'wins',    goal: 1,  xp: 100, gameType: 'any' },
  { title: 'Card Shark',             desc: 'Win 2 Matatu matches today',              metric: 'wins',    goal: 2,  xp: 200, gameType: 'matatu' },
  { title: 'Dice Master',            desc: 'Win a Ludo match today',                  metric: 'wins',    goal: 1,  xp: 150, gameType: 'ludo' },
  { title: 'Chess Daily',            desc: 'Complete a Chess match today',            metric: 'matches', goal: 1,  xp: 150, gameType: 'chess' },
  { title: 'On Fire',                desc: 'Play 3 matches of any game today',        metric: 'matches', goal: 3,  xp: 100, gameType: 'any' },
  { title: 'Double Down',            desc: 'Win 2 matches in any game today',         metric: 'wins',    goal: 2,  xp: 200, gameType: 'any' },
  { title: 'Ludo Legend',            desc: 'Win 2 Ludo matches today',                metric: 'wins',    goal: 2,  xp: 250, gameType: 'ludo' },
];

const WEEKLY_TEMPLATES = [
  { title: 'Weekly Warrior',         desc: 'Win 10 matches this week',                metric: 'wins',    goal: 10, xp: 500,  gameType: 'any' },
  { title: 'Matatu Champion',        desc: 'Win 5 Matatu matches this week',          metric: 'wins',    goal: 5,  xp: 400,  gameType: 'matatu' },
  { title: 'Chess Grandmaster',      desc: 'Win 3 Chess matches this week',           metric: 'wins',    goal: 3,  xp: 400,  gameType: 'chess' },
  { title: 'Ludo King/Queen',        desc: 'Win 5 Ludo matches this week',            metric: 'wins',    goal: 5,  xp: 400,  gameType: 'ludo' },
];

function getDayOfYear() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now - start) / 86400000);
}

function getWeekOfYear() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  return Math.floor((now - start) / (7 * 86400000));
}

function todayUTC() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function tomorrowUTC() {
  const d = todayUTC();
  d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

function weekStartUTC() {
  const d = todayUTC();
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d;
}

function weekEndUTC() {
  const d = weekStartUTC();
  d.setUTCDate(d.getUTCDate() + 7);
  return d;
}

/**
 * Seed today's daily challenge and this week's weekly challenge.
 * Called at server startup.
 */
async function seedChallenges() {
  const day  = getDayOfYear();
  const week = getWeekOfYear();
  const daily  = DAILY_TEMPLATES[day  % DAILY_TEMPLATES.length];
  const weekly = WEEKLY_TEMPLATES[week % WEEKLY_TEMPLATES.length];

  const today     = todayUTC();
  const tomorrow  = tomorrowUTC();
  const weekStart = weekStartUTC();
  const weekEnd   = weekEndUTC();

  // Upsert daily
  const dailyKey  = `daily-${today.toISOString().slice(0,10)}`;
  const weeklyKey = `weekly-${weekStart.toISOString().slice(0,10)}`;

  for (const [key, tmpl, type, from, until] of [
    [dailyKey,  daily,  'daily',  today,     tomorrow],
    [weeklyKey, weekly, 'weekly', weekStart, weekEnd],
  ]) {
    const existing = await prisma.challenge.findFirst({ where: { title: tmpl.title, validFrom: from } });
    if (!existing) {
      await prisma.challenge.create({
        data: {
          type, gameType: tmpl.gameType,
          title: tmpl.title, description: tmpl.desc,
          xpReward: tmpl.xp, goal: tmpl.goal, metric: tmpl.metric,
          validFrom: from, validUntil: until,
        },
      });
    }
  }
}

/**
 * Update challenge progress after a match.
 * Called from finishGame.
 */
async function updateChallengeProgress(userId, gameType, result) {
  if (!userId || userId.startsWith('guest_') || userId.startsWith('bot_')) return;

  const now = new Date();
  const activeChallenges = await prisma.challenge.findMany({
    where: { validFrom: { lte: now }, validUntil: { gte: now } },
  });

  for (const challenge of activeChallenges) {
    const matchesGame = challenge.gameType === 'any' || challenge.gameType === gameType;
    if (!matchesGame) continue;

    const isProgress =
      (challenge.metric === 'wins'    && result === 'win') ||
      (challenge.metric === 'matches' && (result === 'win' || result === 'loss'));

    if (!isProgress) continue;

    const existing = await prisma.challengeProgress.findUnique({
      where: { userId_challengeId: { userId, challengeId: challenge.id } },
    });

    if (existing?.completed) continue;

    const newProgress = (existing?.progress || 0) + 1;
    const completed   = newProgress >= challenge.goal;

    await prisma.challengeProgress.upsert({
      where: { userId_challengeId: { userId, challengeId: challenge.id } },
      update: { progress: newProgress, completed, completedAt: completed ? now : null },
      create: { userId, challengeId: challenge.id, progress: newProgress, completed, completedAt: completed ? now : null },
    });

    // Award XP on completion
    if (completed && !existing?.completed) {
      await prisma.playerStats.update({
        where: { userId },
        data: { xp: { increment: challenge.xpReward } },
      });
      global._io?.to(`user:${userId}`).emit('challenge:completed', {
        title:   challenge.title,
        xpReward: challenge.xpReward,
      });
    }
  }
}

/**
 * Get active challenges + user progress.
 */
async function getActiveChallenges(userId) {
  const now = new Date();
  const challenges = await prisma.challenge.findMany({
    where: { validFrom: { lte: now }, validUntil: { gte: now } },
    include: {
      progress: { where: { userId } },
    },
    orderBy: { type: 'asc' },
  });

  return challenges.map(c => ({
    id:          c.id,
    type:        c.type,
    gameType:    c.gameType,
    title:       c.title,
    description: c.description,
    xpReward:    c.xpReward,
    goal:        c.goal,
    metric:      c.metric,
    validUntil:  c.validUntil,
    progress:    c.progress[0]?.progress || 0,
    completed:   c.progress[0]?.completed || false,
    completedAt: c.progress[0]?.completedAt || null,
  }));
}

module.exports = { seedChallenges, updateChallengeProgress, getActiveChallenges };
