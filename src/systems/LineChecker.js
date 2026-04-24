import { GameState } from './GameState.js';
import { BOARD_COLS, BOARD_ROWS, SCORE, BOMB } from '../config/gameConfig.js';
import { AudioManager } from './AudioManager.js';
import { UI } from '../ui/UIManager.js';

export const LineChecker = {
    boardEntity: null,

    init(board) {
        this.boardEntity = board;
    },

    checkLines(generatePreviewPiecesCb) {
        let linesCleared = 0;
        let rowsToClear = [];
        let colsToClear = [];

        // Check rows
        for (let r=0; r<BOARD_ROWS; r++) {
            if (GameState.board[r].every(cell => cell !== 0)) {
                rowsToClear.push(r);
            }
        }
        
        // Check cols
        for (let c=0; c<BOARD_COLS; c++) {
            let colFull = true;
            for (let r=0; r<BOARD_ROWS; r++) {
                if (GameState.board[r][c] === 0) { colFull = false; break; }
            }
            if (colFull) colsToClear.push(c);
        }

        // Collect blocks and their original colors for particles BEFORE clearing
        let blocksCleared = [];
        rowsToClear.forEach(r => {
            for (let c=0; c<BOARD_COLS; c++) {
                if (GameState.board[r][c] !== 0) {
                    blocksCleared.push({r, c, color: GameState.board[r][c]});
                }
            }
        });
        colsToClear.forEach(c => {
            for (let r=0; r<BOARD_ROWS; r++) {
                // Ensure we don't double count intersection cells
                if (GameState.board[r][c] !== 0 && !rowsToClear.includes(r)) {
                    blocksCleared.push({r, c, color: GameState.board[r][c]});
                }
            }
        });

        // Clear the board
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
            GameState.addScore((linesCleared * SCORE.LINE_CLEAR) * multiplier);
            
            // UX-1: Combo system
            GameState.comboCount++;
            if (GameState.comboCount >= 2) {
                this.boardEntity.showFloatingText(`Combo x${GameState.comboCount}!`);
            }
            
            if (linesCleared >= 2) {
                this.boardEntity.showFloatingText(["Good!", "Great!", "Amazing!"][Math.min(2, linesCleared-2)]);
            }

            // Haptic Feedback
            if (navigator.vibrate) {
                if (linesCleared >= 2 || GameState.comboCount >= 2) navigator.vibrate([50, 30, 100]);
                else navigator.vibrate(50);
            }

            this.boardEntity.triggerBubblePopAnimation(blocksCleared);

            GameState.linesClearedTotal += linesCleared;
            const newBombs = Math.floor(GameState.linesClearedTotal / BOMB.LINES_TO_EARN);
            if (newBombs > 0) {
                GameState.items.bomb = Math.min(BOMB.MAX, GameState.items.bomb + newBombs);
                GameState.linesClearedTotal %= BOMB.LINES_TO_EARN;
            }

            if (linesCleared >= 2) {
                if(GameState.settings.sfx) AudioManager.playCombo();
                this.boardEntity.triggerFlash();
            } else {
                if(GameState.settings.sfx) AudioManager.playClear();
            }
        } else {
            GameState.comboCount = 0;
        }
        
        UI.updateBombUI();
        UI.updateScore();
    },

    canPlaceAnyPiece() {
        const activePieces = GameState.previewPieces.filter(p => p.active);
        if (activePieces.length === 0) return true;
        
        for (let piece of activePieces) {
            for (let r=0; r <= BOARD_ROWS - piece.rows; r++) {
                for (let c=0; c <= BOARD_COLS - piece.cols; c++) {
                    if (this.boardEntity.canPlace(piece, r, c)) return true;
                }
            }
        }
        return false;
    },
    
    checkDanger() {
        // ANI-4: Danger warning if very few spaces are left
        let emptyCount = 0;
        for (let r = 0; r < BOARD_ROWS; r++) {
            for (let c = 0; c < BOARD_COLS; c++) {
                if (GameState.board[r][c] === 0) emptyCount++;
            }
        }
        
        if (emptyCount <= 12) {
            this.boardEntity.setDanger(true);
        } else {
            this.boardEntity.setDanger(false);
        }
    },

    checkGameOver() {
        this.checkDanger();
        
        if (!this.canPlaceAnyPiece()) {
            if(GameState.settings.sfx) AudioManager.playGameOver();
            document.getElementById('go-title').innerText = '游戏结束';
            document.getElementById('go-score').innerText = GameState.score;
            document.getElementById('go-high').innerText = "最高分: " + Math.max(GameState.score, GameState.highScore);
            
            const btnRestart = document.getElementById('btn-restart');
            if (btnRestart) {
                btnRestart.innerText = '再来一局';
                btnRestart.onclick = null; // revert to default in main.js
            }
            
            UI.showModal('gameOver');
        }
    }
};
