/**
 * Matatu Bot — drives an AI opponent in a Matatu game.
 *
 * Difficulty levels:
 *   easy   — plays a random valid card
 *   medium — prefers special cards (8, J, K, A) and suit control
 *   hard   — minimax-lite: maximises cards played, minimises opponent hand size
 */
const engine = require('../matatu/engine');
const manager = require('../matatu/manager');
const { scheduleBotAction, stopBot, thinkTime } = require('./botManager');

const SPECIAL_RANKS = new Set(['8', 'J', 'K', 'A', '1']);

function pickCard(hand, state, botId, difficulty) {
  const playable = engine.playableCards(state, botId);
  if (!playable.length) return null;

  if (difficulty === 'easy') {
    return playable[Math.floor(Math.random() * playable.length)];
  }

  if (difficulty === 'medium') {
    // Prefer specials, then highest-count suit
    const special = playable.filter(c => SPECIAL_RANKS.has(c.rank));
    if (special.length && Math.random() > 0.3) {
      return special[Math.floor(Math.random() * special.length)];
    }
    return playable[Math.floor(Math.random() * playable.length)];
  }

  // hard: prefer cards that leave most options + use specials wisely
  // Pick J if opponent has many cards (punish), 8 to change suit to our best
  const opponent = state.playerIds.find(p => p !== botId);
  const oppHandSize = state.hands[opponent]?.length || 0;

  // If opponent is close to winning (≤2 cards), play defensively
  if (oppHandSize <= 2) {
    const j = playable.find(c => c.rank === 'J');
    if (j) return j;
    const k = playable.find(c => c.rank === 'K');
    if (k) return k;
  }

  // If we have many cards, try to shed quickly with 8
  const myHandSize = state.hands[botId]?.length || 0;
  if (myHandSize >= 5) {
    const eight = playable.find(c => c.rank === '8');
    if (eight) return eight;
  }

  // Otherwise prefer matching rank (chain plays)
  const matchRank = playable.filter(c => c.rank === state.activeRank);
  if (matchRank.length) return matchRank[0];

  return playable[Math.floor(Math.random() * playable.length)];
}

function bestSuit(hand) {
  const counts = {};
  for (const c of hand) counts[c.suit] = (counts[c.suit] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '♠';
}

/**
 * Start the Matatu bot loop for a session.
 */
function startMatatuBot(session, botId, difficulty) {
  const roomId = session.roomId;

  async function botTurn() {
    const sess = manager.sessions.get(roomId);
    if (!sess) return null; // game ended

    const state = sess.state;
    if (state.winner) return null;
    if (engine.currentPlayer(state) !== botId) return thinkTime(difficulty); // not our turn

    // Handle suit pick
    if (state.awaitingSuitPick) {
      const hand = state.hands[botId] || [];
      const suit = bestSuit(hand);
      const result = engine.chooseSuit(state, botId, suit);
      if (!result.error) {
        await saveState(sess);
        manager.broadcastState(sess);
      }
      return thinkTime(difficulty);
    }

    // Begin turn (apply pending penalties)
    const beginResult = engine.beginTurn(state, botId);
    if (beginResult.error) return thinkTime(difficulty);

    // Were we skipped?
    if (engine.currentPlayer(state) !== botId) {
      await saveState(sess);
      manager.broadcastState(sess);
      return thinkTime(difficulty);
    }

    // Pick and play a card
    const card = pickCard(state.hands[botId] || [], state, botId, difficulty);
    let result;

    if (card) {
      const suitChoice = card.rank === '8' ? bestSuit(state.hands[botId]) : undefined;
      result = engine.playCard(state, botId, card, suitChoice);
    } else {
      result = engine.drawCard(state, botId);
    }

    if (result.error) {
      // Fallback to draw
      engine.drawCard(state, botId);
    }

    await saveState(sess);

    if (state.winner) {
      manager.broadcastState(sess);
      await manager.finishGame(sess, state.winner, 'win');
      return null;
    }

    manager.broadcastState(sess);
    return thinkTime(difficulty);
  }

  scheduleBotAction(roomId, botId, botTurn, thinkTime(difficulty));
}

async function saveState(session) {
  if (session.inMemoryOnly) return; // guest bot session — no DB
  const prisma = require('../../db');
  await prisma.match.update({
    where: { id: session.matchId },
    data: { gameState: JSON.stringify(session.state) },
  });
}

module.exports = { startMatatuBot };
