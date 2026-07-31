/* --------------------------------------------------------------------------
   MAIN ENTRY POINT - CHP JENBACHER APPLICATION CONTROLLER
   -------------------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Visualizers & Controllers
    const engine3D = new Engine3DVisualizer('three-canvas-container');
    const schematic2D = new Schematic2DVisualizer('schematic-svg');
    const dashboard = new DashboardController(simulator, audioEngine);

    // 2. View Mode Toggle Controls (3D vs 2D Cutaway)
    const btnView3D = document.getElementById('btn-view-3d');
    const btnView2D = document.getElementById('btn-view-2d');
    const container3D = document.getElementById('three-canvas-container');
    const container2D = document.getElementById('schematic-container');
    const cameraPresetsBar = document.getElementById('camera-presets');

    btnView3D.addEventListener('click', () => {
        btnView3D.classList.add('active');
        btnView2D.classList.remove('active');
        container3D.classList.add('active');
        container2D.classList.remove('active');
        cameraPresetsBar.style.display = 'flex';
    });

    btnView2D.addEventListener('click', () => {
        btnView2D.classList.add('active');
        btnView3D.classList.remove('active');
        container2D.classList.add('active');
        container3D.classList.remove('active');
        cameraPresetsBar.style.display = 'none';
    });

    // 3. Camera Preset Buttons
    const camButtons = document.querySelectorAll('.cam-btn');
    camButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            camButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const presetName = btn.getAttribute('data-cam');
            engine3D.setCameraPreset(presetName);
        });
    });

    // 4. Viewport Feature Toggles
    const chkCutaway = document.getElementById('chk-cutaway');
    chkCutaway.addEventListener('change', (e) => {
        engine3D.setCutawayView(e.target.checked);
    });

    const chkParticles = document.getElementById('chk-particles');
    chkParticles.addEventListener('change', (e) => {
        engine3D.setParticlesEnabled(e.target.checked);
    });

    // 5. 3D Hover Component Tooltip Callouts
    const tooltip = document.getElementById('component-tooltip');
    const tooltipTitle = document.getElementById('tooltip-title');
    const tooltipDesc = document.getElementById('tooltip-desc');

    engine3D.onComponentHover = (data, event) => {
        if (data) {
            tooltipTitle.textContent = data.name;
            tooltipDesc.textContent = data.desc;
            tooltip.classList.remove('hidden');
            
            // Position near cursor
            const rect = container3D.getBoundingClientRect();
            let x = event.clientX - rect.left + 15;
            let y = event.clientY - rect.top + 15;

            // Keep within viewport bounds
            if (x + 280 > rect.width) x = rect.width - 290;
            if (y + 160 > rect.height) y = rect.height - 170;

            tooltip.style.left = `${x}px`;
            tooltip.style.top = `${y}px`;
        } else {
            tooltip.classList.add('hidden');
        }
    };

    // 6. Main Simulation Loop (~60 FPS)
    let lastTime = performance.now();

    function frameLoop(now) {
        const dt = Math.min(0.1, (now - lastTime) / 1000.0); // delta time in seconds
        lastTime = now;

        // Step Physics Engine
        simulator.update(dt);

        // Update Visualizers
        engine3D.update(simulator);
        schematic2D.update(simulator);

        // Update Sound Engine
        audioEngine.update(simulator);

        requestAnimationFrame(frameLoop);
    }

    // Start Simulation Loop
    requestAnimationFrame(frameLoop);
});
