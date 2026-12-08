
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const levelDisplay = document.getElementById("levelDisplay");
const angleDisplay = document.getElementById("angleDisplay");
const lightStatus = document.getElementById("lightStatus");
const livesDisplay = document.getElementById("livesDisplay");
const targetCountDisplay = document.getElementById("targetCount");
const restartButton = document.getElementById("restartButton");
const nextLevelButton = document.getElementById("nextLevelButton");

let keys = {};
let touchControls = {
    left: false,
    right: false,
    jump: false,
    rotateLeft: false,
    rotateRight: false
};

let angle = 0;
let lives = 3;
let currentLevel = 1;
let gameState = "PLAYING";
let targets = [];
let platforms = [];
let targetLocked = false;
let lastTime = 0;
let animationTime = 0;
let particles = [];
let audioContext = null;
let previousLocked = false;

// SOUND EFFECT SYSTEM
function playSound(type) {
    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        const now = audioContext.currentTime;

        const sounds = {
            jump: { frequency: 420, duration: 0.12, end: 650 },
            target: { frequency: 650, duration: 0.35, end: 950 },
            crumble: { frequency: 180, duration: 0.3, end: 70 },
            life: { frequency: 300, duration: 0.45, end: 100 },
            complete: { frequency: 520, duration: 0.7, end: 900 },
            gameover: { frequency: 300, duration: 0.7, end: 90 }
        };

        const sound = sounds[type];
        if (!sound) return;

        oscillator.type = type === "crumble" ? "sawtooth" : "sine";
        oscillator.frequency.setValueAtTime(sound.frequency, now);
        oscillator.frequency.exponentialRampToValueAtTime(
            sound.end,
            now + sound.duration
        );

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + sound.duration
        );

        oscillator.start(now);
        oscillator.stop(now + sound.duration);
    } catch (error) {
        // Game continues even if sound is unavailable.
    }
}

// PARTICLE EFFECTS
function createParticles(x, y, color, amount = 16) {
    for (let i = 0; i < amount; i++) {
        const direction = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3;

        particles.push({
            x,
            y,
            vx: Math.cos(direction) * speed,
            vy: Math.sin(direction) * speed,
            size: 2 + Math.random() * 4,
            life: 1,
            color
        });
    }
}

function updateParticles(deltaTime) {
    for (const particle of particles) {
        particle.x += particle.vx * deltaTime;
        particle.y += particle.vy * deltaTime;
        particle.vy += 0.04 * deltaTime;
        particle.life -= 0.025 * deltaTime;
    }

    particles = particles.filter(particle => particle.life > 0);
}

