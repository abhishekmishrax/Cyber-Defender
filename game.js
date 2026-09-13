/**
 * CYBER DEFENDER - Frontend Game Engine
 * HTML5 Canvas 60FPS Game Loop + Web Audio Synthesizer + REST API
 */

// --- 1. SOUND SYNTHESIZER (Web Audio API) ---
class SoundController {
    constructor() {
        this.ctx = null;
    }

    init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    playLaser() {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(110, this.ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.12);
    }

    playEnemyLaser() {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(300, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.18);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.18);
    }

    playExplosion(big = false) {
        if (!this.ctx) return;
        const dur = big ? 0.4 : 0.2;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(big ? 180 : 120, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(20, this.ctx.currentTime + dur);
        gain.gain.setValueAtTime(big ? 0.35 : 0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + dur);
    }

    playPowerup() {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(330, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(660, this.ctx.currentTime + 0.1);
        osc.frequency.linearRampToValueAtTime(990, this.ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.25);
    }
}

const sounds = new SoundController();

// --- 2. GAME ENGINE SETUP ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state variables
let gameState = 'START'; // 'START' | 'PLAYING' | 'GAMEOVER'
let score = 0;
let lives = 3;
let wave = 1;
let enemiesDefeated = 0;
let lastShotTime = 0;
let pilotName = "PILOT_ONE";
let bombsAvailable = 1;

// Particles, floating texts, stars
const particles = [];
const floatingTexts = [];
const stars = [];

// Input controls
const keys = {};

// Initialize parallax stars
for (let i = 0; i < 90; i++) {
    stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 2 + 0.5,
        color: Math.random() > 0.4 ? '#00f3ff' : '#ffffff'
    });
}

// --- 3. ENTITIES ---
class Player {
    constructor() {
        this.reset();
    }

    reset() {
        this.width = 34;
        this.height = 36;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - 80;
        this.vx = 0;
        this.vy = 0;
        this.speed = 5.5;
        this.maxShield = 100;
        this.shield = 100;
        this.weaponLevel = 1; // 1: single, 2: dual, 3: triple
        this.weaponTimer = 0;
        this.invulnerable = 0;
    }

    update() {
        // Horizontal & vertical movement with friction
        let targetVx = 0;
        let targetVy = 0;

        if (keys['ArrowLeft'] || keys['KeyA']) targetVx -= this.speed;
        if (keys['ArrowRight'] || keys['KeyD']) targetVx += this.speed;
        if (keys['ArrowUp'] || keys['KeyW']) targetVy -= this.speed;
        if (keys['ArrowDown'] || keys['KeyS']) targetVy += this.speed;

        this.vx += (targetVx - this.vx) * 0.25;
        this.vy += (targetVy - this.vy) * 0.25;

        this.x += this.vx;
        this.y += this.vy;

        // Boundary clamping
        if (this.x < 10) this.x = 10;
        if (this.x + this.width > canvas.width - 10) this.x = canvas.width - this.width - 10;
        if (this.y < 50) this.y = 50;
        if (this.y + this.height > canvas.height - 20) this.y = canvas.height - this.height - 20;

        // Thruster particles
        if (Math.random() < 0.8) {
            particles.push(new Particle(
                this.x + this.width / 2 + (Math.random() * 6 - 3),
                this.y + this.height - 2,
                (Math.random() - 0.5) * 1.5,
                Math.random() * 3 + 2,
                Math.random() * 3 + 2,
                '#00f3ff',
                20
            ));
        }

        // Weapon timer countdown
        if (this.weaponTimer > 0) {
            this.weaponTimer--;
            if (this.weaponTimer <= 0) {
                this.weaponLevel = 1;
            }
        }

        if (this.invulnerable > 0) this.invulnerable--;
    }

    draw(ctx) {
        if (this.invulnerable > 0 && Math.floor(Date.now() / 80) % 2 === 0) {
            return; // flicker during invulnerability
        }

        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);

        // Player Spaceship Vector Design
        ctx.fillStyle = '#00f3ff';
        ctx.shadowColor = '#00f3ff';
        ctx.shadowBlur = 12;

        ctx.beginPath();
        ctx.moveTo(0, -this.height / 2);
        ctx.lineTo(this.width / 2, this.height / 2);
        ctx.lineTo(0, this.height / 2 - 8);
        ctx.lineTo(-this.width / 2, this.height / 2);
        ctx.closePath();
        ctx.fill();

