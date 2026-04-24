import { GameState } from './GameState.js';
import { CELL_SIZE, BOARD_COLS, BOARD_ROWS, SCORE } from '../config/gameConfig.js';
import { AudioManager } from './AudioManager.js';
import { UI } from '../ui/UIManager.js';
import { LineChecker } from './LineChecker.js';

export const InputHandler = {
    boardEntity: null,
    previewCanvas: null,
    generatePreviewCb: null,

    init(board, previewCanvas, genCb) {
        this.boardEntity = board;
        this.previewCanvas = previewCanvas;
        this.generatePreviewCb = genCb;
        
        this.initInteraction();
    },

    initInteraction() {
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
            
            const pos = getEventPos(e, this.previewCanvas);
            
            const slotWidth = this.previewCanvas.width / 3;
            dragIndex = Math.floor(pos.x / slotWidth);

            const piece = GameState.previewPieces[dragIndex];
            if (piece && piece.active) {
                isDragging = true;
                piece.isDragging = true;
                
                const boardRect = this.boardEntity.canvas.getBoundingClientRect();
                piece.dragX = pos.clientX - boardRect.left - (CELL_SIZE * piece.cols / 2);
                piece.dragY = pos.clientY - boardRect.top - (CELL_SIZE * piece.rows / 2); // FIXED (BUG-4)
            }
        };

        const onMove = (e) => {
            if (!isDragging) return;
            e.preventDefault(); 
            const boardRect = this.boardEntity.canvas.getBoundingClientRect();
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
            
            this.handlePieceDrop(piece);
        };

        if (this.previewCanvas) {
            this.previewCanvas.addEventListener('mousedown', onDown);
            this.previewCanvas.addEventListener('touchstart', onDown, {passive: false});
        }
        
        window.addEventListener('mousemove', onMove, {passive: false});
        window.addEventListener('touchmove', onMove, {passive: false});
        
        window.addEventListener('mouseup', onUp);
        window.addEventListener('touchend', onUp);

        // Bomb Targeting Interaction
        if (this.boardEntity.canvas) {
            this.boardEntity.canvas.addEventListener('mousemove', (e) => {
                if (GameState.isBombActive) {
                    const pos = getEventPos(e, this.boardEntity.canvas);
                    GameState.bombHoverCol = Math.floor(pos.x / CELL_SIZE);
                    GameState.bombHoverRow = Math.floor(pos.y / CELL_SIZE);
                } else {
                    GameState.bombHoverCol = -1;
                }
            });
            this.boardEntity.canvas.addEventListener('mouseleave', () => { GameState.bombHoverCol = -1; });

            this.boardEntity.canvas.addEventListener('click', (e) => {
                if (GameState.isBombActive && GameState.items.bomb > 0) {
                    const pos = getEventPos(e, this.boardEntity.canvas);
                    this.handleBombBlast(Math.floor(pos.y / CELL_SIZE), Math.floor(pos.x / CELL_SIZE), pos.x, pos.y);
                }
            });
        }
    },

    handlePieceDrop(piece) {
        const col = Math.round(piece.dragX / CELL_SIZE);
        const row = Math.round(piece.dragY / CELL_SIZE);

        if (this.boardEntity.canPlace(piece, row, col)) {
            this.boardEntity.placePiece(piece, row, col);
            piece.active = false;
            
            if(GameState.settings.sfx) AudioManager.playDrop();
            if (navigator.vibrate) navigator.vibrate(20); // UX-4
            
            // Base score
            let blocks = 0;
            piece.shapeDef.matrix.forEach(r => r.forEach(c => { if(c===1) blocks++; }));
            GameState.addScore(blocks * SCORE.BLOCK_PLACE);
            
            LineChecker.checkLines();
            
            if (GameState.previewPieces.every(p => !p.active)) {
                this.generatePreviewCb(GameState.currentLevel);
            }

            LineChecker.checkGameOver();
        }
        UI.updateScore();
    },

    handleBombBlast(row, col, clickX, clickY) {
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
            this.boardEntity.triggerFlash();

            this.boardEntity.triggerBombShockwave(clickX, clickY);
            this.boardEntity.triggerBubblePopAnimation(blocksCleared);
            
            GameState.addScore(blocksCleared.length * SCORE.BOMB_CLEAR); 
            
            LineChecker.checkLines();
            UI.updateScore();

            if (GameState.previewPieces.every(p => !p.active)) {
                this.generatePreviewCb(GameState.currentLevel);
            }
            LineChecker.checkGameOver();
        } else {
            GameState.isBombActive = false;
            UI.updateBombUI();
        }
    }
};
