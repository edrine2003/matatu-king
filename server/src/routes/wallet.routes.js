const express = require('express');
const { z } = require('zod');
const prisma = require('../db');
const { requireAuth } = require('../utils/auth');
const { ledgerCredit, ledgerDebit, getLedger } = require('../utils/walletLedger');

const router = express.Router();

// Get wallet + recent transactions + ledger
router.get('/', requireAuth, async (req, res) => {
  const wallet = await prisma.wallet.findUnique({
    where: { userId: req.user.id },
    include: { transactions: { orderBy: { createdAt: 'desc' }, take: 20 } },
  });
  if (!wallet) return res.status(404).json({ error: 'Wallet not found' });
  res.json({
    wallet: {
      demoBalance:  wallet.demoBalance,
      transactions: wallet.transactions,
    },
  });
});

// Full auditable ledger
router.get('/ledger', requireAuth, async (req, res) => {
  const entries = await getLedger(req.user.id, 100);
  res.json({ ledger: entries });
});

// Demo top-up (uses ledger)
const topupSchema = z.object({
  amount: z.number().positive().max(10000),
});

router.post('/topup', requireAuth, async (req, res) => {
  const parsed = topupSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid amount' });

  const { newBalance } = await ledgerCredit(req.user.id, {
    type:        'demo_credit',
    amount:      parsed.data.amount,
    description: 'Demo top-up',
    meta:        { source: 'user_topup' },
  });

  res.json({ demoBalance: newBalance });
});

module.exports = router;