function drawParticles() {
    for (const particle of particles) {
        ctx.globalAlpha = particle.life;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(
            particle.x,
            particle.y,
            particle.size,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }

    ctx.globalAlpha = 1;
}

const player = {
    x: 50,
    y: 408,
    width: 28,
    height: 42,
    speed: 3.6,
    velocityY: 0,
    onGround: false
};

const source = { x: 110, y: 200 };

const exit = {
    x: 835,
    y: 408,
    width: 35,
    height: 42
};

// MOBILE TOUCH CONTROLS
function setupTouchButton(id, control) {
    const button = document.getElementById(id);
    if (!button) return;

    button.addEventListener("pointerdown", function(event) {
        event.preventDefault();
        touchControls[control] = true;
        button.setPointerCapture(event.pointerId);

        if (control === "jump") {
            jumpPlayer();
        }
    });

    function releaseControl(event) {
        event.preventDefault();
        touchControls[control] = false;
    }

    button.addEventListener("pointerup", releaseControl);
    button.addEventListener("pointercancel", releaseControl);
    button.addEventListener("lostpointercapture", function() {
        touchControls[control] = false;
    });
}

setupTouchButton("leftBtn", "left");
setupTouchButton("rightBtn", "right");
setupTouchButton("jumpBtn", "jump");
setupTouchButton("rotateLeftBtn", "rotateLeft");
setupTouchButton("rotateRightBtn", "rotateRight");

// LEVEL 1
function createLevelOne() {
    currentLevel = 1;

    targets = [
        { x: 780, y: 200, width: 42, height: 65, hit: false }
    ];

    platforms = [
        { x: 0, y: 450, width: 270, unstable: false, state: "stable", time: 0 },
        { x: 270, y: 450, width: 90, unstable: true, state: "stable", time: 0 },
        { x: 360, y: 450, width: 260, unstable: false, state: "stable", time: 0 },
        { x: 620, y: 450, width: 90, unstable: true, state: "stable", time: 0 },
        { x: 710, y: 450, width: 190, unstable: false, state: "stable", time: 0 }
    ];

    startLevel();
}

// LEVEL 2
function createLevelTwo() {
    currentLevel = 2;

    targets = [
        { x: 560, y: 200, width: 42, height: 65, hit: false },
        { x: 770, y: 200, width: 42, height: 65, hit: false }
    ];

    platforms = [
        { x: 0, y: 450, width: 210, unstable: false, state: "stable", time: 0 },
        { x: 210, y: 450, width: 90, unstable: true, state: "stable", time: 0 },
        { x: 300, y: 450, width: 170, unstable: false, state: "stable", time: 0 },
        { x: 470, y: 450, width: 90, unstable: true, state: "stable", time: 0 },
        { x: 560, y: 450, width: 150, unstable: false, state: "stable", time: 0 },
        { x: 710, y: 450, width: 90, unstable: true, state: "stable", time: 0 },
        { x: 800, y: 450, width: 100, unstable: false, state: "stable", time: 0 }
    ];

    startLevel();
}

function startLevel() {
    player.x = 50;
    player.y = 408;
    player.velocityY = 0;
    player.onGround = false;

    angle = 0;
    targetLocked = false;
    previousLocked = false;
    gameState = "PLAYING";
    keys = {};
    particles = [];

    touchControls.left = false;
    touchControls.right = false;
    touchControls.jump = false;
    touchControls.rotateLeft = false;
    touchControls.rotateRight = false;

    nextLevelButton.hidden = true;
}

function restartGame() {
    lives = 3;
    createLevelOne();
}

function jumpPlayer() {
    if (player.onGround && gameState === "PLAYING") {
        player.velocityY = -10.5;
        player.onGround = false;
        playSound("jump");
        createParticles(
            player.x + player.width / 2,
            player.y + player.height,
            "#e9bd72",
            6
        );
    }
}

// KEYBOARD CONTROLS
window.addEventListener("keydown", function(event) {
    const key = event.key.toLowerCase();

    if (key.startsWith("arrow") || key === " ") {
        event.preventDefault();
    }

    keys[key] = true;

    if (key === "r") {
        restartGame();
    }

    if (key === " " || key === "arrowup" || key === "w") {
        jumpPlayer();
    }
});

window.addEventListener("keyup", function(event) {
    keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", function() {
    keys = {};
    touchControls.left = false;
    touchControls.right = false;
    touchControls.jump = false;
    touchControls.rotateLeft = false;
    touchControls.rotateRight = false;
});

// PLAYER MOVEMENT
function movePlayer() {
    if (keys["arrowleft"] || keys["a"] || touchControls.left) {
        player.x -= player.speed;
    }

    if (keys["arrowright"] || keys["d"] || touchControls.right) {
        player.x += player.speed;
    }

    player.x = Math.max(0, Math.min(W - player.width, player.x));
}

// PHYSICS
function updatePhysics(timestamp, deltaTime) {
    const previousBottom = player.y + player.height;

    player.velocityY += 0.45 * deltaTime;
    player.velocityY = Math.min(player.velocityY, 10);
    player.y += player.velocityY * deltaTime;

    player.onGround = false;

    for (const platform of platforms) {
        if (platform.state === "gone") continue;

        const horizontalOverlap =
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width;

        const crossedTop =
            previousBottom <= platform.y &&
            player.y + player.height >= platform.y &&
            player.velocityY >= 0;

        if (horizontalOverlap && crossedTop) {
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;

            if (platform.unstable && platform.state === "stable") {
                platform.state = "crumbling";
                platform.time = timestamp;
            }

            break;
        }
    }

    for (const platform of platforms) {
        if (
            platform.state === "crumbling" &&
            timestamp - platform.time >= 2000
        ) {
            platform.state = "gone";
            playSound("crumble");
            createParticles(
                platform.x + platform.width / 2,
                platform.y,
                "#c17b48",
                14
            );
        }
    }

    if (player.y > H + 30) {
        loseLife();
    }
}

function loseLife() {
    lives--;
    playSound("life");
    createParticles(
        player.x + player.width / 2,
        player.y + player.height / 2,
        "#ff7777",
        18
    );

    if (lives <= 0) {
        gameState = "GAME_OVER";
        nextLevelButton.hidden = true;
        playSound("gameover");
    } else {
        player.x = 50;
        player.y = 408;
        player.velocityY = 0;
        player.onGround = false;
    }
}

// LIGHT ROTATION
function updateCollimator() {
    if (keys["q"] || touchControls.rotateLeft) angle -= 0.008;
    if (keys["e"] || touchControls.rotateRight) angle += 0.008;

    angle = Math.max(-0.45, Math.min(0.45, angle));
}

// TARGET ALIGNMENT
function checkTargets() {
    let hitCount = 0;

    for (const target of targets) {
        const distance = target.x - source.x;
        const rayY = source.y + Math.tan(angle) * distance;

        target.hit =
            rayY >= target.y + 12 &&
            rayY <= target.y + target.height - 12;

        if (target.hit) hitCount++;
    }

    targetLocked = hitCount === targets.length;

    if (targetLocked && !previousLocked) {
        playSound("target");

        for (const target of targets) {
            createParticles(
                target.x + target.width / 2,
                target.y + target.height / 2,
                "#9cffb0",
                20
            );
        }
    }

    previousLocked = targetLocked;
}

// EXIT
function checkExit() {
    const playerAtExit =
        player.x + player.width >= exit.x &&
        player.y + player.height >= exit.y &&
        player.y + player.height <= exit.y + exit.height + 8;

    if (targetLocked && playerAtExit && gameState === "PLAYING") {
        gameState = currentLevel === 1
            ? "LEVEL_COMPLETE"
            : "GAME_COMPLETED";

        playSound("complete");
        createParticles(
            exit.x + exit.width / 2,
            exit.y + exit.height / 2,
            "#aaffbb",
            35
        );

        if (currentLevel === 1) {
            nextLevelButton.hidden = false;
        }
    }
}

// BACKGROUND
function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, "#49301d");
    gradient.addColorStop(1, "#17120e");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#65452c";
    ctx.beginPath();
    ctx.arc(450, 260, 420, Math.PI, 0);
    ctx.fill();

    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(450, 260, 110 + i * 65, Math.PI, 0);
        ctx.strokeStyle = "#bd9864";
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    ctx.fillStyle = "#49301d";
    ctx.fillRect(0, 260, W, 190);

    for (let x = 30; x < W; x += 210) {
        ctx.fillStyle = "#b58a56";
        ctx.fillRect(x, 260, 22, 190);
        ctx.fillRect(x - 8, 255, 38, 12);
    }

    ctx.fillStyle = "#382417";
    ctx.fillRect(0, 450, W, 100);
}

