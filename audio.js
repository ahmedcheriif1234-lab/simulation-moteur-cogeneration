/* --------------------------------------------------------------------------
   WEB AUDIO API SOUND ENGINE FOR CHP ENGINE SIMULATOR
   -------------------------------------------------------------------------- */

class CHPAudioEngine {
    constructor() {
        this.ctx = null;
        this.isMuted = true;
        this.initialized = false;

        // Sound Nodes
        this.masterGain = null;
        
        // Engine Rumble
        this.engineOsc1 = null;
        this.engineOsc2 = null;
        this.engineGain = null;
        
        // Turbocharger Whistle
        this.turboOsc = null;
        this.turboGain = null;

        // Generator Electrical Hum
        this.genOsc = null;
        this.genGain = null;
    }

    init() {
        if (this.initialized) return;

        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();

            // Master Gain Node
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0; // muted by default
            this.masterGain.connect(this.ctx.destination);

            // 1. Engine Rumble Oscillators (Low frequency saw/triangle)
            this.engineOsc1 = this.ctx.createOscillator();
            this.engineOsc1.type = 'sawtooth';
            this.engineOsc1.frequency.value = 25; // 25Hz ~ 1500 RPM / 60 * 2-stroke pulse

            this.engineOsc2 = this.ctx.createOscillator();
            this.engineOsc2.type = 'triangle';
            this.engineOsc2.frequency.value = 50;

            this.engineGain = this.ctx.createGain();
            this.engineGain.gain.value = 0.15;

            // Lowpass filter for deep diesel engine thud
            const engineFilter = this.ctx.createBiquadFilter();
            engineFilter.type = 'lowpass';
            engineFilter.frequency.value = 220;

            this.engineOsc1.connect(engineFilter);
            this.engineOsc2.connect(engineFilter);
            engineFilter.connect(this.engineGain);
            this.engineGain.connect(this.masterGain);

            // 2. Turbocharger Whistle (High sine wave)
            this.turboOsc = this.ctx.createOscillator();
            this.turboOsc.type = 'sine';
            this.turboOsc.frequency.value = 1200;

            this.turboGain = this.ctx.createGain();
            this.turboGain.gain.value = 0; // inactive until loaded

            this.turboOsc.connect(this.turboGain);
            this.turboGain.connect(this.masterGain);

            // 3. Generator Electrical Hum (50Hz / 100Hz harmonics)
            this.genOsc = this.ctx.createOscillator();
            this.genOsc.type = 'sine';
            this.genOsc.frequency.value = 100; // 100Hz 2nd harmonic of 50Hz AC

            this.genGain = this.ctx.createGain();
            this.genGain.gain.value = 0;

            this.genOsc.connect(this.genGain);
            this.genGain.connect(this.masterGain);

            // Start Oscillators
            this.engineOsc1.start();
            this.engineOsc2.start();
            this.turboOsc.start();
            this.genOsc.start();

            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported or blocked by browser policy:', e);
        }
    }

    toggleMute() {
        if (!this.initialized) {
            this.init();
        }

        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        this.isMuted = !this.isMuted;

        if (this.masterGain) {
            this.masterGain.gain.setTargetAtTime(
                this.isMuted ? 0 : 0.35, 
                this.ctx.currentTime, 
                0.1
            );
        }

        return this.isMuted;
    }

    update(sim) {
        if (!this.initialized || !this.ctx || this.isMuted) return;

        const rpmRatio = sim.rpm / sim.ratedRpm;
        const loadRatio = sim.currentLoad / 100.0;

        const now = this.ctx.currentTime;

        // 1. Engine Pitch & Volume
        if (sim.rpm > 10) {
            const baseFreq = Math.max(12, (sim.rpm / 60) * 2); // combustion frequency
            this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.1);
            this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2, now, 0.1);
            
            // Engine volume scales with load torque
            const engVol = 0.1 + loadRatio * 0.25;
            this.engineGain.gain.setTargetAtTime(engVol, now, 0.1);
        } else {
            this.engineGain.gain.setTargetAtTime(0, now, 0.1);
        }

        // 2. Turbocharger Spool Whistle
        if (sim.state === 'RUNNING' && sim.rpm > 1000) {
            const turboFreq = 800 + Math.pow(loadRatio, 1.5) * 2400; // 800Hz up to 3200Hz
            const turboVol = Math.pow(loadRatio, 2) * 0.08;
            
            this.turboOsc.frequency.setTargetAtTime(turboFreq, now, 0.15);
            this.turboGain.gain.setTargetAtTime(turboVol, now, 0.2);
        } else {
            this.turboGain.gain.setTargetAtTime(0, now, 0.15);
        }

        // 3. Generator Hum
        if (sim.state === 'RUNNING' || sim.state === 'SYNCHRONIZING') {
            const genVol = 0.02 + (sim.electricalKw / sim.ratedElectricalKw) * 0.06;
            this.genGain.gain.setTargetAtTime(genVol, now, 0.1);
        } else {
            this.genGain.gain.setTargetAtTime(0, now, 0.1);
        }
    }
}

const audioEngine = new CHPAudioEngine();
