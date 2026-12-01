/**
 * Password Reset — token-based.
 * In production wire up an SMS or email provider.
 * For now: returns the token in the response (dev mode) so the user
 * can test without an email server.
 */
const express = require('express');
const { z } = require('zod');
const prisma = require('../db');
const { hashPassword } = require('../utils/auth');
const crypto = require('crypto');

const router = express.Router();

function normalizePhone(raw) {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('256') && digits.length === 12) return '+' + digits;
  if (digits.startsWith('0') && digits.length === 10) return '+256' + digits.slice(1);
  if (digits.length === 9) return '+256' + digits;
  return raw;
}

// Request a reset token
router.post('/request', async (req, res) => {
  const { login } = req.body;
  if (!login) return res.status(400).json({ error: 'Phone, username or email required' });

  const normalizedPhone = normalizePhone(login);
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { phone: normalizedPhone },
        { email: login.toLowerCase() },
        { username: login },
      ],
    },
  });

  // Always return success to prevent account enumeration
  if (!user) return res.json({ success: true, message: 'If an account exists, a reset code has been sent.' });

  // Invalidate old tokens
  await prisma.passwordResetToken.updateMany({
    where: { userId: user.id, used: false },
    data: { used: true },
  });

  const token = crypto.randomBytes(4).toString('hex').toUpperCase(); // 8-char code
  await prisma.passwordResetToken.create({
    data: {
      userId:    user.id,
      token,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 min
    },
  });

  // TODO: in production, send via SMS (MTN/Airtel) or email
  // For now, return in response for testing
  console.log(`[PasswordReset] Token for ${user.username}: ${token}`);

  res.json({
    success: true,
    message: 'Reset code sent.',
    // Remove devToken in production:
    devToken: process.env.NODE_ENV !== 'production' ? token : undefined,
  });
});

// Verify token + set new password
const resetSchema = z.object({
  token:    z.string().length(8),
  password: z.string().min(6),
});

router.post('/reset', async (req, res) => {
  const parsed = resetSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

  const { token, password } = parsed.data;

  const record = await prisma.passwordResetToken.findFirst({
    where: { token: token.toUpperCase(), used: false, expiresAt: { gte: new Date() } },
  });
  if (!record) return res.status(400).json({ error: 'Invalid or expired reset code' });

  await prisma.user.update({
    where: { id: record.userId },
    data: { password: await hashPassword(password) },
  });

  await prisma.passwordResetToken.update({
    where: { id: record.id },
    data: { used: true },
  });

  res.json({ success: true, message: 'Password updated successfully' });
});

module.exports = router;
