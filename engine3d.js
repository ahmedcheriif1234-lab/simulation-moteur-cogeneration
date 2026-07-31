/* --------------------------------------------------------------------------
   THREE.JS HIGH-MECHANICAL-DETAIL 3D ENGINE & GENERATOR VISUALIZER MODULE
   -------------------------------------------------------------------------- */

class Engine3DVisualizer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        
        // ThreeJS Core Components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        // Animated Components Hierarchy
        this.pistons = [];           // { mesh, conRod, bank, index, phaseAngle }
        this.crankshaft = null;
        this.generatorRotor = null;
        this.turboCompressorWheel = null;
        this.cylinderGlassSleeves = [];
        this.sparkLights = [];
        this.exhaustMeshes = [];
        this.cabinetScreenMesh = null;
        this.cabinetIndicatorLight = null;
        
        // Particle Systems & Curves
        this.intakeParticles = null;
        this.exhaustParticles = null;
        this.coolantParticles = null;
        
        this.gasCurve = null;
        this.exhaustCurve = null;
        this.coolantCurve = null;

        this.particleTimes = { gas: 0, exhaust: 0, coolant: 0 };
        
        // Materials Reference
        this.materials = {};
        this.bumpTexture = null;
        
        // Animation Tracking
        this.crankAngle = 0;
        this.cutawayEnabled = true;
        this.particlesEnabled = true;
        
        // Hover/Raycast Interaction
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.interactiveObjects = [];
        this.hoveredObject = null;
        this.onComponentHover = null;
        this.onComponentClick = null;

        // Camera Presets
        this.cameraPresets = {
            'default': { pos: new THREE.Vector3(16, 11, 19), target: new THREE.Vector3(0, 3, 0) },
            'engine': { pos: new THREE.Vector3(2, 7, 10), target: new THREE.Vector3(-3, 4, 0) },
            'turbo': { pos: new THREE.Vector3(-2, 9, 5), target: new THREE.Vector3(-3, 6.5, 0) },
            'generator': { pos: new THREE.Vector3(12, 6, 8), target: new THREE.Vector3(7, 3.5, 0) },
            'heat': { pos: new THREE.Vector3(-10, 6, -8), target: new THREE.Vector3(-5, 3, -3) },
            'cabinet': { pos: new THREE.Vector3(19, 7, -1), target: new THREE.Vector3(14.5, 3.2, -4.5) }
        };

        this.init();
    }

    init() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        // 1. Create Scene & Fog
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x05080c);
        this.scene.fog = new THREE.FogExp2(0x05080c, 0.012);

        // 2. Camera Setup
        this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);

        // 3. Renderer Setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        this.container.appendChild(this.renderer.domElement);

        // 4. Orbit Controls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxPolarAngle = Math.PI / 2 + 0.02;
        this.controls.minDistance = 3;
        this.controls.maxDistance = 45;

        // Initial Camera Position
        this.camera.position.copy(this.cameraPresets['default'].pos);
        this.controls.target.copy(this.cameraPresets['default'].target);
        this.controls.update();

        // 5. Procedural Textures & Materials
        this.bumpTexture = this.createCastIronBumpTexture();
        this.setupMaterials();

        // 6. Lighting Setup
        this.setupLighting();

        // 7. Build Equipment Model
        this.buildGround();
        this.buildCHPAssembly();

        // 8. Particle Systems
        this.buildParticleSystems();

        // 9. Event Listeners
        window.addEventListener('resize', () => this.onWindowResize());
        this.renderer.domElement.addEventListener('mousemove', (e) => this.onPointerMove(e));
        this.renderer.domElement.addEventListener('click', (e) => this.onPointerClick(e));

        // Start animation loop
        this.animate();
    }

    // Generate Sand-Cast Metal Roughness Bump Map
    createCastIronBumpTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        const imgData = ctx.createImageData(256, 256);
        for (let i = 0; i < imgData.data.length; i += 4) {
            const noise = Math.floor(128 + (Math.random() - 0.5) * 70);
            imgData.data[i] = noise;
            imgData.data[i+1] = noise;
            imgData.data[i+2] = noise;
            imgData.data[i+3] = 255;
        }
        ctx.putImageData(imgData, 0, 0);
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(6, 6);
        return texture;
    }

    setupLighting() {
        // Ambient Light Fill
        const ambientLight = new THREE.AmbientLight(0xdbe6f5, 0.65);
        this.scene.add(ambientLight);

        // Overhead Key Sunlight / Studio Light
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
        keyLight.position.set(16, 30, 16);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 2048;
        keyLight.shadow.mapSize.height = 2048;
        keyLight.shadow.bias = -0.0001;
        this.scene.add(keyLight);

        // Cyan Tech Rim Light
        const cyanRim = new THREE.DirectionalLight(0x00f2fe, 0.85);
        cyanRim.position.set(-22, 12, -18);
        this.scene.add(cyanRim);

        // Thermal Orange Spotlight
        const heatSpot = new THREE.SpotLight(0xff6b00, 1.2, 35, Math.PI / 4, 0.4);
        heatSpot.position.set(-9, 14, -7);
        heatSpot.target.position.set(-4, 3, -2);
        this.scene.add(heatSpot);
        this.scene.add(heatSpot.target);
    }

    setupMaterials() {
        this.materials = {
            // GE Jenbacher Sand-Cast Green PBR Engine Block
            greenHousing: new THREE.MeshStandardMaterial({
                color: 0x00875a,
                roughness: 0.65,
                metalness: 0.3,
                bumpMap: this.bumpTexture,
                bumpScale: 0.03
            }),
            // Cylinder Head Domed Valve Covers
            valveCoverMetal: new THREE.MeshStandardMaterial({
                color: 0x005538,
                roughness: 0.45,
                metalness: 0.4,
                bumpMap: this.bumpTexture,
                bumpScale: 0.02
            }),
            // Dark Structural Steel Skid Frame
            skidMetal: new THREE.MeshStandardMaterial({
                color: 0x141a24,
                roughness: 0.45,
                metalness: 0.85
            }),
            // Polished Chrome Intake Pipes & Impellers
            chrome: new THREE.MeshStandardMaterial({
                color: 0xf0f0f0,
                roughness: 0.15,
                metalness: 0.95
            }),
            // Yellow Industrial Gas Pipe Material
            gasPipeMaterial: new THREE.MeshStandardMaterial({
                color: 0xd4a017,
                roughness: 0.3,
                metalness: 0.7
            }),
            // Dark Rubber Coolant Hose Material
            coolantHoseMaterial: new THREE.MeshStandardMaterial({
                color: 0x221818,
                roughness: 0.75,
                metalness: 0.2
            }),
            // Heavy Flexible Electrical Conduit
            conduitMaterial: new THREE.MeshStandardMaterial({
                color: 0x1c222b,
                roughness: 0.45,
                metalness: 0.8
            }),
            // Standalone Electrical Control Cabinet Material
            cabinetBodyMaterial: new THREE.MeshStandardMaterial({
                color: 0xc4cbd4,
                roughness: 0.35,
                metalness: 0.6
            }),
            // Control Cabinet Green Accent
            cabinetAccentMaterial: new THREE.MeshStandardMaterial({
                color: 0x00875a,
                roughness: 0.3,
                metalness: 0.4
            }),
            // Screen & Indicator Emissive
            cabinetScreenMaterial: new THREE.MeshStandardMaterial({
                color: 0x00f2fe,
                emissive: 0x00f2fe,
                emissiveIntensity: 0.85,
                roughness: 0.1
            }),
            // Cast Iron Dark Turbine Casing
            castIron: new THREE.MeshStandardMaterial({
                color: 0x222830,
                roughness: 0.55,
                metalness: 0.65,
                bumpMap: this.bumpTexture,
                bumpScale: 0.04
            }),
            // Polished Aluminum Compressor Housing
            polishedAluminum: new THREE.MeshStandardMaterial({
                color: 0xdce3ea,
                roughness: 0.2,
                metalness: 0.9
            }),
            // Generator Stator Finned Housing
            generatorBody: new THREE.MeshStandardMaterial({
                color: 0x182029,
                roughness: 0.35,
                metalness: 0.85
            }),
            // Translucent Glass Cylinder Sleeve Cutaway
            glassCutaway: new THREE.MeshPhysicalMaterial({
                color: 0x00f2fe,
                transparent: true,
                opacity: 0.28,
                roughness: 0.08,
                metalness: 0.1,
                transmission: 0.82,
                ior: 1.5,
                thickness: 0.6
            }),
            // Opaque Cylinder Sleeve
            cylinderOpaque: new THREE.MeshStandardMaterial({
                color: 0x222c3a,
                roughness: 0.35,
                metalness: 0.8
            }),
            // Copper Windings & Terminals
            copper: new THREE.MeshStandardMaterial({
                color: 0xd97538,
                roughness: 0.25,
                metalness: 0.9
            }),
            // Finned Heat Exchanger Vessel
            heatExchanger: new THREE.MeshStandardMaterial({
                color: 0x8a9ba8,
                roughness: 0.25,
                metalness: 0.88
            }),
            // Exhaust Pipe Discolored Heat Metal with Emissive Glow
            exhaustPipe: new THREE.MeshStandardMaterial({
                color: 0x2e2422,
                roughness: 0.55,
                metalness: 0.75,
                emissive: 0x551a00,
                emissiveIntensity: 0.25
            }),
            // Small Hex Bolts & Fasteners
            boltMetal: new THREE.MeshStandardMaterial({
                color: 0xb5bec8,
                roughness: 0.2,
                metalness: 0.9
            }),
            // Bulging Rubber Dampeners
            rubberMount: new THREE.MeshStandardMaterial({
                color: 0x0d1117,
                roughness: 0.85,
                metalness: 0.1
            })
        };
    }

    buildGround() {
        // Tech Grid Floor
        const gridHelper = new THREE.GridHelper(60, 60, 0x00f2fe, 0x152232);
        gridHelper.position.y = 0;
        this.scene.add(gridHelper);

        // Ground Mirror Plane
        const groundGeo = new THREE.PlaneGeometry(80, 80);
        const groundMat = new THREE.MeshStandardMaterial({
            color: 0x05080c,
            roughness: 0.85,
            metalness: 0.2
        });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.05;
        ground.receiveShadow = true;
        this.scene.add(ground);
    }

    buildCHPAssembly() {
        const rootGroup = new THREE.Group();

        // 1. Extruded Structural I-Beam Skid Frame
        const skid = this.createSkidFrame();
        rootGroup.add(skid);

        // 2. V-12 Engine Block Assembly
        const engineGroup = this.createVEngineAssembly();
        engineGroup.position.set(-3, 1.4, 0);
        rootGroup.add(engineGroup);

        // 3. Finned Synchronous Generator Unit
        const generatorGroup = this.createGeneratorUnit();
        generatorGroup.position.set(7.5, 1.4, 0);
        rootGroup.add(generatorGroup);

        // 4. Dual Volute Turbocharger Assembly
        const turboGroup = this.createTurbochargerUnit();
        turboGroup.position.set(-3, 6.7, 0);
        rootGroup.add(turboGroup);

        // 5. Exhaust & Finned Heat Exchanger System
        const exhaustGroup = this.createExhaustSystem();
        rootGroup.add(exhaustGroup);

        // 6. Fluid Circuit Plumbing (Gas Supply & Coolant Hose Loops)
        const plumbingGroup = this.createFluidPlumbing();
        rootGroup.add(plumbingGroup);

        // 7. Standalone Electrical Control Cabinet & Cable Conduit
        const cabinetGroup = this.createStandaloneControlCabinet();
        cabinetGroup.position.set(14.5, 0, -4.5);
        rootGroup.add(cabinetGroup);

        this.scene.add(rootGroup);
    }

    // --- 1. EXTRUDED STRUCTURAL I-BEAM SKID & RUBBER DAMPENERS ---
    createSkidFrame() {
        const group = new THREE.Group();
        group.name = "Structural Skid Base";

        const createIBeamRail = (zPos) => {
            const shape = new THREE.Shape();
            const w = 0.8, h = 1.0, t = 0.12;
            shape.moveTo(-w/2, 0);
            shape.lineTo(w/2, 0);
            shape.lineTo(w/2, t);
            shape.lineTo(t/2, t);
            shape.lineTo(t/2, h - t);
            shape.lineTo(w/2, h - t);
            shape.lineTo(w/2, h);
            shape.lineTo(-w/2, h);
            shape.lineTo(-w/2, h - t);
            shape.lineTo(-t/2, h - t);
            shape.lineTo(-t/2, t);
            shape.lineTo(-w/2, t);
            shape.closePath();

            const extrudeSettings = { depth: 26, bevelEnabled: false };
            const beamGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
            const beamMesh = new THREE.Mesh(beamGeo, this.materials.skidMetal);
            beamMesh.rotation.y = Math.PI / 2;
            beamMesh.position.set(15, 0, zPos);
            beamMesh.castShadow = true;
            return beamMesh;
        };

        group.add(createIBeamRail(3.6));
        group.add(createIBeamRail(-3.6));

        // Cross-member Beams
        for (let x = -8; x <= 12; x += 5) {
            const cross = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 6.8), this.materials.skidMetal);
            cross.position.set(x, 0.5, 0);
            cross.castShadow = true;
            group.add(cross);
        }

        // Bulging Rubber Vibration Isolation Mounts
        for (let x = -7; x <= 12; x += 4.5) {
            for (let z of [-3.6, 3.6]) {
                const mountGroup = new THREE.Group();
                mountGroup.position.set(x, 1.0, z);

                const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.85), this.materials.skidMetal);
                mountGroup.add(basePlate);

                const rubberCore = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.38, 20), this.materials.rubberMount);
                rubberCore.position.y = 0.24;
                mountGroup.add(rubberCore);

                const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.8), this.materials.skidMetal);
                topPlate.position.y = 0.48;
                mountGroup.add(topPlate);

                const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 12), this.materials.boltMetal);
                stud.position.y = 0.65;
                mountGroup.add(stud);

                group.add(mountGroup);
            }
        }

        this.registerInteractive(group.children[0], "Skid Base Frame", "Extruded structural steel I-beam skid frame equipped with bulging elastomeric vibration dampers.");
        return group;
    }

    // --- 2. V-12 ENGINE BLOCK WITH DOMED VALVE COVERS & CURVED BRANCH PIPES ---
    createVEngineAssembly() {
        const group = new THREE.Group();
        group.name = "V-12 Engine Block";

        const crankcaseGeo = new THREE.BoxGeometry(11.2, 2.7, 3.9);
        const crankcase = new THREE.Mesh(crankcaseGeo, this.materials.greenHousing);
        crankcase.position.y = 1.35;
        crankcase.castShadow = true;
        group.add(crankcase);

        const crankShaftGeo = new THREE.CylinderGeometry(0.38, 0.38, 12.2, 24);
        this.crankshaft = new THREE.Mesh(crankShaftGeo, this.materials.chrome);
        this.crankshaft.rotation.z = Math.PI / 2;
        this.crankshaft.position.set(0, 1.35, 0);
        group.add(this.crankshaft);

        for (let x = -4.5; x <= 4.5; x += 1.5) {
            const cw = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.15, 0.75), this.materials.darkSteel);
            cw.position.set(x, 0, 0);
            this.crankshaft.add(cw);
        }

        const numCylPerBank = 6;
        const bankAngle = Math.PI / 6;
        const cylRadius = 0.65;
        const cylHeight = 2.4;
        const cylSpacing = 1.6;
        const startX = -4.0;

        for (let b = 0; b < 2; b++) {
            const side = b === 0 ? 1 : -1;
            const angle = side * bankAngle;

            for (let i = 0; i < numCylPerBank; i++) {
                const xPos = startX + i * cylSpacing;
                
                const cylGroup = new THREE.Group();
                cylGroup.position.set(xPos, 2.3, 0);
                cylGroup.rotation.z = -angle;

                const sleeveGeo = new THREE.CylinderGeometry(cylRadius, cylRadius, cylHeight, 24, 1, true);
                const sleeveMat = this.cutawayEnabled ? this.materials.glassCutaway : this.materials.cylinderOpaque;
                const sleeveMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
                sleeveMesh.position.y = cylHeight / 2;
                cylGroup.add(sleeveMesh);
                this.cylinderGlassSleeves.push(sleeveMesh);

                const pistonGeo = new THREE.CylinderGeometry(cylRadius - 0.05, cylRadius - 0.05, 0.65, 24);
                const pistonMesh = new THREE.Mesh(pistonGeo, this.materials.chrome);
                pistonMesh.castShadow = true;
                cylGroup.add(pistonMesh);

                const conRodGeo = new THREE.BoxGeometry(0.14, 1.8, 0.14);
                const conRodMesh = new THREE.Mesh(conRodGeo, this.materials.darkSteel);
                cylGroup.add(conRodMesh);

                const sparkLight = new THREE.PointLight(0xffaa00, 0, 3.5);
                sparkLight.position.set(0, cylHeight - 0.2, 0);
                cylGroup.add(sparkLight);
                this.sparkLights.push(sparkLight);

                const coverGroup = new THREE.Group();
                coverGroup.position.y = cylHeight + 0.25;

                const domeGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.45, 16);
                const domeMesh = new THREE.Mesh(domeGeo, this.materials.valveCoverMetal);
                domeMesh.castShadow = true;
                coverGroup.add(domeMesh);

                const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 12), this.materials.boltMetal);
                boss.position.y = 0.35;
                coverGroup.add(boss);

                for (let a = 0; a < 8; a++) {
                    const boltAngle = (a / 8) * Math.PI * 2;
                    const vBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 6), this.materials.boltMetal);
                    vBolt.position.set(Math.sin(boltAngle) * 0.52, 0.22, Math.cos(boltAngle) * 0.52);
                    coverGroup.add(vBolt);
                }

                cylGroup.add(coverGroup);

                const phaseAngle = (i * Math.PI / 3) + (b * Math.PI);

                this.pistons.push({
                    group: cylGroup,
                    piston: pistonMesh,
                    conRod: conRodMesh,
                    baseX: xPos,
                    bankAngle: angle,
                    cylHeight: cylHeight,
                    phaseAngle: phaseAngle
                });

                group.add(cylGroup);
            }
        }

        for (let zSide of [0.85, -0.85]) {
            const headerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 9.8, 24), this.materials.chrome);
            headerPipe.rotation.z = Math.PI / 2;
            headerPipe.position.set(0, 4.8, zSide);
            group.add(headerPipe);

            for (let i = 0; i < numCylPerBank; i++) {
                const xPos = startX + i * cylSpacing;
                
                const curve = new THREE.CatmullRomCurve3([
                    new THREE.Vector3(xPos, 4.8, zSide),
                    new THREE.Vector3(xPos, 4.5, zSide * 1.3),
                    new THREE.Vector3(xPos, 4.1, zSide * 1.6)
                ]);
                const branchGeo = new THREE.TubeGeometry(curve, 12, 0.12, 12, false);
                const branchMesh = new THREE.Mesh(branchGeo, this.materials.chrome);
                group.add(branchMesh);

                const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), this.materials.chrome);
                flange.rotation.x = Math.PI / 2;
                flange.position.set(xPos, 4.8, zSide);
                group.add(flange);
            }
        }

        this.registerInteractive(crankcase, "GE Jenbacher V-12 Engine Block", "GE Jenbacher 12-cylinder V-configuration gas engine block with domed valve covers, 8-bolt patterns, and chrome curved intake manifolds.");
        return group;
    }

    // --- 3. FINNED GENERATOR WITH COUPLING GUARD & TERMINAL CABLE GLANDS ---
    createGeneratorUnit() {
        const group = new THREE.Group();
        group.name = "Synchronous Generator";

        const statorGeo = new THREE.CylinderGeometry(2.65, 2.65, 7.6, 32);
        const statorMesh = new THREE.Mesh(statorGeo, this.materials.generatorBody);
        statorMesh.rotation.z = Math.PI / 2;
        statorMesh.position.set(0, 2.6, 0);
        statorMesh.castShadow = true;
        group.add(statorMesh);

        const numFinRings = 22;
        for (let r = 0; r < numFinRings; r++) {
            const x = -3.4 + r * 0.32;
            const finRing = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.05, 8, 32), this.materials.darkSteel);
            finRing.rotation.y = Math.PI / 2;
            finRing.position.set(x, 2.6, 0);
            group.add(finRing);
        }

        const couplingGuard = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 1.2, 32), this.materials.darkSteel);
        couplingGuard.rotation.z = Math.PI / 2;
        couplingGuard.position.set(-4.2, 2.6, 0);
        group.add(couplingGuard);

        const rotorGeo = new THREE.CylinderGeometry(1.9, 1.9, 7.2, 24);
        this.generatorRotor = new THREE.Mesh(rotorGeo, this.materials.copper);
        this.generatorRotor.rotation.z = Math.PI / 2;
        this.generatorRotor.position.set(0, 2.6, 0);
        group.add(this.generatorRotor);

        const termBox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 2.2), this.materials.greenHousing);
        termBox.position.set(1.5, 5.3, 0);
        termBox.castShadow = true;
        group.add(termBox);

        for (let z of [-0.6, 0, 0.6]) {
            const gland = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 16), this.materials.boltMetal);
            gland.position.set(1.5, 6.2, z);
            group.add(gland);
        }

        this.registerInteractive(statorMesh, "4-Pole Synchronous Alternator", "Finned 3-phase synchronous alternator producing 1500 kWe electrical power, equipped with terminal cable glands and coupling guard.");
        return group;
    }

    // --- 4. DUAL VOLUTE TURBOCHARGER ---
    createTurbochargerUnit() {
        const group = new THREE.Group();
        group.name = "Exhaust Turbocharger";

        const turbineScroll = new THREE.Group();
        for (let i = 0; i < 6; i++) {
            const r = 0.95 - i * 0.08;
            const torus = new THREE.Mesh(new THREE.TorusGeometry(r, 0.26 - i * 0.02, 12, 20), this.materials.castIron);
            torus.rotation.x = Math.PI / 2;
            torus.position.set(0.6 - i * 0.15, 0, 0);
            turbineScroll.add(torus);
        }
        group.add(turbineScroll);

        const compScroll = new THREE.Group();
        for (let i = 0; i < 6; i++) {
            const r = 1.05 - i * 0.08;
            const torus = new THREE.Mesh(new THREE.TorusGeometry(r, 0.28 - i * 0.02, 12, 20), this.materials.polishedAluminum);
            torus.rotation.x = Math.PI / 2;
            torus.position.set(-0.6 - i * 0.15, 0, 0);
            compScroll.add(torus);
        }
        group.add(compScroll);

        const centerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.8, 20), this.materials.castIron);
        centerShaft.rotation.z = Math.PI / 2;
        group.add(centerShaft);

        for (let f = -0.3; f <= 0.3; f += 0.15) {
            const fin = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 8, 24), this.materials.darkSteel);
            fin.rotation.y = Math.PI / 2;
            fin.position.x = f;
            group.add(fin);
        }

        const impellerGroup = new THREE.Group();
        impellerGroup.position.set(-1.1, 0, 0);
        for (let b = 0; b < 8; b++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.25), this.materials.chrome);
            blade.rotation.x = (b / 8) * Math.PI;
            impellerGroup.add(blade);
        }
        this.turboCompressorWheel = impellerGroup;
        group.add(impellerGroup);

        this.registerInteractive(compScroll.children[0], "Exhaust Turbocharger", "Dual volute turbocharger with polished aluminum compressor housing and cast-iron turbine housing.");
        return group;
    }

    // --- 5. EXHAUST SYSTEM & HEAT EXCHANGERS ---
    createExhaustSystem() {
        const group = new THREE.Group();
        group.name = "Exhaust & Thermal Heat Exchanger";

        // Exhaust Path Curve (CatmullRomCurve3)
        this.exhaustCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-3, 5.2, -1.8),
            new THREE.Vector3(-3, 6.7, -1.0),
            new THREE.Vector3(-4.5, 5.5, -4.5),
            new THREE.Vector3(-4.5, 2.6, -4.5),
            new THREE.Vector3(-4.5, 6.2, -7.5)
        ]);

        const exhPipeGeo = new THREE.TubeGeometry(this.exhaustCurve, 36, 0.34, 16, false);
        const exhPipe = new THREE.Mesh(exhPipeGeo, this.materials.exhaustPipe);
        group.add(exhPipe);
        this.exhaustMeshes.push(exhPipe);

        // Flange Rings along Exhaust Path
        for (let t of [0.25, 0.55, 0.85]) {
            const pt = this.exhaustCurve.getPointAt(t);
            const flange = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.06, 8, 20), this.materials.darkSteel);
            flange.position.copy(pt);
            group.add(flange);
        }

        const hexVessel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7.5, 32), this.materials.heatExchanger);
        hexVessel.rotation.x = Math.PI / 2;
        hexVessel.position.set(-4.5, 2.6, -4.5);
        hexVessel.castShadow = true;
        group.add(hexVessel);

        for (let z = -7.8; z <= -1.2; z += 0.35) {
            const finPlate = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.04, 8, 32), this.materials.darkSteel);
            finPlate.position.set(-4.5, 2.6, z);
            group.add(finPlate);
        }

        const jacketHexGroup = new THREE.Group();
        jacketHexGroup.position.set(-9, 2.0, -1.5);
        const jFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 1.8), this.materials.heatExchanger);
        jacketHexGroup.add(jFrame);

        for (let z = -0.7; z <= 0.7; z += 0.15) {
            const plate = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.0, 0.05), this.materials.darkSteel);
            plate.position.z = z;
            jacketHexGroup.add(plate);
        }
        group.add(jacketHexGroup);

        this.registerInteractive(exhPipe, "Exhaust Gas Recovery Plumbing", "Insulated high-temperature exhaust piping routing 480°C gas through turbocharger into thermal recovery exchanger.");
        return group;
    }

    // --- 6. FLUID CIRCUIT PLUMBING (GAS & COOLANT TUBE GEOMETRIES) ---
    createFluidPlumbing() {
        const group = new THREE.Group();
        group.name = "Fluid Circuit Plumbing";

        // A. Fuel Gas Supply Line (Yellow Pipe + Pressure Regulator Valve)
        this.gasCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-11, 0.6, 3.8),
            new THREE.Vector3(-8, 0.6, 3.8),
            new THREE.Vector3(-6, 3.5, 2.8),
            new THREE.Vector3(-3, 6.7, 0.85)
        ]);

        const gasPipeGeo = new THREE.TubeGeometry(this.gasCurve, 32, 0.16, 16, false);
        const gasPipeMesh = new THREE.Mesh(gasPipeGeo, this.materials.gasPipeMaterial);
        group.add(gasPipeMesh);

        // Gas Valve / Pressure Regulator Assembly
        const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 16), this.materials.darkSteel);
        valveBody.position.set(-8, 1.2, 3.8);
        group.add(valveBody);

        const valveHandwheel = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 8, 16), this.materials.gasPipeMaterial);
        valveHandwheel.rotation.x = Math.PI / 2;
        valveHandwheel.position.set(-8, 1.6, 3.8);
        group.add(valveHandwheel);

        // B. Jacket Water Coolant Loop Hose
        this.coolantCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-2, 2.0, -1.9),
            new THREE.Vector3(-5.5, 2.0, -2.4),
            new THREE.Vector3(-9, 2.0, -1.5),
            new THREE.Vector3(-5.5, 1.2, -2.4),
            new THREE.Vector3(-1, 1.2, -1.9)
        ], true); // Closed loop

        const coolantPipeGeo = new THREE.TubeGeometry(this.coolantCurve, 40, 0.15, 16, false);
        const coolantPipeMesh = new THREE.Mesh(coolantPipeGeo, this.materials.coolantHoseMaterial);
        group.add(coolantPipeMesh);

        this.registerInteractive(gasPipeMesh, "Fuel Gas Supply Line", "Yellow industrial gas piping delivering natural gas/biogas through a pressure regulator to the engine fuel mixer.");
        this.registerInteractive(coolantPipeMesh, "Jacket Water Cooling Plumbing", "Closed-loop dark rubber coolant hoses circulating 90°C engine jacket water to the thermal plate heat exchanger.");

        return group;
    }

    // --- 7. STANDALONE CONTROL CABINET & ELECTRICAL CABLE CONDUIT ---
    createStandaloneControlCabinet() {
        const group = new THREE.Group();
        group.name = "Standalone Control Cabinet";

        // Enclosure Body (~2.4m tall scale)
        const cabBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 6.2, 2.2), this.materials.cabinetBodyMaterial);
        cabBody.position.y = 3.1;
        cabBody.castShadow = true;
        group.add(cabBody);

        // Green Accent Side Trims
        const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 6.2, 2.22), this.materials.cabinetAccentMaterial);
        leftTrim.position.set(-1.21, 3.1, 0);
        group.add(leftTrim);

        const rightTrim = leftTrim.clone();
        rightTrim.position.x = 1.21;
        group.add(rightTrim);

        // Recessed Front Door Panel
        const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.8, 0.08), this.materials.cabinetBodyMaterial);
        door.position.set(0, 3.1, 1.11);
        group.add(door);

        // Vertical Door Handle Bar
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 12), this.materials.boltMetal);
        handle.position.set(0.85, 3.0, 1.18);
        group.add(handle);

        // HMI Touchscreen Screen Display Panel
        this.cabinetScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), this.materials.cabinetScreenMaterial);
        this.cabinetScreenMesh.position.set(-0.2, 4.5, 1.16);
        group.add(this.cabinetScreenMesh);

        // Status Indicator Warning Lamp
        this.cabinetIndicatorLight = new THREE.PointLight(0x00f2fe, 1.5, 4);
        this.cabinetIndicatorLight.position.set(0.7, 5.3, 1.2);
        group.add(this.cabinetIndicatorLight);

        // Heavy Electrical Cable Conduit connecting cabinet to generator terminal box
        const conduitCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(14.5, 5.8, -4.5),
            new THREE.Vector3(12.0, 6.5, -2.5),
            new THREE.Vector3(9.0, 5.5, 0.0)
        ]);

        const conduitGeo = new THREE.TubeGeometry(conduitCurve, 28, 0.18, 12, false);
        const conduitMesh = new THREE.Mesh(conduitGeo, this.materials.conduitMaterial);
        this.scene.add(conduitMesh);

        this.registerInteractive(cabBody, "DIA.NE Master Control Cabinet", "Standalone electrical control cabinet housing DIA.NE engine management unit, automatic grid synchronizer, and high-voltage protection relays.");
        this.registerInteractive(conduitMesh, "Electrical Cable Conduit", "Heavy flexible electrical conduit bundle transferring high-voltage power signals from generator junction box to master control panel.");

        return group;
    }

    buildParticleSystems() {
        // A. Gas Intake Flow Particles (traveling along gasCurve)
        const gasCount = 60;
        const gasGeo = new THREE.BufferGeometry();
        const gasPos = new Float32Array(gasCount * 3);
        gasGeo.setAttribute('position', new THREE.BufferAttribute(gasPos, 3));
        const gasMat = new THREE.PointsMaterial({ color: 0x00f2fe, size: 0.28, transparent: true, opacity: 0.9 });
        this.intakeParticles = new THREE.Points(gasGeo, gasMat);
        this.scene.add(this.intakeParticles);

        // B. Exhaust Gas Particles (traveling along exhaustCurve)
        const exhCount = 80;
        const exhGeo = new THREE.BufferGeometry();
        const exhPos = new Float32Array(exhCount * 3);
        exhGeo.setAttribute('position', new THREE.BufferAttribute(exhPos, 3));
        const exhMat = new THREE.PointsMaterial({ color: 0xff5500, size: 0.35, transparent: true, opacity: 0.9 });
        this.exhaustParticles = new THREE.Points(exhGeo, exhMat);
        this.scene.add(this.exhaustParticles);

        // C. Coolant Loop Particles (traveling along coolantCurve)
        const coolCount = 60;
        const coolGeo = new THREE.BufferGeometry();
        const coolPos = new Float32Array(coolCount * 3);
        coolGeo.setAttribute('position', new THREE.BufferAttribute(coolPos, 3));
        const coolMat = new THREE.PointsMaterial({ color: 0xff3344, size: 0.25, transparent: true, opacity: 0.85 });
        this.coolantParticles = new THREE.Points(coolGeo, coolMat);
        this.scene.add(this.coolantParticles);
    }

    registerInteractive(mesh, name, desc) {
        mesh.userData = { name, desc };
        this.interactiveObjects.push(mesh);
    }

    setCutawayView(enabled) {
        this.cutawayEnabled = enabled;
        const newMat = enabled ? this.materials.glassCutaway : this.materials.cylinderOpaque;
        this.cylinderGlassSleeves.forEach(s => s.material = newMat);
    }

    setParticlesEnabled(enabled) {
        this.particlesEnabled = enabled;
        if (this.intakeParticles) this.intakeParticles.visible = enabled;
        if (this.exhaustParticles) this.exhaustParticles.visible = enabled;
        if (this.coolantParticles) this.coolantParticles.visible = enabled;
    }

    setCameraPreset(name) {
        const preset = this.cameraPresets[name];
        if (!preset || !this.camera) return;

        if (!this.controls) {
            this.camera.position.copy(preset.pos);
            return;
        }

        const startPos = this.camera.position.clone();
        const startTarget = this.controls.target.clone();
        let progress = 0;

        const animateCam = () => {
            progress += 0.04;
            if (progress <= 1.0) {
                this.camera.position.lerpVectors(startPos, preset.pos, progress);
                this.controls.target.lerpVectors(startTarget, preset.target, progress);
                this.controls.update();
                requestAnimationFrame(animateCam);
            }
        };
        animateCam();
    }

    onPointerMove(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.interactiveObjects);

        if (intersects.length > 0) {
            const hit = intersects[0].object;
            if (this.hoveredObject !== hit) {
                this.hoveredObject = hit;
                document.body.style.cursor = 'pointer';
                if (this.onComponentHover) this.onComponentHover(hit.userData, event);
            }
        } else {
            if (this.hoveredObject) {
                this.hoveredObject = null;
                document.body.style.cursor = 'default';
                if (this.onComponentHover) this.onComponentHover(null, event);
            }
        }
    }

    onPointerClick(event) {
        if (this.hoveredObject && this.onComponentClick) {
            this.onComponentClick(this.hoveredObject.userData);
        }
    }

    onWindowResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    // Main Smooth 60 FPS Render & Animation Loop
    update(sim) {
        const rpm = sim.rpm;
        const loadRatio = sim.currentLoad / 100.0;

        // Dynamic Cabinet Status Lamp & Screen Glow
        const isRunning = (sim.state === 'RUNNING' || sim.state === 'CRANKING' || sim.state === 'SYNCHRONIZING');
        if (this.cabinetScreenMesh && this.cabinetScreenMesh.material) {
            this.cabinetScreenMesh.material.emissiveIntensity = isRunning ? 0.9 : 0.15;
        }
        if (this.cabinetIndicatorLight) {
            this.cabinetIndicatorLight.intensity = isRunning ? 2.5 : 0;
            this.cabinetIndicatorLight.color.setHex(sim.state === 'CRANKING' ? 0xffb700 : 0x00f2fe);
        }

        // Dynamic Exhaust Heat Glow Intensity
        this.exhaustMeshes.forEach(mesh => {
            if (mesh.material && mesh.material.emissive) {
                mesh.material.emissiveIntensity = (sim.state === 'RUNNING') ? 0.25 + loadRatio * 0.75 : 0.05;
            }
        });

        // Rotate Crankshaft & Generator Rotor
        if (rpm > 0) {
            const deltaAngle = (rpm / 60) * (Math.PI * 2) * (1 / 60);
            this.crankAngle += deltaAngle;

            if (this.crankshaft) this.crankshaft.rotation.x = this.crankAngle;
            if (this.generatorRotor) this.generatorRotor.rotation.x = this.crankAngle;

            // Turbocharger Impeller spins rapidly
            if (this.turboCompressorWheel) {
                this.turboCompressorWheel.rotation.x += deltaAngle * 7 * (0.2 + loadRatio * 0.8);
            }

            // Animate Pistons & Spark Plug Ignition Flashes
            this.pistons.forEach((p, index) => {
                const strokeAngle = this.crankAngle + p.phaseAngle;
                const pistonY = (p.cylHeight / 2) + Math.sin(strokeAngle) * 0.65;
                p.piston.position.y = pistonY;
                p.conRod.position.y = pistonY / 2;

                const spark = this.sparkLights[index];
                if (spark) {
                    const isTDC = Math.sin(strokeAngle) > 0.90;
                    spark.intensity = (isTDC && sim.state === 'RUNNING') ? 4.0 * (0.3 + loadRatio * 0.7) : 0;
                }
            });

            // Animate Fluid Flow Particles along Plumbing Curves
            if (this.particlesEnabled) {
                const speed = 0.15 * (0.4 + loadRatio);

                // Gas Stream Particles
                if (this.intakeParticles && this.gasCurve) {
                    this.particleTimes.gas = (this.particleTimes.gas + speed * 0.01) % 1.0;
                    const pos = this.intakeParticles.geometry.attributes.position.array;
                    const count = pos.length / 3;
                    for (let i = 0; i < count; i++) {
                        const t = (this.particleTimes.gas + (i / count)) % 1.0;
                        const pt = this.gasCurve.getPointAt(t);
                        pos[i * 3] = pt.x;
                        pos[i * 3 + 1] = pt.y;
                        pos[i * 3 + 2] = pt.z;
                    }
                    this.intakeParticles.geometry.attributes.position.needsUpdate = true;
                }

                // Exhaust Stream Particles
                if (this.exhaustParticles && this.exhaustCurve) {
                    this.particleTimes.exhaust = (this.particleTimes.exhaust + speed * 0.012) % 1.0;
                    const pos = this.exhaustParticles.geometry.attributes.position.array;
                    const count = pos.length / 3;
                    for (let i = 0; i < count; i++) {
                        const t = (this.particleTimes.exhaust + (i / count)) % 1.0;
                        const pt = this.exhaustCurve.getPointAt(t);
                        pos[i * 3] = pt.x;
                        pos[i * 3 + 1] = pt.y;
                        pos[i * 3 + 2] = pt.z;
                    }
                    this.exhaustParticles.geometry.attributes.position.needsUpdate = true;
                }

                // Coolant Loop Particles
                if (this.coolantParticles && this.coolantCurve) {
                    this.particleTimes.coolant = (this.particleTimes.coolant + speed * 0.008) % 1.0;
                    const pos = this.coolantParticles.geometry.attributes.position.array;
                    const count = pos.length / 3;
                    for (let i = 0; i < count; i++) {
                        const t = (this.particleTimes.coolant + (i / count)) % 1.0;
                        const pt = this.coolantCurve.getPointAt(t);
                        pos[i * 3] = pt.x;
                        pos[i * 3 + 1] = pt.y;
                        pos[i * 3 + 2] = pt.z;
                    }
                    this.coolantParticles.geometry.attributes.position.needsUpdate = true;
                }
            }
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }
}
