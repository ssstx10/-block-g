import { BOARD_COLS, BOARD_ROWS, CELL_SIZE, COLORS, SHADOW_COLORS } from '../config/gameConfig.js';
import { GameState } from '../systems/GameState.js';

export class Board {
    constructor(canvasId) {
        this.ctx = null;
        this.canvas = document.getElementById(canvasId);
        
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
        }

        this.particles = [];
        this.shockwaves = [];
        this.floatingTexts = [];
        
        this.flashAlpha = 0;
        this.shakeTime = 0;
        this.isDanger = false;
        this.dangerPulse = 0;
    }

    render(time) {
        if (!this.ctx) return;
        
        // Handle shake
        if (this.shakeTime > 0) {
            this.ctx.save();
            const dx = (Math.random() - 0.5) * 6;
            const dy = (Math.random() - 0.5) * 6;
            this.ctx.translate(dx, dy);
            this.shakeTime -= 16;
        } else {
            this.ctx.save();
        }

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

        this.drawHoverPrediction();
        this.drawBombTargeting();
        this.drawParticles();
        this.drawShockwaves();
        
        // Flash overlay (for combos/bombs)
        if (this.flashAlpha > 0) {
            this.ctx.fillStyle = `rgba(255, 255, 255, ${this.flashAlpha})`;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.flashAlpha -= 0.05;
        }

        // Danger vignette
        if (this.isDanger) {
            this.dangerPulse += 0.05;
            const alpha = 0.15 + Math.sin(this.dangerPulse) * 0.1;
            const gradient = this.ctx.createRadialGradient(
                this.canvas.width/2, this.canvas.height/2, this.canvas.width/3,
                this.canvas.width/2, this.canvas.height/2, this.canvas.width
            );
            gradient.addColorStop(0, 'rgba(255, 0, 0, 0)');
            gradient.addColorStop(1, `rgba(255, 0, 0, ${alpha})`);
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }

        this.drawFloatingTexts();

        this.ctx.restore(); // Restore shake translation
    }

    drawFilledCell(x, y, colorId) {
        if (!COLORS[colorId]) return;

        // ANI-1: Jelly Material & Gradient
        const grad = this.ctx.createLinearGradient(x, y, x, y + CELL_SIZE);
        grad.addColorStop(0, COLORS[colorId]);
        // slight darken at bottom
        grad.addColorStop(1, SHADOW_COLORS[colorId]);

        this.ctx.beginPath();
        this.ctx.roundRect(x, y, CELL_SIZE, CELL_SIZE, 5);
        this.ctx.fillStyle = grad;
        this.ctx.fill();
        
        // Bottom shadow (faux inset)
        this.ctx.beginPath();
        this.ctx.roundRect(x, y + CELL_SIZE - 4, CELL_SIZE, 4, [0, 0, 5, 5]);
        this.ctx.fillStyle = SHADOW_COLORS[colorId];
        this.ctx.fill();

        // Top arc highlight (candy gloss)
        this.ctx.beginPath();
        this.ctx.ellipse(x + CELL_SIZE/2, y + 6, CELL_SIZE/2 - 4, 3, 0, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(255,255,255,0.6)';
        this.ctx.fill();
    }

    drawEmptyCell(x, y) {
        this.ctx.fillStyle = '#f7f4ff';
        this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
        this.ctx.strokeStyle = '#c9bfe0';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
    }

    drawHoverPrediction() {
        const draggedPiece = GameState.previewPieces.find(p => p.isDragging);
        if (!draggedPiece) return;

        const col = Math.round(draggedPiece.dragX / CELL_SIZE);
        const row = Math.round(draggedPiece.dragY / CELL_SIZE);
        
        if (this.canPlace(draggedPiece, row, col)) {
            this.drawTintedDropShadow(draggedPiece, row, col);
            this.drawPredictionHighlight(draggedPiece, row, col);
        }
    }

    drawTintedDropShadow(piece, row, col) {
        this.ctx.fillStyle = COLORS[piece.shapeDef.color];
        this.ctx.globalAlpha = 0.3;
        for (let r = 0; r < piece.rows; r++) {
            for (let c = 0; c < piece.shapeDef.matrix[r].length; c++) {
                if (piece.shapeDef.matrix[r][c] === 1) {
                    const x = (col + c) * CELL_SIZE;
                    const y = (row + r) * CELL_SIZE;
                    this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
                    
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

        let tempBoard = GameState.board.map(r => [...r]);
        
        for (let r=0; r<piece.rows; r++) {
            for (let c=0; c<piece.shapeDef.matrix[r].length; c++) {
                if (piece.shapeDef.matrix[r][c] === 1) {
                    tempBoard[row+r][col+c] = piece.shapeDef.color;
                }
            }
        }

        for (let r=0; r<BOARD_ROWS; r++) {
            if (tempBoard[r].every(cell => cell !== 0)) clearedRows.push(r);
        }

        for (let c=0; c<BOARD_COLS; c++) {
            let colFull = true;
            for (let r=0; r<BOARD_ROWS; r++) {
                if (tempBoard[r][c] === 0) { colFull = false; break; }
            }
            if (colFull) clearedCols.push(c);
        }

        if (clearedRows.length > 0 || clearedCols.length > 0) {
            const alpha = 0.5 + Math.sin(Date.now() / 150) * 0.2;
            this.ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
            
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
                    if (GameState.board[row + r][col + c] !== 0) return false;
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

    // ANI-3: Mix particle shapes (circles, stars, crosses)
    triggerBubblePopAnimation(blocks) {
        blocks.forEach(block => {
            const color = COLORS[block.color] || '#ffffff';
            const count = 4 + Math.floor(Math.random() * 4);
            for (let i = 0; i < count; i++) {
                const types = ['circle', 'star', 'cross'];
                this.particles.push({
                    x: block.c * CELL_SIZE + CELL_SIZE/2 + (Math.random() * 20 - 10),
                    y: block.r * CELL_SIZE + CELL_SIZE/2 + (Math.random() * 20 - 10),
                    radius: 3 + Math.random() * 6,
                    alpha: 1.0,
                    velocity: 0.5 + Math.random() * 2,
                    vx: (Math.random() - 0.5) * 5,
                    vy: (Math.random() - 0.5) * 5,
                    color: color,
                    type: types[Math.floor(Math.random() * types.length)],
                    rot: Math.random() * Math.PI
                });
            }
        });
    }

    triggerFlash() {
        this.flashAlpha = 0.8;
        this.shakeTime = 300; // ms
    }

    setDanger(danger) {
        this.isDanger = danger;
    }

    showFloatingText(text) {
        this.floatingTexts.push({
            text: text,
            x: this.canvas.width / 2,
            y: this.canvas.height / 2,
            life: 60,
            maxLife: 60,
            scale: 0.1
        });
    }

    triggerBombShockwave(x, y) {
        this.shockwaves.push({ x, y, radius: 10, alpha: 1.0 });
    }

    drawShockwaves() {
        let writeIdx = 0;
        for (let i = 0; i < this.shockwaves.length; i++) {
            let sw = this.shockwaves[i];
            
            this.ctx.beginPath();
            this.ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI*2);
            this.ctx.lineWidth = 15 * sw.alpha;
            this.ctx.strokeStyle = `rgba(255, 200, 50, ${sw.alpha})`;
            this.ctx.stroke();

            sw.radius += 15;
            sw.alpha -= 0.05;

            if (sw.alpha > 0) this.shockwaves[writeIdx++] = sw;
        }
        this.shockwaves.length = writeIdx;
    }

    drawFloatingTexts() {
        let writeIdx = 0;
        for (let i = 0; i < this.floatingTexts.length; i++) {
            let ft = this.floatingTexts[i];
            
            this.ctx.save();
            this.ctx.translate(ft.x, ft.y);
            
            // Spring easing for scale
            if (ft.maxLife - ft.life < 10) {
                ft.scale += 0.15;
            } else if (ft.maxLife - ft.life < 15) {
                ft.scale -= 0.05;
            }

            this.ctx.scale(ft.scale, ft.scale);

            this.ctx.font = "bold 40px 'Fredoka One', sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.textBaseline = "middle";

            // Stroke
            this.ctx.lineWidth = 6;
            this.ctx.strokeStyle = '#2d3436';
            this.ctx.strokeText(ft.text, 0, 0);

            // Fill gradient
            const grad = this.ctx.createLinearGradient(0, -20, 0, 20);
            grad.addColorStop(0, '#ffeaa7');
            grad.addColorStop(1, '#fdcb6e');
            this.ctx.fillStyle = grad;
            this.ctx.fillText(ft.text, 0, 0);

            this.ctx.restore();

            ft.y -= 1.5;
            ft.life--;

            if (ft.life > 0) this.floatingTexts[writeIdx++] = ft;
        }
        this.floatingTexts.length = writeIdx;
    }

    drawParticles() {
        // PERF-2: Avoid splice
        let writeIdx = 0;
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            
            this.ctx.save();
            this.ctx.translate(p.x, p.y);
            this.ctx.rotate(p.rot);
            this.ctx.globalAlpha = Math.max(0, p.alpha);

            if (p.type === 'circle') {
                this.ctx.beginPath();
                this.ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
                this.ctx.fillStyle = p.color;
                this.ctx.fill();
                this.ctx.strokeStyle = '#fff';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
            } else if (p.type === 'star') {
                this.ctx.fillStyle = '#ffeaa7';
                this.ctx.beginPath();
                for (let j = 0; j < 5; j++) {
                    this.ctx.lineTo(Math.cos((18+j*72)*Math.PI/180)*p.radius, -Math.sin((18+j*72)*Math.PI/180)*p.radius);
                    this.ctx.lineTo(Math.cos((54+j*72)*Math.PI/180)*p.radius/2, -Math.sin((54+j*72)*Math.PI/180)*p.radius/2);
                }
                this.ctx.closePath();
                this.ctx.fill();
            } else if (p.type === 'cross') {
                this.ctx.fillStyle = '#fff';
                this.ctx.fillRect(-p.radius, -2, p.radius*2, 4);
                this.ctx.fillRect(-2, -p.radius, 4, p.radius*2);
            }

            this.ctx.restore();

            p.x += p.vx;
            p.y += p.vy;
            p.rot += 0.1;
            p.radius += p.velocity;
            p.alpha -= 0.03;

            if (p.alpha > 0) {
                this.particles[writeIdx++] = p;
            }
        }
        this.particles.length = writeIdx;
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
