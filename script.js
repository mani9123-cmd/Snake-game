const canvas = document.getElementById("game");
const context = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const bestScoreElement = document.getElementById("best-score");
const statusElement = document.getElementById("status");
const startButton = document.getElementById("start-button");
const restartButton = document.getElementById("restart-button");

const gridSize = 20;
const tileCount = canvas.width / gridSize;
const initialSpeed = 140;
const bestScoreKey = "snake-best-score";

let snake;
let direction;
let queuedDirection;
let food;
let score;
let bestScore = Number(localStorage.getItem(bestScoreKey) || 0);
let gameLoopId = null;
let currentSpeed = initialSpeed;
let isRunning = false;
let isPaused = false;
let hasGameStarted = false;

bestScoreElement.textContent = String(bestScore);

function resetGame() {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  direction = { x: 1, y: 0 };
  queuedDirection = { ...direction };
  score = 0;
  currentSpeed = initialSpeed;
  isPaused = false;
  hasGameStarted = false;
  food = spawnFood();
  updateScore();
  setStatus("Press Start to begin.");
  draw();
}

function spawnFood() {
  while (true) {
    const candidate = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };

    if (!snake.some((segment) => segment.x === candidate.x && segment.y === candidate.y)) {
      return candidate;
    }
  }
}

function updateScore() {
  scoreElement.textContent = String(score);
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(bestScoreKey, String(bestScore));
    bestScoreElement.textContent = String(bestScore);
  }
}

function setStatus(message, isOver = false) {
  statusElement.textContent = message;
  statusElement.classList.toggle("is-over", isOver);
}

function startGame() {
  if (isRunning && !isPaused) {
    return;
  }

  if (!isRunning && hasGameStarted) {
    resetGame();
  }

  if (!isRunning) {
    isRunning = true;
    hasGameStarted = true;
    setStatus("Game on. Stay sharp.");
  } else if (isPaused) {
    isPaused = false;
    setStatus("Back in motion.");
  }

  clearTimeout(gameLoopId);
  tick();
}

function pauseGame() {
  if (!isRunning || isPaused) {
    return;
  }

  isPaused = true;
  clearTimeout(gameLoopId);
  setStatus("Paused. Press Space to resume.");
}

function restartGame() {
  clearTimeout(gameLoopId);
  isRunning = false;
  resetGame();
}

function tick() {
  if (!isRunning || isPaused) {
    return;
  }

  direction = queuedDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };

  const willEat = head.x === food.x && head.y === food.y;

  if (isCollision(head, willEat)) {
    isRunning = false;
    clearTimeout(gameLoopId);
    setStatus(`Game over. Final score: ${score}. Press Restart to try again.`, true);
    draw();
    return;
  }

  snake.unshift(head);

  if (willEat) {
    score += 1;
    currentSpeed = Math.max(65, initialSpeed - score * 4);
    food = spawnFood();
    updateScore();
    setStatus("Nice catch.");
  } else {
    snake.pop();
  }

  draw();
  gameLoopId = setTimeout(tick, currentSpeed);
}

function isCollision(head, willEat) {
  const hitWall =
    head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount;

  const bodyToCheck = willEat ? snake : snake.slice(0, -1);
  const hitSelf = bodyToCheck.some(
    (segment) => segment.x === head.x && segment.y === head.y
  );

  return hitWall || hitSelf;
}

function drawCell(x, y, fillStyle, radius = 6) {
  const size = gridSize - 2;
  const offset = 1;
  context.fillStyle = fillStyle;
  context.beginPath();
  context.roundRect(x * gridSize + offset, y * gridSize + offset, size, size, radius);
  context.fill();
}

function draw() {
  context.clearRect(0, 0, canvas.width, canvas.height);

  drawCell(food.x, food.y, "#ff7a90", 10);

  snake.forEach((segment, index) => {
    const isHead = index === 0;
    drawCell(segment.x, segment.y, isHead ? "#c4ff78" : "#79f2c9", isHead ? 8 : 6);
  });

  if (!isRunning && score === 0) {
    drawOverlay("Snake", "Press Start");
  } else if (isPaused) {
    drawOverlay("Paused", "Press Space");
  } else if (!isRunning) {
    drawOverlay("Game Over", "Press Restart");
  }
}

function drawOverlay(title, subtitle) {
  context.fillStyle = "rgba(3, 8, 18, 0.58)";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#f5fbff";
  context.textAlign = "center";
  context.font = "700 40px 'Space Grotesk', sans-serif";
  context.fillText(title, canvas.width / 2, canvas.height / 2 - 8);

  context.fillStyle = "#8ea6be";
  context.font = "500 18px 'Space Grotesk', sans-serif";
  context.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 28);
}

function handleDirectionChange(nextDirection) {
  const isReversing =
    nextDirection.x === -direction.x && nextDirection.y === -direction.y;

  if (!isReversing) {
    queuedDirection = nextDirection;
  }
}

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "w", "a", "s", "d"].includes(key)) {
    event.preventDefault();
  }

  if (key === "arrowup" || key === "w") {
    handleDirectionChange({ x: 0, y: -1 });
  } else if (key === "arrowdown" || key === "s") {
    handleDirectionChange({ x: 0, y: 1 });
  } else if (key === "arrowleft" || key === "a") {
    handleDirectionChange({ x: -1, y: 0 });
  } else if (key === "arrowright" || key === "d") {
    handleDirectionChange({ x: 1, y: 0 });
  } else if (key === " ") {
    if (!isRunning) {
      startGame();
    } else if (isPaused) {
      startGame();
    } else {
      pauseGame();
    }
  }
});

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", restartGame);

resetGame();
