import { audio } from '../audio.js';
import { GameState } from '../engine/GameState.js';

export class JerryAI {
    constructor(scene, player) {
        this.scene = scene;
        this.player = player;

        const group = new THREE.Group();
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.5, 2.2, 16),
            new THREE.MeshStandardMaterial({ color: 0x1a1a1d, roughness: 0.6 })
        );
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 16, 16),
            new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: 0.5 })
        );
        head.position.y = 1.3;
        head.castShadow = true;
        group.add(head);

        const eyeMat = new THREE.MeshStandardMaterial({
            color: 0xff2222,
            emissive: 0xff0000,
            emissiveIntensity: 1.5
        });
        const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
        leftEye.position.set(-0.11, 1.34, 0.28);
        const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
        rightEye.position.set(0.11, 1.34, 0.28);
        group.add(leftEye);
        group.add(rightEye);

        this.mesh = group;
        this.mesh.position.set(0, 1.1, -10);
        this.mesh.userData.persist = true;
        scene.add(this.mesh);

        this.state = 'PATROL';
        this.patrolSpeed = 3.2;
        this.chaseSpeed = 5.0;
        this.radius = 0.5;
        this.colliders = [];
        this.waypoints = [
            new THREE.Vector3(0, 1.1, -10),
            new THREE.Vector3(10, 1.1, -10),
            new THREE.Vector3(10, 1.1, 10),
            new THREE.Vector3(-10, 1.1, 10)
        ];
        this.currentWaypointIndex = 0;
    }

    configureForLevel(levelNum, waypoints = null, spawnPos = null) {
        const tier = (levelNum - 1) / 29;
        this.patrolSpeed = 3.0 + tier * 2.2;
        this.chaseSpeed = 4.6 + tier * 2.2;

        if (waypoints && waypoints.length > 0) {
            this.waypoints = waypoints.map(w => new THREE.Vector3(w.x, 1.1, w.z));
        } else {
            this.waypoints = [
                new THREE.Vector3(0, 1.1, -10),
                new THREE.Vector3(10, 1.1, -10),
                new THREE.Vector3(10, 1.1, 10),
                new THREE.Vector3(-10, 1.1, 10)
            ];
        }

        const start = spawnPos || this.waypoints[0];
        this.mesh.position.set(start.x, 1.1, start.z);
        this.state = 'PATROL';
        this.currentWaypointIndex = 0;
    }

    reset() {
        this.configureForLevel(GameState.currentLevel);
    }

    moveToward(targetX, targetZ, speed, delta) {
        const dx = targetX - this.mesh.position.x;
        const dz = targetZ - this.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.001) return dist;

        const step = Math.min(dist, speed * delta);
        const nx = dx / dist;
        const nz = dz / dist;

        this.mesh.position.x += nx * step;
        this.mesh.position.z += nz * step;
        this.mesh.position.y = 1.1;

        this.resolveCollisions();
        this.mesh.lookAt(targetX, this.mesh.position.y, targetZ);
        return dist;
    }

    resolveCollisions() {
        const pos = this.mesh.position;
        pos.x = Math.max(-14.2, Math.min(14.2, pos.x));
        pos.z = Math.max(-14.2, Math.min(14.2, pos.z));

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
                    pos.z = box.maxZ + this.radius;
                }
            }
        }
    }

    update(delta) {
        if (GameState.isPaused || GameState.gameEnded || GameState.levelTransitioning) {
            return;
        }

        const dx = this.player.position.x - this.mesh.position.x;
        const dz = this.player.position.z - this.mesh.position.z;
        const distToPlayer = Math.hypot(dx, dz);

        const detectRange = this.player.isCrouching
            ? 3.2
            : (this.player.isSprinting ? 11.0 : (GameState.flashlightOn ? 9.0 : 7.0));

        if (distToPlayer < detectRange) {
            this.state = 'CHASE';
        } else if (distToPlayer > 15 || (this.player.isCrouching && distToPlayer > 9)) {
            this.state = 'PATROL';
        }

        if (this.state === 'PATROL') {
            const target = this.waypoints[this.currentWaypointIndex];
            const distToWaypoint = this.moveToward(target.x, target.z, this.patrolSpeed, delta);
            if (distToWaypoint < 0.8) {
                this.currentWaypointIndex = (this.currentWaypointIndex + 1) % this.waypoints.length;
            }
        } else if (this.state === 'CHASE') {
            this.moveToward(this.player.position.x, this.player.position.z, this.chaseSpeed, delta);

            if (distToPlayer < 1.45) {
                audio.playJumpscare();
                GameState.triggerGameOver("Jerry caught you in the shadows of Hollow Manor.");
            }
        }
    }
}