        // Cockpit
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, -2, 4, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Shield aura
        if (this.shield > 30) {
            ctx.strokeStyle = `rgba(0, 243, 255, ${this.shield / 150})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, this.width - 2, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();
    }

    takeDamage(amount) {
        if (this.invulnerable > 0) return;

        sounds.playExplosion(false);
        this.shield -= amount;

        if (this.shield <= 0) {
            lives--;
            updateLivesHUD();
            createExplosion(this.x + this.width / 2, this.y + this.height / 2, '#00f3ff', 30);
            if (lives <= 0) {
                endGame();
            } else {
                this.shield = 100;
                this.invulnerable = 90;
                floatingTexts.push(new FloatingText("RESPAWNED!", this.x, this.y - 20, '#ff007f'));
            }
        }
        updateShieldHUD();
    }
}

class Bullet {
    constructor(x, y, vx, vy, isEnemy = false, color = '#00f3ff') {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.isEnemy = isEnemy;
        this.color = color;
        this.radius = isEnemy ? 4 : 3;
        this.active = true;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.y < -20 || this.y > canvas.height + 20 || this.x < -20 || this.x > canvas.width + 20) {
            this.active = false;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class Enemy {
    constructor(type = 'DRONE') {
        this.type = type;
        this.active = true;
        this.spawn();
    }

    spawn() {
        if (this.type === 'DRONE') {
            this.width = 26;
            this.height = 26;
            this.hp = 1;
            this.speed = 2.4 + Math.random() * 1.5;
            this.scoreVal = 100;
            this.color = '#ff007f';
            this.x = Math.random() * (canvas.width - 60) + 30;
            this.y = -30;
            this.vx = (Math.random() - 0.5) * 1.5;
            this.vy = this.speed;
        } else if (this.type === 'CRUISER') {
            this.width = 44;
            this.height = 40;
            this.hp = 4;
            this.speed = 1.4;
            this.scoreVal = 250;
            this.color = '#ffe600';
            this.x = Math.random() * (canvas.width - 80) + 40;
            this.y = -45;
            this.vx = (Math.random() > 0.5 ? 1 : -1) * 1.2;
            this.vy = this.speed;
            this.shootCooldown = Math.floor(Math.random() * 60) + 60;
        } else if (this.type === 'BOSS') {
            this.width = 90;
            this.height = 65;
            this.hp = 30 + wave * 5;
            this.maxHp = this.hp;
            this.speed = 1;
            this.scoreVal = 2000;
            this.color = '#ff3344';
            this.x = canvas.width / 2 - 45;
            this.y = -80;
            this.vx = 2;
            this.vy = 0.8;
            this.shootCooldown = 40;
        }
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;

        if (this.type === 'CRUISER') {
            if (this.x < 30 || this.x > canvas.width - 70) this.vx *= -1;
            this.shootCooldown--;
            if (this.shootCooldown <= 0 && this.y > 40 && this.y < canvas.height - 150) {
                this.shootCooldown = 90;
                enemyBullets.push(new Bullet(this.x + this.width / 2, this.y + this.height, 0, 4, true, '#ffe600'));
                sounds.playEnemyLaser();
            }
        }

        if (this.type === 'BOSS') {
            if (this.y < 80) this.vy = 0.8; else this.vy = 0;
            if (this.x < 40 || this.x > canvas.width - 130) this.vx *= -1;
            this.shootCooldown--;
            if (this.shootCooldown <= 0) {
                this.shootCooldown = 50;
                enemyBullets.push(new Bullet(this.x + 20, this.y + this.height, -1.5, 4.5, true, '#ff3344'));
                enemyBullets.push(new Bullet(this.x + this.width / 2, this.y + this.height, 0, 5, true, '#ff3344'));
                enemyBullets.push(new Bullet(this.x + this.width - 20, this.y + this.height, 1.5, 4.5, true, '#ff3344'));
                sounds.playEnemyLaser();
            }
        }

        if (this.y > canvas.height + 40) {
            this.active = false;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;

        if (this.type === 'DRONE') {
            ctx.beginPath();
            ctx.moveTo(0, this.height / 2);
            ctx.lineTo(-this.width / 2, -this.height / 2);
            ctx.lineTo(0, -this.height / 4);
            ctx.lineTo(this.width / 2, -this.height / 2);
            ctx.closePath();
            ctx.fill();
        } else if (this.type === 'CRUISER') {
            ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
            ctx.fillStyle = '#080812';
            ctx.fillRect(-this.width / 4, -this.height / 4, this.width / 2, this.height / 2);
        } else if (this.type === 'BOSS') {
            // Boss Battleship
            ctx.beginPath();
            ctx.moveTo(-this.width / 2, -this.height / 2);
            ctx.lineTo(this.width / 2, -this.height / 2);
            ctx.lineTo(this.width / 3, this.height / 2);
            ctx.lineTo(-this.width / 3, this.height / 2);
            ctx.closePath();
            ctx.fill();

            // Boss Health Bar
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.fillRect(-this.width / 2, -this.height / 2 - 12, this.width, 6);
            ctx.fillStyle = '#39ff14';
            ctx.fillRect(-this.width / 2, -this.height / 2 - 12, (this.hp / this.maxHp) * this.width, 6);
        }

        ctx.restore();
    }
}

class Powerup {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'SHIELD', 'WEAPON', 'BOMB'
        this.active = true;
        this.radius = 12;
        this.vy = 1.8;
    }

    update() {
        this.y += this.vy;
        if (this.y > canvas.height + 30) this.active = false;
    }

    draw(ctx) {
        ctx.save();
        ctx.shadowBlur = 10;
        let icon = '⚡';
        if (this.type === 'SHIELD') { ctx.fillStyle = '#00f3ff'; ctx.shadowColor = '#00f3ff'; icon = '🛡️'; }
        else if (this.type === 'WEAPON') { ctx.fillStyle = '#ffe600'; ctx.shadowColor = '#ffe600'; icon = '⚡'; }
        else if (this.type === 'BOMB') { ctx.fillStyle = '#ff007f'; ctx.shadowColor = '#ff007f'; icon = '💣'; }

        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, this.x, this.y);
        ctx.restore();
    }
}

class Particle {
    constructor(x, y, vx, vy, size, color, maxLife) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.size = size;
        this.color = color;
        this.life = maxLife;
        this.maxLife = maxLife;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class FloatingText {
    constructor(text, x, y, color) {
        this.text = text;
        this.x = x;
        this.y = y;
        this.color = color;
        this.life = 40;
    }

    update() {
        this.y -= 1;
        this.life--;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life / 40);
        ctx.fillStyle = this.color;
        ctx.font = 'bold 13px Orbitron, monospace';
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

function createExplosion(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 1;
        particles.push(new Particle(
            x, y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            Math.random() * 3 + 1,
            color,
            Math.floor(Math.random() * 20 + 20)
        ));
    }
}

// Collections
const player = new Player();
let playerBullets = [];
let enemyBullets = [];
let enemies = [];
let powerups = [];

// --- 4. WAVE & SPAWN MANAGEMENT ---
let enemySpawnTimer = 0;
let bossSpawnedThisWave = false;

function spawnEnemies() {
    enemySpawnTimer--;
    if (enemySpawnTimer <= 0) {
        enemySpawnTimer = Math.max(25, 90 - wave * 6);

        if (wave % 5 === 0 && !bossSpawnedThisWave) {
            enemies.push(new Enemy('BOSS'));
            bossSpawnedThisWave = true;
            floatingTexts.push(new FloatingText("WARNING: DREADNOUGHT APPROACHING", canvas.width / 2 - 120, 100, '#ff3344'));
        } else {
            const pick = Math.random();
            if (pick < 0.65) {
                enemies.push(new Enemy('DRONE'));
            } else {
                enemies.push(new Enemy('CRUISER'));
            }
        }
    }
}

// --- 5. COMBAT & COLLISION HANDLING ---
function fireLaser() {
    const now = Date.now();
    if (now - lastShotTime < 140) return; // Fire rate limit
    lastShotTime = now;
    sounds.playLaser();

    const tipX = player.x + player.width / 2;
    const tipY = player.y;

    if (player.weaponLevel === 1) {
        playerBullets.push(new Bullet(tipX, tipY, 0, -8, false, '#00f3ff'));
    } else if (player.weaponLevel === 2) {
        playerBullets.push(new Bullet(player.x + 4, tipY + 6, 0, -8, false, '#ffe600'));
        playerBullets.push(new Bullet(player.x + player.width - 4, tipY + 6, 0, -8, false, '#ffe600'));
    } else if (player.weaponLevel >= 3) {
        playerBullets.push(new Bullet(tipX, tipY, 0, -8.5, false, '#ff007f'));
        playerBullets.push(new Bullet(tipX, tipY, -2, -8, false, '#ff007f'));
        playerBullets.push(new Bullet(tipX, tipY, 2, -8, false, '#ff007f'));
    }
}

function triggerBomb() {
    if (bombsAvailable <= 0) return;
    bombsAvailable--;
    sounds.playExplosion(true);

    // Screen flash effect
    createExplosion(canvas.width / 2, canvas.height / 2, '#ff007f', 60);

    // Clear all enemy bullets
    enemyBullets = [];

    // Damage all visible enemies
    enemies.forEach(e => {
        e.hp -= 15;
        if (e.hp <= 0) {
            e.active = false;
            score += e.scoreVal;
            enemiesDefeated++;
        }
    });

    floatingTexts.push(new FloatingText("SMART BOMB DETONATED!", canvas.width / 2 - 80, canvas.height / 2, '#ff007f'));
    updateScoreHUD();
}

function checkCollisions() {
    // 1. Player Bullets hitting Enemies
    playerBullets.forEach(b => {
        enemies.forEach(e => {
            if (!b.active || !e.active) return;
            if (b.x > e.x && b.x < e.x + e.width && b.y > e.y && b.y < e.y + e.height) {
                b.active = false;
                e.hp--;
                createExplosion(b.x, b.y, e.color, 6);

                if (e.hp <= 0) {
                    e.active = false;
                    score += e.scoreVal;
                    enemiesDefeated++;
                    sounds.playExplosion(e.type === 'BOSS');
                    createExplosion(e.x + e.width / 2, e.y + e.height / 2, e.color, 24);
                    floatingTexts.push(new FloatingText(`+${e.scoreVal}`, e.x, e.y, '#39ff14'));

                    // Chance to drop powerup
                    if (Math.random() < 0.22) {
                        const types = ['SHIELD', 'WEAPON', 'BOMB'];
                        const chosen = types[Math.floor(Math.random() * types.length)];
                        powerups.push(new Powerup(e.x + e.width / 2, e.y + e.height / 2, chosen));
                    }

                    // Check wave progression
                    if (enemiesDefeated % 15 === 0) {
                        wave++;
                        bossSpawnedThisWave = false;
                        updateWaveHUD();
                        floatingTexts.push(new FloatingText(`WAVE ${wave} REACHED!`, canvas.width / 2 - 60, canvas.height / 2, '#ffe600'));
                    }
                    updateScoreHUD();
                }
            }
        });
    });

    // 2. Enemy Bullets hitting Player
    enemyBullets.forEach(b => {
        if (!b.active) return;
        const dx = b.x - (player.x + player.width / 2);
        const dy = b.y - (player.y + player.height / 2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < player.width / 2) {
            b.active = false;
            player.takeDamage(20);
        }
    });

    // 3. Enemies colliding with Player directly
    enemies.forEach(e => {
        if (!e.active) return;
        if (player.x < e.x + e.width && player.x + player.width > e.x &&
            player.y < e.y + e.height && player.y + player.height > e.y) {
            e.hp -= 2;
            if (e.hp <= 0) e.active = false;
            player.takeDamage(35);
        }
    });

    // 4. Player picking up Powerups
    powerups.forEach(p => {
        if (!p.active) return;
        const dx = p.x - (player.x + player.width / 2);
        const dy = p.y - (player.y + player.height / 2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < player.width / 2 + p.radius) {
            p.active = false;
            sounds.playPowerup();
            if (p.type === 'SHIELD') {
                player.shield = Math.min(100, player.shield + 40);
                updateShieldHUD();
                floatingTexts.push(new FloatingText("SHIELD RESTORED!", p.x, p.y, '#00f3ff'));
            } else if (p.type === 'WEAPON') {
                player.weaponLevel = Math.min(3, player.weaponLevel + 1);
                player.weaponTimer = 600; // 10 seconds of upgraded fire
                floatingTexts.push(new FloatingText("WEAPON OVERCHARGED!", p.x, p.y, '#ffe600'));
            } else if (p.type === 'BOMB') {
                bombsAvailable++;
                floatingTexts.push(new FloatingText("+1 SMART BOMB", p.x, p.y, '#ff007f'));
            }
        }
    });
}

// --- 6. HUD & OVERLAY INTERFACE ---
function updateScoreHUD() {
    document.getElementById('scoreVal').innerText = score.toLocaleString();
}

function updateShieldHUD() {
    const fill = document.getElementById('shieldBar');
    fill.style.width = `${Math.max(0, player.shield)}%`;
    if (player.shield < 30) {
        fill.style.background = '#ff3344';
    } else {
        fill.style.background = 'linear-gradient(90deg, #00f3ff, #39ff14)';
    }
}

function updateLivesHUD() {
    let hearts = '';
    for (let i = 0; i < lives; i++) hearts += '♥';
    document.getElementById('livesVal').innerText = hearts || '☠';
}

function updateWaveHUD() {
    document.getElementById('waveVal').innerText = wave;
}

// --- 7. MAIN GAME LOOP ---
function gameLoop() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw Starfield
    ctx.fillStyle = '#ffffff';
    stars.forEach(s => {
        s.y += s.speed;
        if (s.y > canvas.height) {
            s.y = 0;
            s.x = Math.random() * canvas.width;
        }
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x, s.y, s.size, s.size);
    });

    if (gameState === 'PLAYING') {
        // Handle sustained fire
        if (keys['Space']) {
            fireLaser();
        }

        // Updates
        player.update();
        spawnEnemies();

        playerBullets.forEach(b => b.update());
        enemyBullets.forEach(b => b.update());
        enemies.forEach(e => e.update());
        powerups.forEach(p => p.update());
        particles.forEach(pt => pt.update());
        floatingTexts.forEach(ft => ft.update());

        checkCollisions();

        // Cleanup inactive entities
        playerBullets = playerBullets.filter(b => b.active);
        enemyBullets = enemyBullets.filter(b => b.active);
        enemies = enemies.filter(e => e.active);
        powerups = powerups.filter(p => p.active);
        for (let i = particles.length - 1; i >= 0; i--) {
            if (particles[i].life <= 0) particles.splice(i, 1);
        }
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
            if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1);
        }

        // Draw entities
        powerups.forEach(p => p.draw(ctx));
        enemies.forEach(e => e.draw(ctx));
        playerBullets.forEach(b => b.draw(ctx));
        enemyBullets.forEach(b => b.draw(ctx));
        player.draw(ctx);
        particles.forEach(pt => pt.draw(ctx));
        floatingTexts.forEach(ft => ft.draw(ctx));
    }

    requestAnimationFrame(gameLoop);
}

// --- 8. GAME FLOW & BACKEND API INTEGRATION ---
function getLocalScores() {
    try {
        const stored = localStorage.getItem('cyber_defender_scores');
        if (stored) return JSON.parse(stored);
    } catch (e) {}
    return [
        { name: "CYBER_ACE", score: 15400, wave: 8, date: new Date().toISOString() },
        { name: "NEO_PILOT", score: 11200, wave: 6, date: new Date().toISOString() },
        { name: "STAR_HUNTER", score: 8500, wave: 4, date: new Date().toISOString() },
        { name: "VOID_WALKER", score: 6200, wave: 3, date: new Date().toISOString() },
        { name: "ROOKIE_ONE", score: 3100, wave: 2, date: new Date().toISOString() }
    ];
}

function saveLocalScore(name, score, wave) {
    const scores = getLocalScores();
    scores.push({
        name: name || 'PILOT',
        score: score,
        wave: wave,
        date: new Date().toISOString()
    });
    scores.sort((a, b) => b.score - a.score);
    const trimmed = scores.slice(0, 20);
    try {
        localStorage.setItem('cyber_defender_scores', JSON.stringify(trimmed));
    } catch (e) {}
    const rank = trimmed.findIndex(s => s.score === score && s.name === name) + 1;
    return { rank, topScores: trimmed };
}

function startGame() {
    sounds.init();
    pilotName = document.getElementById('pilotNameInput').value.trim() || 'PILOT_ONE';
    document.getElementById('startScreen').classList.remove('active');
    document.getElementById('gameOverScreen').classList.remove('active');
    document.getElementById('leaderboardModal').classList.remove('active');

    score = 0;
    lives = 3;
    wave = 1;
    enemiesDefeated = 0;
    bombsAvailable = 1;
    playerBullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    player.reset();

    updateScoreHUD();
    updateShieldHUD();
    updateLivesHUD();
    updateWaveHUD();

    gameState = 'PLAYING';
}

function endGame() {
    gameState = 'GAMEOVER';
    document.getElementById('finalScoreVal').innerText = score.toLocaleString();
    document.getElementById('finalWaveVal').innerText = wave;
    document.getElementById('finalKillsVal').innerText = enemiesDefeated;
    document.getElementById('gameOverScreen').classList.add('active');

    // POST Score to Server, fallback to LocalStorage for GitHub Pages
    const statusMsg = document.getElementById('submissionStatus');
    statusMsg.innerText = "Transmitting telemetry...";

    fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: pilotName,
            score: score,
            wave: wave
        })
    })
    .then(res => {
        if (!res.ok) throw new Error("HTTP error " + res.status);
        return res.json();
    })
    .then(data => {
        if (data.rank) {
            statusMsg.innerHTML = `MISSION LOGGED! Rank: <strong class="neon-yellow">#${data.rank}</strong> in global mainframe.`;
        } else {
            statusMsg.innerText = "Score recorded successfully.";
        }
    })
    .catch(err => {
        // Fallback to client-side localStorage on GitHub Pages
        const localResult = saveLocalScore(pilotName, score, wave);
        statusMsg.innerHTML = `SAVED TO LOGS! Personal Rank: <strong class="neon-yellow">#${localResult.rank}</strong>.`;
    });
}

