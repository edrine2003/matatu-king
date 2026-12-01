const express = require('express');
const prisma = require('../db');
const { requireAuth } = require('../utils/auth');
const { ACHIEVEMENTS } = require('../utils/progression');

const router = express.Router();

// All available achievements + which ones the player has earned
router.get('/', requireAuth, async (req, res) => {
  const earned = await prisma.userAchievement.findMany({
    where: { userId: req.user.id },
    include: { achievement: true },
  });
  const earnedKeys = new Set(earned.map(e => e.achievement.key));

  res.json({
    achievements: ACHIEVEMENTS.map(a => ({
      ...a,
      earned: earnedKeys.has(a.key),
      earnedAt: earned.find(e => e.achievement.key === a.key)?.earnedAt || null,
    })),
  });
});

module.exports = router;
