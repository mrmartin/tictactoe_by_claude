(() => {
  'use strict';

  // ----- Constants -----
  const HUMAN = 'X';
  const AI = 'O';
  const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
    [0, 4, 8], [2, 4, 6],            // diagonals
  ];

  // ----- State -----
  let board = Array(9).fill(null);
  let gameOver = false;
  let aiThinking = false;

  // ----- DOM -----
  const cells = Array.from(document.querySelectorAll('.cell'));
  const statusEl = document.getElementById('status');
  const difficultyEl = document.getElementById('difficulty');
  const restartBtn = document.getElementById('restart');

  // ----- Helpers -----
  function emptyIndices(b) {
    const out = [];
    for (let i = 0; i < 9; i++) if (b[i] === null) out.push(i);
    return out;
  }

  function checkWinner(b) {
    for (const line of WIN_LINES) {
      const [a, c, d] = line;
      if (b[a] && b[a] === b[c] && b[a] === b[d]) {
        return { winner: b[a], line };
      }
    }
    if (b.every(v => v !== null)) return { winner: 'draw', line: null };
    return null;
  }

  // ----- AI: Easy (random) -----
  function randomMove(b) {
    const empties = emptyIndices(b);
    return empties[Math.floor(Math.random() * empties.length)];
  }

  // ----- AI: Medium (heuristics) -----
  function findImmediateWin(b, player) {
    for (const i of emptyIndices(b)) {
      const trial = b.slice();
      trial[i] = player;
      const r = checkWinner(trial);
      if (r && r.winner === player) return i;
    }
    return -1;
  }

  function heuristicMove(b) {
    // 1. Win if possible
    const winNow = findImmediateWin(b, AI);
    if (winNow !== -1) return winNow;
    // 2. Block opponent's winning move
    const block = findImmediateWin(b, HUMAN);
    if (block !== -1) return block;
    // 3. Else random
    return randomMove(b);
  }

  // ----- AI: Hard (minimax, perfect play) -----
  function minimax(b, currentPlayer) {
    const result = checkWinner(b);
    if (result) {
      if (result.winner === AI) return { score: 10 };
      if (result.winner === HUMAN) return { score: -10 };
      return { score: 0 };
    }

    const moves = [];
    for (const i of emptyIndices(b)) {
      const trial = b.slice();
      trial[i] = currentPlayer;
      const next = currentPlayer === AI ? HUMAN : AI;
      const sub = minimax(trial, next);
      // depth-adjust: prefer fast wins, slow losses
      const score = sub.score - Math.sign(sub.score);
      moves.push({ index: i, score });
    }

    if (currentPlayer === AI) {
      let best = moves[0];
      for (const m of moves) if (m.score > best.score) best = m;
      return best;
    } else {
      let best = moves[0];
      for (const m of moves) if (m.score < best.score) best = m;
      return best;
    }
  }

  function minimaxMove(b) {
    return minimax(b, AI).index;
  }

  // ----- AI dispatcher -----
  function chooseAIMove(b, difficulty) {
    switch (difficulty) {
      case 'easy':   return randomMove(b);
      case 'medium': return heuristicMove(b);
      case 'hard':
      default:       return minimaxMove(b);
    }
  }

  // ----- Render -----
  function render() {
    for (let i = 0; i < 9; i++) {
      const cell = cells[i];
      const v = board[i];
      cell.textContent = v || '';
      cell.classList.remove('x', 'o', 'filled', 'win');
      if (v === 'X') cell.classList.add('x', 'filled');
      if (v === 'O') cell.classList.add('o', 'filled');
      cell.disabled = gameOver || v !== null || aiThinking;
    }
  }

  function highlightWin(line) {
    if (!line) return;
    for (const i of line) cells[i].classList.add('win');
  }

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  // ----- Game flow -----
  function endGameIfDone() {
    const r = checkWinner(board);
    if (!r) return false;
    gameOver = true;
    if (r.winner === HUMAN) setStatus('You win!');
    else if (r.winner === AI) setStatus('AI wins!');
    else setStatus('Draw');
    highlightWin(r.line);
    render();
    return true;
  }

  function aiTurn() {
    if (gameOver) return;
    aiThinking = true;
    setStatus('AI thinking…');
    render();

    // small delay so the user perceives the move
    setTimeout(() => {
      const idx = chooseAIMove(board, difficultyEl.value);
      if (idx !== undefined && idx !== -1 && board[idx] === null) {
        board[idx] = AI;
      }
      aiThinking = false;
      if (!endGameIfDone()) {
        setStatus('Your turn (X)');
        render();
      }
    }, 250);
  }

  function handleCellClick(e) {
    if (gameOver || aiThinking) return;
    const idx = Number(e.currentTarget.dataset.index);
    if (board[idx] !== null) return;
    board[idx] = HUMAN;
    if (endGameIfDone()) return;
    render();
    aiTurn();
  }

  function newGame() {
    board = Array(9).fill(null);
    gameOver = false;
    aiThinking = false;
    setStatus('Your turn (X)');
    render();
  }

  // ----- Wire up -----
  cells.forEach(c => c.addEventListener('click', handleCellClick));
  restartBtn.addEventListener('click', newGame);
  difficultyEl.addEventListener('change', newGame);

  newGame();
})();
