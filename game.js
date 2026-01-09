const game = Modu.createGame();
game.addPlugin(Modu.AutoRenderer, document.getElementById('game'));

const WORLD_WIDTH = 800;
const WORLD_HEIGHT = 600;
const INITIAL_PLAYER_SIZE = 20;
const FOOD_COUNT = 50;
const ENEMY_COUNT = 5;
const PLAYER_SPEED = 150;

let playerSize = INITIAL_PLAYER_SIZE;
let score = 0;
let gameOver = false;

// Player cell
game.defineEntity('player')
    .with(Modu.Transform2D, { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 })
    .with(Modu.Sprite, { shape: 'circle', radius: INITIAL_PLAYER_SIZE, color: '#4CAF50' })
    .with(Modu.Velocity2D, { x: 0, y: 0 })
    .with(Modu.Collider2D, { shape: 'circle', radius: INITIAL_PLAYER_SIZE })
    .register();

// Food pellet
game.defineEntity('food')
    .with(Modu.Transform2D, { x: 0, y: 0 })
    .with(Modu.Sprite, { shape: 'circle', radius: 8, color: '#FFD700' })
    .with(Modu.Collider2D, { shape: 'circle', radius: 8 })
    .register();

// Enemy cell
game.defineEntity('enemy')
    .with(Modu.Transform2D, { x: 0, y: 0 })
    .with(Modu.Sprite, { shape: 'circle', radius: 25, color: '#E91E63' })
    .with(Modu.Velocity2D, { x: 0, y: 0 })
    .with(Modu.Collider2D, { shape: 'circle', radius: 25 })
    .register();

// Score display
game.defineEntity('scoreText')
    .with(Modu.Transform2D, { x: 10, y: 30 })
    .with(Modu.Text, { text: 'Score: 0', font: '20px Arial', color: '#fff' })
    .register();

// Game over text
game.defineEntity('gameOverText')
    .with(Modu.Transform2D, { x: WORLD_WIDTH / 2 - 100, y: WORLD_HEIGHT / 2 })
    .with(Modu.Text, { text: 'GAME OVER! Click to restart', font: '24px Arial', color: '#ff0000' })
    .register();

const player = game.spawn('player');
const scoreDisplay = game.spawn('scoreText');
let gameOverDisplay = null;

// Spawn food
function spawnFood() {
    const x = Math.random() * (WORLD_WIDTH - 20) + 10;
    const y = Math.random() * (WORLD_HEIGHT - 20) + 10;
    const food = game.spawn('food');
    food.get(Modu.Transform2D).x = x;
    food.get(Modu.Transform2D).y = y;
    const hue = Math.random() * 60 + 30;
    food.get(Modu.Sprite).color = `hsl(${hue}, 100%, 50%)`;
    return food;
}

// Spawn enemy with random size
function spawnEnemy() {
    const size = Math.random() * 30 + 15;
    const x = Math.random() * (WORLD_WIDTH - size * 2) + size;
    const y = Math.random() * (WORLD_HEIGHT - size * 2) + size;
    const enemy = game.spawn('enemy');
    enemy.get(Modu.Transform2D).x = x;
    enemy.get(Modu.Transform2D).y = y;
    enemy.get(Modu.Sprite).radius = size;
    enemy.get(Modu.Collider2D).radius = size;
    enemy.enemySize = size;
    
    // Random color
    const hue = Math.random() * 360;
    enemy.get(Modu.Sprite).color = `hsl(${hue}, 70%, 50%)`;
    
    // Random direction
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 40;
    enemy.get(Modu.Velocity2D).x = Math.cos(angle) * speed;
    enemy.get(Modu.Velocity2D).y = Math.sin(angle) * speed;
    
    return enemy;
}

// Initial spawning
for (let i = 0; i < FOOD_COUNT; i++) {
    spawnFood();
}

for (let i = 0; i < ENEMY_COUNT; i++) {
    spawnEnemy();
}

// Mouse position tracking
let mouseX = WORLD_WIDTH / 2;
let mouseY = WORLD_HEIGHT / 2;

const canvas = document.getElementById('game');
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
});

canvas.addEventListener('click', () => {
    if (gameOver) {
        restartGame();
    }
});

function restartGame() {
    gameOver = false;
    playerSize = INITIAL_PLAYER_SIZE;
    score = 0;
    
    // Reset player
    player.get(Modu.Transform2D).x = WORLD_WIDTH / 2;
    player.get(Modu.Transform2D).y = WORLD_HEIGHT / 2;
    player.get(Modu.Sprite).radius = INITIAL_PLAYER_SIZE;
    player.get(Modu.Collider2D).radius = INITIAL_PLAYER_SIZE;
    
    // Remove game over text
    if (gameOverDisplay) {
        game.destroy(gameOverDisplay);
        gameOverDisplay = null;
    }
    
    // Clear and respawn food
    game.query(Modu.Collider2D).forEach(entity => {
        if (entity !== player && entity.get(Modu.Sprite).radius === 8) {
            game.destroy(entity);
        }
    });
    
    // Clear and respawn enemies
    game.query(Modu.Velocity2D).forEach(entity => {
        if (entity !== player && entity.enemySize) {
            game.destroy(entity);
        }
    });
    
    for (let i = 0; i < FOOD_COUNT; i++) {
        spawnFood();
    }
    
    for (let i = 0; i < ENEMY_COUNT; i++) {
        spawnEnemy();
    }
    
    scoreDisplay.get(Modu.Text).text = 'Score: 0';
}

