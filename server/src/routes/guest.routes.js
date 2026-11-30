const express = require('express');
const { createGuestToken, randomGuestName } = require('../utils/guest');
const { z } = require('zod');

const router = express.Router();

const schema = z.object({
  username: z.string().trim().min(2).max(20).optional(),
});

// POST /api/guest/token
// Returns a short-lived guest JWT + user object — no DB write
router.post('/token', (req, res) => {
  const parsed = schema.safeParse(req.body);
  const username = parsed.success && parsed.data.username
    ? parsed.data.username
    : randomGuestName();

  const { token, user } = createGuestToken(username);
  res.json({ token, user });
});

module.exports = router;
