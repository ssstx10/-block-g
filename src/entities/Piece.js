import { CELL_SIZE, COLORS, SHADOW_COLORS } from '../config/gameConfig.js';

export class Piece {
    constructor(shapeData) {
        this.shapeDef = shapeData; // {id, matrix, color, key}
        this.active = true; // active in preview panel
        this.isDragging = false;
        
        // Coordinates for dragging
        this.dragX = 0;
        this.dragY = 0;
        
        // To cache its size
        this.rows = this.shapeDef.matrix.length;
        this.cols = Math.max(...this.shapeDef.matrix.map(row => row.length));
    }

    renderInPreview(ctx, slotStartX, slotWidth, py, time = 0) {
        if (!this.active || this.isDragging) return;

        const pCellSize = 28;
        const startX = slotStartX + (slotWidth - (this.cols * pCellSize)) / 2;
        const startY = py - (this.rows * pCellSize) / 2;

        ctx.save();
        
        // ANI-1: Breathing animation
        // Add a slight breathing scale based on time and shape ID to offset them
        const breathScale = 1.0 + Math.sin(time / 500 + this.shapeDef.id) * 0.03;
        
        // Translate to center to scale, then back
        const cx = startX + (this.cols * pCellSize) / 2;
        const cy = startY + (this.rows * pCellSize) / 2;
        ctx.translate(cx, cy);
        ctx.scale(breathScale, breathScale);
        ctx.translate(-cx, -cy);

        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.shapeDef.matrix[r].length; c++) {
                if (this.shapeDef.matrix[r][c] === 1) {
                    const px = startX + c * pCellSize;
                    const pyCell = startY + r * pCellSize;
                    
                    const grad = ctx.createLinearGradient(px, pyCell, px, pyCell + pCellSize);
                    grad.addColorStop(0, COLORS[this.shapeDef.color]);
                    grad.addColorStop(1, SHADOW_COLORS[this.shapeDef.color]);

                    ctx.beginPath();
                    ctx.roundRect(px, pyCell, pCellSize, pCellSize, 4);
                    ctx.fillStyle = grad;
                    ctx.fill();
                    
                    ctx.beginPath();
                    ctx.roundRect(px, pyCell + pCellSize - 3, pCellSize, 3, [0,0,4,4]);
                    ctx.fillStyle = SHADOW_COLORS[this.shapeDef.color];
                    ctx.fill();
                    
                    ctx.beginPath();
                    ctx.ellipse(px + pCellSize/2, pyCell + 4, pCellSize/2 - 3, 2, 0, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(255,255,255,0.6)';
                    ctx.fill();
                }
            }
        }
        ctx.restore();
    }

    renderWhileDragging(ctx) {
        if (!this.active || !this.isDragging) return;

        ctx.globalAlpha = 0.8;
        
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.shapeDef.matrix[r].length; c++) {
                if (this.shapeDef.matrix[r][c] === 1) {
                    const x = this.dragX + c * CELL_SIZE;
                    const y = this.dragY + r * CELL_SIZE;
                    
                    const grad = ctx.createLinearGradient(x, y, x, y + CELL_SIZE);
                    grad.addColorStop(0, COLORS[this.shapeDef.color]);
                    grad.addColorStop(1, SHADOW_COLORS[this.shapeDef.color]);

                    ctx.beginPath();
                    ctx.roundRect(x, y, CELL_SIZE, CELL_SIZE, 5);
                    ctx.fillStyle = grad;
                    ctx.fill();
                    
                    ctx.beginPath();
                    ctx.roundRect(x, y + CELL_SIZE - 4, CELL_SIZE, 4, [0,0,5,5]);
                    ctx.fillStyle = SHADOW_COLORS[this.shapeDef.color];
                    ctx.fill();
                    
                    ctx.beginPath();
                    ctx.ellipse(x + CELL_SIZE/2, y + 6, CELL_SIZE/2 - 4, 3, 0, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(255,255,255,0.6)';
                    ctx.fill();
                }
            }
        }
        ctx.globalAlpha = 1.0;
    }
}