// Fetch Leaderboard with GitHub Pages LocalStorage fallback
function loadLeaderboard() {
    const modal = document.getElementById('leaderboardModal');
    const tbody = document.getElementById('leaderboardBody');
    modal.classList.add('active');
    tbody.innerHTML = '<tr><td colspan="5">Decrypting leaderboard data...</td></tr>';

    fetch('/api/leaderboard')
        .then(res => {
            if (!res.ok) throw new Error("HTTP " + res.status);
            return res.json();
        })
        .then(data => renderLeaderboardTable(tbody, data))
        .catch(err => {
            // Fallback for static hosting (GitHub Pages)
            const localData = getLocalScores();
            renderLeaderboardTable(tbody, localData);
        });
}

function renderLeaderboardTable(tbody, data) {
    if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5">No pilots registered yet.</td></tr>';
        return;
    }
    tbody.innerHTML = data.slice(0, 10).map((entry, idx) => {
        const dateStr = new Date(entry.date).toLocaleDateString();
        const rankClass = idx === 0 ? 'neon-yellow' : idx === 1 ? 'neon-blue' : idx === 2 ? 'neon-green' : '';
        return `
            <tr>
                <td class="${rankClass}">#${idx + 1}</td>
                <td><strong>${escapeHtml(entry.name)}</strong></td>
                <td class="neon-blue">${entry.score.toLocaleString()}</td>
                <td>Wave ${entry.wave || 1}</td>
                <td style="color:#8c9eb5;">${dateStr}</td>
            </tr>
        `;
    }).join('');
}

