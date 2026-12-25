export class AssetLoader {
    static createManorRoom(scene, color = 0x1a1a1a, floorColor = 0x2b2b2b, ceilingColor = 0x111111) {
        const group = new THREE.Group();

        const floorGeo = new THREE.PlaneGeometry(30, 30);
        const floorMat = new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.85, metalness: 0.15 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        group.add(floor);

        const ceilGeo = new THREE.PlaneGeometry(30, 30);
        const ceilMat = new THREE.MeshStandardMaterial({ color: ceilingColor, roughness: 0.9 });
        const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
        ceiling.rotation.x = Math.PI / 2;
        ceiling.position.y = 8;
        ceiling.receiveShadow = true;
        group.add(ceiling);

        const wallMat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.75 });

        const wallNorth = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), wallMat);
        wallNorth.position.set(0, 4, -15);
        wallNorth.receiveShadow = true;
        group.add(wallNorth);

        const wallSouth = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), wallMat);
        wallSouth.position.set(0, 4, 15);
        wallSouth.rotation.y = Math.PI;
        wallSouth.receiveShadow = true;
        group.add(wallSouth);

        const wallEast = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), wallMat);
        wallEast.position.set(15, 4, 0);
        wallEast.rotation.y = -Math.PI / 2;
        wallEast.receiveShadow = true;
        group.add(wallEast);

        const wallWest = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), wallMat);
        wallWest.position.set(-15, 4, 0);
        wallWest.rotation.y = Math.PI / 2;
        wallWest.receiveShadow = true;
        group.add(wallWest);

        scene.add(group);
        return group;
    }

    static createProp(scene, type, x, y, z, rotY = 0) {
        let mesh;
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x3d2314, roughness: 0.65 });
        const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x26150b, roughness: 0.75 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x2f2f35, roughness: 0.85 });

        if (type === 'table') {
            const group = new THREE.Group();
            const top = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 2), woodMat);
            top.position.y = 2;
            top.castShadow = true;
            top.receiveShadow = true;
            group.add(top);
            for (const dx of [-1.8, 1.8]) {
                for (const dz of [-0.8, 0.8]) {
                    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2), woodMat);
                    leg.position.set(dx, 1, dz);
                    leg.castShadow = true;
                    leg.receiveShadow = true;
                    group.add(leg);
                }
            }
            mesh = group;
        } else if (type === 'painting') {
            const group = new THREE.Group();
            const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 0.1), goldMat);
            frame.castShadow = true;
            const canvas = new THREE.Mesh(
                new THREE.PlaneGeometry(2, 3),
                new THREE.MeshStandardMaterial({ color: 0x112233, roughness: 0.5 })
            );
            canvas.position.z = 0.06;
            group.add(frame);
            group.add(canvas);
            mesh = group;
        } else if (type === 'bookshelf') {
            const group = new THREE.Group();
            const body = new THREE.Mesh(new THREE.BoxGeometry(3, 6, 1), darkWoodMat);
            body.position.y = 3;
            body.castShadow = true;
            body.receiveShadow = true;
            group.add(body);

            const bookColors = [0x5c1a1a, 0x1e3a2f, 0x2a2438, 0x4a3520];
            for (let row = 0; row < 4; row++) {
                const shelfY = 1.1 + row * 1.2;
                const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.05), woodMat);
                shelf.position.set(0, shelfY, 0.02);
                shelf.castShadow = true;
                group.add(shelf);

                for (let b = 0; b < 5; b++) {
                    const book = new THREE.Mesh(
                        new THREE.BoxGeometry(0.35, 0.75, 0.6),
                        new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length], roughness: 0.7 })
                    );
                    book.position.set(-1.0 + b * 0.48, shelfY + 0.44, 0.28);
                    book.castShadow = true;
                    group.add(book);
                }
            }
            mesh = group;
        } else if (type === 'grandfather_clock') {
            const group = new THREE.Group();
            const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6, 1), woodMat);
            body.position.y = 3;
            body.castShadow = true;
            body.receiveShadow = true;
            const face = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 32), goldMat);
            face.rotation.x = Math.PI / 2;
            face.position.set(0, 5, 0.51);
            group.add(body);
            group.add(face);
            mesh = group;
        } else if (type === 'pillar') {
            const group = new THREE.Group();
            const column = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8, 1.4), stoneMat);
            column.position.y = 4;
            column.castShadow = true;
            column.receiveShadow = true;
            group.add(column);
            mesh = group;
        } else if (type === 'pedestal') {
            const group = new THREE.Group();
            const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), stoneMat);
            base.position.y = 0.7;
            base.castShadow = true;
            base.receiveShadow = true;
            group.add(base);
            mesh = group;
        } else {
            const group = new THREE.Group();
            const crate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), woodMat);
            crate.position.y = 0.75;
            crate.castShadow = true;
            crate.receiveShadow = true;
            group.add(crate);
            mesh = group;
        }

        mesh.position.set(x, y, z);
        mesh.rotation.y = rotY;
        scene.add(mesh);

        if (type !== 'painting') {
            mesh.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(mesh);
            mesh.userData.collider = {
                minX: box.min.x,
                maxX: box.max.x,
                minZ: box.min.z,
                maxZ: box.max.z
            };
        }

        return mesh;
    }

    static createClue(scene, x, y, z, color = 0xa81818) {
        const group = new THREE.Group();

        const core = new THREE.Mesh(
            new THREE.BoxGeometry(0.5, 0.35, 0.4),
            new THREE.MeshStandardMaterial({
                color: color,
                emissive: color,
                emissiveIntensity: 0.35,
                roughness: 0.4,
                metalness: 0.3
            })
        );
        core.castShadow = true;
        group.add(core);

        const clasp = new THREE.Mesh(
            new THREE.BoxGeometry(0.16, 0.16, 0.44),
            new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 })
        );
        group.add(clasp);

        const glow = new THREE.PointLight(color, 0.7, 5);
        glow.position.set(0, 0.4, 0);
        group.add(glow);

        group.position.set(x, y, z);
        scene.add(group);
        return group;
    }
}