// PLATFORMS
function drawPlatforms() {
    for (const platform of platforms) {
        if (platform.state === "gone") continue;

        const shaking = platform.state === "crumbling"
            ? Math.sin(animationTime * 0.04) * 2
            : 0;

        ctx.save();
        ctx.translate(shaking, 0);

        ctx.fillStyle = platform.unstable ? "#b85b36" : "#a87943";
        ctx.fillRect(platform.x, 450, platform.width, 100);

        ctx.strokeStyle = "#f5d28c";
        ctx.lineWidth = 2;
        ctx.strokeRect(platform.x, 450, platform.width, 100);

        if (platform.state === "crumbling") {
            const remaining = Math.max(
                0,
                2 - (performance.now() - platform.time) / 1000
            );

            ctx.fillStyle = "white";
            ctx.font = "bold 13px Georgia";
            ctx.fillText(
                remaining.toFixed(1) + "s",
                platform.x + 10,
                438
            );
        }

        ctx.restore();
    }
}

// LIGHT RAYS
function drawLightRays() {
    const rayColor = targetLocked ? "#9cffb0" : "#ffdb78";
    const pulse = 0.7 + Math.sin(animationTime * 0.006) * 0.2;

    ctx.save();
    ctx.globalAlpha = pulse;

    for (const offset of [-18, 0, 18]) {
        ctx.beginPath();
        ctx.moveTo(source.x, source.y + offset);

        ctx.lineTo(
            source.x + Math.cos(angle) * 900,
            source.y + offset + Math.sin(angle) * 900
        );

        ctx.strokeStyle = rayColor;
        ctx.lineWidth = offset === 0 ? 4 : 2;
        ctx.stroke();
    }

    ctx.restore();

    ctx.save();
    ctx.translate(source.x, source.y);
    ctx.rotate(angle);

    ctx.fillStyle = "#c18b4e";
    ctx.fillRect(-25, -20, 50, 40);

    ctx.fillStyle = "#f5d28c";
    ctx.fillRect(10, -7, 25, 14);

    ctx.restore();
}

