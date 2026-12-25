import { InputManager } from './engine/InputManager.js';
import { Player } from './entities/Player.js';
import { JerryAI } from './entities/JerryAI.js';
import { SceneManager } from './engine/SceneManager.js';
import { GameState } from './engine/GameState.js';
import { audio } from './audio.js';

class GameApp {
    constructor() {
        this.container = document.getElementById('game-container');
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x020202);
        this.scene.fog = new THREE.FogExp2(0x020202, 0.045);

        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        this.input = new InputManager();
        this.player = new Player(this.camera, this.scene, this.input);
        this.jerry = new JerryAI(this.scene, this.player);
        this.sceneManager = new SceneManager(this.scene, this.player, this.jerry);
        this.animating = false;
        this.wasPointerLocked = false;
        this.elapsedTime = 0;

        const ambientLight = new THREE.AmbientLight(0x222233, 0.6);
        ambientLight.userData.persist = true;
        this.scene.add(ambientLight);

        GameState.onGameOver = (reason) => this.showEndScreen(false, reason);
        GameState.onVictory = () => this.showEndScreen(
            true,
            'You survived all 30 chapters of Hollow Manor and brought Jerry to justice!'
        );

        this.setupUI();

        this.renderer.domElement.addEventListener('click', () => {
            if (this.canLockPointer()) {
                this.input.requestPointerLock();
            }
        });

