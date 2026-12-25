export const GameState = {
    currentLevel: 1,
    maxLevel: 30,
    roomName: 'The Foyer',
    timer: 600,
    timerActive: false,
    isPlaying: false,
    isPaused: false,
    levelTransitioning: false,
    inventory: [],
    evidenceLog: [],
    objectives: [],
    cluesFound: 0,
    cluesTotal: 1,
    flashlightBattery: 100,
    flashlightOn: true,
    isCrouching: false,
    playerHP: 100,
    gameEnded: false,
    onGameOver: null,
    onVictory: null,

    resetCampaign() {
        this.currentLevel = 1;
        this.evidenceLog = [];
        this.inventory = [];
        this.resetLevelState();
    },

    resetLevelState() {
        this.timer = 600;
        this.timerActive = true;
        this.isPlaying = true;
        this.isPaused = false;
        this.levelTransitioning = false;
        this.inventory = [];
        this.objectives = ["Explore the manor and gather initial clues."];
        this.cluesFound = 0;
        this.cluesTotal = 1;
        this.flashlightBattery = 100;
        this.flashlightOn = true;
        this.isCrouching = false;
        this.playerHP = 100;
        this.gameEnded = false;
    },

    addEvidence(title, desc) {
        const exists = this.evidenceLog.some(e => e.title === title && e.desc === desc);
        if (!exists) {
            this.evidenceLog.push({ title, desc });
        }
    },

    setObjective(text) {
        this.objectives = [text];
        const objEl = document.getElementById('objective');
        if (objEl) objEl.innerText = `Objective: ${text}`;
    },

    triggerGameOver(reason) {
        if (this.gameEnded) return;
        this.gameEnded = true;
        this.timerActive = false;
        this.isPaused = true;
        if (typeof this.onGameOver === 'function') {
            this.onGameOver(reason);
        }
    },

    triggerVictory() {
        if (this.gameEnded) return;
        this.gameEnded = true;
        this.timerActive = false;
        this.isPaused = true;
        if (typeof this.onVictory === 'function') {
            this.onVictory();
        }
    }
};