// TARGETS
function drawTargets() {
    const pulse = 1 + Math.sin(animationTime * 0.008) * 0.08;

    for (const target of targets) {
        ctx.fillStyle = "#281a10";
        ctx.fillRect(target.x, target.y, target.width, target.height);

        ctx.save();
        ctx.translate(
            target.x + target.width / 2,
            target.y + target.height / 2
        );
        ctx.scale(pulse, pulse);

        ctx.strokeStyle = target.hit ? "#7dff9b" : "#e9bd72";
        ctx.lineWidth = 5;
        ctx.strokeRect(
            -target.width / 2,
            -target.height / 2,
            target.width,
            target.height
        );

        ctx.fillStyle = target.hit ? "#7dff9b" : "#f5d28c";
        ctx.fillRect(-7, -20, 14, 41);

        ctx.restore();
    }
}

// PLAYER
function drawPlayer() {
    const bob = player.onGround
        ? Math.sin(animationTime * 0.01) * 1.5
        : 0;

    ctx.save();
    ctx.translate(0, bob);

    ctx.fillStyle = "#e9bd72";
    ctx.fillRect(player.x, player.y, player.width, player.height);

    ctx.fillStyle = "#281a10";
    ctx.fillRect(player.x + 6, player.y + 9, 5, 5);
    ctx.fillRect(player.x + 18, player.y + 9, 5, 5);

    ctx.restore();
}

// EXIT
function drawExit() {
    const glow = 0.6 + Math.sin(animationTime * 0.008) * 0.3;

    ctx.save();
    ctx.globalAlpha = glow;

    ctx.fillStyle = "#315c3d";
    ctx.fillRect(exit.x, exit.y, exit.width, exit.height);

    ctx.strokeStyle = "#aaffbb";
    ctx.lineWidth = 3;
    ctx.strokeRect(exit.x, exit.y, exit.width, exit.height);

    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Georgia";
    ctx.fillText("EXIT", exit.x - 2, exit.y - 10);
}

// MESSAGES
function drawMessage(title, subtitle) {
    ctx.fillStyle = "rgba(0,0,0,0.82)";
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f5d28c";
    ctx.font = "bold 38px Georgia";
    ctx.fillText(title, W / 2, H / 2);

    ctx.fillStyle = "#ffffff";
    ctx.font = "18px Georgia";
    ctx.fillText(subtitle, W / 2, H / 2 + 42);

    ctx.textAlign = "left";
}

// HUD
function updateHUD() {
    levelDisplay.textContent = String(currentLevel).padStart(2, "0");
    angleDisplay.textContent =
        Math.round(angle * 180 / Math.PI) + "°";

    const hitCount = targets.filter(target => target.hit).length;

    if (targetCountDisplay) {
        targetCountDisplay.textContent =
            hitCount + " / " + targets.length;
    }

    lightStatus.textContent = targetLocked
        ? "TARGETS LOCKED"
        : hitCount > 0
            ? "PARTIAL ALIGNMENT"
            : "ALIGNING";

    livesDisplay.textContent = lives;
}

// MAIN GAME LOOP
function gameLoop(timestamp) {
    const deltaTime = lastTime
        ? Math.min((timestamp - lastTime) / 16.67, 2)
        : 1;

    lastTime = timestamp;
    animationTime += deltaTime * 16.67;

    if (gameState === "PLAYING") {
        movePlayer();
        updatePhysics(timestamp, deltaTime);
        updateCollimator();
        checkTargets();
        checkExit();
    }

    updateParticles(deltaTime);

    drawBackground();
    drawLightRays();
    drawTargets();
    drawPlatforms();
    drawExit();
    drawPlayer();
    drawParticles();
    updateHUD();

    if (gameState === "LEVEL_COMPLETE") {
        drawMessage("LEVEL 1 COMPLETE!", "Press NEXT LEVEL to continue");
    }

    if (gameState === "GAME_COMPLETED") {
        drawMessage("GAME COMPLETED!", "You solved both challenges!");
    }

    if (gameState === "GAME_OVER") {
        drawMessage("GAME OVER", "Press R or RESTART GAME to try again");
    }

    requestAnimationFrame(gameLoop);
}

// BUTTON EVENTS
restartButton.addEventListener("click", restartGame);

nextLevelButton.addEventListener("click", function() {
    if (currentLevel === 1 && gameState === "LEVEL_COMPLETE") {
        createLevelTwo();
    }
});

// START GAME
createLevelOne();
requestAnimationFrame(gameLoop);
