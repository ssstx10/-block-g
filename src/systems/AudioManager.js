export const AudioManager = {
    audioCtx: null,
    sounds: {
        bgm: null,
        place: null,
        clear: null,
        combo: null,
        gameover: null
    },
    initialized: false,

    async init() {
        if (this.initialized) return;
        try {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;

            // Synthesis fallback sounds (in case no heavy audio assets loaded)
        } catch (e) {
            console.error('Web Audio API not supported', e);
        }
    },

    playTone(frequency, type, duration) {
        if (!this.audioCtx) return;
        const oscillator = this.audioCtx.createOscillator();
        const gainNode = this.audioCtx.createGain();
        
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, this.audioCtx.currentTime);
        
        gainNode.gain.setValueAtTime(0.1, this.audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);
        
        oscillator.start();
        oscillator.stop(this.audioCtx.currentTime + duration);
    },

    playDrop() {
        if (this.audioCtx && this.audioCtx.state === 'suspended') this.audioCtx.resume();
        this.playTone(300, 'sine', 0.1);
    },

    playClear() {
        if (this.audioCtx && this.audioCtx.state === 'suspended') this.audioCtx.resume();
        this.playTone(600, 'triangle', 0.2);
        setTimeout(() => this.playTone(800, 'triangle', 0.3), 100);
    },

    playCombo() {
        if (this.audioCtx && this.audioCtx.state === 'suspended') this.audioCtx.resume();
        this.playTone(400, 'square', 0.1);
        setTimeout(() => this.playTone(600, 'square', 0.1), 100);
        setTimeout(() => this.playTone(800, 'square', 0.3), 200);
    },

    playGameOver() {
        if (this.audioCtx && this.audioCtx.state === 'suspended') this.audioCtx.resume();
        this.playTone(200, 'sawtooth', 0.5);
        setTimeout(() => this.playTone(150, 'sawtooth', 0.5), 300);
        setTimeout(() => this.playTone(100, 'sawtooth', 1.0), 600);
    }
};
