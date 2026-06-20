// 游戏画布
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const scoreDisplay = document.getElementById('score');
const livesDisplay = document.getElementById('lives');

// 游戏状态
let gameRunning = false;
let score = 0;
let lives = 3;

// 玩家坦克
const player = {
    x: 270,
    y: 420,
    width: 40,
    height: 40,
    speed: 4,
    direction: 'up',
    color: '#00ff88'
};

// 敌人坦克
let enemies = [];
const enemySpeed = 1.5;

// 子弹
let bullets = [];
let enemyBullets = [];
const bulletSpeed = 6;

// 墙壁
const walls = [];

// 按键状态
const keys = {};

// 初始化墙壁
function initWalls() {
    walls.length = 0;
    // 砖墙
    const brickWalls = [
        {x: 100, y: 100, width: 40, height: 80, type: 'brick'},
        {x: 200, y: 150, width: 80, height: 40, type: 'brick'},
        {x: 350, y: 100, width: 40, height: 80, type: 'brick'},
        {x: 450, y: 150, width: 80, height: 40, type: 'brick'},
        {x: 150, y: 300, width: 40, height: 80, type: 'brick'},
        {x: 400, y: 300, width: 40, height: 80, type: 'brick'},
        {x: 250, y: 250, width: 100, height: 40, type: 'brick'},
    ];

    brickWalls.forEach(w => walls.push({...w, health: 2}));
}

// 生成敌人
function spawnEnemy() {
    const positions = [50, 270, 490];
    const x = positions[Math.floor(Math.random() * positions.length)];
    enemies.push({
        x: x,
        y: 20,
        width: 35,
        height: 35,
        direction: 'down',
        moveTimer: 0,
        shootTimer: 0,
        color: '#ff6b6b'
    });
}

// 绘制坦克
function drawTank(tank, isPlayer = true) {
    ctx.save();
    ctx.translate(tank.x + tank.width/2, tank.y + tank.height/2);

    // 根据方向旋转
    const rotations = {
        'up': 0,
        'right': Math.PI/2,
        'down': Math.PI,
        'left': -Math.PI/2
    };
    ctx.rotate(rotations[tank.direction] || 0);

    // 坦克身体
    ctx.fillStyle = tank.color;
    ctx.fillRect(-tank.width/2, -tank.height/2, tank.width, tank.height);

    // 坦克履带
    ctx.fillStyle = isPlayer ? '#00cc6a' : '#cc5555';
    ctx.fillRect(-tank.width/2 - 3, -tank.height/2, 8, tank.height);
    ctx.fillRect(tank.width/2 - 5, -tank.height/2, 8, tank.height);

    // 炮塔
    ctx.fillStyle = isPlayer ? '#00ffaa' : '#ff8888';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    // 炮管
    ctx.fillStyle = isPlayer ? '#00aa66' : '#aa4444';
    ctx.fillRect(-3, -tank.height/2 - 10, 6, tank.height/2);

    ctx.restore();
}

// 绘制子弹
function drawBullet(bullet, isPlayerBullet = true) {
    ctx.fillStyle = isPlayerBullet ? '#ffff00' : '#ff0000';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 4, 0, Math.PI * 2);
    ctx.fill();

    // 子弹光晕
    ctx.shadowColor = isPlayerBullet ? '#ffff00' : '#ff0000';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
}

// 绘制墙壁
function drawWalls() {
    walls.forEach(wall => {
        if (wall.health > 0) {
            const alpha = wall.health / 2;
            ctx.fillStyle = `rgba(139, 69, 19, ${alpha})`;
            ctx.fillRect(wall.x, wall.y, wall.width, wall.height);

            // 砖块纹理
            ctx.strokeStyle = `rgba(100, 50, 10, ${alpha})`;
            ctx.lineWidth = 2;
            for (let i = 0; i < wall.width; i += 20) {
                ctx.strokeRect(wall.x + i, wall.y, 20, wall.height);
            }
        }
    });
}

// 绘制基地
function drawBase() {
    // 基地标志
    ctx.fillStyle = '#4444ff';
    ctx.fillRect(270, 450, 60, 50);

    // 鹰标志
    ctx.fillStyle = '#ffff00';
    ctx.font = 'bold 30px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🦅', 300, 485);
}

