/* --------------------------------------------------------------------------
   SVG 2D TECHNICAL SCHEMATIC & FLUID LOOP ANIMATOR MODULE
   -------------------------------------------------------------------------- */

class Schematic2DVisualizer {
    constructor(svgId) {
        this.svg = document.getElementById(svgId);
        this.strokePhase = 0;
        this.pistonElem = null;
        this.sparkElem = null;
        this.valvesElems = [];
        this.flowPaths = [];

        this.init();
    }

    init() {
        // Build SVG Technical Schematic Diagram
        this.svg.innerHTML = `
            <defs>
                <!-- Gradients -->
                <linearGradient id="grad-exh" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#ff3300"/>
                    <stop offset="50%" stop-color="#ff8800"/>
                    <stop offset="100%" stop-color="#8899a6"/>
                </linearGradient>
                
                <linearGradient id="grad-hot-water" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#ff4500"/>
                    <stop offset="100%" stop-color="#ff8c00"/>
                </linearGradient>

                <linearGradient id="grad-cool-water" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#0088ff"/>
                    <stop offset="100%" stop-color="#00f2fe"/>
                </linearGradient>

                <linearGradient id="grad-elec" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#00f2fe"/>
                    <stop offset="100%" stop-color="#00ff88"/>
                </linearGradient>

                <!-- Animated Dash Pattern Filters -->
                <pattern id="pat-particles" width="20" height="20" patternUnits="userSpaceOnUse">
                    <circle cx="5" cy="10" r="3" fill="#00f2fe"/>
                </pattern>
            </defs>

            <!-- Background Grid Lines -->
            <g stroke="rgba(255,255,255,0.04)" stroke-width="1">
                <line x1="0" y1="200" x2="1200" y2="200"/>
                <line x1="0" y1="400" x2="1200" y2="400"/>
                <line x1="0" y1="600" x2="1200" y2="600"/>
                <line x1="300" y1="0" x2="300" y2="800"/>
                <line x1="600" y1="0" x2="600" y2="800"/>
                <line x1="900" y1="0" x2="900" y2="800"/>
            </g>

            <!-- 1. Fuel Gas & Air Intake Circuit -->
            <g id="circuit-intake">
                <!-- Gas Pipe -->
                <path d="M 60 120 L 180 120 L 180 240" fill="none" stroke="#00f2fe" stroke-width="6" stroke-dasharray="10,6" id="path-gas"/>
                <rect x="30" y="100" width="60" height="40" rx="6" fill="#0e1724" stroke="#00f2fe" stroke-width="2"/>
                <text x="60" y="124" fill="#00f2fe" font-size="11" font-weight="bold" text-anchor="middle">GAS INLET</text>

                <!-- Air Filter Box -->
                <rect x="140" y="240" width="80" height="70" rx="8" fill="#141e2e" stroke="#8492a6" stroke-width="2"/>
                <text x="180" y="280" fill="#fff" font-size="11" text-anchor="middle">Air Filter</text>

                <!-- Air/Gas Mixer Pipe to Turbo -->
                <path d="M 220 275 L 340 275" fill="none" stroke="#00f2fe" stroke-width="8" id="path-intake-mix"/>
            </g>

            <!-- 2. Turbocharger Unit -->
            <g id="unit-turbo" transform="translate(340, 230)">
                <rect x="0" y="0" width="100" height="90" rx="10" fill="#121820" stroke="#00875a" stroke-width="3"/>
                <text x="50" y="35" fill="#00b377" font-size="12" font-weight="bold" text-anchor="middle">TURBO</text>
                <circle cx="50" cy="55" r="18" fill="none" stroke="#00f2fe" stroke-width="3" stroke-dasharray="8,4" id="sch-turbo-wheel"/>
            </g>

            <!-- Compressed Air Pipe to Cylinder -->
            <path d="M 440 275 L 520 275 L 520 340" fill="none" stroke="#00f2fe" stroke-width="8" id="path-intercooler"/>

            <!-- 3. Engine Cylinder Cutaway -->
            <g id="unit-engine-cylinder" transform="translate(450, 340)">
                <!-- Outer Cylinder Wall -->
                <rect x="20" y="0" width="140" height="220" fill="rgba(0,135,90,0.15)" stroke="#00875a" stroke-width="4" rx="4"/>
                <text x="90" y="-12" fill="#fff" font-size="13" font-weight="bold" text-anchor="middle">Combustion Chamber</text>

                <!-- Valves -->
                <rect x="40" y="0" width="12" height="25" fill="#8492a6" id="sch-valve-in"/>
                <rect x="120" y="0" width="12" height="25" fill="#8492a6" id="sch-valve-ex"/>

                <!-- Spark Plug -->
                <polygon points="90,0 84,20 96,20" fill="#ffcc00"/>
                <circle cx="90" cy="24" r="6" fill="#ff0000" opacity="0" id="sch-spark-glow"/>

                <!-- Piston -->
                <g id="sch-piston-group" transform="translate(25, 90)">
                    <rect x="0" y="0" width="130" height="50" rx="6" fill="url(#grad-elec)" stroke="#fff" stroke-width="2"/>
                    <rect x="55" y="50" width="20" height="90" fill="#8492a6"/>
                    <text x="65" y="30" fill="#000" font-size="11" font-weight="bold" text-anchor="middle">PISTON</text>
                </g>

                <!-- Crankshaft Rotation Circle -->
                <circle cx="90" cy="220" r="40" fill="none" stroke="#00875a" stroke-width="2" stroke-dasharray="6,4"/>
                <line x1="90" y1="220" x2="115" y2="245" stroke="#00f2fe" stroke-width="4" id="sch-crank-arm"/>
            </g>

            <!-- 4. Exhaust Gas System -->
            <g id="circuit-exhaust">
                <!-- Hot Exhaust Pipe out of Cylinder to Turbo & Exchanger -->
                <path d="M 610 340 L 610 240 L 760 240 L 760 340" fill="none" stroke="url(#grad-exh)" stroke-width="10" id="path-exh-gas"/>
                
                <!-- Exhaust Heat Exchanger Shell -->
                <rect x="700" y="340" width="120" height="180" rx="12" fill="#121820" stroke="#ff6b00" stroke-width="3"/>
                <text x="760" y="370" fill="#ff6b00" font-size="12" font-weight="bold" text-anchor="middle">EXHAUST HEAT</text>
                <text x="760" y="388" fill="#ff8800" font-size="11" text-anchor="middle">EXCHANGER</text>

                <!-- Exchanger Internal Tube Bundle -->
                <line x1="720" y1="410" x2="800" y2="410" stroke="#ff6b00" stroke-width="3" stroke-dasharray="4,4"/>
                <line x1="720" y1="430" x2="800" y2="430" stroke="#ff6b00" stroke-width="3" stroke-dasharray="4,4"/>
                <line x1="720" y1="450" x2="800" y2="450" stroke="#ff6b00" stroke-width="3" stroke-dasharray="4,4"/>

                <!-- Exhaust Stack Out -->
                <path d="M 760 520 L 760 620 L 700 620" fill="none" stroke="#556677" stroke-width="8"/>
                <text x="660" y="624" fill="#8492a6" font-size="11">Exhaust Stack (120°C)</text>
            </g>

            <!-- 5. Jacket Cooling Water Hydronic Loop -->
            <g id="circuit-water-jacket">
                <!-- Hot Water Out to Thermal Loop -->
                <path d="M 590 400 L 700 400" fill="none" stroke="url(#grad-hot-water)" stroke-width="6" stroke-dasharray="8,4"/>
                
                <!-- District Heating Loop Out -->
                <path d="M 820 400 L 940 400 L 940 560 L 520 560 L 520 500" fill="none" stroke="url(#grad-hot-water)" stroke-width="6" stroke-dasharray="10,5" id="path-thermal-loop"/>
                <rect x="880" y="530" width="120" height="45" rx="6" fill="#141e2e" stroke="#ff6b00" stroke-width="2"/>
                <text x="940" y="558" fill="#ff6b00" font-size="11" font-weight="bold" text-anchor="middle">HOT WATER CONSUMER</text>
            </g>

            <!-- 6. Generator & Grid Power Connection -->
            <g id="circuit-electrical" transform="translate(900, 240)">
                <!-- Alternator Stator -->
                <rect x="0" y="0" width="160" height="180" rx="14" fill="#0e1724" stroke="#00f2fe" stroke-width="3"/>
                <text x="80" y="35" fill="#00f2fe" font-size="13" font-weight="bold" text-anchor="middle">SYNCHRONOUS</text>
                <text x="80" y="55" fill="#00f2fe" font-size="13" font-weight="bold" text-anchor="middle">GENERATOR</text>

                <!-- Spinning Copper Rotor -->
                <circle cx="80" cy="110" r="42" fill="none" stroke="#d97736" stroke-width="8" id="sch-gen-rotor"/>

                <!-- Grid Busbar Line Out -->
                <path d="M 80 180 L 80 280 L 220 280" fill="none" stroke="url(#grad-elec)" stroke-width="8" stroke-dasharray="12,6" id="path-grid-elec"/>
                
                <!-- Circuit Breaker Switch -->
                <rect x="50" y="240" width="60" height="30" rx="4" fill="#00875a" id="sch-breaker"/>
                <text x="80" y="260" fill="#fff" font-size="10" font-weight="bold" text-anchor="middle">50.0 Hz</text>

                <text x="210" y="265" fill="#00ff88" font-size="12" font-weight="bold">GRID BUSBAR</text>
            </g>
        `;

        this.pistonElem = document.getElementById('sch-piston-group');
        this.sparkElem = document.getElementById('sch-spark-glow');
    }

    update(sim) {
        if (sim.rpm > 0) {
            this.strokePhase += (sim.rpm / 60) * (Math.PI * 2) * (1 / 60);

            // 1. Move 2D Piston
            const pistonY = 70 + Math.sin(this.strokePhase) * 45;
            if (this.pistonElem) {
                this.pistonElem.setAttribute('transform', `translate(25, ${pistonY})`);
            }

            // 2. Flash Spark Glow on Top Dead Center
            if (this.sparkElem) {
                const isTDC = Math.sin(this.strokePhase) > 0.90;
                this.sparkElem.setAttribute('opacity', (isTDC && sim.state === 'RUNNING') ? '1' : '0');
            }

            // 3. Rotate 2D Turbo Wheel & Generator Rotor
            const turboWheel = document.getElementById('sch-turbo-wheel');
            if (turboWheel) {
                turboWheel.style.transformOrigin = '50px 55px';
                turboWheel.style.transform = `rotate(${this.strokePhase * 4}rad)`;
            }

            const genRotor = document.getElementById('sch-gen-rotor');
            if (genRotor) {
                genRotor.style.transformOrigin = '80px 110px';
                genRotor.style.transform = `rotate(${this.strokePhase}rad)`;
            }
        }
    }
}
