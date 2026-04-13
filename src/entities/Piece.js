import { CELL_SIZE, COLORS } from '../config/gameConfig.js';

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

    renderInPreview(ctx, slotStartX, slotWidth, py) {
        if (!this.active || this.isDragging) return;

        const pCellSize = 28;
        const startX = slotStartX + (slotWidth - (this.cols * pCellSize)) / 2;
        const startY = py - (this.rows * pCellSize) / 2;

        ctx.fillStyle = COLORS[this.shapeDef.color];
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.shapeDef.matrix[r].length; c++) {
                if (this.shapeDef.matrix[r][c] === 1) {
                    const px = startX + c * pCellSize;
                    const pyCell = startY + r * pCellSize;
                    
                    ctx.fillRect(px, pyCell, pCellSize, pCellSize);
                    
                    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
                    ctx.strokeRect(px, pyCell, pCellSize, pCellSize);
                }
            }
        }
    }

    renderWhileDragging(ctx) {
        if (!this.active || !this.isDragging) return;

        ctx.fillStyle = COLORS[this.shapeDef.color];
        ctx.globalAlpha = 0.8;
        
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.shapeDef.matrix[r].length; c++) {
                if (this.shapeDef.matrix[r][c] === 1) {
                    const x = this.dragX + c * CELL_SIZE;
                    const y = this.dragY + r * CELL_SIZE;
                    
                    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
                    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
                    ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
                }
            }
        }
        ctx.globalAlpha = 1.0;
    }
}
