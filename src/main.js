import { GameState } from './systems/GameState.js';
import { AudioManager } from './systems/AudioManager.js';
import { UI } from './ui/UIManager.js';
import { Board } from './entities/Board.js';
import { Piece } from './entities/Piece.js';
import { getRandomPieceForStage } from './utils/shapes.js';
import { CELL_SIZE, BOARD_COLS, BOARD_ROWS } from './config/gameConfig.js';

let boardEntity = null;
let previewCanvas = null;
let previewCtx = null;

function init() {
    console.log("Block Puzzle App Initializing...");
    UI.init();
    
    boardEntity = new Board('game-canvas');
    previewCanvas = document.getElementById('preview-canvas');
    previewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;

    // Connect UI requests to Game Engine
    UI.onStartGame = (level, endless) => {
        generatePreviewPieces(level);
    };

    initInteraction();
    requestAnimationFrame(gameLoop);
}

function generatePreviewPieces(stage) {
    let validSet = false;
    let attempts = 0;
    
    while (!validSet && attempts < 50) {
        GameState.previewPieces = [];
        for (let i = 0; i < 3; i++) {
            const shapeDef = getRandomPieceForStage(stage);
            GameState.previewPieces.push(new Piece(shapeDef));
        }
        
        if (canPlaceAnyPiece()) {
            validSet = true;
        }
        attempts++;
    }
    
    // Safety fallback just in case
    if (!validSet) {
        GameState.previewPieces = [];
        const fallbackShape = { id: 1, matrix: [[1]], color: 1, key: '1x1' };
        GameState.previewPieces.push(new Piece(fallbackShape));
        GameState.previewPieces.push(new Piece(fallbackShape));
        GameState.previewPieces.push(new Piece(fallbackShape));
    }
}

function gameLoop() {
    if (GameState.screen === 'playing') {
        boardEntity.render();
        renderPreviewPanel();
        
        // Render dragging piece on top of everything
        const dragged = GameState.previewPieces.find(p => p.isDragging);
        if (dragged && !GameState.isBombActive) {
            dragged.renderWhileDragging(boardEntity.ctx);
        }
    }
    requestAnimationFrame(gameLoop);
}

function renderPreviewPanel() {
    if (!previewCtx) return;
    previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    
    const slotWidth = previewCanvas.width / 3;
    GameState.previewPieces.forEach((piece, index) => {
        const slotStartX = index * slotWidth;
        const centerY = previewCanvas.height / 2;
        piece.renderInPreview(previewCtx, slotStartX, slotWidth, centerY);
    });
}

function initInteraction() {
    let isDragging = false;
    let dragIndex = -1;

    const getEventPos = (e, canvas) => {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: clientX - rect.left,
            y: clientY - rect.top,
            clientX, clientY
        };
    };

    const onDown = (e) => {
        if (GameState.screen !== 'playing') return;
        if (GameState.isBombActive) return; // Block dragging if bomb active
        
        const pos = getEventPos(e, previewCanvas);
        
        const slotWidth = previewCanvas.width / 3;
        dragIndex = Math.floor(pos.x / slotWidth);

        const piece = GameState.previewPieces[dragIndex];
        if (piece && piece.active) {
            isDragging = true;
            piece.isDragging = true;
            
            const boardRect = boardEntity.canvas.getBoundingClientRect();
            piece.dragX = pos.clientX - boardRect.left - (CELL_SIZE * piece.cols / 2);
            piece.dragY = pos.clientY - boardRect.top - (CELL_SIZE * piece.rows);
        }
    };

    const onMove = (e) => {
        if (!isDragging) return;
        e.preventDefault(); 
        const boardRect = boardEntity.canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        const piece = GameState.previewPieces[dragIndex];
        piece.dragX = clientX - boardRect.left - (CELL_SIZE * piece.cols / 2);
        piece.dragY = clientY - boardRect.top - (CELL_SIZE * piece.rows / 2);
    };

    const onUp = (e) => {
        if (!isDragging) return;
        isDragging = false;
        const piece = GameState.previewPieces[dragIndex];
        piece.isDragging = false;
        
        handlePieceDrop(piece);
    };

    if (previewCanvas) {
        previewCanvas.addEventListener('mousedown', onDown);
        previewCanvas.addEventListener('touchstart', onDown, {passive: false});
    }
    
    window.addEventListener('mousemove', onMove, {passive: false});
    window.addEventListener('touchmove', onMove, {passive: false});
    
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);

    // Bomb Targeting Interaction
    if (boardEntity.canvas) {
        boardEntity.canvas.addEventListener('mousemove', (e) => {
            if (GameState.isBombActive) {
                const pos = getEventPos(e, boardEntity.canvas);
                GameState.bombHoverCol = Math.floor(pos.x / CELL_SIZE);
                GameState.bombHoverRow = Math.floor(pos.y / CELL_SIZE);
            } else {
                GameState.bombHoverCol = -1;
            }
        });
        boardEntity.canvas.addEventListener('mouseleave', () => { GameState.bombHoverCol = -1; });

        boardEntity.canvas.addEventListener('click', (e) => {
            if (GameState.isBombActive && GameState.items.bomb > 0) {
                const pos = getEventPos(e, boardEntity.canvas);
                handleBombBlast(Math.floor(pos.y / CELL_SIZE), Math.floor(pos.x / CELL_SIZE));
            }
        });
    }
}

