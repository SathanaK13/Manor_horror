import { AssetLoader } from './AssetLoader.js';
import { GameState } from './GameState.js';

const ROOM_THEMES = [
    { name: 'The Grand Foyer', wall: 0x1e1815, floor: 0x2b2019, ceiling: 0x100d0b, clueColor: 0xb31b1b },
    { name: 'The Forgotten Study', wall: 0x171d1b, floor: 0x25201a, ceiling: 0x0e1210, clueColor: 0xc26d1f },
    { name: 'The Blood Library', wall: 0x231416, floor: 0x291a16, ceiling: 0x120a0b, clueColor: 0xcc2222 },
    { name: 'The Dining Hall', wall: 0x1b1920, floor: 0x2a2420, ceiling: 0x111014, clueColor: 0xb8860b },
    { name: 'The Wine Cellar', wall: 0x16181c, floor: 0x222428, ceiling: 0x0d0e11, clueColor: 0x3a8fb7 },
    { name: 'The Clockwork Gallery', wall: 0x1f1c16, floor: 0x2b261d, ceiling: 0x12100c, clueColor: 0xd4af37 },
    { name: 'The Conservatory', wall: 0x141f18, floor: 0x1f2821, ceiling: 0x0a110c, clueColor: 0x3ca367 },
    { name: 'The Attic Archive', wall: 0x211d1a, floor: 0x2d2721, ceiling: 0x13100d, clueColor: 0xc44d34 },
    { name: 'The Servant Quarters', wall: 0x1a1c1e, floor: 0x242629, ceiling: 0x0f1012, clueColor: 0x9966cc },
    { name: 'The Ritual Sanctum', wall: 0x261012, floor: 0x191214, ceiling: 0x0d0607, clueColor: 0xff2244 }
];

const EVIDENCE_ITEMS = [
    { title: 'Torn Guest Ledger', desc: 'Pages ripped out after midnight. One name repeats: Jerry.' },
    { title: 'Rusted Basement Key', desc: 'Smells of iron and damp earth. Opens the lower manor wing.' },
    { title: 'Bloodstained Letter', desc: '"Do not look at him when the lights flicker. Stay low."' },
    { title: 'Shattered Pocket Watch', desc: 'Stopped at 3:17 AM — the exact hour of the disappearance.' },
    { title: 'Caretaker\'s Warning Note', desc: '"Jerry knows the patrol halls. Crouch behind tables to survive."' },
    { title: 'Encrypted Blueprint', desc: 'Reveals hidden passages beneath the Hollow Manor foundation.' },
    { title: 'Cracked Porcelain Mask', desc: 'Found discarded near the portrait gallery with fresh scratches.' },
    { title: 'Burnt Investigation File', desc: 'Former detective\'s notes detailing three missing witnesses.' },
    { title: 'Silver Locket', desc: 'Engraved with the Hollow family crest and a hidden cipher.' },
    { title: 'Final Confession Tape', desc: 'Irrefutable proof tying Jerry to every crime in the manor.' }
];

export class SceneManager {
    constructor(scene, player, jerry = null) {
        this.scene = scene;
        this.player = player;
        this.jerry = jerry;
        this.transitionTimeout = null;
        this.clues = [];
    }

    clearPendingTransition() {
        if (this.transitionTimeout) {
            clearTimeout(this.transitionTimeout);
            this.transitionTimeout = null;
        }
    }

