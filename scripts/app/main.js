const boardCanvas = document.getElementById("board");
const boardContext = boardCanvas.getContext("2d");
const holdCanvas = document.getElementById("hold-canvas");
const holdContext = holdCanvas.getContext("2d");
const nextCanvases = [...document.querySelectorAll(".next-canvas")];
const nextContexts = nextCanvases.map((canvas) => canvas.getContext("2d"));

const scoreElement = document.getElementById("score");
const linesElement = document.getElementById("lines");
const levelElement = document.getElementById("level");
const bestElement = document.getElementById("best");
const timeElement = document.getElementById("time");
const comboElement = document.getElementById("combo");
const b2bElement = document.getElementById("b2b");
const leaderboardElement = document.getElementById("leaderboard");

const overlay = document.getElementById("overlay");
const overlayKicker = document.getElementById("overlay-kicker");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const restartButton = document.getElementById("restart-button");
const touchButtons = [...document.querySelectorAll("[data-action]")];
const nameDialog = document.getElementById("name-dialog");
const nameForm = document.getElementById("name-form");
const nameScoreElement = document.getElementById("name-dialog-score");
const playerNameInput = document.getElementById("player-name-input");
const skipNameButton = document.getElementById("skip-name-button");

const pageMode = document.body.dataset.windowMode || "page";
const isAppWindow = pageMode === "app";

const COLS = 10;
const ROWS = 22;
const HIDDEN_ROWS = 2;
const VISIBLE_ROWS = ROWS - HIDDEN_ROWS;
const BLOCK_SIZE = boardCanvas.width / COLS;
const LOCK_DELAY = 500;
const INITIAL_DROP_INTERVAL = 800;
const MIN_DROP_INTERVAL = 90;
const DROP_STEP = 55;
const SOFT_DROP_INTERVAL = 35;
const HORIZONTAL_REPEAT_DELAY = 150;
const HORIZONTAL_REPEAT_INTERVAL = 55;
const BEST_SCORE_KEY = "hourglass-tetris-best";
const HALL_OF_FAME_KEY = "hourglass-tetris-hall-of-fame";
const LAST_PLAYER_NAME_KEY = "hourglass-tetris-last-player-name";

const COLORS = {
  I: "#4fe6f7",
  J: "#5e84ff",
  L: "#ff9d39",
  O: "#ffd65a",
  S: "#52e488",
  T: "#cb78ff",
  Z: "#ff6777",
};

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
};

const JLSTZ_KICKS = {
  "0>1": [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ],
  "1>0": [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ],
  "1>2": [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ],
  "2>1": [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ],
  "2>3": [
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ],
  "3>2": [
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ],
  "3>0": [
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ],
  "0>3": [
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ],
};

const I_KICKS = {
  "0>1": [
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, 1],
    [1, -2],
  ],
  "1>0": [
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, -1],
    [-1, 2],
  ],
  "1>2": [
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, -2],
    [2, 1],
  ],
  "2>1": [
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, 2],
    [-2, -1],
  ],
  "2>3": [
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, -1],
    [-1, 2],
  ],
  "3>2": [
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, 1],
    [1, -2],
  ],
  "3>0": [
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, 2],
    [-2, -1],
  ],
  "0>3": [
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, -2],
    [2, 1],
  ],
};

const PIECE_STATES = Object.fromEntries(
  Object.entries(SHAPES).map(([type, shape]) => {
    const states = [shape];
    while (states.length < 4) {
      states.push(rotateMatrix(states[states.length - 1], 1));
    }
    return [type, states];
  })
);

const state = {
  board: createEmptyBoard(),
  queue: [],
  active: null,
  hold: null,
  holdLocked: false,
  score: 0,
  lines: 0,
  level: 1,
  combo: -1,
  b2bStreak: 0,
  gameTimeMs: 0,
  clearFlashTimer: 0,
  shakeTimer: 0,
  scoreSubmitted: false,
  hallOfFame: loadHallOfFame(),
  best: Number.parseInt(localStorage.getItem(BEST_SCORE_KEY) || "0", 10),
  started: false,
  paused: false,
  gameOver: false,
  gravityTimer: 0,
  lockTimer: 0,
  lastTime: 0,
  keys: {
    left: createRepeatControl(),
    right: createRepeatControl(),
  },
  softDrop: false,
};

