/**
 * Ludo Bot — drives an AI opponent in a Ludo game.
 *
 * Strategy by difficulty:
 *   easy   — random move
 *   medium — prefer capturing, then furthest piece
 *   hard   — always capture if possible, prioritise pieces close to home
 */
const engine = require('../ludo/engine');
const manager = require('../ludo/manager');
const { scheduleBotAction, thinkTime } = require('./botManager');

const HOME_POS = 999;

function scoreMove(move, state, color, difficulty) {
  if (difficulty === 'easy') return Math.random();

  const { to } = move;

  // Home is always best
  if (to === HOME_POS) return 1000;

  // Capturing an opponent: check if 'to' has an opponent piece
  const isCapture = Object.entries(state.colorOf).some(([pid, opColor]) => {
    if (opColor === color) return false;
    const pieces = state.pieces[opColor] || [];
    return pieces.includes(to) && !engine.SAFE.has(to) && to >= 0 && to < 52;
  });
  if (isCapture) return 900;

  // Safe square bonus
  if (engine.SAFE.has(to)) return to + 50;

  // Stretch bonus (home stretch positions 100-499)
  if (to >= 100) return 800 + (to % 100);

  // Prefer advancing furthest piece
  return to;
}

function pickMove(moves, state, color, difficulty) {
  if (!moves.length) return null;
  if (difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)];
  return moves.sort((a, b) => scoreMove(b, state, color, difficulty) - scoreMove(a, state, color, difficulty))[0];
}

function startLudoBot(session, botId, difficulty) {
  const roomId = session.roomId;
  const color = session.state.colorOf[botId];

  async function botTurn() {
    const sess = manager.sessions.get(roomId);
    if (!sess) return null;

    const state = sess.state;
    if (state.winner) return null;
    if (engine.currentPlayer(state) !== botId) return thinkTime(difficulty);

    // Roll
    const rollResult = engine.rollDiceAction(state, botId);
    if (rollResult.error) return thinkTime(difficulty);

    await saveState(sess);
    manager.broadcastState(sess);

    // Check if we still have turn (no moves = auto-skipped)
    if (engine.currentPlayer(state) !== botId || state.dice === null) {
      return thinkTime(difficulty);
    }

    // Small delay between roll and move
    await delay(400);

    const freshSess = manager.sessions.get(roomId);
    if (!freshSess) return null;
    const freshState = freshSess.state;
    if (engine.currentPlayer(freshState) !== botId) return thinkTime(difficulty);

    const moves = engine.availableMoves(freshState);
    const move = pickMove(moves, freshState, color, difficulty);

    if (move) {
      const moveResult = engine.movePiece(freshState, botId, move.pieceIndex);
      if (!moveResult.error) {
        await saveState(freshSess);
        if (freshState.winner) {
          manager.broadcastState(freshSess);
          await manager.finishGame(freshSess, freshState.winner, 'win');
          return null;
        }
        manager.broadcastState(freshSess);
      }
    }

    return thinkTime(difficulty);
  }

  scheduleBotAction(roomId, botId, botTurn, thinkTime(difficulty));
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

async function saveState(session) {
  if (session.inMemoryOnly) return;
  const prisma = require('../../db');
  await prisma.match.update({
    where: { id: session.matchId },
    data: { gameState: JSON.stringify(session.state) },
  });
}

module.exports = { startLudoBot };
