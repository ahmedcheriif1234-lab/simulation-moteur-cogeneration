/* --------------------------------------------------------------------------
   JENBACHER CHP SIMULATION ENGINE - THERMODYNAMIC & DYNAMICS MODEL
   -------------------------------------------------------------------------- */

class CHPSimulator {
    constructor() {
        // Operational States
        this.state = 'STOPPED'; // 'STOPPED', 'CRANKING', 'IGNITION', 'SYNCHRONIZING', 'RUNNING', 'COOLDOWN'
        
        // Control Inputs
        this.targetLoad = 75; // 0 to 100 %
        this.fuelType = 'ng'; // 'ng', 'biogas', 'syngas'
        
        // Dynamic State Variables
        this.currentLoad = 0;   // Actual interpolated load %
        this.rpm = 0;           // Current engine speed RPM
        this.targetRpm = 0;     // Target RPM
        this.frequency = 0;     // Grid frequency Hz
        
        // Physical Constant & Fuel Specifications
        this.fuelSpecs = {
            'ng': { name: 'Natural Gas', lhv: 10.0, co2Factor: 2.0 },     // kWh / Nm3, kg CO2 / Nm3
            'biogas': { name: 'Biogas (CH4 60%)', lhv: 6.0, co2Factor: 0.1 }, // Renewable carbon offset!
            'syngas': { name: 'Syngas', lhv: 4.16, co2Factor: 1.2 }
        };

        // Equipment Ratings (GE Jenbacher J420 1.5 MWe Class)
        this.ratedElectricalKw = 1500; // kWe
        this.ratedThermalKw = 1600;    // kWth
        this.ratedRpm = 1500;          // 50 Hz 4-pole synchronous speed
        
        // Live Calculated Outputs
        this.electricalKw = 0;
        this.thermalKw = 0;
        this.exhaustHeatKw = 0;
        this.jacketHeatKw = 0;
        this.electricalEff = 0; // %
        this.thermalEff = 0;    // %
        this.totalEff = 0;      // %
        this.fuelFlowNm3h = 0;  // Nm3 / h
        this.exhaustTempC = 20; // °C
        this.co2SavedKgh = 0;   // kg CO2 / h
        
        // Sequence Timers
        this.stateTimer = 0;
        
        // Callbacks for UI updates
        this.onUpdateCallbacks = [];
    }

    // Subscribe listener
    onUpdate(callback) {
        this.onUpdateCallbacks.push(callback);
    }

    // Setters
    setTargetLoad(val) {
        this.targetLoad = Math.max(0, Math.min(100, val));
    }

    setFuelType(type) {
        if (this.fuelSpecs[type]) {
            this.fuelType = type;
        }
    }

    // State Machine Controls
    start() {
        if (this.state === 'STOPPED') {
            this.state = 'CRANKING';
            this.stateTimer = 0;
        }
    }

    stop() {
        if (this.state === 'RUNNING' || this.state === 'SYNCHRONIZING' || this.state === 'IGNITION') {
            this.state = 'COOLDOWN';
            this.stateTimer = 0;
        }
    }

    emergencyStop() {
        this.state = 'STOPPED';
        this.currentLoad = 0;
        this.rpm = 0;
        this.frequency = 0;
        this.calculateMetrics(0);
    }

    // Simulation Tick (called ~60 FPS with dt in seconds)
    update(dt) {
        this.stateTimer += dt;

        // State Machine Flow
        switch (this.state) {
            case 'STOPPED':
                this.targetRpm = 0;
                this.currentLoad = 0;
                break;

            case 'CRANKING':
                // Starter motor cranks engine from 0 to 400 RPM over 3.5s
                this.targetRpm = 400;
                if (this.stateTimer > 3.5) {
                    this.state = 'IGNITION';
                    this.stateTimer = 0;
                }
                break;

            case 'IGNITION':
                // Fuel ignites, ramps up to idle speed (1500 RPM) over 3s
                this.targetRpm = this.ratedRpm;
                if (this.stateTimer > 3.0) {
                    this.state = 'SYNCHRONIZING';
                    this.stateTimer = 0;
                }
                break;

            case 'SYNCHRONIZING':
                // Generator syncs phase & frequency to grid 50Hz over 2s
                this.targetRpm = this.ratedRpm;
                if (this.stateTimer > 2.0) {
                    this.state = 'RUNNING';
                    this.stateTimer = 0;
                }
                break;

            case 'RUNNING':
                this.targetRpm = this.ratedRpm;
                // Smoothly ramp actual load toward target load
                const loadDiff = this.targetLoad - this.currentLoad;
                this.currentLoad += loadDiff * Math.min(1.0, dt * 1.5);
                break;

            case 'COOLDOWN':
                // Ramp load to 0%, run idle for 4s then stop
                this.currentLoad += (0 - this.currentLoad) * Math.min(1.0, dt * 2.0);
                if (this.currentLoad < 1.0) {
                    this.targetRpm = 0;
                    if (this.rpm < 50) {
                        this.state = 'STOPPED';
                        this.stateTimer = 0;
                    }
                }
                break;
        }

        // Smoothly interpolate RPM
        const rpmDiff = this.targetRpm - this.rpm;
        this.rpm += rpmDiff * Math.min(1.0, dt * 3.0);
        this.frequency = (this.rpm / this.ratedRpm) * 50.0;

        // Perform Thermodynamic physics calculations
        this.calculateMetrics(dt);

        // Notify UI listeners
        this.onUpdateCallbacks.forEach(cb => cb(this));
    }

