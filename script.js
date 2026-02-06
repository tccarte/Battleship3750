// Game state
let gameState = 'placement'; // 'placement', 'playing', 'gameover'
let gameActive = false;
let shots = 0;
let hits = 0;
let misses = 0;

// Ship placement state
let selectedShip = null;
let shipOrientation = 'H'; // 'H' or 'V'
let playerShips = [];
let placedShips = [];

// Sound effects
const sounds = {
    hit: new Audio('sounds/hit.mp3'),
    miss: new Audio('sounds/miss.mp3'),
    victory: new Audio('sounds/victory.mp3')
};

// Set volume for all sounds
Object.values(sounds).forEach(sound => {
    sound.volume = 0.5;
});

// Ships to place
const shipsToPlace = [
    { type: 'carrier', size: 5 },
    { type: 'cruiser', size: 3 },
    { type: 'destroyer', size: 2 }
];

// Initialize game
document.addEventListener('DOMContentLoaded', () => {
    initPlacementPhase();

    document.getElementById('newGame').addEventListener('click', () => {
        resetGame();
    });

    document.getElementById('randomPlace').addEventListener('click', () => {
        randomPlaceShips();
    });

    document.getElementById('startGame').addEventListener('click', () => {
        startGamePhase();
    });

    document.getElementById('playAgain').addEventListener('click', () => {
        hideGameOverModal();
        resetGame();
    });

    document.getElementById('debugBtn').addEventListener('click', async () => {
        try {
            const response = await fetch('game.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'debug' })
            });
            const data = await response.json();
            console.log('=== GAME DEBUG INFO ===');
            console.log('State:', gameState);
            console.log('Player Ships:', placedShips);
            console.log('Server Data:', data);
            alert('Debug info logged to console (F12)');
        } catch (error) {
            console.error('Debug error:', error);
        }
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
        if (gameState === 'placement' && (e.key === 'r' || e.key === 'R')) {
            shipOrientation = shipOrientation === 'H' ? 'V' : 'H';
            showMessage(`Orientation: ${shipOrientation === 'H' ? 'Horizontal' : 'Vertical'}`);
        }
    });
});

// Initialize placement phase
function initPlacementPhase() {
    gameState = 'placement';
    placedShips = [];
    document.getElementById('placementScreen').style.display = 'block';
    document.getElementById('gameScreen').style.display = 'none';

    createPlacementGrid();
    setupShipSelection();
    showMessage('Select a ship and place it on your board');
}

// Create placement grid
function createPlacementGrid() {
    const container = document.getElementById('placementGrid');
    container.innerHTML = '';

    const grid = createGridElement('placement');
    container.appendChild(grid);
}

// Create a grid element
function createGridElement(gridId) {
    const wrapper = document.createElement('div');
    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

    // Header
    const header = document.createElement('div');
    header.className = 'grid-header';
    header.innerHTML = '<div class="corner"></div>';
    for (let i = 1; i <= 10; i++) {
        header.innerHTML += `<div class="col-label">${i}</div>`;
    }
    wrapper.appendChild(header);

    // Grid
    const grid = document.createElement('div');
    grid.className = 'grid';
    grid.id = gridId + 'Cells';

    for (let i = 0; i < 10; i++) {
        // Row label
        const rowLabel = document.createElement('div');
        rowLabel.className = 'row-label';
        rowLabel.textContent = rows[i];
        grid.appendChild(rowLabel);

        // Cells
        for (let j = 0; j < 10; j++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = i;
            cell.dataset.col = j;
            cell.dataset.coord = rows[i] + (j + 1);

            if (gridId === 'placement') {
                cell.addEventListener('click', () => handlePlacementClick(i, j));
                cell.addEventListener('mouseenter', () => showPlacementPreview(i, j));
                cell.addEventListener('mouseleave', () => clearPlacementPreview());
            } else if (gridId === 'computer') {
                cell.addEventListener('click', () => handlePlayerShot(i, j, cell));
            }

            grid.appendChild(cell);
        }
    }

    wrapper.appendChild(grid);
    return wrapper;
}

// Setup ship selection
function setupShipSelection() {
    document.querySelectorAll('.ship-item').forEach(item => {
        item.classList.remove('selected', 'placed');
        item.addEventListener('click', () => {
            if (!item.classList.contains('placed')) {
                document.querySelectorAll('.ship-item').forEach(i => i.classList.remove('selected'));
                item.classList.add('selected');
                selectedShip = {
                    type: item.dataset.ship,
                    size: parseInt(item.dataset.size)
                };
                showMessage(`Selected ${selectedShip.type} (size ${selectedShip.size}). Click to place, press R to rotate.`);
            }
        });
    });
}

// Show placement preview
function showPlacementPreview(row, col) {
    if (!selectedShip) return;

    clearPlacementPreview();

    const cells = [];
    const size = selectedShip.size;
    let valid = true;

    if (shipOrientation === 'H') {
        if (col + size > 10) valid = false;
        for (let i = 0; i < size && valid; i++) {
            const cell = getCellElement('placementCells', row, col + i);
            if (cell.classList.contains('ship')) valid = false;
            cells.push(cell);
        }
    } else {
        if (row + size > 10) valid = false;
        for (let i = 0; i < size && valid; i++) {
            const cell = getCellElement('placementCells', row + i, col);
            if (cell.classList.contains('ship')) valid = false;
            cells.push(cell);
        }
    }

    cells.forEach(cell => {
        if (cell) cell.classList.add(valid ? 'valid-placement' : 'invalid-placement');
    });
}

