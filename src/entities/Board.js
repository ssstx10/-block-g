import { BOARD_COLS, BOARD_ROWS, CELL_SIZE, COLORS, SHADOW_COLORS } from '../config/gameConfig.js';
import { GameState } from '../systems/GameState.js';

export class Board {
    constructor(canvasId) {
        this.ctx = null;
        this.canvas = document.getElementById(canvasId);
        
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
        }

        // Store particles for bubble pop animations
        this.particles = [];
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

        // Feature: Bomb Targeting Red Box
        this.drawBombTargeting();

        // Feature: Bubble Pop Particles
        this.drawParticles();
    }

    drawFilledCell(x, y, colorId) {
        if (!COLORS[colorId]) return;

        // Base color slightly rounded and inset bottom shadow
        this.ctx.beginPath();
        this.ctx.roundRect(x, y, CELL_SIZE, CELL_SIZE, 5);
        this.ctx.fillStyle = COLORS[colorId];
        this.ctx.fill();
        
        // Bottom shadow (faux inset)
        this.ctx.beginPath();
        // Just filling the bottom few pixels with clipping or roundRect
        this.ctx.roundRect(x, y + CELL_SIZE - 4, CELL_SIZE, 4, [0, 0, 5, 5]);
        this.ctx.fillStyle = SHADOW_COLORS[colorId];
        this.ctx.fill();

        // Highlight logic top edge
        this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
        this.ctx.fillRect(x + 2, y + 2, CELL_SIZE - 4, 3);
    }

    drawEmptyCell(x, y) {
        this.ctx.fillStyle = '#f7f4ff';
        this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
        this.ctx.strokeStyle = '#c9bfe0';
        this.ctx.lineWidth = 2;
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

    triggerBubblePopAnimation(blocks) {
        blocks.forEach(block => {
            const count = 3 + Math.floor(Math.random() * 3);
            for (let i = 0; i < count; i++) {
                this.particles.push({
                    x: block.c * CELL_SIZE + CELL_SIZE/2 + (Math.random() * 20 - 10),
                    y: block.r * CELL_SIZE + CELL_SIZE/2 + (Math.random() * 20 - 10),
                    radius: 2 + Math.random() * 5,
                    maxRadius: 15 + Math.random() * 15,
                    alpha: 1.0,
                    velocity: 0.5 + Math.random(),
                });
            }
        });
    }

    drawParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(255,255,255,${Math.max(0, p.alpha * 0.4)})`;
            this.ctx.fill();
            this.ctx.lineWidth = 2;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, p.alpha)})`;
            this.ctx.stroke();

            p.radius += p.velocity * 2;
            p.alpha -= 0.05;

            if (p.alpha <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    drawBombTargeting() {
        if (GameState.isBombActive && GameState.bombHoverCol >= 0 && GameState.bombHoverRow >= 0) {
            const row = GameState.bombHoverRow;
            const col = GameState.bombHoverCol;

            this.ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
            this.ctx.strokeStyle = 'rgba(255, 50, 50, 0.8)';
            this.ctx.lineWidth = 3;

            for (let r = row - 1; r <= row + 1; r++) {
                for (let c = col - 1; c <= col + 1; c++) {
                    if (r >= 0 && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS) {
                        this.ctx.fillRect(c * CELL_SIZE, r * CELL_SIZE, CELL_SIZE, CELL_SIZE);
                        this.ctx.strokeRect(c * CELL_SIZE + 2, r * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
                    }
                }
            }
        }
    }
}
