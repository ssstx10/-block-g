import { BOARD_COLS, BOARD_ROWS, CELL_SIZE, COLORS } from '../config/gameConfig.js';
import { GameState } from '../systems/GameState.js';

export class Board {
    constructor(canvasId) {
        this.ctx = null;
        this.canvas = document.getElementById(canvasId);
        
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
        }

        // Store flash states for animations
        this.flashRows = [];
        this.flashCols = [];
        this.flashAlpha = 0;
    }

    render() {
        if (!this.ctx) return;
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw regular grid
        for (let r = 0; r < BOARD_ROWS; r++) {
            for (let c = 0; c < BOARD_COLS; c++) {
                const x = c * CELL_SIZE;
                const y = r * CELL_SIZE;
                const val = GameState.board[r][c];
                
                if (val !== 0) {
                    this.drawFilledCell(x, y, val);
                } else {
                    this.drawEmptyCell(x, y);
                }
            }
        }

        // Feature: Hover prediction
        this.drawHoverPrediction();

        // Feature: Clear Flash Animation overlay
        if (this.flashAlpha > 0) {
            this.ctx.fillStyle = `rgba(255, 255, 255, ${this.flashAlpha})`;
            this.flashRows.forEach(r => {
                this.ctx.fillRect(0, r * CELL_SIZE, this.canvas.width, CELL_SIZE);
            });
            this.flashCols.forEach(c => {
                this.ctx.fillRect(c * CELL_SIZE, 0, CELL_SIZE, this.canvas.height);
            });
            this.flashAlpha -= 0.05; // Fade out
            if (this.flashAlpha < 0) {
                this.flashAlpha = 0;
                this.flashRows = [];
                this.flashCols = [];
            }
        }
    }

    drawFilledCell(x, y, colorId) {
        this.ctx.fillStyle = COLORS[colorId];
        this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
        
        // Highlight logic
        this.ctx.fillStyle = 'rgba(255,255,255,0.4)';
        this.ctx.fillRect(x + 2, y + 2, CELL_SIZE - 4, 5);
        this.ctx.strokeStyle = 'rgba(0,0,0,0.1)';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);

        // Cute eyes
        this.ctx.fillStyle = '#333';
        this.ctx.beginPath();
        this.ctx.arc(x + CELL_SIZE/2 - 4, y + CELL_SIZE/2 - 2, 2, 0, Math.PI*2);
        this.ctx.arc(x + CELL_SIZE/2 + 4, y + CELL_SIZE/2 - 2, 2, 0, Math.PI*2);
        this.ctx.fill();
    }

    drawEmptyCell(x, y) {
        this.ctx.strokeStyle = '#E0E0E0';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
    }

    // Highlighting full lines when dragging
    drawHoverPrediction() {
        const draggedPiece = GameState.previewPieces.find(p => p.isDragging);
        if (!draggedPiece) return;

        // Calculate potential snap position
        const col = Math.round(draggedPiece.dragX / CELL_SIZE);
        const row = Math.round(draggedPiece.dragY / CELL_SIZE);
        
        // Check if placement is valid
        if (this.canPlace(draggedPiece, row, col)) {
            
            this.drawTintedDropShadow(draggedPiece, row, col);
            
            // Check what lines it would clear
            this.drawPredictionHighlight(draggedPiece, row, col);
        }
    }

    drawTintedDropShadow(piece, row, col) {
        this.ctx.fillStyle = COLORS[piece.shapeDef.color];
        this.ctx.globalAlpha = 0.3; // jelly style shadow
        for (let r = 0; r < piece.rows; r++) {
            for (let c = 0; c < piece.shapeDef.matrix[r].length; c++) {
                if (piece.shapeDef.matrix[r][c] === 1) {
                    const x = (col + c) * CELL_SIZE;
                    const y = (row + r) * CELL_SIZE;
                    this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
                    
                    // inner glow style shadow border
                    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
                    this.ctx.lineWidth = 2;
                    this.ctx.strokeRect(x+2, y+2, CELL_SIZE-4, CELL_SIZE-4);
                }
            }
        }
        this.ctx.globalAlpha = 1.0;
    }

    drawPredictionHighlight(piece, row, col) {
        let clearedRows = [];
        let clearedCols = [];

        // Simulate board state
        let tempBoard = GameState.board.map(r => [...r]);
        
        for (let r=0; r<piece.rows; r++) {
            for (let c=0; c<piece.shapeDef.matrix[r].length; c++) {
                if (piece.shapeDef.matrix[r][c] === 1) {
                    tempBoard[row+r][col+c] = piece.shapeDef.color;
                }
            }
        }

        // Find rows to clear
        for (let r=0; r<BOARD_ROWS; r++) {
            if (tempBoard[r].every(cell => cell !== 0)) {
                clearedRows.push(r);
            }
        }

        // Find cols to clear
        for (let c=0; c<BOARD_COLS; c++) {
            let colFull = true;
            for (let r=0; r<BOARD_ROWS; r++) {
                if (tempBoard[r][c] === 0) { colFull = false; break; }
            }
            if (colFull) clearedCols.push(c);
        }

        // Draw overlay
        if (clearedRows.length > 0 || clearedCols.length > 0) {
            // Provide a pulsing white/gold flash overlay
            const alpha = 0.5 + Math.sin(Date.now() / 150) * 0.2;
            this.ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`; // Golden highlight
            
            clearedRows.forEach(r => {
                this.ctx.fillRect(0, r * CELL_SIZE, this.canvas.width, CELL_SIZE);
            });
            clearedCols.forEach(c => {
                this.ctx.fillRect(c * CELL_SIZE, 0, CELL_SIZE, this.canvas.height);
            });
        }
    }

    canPlace(piece, row, col) {
        if (col < 0 || row < 0 || col + piece.cols > BOARD_COLS || row + piece.rows > BOARD_ROWS) {
            return false;
        }

        for (let r = 0; r < piece.rows; r++) {
            for (let c = 0; c < piece.shapeDef.matrix[r].length; c++) {
                if (piece.shapeDef.matrix[r][c] === 1) {
                    if (GameState.board[row + r][col + c] !== 0) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    placePiece(piece, row, col) {
        for (let r = 0; r < piece.rows; r++) {
            for (let c = 0; c < piece.shapeDef.matrix[r].length; c++) {
                if (piece.shapeDef.matrix[r][c] === 1) {
                    GameState.board[row + r][col + c] = piece.shapeDef.color;
                }
            }
        }
    }

    triggerClearAnimation(rows, cols) {
        this.flashRows = rows;
        this.flashCols = cols;
        this.flashAlpha = 1.0;
    }
}
