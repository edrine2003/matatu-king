/**
 * Bot socket handler — registers the "game:vsBot" socket event.
 *
 * When a player requests a bot match:
 *   1. Create a private GameRoom in the DB
 *   2. Add the real player as a member
 *   3. Create an in-memory bot player (no DB)
 *   4. Start the game
 *   5. Launch the bot's move loop
 *   6. Emit the room code back to the player
 */
const prisma = require('../../db');
const { createBot, stopBot } = require('./botManager');
const { startMatatuBot } = require('./matatuBot');
const { startLudoBot }   = require('./ludoBot');
const { startChessBot }  = require('./chessBot');

// Game-specific starters
const BOT_STARTERS = {
  matatu: startMatatuBot,
  ludo:   startLudoBot,
  chess:  startChessBot,
};

function roomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

async function createBotSession(gameType, realPlayerId, bot, difficulty) {
  let code;
  while (true) {
    code = roomCode();
    const existing = await prisma.gameRoom.findUnique({ where: { code } });
    if (!existing) break;
  }

  const isGuest = realPlayerId.startsWith('guest_');

  // For guests, we need a real DB user as room host — find any user or skip DB room
  // Simple approach: if guest, don't create a DB room, use in-memory only
  if (isGuest) {
    const fakeRoomId = `bot_room_${Date.now()}`
    const match = { id: `bot_match_${Date.now()}` }
    return { room: { id: fakeRoomId, code }, match, inMemoryOnly: true }
  }

  const room = await prisma.gameRoom.create({
    data: {
      code, gameType, isPrivate: true, maxPlayers: 2,
      status: 'in_progress', createdById: realPlayerId,
      members: { create: [{ userId: realPlayerId }] },
    },
  });

  const match = await prisma.match.create({
    data: {
      roomId: room.id, gameType, status: 'in_progress', gameState: '{}',
      players: { create: [{ userId: realPlayerId }] },
    },
  });

  return { room, match };
}

async function register(socket) {
  const userId = socket.user.id;

  socket.on('game:vsBot', async ({ gameType, difficulty = 'medium' }, cb) => {
    try {
      if (!['matatu','ludo','chess'].includes(gameType)) {
        return cb?.({ error: 'Invalid game type' });
      }

      const bot = createBot(difficulty);

      // Both real player and bot join the game
      const playerIds = [userId, bot.id];

      // For matchmaking, randomly assign who goes first (engines handle order)
      const shuffled = [...playerIds].sort(() => Math.random() - 0.5);

      // Start the game engine
      let session;
      let gameState;

      if (gameType === 'matatu') {
        const mEngine = require('../matatu/engine');
        const mManager = require('../matatu/manager');
        gameState = mEngine.newGame(shuffled);
        const { room, match } = await createBotSession(gameType, userId, bot, difficulty);
        gameState = mEngine.newGame(shuffled);
        session = { roomId: room.id, roomCode: room.code, matchId: match.id, state: gameState, playerIds: shuffled };
        mManager.sessions.set(room.id, session);
        await prisma.match.update({ where: { id: match.id }, data: { gameState: JSON.stringify(gameState) } });

        // Join the socket to the room
        socket.join(`room:${room.id}`);
        socket.join(`user:${userId}`);

        // Notify player
        global._io.to(`user:${userId}`).emit('matatu:starting', {
          roomCode: room.code,
          playerIds: shuffled,
          startingPlayerId: mEngine.currentPlayer(gameState),
          vsBot: true,
          botName: bot.username,
        });

        // Send initial state
        const view = mEngine.viewFor(gameState, userId);
        socket.emit('matatu:state', { roomCode: room.code, view });

        // Start bot loop
        startMatatuBot(session, bot.id, difficulty);
        cb?.({ roomCode: room.code, botName: bot.username });

      } else if (gameType === 'ludo') {
        const lEngine = require('../ludo/engine');
        const lManager = require('../ludo/manager');
        const { room, match } = await createBotSession(gameType, userId, bot, difficulty);

        // Build colorOf map
        const colors = ['red','green','yellow','blue'];
        const colorOf = {};
        shuffled.forEach((pid, i) => { colorOf[pid] = colors[i]; });
        const pieces = {};
        for (const c of colors.slice(0, 2)) pieces[c] = [-1,-1,-1,-1];

        gameState = {
          playerIds: shuffled, colorOf, pieces,
          turnIndex: 0, dice: null, bonusRoll: false,
          winner: null, log: [`Ludo started. Players: ${shuffled.join(', ')}`],
        };
        session = { roomId: room.id, roomCode: room.code, matchId: match.id, state: gameState, playerIds: shuffled };
        lManager.sessions.set(room.id, session);
        await prisma.match.update({ where: { id: match.id }, data: { gameState: JSON.stringify(gameState) } });

        socket.join(`room:${room.id}`);
        socket.join(`user:${userId}`);

        global._io.to(`user:${userId}`).emit('ludo:starting', {
          roomCode: room.code, playerIds: shuffled, colorOf,
          startingPlayerId: lEngine.currentPlayer(gameState),
          vsBot: true, botName: bot.username,
        });

        const view = lEngine.viewFor(gameState, userId);
        socket.emit('ludo:state', { roomCode: room.code, view });

        startLudoBot(session, bot.id, difficulty);
        cb?.({ roomCode: room.code, botName: bot.username });

      } else if (gameType === 'chess') {
        const cEngine = require('../chess/engine');
        const cManager = require('../chess/manager');
        const { room, match } = await createBotSession(gameType, userId, bot, difficulty);

        // Randomly assign colors
        const whiteId = shuffled[0];
        const blackId = shuffled[1];
        gameState = cEngine.newGame(whiteId, blackId);
        session = { roomId: room.id, roomCode: room.code, matchId: match.id, state: gameState, playerIds: shuffled };
        cManager.sessions.set(room.id, session);
        await prisma.match.update({ where: { id: match.id }, data: { gameState: JSON.stringify(gameState) } });

        socket.join(`room:${room.id}`);
        socket.join(`user:${userId}`);

        global._io.to(`user:${userId}`).emit('chess:starting', {
          roomCode: room.code, whiteId, blackId,
          vsBot: true, botName: bot.username,
        });

        const view = cEngine.viewFor(gameState, userId);
        socket.emit('chess:state', { roomCode: room.code, view });

        startChessBot(session, bot.id, difficulty);
        cb?.({ roomCode: room.code, botName: bot.username });
      }

    } catch (err) {
      console.error('[botSocket] error:', err);
      cb?.({ error: 'Failed to start bot game: ' + err.message });
    }
  });
}

module.exports = { register };
