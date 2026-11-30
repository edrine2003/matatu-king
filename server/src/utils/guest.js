/**
 * Guest session utility.
 * Guests get a short-lived JWT with { guest: true, guestId, username }.
 * They can connect to sockets and join games but stats are never saved.
 */
const jwt = require('jsonwebtoken');
const config = require('../config');

const GUEST_AVATARS = ['🦁','🐅','🦅','🐘','🦍','🦏','🐆','🦓','🦒','🐃','🦜','🐊'];
const GUEST_COLORS  = [
  '#f59e0b','#10b981','#3b82f6','#8b5cf6','#ef4444','#14b8a6',
  '#eab308','#22c55e','#6366f1','#ec4899','#0ea5e9','#f97316',
];

function randomGuestName() {
  const adj = ['Fast','Bold','Wild','Cool','Sharp','Brave','Quick','Smart'];
  const noun = ['Lion','Eagle','Tiger','Rhino','Panther','Cobra','Hawk','Wolf'];
  const num = Math.floor(Math.random() * 9000) + 1000;
  return `${adj[Math.floor(Math.random()*adj.length)]}${noun[Math.floor(Math.random()*noun.length)]}${num}`;
}

function createGuestToken(username) {
  const guestId = `guest_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
  const avatarIndex = Math.floor(Math.random() * 12);
  const payload = {
    guest: true,
    sub: guestId,
    guestId,
    username: username || randomGuestName(),
    avatarIndex,
    avatar: {
      index: avatarIndex,
      emoji: GUEST_AVATARS[avatarIndex],
      color: GUEST_COLORS[avatarIndex],
    },
  };
  // Guest tokens expire in 4 hours
  return {
    token: jwt.sign(payload, config.jwtSecret, { expiresIn: '4h' }),
    user: {
      id: guestId,
      username: payload.username,
      avatar: payload.avatar,
      isGuest: true,
      stats: { rating: 1000, totalWins: 0, totalLosses: 0,
        matatu: { wins: 0, losses: 0 },
        ludo:   { wins: 0, losses: 0 },
        chess:  { wins: 0, losses: 0 },
      },
      wallet: { demoBalance: 500 },
    },
  };
}

function verifyGuestToken(token) {
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (!payload.guest) return null;
    return payload;
  } catch {
    return null;
  }
}

module.exports = { createGuestToken, verifyGuestToken, randomGuestName };
