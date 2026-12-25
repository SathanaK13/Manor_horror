export class InputManager {
    constructor() {
        this.keys = {};
        this.mouseDelta = { x: 0, y: 0 };
        this.pointerLocked = false;

        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        window.addEventListener('blur', () => {
            this.resetKeys();
        });

        document.addEventListener('mousemove', (e) => {
            if (this.pointerLocked) {
                this.mouseDelta.x += e.movementX || e.mozMovementX || e.webkitMovementX || 0;
                this.mouseDelta.y += e.movementY || e.mozMovementY || e.webkitMovementY || 0;
            }
        });

        document.addEventListener('pointerlockchange', () => {
            this.pointerLocked = document.pointerLockElement === document.body;
            if (!this.pointerLocked) {
                this.resetKeys();
            }
        });
    }

    resetKeys() {
        this.keys = {};
        this.mouseDelta.x = 0;
        this.mouseDelta.y = 0;
    }

    isDown(code) {
        return !!this.keys[code];
    }

    consumeMouseDelta() {
        const delta = { ...this.mouseDelta };
        this.mouseDelta.x = 0;
        this.mouseDelta.y = 0;
        return delta;
    }

    requestPointerLock() {
        try {
            const promise = document.body.requestPointerLock();
            if (promise && typeof promise.catch === 'function') {
                promise.catch(() => {});
            }
        } catch (_) {}
    }

    exitPointerLock() {
        try {
            if (document.pointerLockElement) {
                document.exitPointerLock();
            }
        } catch (_) {}
    }
}