state.best = Math.max(state.best, state.hallOfFame[0]?.score ?? 0);
localStorage.setItem(BEST_SCORE_KEY, String(state.best));

function createRepeatControl() {
  return {
    pressed: false,
    elapsed: 0,
    repeatElapsed: 0,
  };
}

function rotateMatrix(matrix, direction) {
  const size = matrix.length;
  const result = Array.from({ length: size }, () => Array(size).fill(0));

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (direction > 0) {
        result[col][size - 1 - row] = matrix[row][col];
      } else {
        result[size - 1 - col][row] = matrix[row][col];
      }
    }
  }

  return result;
}

function createEmptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function formatDuration(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function getBestEntry() {
  return state.hallOfFame[0] ?? null;
}

function loadHallOfFame() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HALL_OF_FAME_KEY) || "[]");
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((entry) => typeof entry?.name === "string" && Number.isFinite(entry?.score))
      .map((entry) => ({
        name: entry.name.slice(0, 14),
        score: Math.max(0, Math.floor(entry.score)),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  } catch {
    return [];
  }
}

function saveHallOfFame() {
  localStorage.setItem(HALL_OF_FAME_KEY, JSON.stringify(state.hallOfFame));
}

function renderHallOfFame() {
  if (!leaderboardElement) {
    return;
  }

  leaderboardElement.innerHTML = "";

  if (!state.hallOfFame.length) {
    const item = document.createElement("li");
    item.className = "leaderboard-empty";
    item.textContent = "No champions yet";
    leaderboardElement.append(item);
    return;
  }

  state.hallOfFame.forEach((entry) => {
    const item = document.createElement("li");
    item.innerHTML = `<span>${entry.name}</span><strong>${entry.score}</strong>`;
    leaderboardElement.append(item);
  });
}

function maybeRecordScore() {
  if (state.scoreSubmitted || state.score <= 0) {
    return;
  }

  const minimumScore = state.hallOfFame[4]?.score ?? -1;
  const qualifies = state.hallOfFame.length < 5 || state.score > minimumScore;
  state.scoreSubmitted = true;

  if (!qualifies) {
    return;
  }

  if (!nameDialog || !nameForm || !playerNameInput || !nameScoreElement) {
    commitHallOfFameEntry("Player");
    return;
  }

  const previousName = localStorage.getItem(LAST_PLAYER_NAME_KEY) || "Player";
  playerNameInput.value = previousName;
  nameScoreElement.textContent = `Score: ${state.score}`;
  nameDialog.showModal();
  playerNameInput.focus();
  playerNameInput.select();
}

function commitHallOfFameEntry(name) {
  state.hallOfFame.push({ name, score: state.score });
  state.hallOfFame.sort((a, b) => b.score - a.score);
  state.hallOfFame = state.hallOfFame.slice(0, 5);
  saveHallOfFame();
  state.best = Math.max(state.best, state.hallOfFame[0]?.score ?? 0);
  localStorage.setItem(BEST_SCORE_KEY, String(state.best));
  updateBest();
  renderHallOfFame();
}

function getPiece(type) {
  const matrix = PIECE_STATES[type][0];

  return {
    type,
    rotation: 0,
    matrix,
    // Spawn in the visible field so the new tetromino is always immediately readable.
    row: HIDDEN_ROWS,
    col: Math.floor((COLS - matrix[0].length) / 2),
  };
}

function shuffle(array) {
  const copy = [...array];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }

  return copy;
}

function refillQueue() {
  while (state.queue.length < 7) {
    state.queue.push(...shuffle(Object.keys(SHAPES)));
  }
}

function getDropInterval() {
  return Math.max(MIN_DROP_INTERVAL, INITIAL_DROP_INTERVAL - (state.level - 1) * DROP_STEP);
}

function updateBest() {
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem(BEST_SCORE_KEY, String(state.best));
  }
}

function updateStats() {
  const bestEntry = getBestEntry();
  scoreElement.textContent = String(state.score);
  linesElement.textContent = String(state.lines);
  levelElement.textContent = String(state.level);
  bestElement.textContent = bestEntry
    ? `${bestEntry.score} - ${bestEntry.name}`
    : String(state.best);

  if (timeElement) {
    timeElement.textContent = formatDuration(state.gameTimeMs);
  }

  if (comboElement) {
    comboElement.textContent = `x${Math.max(0, state.combo)}`;
  }

  if (b2bElement) {
    b2bElement.textContent = `x${state.b2bStreak}`;
  }
}

