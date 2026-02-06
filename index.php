<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Battleship Game</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="container">
        <h1>⚓ Battleship</h1>

        <div class="game-info">
            <div class="score">
                <p>Shots: <span id="shots">0</span></p>
                <p>Hits: <span id="hits">0</span></p>
                <p>Misses: <span id="misses">0</span></p>
            </div>
            <button id="newGame" class="btn-new-game">New Game</button>
            <button id="debugBtn" class="btn-debug" style="margin-left: 10px;">Debug</button>
        </div>

        <!-- Ship Placement Screen -->
        <div id="placementScreen" class="placement-screen">
            <h2>Place Your Ships</h2>
            <p>Click a ship, then click on your board to place it. Press 'R' to rotate.</p>

            <div class="ship-selection">
                <div class="ship-item" data-ship="carrier" data-size="5">
                    <div class="ship-visual size-5"></div>
                    <span>Carrier (5)</span>
                </div>
                <div class="ship-item" data-ship="cruiser" data-size="3">
                    <div class="ship-visual size-3"></div>
                    <span>Cruiser (3)</span>
                </div>
                <div class="ship-item" data-ship="destroyer" data-size="2">
                    <div class="ship-visual size-2"></div>
                    <span>Destroyer (2)</span>
                </div>
            </div>

            <div class="placement-board-container">
                <h3>Your Board</h3>
                <div id="placementGrid" class="grid-wrapper"></div>
            </div>

            <div class="placement-controls">
                <button id="randomPlace" class="btn">Random Placement</button>
                <button id="startGame" class="btn btn-primary" disabled>Start Game</button>
            </div>
        </div>

        <!-- Game Screen -->
        <div id="gameScreen" class="game-screen" style="display: none;">
            <div class="boards-container">
                <div class="board-section">
                    <h3>Your Board</h3>
                    <div id="playerGrid" class="grid-wrapper"></div>
                </div>

                <div class="board-section">
                    <h3>Enemy Board</h3>
                    <div id="computerGrid" class="grid-wrapper"></div>
                </div>
            </div>
        </div>

        <div id="message" class="message"></div>
    </div>

    <!-- Game Over Modal -->
    <div id="gameOverModal" class="modal">
        <div class="modal-content">
            <h2>🎉 Victory! 🎉</h2>
            <p id="winMessage">You found all the ships!</p>
            <div class="stats">
                <p><strong>Total Shots:</strong> <span id="finalShots">0</span></p>
                <p><strong>Hits:</strong> <span id="finalHits">0</span></p>
                <p><strong>Misses:</strong> <span id="finalMisses">0</span></p>
                <p><strong>Accuracy:</strong> <span id="finalAccuracy">0%</span></p>
            </div>
            <button id="playAgain" class="btn-play-again">Play Again</button>
        </div>
    </div>

    <script src="script.js"></script>
</body>
</html>
