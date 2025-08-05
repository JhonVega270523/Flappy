document.addEventListener('DOMContentLoaded', () => {
    const bird = document.getElementById('bird');
    const gameBoard = document.getElementById('game-board');
    const scoreDisplay = document.getElementById('score-display');
    const gameOverScreen = document.getElementById('game-over');
    const startScreen = document.getElementById('start-screen');
    const finalScoreDisplay = document.getElementById('final-score');
    const highScoreDisplay = document.getElementById('high-score');
    const restartBtn = document.getElementById('restart-btn');
    const startBtn = document.getElementById('start-btn');
    
    let gameIsRunning = false;
    let birdY = 250;
    let birdVelocity = 0;
    let gravity = 0.5;
    let jumpForce = -10;
    let pipes = [];
    let score = 0;
    let animationId;
    let pipeGap = 150;
    let pipeFrequency = 1500;
    let lastPipeTime = 0;
    let groundOffset = 0;
    let clouds = [];
    
    // Configuración inicial
    function initGame() {
        // Crear suelo
        const ground = document.createElement('div');
        ground.className = 'ground';
        gameBoard.appendChild(ground);
        
        // Crear nubes iniciales
        for (let i = 0; i < 3; i++) {
            createCloud(i * 300 + 100);
        }
    }
    
    // Crear nube
    function createCloud(x) {
        const cloud = document.createElement('div');
        cloud.className = 'cloud';
        cloud.style.width = `${Math.random() * 100 + 100}px`;
        cloud.style.height = `${Math.random() * 50 + 30}px`;
        cloud.style.left = `${x}px`;
        cloud.style.top = `${Math.random() * 100 + 20}px`;
        gameBoard.appendChild(cloud);
        
        clouds.push({
            element: cloud,
            x: x,
            speed: Math.random() * 0.5 + 0.2
        });
    }
    
    // Crear tubería
    function createPipe() {
        const minHeight = 50;
        const maxHeight = gameBoard.offsetHeight - pipeGap - minHeight - 20; // 20 es el suelo
        const topHeight = Math.floor(Math.random() * (maxHeight - minHeight + 1)) + minHeight;
        
        // Tubería superior
        const topPipe = document.createElement('div');
        topPipe.className = 'pipe pipe-top';
        topPipe.style.height = `${topHeight}px`;
        topPipe.style.left = `${gameBoard.offsetWidth}px`;
        gameBoard.appendChild(topPipe);
        
        // Tubería inferior
        const bottomPipe = document.createElement('div');
        bottomPipe.className = 'pipe pipe-bottom';
        bottomPipe.style.height = `${gameBoard.offsetHeight - topHeight - pipeGap - 20}px`;
        bottomPipe.style.left = `${gameBoard.offsetWidth}px`;
        bottomPipe.style.bottom = '20px';
        gameBoard.appendChild(bottomPipe);
        
        pipes.push({
            top: topPipe,
            bottom: bottomPipe,
            x: gameBoard.offsetWidth,
            topHeight: topHeight,
            passed: false
        });
    }
    
    // Mover tuberías
    function movePipes() {
        pipes.forEach((pipe, index) => {
            pipe.x -= 2;
            pipe.top.style.left = `${pipe.x}px`;
            pipe.bottom.style.left = `${pipe.x}px`;
            
            // Detectar si el pájaro ha pasado la tubería
            if (!pipe.passed && pipe.x < bird.offsetLeft - 60) {
                pipe.passed = true;
                score++;
                scoreDisplay.textContent = score;
                
                // Enviar puntuación al servidor cada 5 puntos
                if (score % 5 === 0) {
                    updateHighScores();
                }
            }
            
            // Eliminar tuberías fuera de la pantalla
            if (pipe.x < -60) {
                pipe.top.remove();
                pipe.bottom.remove();
                pipes.splice(index, 1);
            }
        });
    }
    
    // Mover nubes
    function moveClouds() {
        clouds.forEach((cloud, index) => {
            cloud.x -= cloud.speed;
            cloud.element.style.left = `${cloud.x}px`;
            
            // Si la nube sale de la pantalla, crear una nueva
            if (cloud.x < -cloud.element.offsetWidth) {
                cloud.element.remove();
                clouds.splice(index, 1);
                createCloud(gameBoard.offsetWidth);
            }
        });
    }
    
    // Mover suelo
    function moveGround() {
        groundOffset = (groundOffset + 2) % 20;
        document.querySelector('.ground').style.backgroundPositionX = `-${groundOffset}px`;
    }
    
    // Actualizar posición del pájaro
    function updateBird() {
        birdVelocity += gravity;
        birdY += birdVelocity;
        bird.style.top = `${birdY}px`;
        
        // Rotación del pájaro según la velocidad
        const rotation = Math.min(Math.max(birdVelocity * 5, -30), 30);
        bird.style.transform = `rotate(${rotation}deg)`;
    }
    
    // Detectar colisiones
    function checkCollisions() {
        // Colisión con el suelo o el techo
        if (birdY > gameBoard.offsetHeight - 50 || birdY < 0) {
            gameOver();
            return;
        }
        
        // Colisión con tuberías
        const birdRect = {
            left: bird.offsetLeft,
            right: bird.offsetLeft + bird.offsetWidth,
            top: birdY,
            bottom: birdY + bird.offsetHeight
        };
        
        for (const pipe of pipes) {
            const topPipeRect = {
                left: pipe.x,
                right: pipe.x + pipe.top.offsetWidth,
                top: 0,
                bottom: pipe.topHeight
            };
            
            const bottomPipeRect = {
                left: pipe.x,
                right: pipe.x + pipe.bottom.offsetWidth,
                top: gameBoard.offsetHeight - pipe.bottom.offsetHeight - 20,
                bottom: gameBoard.offsetHeight - 20
            };
            
            if (
                (birdRect.right > topPipeRect.left && birdRect.left < topPipeRect.right && 
                 birdRect.bottom > topPipeRect.top && birdRect.top < topPipeRect.bottom) ||
                (birdRect.right > bottomPipeRect.left && birdRect.left < bottomPipeRect.right && 
                 birdRect.bottom > bottomPipeRect.top && birdRect.top < bottomPipeRect.bottom)
            ) {
                gameOver();
                return;
            }
        }
    }
    
    // Saltar
    function jump() {
        if (!gameIsRunning) return;
        birdVelocity = jumpForce;
    }
    
    // Game Over
    function gameOver() {
        gameIsRunning = false;
        cancelAnimationFrame(animationId);
        gameOverScreen.style.display = 'flex';
        finalScoreDisplay.textContent = `Puntuación: ${score}`;
        updateHighScores();
    }
    
    // Actualizar puntuaciones máximas
    function updateHighScores() {
        fetch('/api/scores', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ score: score }),
        })
        .then(response => response.json())
        .then(() => {
            fetch('/api/scores')
            .then(response => response.json())
            .then(data => {
                if (data.scores && data.scores.length > 0) {
                    highScoreDisplay.textContent = `Mejor puntuación: ${data.scores[0]}`;
                }
            });
        });
    }
    
    // Bucle del juego
    function gameLoop(timestamp) {
        if (!gameIsRunning) return;
        
        updateBird();
        movePipes();
        moveClouds();
        moveGround();
        checkCollisions();
        
        // Generar nuevas tuberías
        if (timestamp - lastPipeTime > pipeFrequency) {
            createPipe();
            lastPipeTime = timestamp;
            
            // Aumentar dificultad
            if (score > 0 && score % 5 === 0) {
                pipeFrequency = Math.max(800, pipeFrequency - 50);
                pipeGap = Math.max(100, pipeGap - 5);
            }
        }
        
        animationId = requestAnimationFrame(gameLoop);
    }
    
    // Reiniciar juego
    function resetGame() {
        // Limpiar tuberías
        pipes.forEach(pipe => {
            pipe.top.remove();
            pipe.bottom.remove();
        });
        pipes = [];
        
        // Reiniciar variables
        birdY = 250;
        birdVelocity = 0;
        score = 0;
        pipeGap = 150;
        pipeFrequency = 1500;
        lastPipeTime = 0;
        
        // Actualizar UI
        scoreDisplay.textContent = score;
        bird.style.top = `${birdY}px`;
        bird.style.transform = 'rotate(0deg)';
        gameOverScreen.style.display = 'none';
        
        // Obtener mejores puntuaciones
        fetch('/api/scores')
            .then(response => response.json())
            .then(data => {
                if (data.scores && data.scores.length > 0) {
                    highScoreDisplay.textContent = `Mejor puntuación: ${data.scores[0]}`;
                }
            });
    }
    
    // Iniciar juego
    function startGame() {
        resetGame();
        gameIsRunning = true;
        startScreen.style.display = 'none';
        animationId = requestAnimationFrame(gameLoop);
    }
    
    // Event listeners
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.key === 'ArrowUp') {
            jump();
        }
    });
    
    gameBoard.addEventListener('click', jump);
    gameBoard.addEventListener('touchstart', (e) => {
        e.preventDefault();
        jump();
    }, { passive: false });
    
    restartBtn.addEventListener('click', startGame);
    startBtn.addEventListener('click', startGame);
    
    // Inicializar juego
    initGame();
    updateHighScores();
});