function showOverlay(kicker, title, text, buttonLabel = "Restart") {
  overlayKicker.textContent = kicker;
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  restartButton.textContent = buttonLabel;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function configureAppShell() {
  if (isAppWindow) {
    document.title = "Hourglass Tetris App";
  }
}

function collision(matrix, row, col) {
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix[y].length; x += 1) {
      if (!matrix[y][x]) {
        continue;
      }

      const targetRow = row + y;
      const targetCol = col + x;

      if (targetCol < 0 || targetCol >= COLS || targetRow >= ROWS) {
        return true;
      }

      if (targetRow >= 0 && state.board[targetRow][targetCol]) {
        return true;
      }
    }
  }

  return false;
}

function pieceTouchesGround(piece = state.active) {
  return collision(piece.matrix, piece.row + 1, piece.col);
}

function mergePiece() {
  for (let y = 0; y < state.active.matrix.length; y += 1) {
    for (let x = 0; x < state.active.matrix[y].length; x += 1) {
      if (!state.active.matrix[y][x]) {
        continue;
      }

      const targetRow = state.active.row + y;
      const targetCol = state.active.col + x;

      if (targetRow >= 0) {
        state.board[targetRow][targetCol] = state.active.type;
      }
    }
  }
}

function clearLines() {
  let cleared = 0;

  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (state.board[row].every(Boolean)) {
      state.board.splice(row, 1);
      state.board.unshift(Array(COLS).fill(null));
      cleared += 1;
      row += 1;
    }
  }

  return cleared;
}

function applyScoring(linesCleared) {
  const points = [0, 100, 300, 500, 800];
  state.score += points[linesCleared] * state.level;

  if (linesCleared > 0) {
    state.combo += 1;
    if (state.combo > 0) {
      state.score += state.combo * 50 * state.level;
    }

    if (linesCleared === 4) {
      if (state.b2bStreak > 0) {
        state.score += 200 * state.level;
      }
      state.b2bStreak += 1;
    } else {
      state.b2bStreak = 0;
    }

    state.clearFlashTimer = 100 + linesCleared * 30;
    state.shakeTimer = 80 + linesCleared * 30;
  } else {
    state.combo = -1;
  }

  state.lines += linesCleared;
  state.level = Math.floor(state.lines / 10) + 1;
  updateBest();
  updateStats();
}

function finalizeGameOver(title, text) {
  state.gameOver = true;
  state.paused = false;
  maybeRecordScore();
  updateBest();
  updateStats();
  renderHallOfFame();
  showOverlay("Game Over", title, text);
}

function spawnPiece(type = null) {
  refillQueue();
  state.active = getPiece(type ?? state.queue.shift());
  state.holdLocked = false;
  state.gravityTimer = 0;
  state.lockTimer = 0;

  if (collision(state.active.matrix, state.active.row, state.active.col)) {
    finalizeGameOver("Stack collapsed", "Press restart or tap R to play again.");
  }
}

function resetGame() {
  state.board = createEmptyBoard();
  state.queue = [];
  state.active = null;
  state.hold = null;
  state.holdLocked = false;
  state.score = 0;
  state.lines = 0;
  state.level = 1;
  state.combo = -1;
  state.b2bStreak = 0;
  state.gameTimeMs = 0;
  state.clearFlashTimer = 0;
  state.shakeTimer = 0;
  state.scoreSubmitted = false;
  state.started = true;
  state.paused = false;
  state.gameOver = false;
  state.gravityTimer = 0;
  state.lockTimer = 0;
  state.keys.left = createRepeatControl();
  state.keys.right = createRepeatControl();
  state.softDrop = false;
  refillQueue();
  spawnPiece();
  updateStats();
  renderHallOfFame();
  hideOverlay();
}

function movePiece(dx, dy) {
  if (!state.active || state.paused || state.gameOver) {
    return false;
  }

  const nextRow = state.active.row + dy;
  const nextCol = state.active.col + dx;

  if (collision(state.active.matrix, nextRow, nextCol)) {
    return false;
  }

  state.active.row = nextRow;
  state.active.col = nextCol;

  if (pieceTouchesGround()) {
    state.lockTimer = 0;
  }

  return true;
}