function escapeHtml(str) {
    return (str || '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

// --- 9. EVENT LISTENERS ---
window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'KeyB' && gameState === 'PLAYING') {
        triggerBomb();
    }
});

window.addEventListener('keyup', e => {
    keys[e.code] = false;
});

// Canvas click fire
canvas.addEventListener('mousedown', () => {
    if (gameState === 'PLAYING') fireLaser();
});

// Button events
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);
document.getElementById('menuBtn').addEventListener('click', () => {
    document.getElementById('gameOverScreen').classList.remove('active');
    document.getElementById('startScreen').classList.add('active');
    gameState = 'START';
});

document.getElementById('viewLeaderboardBtn').addEventListener('click', loadLeaderboard);
document.getElementById('closeLeaderboardBtn').addEventListener('click', () => {
    document.getElementById('leaderboardModal').classList.remove('active');
});

// Mobile virtual buttons
const touchMap = {
    'btnUp': 'ArrowUp',
    'btnDown': 'ArrowDown',
    'btnLeft': 'ArrowLeft',
    'btnRight': 'ArrowRight'
};

Object.entries(touchMap).forEach(([btnId, keyCode]) => {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); keys[keyCode] = true; });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); keys[keyCode] = false; });
});

document.getElementById('btnFire').addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (gameState === 'PLAYING') fireLaser();
});

document.getElementById('btnBomb').addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (gameState === 'PLAYING') triggerBomb();
});

// Start game loop immediately
requestAnimationFrame(gameLoop);