    // Core CHP Physics Calculations
    calculateMetrics(dt) {
        const loadRatio = Math.max(0, this.currentLoad / 100.0);
        const rpmRatio = Math.max(0, this.rpm / this.ratedRpm);

        if (this.rpm < 100 || this.state === 'STOPPED' || this.state === 'CRANKING') {
            this.electricalKw = 0;
            this.thermalKw = 0;
            this.exhaustHeatKw = 0;
            this.jacketHeatKw = 0;
            this.electricalEff = 0;
            this.thermalEff = 0;
            this.totalEff = 0;
            this.fuelFlowNm3h = 0;
            this.exhaustTempC = 20 + (this.rpm / 400) * 35;
            this.co2SavedKgh = 0;
            return;
        }

        // 1. Electrical Efficiency Curve: peak ~44.5% at 100% load
        // Part load efficiency drops slightly
        if (loadRatio > 0.05) {
            this.electricalEff = 44.5 * (1.0 - 0.20 * Math.pow(1.0 - loadRatio, 1.8));
            // Slight penalty during ignition/un-synchronized phase
            if (this.state !== 'RUNNING') this.electricalEff *= 0.2;
        } else {
            this.electricalEff = 0;
        }

        // 2. Thermal Efficiency Curve: peak ~45.5% at 100% load
        if (loadRatio > 0.05) {
            this.thermalEff = 45.5 * (1.0 - 0.10 * Math.pow(1.0 - loadRatio, 1.4));
        } else {
            this.thermalEff = 15.0 * rpmRatio; // Idle engine jacket heat loss
        }

        // 3. Electrical Power Output (kWe)
        this.electricalKw = (this.state === 'RUNNING') 
            ? this.ratedElectricalKw * loadRatio * (this.rpm / this.ratedRpm)
            : 0;

        // 4. Fuel Input & Consumption Calculation
        const currentFuel = this.fuelSpecs[this.fuelType];
        let fuelEnergyKw = 0;
        if (this.electricalKw > 0 && this.electricalEff > 0) {
            fuelEnergyKw = this.electricalKw / (this.electricalEff / 100.0);
        } else if (this.rpm > 100) {
            fuelEnergyKw = 350 * rpmRatio; // Idle fuel consumption ~350 kW fuel input
        }

        // Nm3/h = (Fuel Energy kW) / (LHV kWh/Nm3)
        this.fuelFlowNm3h = fuelEnergyKw / currentFuel.lhv;

        // 5. Thermal Power Output (kWth)
        if (loadRatio > 0.05 && this.state === 'RUNNING') {
            this.thermalKw = fuelEnergyKw * (this.thermalEff / 100.0);
        } else {
            this.thermalKw = fuelEnergyKw * 0.25; // Standby idle heat
        }

        // Thermal Recovery Split: ~45% Jacket Cooling Water + ~55% Exhaust Gas Heat Exchanger
        this.jacketHeatKw = this.thermalKw * 0.44;
        this.exhaustHeatKw = this.thermalKw * 0.56;

        // 6. Total CHP Combined Efficiency (%)
        if (fuelEnergyKw > 0) {
            this.totalEff = ((this.electricalKw + this.thermalKw) / fuelEnergyKw) * 100.0;
        } else {
            this.totalEff = 0;
        }

        // 7. Exhaust Gas Temperature (°C)
        // Ambient 20°C up to 520°C at 100% load pre-heat exchanger
        this.exhaustTempC = 20 + rpmRatio * (160 + 340 * Math.pow(loadRatio, 0.75));

        // 8. Carbon Offset / CO2 Avoided Calculation
        // Baseline: Grid Electricity (0.420 kg CO2/kWh) + Gas Boiler Thermal (0.235 kg CO2/kWh)
        const baselineCo2Kgh = (this.electricalKw * 0.420) + (this.thermalKw * 0.235);
        const chpCo2Kgh = this.fuelFlowNm3h * currentFuel.co2Factor;
        this.co2SavedKgh = Math.max(0, baselineCo2Kgh - chpCo2Kgh);
    }
}

// Global simulation instance
const simulator = new CHPSimulator();
