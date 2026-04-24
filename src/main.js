import { GameState } from './systems/GameState.js';
import { UI } from './ui/UIManager.js';
import { Board } from './entities/Board.js';
import { Piece } from './entities/Piece.js';
import { getRandomPieceForStage } from './utils/shapes.js';
import { BOARD_ROWS, BOARD_COLS } from './config/gameConfig.js';
import { LineChecker } from './systems/LineChecker.js';
import { InputHandler } from './systems/InputHandler.js';

let boardEntity = null;
let previewCanvas = null;
let previewCtx = null;

function init() {
    console.log("Block Puzzle App Initializing...");
    UI.init();
    
    boardEntity = new Board('game-canvas');
    previewCanvas = document.getElementById('preview-canvas');
    previewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;

    LineChecker.init(boardEntity);

    // Connect UI requests to Game Engine
    UI.onStartGame = (level, endless) => {
        generatePreviewPieces(level);
    };

    InputHandler.init(boardEntity, previewCanvas, generatePreviewPieces);
    
    requestAnimationFrame(gameLoop);
}

function generatePreviewPieces(stage) {
    // PERF-3: Fast fail if board is too full
    let emptyCount = 0;
    for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
            if (GameState.board[r][c] === 0) emptyCount++;
        }
    }
    
    if (emptyCount <= 3) {
        GameState.previewPieces = [];
        const fallbackShape = { id: 1, matrix: [[1]], color: 1, key: '1x1' };
        GameState.previewPieces.push(new Piece(fallbackShape));
        GameState.previewPieces.push(new Piece(fallbackShape));
        GameState.previewPieces.push(new Piece(fallbackShape));
        return;
    }

    let validSet = false;
    let attempts = 0;
    
    while (!validSet && attempts < 50) {
        GameState.previewPieces = [];
        for (let i = 0; i < 3; i++) {
            const shapeDef = getRandomPieceForStage(stage);
            GameState.previewPieces.push(new Piece(shapeDef));
        }
        
        if (LineChecker.canPlaceAnyPiece()) {
            validSet = true;
        }
        attempts++;
    }
    
    if (!validSet) {
        GameState.previewPieces = [];
        const fallbackShape = { id: 1, matrix: [[1]], color: 1, key: '1x1' };
        GameState.previewPieces.push(new Piece(fallbackShape));
        GameState.previewPieces.push(new Piece(fallbackShape));
        GameState.previewPieces.push(new Piece(fallbackShape));
    }
}

function gameLoop(time) {
    if (GameState.screen !== 'playing') {
        requestAnimationFrame(gameLoop);
        return;
    }

    // Pass time to board entity for animations (breathing, floaters, etc.)
    boardEntity.render(time);
    renderPreviewPanel(time);
    
    // Render dragging piece on top of everything
    const dragged = GameState.previewPieces.find(p => p.isDragging);
    if (dragged && !GameState.isBombActive) {
        dragged.renderWhileDragging(boardEntity.ctx);
    }
    
    requestAnimationFrame(gameLoop);
}

function renderPreviewPanel(time) {
    if (!previewCtx) return;
    previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    
    const slotWidth = previewCanvas.width / 3;
    GameState.previewPieces.forEach((piece, index) => {
        const slotStartX = index * slotWidth;
        const centerY = previewCanvas.height / 2;
        piece.renderInPreview(previewCtx, slotStartX, slotWidth, centerY, time);
    });
}

document.addEventListener('DOMContentLoaded', init);
