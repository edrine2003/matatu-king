const express = require('express');
const { z } = require('zod');
const prisma = require('../db');
const { requireAuth } = require('../utils/auth');
const { publicUser } = require('../utils/serialize');

const router = express.Router();

// Get all conversations (grouped by partner)
router.get('/conversations', requireAuth, async (req, res) => {
  const userId = req.user.id;

  // Get latest message per conversation partner
  const sent     = await prisma.directMessage.findMany({ where: { senderId: userId },   include: { receiver: true }, orderBy: { createdAt: 'desc' } });
  const received = await prisma.directMessage.findMany({ where: { receiverId: userId }, include: { sender: true },   orderBy: { createdAt: 'desc' } });

  const convMap = new Map();

  for (const m of [...sent, ...received]) {
    const partnerId = m.senderId === userId ? m.receiverId : m.senderId;
    const partner   = m.senderId === userId ? m.receiver   : m.sender;
    if (!convMap.has(partnerId) || convMap.get(partnerId).lastMessage.createdAt < m.createdAt) {
      convMap.set(partnerId, {
        partner:     publicUser(partner),
        lastMessage: { content: m.content, createdAt: m.createdAt, isMe: m.senderId === userId },
        unread:      0,
      });
    }
  }

  // Count unread per partner
  const unreadGroups = await prisma.directMessage.groupBy({
    by: ['senderId'],
    where: { receiverId: userId, read: false },
    _count: { id: true },
  });
  for (const g of unreadGroups) {
    if (convMap.has(g.senderId)) {
      convMap.get(g.senderId).unread = g._count.id;
    }
  }

  res.json({ conversations: Array.from(convMap.values()).sort((a, b) =>
    new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt)
  )});
});

// Get messages with a specific user
router.get('/:partnerId', requireAuth, async (req, res) => {
  const userId    = req.user.id;
  const partnerId = req.params.partnerId;

  // Check if requester has been blocked by partner
  const blocked = await prisma.block.findFirst({
    where: { blockerId: partnerId, blockedId: userId },
  });
  if (blocked) return res.status(403).json({ error: 'You cannot message this player' });

  const messages = await prisma.directMessage.findMany({
    where: {
      OR: [
        { senderId: userId, receiverId: partnerId },
        { senderId: partnerId, receiverId: userId },
      ],
    },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });

  // Mark all received messages as read
  await prisma.directMessage.updateMany({
    where: { senderId: partnerId, receiverId: userId, read: false },
    data: { read: true },
  });

  res.json({ messages });
});

// Send a message
const msgSchema = z.object({
  content: z.string().trim().min(1).max(500),
});

router.post('/:partnerId', requireAuth, async (req, res) => {
  const userId    = req.user.id;
  const partnerId = req.params.partnerId;

  if (userId === partnerId) return res.status(400).json({ error: 'Cannot message yourself' });

  const partner = await prisma.user.findUnique({ where: { id: partnerId } });
  if (!partner) return res.status(404).json({ error: 'Player not found' });

  // Block check: has the recipient blocked the sender?
  const isBlocked = await prisma.block.findFirst({
    where: { blockerId: partnerId, blockedId: userId },
  });
  if (isBlocked) return res.status(403).json({ error: 'This player is not accepting messages from you' });

  // Has the sender blocked the recipient?
  const iBlockedThem = await prisma.block.findFirst({
    where: { blockerId: userId, blockedId: partnerId },
  });
  if (iBlockedThem) return res.status(403).json({ error: 'You have blocked this player — unblock them first' });

  const parsed = msgSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

  const message = await prisma.directMessage.create({
    data: { senderId: userId, receiverId: partnerId, content: parsed.data.content },
  });

  // Push notification to recipient
  try {
    const { notify } = require('../utils/push');
    notify.gameInvite(partnerId, req.user.username, 'message', '').catch(() => {});
  } catch {}

  // Real-time delivery via socket
  global._io?.to(`user:${partnerId}`).emit('dm:new', {
    id:        message.id,
    senderId:  userId,
    content:   message.content,
    createdAt: message.createdAt,
    sender:    publicUser(req.user),
  });

  res.status(201).json({ message });
});

module.exports = router;