function updatePlayerSize() {
    player.get(Modu.Sprite).radius = playerSize;
    player.get(Modu.Collider2D).radius = playerSize;
}

function checkCircleCollision(x1, y1, r1, x2, y2, r2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.sqrt(dx * dx + dy * dy);
    return dist < r1 + r2;
}

game.onUpdate((dt) => {
    if (gameOver) return;
    
    const playerTransform = player.get(Modu.Transform2D);
    const playerVel = player.get(Modu.Velocity2D);
    
    // Smooth movement towards mouse
    const dx = mouseX - playerTransform.x;
    const dy = mouseY - playerTransform.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    if (dist > 5) {
        const speed = PLAYER_SPEED * (INITIAL_PLAYER_SIZE / playerSize); // Slower when bigger
        playerVel.x = (dx / dist) * speed;
        playerVel.y = (dy / dist) * speed;
    } else {
        playerVel.x = 0;
        playerVel.y = 0;
    }
    
    // Keep player in bounds
    playerTransform.x = Math.max(playerSize, Math.min(WORLD_WIDTH - playerSize, playerTransform.x));
    playerTransform.y = Math.max(playerSize, Math.min(WORLD_HEIGHT - playerSize, playerTransform.y));
    
    // Check food collisions
    const foods = [];
    game.query(Modu.Collider2D).forEach(entity => {
        if (entity !== player && !entity.enemySize) {
            foods.push(entity);
        }
    });
    
    foods.forEach(food => {
        const foodTransform = food.get(Modu.Transform2D);
        if (checkCircleCollision(playerTransform.x, playerTransform.y, playerSize, 
                                  foodTransform.x, foodTransform.y, 8)) {
            game.destroy(food);
            playerSize += 0.5;
            score += 10;
            updatePlayerSize();
            scoreDisplay.get(Modu.Text).text = `Score: ${score}`;
            spawnFood(); // Respawn food
        }
    });
    
    // Update and check enemy collisions
    const enemies = [];
    game.query(Modu.Velocity2D).forEach(entity => {
        if (entity !== player && entity.enemySize) {
            enemies.push(entity);
        }
    });
    
    enemies.forEach(enemy => {
        const enemyTransform = enemy.get(Modu.Transform2D);
        const enemyVel = enemy.get(Modu.Velocity2D);
        const enemySize = enemy.enemySize;
        
        // Bounce off walls
        if (enemyTransform.x <= enemySize || enemyTransform.x >= WORLD_WIDTH - enemySize) {
            enemyVel.x *= -1;
            enemyTransform.x = Math.max(enemySize, Math.min(WORLD_WIDTH - enemySize, enemyTransform.x));
        }
        if (enemyTransform.y <= enemySize || enemyTransform.y >= WORLD_HEIGHT - enemySize) {
            enemyVel.y *= -1;
            enemyTransform.y = Math.max(enemySize, Math.min(WORLD_HEIGHT - enemySize, enemyTransform.y));
        }
        
        // Check collision with player
        if (checkCircleCollision(playerTransform.x, playerTransform.y, playerSize,
                                  enemyTransform.x, enemyTransform.y, enemySize)) {
            if (playerSize > enemySize * 1.1) {
                // Player eats enemy
                game.destroy(enemy);
                playerSize += enemySize * 0.3;
                score += Math.floor(enemySize * 5);
                updatePlayerSize();
                scoreDisplay.get(Modu.Text).text = `Score: ${score}`;
                spawnEnemy(); // Respawn enemy
            } else if (enemySize > playerSize * 1.1) {
                // Enemy eats player
                gameOver = true;
                gameOverDisplay = game.spawn('gameOverText');
            }
        }
    });
    
    // Enemies eat food
    enemies.forEach(enemy => {
        const enemyTransform = enemy.get(Modu.Transform2D);
        const enemySize = enemy.enemySize;
        
        foods.forEach(food => {
            if (!food.destroyed) {
                const foodTransform = food.get(Modu.Transform2D);
                if (checkCircleCollision(enemyTransform.x, enemyTransform.y, enemySize,
                                          foodTransform.x, foodTransform.y, 8)) {
                    game.destroy(food);
                    food.destroyed = true;
                    enemy.enemySize += 0.3;
                    enemy.get(Modu.Sprite).radius = enemy.enemySize;
                    enemy.get(Modu.Collider2D).radius = enemy.enemySize;
                    spawnFood();
                }
            }
        });
    });
});

game.start();
