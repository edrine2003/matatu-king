/**
 * Bot Manager — drives AI opponents server-side.
 *
 * A "bot" is a virtual player object with:
 *   { id, username, avatar, isBot, difficulty }
 *
 * When a player requests "Play vs Computer", the server:
 *   1. Creates a private room
 *   2. Adds the bot as the second member (in-memory, no DB user)
 *   3. Starts the game immediately
 *   4. The bot's move loop runs on a timer, calling the same engine
 *      functions a real player would via socket
 *
 * Bots never have DB records — they use IDs prefixed with "bot_".
 */

const BOT_NAMES = [
  'KampalaMaster', 'EntebbePro', 'JinjaNinja', 'MbararaKing',
  'GuluGuard', 'FortPortalFox', 'SorotiShark', 'AruaAce',
];
const BOT_AVATARS = [
  { emoji: '🤖', color: '#6366f1' },
  { emoji: '🦾', color: '#8b5cf6' },
  { emoji: '🧠', color: '#06b6d4' },
  { emoji: '⚡', color: '#f59e0b' },
];

let botCounter = 0;

function createBot(difficulty = 'medium') {
  const idx = botCounter++ % BOT_NAMES.length;
  const avIdx = botCounter % BOT_AVATARS.length;
  return {
    id: `bot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    username: `${BOT_NAMES[idx]} 🤖`,
    avatarIndex: avIdx,
    avatar: BOT_AVATARS[avIdx],
    isBot: true,
    difficulty,
  };
}

// Active bot loops: roomId → { intervalId, botId }
const activeBots = new Map();

function stopBot(roomId) {
  const entry = activeBots.get(roomId);
  if (entry) {
    clearTimeout(entry.timeout);
    activeBots.delete(roomId);
  }
}

/**
 * Schedule a single bot action after a delay.
 * The action function is game-specific and returns the next delay (ms).
 * If action returns null/undefined, the bot loop ends.
 */
function scheduleBotAction(roomId, botId, actionFn, delayMs) {
  stopBot(roomId);
  const timeout = setTimeout(async () => {
    if (!activeBots.has(roomId)) return;
    try {
      const nextDelay = await actionFn();
      if (nextDelay != null) {
        scheduleBotAction(roomId, botId, actionFn, nextDelay);
      } else {
        activeBots.delete(roomId);
      }
    } catch (err) {
      console.error('[bot] error in action loop:', err.message);
      activeBots.delete(roomId);
    }
  }, delayMs);
  activeBots.set(roomId, { timeout, botId });
}

// Delay helpers by difficulty
function thinkTime(difficulty) {
  const ranges = {
    easy:   [1200, 2500],
    medium: [700,  1500],
    hard:   [300,  800],
  };
  const [min, max] = ranges[difficulty] || ranges.medium;
  return Math.floor(Math.random() * (max - min)) + min;
}

module.exports = { createBot, scheduleBotAction, stopBot, activeBots, thinkTime };
