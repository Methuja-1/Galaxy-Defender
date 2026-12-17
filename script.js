// JavaScript source code
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const levelEl = document.getElementById("level");
const livesEl = document.getElementById("lives");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const finalScoreEl = document.getElementById("finalScore");
const finalHighScoreEl = document.getElementById("finalHighScore");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const leftBtn = document.getElementById("leftBtn");
const rightBtn = document.getElementById("rightBtn");

// Sound generator using Web Audio API (no external MP3 needed)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, type, duration, volume = 0.08) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

// Game State
let running = false;
let score = 0;
let highScore = Number(localStorage.getItem("galaxyHighScore")) || 0;
let level = 1;
let lives = 3;
let frameCount = 0;

highScoreEl.textContent = highScore;

// Controls
const keys = { left: false, right: false };

// Player
const player = {
    x: canvas.width / 2 - 22,
    y: canvas.height - 70,
    w: 44,
    h: 44,
    speed: 6
};

let bullets = [];
let enemies = [];
let particles = [];
let stars = [];

// Create background stars
for (let i = 0; i < 60; i++) {
    stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.8 + 0.5,
        s: Math.random() * 2 + 0.5
    });
}

function resetGame() {
    score = 0;
    level = 1;
    lives = 3;
    frameCount = 0;
    bullets = [];
    enemies = [];
    particles = [];
    player.x = canvas.width / 2 - player.w / 2;
    updateHUD();
}

function updateHUD() {
    scoreEl.textContent = score;
    highScoreEl.textContent = highScore;
    levelEl.textContent = level;
    livesEl.textContent = "❤️".repeat(Math.max(0, lives));
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 14; i++) {
        particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            life: 25 + Math.random() * 15,
            color
        });
    }
}

function spawnEnemy() {
    const size = 34 + Math.random() * 14;
    enemies.push({
        x: Math.random() * (canvas.width - size),
        y: -size,
        w: size,
        h: size,
        speed: 1.8 + level * 0.45 + Math.random() * 1.2,
        hp: level >= 4 && Math.random() < 0.35 ? 2 : 1,
        color: Math.random() < 0.5 ? "#f43f5e" : "#a855f7"
    });
}

function fireBullet() {
    bullets.push({
        x: player.x + player.w / 2 - 3,
        y: player.y - 10,
        w: 6,
        h: 16,
        speed: 9
    });
    playTone(620, "triangle", 0.08, 0.04);
}

function isColliding(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h / 2);

    // Thruster glow
    ctx.fillStyle = frameCount % 6 < 3 ? "#f59e0b" : "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(-7, 16);
    ctx.lineTo(7, 16);
    ctx.lineTo(0, 28 + Math.random() * 6);
    ctx.fill();

    // Ship body
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(20, 18);
    ctx.lineTo(0, 10);
    ctx.lineTo(-20, 18);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawEnemies() {
    enemies.forEach((e) => {
        ctx.fillStyle = e.hp > 1 ? "#eab308" : e.color;
        ctx.beginPath();
        ctx.roundRect(e.x, e.y, e.w, e.h, 8);
        ctx.fill();

        // Eyes / Details
        ctx.fillStyle = "#020617";
        ctx.fillRect(e.x + e.w * 0.2, e.y + e.h * 0.3, 6, 6);
        ctx.fillRect(e.x + e.w * 0.65, e.y + e.h * 0.3, 6, 6);
    });
}

function endGame() {
    running = false;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("galaxyHighScore", highScore);
    }
    finalScoreEl.textContent = score;
    finalHighScoreEl.textContent = highScore;
    gameOverScreen.classList.remove("hidden");
    playTone(150, "sawtooth", 0.4, 0.12);
}

function update() {
    if (!running) return;
    frameCount++;

    // Move stars
    stars.forEach((s) => {
        s.y += s.s;
        if (s.y > canvas.height) {
            s.y = 0;
            s.x = Math.random() * canvas.width;
        }
    });

    // Move player
    if (keys.left && player.x > 0) player.x -= player.speed;
    if (keys.right && player.x + player.w < canvas.width) player.x += player.speed;

    // Auto-fire every 13 frames
    if (frameCount % 13 === 0) {
        fireBullet();
    }

    // Spawn enemies faster as level increases
    const spawnRate = Math.max(22, 60 - level * 5);
    if (frameCount % spawnRate === 0) {
        spawnEnemy();
    }

    // Update bullets
    bullets.forEach((b) => (b.y -= b.speed));
    bullets = bullets.filter((b) => b.y + b.h > 0);

    // Update enemies
    enemies.forEach((e) => (e.y += e.speed));

    // Bullet vs Enemy collisions
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        for (let j = bullets.length - 1; j >= 0; j--) {
            if (isColliding(e, bullets[j])) {
                bullets.splice(j, 1);
                e.hp--;
                if (e.hp <= 0) {
                    createExplosion(e.x + e.w / 2, e.y + e.h / 2, e.color);
                    enemies.splice(i, 1);
                    score += 10;
                    level = Math.floor(score / 120) + 1;
                    playTone(260, "square", 0.1, 0.05);
                    updateHUD();
                }
                break;
            }
        }
    }

    // Enemy vs Player or bottom edge
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (isColliding(e, player) || e.y > canvas.height) {
            createExplosion(e.x + e.w / 2, Math.min(e.y, canvas.height - 10), "#f43f5e");
            enemies.splice(i, 1);
            lives--;
            playTone(120, "sawtooth", 0.25, 0.09);
            updateHUD();
            if (lives <= 0) {
                endGame();
                return;
            }
        }
    }

    // Update particles
    particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
    });
    particles = particles.filter((p) => p.life > 0);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw stars
    ctx.fillStyle = "#ffffff";
    stars.forEach((s) => {
        ctx.globalAlpha = 0.6;
        ctx.fillRect(s.x, s.y, s.r, s.r);
    });
    ctx.globalAlpha = 1;

    // Draw bullets
    ctx.fillStyle = "#fde047";
    bullets.forEach((b) => {
        ctx.fillRect(b.x, b.y, b.w, b.h);
    });

    drawEnemies();
    if (running) drawPlayer();

    // Draw particles
    particles.forEach((p) => {
        ctx.globalAlpha = p.life / 40;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 4, 4);
    });
    ctx.globalAlpha = 1;
}

function loop() {
    update();
    draw();
    if (running) requestAnimationFrame(loop);
}

function startGame() {
    resetGame();
    running = true;
    startScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    if (audioCtx.state === "suspended") audioCtx.resume();
    loop();
}

// Keyboard listeners
window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
    if (e.key === " " && running) fireBullet();
});

window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
});

// Touch / Button listeners
const bindBtn = (btn, dir) => {
    btn.addEventListener("pointerdown", () => (keys[dir] = true));
    btn.addEventListener("pointerup", () => (keys[dir] = false));
    btn.addEventListener("pointerleave", () => (keys[dir] = false));
};
bindBtn(leftBtn, "left");
bindBtn(rightBtn, "right");

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

// Initial star draw
draw();