// Clear placement preview
function clearPlacementPreview() {
    document.querySelectorAll('.valid-placement, .invalid-placement').forEach(cell => {
        cell.classList.remove('valid-placement', 'invalid-placement');
    });
}

// Handle placement click
function handlePlacementClick(row, col) {
    if (!selectedShip) {
        showMessage('Select a ship first!');
        return;
    }

    if (canPlaceShip(row, col, selectedShip.size, shipOrientation)) {
        placeShip(row, col, selectedShip, shipOrientation);

        // Mark ship as placed
        document.querySelector(`[data-ship="${selectedShip.type}"]`).classList.add('placed');

        placedShips.push({
            type: selectedShip.type,
            size: selectedShip.size,
            row: row,
            col: col,
            orientation: shipOrientation,
            positions: getShipPositions(row, col, selectedShip.size, shipOrientation)
        });

        selectedShip = null;
        clearPlacementPreview();

        // Check if all ships placed
        if (placedShips.length === shipsToPlace.length) {
            document.getElementById('startGame').disabled = false;
            showMessage('All ships placed! Click "Start Game" to begin.');
        } else {
            showMessage('Ship placed! Select next ship.');
        }
    } else {
        showMessage('Cannot place ship here!');
    }
}

// Can place ship
function canPlaceShip(row, col, size, orientation) {
    if (orientation === 'H') {
        if (col + size > 10) return false;
        for (let i = 0; i < size; i++) {
            const cell = getCellElement('placementCells', row, col + i);
            if (cell.classList.contains('ship')) return false;
        }
    } else {
        if (row + size > 10) return false;
        for (let i = 0; i < size; i++) {
            const cell = getCellElement('placementCells', row + i, col);
            if (cell.classList.contains('ship')) return false;
        }
    }
    return true;
}

// Place ship visually
function placeShip(row, col, ship, orientation) {
    const size = ship.size;

    if (orientation === 'H') {
        for (let i = 0; i < size; i++) {
            const cell = getCellElement('placementCells', row, col + i);
            cell.classList.add('ship');
        }
    } else {
        for (let i = 0; i < size; i++) {
            const cell = getCellElement('placementCells', row + i, col);
            cell.classList.add('ship');
        }
    }
}

// Get ship positions
function getShipPositions(row, col, size, orientation) {
    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    const positions = [];

    if (orientation === 'H') {
        for (let i = 0; i < size; i++) {
            positions.push(rows[row] + (col + i + 1));
        }
    } else {
        for (let i = 0; i < size; i++) {
            positions.push(rows[row + i] + (col + 1));
        }
    }

    return positions;
}

// Random place ships
function randomPlaceShips() {
    // Clear existing
    placedShips = [];
    document.querySelectorAll('.ship-item').forEach(item => item.classList.remove('placed'));
    document.querySelectorAll('#placementCells .cell').forEach(cell => cell.classList.remove('ship'));

    shipsToPlace.forEach(ship => {
        let placed = false;
        let attempts = 0;

        while (!placed && attempts < 100) {
            const orientation = Math.random() < 0.5 ? 'H' : 'V';
            const row = Math.floor(Math.random() * 10);
            const col = Math.floor(Math.random() * 10);

            if (canPlaceShip(row, col, ship.size, orientation)) {
                placeShip(row, col, ship, orientation);
                placedShips.push({
                    type: ship.type,
                    size: ship.size,
                    row: row,
                    col: col,
                    orientation: orientation,
                    positions: getShipPositions(row, col, ship.size, orientation)
                });
                document.querySelector(`[data-ship="${ship.type}"]`).classList.add('placed');
                placed = true;
            }
            attempts++;
        }
    });

    document.getElementById('startGame').disabled = false;
    showMessage('Ships randomly placed! Click "Start Game" to begin.');
}

// Start game phase
async function startGamePhase() {
    gameState = 'playing';
    gameActive = true;
    shots = 0;
    hits = 0;
    misses = 0;

    // Hide placement screen, show game screen
    document.getElementById('placementScreen').style.display = 'none';
    document.getElementById('gameScreen').style.display = 'block';

    // Create both grids
    const playerContainer = document.getElementById('playerGrid');
    const computerContainer = document.getElementById('computerGrid');

    playerContainer.innerHTML = '';
    computerContainer.innerHTML = '';

    const playerGrid = createGridElement('player');
    const computerGrid = createGridElement('computer');

    playerContainer.appendChild(playerGrid);
    computerContainer.appendChild(computerGrid);

    // Show player ships on player board
    placedShips.forEach(ship => {
        ship.positions.forEach(pos => {
            const [row, col] = coordToRowCol(pos);
            const cell = getCellElement('playerCells', row, col);
            cell.classList.add('ship');
        });
    });

    // Initialize game on server
    try {
        const response = await fetch('game.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'init',
                playerShips: placedShips
            })
        });

        const data = await response.json();
        if (data.success) {
            updateScore();
            showMessage('Game started! Your turn - click on enemy board to fire.');
        } else {
            showMessage('Error starting game: ' + data.message);
        }
    } catch (error) {
        console.error('Error starting game:', error);
        showMessage('Error starting game. Please try again.');
    }
}

