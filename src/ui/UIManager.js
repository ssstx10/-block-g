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
            leaderboard: document.getElementById('leaderboard-modal'),
            rules: document.getElementById('rules-modal'),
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
        
        // Progress Bar Update
        const prog = document.getElementById('score-progress');
        if (prog) {
            if (GameState.endless) {
                prog.style.width = '100%';
            } else {
                const target = GameState.levelGoals[GameState.currentLevel - 1];
                const pct = Math.min(100, Math.max(0, (GameState.score / target) * 100));
                prog.style.width = `${pct}%`;
            }
        }
        
        // Level clear condition
        if (!GameState.endless && GameState.score >= GameState.levelGoals[GameState.currentLevel - 1]) {
            GameState.unlockNextLevel(GameState.currentLevel + 1);
            
            // 显示通关弹窗而非 alert
            const goTitle = document.getElementById('go-title');
            if (goTitle) goTitle.innerText = `🎉 第 ${GameState.currentLevel} 关通过！`;
            
            document.getElementById('go-score').innerText = GameState.score;
            document.getElementById('go-high').innerText = '最高分: ' + Math.max(GameState.score, GameState.highScore);
            
            const btnRestart = document.getElementById('btn-restart');
            if (btnRestart) {
                btnRestart.innerText = '下一关';
                btnRestart.onclick = () => {
                    const nextLv = Math.min(GameState.currentLevel + 1, 10);
                    btnRestart.innerText = '再来一局'; // Reset for future usage
                    btnRestart.onclick = null; // Remove dynamic listener so init listener works
                    this.startGame(nextLv, false);
                };
            }
            
            this.renderLevelGrid(); // Re-render grid to unlock next
            this.showModal('gameOver');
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
        
        // Add chapter label
        const chapterLabel = document.createElement('div');
        chapterLabel.innerText = "— 第一章 —";
        chapterLabel.style.width = '100%';
        chapterLabel.style.textAlign = 'center';
        chapterLabel.style.fontSize = '14px';
        chapterLabel.style.color = 'var(--color-text-dim)';
        chapterLabel.style.marginBottom = '15px';
        levelGrid.appendChild(chapterLabel);
        
        const gridWrapper = document.createElement('div');
        gridWrapper.style.display = 'grid';
        gridWrapper.style.gridTemplateColumns = 'repeat(3, 1fr)';
        gridWrapper.style.gap = '15px';
        levelGrid.appendChild(gridWrapper);
        
        for (let i = 1; i <= 10; i++) {
            const btn = document.createElement('button');
            const unlocked = GameState.isLevelUnlocked(i);
            const cleared = GameState.levelProgress[i - 1];
            
            btn.className = 'btn level-btn';
            btn.style.width = '100%';
            btn.style.position = 'relative'; 
            
            if (!unlocked) {
                btn.classList.add('locked');
                btn.innerText = '🔒 ' + i;
            } else if (cleared) {
                btn.classList.add('cleared');
                btn.innerText = i;
                const star = document.createElement('span');
                star.innerText = '★';
                star.className = 'level-star';
                btn.appendChild(star);
            } else {
                btn.classList.add('current');
                btn.innerText = i;
            }
            
            if (unlocked) {
                btn.addEventListener('click', () => {
                    this.startGame(i, false);
                });
            }
            gridWrapper.appendChild(btn);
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

        document.getElementById('btn-leaderboard-open')?.addEventListener('click', () => {
            const highObj = document.getElementById('lb-high-score');
            if (highObj) highObj.innerText = GameState.highScore;
            this.showModal('leaderboard');
        });

        document.querySelector('.btn-lb-close')?.addEventListener('click', () => {
            this.hideModals();
        });

        document.getElementById('btn-rules-open')?.addEventListener('click', () => {
            this.showModal('rules');
        });

        document.querySelector('.btn-rules-close')?.addEventListener('click', () => {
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
        
        btnBomb.innerHTML = `<span class="icon-wrap">💣</span> 炸弹 (${GameState.items.bomb}/3)`;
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