        document.addEventListener('pointerlockchange', () => {
            const locked = document.pointerLockElement === document.body;
            if (this.wasPointerLocked && !locked) {
                const journalOpen = document.getElementById('journal-ui').style.display === 'flex';
                const endOpen = document.getElementById('end-ui').style.display === 'flex';
                const menuOpen = document.getElementById('menu-ui').style.display === 'flex';
                if (GameState.isPlaying && !GameState.gameEnded && !journalOpen && !endOpen && !menuOpen) {
                    this.setPaused(true);
                }
            }
            this.wasPointerLocked = locked;
        });

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Tab') {
                e.preventDefault();
                if (!GameState.isPlaying || GameState.gameEnded) return;
                const pauseOpen = document.getElementById('pause-ui').style.display === 'flex';
                if (pauseOpen) return;
                this.toggleJournal();
            } else if (e.code === 'KeyP') {
                if (!GameState.isPlaying || GameState.gameEnded) return;
                const journalOpen = document.getElementById('journal-ui').style.display === 'flex';
                if (journalOpen) return;
                this.setPaused(!GameState.isPaused);
            }
        });

        this.clock = new THREE.Clock();
        this.buildLevelGrid();
    }

    canLockPointer() {
        const menuOpen = document.getElementById('menu-ui').style.display === 'flex';
        const levelSelectOpen = document.getElementById('level-select-ui').style.display === 'flex';
        const journalOpen = document.getElementById('journal-ui').style.display === 'flex';
        const pauseOpen = document.getElementById('pause-ui').style.display === 'flex';
        const endOpen = document.getElementById('end-ui').style.display === 'flex';
        return GameState.isPlaying && !menuOpen && !levelSelectOpen && !journalOpen && !pauseOpen && !endOpen
            && document.pointerLockElement !== document.body;
    }

    setupUI() {
        const sensSlider = document.getElementById('sensitivity-slider');
        const sensValue = document.getElementById('sensitivity-value');
        if (sensSlider) {
            sensSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                this.player.mouseSensitivity = val * 0.0005;
                if (sensValue) sensValue.innerText = val.toFixed(1);
            });
        }

        const volSlider = document.getElementById('volume-slider');
        const volValue = document.getElementById('volume-value');
        if (volSlider) {
            volSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                audio.setVolume(val / 100);
                if (volValue) volValue.innerText = `${Math.round(val)}%`;
            });
        }
    }

    buildLevelGrid() {
        const grid = document.getElementById('level-grid');
        if (!grid) return;
        grid.innerHTML = '';
        for (let i = 1; i <= GameState.maxLevel; i++) {
            const btn = document.createElement('button');
            btn.className = 'btn level-btn';
            btn.innerText = `CH ${i}`;
            btn.onclick = () => {
                GameState.resetCampaign();
                this.startLevel(i);
            };
            grid.appendChild(btn);
        }
    }

    hideAllOverlays() {
        document.getElementById('menu-ui').style.display = 'none';
        document.getElementById('level-select-ui').style.display = 'none';
        document.getElementById('journal-ui').style.display = 'none';
        document.getElementById('pause-ui').style.display = 'none';
        document.getElementById('end-ui').style.display = 'none';
    }

    startNewGame() {
        GameState.resetCampaign();
        this.startLevel(1);
    }

    startLevel(levelNum) {
        audio.init();
        audio.playClick();
        audio.startAmbient();
        this.hideAllOverlays();
        document.getElementById('hud').style.display = 'block';
        document.getElementById('crosshair').style.display = 'block';
        this.sceneManager.loadLevel(levelNum);
        this.input.requestPointerLock();
        this.startLoop();
    }

    openLevelSelect() {
        audio.init();
        audio.playClick();
        this.hideAllOverlays();
        document.getElementById('level-select-ui').style.display = 'flex';
    }

    closeLevelSelect() {
        audio.playClick();
        this.hideAllOverlays();
        document.getElementById('menu-ui').style.display = 'flex';
    }

    toggleJournal(forceState = null) {
        const journal = document.getElementById('journal-ui');
        const currentlyOpen = journal.style.display === 'flex';
        const open = forceState !== null ? forceState : !currentlyOpen;

        if (open) {
            this.updateJournalUI();
            journal.style.display = 'flex';
            GameState.isPaused = true;
            this.input.resetKeys();
            this.input.exitPointerLock();
        } else {
            journal.style.display = 'none';
            GameState.isPaused = false;
            this.input.requestPointerLock();
        }
    }

    setPaused(paused) {
        const pauseUI = document.getElementById('pause-ui');
        GameState.isPaused = paused;
        if (paused) {
            this.input.resetKeys();
            this.input.exitPointerLock();
            pauseUI.style.display = 'flex';
        } else {
            pauseUI.style.display = 'none';
            this.input.requestPointerLock();
        }
    }

    resumeGame() {
        audio.playClick();
        this.setPaused(false);
    }

    restartCurrentLevel() {
        audio.playClick();
        this.startLevel(GameState.currentLevel);
    }

    returnToMenu() {
        audio.playClick();
        audio.stopAmbient();
        this.sceneManager.clearLevelObjects();
        GameState.isPlaying = false;
        GameState.isPaused = false;
        GameState.timerActive = false;
        GameState.gameEnded = false;
        this.input.resetKeys();
        this.input.exitPointerLock();
        this.hideAllOverlays();
        document.getElementById('hud').style.display = 'none';
        document.getElementById('crosshair').style.display = 'none';
        document.getElementById('interaction-prompt').style.display = 'none';
        document.getElementById('menu-ui').style.display = 'flex';
    }

    showEndScreen(isVictory, message) {
        this.sceneManager.clearPendingTransition();
        audio.stopAmbient();
        this.input.resetKeys();
        this.input.exitPointerLock();
        this.hideAllOverlays();
        document.getElementById('interaction-prompt').style.display = 'none';

        const titleEl = document.getElementById('end-title');
        const msgEl = document.getElementById('end-message');
        const retryBtn = document.getElementById('retry-btn');

        titleEl.innerText = isVictory ? 'CASE SOLVED — ESCAPED' : 'INVESTIGATION FAILED';
        titleEl.style.color = isVictory ? '#00ffcc' : '#ff3333';
        msgEl.innerText = message;
        retryBtn.style.display = isVictory ? 'none' : 'inline-block';

        document.getElementById('end-ui').style.display = 'flex';
    }

    startLoop() {
        if (this.animating) return;
        this.animating = true;
        this.clock.getDelta();
        this.animate();
    }

    updateJournalUI() {
        const objDiv = document.getElementById('journal-objectives');
        const evDiv = document.getElementById('journal-evidence');

        objDiv.innerHTML = '';
        for (const o of GameState.objectives) {
            const p = document.createElement('p');
            p.textContent = `- ${o}`;
            objDiv.appendChild(p);
        }

        evDiv.innerHTML = '';
        if (GameState.evidenceLog.length === 0) {
            const p = document.createElement('p');
            p.textContent = 'No evidence collected yet.';
            evDiv.appendChild(p);
        } else {
            for (const e of GameState.evidenceLog) {
                const wrap = document.createElement('div');
                wrap.style.marginBottom = '10px';
                const strong = document.createElement('strong');
                strong.style.color = '#ff3333';
                strong.textContent = e.title;
                const br = document.createElement('br');
                const desc = document.createTextNode(e.desc);
                wrap.appendChild(strong);
                wrap.appendChild(br);
                wrap.appendChild(desc);
                evDiv.appendChild(wrap);
            }
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const delta = Math.min(this.clock.getDelta(), 0.1);

        if (GameState.isPlaying && !GameState.isPaused && !GameState.gameEnded) {
            this.elapsedTime += delta;
            this.sceneManager.updateClues(this.elapsedTime);

            if (GameState.timerActive && !GameState.levelTransitioning) {
                GameState.timer = Math.max(0, GameState.timer - delta);
                const mins = Math.floor(GameState.timer / 60);
                const secs = Math.floor(GameState.timer % 60);
                document.getElementById('timer').innerText = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

                if (GameState.timer <= 0) {
                    GameState.triggerGameOver('Time expired! You failed to escape Hollow Manor.');
                }
            }

            this.player.update(delta);
            this.jerry.update(delta);
        }

        this.renderer.render(this.scene, this.camera);
    }
}

const app = new GameApp();
window.GameApp = app;
