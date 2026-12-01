const express = require('express');
const { z } = require('zod');
const prisma = require('../db');
const { signToken, hashPassword, verifyPassword } = require('../utils/auth');
const { fullProfile } = require('../utils/serialize');
const config = require('../config');

const router = express.Router();

// Normalize Ugandan phone: 0771234567 → +256771234567
function normalizePhone(raw) {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('256') && digits.length === 12) return '+' + digits;
  if (digits.startsWith('0') && digits.length === 10) return '+256' + digits.slice(1);
  if (digits.length === 9) return '+256' + digits;
  return '+' + digits; // already normalized or international
}

function isValidPhone(raw) {
  const normalized = normalizePhone(raw);
  return /^\+256[1-9]\d{8}$/.test(normalized);
}

const registerSchema = z.object({
  phone: z.string().trim().optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  username: z
    .string().trim().min(3, 'Username must be at least 3 characters').max(20)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers and underscores'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(72),
  avatarIndex: z.number().int().min(0).max(11).optional(),
}).refine(d => d.phone || d.email, {
  message: 'Either a phone number or email is required',
});

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  let { phone, email, username, password, avatarIndex } = parsed.data;

  // Validate and normalize phone
  if (phone) {
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Enter a valid Ugandan phone number (e.g. 0771234567)' });
    }
    phone = normalizePhone(phone);
  }

  // Check uniqueness
  const [phoneTaken, emailTaken, nameTaken] = await Promise.all([
    phone ? prisma.user.findUnique({ where: { phone } }) : null,
    email ? prisma.user.findUnique({ where: { email } }) : null,
    prisma.user.findUnique({ where: { username } }),
  ]);

  if (phoneTaken) return res.status(409).json({ error: 'Phone number is already registered' });
  if (emailTaken) return res.status(409).json({ error: 'Email is already registered' });
  if (nameTaken)  return res.status(409).json({ error: 'Username is already taken' });

  const user = await prisma.user.create({
    data: {
      phone:  phone || null,
      email:  email || null,
      username,
      password: await hashPassword(password),
      avatarIndex: avatarIndex ?? 0,
      wallet: { create: { demoBalance: config.startingBalance } },
      stats:  { create: {} },
    },
  });

  const token = signToken(user);
  res.status(201).json({ token, user: await fullProfile(user.id) });
});

const loginSchema = z.object({
  login: z.string().trim().min(1),
  password: z.string().min(1),
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Phone/username and password are required' });
  }
  let { login, password } = parsed.data;

  // Build the OR query — try phone, email, username
  const normalizedPhone = isValidPhone(login) ? normalizePhone(login) : null;

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
        { email: login.toLowerCase() },
        { username: login },
      ],
    },
  });

  if (!user || !(await verifyPassword(password, user.password))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = signToken(user);
  res.json({ token, user: await fullProfile(user.id) });
});

module.exports = router;
