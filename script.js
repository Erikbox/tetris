const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-piece');
const nextContext = nextCanvas.getContext('2d');

const BLOCK_SIZE = 30;
const COLS = 10;
const ROWS = 20;

// Neon Colors
const COLORS = [
    null,
    '#00f0ff', // I
    '#0055ff', // J
    '#ffcf54', // L
    '#ffff00', // O
    '#00ff55', // S
    '#8e2de2', // T
    '#ff3366'  // Z
];

const SHAPES = [
    [],
    [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]],
    [[2,0,0], [2,2,2], [0,0,0]],
    [[0,0,3], [3,3,3], [0,0,0]],
    [[4,4], [4,4]],
    [[0,5,5], [5,5,0], [0,0,0]],
    [[0,6,0], [6,6,6], [0,0,0]],
    [[7,7,0], [0,7,7], [0,0,0]]
];

let board = [];
let score = 0;
let lines = 0;
let level = 1;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let animationId;
let isGameOver = false;

// TERRIS FEATURES
let isGravityReversed = false;
let stormTimer = 0;
const STORM_LIMIT = 25000; // 25 seconds per cycle
const stormProgressBar = document.getElementById('storm-progress');
const gravityStatusText = document.getElementById('gravity-status');
const gravityBox = document.getElementById('gravity-status-box');
const boardContainer = document.getElementById('board-container');
const stormAlert = document.getElementById('storm-alert');

let player = {
    pos: {x: 0, y: 0},
    matrix: null,
    next: null
};

function createMatrix(w, h) {
    const matrix = [];
    while (h--) {
        matrix.push(new Array(w).fill(0));
    }
    return matrix;
}

function resetBoard() {
    board = createMatrix(COLS, ROWS);
}

function drawBlock(ctx, x, y, colorId) {
    ctx.fillStyle = COLORS[colorId];
    ctx.shadowBlur = 15;
    ctx.shadowColor = COLORS[colorId];
    ctx.fillRect(x * BLOCK_SIZE + 1, y * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
    
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.shadowBlur = 0;
    ctx.fillRect(x * BLOCK_SIZE + 2, y * BLOCK_SIZE + 2, BLOCK_SIZE - 4, 3);
}

function drawMatrix(matrix, offset, ctx) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                drawBlock(ctx, x + offset.x, y + offset.y, value);
            }
        });
    });
}

function draw() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawMatrix(board, {x: 0, y: 0}, context);
    drawMatrix(player.matrix, player.pos, context);
}

function drawNext() {
    nextContext.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    const offset = {
        x: (120 / BLOCK_SIZE - player.next[0].length) / 2,
        y: (120 / BLOCK_SIZE - player.next.length) / 2
    };
    drawMatrix(player.next, offset, nextContext);
}