function rotatePiece(direction) {
  if (!state.active || state.paused || state.gameOver) {
    return false;
  }

  const nextRotation = (state.active.rotation + direction + 4) % 4;
  const nextMatrix = PIECE_STATES[state.active.type][nextRotation];

  if (state.active.type === "O") {
    if (!collision(nextMatrix, state.active.row, state.active.col)) {
      state.active.matrix = nextMatrix;
      state.active.rotation = nextRotation;
      return true;
    }

    return false;
  }

  const table = state.active.type === "I" ? I_KICKS : JLSTZ_KICKS;
  const key = `${state.active.rotation}>${nextRotation}`;
  const kicks = table[key] || [[0, 0]];

  for (const [offsetX, offsetY] of kicks) {
    const nextRow = state.active.row + offsetY;
    const nextCol = state.active.col + offsetX;

    if (!collision(nextMatrix, nextRow, nextCol)) {
      state.active.row = nextRow;
      state.active.col = nextCol;
      state.active.rotation = nextRotation;
      state.active.matrix = nextMatrix;
      state.lockTimer = 0;
      return true;
    }
  }

  return false;
}

function hardDrop() {
  if (!state.active || state.paused || state.gameOver) {
    return;
  }

  let distance = 0;

  while (movePiece(0, 1)) {
    distance += 1;
  }

  state.score += distance * 2;
  lockPiece();
  updateBest();
  updateStats();
}

function holdPiece() {
  if (!state.active || state.holdLocked || state.paused || state.gameOver) {
    return;
  }

  const heldType = state.hold;
  state.hold = state.active.type;
  state.holdLocked = true;

  if (heldType) {
    state.active = getPiece(heldType);
    state.gravityTimer = 0;
    state.lockTimer = 0;
    if (collision(state.active.matrix, state.active.row, state.active.col)) {
      finalizeGameOver("No room to swap", "Press restart or tap R to try again.");
    }
  } else {
    spawnPiece();
    state.holdLocked = true;
  }
}

function lockPiece() {
  mergePiece();
  const linesCleared = clearLines();
  applyScoring(linesCleared);
  spawnPiece();
}

function togglePause() {
  if (!state.started || state.gameOver) {
    return;
  }

  state.paused = !state.paused;

  if (state.paused) {
    showOverlay("Paused", "Breather", "Press P or tap pause to jump back in.", "Resume");
  } else {
    hideOverlay();
  }
}

function getGhostRow() {
  if (!state.active) {
    return 0;
  }

  let ghostRow = state.active.row;

  while (!collision(state.active.matrix, ghostRow + 1, state.active.col)) {
    ghostRow += 1;
  }

  return ghostRow;
}

function drawBlock(context, x, y, size, color, alpha = 1) {
  const inset = size * 0.08;
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.fillRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
  context.fillStyle = "rgba(255, 255, 255, 0.18)";
  context.fillRect(x + inset, y + inset, size - inset * 2, size * 0.22);
  context.strokeStyle = "rgba(255, 255, 255, 0.16)";
  context.lineWidth = Math.max(1, size * 0.05);
  context.strokeRect(
    x + inset + context.lineWidth / 2,
    y + inset + context.lineWidth / 2,
    size - inset * 2 - context.lineWidth,
    size - inset * 2 - context.lineWidth
  );
  context.restore();
}

