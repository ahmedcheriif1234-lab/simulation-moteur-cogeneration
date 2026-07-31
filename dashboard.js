/* --------------------------------------------------------------------------
   DASHBOARD CONTROLLER - UI BINDINGS & CHART.JS TELEMETRY GRAPH
   -------------------------------------------------------------------------- */

class DashboardController {
    constructor(sim, audio) {
        this.sim = sim;
        this.audio = audio;
        
        // Chart.js instance
        this.chart = null;
        this.chartMaxPoints = 35;
        this.chartTimer = 0;
        
        // DOM Elements Cache
        this.dom = {
            // Status Header
            statusDot: document.querySelector('#status-indicator .status-dot'),
            statusText: document.getElementById('status-text'),
            headFreq: document.getElementById('head-freq'),
            headEff: document.getElementById('head-eff'),
            headCo2: document.getElementById('head-co2'),
            seqBadge: document.getElementById('seq-state-badge'),

            // Buttons & Controls
            btnStart: document.getElementById('btn-start'),
            btnStop: document.getElementById('btn-stop'),
            btnEstop: document.getElementById('btn-estop'),
            sliderLoad: document.getElementById('slider-load'),
            valLoadTarget: document.getElementById('val-load-target'),
            selectFuel: document.getElementById('select-fuel'),
            audioToggle: document.getElementById('audio-toggle'),
            
            // Gauges Readouts
            gaugePelec: document.getElementById('gauge-pelec'),
            barPelec: document.getElementById('bar-pelec'),
            txtElecEff: document.getElementById('txt-elec-eff'),
            
            gaugePtherm: document.getElementById('gauge-ptherm'),
            barPtherm: document.getElementById('bar-ptherm'),
            valHexh: document.getElementById('val-hexh'),
            valHjack: document.getElementById('val-hjack'),

            gaugeRpm: document.getElementById('gauge-rpm'),
            barRpm: document.getElementById('bar-rpm'),

            gaugeEff: document.getElementById('gauge-eff'),
            barEff: document.getElementById('bar-eff'),
            valFuelFlow: document.getElementById('val-fuel-flow'),
            valExhTemp: document.getElementById('val-exh-temp'),

            // Environmental Impact
            impEnergySaved: document.getElementById('imp-energy-saved'),
            impCo2Annual: document.getElementById('imp-co2-annual'),
            impTrees: document.getElementById('imp-trees'),

            // Modal
            infoBtn: document.getElementById('info-btn'),
            infoModal: document.getElementById('info-modal'),
            modalCloseBtn: document.getElementById('modal-close-btn')
        };

        this.init();
    }

    init() {
        // Initialize Chart.js
        this.initChart();

        // Bind Control Inputs
        this.bindEvents();

        // Subscribe to Simulation Engine Updates
        this.sim.onUpdate((s) => this.onSimulationUpdate(s));
    }

