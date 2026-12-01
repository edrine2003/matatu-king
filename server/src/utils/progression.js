/**
 * Player Progression System
 * Handles XP, levels, streaks and achievements.
 */
const prisma = require('../db');

// ── XP per action ─────────────────────────────────────────────────
const XP_REWARDS = {
  win:        150,
  loss:        20,
  win_streak:  50,  // bonus per streak milestone (every 3 wins)
};

// ── Level thresholds ──────────────────────────────────────────────
function xpForLevel(level) {
  return level * 500;   // 500, 1000, 1500, ...
}

function computeLevel(totalXp) {
  let level = 1;
  let remaining = totalXp;
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level++;
  }
  return level;
}

// ── Achievement definitions ───────────────────────────────────────
const ACHIEVEMENTS = [
  { key: 'first_win',      name: 'First Blood',       icon: '🩸', xpReward: 100, description: 'Win your very first match' },
  { key: 'win_3',          name: 'On a Roll',          icon: '🎯', xpReward: 150, description: 'Win 3 matches in total' },
  { key: 'win_10',         name: 'Veteran',            icon: '🏅', xpReward: 300, description: 'Win 10 matches in total' },
  { key: 'win_50',         name: 'Champion',           icon: '🏆', xpReward: 500, description: 'Win 50 matches in total' },
  { key: 'streak_3',       name: 'Hat Trick',          icon: '🎩', xpReward: 200, description: 'Win 3 matches in a row' },
  { key: 'streak_5',       name: 'Unstoppable',        icon: '⚡', xpReward: 400, description: 'Win 5 matches in a row' },
  { key: 'matatu_first',   name: 'Matatu Initiate',    icon: '🃏', xpReward: 100, description: 'Win your first Matatu match' },
  { key: 'ludo_first',     name: 'Ludo Initiate',      icon: '🎲', xpReward: 100, description: 'Win your first Ludo match' },
  { key: 'chess_first',    name: 'Chess Initiate',     icon: '♟️', xpReward: 100, description: 'Win your first Chess match' },
  { key: 'all_games',      name: 'Triple Threat',      icon: '🎮', xpReward: 500, description: 'Win at least one match in all three games' },
  { key: 'level_5',        name: 'Rising Star',        icon: '⭐', xpReward: 200, description: 'Reach Level 5' },
  { key: 'level_10',       name: 'Pro Player',         icon: '💎', xpReward: 500, description: 'Reach Level 10' },
  { key: 'rating_1200',    name: 'Skilled',            icon: '📈', xpReward: 300, description: 'Reach 1200 ELO rating' },
  { key: 'rating_1500',    name: 'Expert',             icon: '🔥', xpReward: 600, description: 'Reach 1500 ELO rating' },
];

// Seed achievements table on first run
async function seedAchievements() {
  for (const a of ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { key: a.key },
      update: { name: a.name, description: a.description, icon: a.icon, xpReward: a.xpReward },
      create: a,
    });
  }
}

/**
 * Award XP, update level, check achievements after a match.
 * @param {string} userId
 * @param {'win'|'loss'} result
 * @param {string} gameType  'matatu'|'ludo'|'chess'
 * @param {number} newRating  updated ELO
 * @returns {{ xpGained, newLevel, unlockedAchievements }}
 */
async function processMatchResult(userId, result, gameType, newRating) {
  if (userId.startsWith('guest_') || userId.startsWith('bot_')) return null;

  const stats = await prisma.playerStats.findUnique({
    where: { userId },
    include: { achievements: { include: { achievement: true } } },
  });
  if (!stats) return null;

  const isWin = result === 'win';
  let xpGained = isWin ? XP_REWARDS.win : XP_REWARDS.loss;

  // Streak handling
  const newStreak = isWin ? stats.winStreak + 1 : 0;
  const newBest   = Math.max(stats.bestStreak, newStreak);
  if (isWin && newStreak % 3 === 0) xpGained += XP_REWARDS.win_streak;

  // New totals
  const newXp    = stats.xp + xpGained;
  const newLevel = computeLevel(newXp);
  const levelUp  = newLevel > stats.level;

  await prisma.playerStats.update({
    where: { userId },
    data: { xp: newXp, level: newLevel, winStreak: newStreak, bestStreak: newBest },
  });

  // Check achievements
  const existing = new Set(stats.achievements.map(a => a.achievement.key));
  const toUnlock = [];

  const freshStats = await prisma.playerStats.findUnique({ where: { userId } });
  const checks = [
    { key: 'first_win',    cond: isWin && freshStats.totalWins >= 1 },
    { key: 'win_3',        cond: isWin && freshStats.totalWins >= 3 },
    { key: 'win_10',       cond: isWin && freshStats.totalWins >= 10 },
    { key: 'win_50',       cond: isWin && freshStats.totalWins >= 50 },
    { key: 'streak_3',     cond: newStreak >= 3 },
    { key: 'streak_5',     cond: newStreak >= 5 },
    { key: 'matatu_first', cond: gameType === 'matatu' && isWin && freshStats.matatuWins >= 1 },
    { key: 'ludo_first',   cond: gameType === 'ludo'   && isWin && freshStats.ludoWins   >= 1 },
    { key: 'chess_first',  cond: gameType === 'chess'  && isWin && freshStats.chessWins  >= 1 },
    { key: 'all_games',    cond: freshStats.matatuWins >= 1 && freshStats.ludoWins >= 1 && freshStats.chessWins >= 1 },
    { key: 'level_5',      cond: newLevel >= 5 },
    { key: 'level_10',     cond: newLevel >= 10 },
    { key: 'rating_1200',  cond: newRating >= 1200 },
    { key: 'rating_1500',  cond: newRating >= 1500 },
  ];

  for (const check of checks) {
    if (check.cond && !existing.has(check.key)) {
      const ach = await prisma.achievement.findUnique({ where: { key: check.key } });
      if (ach) {
        await prisma.userAchievement.create({
          data: { userId, achievementId: ach.id },
        });
        // Award achievement XP
        await prisma.playerStats.update({
          where: { userId },
          data: { xp: { increment: ach.xpReward } },
        });
        toUnlock.push(ach);
      }
    }
  }

  return {
    xpGained,
    newLevel,
    levelUp,
    unlockedAchievements: toUnlock,
  };
}

module.exports = { processMatchResult, seedAchievements, computeLevel, xpForLevel, ACHIEVEMENTS };
