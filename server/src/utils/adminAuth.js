/**
 * Admin authentication utilities.
 *
 * Admin access is controlled by the ADMIN_USERNAMES env var
 * (comma-separated list of usernames).
 *
 * If ADMIN_USERNAMES is not set in production the route returns 403.
 * In development (NODE_ENV !== 'production') we fall back to allowing
 * the first registered user so the panel works out of the box locally.
 */
const prisma = require('../db');

function getAdminUsernames() {
  return (process.env.ADMIN_USERNAMES || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

async function isAdmin(user) {
  if (!user) return false;
  const names = getAdminUsernames();

  if (names.length > 0) {
    return names.includes(user.username);
  }

  // Dev fallback: first registered user is admin
  if (process.env.NODE_ENV !== 'production') {
    const first = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } });
    return first?.id === user.id;
  }

  // Production with no ADMIN_USERNAMES set → deny everyone
  return false;
}

function requireAdmin(req, res, next) {
  isAdmin(req.user)
    .then(ok => {
      if (!ok) return res.status(403).json({ error: 'Admin access required' });
      next();
    })
    .catch(() => res.status(500).json({ error: 'Server error' }));
}

module.exports = { requireAdmin, isAdmin };