    initChart() {
        const ctx = document.getElementById('telemetry-chart').getContext('2d');
        
        const initialLabels = Array.from({ length: 20 }, (_, i) => `${-20 + i}s`);
        const zeroData = Array(20).fill(0);

        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: initialLabels,
                datasets: [
                    {
                        label: 'Electrical Power (kWe)',
                        data: [...zeroData],
                        borderColor: '#00f2fe',
                        backgroundColor: 'rgba(0, 242, 254, 0.08)',
                        borderWidth: 2,
                        tension: 0.3,
                        fill: true,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Thermal Power (kWth)',
                        data: [...zeroData],
                        borderColor: '#ff6b00',
                        backgroundColor: 'rgba(255, 107, 0, 0.08)',
                        borderWidth: 2,
                        tension: 0.3,
                        fill: true,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Efficiency (%)',
                        data: [...zeroData],
                        borderColor: '#00ff88',
                        borderWidth: 2,
                        borderDash: [4, 4],
                        tension: 0.3,
                        fill: false,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#0e1520',
                        borderColor: '#00f2fe',
                        borderWidth: 1,
                        titleFont: { family: 'Orbitron', size: 11 },
                        bodyFont: { family: 'Inter', size: 11 }
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.04)' },
                        ticks: { color: '#8492a6', font: { size: 9 } }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        min: 0,
                        max: 2000,
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#8492a6', font: { size: 9 } }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        min: 0,
                        max: 100,
                        grid: { drawOnChartArea: false },
                        ticks: { color: '#00ff88', font: { size: 9 } }
                    }
                }
            }
        });
    }

    bindEvents() {
        // Start Engine
        this.dom.btnStart.addEventListener('click', () => {
            this.sim.start();
        });

        // Stop Engine
        this.dom.btnStop.addEventListener('click', () => {
            this.sim.stop();
        });

        // Emergency Stop
        this.dom.btnEstop.addEventListener('click', () => {
            this.sim.emergencyStop();
        });

        // Target Load Slider
        this.dom.sliderLoad.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10);
            this.sim.setTargetLoad(val);
            this.dom.valLoadTarget.textContent = `${val}%`;
        });

        // Fuel Selection
        this.dom.selectFuel.addEventListener('change', (e) => {
            this.sim.setFuelType(e.target.value);
        });

        // Audio Toggle Button
        this.dom.audioToggle.addEventListener('click', () => {
            const isMuted = this.audio.toggleMute();
            const icon = this.dom.audioToggle.querySelector('i');
            if (isMuted) {
                icon.className = 'fa-solid fa-volume-xmark';
                this.dom.audioToggle.classList.remove('active');
            } else {
                icon.className = 'fa-solid fa-volume-high';
                this.dom.audioToggle.classList.add('active');
            }
        });

        // Presets
        document.getElementById('preset-max').addEventListener('click', () => {
            this.dom.sliderLoad.value = 100;
            this.dom.valLoadTarget.textContent = '100%';
            this.sim.setTargetLoad(100);
            this.dom.selectFuel.value = 'ng';
            this.sim.setFuelType('ng');
        });

        document.getElementById('preset-biogas').addEventListener('click', () => {
            this.dom.sliderLoad.value = 85;
            this.dom.valLoadTarget.textContent = '85%';
            this.sim.setTargetLoad(85);
            this.dom.selectFuel.value = 'biogas';
            this.sim.setFuelType('biogas');
        });

        document.getElementById('preset-part').addEventListener('click', () => {
            this.dom.sliderLoad.value = 50;
            this.dom.valLoadTarget.textContent = '50%';
            this.sim.setTargetLoad(50);
            this.dom.selectFuel.value = 'ng';
            this.sim.setFuelType('ng');
        });

        // Modal Controls
        this.dom.infoBtn.addEventListener('click', () => {
            this.dom.infoModal.classList.remove('hidden');
        });
        this.dom.modalCloseBtn.addEventListener('click', () => {
            this.dom.infoModal.classList.add('hidden');
        });
        this.dom.infoModal.addEventListener('click', (e) => {
            if (e.target === this.dom.infoModal) {
                this.dom.infoModal.classList.add('hidden');
            }
        });
    }

    onSimulationUpdate(s) {
        // 1. Update State Badges & Indicators
        this.dom.seqBadge.textContent = s.state;
        this.dom.statusText.textContent = s.state;
        this.dom.statusDot.className = `status-dot ${s.state.toLowerCase()}`;

        // Enable/Disable Action Buttons
        this.dom.btnStart.disabled = (s.state !== 'STOPPED');
        this.dom.btnStop.disabled = (s.state === 'STOPPED' || s.state === 'COOLDOWN');

        // 2. Header Bar Quick Metrics
        this.dom.headFreq.innerHTML = `${s.frequency.toFixed(2)} <small>Hz</small>`;
        this.dom.headEff.innerHTML = `${s.totalEff.toFixed(1)} <small>%</small>`;
        this.dom.headCo2.innerHTML = `${Math.round(s.co2SavedKgh)} <small>kg/h</small>`;

        // 3. Electrical Gauge Readouts
        this.dom.gaugePelec.innerHTML = `${Math.round(s.electricalKw)} <small>kWe</small>`;
        const elecPct = (s.electricalKw / s.ratedElectricalKw) * 100;
        this.dom.barPelec.style.width = `${elecPct}%`;
        this.dom.txtElecEff.textContent = `η_el: ${s.electricalEff.toFixed(1)}%`;

        // 4. Thermal Gauge Readouts
        this.dom.gaugePtherm.innerHTML = `${Math.round(s.thermalKw)} <small>kWth</small>`;
        const thermPct = (s.thermalKw / s.ratedThermalKw) * 100;
        this.dom.barPtherm.style.width = `${thermPct}%`;
        this.dom.valHexh.textContent = `${Math.round(s.exhaustHeatKw)} kW`;
        this.dom.valHjack.textContent = `${Math.round(s.jacketHeatKw)} kW`;

        // 5. Engine Speed Gauge
        this.dom.gaugeRpm.innerHTML = `${Math.round(s.rpm)} <small>RPM</small>`;
        const rpmPct = (s.rpm / s.ratedRpm) * 100;
        this.dom.barRpm.style.width = `${rpmPct}%`;

        // 6. Efficiency Gauge
        this.dom.gaugeEff.innerHTML = `${s.totalEff.toFixed(1)} <small>%</small>`;
        this.dom.barEff.style.width = `${s.totalEff}%`;
        this.dom.valFuelFlow.textContent = `${Math.round(s.fuelFlowNm3h)} Nm³/h`;
        this.dom.valExhTemp.textContent = `${Math.round(s.exhaustTempC)} °C`;

        // 7. Impact Calculations
        const annualHours = 8000;
        const annualMWhSaved = (s.thermalKw * annualHours) / 1000;
        const annualTonsCo2 = (s.co2SavedKgh * annualHours) / 1000;
        const equivTrees = Math.round(annualTonsCo2 * 45);

        this.dom.impEnergySaved.innerHTML = `${Math.round(annualMWhSaved)} <small>MWh/yr</small>`;
        this.dom.impCo2Annual.innerHTML = `${Math.round(annualTonsCo2)} <small>Tons/yr</small>`;
        this.dom.impTrees.innerHTML = `${equivTrees.toLocaleString()} <small>Trees</small>`;

        // 8. Update Chart (every 500ms)
        this.chartTimer += 0.016;
        if (this.chartTimer > 0.5 && this.chart) {
            this.chartTimer = 0;
            const nowTime = new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });

            this.chart.data.labels.push(nowTime);
            this.chart.data.datasets[0].data.push(Math.round(s.electricalKw));
            this.chart.data.datasets[1].data.push(Math.round(s.thermalKw));
            this.chart.data.datasets[2].data.push(parseFloat(s.totalEff.toFixed(1)));

            if (this.chart.data.labels.length > this.chartMaxPoints) {
                this.chart.data.labels.shift();
                this.chart.data.datasets[0].data.shift();
                this.chart.data.datasets[1].data.shift();
                this.chart.data.datasets[2].data.shift();
            }

            this.chart.update('none'); // silent fast update
        }
    }
}
