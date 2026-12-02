/**
 * Wallet Ledger — server-side authoritative financial record.
 *
 * All balance changes go through here. The ledger is append-only
 * and stores before/after balances for every transaction.
 * Idempotency keys prevent double-processing.
 */
const prisma = require('../db');
const crypto = require('crypto');

/**
 * Credit or debit a demo wallet with a full ledger entry.
 *
 * @param {string} userId
 * @param {object} opts
 * @param {'demo_credit'|'demo_debit'|'admin_adjustment'} opts.type
 * @param {number} opts.amount  — always positive; type determines direction
 * @param {string} opts.description
 * @param {object} [opts.meta]  — extra data stored as JSON
 * @param {string} [opts.idempotencyKey]  — if provided, duplicate calls are ignored
 * @returns {{ newBalance: number, ledgerId: string } | null}
 */
async function ledgerCredit(userId, { type, amount, description, meta = {}, idempotencyKey }) {
  return _ledgerEntry(userId, 'credit', type, amount, description, meta, idempotencyKey);
}

async function ledgerDebit(userId, { type, amount, description, meta = {}, idempotencyKey }) {
  return _ledgerEntry(userId, 'debit', type, amount, description, meta, idempotencyKey);
}

async function _ledgerEntry(userId, direction, type, amount, description, meta, idempotencyKey) {
  if (amount <= 0) throw new Error('Amount must be positive');

  // Idempotency check
  if (idempotencyKey) {
    const existing = await prisma.walletLedger.findUnique({ where: { idempotencyKey } });
    if (existing) return { newBalance: existing.balanceAfter, ledgerId: existing.id, duplicate: true };
  }

  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) throw new Error('Wallet not found');

  const balanceBefore = wallet.demoBalance;
  const newBalance = direction === 'credit'
    ? balanceBefore + amount
    : Math.max(0, balanceBefore - amount);

  // Atomic: update balance + write ledger entry
  const [updatedWallet, ledgerEntry] = await prisma.$transaction([
    prisma.wallet.update({
      where: { userId },
      data: {
        demoBalance: newBalance,
        transactions: {
          create: {
            type:        direction === 'credit' ? 'credit' : 'debit',
            amount,
            description,
          },
        },
      },
    }),
    prisma.walletLedger.create({
      data: {
        walletId:      wallet.id,
        idempotencyKey: idempotencyKey || null,
        type,
        amount,
        balanceBefore,
        balanceAfter:  newBalance,
        description,
        meta:          JSON.stringify(meta),
      },
    }),
  ]);

  return { newBalance, ledgerId: ledgerEntry.id };
}

/**
 * Get ledger history for a user (last N entries).
 */
async function getLedger(userId, limit = 50) {
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) return [];
  return prisma.walletLedger.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

module.exports = { ledgerCredit, ledgerDebit, getLedger };