function handleBombBlast(row, col) {
    let blocksCleared = [];

    for (let r = row - 1; r <= row + 1; r++) {
        for (let c = col - 1; c <= col + 1; c++) {
            if (r >= 0 && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS) {
                if (GameState.board[r][c] !== 0) {
                    blocksCleared.push({r, c, color: GameState.board[r][c]});
                    GameState.board[r][c] = 0;
                }
            }
        }
    }

    if (blocksCleared.length > 0) {
        GameState.items.bomb -= 1;
        GameState.isBombActive = false;
        UI.updateBombUI();
        
        if (GameState.settings.sfx) AudioManager.playCombo(); // big explosion
        document.getElementById('board-area').classList.add('shake');
        setTimeout(() => document.getElementById('board-area').classList.remove('shake'), 400);

        boardEntity.triggerBubblePopAnimation(blocksCleared);
        
        GameState.addScore(blocksCleared.length * 20); 
        
        checkLines(); // Maybe they cleared a full line thanks to the bomb hole 
        UI.updateScore();

        if (GameState.previewPieces.every(p => !p.active)) {
            generatePreviewPieces(GameState.currentLevel);
        }
        checkGameOver();
    }
}

function handlePieceDrop(piece) {
    const col = Math.round(piece.dragX / CELL_SIZE);
    const row = Math.round(piece.dragY / CELL_SIZE);

    if (boardEntity.canPlace(piece, row, col)) {
        boardEntity.placePiece(piece, row, col);
        piece.active = false;
        
        if(GameState.settings.sfx) AudioManager.playDrop();
        
        // Base score
        let blocks = 0;
        piece.shapeDef.matrix.forEach(r => r.forEach(c => { if(c===1) blocks++; }));
        GameState.addScore(blocks * 10);
        
        checkLines();
        
        if (GameState.previewPieces.every(p => !p.active)) {
            generatePreviewPieces(GameState.currentLevel);
        }

        checkGameOver();
    }
    UI.updateScore();
}

function checkLines() {
    let linesCleared = 0;
    let rowsToClear = [];
    let colsToClear = [];

    for (let r=0; r<BOARD_ROWS; r++) {
        if (GameState.board[r].every(cell => cell !== 0)) {
            rowsToClear.push(r);
        }
    }
    for (let c=0; c<BOARD_COLS; c++) {
        let colFull = true;
        for (let r=0; r<BOARD_ROWS; r++) {
            if (GameState.board[r][c] === 0) { colFull = false; break; }
        }
        if (colFull) colsToClear.push(c);
    }

    rowsToClear.forEach(r => {
        for (let c=0; c<BOARD_COLS; c++) GameState.board[r][c] = 0;
        linesCleared++;
    });
    
    colsToClear.forEach(c => {
        for (let r=0; r<BOARD_ROWS; r++) GameState.board[r][c] = 0;
        linesCleared++;
    });

    if (linesCleared > 0) {
        let multiplier = (linesCleared > 1) ? linesCleared : 1;
        GameState.addScore((linesCleared * 100) * multiplier);
        
        let blocksCleared = [];
        rowsToClear.forEach(r => {
            for(let c=0; c<BOARD_COLS; c++) blocksCleared.push({r, c, color: 0}); // Simplified for rows
        });
        colsToClear.forEach(c => {
            for(let r=0; r<BOARD_ROWS; r++) blocksCleared.push({r, c, color: 0});
        });

        boardEntity.triggerBubblePopAnimation(blocksCleared);

        GameState.linesClearedTotal += linesCleared;
        const newBombs = Math.floor(GameState.linesClearedTotal / 10);
        if (newBombs > 0) {
            GameState.items.bomb = Math.min(3, GameState.items.bomb + newBombs); // Max 3 bombs
            GameState.linesClearedTotal %= 10;
        }

        if (linesCleared >= 2) {
            if(GameState.settings.sfx) AudioManager.playCombo();
            document.getElementById('board-area').classList.add('shake');
            setTimeout(() => document.getElementById('board-area').classList.remove('shake'), 300);
        } else {
            if(GameState.settings.sfx) AudioManager.playClear();
        }
    }
}

function canPlaceAnyPiece() {
    const activePieces = GameState.previewPieces.filter(p => p.active);
    if (activePieces.length === 0) return true;
    
    for (let piece of activePieces) {
        for (let r=0; r <= BOARD_ROWS - piece.rows; r++) {
            for (let c=0; c <= BOARD_COLS - piece.cols; c++) {
                if (boardEntity.canPlace(piece, r, c)) return true;
            }
        }
    }
    return false;
}

function checkGameOver() {
    if (!canPlaceAnyPiece()) {
        if(GameState.settings.sfx) AudioManager.playGameOver();
        document.getElementById('go-score').innerText = GameState.score;
        document.getElementById('go-high').innerText = "最高分: " + Math.max(GameState.score, GameState.highScore);
        UI.showModal('gameOver');
    }
}

document.addEventListener('DOMContentLoaded', init);
