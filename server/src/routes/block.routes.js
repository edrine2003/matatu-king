const express = require('express');
const prisma = require('../db');
const { requireAuth } = require('../utils/auth');
const { publicUser } = require('../utils/serialize');

const router = express.Router();

// Block a player
router.post('/:targetId', requireAuth, async (req, res) => {
  const targetId = req.params.targetId;
  if (targetId === req.user.id) return res.status(400).json({ error: 'Cannot block yourself' });

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) return res.status(404).json({ error: 'Player not found' });

  await prisma.block.upsert({
    where: { blockerId_blockedId: { blockerId: req.user.id, blockedId: targetId } },
    update: {},
    create: { blockerId: req.user.id, blockedId: targetId },
  });

  // Also remove friendship if exists
  await prisma.friendship.deleteMany({
    where: {
      OR: [
        { senderId: req.user.id, receiverId: targetId },
        { senderId: targetId, receiverId: req.user.id },
      ],
    },
  });

  res.json({ success: true, message: `${target.username} has been blocked` });
});

// Unblock a player
router.delete('/:targetId', requireAuth, async (req, res) => {
  await prisma.block.deleteMany({
    where: { blockerId: req.user.id, blockedId: req.params.targetId },
  });
  res.json({ success: true });
});

// List blocked players
router.get('/', requireAuth, async (req, res) => {
  const blocks = await prisma.block.findMany({
    where: { blockerId: req.user.id },
    include: { blocked: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ blocked: blocks.map(b => publicUser(b.blocked)) });
});

module.exports = router;
