import { GameState } from '../engine/GameState.js';
import { audio } from '../audio.js';

export class Player {
    constructor(camera, scene, inputManager) {
        this.camera = camera;
        this.scene = scene;
        this.input = inputManager;

        this.position = this.camera.position;
        this.position.set(0, 1.6, 10);
        this.scene.add(this.camera);

        this.pitch = 0;
        this.yaw = 0;
        this.mouseSensitivity = 0.002;

        this.moveSpeed = 4.0;
        this.runSpeed = 7.5;
        this.crouchSpeed = 2.0;
        this.stamina = 100;
        this.staminaExhausted = false;
        this.isCrouching = false;
        this.isSprinting = false;
        this.radius = 0.45;

        this.flashlight = new THREE.SpotLight(0xffffee, 3.5, 25, Math.PI / 6, 0.5, 1);
        this.flashlight.position.set(0, 0, 0);
        this.flashlight.castShadow = true;
        this.flashlight.shadow.mapSize.width = 1024;
        this.flashlight.shadow.mapSize.height = 1024;
        this.flashlight.shadow.camera.near = 0.2;
        this.flashlight.shadow.camera.far = 25;
        this.flashlight.shadow.bias = -0.001;
        this.camera.add(this.flashlight);

        this.flashlight.target = new THREE.Object3D();
        this.flashlight.target.position.set(0, 0, -10);
        this.camera.add(this.flashlight.target);

        this.raycaster = new THREE.Raycaster();
        this.interactables = [];
        this.colliders = [];
        this.stepTimer = 0;
        this._fPressed = false;
        this._ePressed = false;
    }

    reset(x = 0, y = 1.6, z = 10, yaw = 0, pitch = 0) {
        this.position.set(x, y, z);
        this.yaw = yaw;
        this.pitch = pitch;
        this.stamina = 100;
        this.staminaExhausted = false;
        this.isCrouching = false;
        this.isSprinting = false;
        this.stepTimer = 0;
        this.flashlight.visible = GameState.flashlightOn;
        this.flashlight.intensity = GameState.flashlightOn ? 3.5 : 0;
        this.camera.rotation.set(0, 0, 0);
        this.camera.rotateY(this.yaw);
        this.camera.rotateX(this.pitch);
        this.updateHUD();
    }

    updateHUD() {
        const batteryFill = document.getElementById('battery-fill');
        const batteryLabel = document.getElementById('battery-label');
        if (batteryFill) {
            batteryFill.style.width = GameState.flashlightBattery + '%';
            batteryFill.style.background = GameState.flashlightOn
                ? (GameState.flashlightBattery < 20 ? '#ff4444' : '#00ffcc')
                : '#555555';
        }
        if (batteryLabel) {
            const pct = Math.ceil(GameState.flashlightBattery);
            batteryLabel.innerText = GameState.flashlightBattery <= 0
                ? 'FLASHLIGHT DEPLETED'
                : (GameState.flashlightOn ? `FLASHLIGHT (${pct}%)` : `FLASHLIGHT OFF (${pct}%)`);
            batteryLabel.style.color = GameState.flashlightOn ? '#00ffcc' : '#888888';
        }

        const staminaFill = document.getElementById('stamina-fill');
        if (staminaFill) {
            staminaFill.style.width = this.stamina + '%';
            staminaFill.style.background = this.staminaExhausted ? '#ff4444' : '#ffcc00';
        }
    }

    resolveCollisions(pos) {
        pos.x = Math.max(-14.4, Math.min(14.4, pos.x));
        pos.z = Math.max(-14.4, Math.min(14.4, pos.z));

        for (const box of this.colliders) {
            const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
            const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
            const dx = pos.x - closestX;
            const dz = pos.z - closestZ;
            const distSq = dx * dx + dz * dz;

            if (distSq < this.radius * this.radius) {
                const dist = Math.sqrt(distSq);
                if (dist > 0.0001) {
                    const overlap = this.radius - dist;
                    pos.x += (dx / dist) * overlap;
                    pos.z += (dz / dist) * overlap;
                } else {
                    const leftPen = Math.abs(pos.x - box.minX);
                    const rightPen = Math.abs(box.maxX - pos.x);
                    const topPen = Math.abs(pos.z - box.minZ);
                    const bottomPen = Math.abs(box.maxZ - pos.z);
                    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
                    if (minPen === leftPen) pos.x = box.minX - this.radius;
                    else if (minPen === rightPen) pos.x = box.maxX + this.radius;
                    else if (minPen === topPen) pos.z = box.minZ - this.radius;
                    else pos.z = box.maxZ + this.radius;
                }
            }
        }

        pos.x = Math.max(-14.4, Math.min(14.4, pos.x));
        pos.z = Math.max(-14.4, Math.min(14.4, pos.z));
    }

