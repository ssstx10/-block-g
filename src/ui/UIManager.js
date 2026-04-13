import { GameState } from '../systems/GameState.js';
import { LEVEL_GOALS, BOARD_ROWS, BOARD_COLS } from '../config/gameConfig.js';
import { AudioManager } from '../systems/AudioManager.js';

export const UI = {
    screens: {},
    modals: {},
    scoreDisplay: null,
    targetDisplay: null,
    onStartGame: null, // Callback hooked by main.js

    init() {
        this.screens = {
            menu: document.getElementById('menu-screen'),
            levelSelect: document.getElementById('level-screen'),
            playing: document.getElementById('game-screen'),
        };
        this.modals = {
            overlay: document.getElementById('modal-overlay'),
            gameOver: document.getElementById('gameover-modal'),
            settings: document.getElementById('settings-modal'),
            pause: document.getElementById('pause-modal'),
        };
        this.scoreDisplay = document.getElementById('score-val');
        this.targetDisplay = document.getElementById('target-val');

        this.initEvents();
        this.renderLevelGrid();
    },

    showScreen(screenName) {
        Object.values(this.screens).forEach(screen => {
            if (screen) screen.classList.remove('active');
        });
        if (this.screens[screenName]) {
            this.screens[screenName].classList.add('active');
        }
        GameState.screen = screenName;
    },

    showModal(modalName) {
        if (!this.modals.overlay) return;
        this.modals.overlay.classList.remove('hidden');
        Object.keys(this.modals).forEach(key => {
            if (key !== 'overlay' && this.modals[key]) {
                this.modals[key].classList.add('hidden');
            }
        });
        if (this.modals[modalName]) {
            this.modals[modalName].classList.remove('hidden');
        }
    },

    hideModals() {
        if (!this.modals.overlay) return;
        this.modals.overlay.classList.add('hidden');
    },

    updateScore() {
        if (this.scoreDisplay) {
            this.scoreDisplay.innerText = GameState.score;
        }
        
        // Level clear condition
        if (!GameState.endless && GameState.score >= GameState.levelGoals[GameState.currentLevel - 1]) {
            GameState.unlockNextLevel(GameState.currentLevel + 1);
            alert(`Level ${GameState.currentLevel} Clear!`);
            this.renderLevelGrid(); // Re-render grid to unlock next
            this.showScreen('levelSelect');
        }
    },

    startGame(level, endless = false) {
        GameState.score = 0;
        GameState.currentLevel = level || 1;
        GameState.endless = endless;
        GameState.board = Array.from({length: BOARD_ROWS}, () => Array(BOARD_COLS).fill(0));
        
        this.updateScore();
        this.updateBombUI();
        if (endless) {
            this.targetDisplay.innerText = "无尽";
        } else {
            this.targetDisplay.innerText = GameState.levelGoals[level - 1];
        }

        if (this.onStartGame) this.onStartGame(level, endless);
        
        this.showScreen('playing');
        this.hideModals();
        AudioManager.init(); // Init audio ctx on first user interaction
    },

    renderLevelGrid() {
        const levelGrid = document.getElementById('level-grid');
        if (!levelGrid) return;
        
        levelGrid.innerHTML = ''; // prevent duplicates on re-render
        levelGrid.style.display = 'grid';
        levelGrid.style.gridTemplateColumns = 'repeat(3, 1fr)';
        levelGrid.style.gap = '15px';
        levelGrid.style.margin = '20px 0';
        
        for (let i = 1; i <= 10; i++) {
            const btn = document.createElement('button');
            const unlocked = GameState.isLevelUnlocked(i);
            
            btn.className = `btn secondary ${!unlocked ? 'locked' : ''}`;
            btn.style.width = '100%';
            btn.innerText = unlocked ? i : '🔒 ' + i;
            
            if (unlocked) {
                btn.addEventListener('click', () => {
                    this.startGame(i, false);
                });
            }
            levelGrid.appendChild(btn);
        }
    },

    initEvents() {
        document.getElementById('btn-start')?.addEventListener('click', () => {
            this.showScreen('levelSelect');
        });
        
        document.getElementById('btn-endless')?.addEventListener('click', () => {
            this.startGame(1, true);
        });

        document.querySelectorAll('.btn-back-menu').forEach(btn => {
            btn.addEventListener('click', () => {
                this.hideModals();
                this.showScreen('menu');
            });
        });

        document.getElementById('btn-restart')?.addEventListener('click', () => {
            this.startGame(GameState.currentLevel, GameState.endless);
        });
        document.getElementById('btn-restart-pause')?.addEventListener('click', () => {
            this.startGame(GameState.currentLevel, GameState.endless);
        });

        document.getElementById('btn-settings-open')?.addEventListener('click', () => {
            this.showModal('settings');
        });

        document.getElementById('btn-settings-close')?.addEventListener('click', () => {
            this.hideModals();
        });

        document.getElementById('btn-pause')?.addEventListener('click', () => {
            this.showModal('pause');
        });

        document.getElementById('btn-resume')?.addEventListener('click', () => {
            this.hideModals();
        });
        
        document.getElementById('toggle-sfx')?.addEventListener('change', (e) => {
            GameState.settings.sfx = e.target.checked;
        });
        document.getElementById('toggle-music')?.addEventListener('change', (e) => {
            GameState.settings.music = e.target.checked;
        });

        // Bomb Button Logic
        const btnBomb = document.getElementById('btn-bomb');
        if (btnBomb) {
            btnBomb.addEventListener('click', () => {
                if (GameState.items.bomb > 0) {
                    GameState.isBombActive = !GameState.isBombActive;
                    if (GameState.isBombActive) {
                        btnBomb.classList.add('active');
                    } else {
                        btnBomb.classList.remove('active');
                    }
                }
            });
        }
    },

    updateBombUI() {
        const btnBomb = document.getElementById('btn-bomb');
        if (!btnBomb) return;
        
        btnBomb.innerText = `💣 炸弹 (${GameState.items.bomb}/3)`;
        if (GameState.items.bomb === 0) {
            btnBomb.classList.add('locked');
            btnBomb.classList.remove('active');
            GameState.isBombActive = false;
        } else {
            btnBomb.classList.remove('locked');
            if (GameState.isBombActive) btnBomb.classList.add('active');
            else btnBomb.classList.remove('active');
        }
    }
};
