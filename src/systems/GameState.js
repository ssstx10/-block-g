import { LEVEL_GOALS, BOARD_ROWS, BOARD_COLS } from '../config/gameConfig.js';

class GameStateStore {
    constructor() {
        this.reset();
    }

    reset() {
        this.screen = 'menu'; // menu, levelSelect, playing, paused, gameOver
        this.currentLevel = 1;
        this.score = 0;
        this.highScore = this.loadHighScore();
        this.board = Array.from({length: BOARD_ROWS}, () => Array(BOARD_COLS).fill(0));
        this.previewPieces = [];
        this.levelProgress = this.loadLevelProgress();
        this.settings = { music: true, sfx: true };
        this.endless = false;
        this.levelGoals = LEVEL_GOALS;
        this.items = { bomb: 1 };
        this.isBombActive = false;
        this.linesClearedTotal = 0; // Tracks lines cleared for bomb replenishment
        
        this.bombHoverRow = -1;
        this.bombHoverCol = -1;
        this.comboCount = 0;
    }

    loadHighScore() {
        try {
            const saved = localStorage.getItem('blockPuzzle_highScore');
            return saved ? parseInt(saved, 10) : 0;
        } catch (e) {
            console.error("Could not load high score", e);
            return 0;
        }
    }

    saveHighScore() {
        try {
            localStorage.setItem('blockPuzzle_highScore', this.highScore.toString());
        } catch (e) {
            console.error("Could not save high score", e);
        }
    }

    addScore(points) {
        this.score += points;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore();
        }
    }

    loadLevelProgress() {
        try {
            const saved = localStorage.getItem('blockPuzzle_levelProgress');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {
            console.error("Could not load level progress", e);
        }
        return Array(10).fill(false);
    }

    saveLevelProgress() {
        try {
            localStorage.setItem('blockPuzzle_levelProgress', JSON.stringify(this.levelProgress));
        } catch (e) {
            console.error("Could not save level progress", e);
        }
    }

    unlockNextLevel(clearedLevelNum) {
        if (clearedLevelNum <= 10 && !this.levelProgress[clearedLevelNum - 1]) {
            this.levelProgress[clearedLevelNum - 1] = true;
            this.saveLevelProgress();
        }
    }

    isLevelUnlocked(levelId) {
        if (levelId === 1) return true; // Level 1 is always unlocked
        // If the previous level is cleared (true in progress array), this level is unlocked
        return this.levelProgress[levelId - 2];
    }
}

// Export singleton instance
export const GameState = new GameStateStore();
