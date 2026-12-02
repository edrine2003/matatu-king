const express = require('express');
const { requireAuth } = require('../utils/auth');
const { getActiveChallenges } = require('../utils/challenges');

const router = express.Router();

// Get active daily + weekly challenges with user progress
router.get('/', requireAuth, async (req, res) => {
  const challenges = await getActiveChallenges(req.user.id);
  res.json({ challenges });
});

module.exports = router;
