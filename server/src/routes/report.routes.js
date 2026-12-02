const express = require('express');
const { z } = require('zod');
const prisma = require('../db');
const { requireAuth } = require('../utils/auth');
const { requireAdmin } = require('../utils/adminAuth');

const router = express.Router();

const REASONS = ['cheating', 'harassment', 'inappropriate_name', 'spam', 'other'];

const reportSchema = z.object({
  reason:  z.enum(REASONS),
  details: z.string().trim().max(500).optional().default(''),
});

// Submit a report
router.post('/:targetId', requireAuth, async (req, res) => {
  const targetId = req.params.targetId;
  if (targetId === req.user.id) return res.status(400).json({ error: 'Cannot report yourself' });

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) return res.status(404).json({ error: 'Player not found' });

  const parsed = reportSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

  // Check for recent duplicate report
  const recent = await prisma.report.findFirst({
    where: {
      reporterId: req.user.id,
      reportedId: targetId,
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
  });
  if (recent) return res.status(429).json({ error: 'You have already reported this player in the last 24 hours' });

  const report = await prisma.report.create({
    data: {
      reporterId: req.user.id,
      reportedId: targetId,
      reason:     parsed.data.reason,
      details:    parsed.data.details,
    },
  });

  res.status(201).json({ success: true, reportId: report.id });
});

// Admin: list all open reports
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  const status = req.query.status || 'open';
  const reports = await prisma.report.findMany({
    where: { status },
    include: {
      reporter: true,
      reported: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({
    reports: reports.map(r => ({
      id:         r.id,
      reason:     r.reason,
      details:    r.details,
      status:     r.status,
      createdAt:  r.createdAt,
      reporter:   { id: r.reporter.id, username: r.reporter.username },
      reported:   { id: r.reported.id, username: r.reported.username },
    })),
  });
});

// Admin: update report status
router.patch('/:reportId', requireAuth, requireAdmin, async (req, res) => {
  const { status } = req.body;
  if (!['reviewed', 'dismissed'].includes(status)) {
    return res.status(400).json({ error: 'status must be "reviewed" or "dismissed"' });
  }
  await prisma.report.update({ where: { id: req.params.reportId }, data: { status } });
  res.json({ success: true });
});

module.exports = router;