function drawBoard() {
  boardContext.clearRect(0, 0, boardCanvas.width, boardCanvas.height);
  boardContext.save();

  if (state.shakeTimer > 0 && !state.paused) {
    const strength = Math.min(3, state.shakeTimer / 40);
    const offsetX = (Math.random() * 2 - 1) * strength;
    const offsetY = (Math.random() * 2 - 1) * strength;
    boardContext.translate(offsetX, offsetY);
  }

  boardContext.fillStyle = "#081222";
  boardContext.fillRect(0, 0, boardCanvas.width, boardCanvas.height);

  boardContext.strokeStyle = "rgba(159, 182, 211, 0.08)";
  boardContext.lineWidth = 1;

  for (let col = 1; col < COLS; col += 1) {
    boardContext.beginPath();
    boardContext.moveTo(col * BLOCK_SIZE, 0);
    boardContext.lineTo(col * BLOCK_SIZE, boardCanvas.height);
    boardContext.stroke();
  }

  for (let row = 1; row < VISIBLE_ROWS; row += 1) {
    boardContext.beginPath();
    boardContext.moveTo(0, row * BLOCK_SIZE);
    boardContext.lineTo(boardCanvas.width, row * BLOCK_SIZE);
    boardContext.stroke();
  }

  for (let row = HIDDEN_ROWS; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const value = state.board[row][col];
      if (!value) {
        continue;
      }

      drawBlock(
        boardContext,
        col * BLOCK_SIZE,
        (row - HIDDEN_ROWS) * BLOCK_SIZE,
        BLOCK_SIZE,
        COLORS[value]
      );
    }
  }

  if (!state.active) {
    boardContext.restore();
    return;
  }

  const ghostRow = getGhostRow();
  drawPiece(state.active, ghostRow, 0.22);
  drawPiece(state.active, state.active.row, 1);

  if (state.clearFlashTimer > 0) {
    const alpha = Math.min(0.28, state.clearFlashTimer / 380);
    boardContext.fillStyle = `rgba(255, 245, 180, ${alpha})`;
    boardContext.fillRect(0, 0, boardCanvas.width, boardCanvas.height);
  }

  boardContext.restore();
}

function drawPiece(piece, rowOverride, alpha = 1) {
  const topRow = rowOverride ?? piece.row;

  for (let y = 0; y < piece.matrix.length; y += 1) {
    for (let x = 0; x < piece.matrix[y].length; x += 1) {
      if (!piece.matrix[y][x]) {
        continue;
      }

      const targetRow = topRow + y;
      const targetCol = piece.col + x;

      if (targetRow < HIDDEN_ROWS) {
        continue;
      }

      drawBlock(
        boardContext,
        targetCol * BLOCK_SIZE,
        (targetRow - HIDDEN_ROWS) * BLOCK_SIZE,
        BLOCK_SIZE,
        COLORS[piece.type],
        alpha
      );
    }
  }
}

function clearMiniCanvas(context) {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  context.fillStyle = "#091325";
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
}

function drawPreview(context, type) {
  clearMiniCanvas(context);

  if (!type) {
    return;
  }

  const matrix = trimMatrix(PIECE_STATES[type][0]);
  const size = Math.min(context.canvas.width, context.canvas.height) / 4.6;
  const shapeWidth = matrix[0].length * size;
  const shapeHeight = matrix.length * size;
  const offsetX = (context.canvas.width - shapeWidth) / 2;
  const offsetY = (context.canvas.height - shapeHeight) / 2;

  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix[y].length; x += 1) {
      if (!matrix[y][x]) {
        continue;
      }

      drawBlock(context, offsetX + x * size, offsetY + y * size, size, COLORS[type]);
    }
  }
}

function trimMatrix(matrix) {
  const rows = [];
  let minCol = Infinity;
  let maxCol = -Infinity;

  for (let row = 0; row < matrix.length; row += 1) {
    if (!matrix[row].some(Boolean)) {
      continue;
    }

    rows.push(matrix[row]);

    for (let col = 0; col < matrix[row].length; col += 1) {
      if (!matrix[row][col]) {
        continue;
      }

      minCol = Math.min(minCol, col);
      maxCol = Math.max(maxCol, col);
    }
  }

  return rows.map((row) => row.slice(minCol, maxCol + 1));
}

function renderPanels() {
  drawPreview(holdContext, state.hold);

  nextContexts.forEach((context, index) => {
    drawPreview(context, state.queue[index] ?? null);
  });
}

function handleHorizontalInput(delta) {
  for (const direction of ["left", "right"]) {
    const control = state.keys[direction];
    if (!control.pressed) {
      control.elapsed = 0;
      control.repeatElapsed = 0;
      continue;
    }

    control.elapsed += delta;

    if (control.elapsed < HORIZONTAL_REPEAT_DELAY) {
      continue;
    }

    control.repeatElapsed += delta;

    if (control.repeatElapsed >= HORIZONTAL_REPEAT_INTERVAL) {
      const moved = movePiece(direction === "left" ? -1 : 1, 0);
      if (moved) {
        control.repeatElapsed = 0;
      } else {
        control.repeatElapsed = HORIZONTAL_REPEAT_INTERVAL - 10;
      }
    }
  }
}

