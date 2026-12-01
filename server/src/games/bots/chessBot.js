/**
 * Chess Bot — server-side AI using a simple evaluation function.
 *
 * We don't run Stockfish server-side (too heavy for free tier).
 * Instead we use chess.js legal moves + a lightweight evaluation:
 *
 *   easy   — random legal move
 *   medium — captures > checks > random
 *   hard   — material evaluation + center control + 1-ply minimax
 *
 * For a stronger engine, Stockfish.js (WASM) can be added to the client
 * in a future update and used for analysis/hints.
 */
const { Chess } = require('chess.js');
const engine = require('../chess/engine');
const manager = require('../chess/manager');
const { scheduleBotAction, thinkTime } = require('./botManager');

// Piece values
const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// Center squares bonus
const CENTER = new Set(['d4','d5','e4','e5']);
const EXTENDED_CENTER = new Set(['c3','c4','c5','c6','d3','d4','d5','d6','e3','e4','e5','e6','f3','f4','f5','f6']);

function evaluatePosition(chess, color) {
  let score = 0;
  const board = chess.board();
  for (const row of board) {
    for (const piece of row) {
      if (!piece) continue;
      const val = PIECE_VALUE[piece.type] || 0;
      score += piece.color === color ? val : -val;
    }
  }
  // Center control bonus
  for (const sq of CENTER) {
    const p = chess.get(sq);
    if (p) score += p.color === color ? 0.3 : -0.3;
  }
  return score;
}

function pickMove(fen, difficulty, botColor) {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return null;

  if (difficulty === 'easy') {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  if (difficulty === 'medium') {
    // Prefer captures, then checks, then center, then random
    const captures = moves.filter(m => m.captured);
    if (captures.length) {
      // Pick highest value capture
      captures.sort((a, b) => (PIECE_VALUE[b.captured] || 0) - (PIECE_VALUE[a.captured] || 0));
      return captures[0];
    }
    // Check moves
    const checks = moves.filter(m => {
      const c2 = new Chess(fen);
      c2.move(m);
      return c2.isCheck();
    });
    if (checks.length) return checks[Math.floor(Math.random() * checks.length)];
    // Center control
    const center = moves.filter(m => CENTER.has(m.to) || EXTENDED_CENTER.has(m.to));
    if (center.length) return center[Math.floor(Math.random() * center.length)];
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // hard: 1-ply minimax (look 1 move ahead)
  let bestScore = -Infinity;
  let bestMove = moves[0];

  for (const move of moves) {
    const c2 = new Chess(fen);
    c2.move(move);

    // If this wins, play it immediately
    if (c2.isCheckmate()) return move;

    // Don't walk into stalemate
    if (c2.isStalemate()) continue;

    // Evaluate after our move + opponent's best response
    const opponentMoves = c2.moves({ verbose: true });
    let worstOpponentResponse = Infinity;

    for (const oMove of opponentMoves.slice(0, 20)) { // limit for performance
      const c3 = new Chess(c2.fen());
      c3.move(oMove);
      const score = evaluatePosition(c3, botColor);
      if (score < worstOpponentResponse) worstOpponentResponse = score;
    }

    const score = opponentMoves.length === 0
      ? evaluatePosition(c2, botColor)
      : worstOpponentResponse;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}

function startChessBot(session, botId, difficulty) {
  const roomId = session.roomId;

  async function botTurn() {
    const sess = manager.sessions.get(roomId);
    if (!sess) return null;

    const state = sess.state;
    if (state.status !== 'active') return null;
    if (engine.currentPlayer(state) !== botId) return thinkTime(difficulty);

    const botColor = state.whiteId === botId ? 'w' : 'b';
    const move = pickMove(state.fen, difficulty, botColor);

    if (!move) {
      // No moves = checkmate/stalemate, let the engine detect
      return null;
    }

    const result = engine.makeMove(state, botId, {
      from: move.from,
      to: move.to,
      promotion: move.promotion || undefined,
    });

    if (result.error) return thinkTime(difficulty);

    await saveState(sess);

    if (state.status !== 'active') {
      manager.broadcastState(sess);
      await manager.finishGame(sess, state.winner, state.status);
      return null;
    }

    manager.broadcastState(sess);
    return thinkTime(difficulty);
  }

  scheduleBotAction(roomId, botId, botTurn, thinkTime(difficulty));
}

async function saveState(session) {
  if (session.inMemoryOnly) return;
  const prisma = require('../../db');
  await prisma.match.update({
    where: { id: session.matchId },
    data: { gameState: JSON.stringify(session.state) },
  });
}

module.exports = { startChessBot };