// 碰撞检测
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// 移动玩家
function movePlayer() {
    let newX = player.x;
    let newY = player.y;

    if (keys['ArrowUp'] || keys['KeyW']) {
        newY -= player.speed;
        player.direction = 'up';
    }
    if (keys['ArrowDown'] || keys['KeyS']) {
        newY += player.speed;
        player.direction = 'down';
    }
    if (keys['ArrowLeft'] || keys['KeyA']) {
        newX -= player.speed;
        player.direction = 'left';
    }
    if (keys['ArrowRight'] || keys['KeyD']) {
        newX += player.speed;
        player.direction = 'right';
    }

    // 边界检测
    newX = Math.max(0, Math.min(canvas.width - player.width, newX));
    newY = Math.max(0, Math.min(canvas.height - player.height - 50, newY));

    // 墙壁碰撞检测
    const newRect = {x: newX, y: newY, width: player.width, height: player.height};
    let canMove = true;
    walls.forEach(wall => {
        if (wall.health > 0 && checkCollision(newRect, wall)) {
            canMove = false;
        }
    });

    if (canMove) {
        player.x = newX;
        player.y = newY;
    }
}

// 发射子弹
function shootBullet() {
    const bullet = {
        x: player.x + player.width/2,
        y: player.y,
        direction: player.direction
    };

    // 根据方向调整子弹初始位置
    switch(player.direction) {
        case 'up': bullet.y = player.y; break;
        case 'down': bullet.y = player.y + player.height; break;
        case 'left': bullet.x = player.x; break;
        case 'right': bullet.x = player.x + player.width; break;
    }

    bullets.push(bullet);
}

// 移动敌人
function moveEnemies() {
    enemies.forEach(enemy => {
        enemy.moveTimer++;

        if (enemy.moveTimer > 60) {
            enemy.moveTimer = 0;
            // 随机改变方向
            const directions = ['up', 'down', 'left', 'right'];
            enemy.direction = directions[Math.floor(Math.random() * directions.length)];
        }

        let newX = enemy.x;
        let newY = enemy.y;

        switch(enemy.direction) {
            case 'up': newY -= enemySpeed; break;
            case 'down': newY += enemySpeed; break;
            case 'left': newX -= enemySpeed; break;
            case 'right': newX += enemySpeed; break;
        }

        // 边界和墙壁检测
        const newRect = {x: newX, y: newY, width: enemy.width, height: enemy.height};
        let canMove = true;

        // 边界
        if (newX < 0 || newX + enemy.width > canvas.width ||
            newY < 0 || newY + enemy.height > canvas.height - 50) {
            canMove = false;
        }

        // 墙壁
        walls.forEach(wall => {
            if (wall.health > 0 && checkCollision(newRect, wall)) {
                canMove = false;
            }
        });

        if (canMove) {
            enemy.x = newX;
            enemy.y = newY;
        } else {
            // 碰到障碍物换方向
            const directions = ['up', 'down', 'left', 'right'];
            enemy.direction = directions[Math.floor(Math.random() * directions.length)];
        }

        // 敌人射击
        enemy.shootTimer++;
        if (enemy.shootTimer > 100) {
            enemy.shootTimer = 0;
            enemyBullets.push({
                x: enemy.x + enemy.width/2,
                y: enemy.y + enemy.height/2,
                direction: enemy.direction
            });
        }
    });
}