    update(delta) {
        if (GameState.isPaused || GameState.gameEnded || GameState.levelTransitioning) {
            return;
        }

        if (document.pointerLockElement === document.body) {
            const deltaMouse = this.input.consumeMouseDelta();
            this.yaw -= deltaMouse.x * this.mouseSensitivity;
            this.pitch -= deltaMouse.y * this.mouseSensitivity;
            this.pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.pitch));
        }

        this.camera.rotation.set(0, 0, 0);
        this.camera.rotateY(this.yaw);
        this.camera.rotateX(this.pitch);

        const moveDir = new THREE.Vector3();
        if (this.input.isDown('KeyW')) moveDir.z -= 1;
        if (this.input.isDown('KeyS')) moveDir.z += 1;
        if (this.input.isDown('KeyA')) moveDir.x -= 1;
        if (this.input.isDown('KeyD')) moveDir.x += 1;
        const isMoving = moveDir.lengthSq() > 0;
        if (isMoving) {
            moveDir.normalize();
            moveDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
        }

        let speed = this.moveSpeed;
        GameState.isCrouching = this.input.isDown('KeyC');
        this.isCrouching = GameState.isCrouching;
        this.isSprinting = false;

        const stealthEl = document.getElementById('stealth-indicator');

        if (GameState.isCrouching) {
            speed = this.crouchSpeed;
            this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 0.9, delta * 10);
            this.stamina = Math.min(100, this.stamina + delta * 18);
            if (this.staminaExhausted && this.stamina >= 25) this.staminaExhausted = false;
            if (stealthEl) stealthEl.innerText = 'CROUCHED (HIDDEN)';
        } else {
            this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 1.6, delta * 10);
            const wantsSprint = this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');

            if (wantsSprint && isMoving && !this.staminaExhausted && this.stamina > 0) {
                speed = this.runSpeed;
                this.isSprinting = true;
                this.stamina = Math.max(0, this.stamina - delta * 28);
                if (this.stamina <= 0) {
                    this.staminaExhausted = true;
                }
                if (stealthEl) stealthEl.innerText = 'SPRINTING';
            } else {
                this.stamina = Math.min(100, this.stamina + delta * 16);
                if (this.staminaExhausted && this.stamina >= 25) {
                    this.staminaExhausted = false;
                }
                if (stealthEl) stealthEl.innerText = 'STAND';
            }
        }

        this.position.addScaledVector(moveDir, speed * delta);
        this.resolveCollisions(this.position);

        if (isMoving) {
            this.stepTimer += delta * speed;
            if (this.stepTimer > 1.8) {
                audio.playFootstep();
                this.stepTimer = 0;
            }
        }

        if (this.input.isDown('KeyF') && !this._fPressed) {
            this._fPressed = true;
            if (GameState.flashlightBattery > 0) {
                GameState.flashlightOn = !GameState.flashlightOn;
                this.flashlight.visible = GameState.flashlightOn;
                audio.playClick();
            } else {
                GameState.flashlightOn = false;
                this.flashlight.visible = false;
            }
        }
        if (!this.input.isDown('KeyF')) {
            this._fPressed = false;
        }

        if (GameState.flashlightOn) {
            GameState.flashlightBattery = Math.max(0, GameState.flashlightBattery - delta * 0.5);
            if (GameState.flashlightBattery <= 0) {
                GameState.flashlightOn = false;
                this.flashlight.visible = false;
                this.flashlight.intensity = 0;
            } else {
                this.flashlight.visible = true;
                this.flashlight.intensity = 0.5 + (GameState.flashlightBattery / 100) * 3.0;
            }
        } else {
            this.flashlight.visible = false;
            this.flashlight.intensity = 0;
        }

        this.updateHUD();

        this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
        const intersects = this.raycaster.intersectObjects(this.interactables, true);

        let targetInteractable = null;
        if (intersects.length > 0 && intersects[0].distance < 3.2) {
            let current = intersects[0].object;
            while (current) {
                if (current.userData && typeof current.userData.onInteract === 'function') {
                    targetInteractable = current;
                    break;
                }
                current = current.parent;
            }
        }

        const prompt = document.getElementById('interaction-prompt');
        if (targetInteractable) {
            if (prompt) {
                prompt.innerText = targetInteractable.userData.prompt || '[E] Inspect / Collect';
                prompt.style.display = 'block';
            }
            if (this.input.isDown('KeyE') && !this._ePressed) {
                this._ePressed = true;
                targetInteractable.userData.onInteract();
                audio.playClueFound();
            }
        } else if (prompt) {
            prompt.style.display = 'none';
        }

        if (!this.input.isDown('KeyE')) {
            this._ePressed = false;
        }
    }

    addInteractable(mesh, callback, promptText = '[E] Inspect / Collect') {
        mesh.userData.onInteract = callback;
        mesh.userData.prompt = promptText;
        this.interactables.push(mesh);
    }
}