function collide(board, player) {
    const m = player.matrix;
    const o = player.pos;
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 &&
                (board[y + o.y] && board[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function merge(board, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                board[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function playerReset() {
    if (!player.next) {
        player.next = SHAPES[Math.floor(Math.random() * 7) + 1];
    }
    player.matrix = player.next;
    player.next = SHAPES[Math.floor(Math.random() * 7) + 1];
    player.pos.y = 0;
    player.pos.x = Math.floor((COLS / 2) - (player.matrix[0].length / 2));
    
    if (collide(board, player)) {
        gameOver();
    } else {
        drawNext();
    }
}

function playerDrop() {
    player.pos.y++;
    if (collide(board, player)) {
        player.pos.y--;
        merge(board, player);
        playerReset();
        arenaSweep();
    }
    dropCounter = 0;
}

function playerHardDrop() {
    let dropScore = 0;
    while(!collide(board, player)) {
        player.pos.y++;
        dropScore += 2;
    }
    player.pos.y--;
    merge(board, player);
    playerReset();
    arenaSweep(dropScore);
    dropCounter = 0;
}

function playerMove(offset) {
    player.pos.x += offset;
    if (collide(board, player)) {
        player.pos.x -= offset;
    }
}

function playerRotate() {
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix);
    
    while (collide(board, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix, -1);
            player.pos.x = pos;
            return;
        }
    }
}

function rotate(matrix, dir = 1) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    if (dir > 0) {
        matrix.forEach(row => row.reverse());
    } else {
        matrix.reverse();
    }
}

function arenaSweep(bonusScore = 0) {
    let rowCount = 1;
    let linesCleared = 0;
    outer: for (let y = ROWS - 1; y >= 0; --y) {
        for (let x = 0; x < COLS; ++x) {
            if (board[y][x] === 0) {
                continue outer;
            }
        }
        
        const row = board.splice(y, 1)[0].fill(0);
        board.unshift(row);
        ++y;
        linesCleared++;
    }
    
    score += bonusScore;

    if (linesCleared > 0) {
        lines += linesCleared;
        score += rowCount * 100 * linesCleared;
        level = Math.floor(lines / 10) + 1;
        
        // Base speed based on level
        dropInterval = Math.max(100, 1000 - (level - 1) * 80);
        
        document.getElementById('score').innerText = score;
        document.getElementById('lines').innerText = lines;
        document.getElementById('level').innerText = level;
    }
}

function handleStorm(deltaTime) {
    stormTimer += deltaTime;
    
    const progress = Math.min((stormTimer / STORM_LIMIT) * 100, 100);
    stormProgressBar.style.width = `${progress}%`;
    
    // Warning Sequence
    if (stormTimer > STORM_LIMIT - 3000 && stormTimer <= STORM_LIMIT) {
        stormAlert.classList.remove('hidden');
        gravityBox.classList.add('danger');
        gravityStatusText.textContent = "WARNING";
        gravityStatusText.className = "status-reversed";
    }

    if (stormTimer > STORM_LIMIT) {
        // Toggle Gravity
        isGravityReversed = !isGravityReversed;
        stormTimer = 0;
        
        // Cleanup warning
        stormAlert.classList.add('hidden');
        gravityBox.classList.remove('danger');
        
        // Apply Visual Twist
        if (isGravityReversed) {
            gravityStatusText.textContent = "REVERSED";
            gravityStatusText.className = "status-reversed";
            boardContainer.classList.add('reversed');
        } else {
            gravityStatusText.textContent = "NORMAL";
            gravityStatusText.className = "status-normal";
            boardContainer.classList.remove('reversed');
        }
    }
}

function update(time = 0) {
    if (isGameOver) return;
    
    const deltaTime = time - lastTime;
    lastTime = time;
    
    dropCounter += deltaTime;

    // Apply speed modifier if reversed (pulls slightly faster due to anomaly)
    const currentInterval = isGravityReversed ? dropInterval * 0.8 : dropInterval;

    if (dropCounter > currentInterval) {
        playerDrop();
    }
    
    handleStorm(deltaTime);

    draw();
    animationId = requestAnimationFrame(update);
}

function gameOver() {
    isGameOver = true;
    cancelAnimationFrame(animationId);
    document.getElementById('final-score').innerText = score;
    document.getElementById('game-over').classList.remove('hidden');
}

function startGame() {
    resetBoard();
    score = 0;
    lines = 0;
    level = 1;
    dropInterval = 1000;
    dropCounter = 0;
    isGameOver = false;
    isGravityReversed = false;
    stormTimer = 0;

    document.getElementById('score').innerText = score;
    document.getElementById('lines').innerText = lines;
    document.getElementById('level').innerText = level;
    document.getElementById('game-over').classList.add('hidden');
    
    stormAlert.classList.add('hidden');
    boardContainer.classList.remove('reversed');
    gravityStatusText.textContent = "NORMAL";
    gravityStatusText.className = "status-normal";
    stormProgressBar.style.width = "0%";
    
    player.next = null;
    playerReset();
    update();
}

document.addEventListener('keydown', event => {
    if (isGameOver) return;
    
    // Core logical offset mapping. 
    // If reversed, left visually is logical right (+1)
    const moveLeft = isGravityReversed ? 1 : -1;
    const moveRight = isGravityReversed ? -1 : 1;

    switch(event.keyCode) {
        case 37: // Left Arrow
            playerMove(moveLeft);
            break;
        case 39: // Right Arrow
            playerMove(moveRight);
            break;
        case 40: // Down Arrow
            playerDrop(); // Forces drop in logical direction (down towards grid bottom)
            score += 1;
            document.getElementById('score').innerText = score;
            break;
        case 38: // Up Arrow
            playerRotate();
            break;
        case 32: // Space
            event.preventDefault(); // prevent scrolling
            playerHardDrop();
            break;
    }
});

document.getElementById('restart-btn').addEventListener('click', startGame);

startGame();