    disposeObject(obj) {
        obj.traverse((child) => {
            if (child.geometry) {
                child.geometry.dispose();
            }
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach((m) => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
    }

    clearLevelObjects() {
        this.clearPendingTransition();
        this.clues = [];
        this.player.interactables = [];
        this.player.colliders = [];
        if (this.jerry) {
            this.jerry.colliders = [];
        }

        const toRemove = [];
        this.scene.children.forEach((child) => {
            if (child !== this.player.camera && !child.userData?.persist) {
                toRemove.push(child);
            }
        });
        toRemove.forEach((c) => {
            this.scene.remove(c);
            this.disposeObject(c);
        });
    }

    updateClueHUD() {
        const clueEl = document.getElementById('clue-counter');
        if (clueEl) {
            clueEl.innerText = `CLUES: ${GameState.cluesFound} / ${GameState.cluesTotal}`;
        }
        const levelEl = document.getElementById('level-indicator');
        if (levelEl) {
            levelEl.innerText = `CHAPTER ${GameState.currentLevel}/30 — ${GameState.roomName.toUpperCase()}`;
        }
    }

    buildLayoutForLevel(levelNum) {
        const variant = (levelNum - 1) % 5;
        const colliders = [];
        const clueSpots = [];

        const addProp = (type, x, y, z, rotY = 0) => {
            const prop = AssetLoader.createProp(this.scene, type, x, y, z, rotY);
            if (prop.userData.collider) {
                colliders.push(prop.userData.collider);
            }
            return prop;
        };

        // Wall decorations
        addProp('painting', 0, 4, -14.9, 0);
        if (levelNum % 2 === 0) {
            addProp('painting', -14.9, 4, 0, Math.PI / 2);
        } else {
            addProp('painting', 14.9, 4, 0, -Math.PI / 2);
        }

        if (variant === 0) {
            addProp('table', 0, 0, -4, 0);
            addProp('bookshelf', -12, 0, -10, 0);
            addProp('grandfather_clock', 12, 0, -14, 0);
            addProp('crate', -10, 0, 4, 0.3);
            addProp('pedestal', 8, 0, 2, 0);
            clueSpots.push({ x: 0, y: 2.28, z: -4 });
            clueSpots.push({ x: 8, y: 1.58, z: 2 });
            clueSpots.push({ x: -10, y: 1.68, z: 4 });
        } else if (variant === 1) {
            addProp('table', -5, 0, -5, Math.PI / 2);
            addProp('table', 6, 0, -5, Math.PI / 2);
            addProp('bookshelf', -14.2, 0, -2, Math.PI / 2);
            addProp('bookshelf', 14.2, 0, -2, -Math.PI / 2);
            addProp('grandfather_clock', 0, 0, -14, 0);
            addProp('pedestal', 0, 0, 2, 0);
            clueSpots.push({ x: 6, y: 2.28, z: -5 });
            clueSpots.push({ x: -5, y: 2.28, z: -5 });
            clueSpots.push({ x: 0, y: 1.58, z: 2 });
        } else if (variant === 2) {
            addProp('pillar', -6, 0, -6);
            addProp('pillar', 6, 0, -6);
            addProp('pillar', -6, 0, 5);
            addProp('pillar', 6, 0, 5);
            addProp('pedestal', 0, 0, -2, 0);
            addProp('crate', -11, 0, -11, 0.5);
            addProp('crate', 11, 0, -11, -0.4);
            addProp('bookshelf', 0, 0, -14.2, 0);
            clueSpots.push({ x: 0, y: 1.58, z: -2 });
            clueSpots.push({ x: -11, y: 1.68, z: -11 });
            clueSpots.push({ x: 11, y: 1.68, z: -11 });
        } else if (variant === 3) {
            addProp('table', 0, 0, 0, 0);
            addProp('pedestal', -9, 0, -8, 0);
            addProp('pedestal', 9, 0, -8, 0);
            addProp('crate', 9, 0, 6, 0.2);
            addProp('bookshelf', -12, 0, 6, Math.PI / 2);
            addProp('grandfather_clock', -12, 0, -14, 0);
            clueSpots.push({ x: -9, y: 1.58, z: -8 });
            clueSpots.push({ x: 9, y: 1.58, z: -8 });
            clueSpots.push({ x: 0, y: 2.28, z: 0 });
        } else {
            addProp('pillar', 0, 0, -4);
            addProp('table', -7, 0, 0, 0);
            addProp('table', 7, 0, 0, 0);
            addProp('pedestal', 0, 0, -8, 0);
            addProp('crate', -11, 0, 9, 0.6);
            addProp('grandfather_clock', 12, 0, -14, 0);
            clueSpots.push({ x: 0, y: 1.58, z: -8 });
            clueSpots.push({ x: -7, y: 2.28, z: 0 });
            clueSpots.push({ x: 7, y: 2.28, z: 0 });
        }

        const waypointsByVariant = [
            [{ x: -9, z: -9 }, { x: 9, z: -9 }, { x: 9, z: 8 }, { x: -9, z: 8 }],
            [{ x: 0, z: -10 }, { x: 10, z: -10 }, { x: 10, z: 6 }, { x: -10, z: 6 }, { x: -10, z: -10 }],
            [{ x: -10, z: -10 }, { x: 10, z: -10 }, { x: 10, z: 10 }, { x: -10, z: 10 }],
            [{ x: 0, z: -11 }, { x: 11, z: 0 }, { x: 0, z: 9 }, { x: -11, z: 0 }],
            [{ x: -11, z: -11 }, { x: 11, z: -11 }, { x: 0, z: 6 }, { x: -11, z: 8 }]
        ];

        return {
            colliders,
            clueSpots,
            waypoints: waypointsByVariant[variant]
        };
    }

    loadLevel(levelNum) {
        this.clearLevelObjects();

        GameState.currentLevel = levelNum;
        GameState.resetLevelState();

        const theme = ROOM_THEMES[(levelNum - 1) % ROOM_THEMES.length];
        GameState.roomName = theme.name;
        GameState.timer = Math.max(300, 600 - (levelNum - 1) * 10);

        AssetLoader.createManorRoom(this.scene, theme.wall, theme.floor, theme.ceiling);

        // Subtle overhead atmospheric lamp (flashlight remains essential)
        const roomLight = new THREE.PointLight(0x667799, 0.45, 28);
        roomLight.position.set(0, 7.2, 0);
        this.scene.add(roomLight);

        const layout = this.buildLayoutForLevel(levelNum);
        this.player.colliders = layout.colliders;
        this.player.reset(0, 1.6, 12, 0, 0);

        if (this.jerry) {
            this.jerry.colliders = layout.colliders;
            this.jerry.configureForLevel(levelNum, layout.waypoints, { x: 0, z: -11 });
        }

        const cluesCount = levelNum <= 10 ? 1 : (levelNum <= 20 ? 2 : 3);
        GameState.cluesTotal = cluesCount;
        GameState.cluesFound = 0;

        for (let i = 0; i < cluesCount; i++) {
            const spot = layout.clueSpots[i % layout.clueSpots.length];
            const clueMesh = AssetLoader.createClue(this.scene, spot.x, spot.y, spot.z, theme.clueColor);
            clueMesh.userData.baseY = spot.y;
            clueMesh.userData.phase = i * 1.4;
            this.clues.push(clueMesh);

            const evidence = EVIDENCE_ITEMS[(levelNum + i - 1) % EVIDENCE_ITEMS.length];
            const clueTitle = `Ch.${levelNum}: ${evidence.title}`;

            this.player.addInteractable(
                clueMesh,
                () => {
                    if (GameState.levelTransitioning || GameState.gameEnded) return;

                    GameState.addEvidence(clueTitle, `${evidence.desc} (Found in ${theme.name})`);
                    GameState.cluesFound += 1;

                    this.scene.remove(clueMesh);
                    this.disposeObject(clueMesh);
                    this.clues = this.clues.filter((c) => c !== clueMesh);
                    this.player.interactables = this.player.interactables.filter((obj) => obj !== clueMesh);
                    this.updateClueHUD();

                    if (GameState.cluesFound >= GameState.cluesTotal) {
                        GameState.levelTransitioning = true;
                        GameState.timerActive = false;
                        GameState.setObjective(`Chapter ${levelNum} Complete! Moving deeper into the manor...`);

                        this.transitionTimeout = setTimeout(() => {
                            this.transitionTimeout = null;
                            if (GameState.gameEnded) return;
                            if (levelNum < GameState.maxLevel) {
                                this.loadLevel(levelNum + 1);
                            } else {
                                GameState.triggerVictory();
                            }
                        }, 1500);
                    } else {
                        const remaining = GameState.cluesTotal - GameState.cluesFound;
                        GameState.setObjective(`Find ${remaining} more clue${remaining > 1 ? 's' : ''} in ${theme.name}`);
                    }
                },
                `[E] Inspect ${evidence.title}`
            );
        }

        GameState.setObjective(
            `Search ${theme.name} for ${cluesCount} clue${cluesCount > 1 ? 's' : ''}`
        );
        this.updateClueHUD();
    }

    updateClues(elapsedTime) {
        for (const clue of this.clues) {
            clue.rotation.y = elapsedTime * 1.2 + (clue.userData.phase || 0);
            clue.position.y = (clue.userData.baseY || 2) + Math.sin(elapsedTime * 2.5 + (clue.userData.phase || 0)) * 0.06;
        }
    }
}