// 移动子弹
function moveBullets() {
    // 玩家子弹
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];

        switch(bullet.direction) {
            case 'up': bullet.y -= bulletSpeed; break;
            case 'down': bullet.y += bulletSpeed; break;
            case 'left': bullet.x -= bulletSpeed; break;
            case 'right': bullet.x += bulletSpeed; break;
        }

        // 边界检测
        if (bullet.x < 0 || bullet.x > canvas.width ||
            bullet.y < 0 || bullet.y > canvas.height) {
            bullets.splice(i, 1);
            continue;
        }

        // 检测击中敌人
        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            if (bullet.x > enemy.x && bullet.x < enemy.x + enemy.width &&
                bullet.y > enemy.y && bullet.y < enemy.y + enemy.height) {
                enemies.splice(j, 1);
                bullets.splice(i, 1);
                score += 100;
                scoreDisplay.textContent = `分数: ${score}`;
                // 生成新敌人
                if (enemies.length < 3) {
                    spawnEnemy();
                }
                break;
            }
        }

        // 检测击中墙壁
        for (let wall of walls) {
            if (wall.health > 0 && bullet.x > wall.x && bullet.x < wall.x + wall.width &&
                bullet.y > wall.y && bullet.y < wall.y + wall.height) {
                wall.health--;
                bullets.splice(i, 1);
                break;
            }
        }
    }

    // 敌人子弹
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const bullet = enemyBullets[i];

        switch(bullet.direction) {
            case 'up': bullet.y -= bulletSpeed; break;
            case 'down': bullet.y += bulletSpeed; break;
            case 'left': bullet.x -= bulletSpeed; break;
            case 'right': bullet.x += bulletSpeed; break;
        }

        if (bullet.x < 0 || bullet.x > canvas.width ||
            bullet.y < 0 || bullet.y > canvas.height) {
            enemyBullets.splice(i, 1);
            continue;
        }

        // 检测击中玩家
        if (bullet.x > player.x && bullet.x < player.x + player.width &&
            bullet.y > player.y && bullet.y < player.y + player.height) {
            enemyBullets.splice(i, 1);
            lives--;
            livesDisplay.textContent = `生命: ${lives}`;

            if (lives <= 0) {
                gameOver();
            }
            continue;
        }

        // 检测击中墙壁
        for (let wall of walls) {
            if (wall.health > 0 && bullet.x > wall.x && bullet.x < wall.x + wall.width &&
                bullet.y > wall.y && bullet.y < wall.y + wall.height) {
                wall.health--;
                enemyBullets.splice(i, 1);
                break;
            }
        }
    }
}

// 绘制背景
function drawBackground() {
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制网格
    ctx.strokeStyle = '#2a2a2a';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 50) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += 50) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }
}

// 游戏结束
function gameOver() {
    gameRunning = false;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束!', canvas.width/2, canvas.height/2 - 20);
    ctx.fillStyle = '#fff';
    ctx.font = '24px Arial';
    ctx.fillText(`最终分数: ${score}`, canvas.width/2, canvas.height/2 + 30);

    startBtn.style.display = 'none';
    restartBtn.style.display = 'inline-block';
}

// 主游戏循环
function gameLoop() {
    if (!gameRunning) return;

    // 清空画布
    drawBackground();

    // 移动和更新
    movePlayer();
    moveEnemies();
    moveBullets();

    // 绘制
    drawWalls();
    drawBase();
    drawTank(player, true);
    enemies.forEach(enemy => drawTank(enemy, false));
    bullets.forEach(bullet => drawBullet(bullet, true));
    enemyBullets.forEach(bullet => drawBullet(bullet, false));

    requestAnimationFrame(gameLoop);
}

// 开始游戏
function startGame() {
    gameRunning = true;
    score = 0;
    lives = 3;
    scoreDisplay.textContent = `分数: ${score}`;
    livesDisplay.textContent = `生命: ${lives}`;

    // 重置玩家
    player.x = 270;
    player.y = 420;
    player.direction = 'up';

    // 重置游戏元素
    enemies.length = 0;
    bullets.length = 0;
    enemyBullets.length = 0;

    // 初始化墙壁
    initWalls();

    // 生成敌人
    spawnEnemy();
    spawnEnemy();

    startBtn.style.display = 'none';
    restartBtn.style.display = 'none';

    gameLoop();
}

// 键盘事件
document.addEventListener('keydown', (e) => {
    keys[e.code] = true;

    if (e.code === 'Space' && gameRunning) {
        e.preventDefault();
        shootBullet();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// 按钮事件
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// 初始画面
drawBackground();
drawWalls();
drawBase();
ctx.fillStyle = '#fff';
ctx.font = '24px Arial';
ctx.textAlign = 'center';
ctx.fillText('点击"开始游戏"按钮开始', canvas.width/2, canvas.height/2);