function update(delta) {
  if (!state.started || state.paused || state.gameOver) {
    return;
  }

  state.gameTimeMs += delta;
  state.clearFlashTimer = Math.max(0, state.clearFlashTimer - delta);
  state.shakeTimer = Math.max(0, state.shakeTimer - delta);

  handleHorizontalInput(delta);

  const interval = state.softDrop ? SOFT_DROP_INTERVAL : getDropInterval();
  state.gravityTimer += delta;

  while (state.gravityTimer >= interval) {
    if (movePiece(0, 1)) {
      if (state.softDrop) {
        state.score += 1;
      }
      state.gravityTimer -= interval;
      state.lockTimer = 0;
    } else {
      state.gravityTimer = 0;
      break;
    }
  }

  if (pieceTouchesGround()) {
    state.lockTimer += delta;
    if (state.lockTimer >= LOCK_DELAY) {
      lockPiece();
    }
  } else {
    state.lockTimer = 0;
  }

  updateBest();
  updateStats();
}

function render() {
  drawBoard();
  renderPanels();
}

function loop(time) {
  if (!state.lastTime) {
    state.lastTime = time;
  }

  const delta = time - state.lastTime;
  state.lastTime = time;
  update(delta);
  render();
  requestAnimationFrame(loop);
}

function setHorizontalControl(direction, pressed) {
  const control = state.keys[direction];
  control.pressed = pressed;
  control.elapsed = 0;
  control.repeatElapsed = 0;

  if (pressed) {
    movePiece(direction === "left" ? -1 : 1, 0);
  }
}

function handleAction(action, pressed = true) {
  if (!state.started && action !== "pause") {
    resetGame();
  }

  if (action === "left") {
    setHorizontalControl("left", pressed);
    return;
  }

  if (action === "right") {
    setHorizontalControl("right", pressed);
    return;
  }

  if (action === "down") {
    state.softDrop = pressed;
    return;
  }

  if (!pressed) {
    return;
  }

  if (action === "rotate") {
    rotatePiece(1);
  } else if (action === "rotate-back") {
    rotatePiece(-1);
  } else if (action === "hard-drop") {
    hardDrop();
  } else if (action === "hold") {
    holdPiece();
  } else if (action === "pause") {
    togglePause();
  }
}

function keyToAction(key) {
  const map = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowDown: "down",
    ArrowUp: "rotate",
    z: "rotate-back",
    Z: "rotate-back",
    x: "rotate",
    X: "rotate",
    c: "hold",
    C: "hold",
    " ": "hard-drop",
    p: "pause",
    P: "pause",
    r: "restart",
    R: "restart",
  };

  return map[key] ?? null;
}

document.addEventListener("keydown", (event) => {
  if (nameDialog?.open) {
    return;
  }

  const action = keyToAction(event.key);

  if (!action) {
    return;
  }

  event.preventDefault();

  if (action === "restart") {
    resetGame();
    return;
  }

  if (event.repeat && !["left", "right", "down"].includes(action)) {
    return;
  }

  handleAction(action, true);
});

document.addEventListener("keyup", (event) => {
  if (nameDialog?.open) {
    return;
  }

  const action = keyToAction(event.key);

  if (!action) {
    return;
  }

  if (["left", "right", "down"].includes(action)) {
    handleAction(action, false);
  }
});

nameForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const suggestedName = "Player";
  const name = (playerNameInput?.value || "").trim().slice(0, 14) || suggestedName;
  localStorage.setItem(LAST_PLAYER_NAME_KEY, name);
  commitHallOfFameEntry(name);
  nameDialog?.close();
});

skipNameButton?.addEventListener("click", () => {
  nameDialog?.close();
});

restartButton.addEventListener("click", () => {
  if (state.gameOver || !state.started) {
    resetGame();
  } else {
    togglePause();
  }
});

touchButtons.forEach((button) => {
  const action = button.dataset.action;

  const press = (event) => {
    event.preventDefault();
    button.classList.add("is-held");
    handleAction(action, true);
  };

  const release = (event) => {
    event.preventDefault();
    button.classList.remove("is-held");
    handleAction(action, false);
  };

  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointerleave", release);
  button.addEventListener("pointercancel", release);
});

configureAppShell();
renderHallOfFame();
updateStats();
render();
showOverlay(
  "Ready",
  "Press Any Arrow Key",
  "Arrow keys move. Up rotates, Z rotates back, space hard drops.",
  "Start"
);
requestAnimationFrame(loop);