// Handle player shot
async function handlePlayerShot(row, col, cell) {
    if (!gameActive || gameState !== 'playing') {
        showMessage('Game not active!');
        return;
    }

    if (cell.classList.contains('hit') || cell.classList.contains('miss')) {
        showMessage('Already fired here!');
        return;
    }

    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    const coord = rows[row] + (col + 1);

    try {
        const response = await fetch('game.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'fire',
                coord: coord
            })
        });

        const data = await response.json();

        if (data.success) {
            shots++;

            if (data.result === 'hit') {
                hits++;
                cell.classList.add('hit');
                showMessage('💥 HIT at ' + coord + '!');
                playSound('hit');
            } else {
                misses++;
                cell.classList.add('miss');
                showMessage('💧 MISS at ' + coord);
                playSound('miss');
            }

            updateScore();

            // Check if player won
            if (data.gameOver) {
                gameActive = false;
                showGameOverModal(true); // Player wins
                return;
            }

            // AI turn
            setTimeout(() => handleAITurn(), 1000);
        } else {
            showMessage('Error: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error firing shot:', error);
        showMessage('Error processing shot. Please try again.');
    }
}

// Handle AI turn
async function handleAITurn() {
    if (!gameActive) return;

    showMessage('🤖 Enemy is firing...');

    try {
        const response = await fetch('game.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'ai_fire' })
        });

        const data = await response.json();

        if (data.success) {
            const [row, col] = coordToRowCol(data.coord);
            const cell = getCellElement('playerCells', row, col);

            setTimeout(() => {
                if (data.result === 'sunk') {
                    cell.classList.add('hit');
                    showMessage('💀 Enemy SUNK your ship at ' + data.coord + '!');
                    playSound('hit');
                } else if (data.result === 'hit') {
                    cell.classList.add('hit');
                    showMessage('💥 Enemy HIT your ship at ' + data.coord + '!');
                    playSound('hit');
                } else {
                    cell.classList.add('miss');
                    showMessage('💧 Enemy missed at ' + data.coord);
                    playSound('miss');
                }

                // Check if AI won
                if (data.gameOver) {
                    gameActive = false;
                    setTimeout(() => showGameOverModal(false), 1000); // AI wins
                } else {
                    setTimeout(() => showMessage('Your turn!'), 1500);
                }
            }, 500);
        }
    } catch (error) {
        console.error('Error with AI turn:', error);
    }
}

// Update score
function updateScore() {
    document.getElementById('shots').textContent = shots;
    document.getElementById('hits').textContent = hits;
    document.getElementById('misses').textContent = misses;
}

// Show message
function showMessage(text, className = '') {
    const messageEl = document.getElementById('message');
    messageEl.textContent = text;
    messageEl.className = 'message ' + className;
}

// Show game over modal
function showGameOverModal(playerWon) {
    const modal = document.getElementById('gameOverModal');
    const accuracy = shots > 0 ? ((hits / shots) * 100).toFixed(1) : 0;

    // Update modal content
    const title = modal.querySelector('h2');
    const message = modal.querySelector('#winMessage');

    if (playerWon) {
        title.textContent = '🎉 Victory! 🎉';
        message.textContent = 'You destroyed all enemy ships!';
        playSound('victory');
    } else {
        title.textContent = '💀 Defeat 💀';
        message.textContent = 'The enemy destroyed all your ships!';
    }

    document.getElementById('finalShots').textContent = shots;
    document.getElementById('finalHits').textContent = hits;
    document.getElementById('finalMisses').textContent = misses;
    document.getElementById('finalAccuracy').textContent = accuracy + '%';

    modal.classList.add('show');
}

// Hide game over modal
function hideGameOverModal() {
    document.getElementById('gameOverModal').classList.remove('show');
}

// Play sound
function playSound(soundName) {
    if (sounds[soundName]) {
        sounds[soundName].currentTime = 0;
        sounds[soundName].play().catch(err => {
            console.log('Sound play failed:', err);
        });
    }
}

// Get cell element
function getCellElement(gridId, row, col) {
    const grid = document.getElementById(gridId);
    // Calculate index: each row has 11 elements (1 label + 10 cells)
    const index = row * 11 + col + 1;
    return grid.children[index];
}

// Convert coord to row/col
function coordToRowCol(coord) {
    const rows = { 'A': 0, 'B': 1, 'C': 2, 'D': 3, 'E': 4, 'F': 5, 'G': 6, 'H': 7, 'I': 8, 'J': 9 };
    const row = rows[coord[0]];
    const col = parseInt(coord.substring(1)) - 1;
    return [row, col];
}

// Reset game
function resetGame() {
    hideGameOverModal();
    initPlacementPhase();
}
