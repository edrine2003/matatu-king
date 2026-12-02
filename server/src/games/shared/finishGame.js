/**
 * Shared finishGame helper used by Ludo and Chess managers.
 * Skips stat/ELO updates for guest players (id starts with "guest_").
 */
const prisma = require('../../db');
const { processMatchResult } = require('../../utils/progression');
const { updateChallengeProgress } = require('../../utils/challenges');

function isGuest(pid) {
  return pid && pid.startsWith('guest_');
}

async function finishGameShared(session, winnerId, reason, {
  winStat,    // e.g. { chessWins: { increment: 1 }, totalWins: { increment: 1 } }
  lossStat,   // e.g. { chessLosses: { increment: 1 }, totalLosses: { increment: 1 } }
  updateElo,  // engine.updateElo function
  gameType,
}) {
  await prisma.match.update({
    where: { id: session.matchId },
    data: { status: 'finished', finishedAt: new Date(), gameState: JSON.stringify(session.state) },
  });

  const realPlayers = session.playerIds.filter(p => !isGuest(p));

  if (winnerId && !isGuest(winnerId)) {
    await prisma.matchPlayer.updateMany({
      where: { matchId: session.matchId, userId: winnerId },
      data: { isWinner: true, rank: 1, score: 1 },
    });
  }
  const loserIds = realPlayers.filter(p => p !== winnerId);
  if (loserIds.length > 0) {
    await prisma.matchPlayer.updateMany({
      where: { matchId: session.matchId, userId: { in: loserIds } },
      data: { isWinner: false, rank: 2, score: 0 },
    });
  }

  for (const pid of realPlayers) {
    const isWinner = pid === winnerId;
    const isDraw = !winnerId;
    if (!isDraw) {
      await prisma.playerStats.update({
        where: { userId: pid },
        data: isWinner ? winStat : lossStat,
      });
    }
  }

  const newRatings = {};
  if (realPlayers.length > 0 && updateElo) {
    const stats = await prisma.playerStats.findMany({ where: { userId: { in: realPlayers } } });
    const ratings = updateElo(
      realPlayers.map(pid => ({ id: pid, rating: stats.find(s => s.userId === pid)?.rating || 1000 })),
      winnerId
    );
    Object.assign(newRatings, ratings);
    for (const [pid, rating] of Object.entries(ratings)) {
      await prisma.playerStats.update({ where: { userId: pid }, data: { rating } });
    }
  }

  await prisma.gameRoom.update({ where: { id: session.roomId }, data: { status: 'finished' } });

  global._io?.to(`room:${session.roomId}`).emit(`${gameType}:gameover`, {
    roomCode: session.roomCode, winnerId, reason, newRatings,
  });

  // Award XP and check achievements for real players
  for (const pid of realPlayers) {
    const result = pid === winnerId ? 'win' : (winnerId === null ? 'draw' : 'loss');
    const rating = newRatings[pid] || 1000;
    const prog = await processMatchResult(pid, result === 'draw' ? 'loss' : result, gameType, rating);
    if (prog && global._io) {
      global._io.to(`user:${pid}`).emit('progression:update', {
        xpGained: prog.xpGained,
        newLevel: prog.newLevel,
        levelUp:  prog.levelUp,
        unlockedAchievements: prog.unlockedAchievements,
      });
    }
    // Update challenge progress
    await updateChallengeProgress(pid, gameType, result === 'draw' ? 'loss' : result);
  }
}

module.exports = { finishGameShared, isGuest };
