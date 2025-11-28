// src/core/AudioManager.js
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js'; 
import { WAVEFORM_CONFIG, REGION_CONFIG } from '../config/constants.js';

export class AudioManager {
    constructor(containerSelector) {
        this.containerSelector = containerSelector;
        this.wavesurfer = null;
        this.regions = null;
        this.init();
    }

    init() {
        const container = document.querySelector(this.containerSelector);
        if(!container) return; 

        // Setup Wavesurfer
        this.wavesurfer = WaveSurfer.create({
            container: container,
            ...WAVEFORM_CONFIG,
            plugins: [
                RegionsPlugin.create()
            ]
        });

        this.regions = this.wavesurfer.plugins[0];

        this.wavesurfer.on('ready', () => console.log('Waveform Siap!'));
        this.wavesurfer.on('error', (e) => console.error('Error:', e));
    }

    // --- BASIC CONTROLS ---

    loadAudioFile(file) {
        const url = URL.createObjectURL(file);
        this.wavesurfer.load(url);
    }

    playPause() {
        if(this.wavesurfer) this.wavesurfer.playPause();
    }

    getCurrentTime() {
        return this.wavesurfer ? this.wavesurfer.getCurrentTime() : 0;
    }

    // --- ADVANCED CONTROLS (Zoom, Speed, Seek) ---

    setZoom(value) {
        if (this.wavesurfer) this.wavesurfer.zoom(Number(value));
    }

    setPlaybackSpeed(rate) {
        if (this.wavesurfer) this.wavesurfer.setPlaybackRate(Number(rate));
    }

    seekToTime(seconds) {
        if (this.wavesurfer) this.wavesurfer.setTime(seconds);
    }

    // --- REALTIME LISTENER (BARU) ---

    /**
     * Melaporkan waktu secara realtime saat audio diputar
     * Callback dipanggil berkali-kali setiap detik saat play
     */
    onTimeUpdate(callback) {
        if (!this.wavesurfer) return;
        this.wavesurfer.on('timeupdate', (currentTime) => {
            callback(currentTime);
        });
    }

    // --- REGION MANAGEMENT ---

    addRegion(start, end, id) {
        if (!this.regions) return;
        this.regions.addRegion({
            id: id,
            start: start,
            end: end,
            ...REGION_CONFIG 
        });
    }

    onRegionChange(callback) {
        if (!this.regions) return;
        this.regions.on('region-updated', (region) => {
            callback(region.id, region.start, region.end);
        });
    }

    removeRegion(id) {
        if (!this.regions) return;
        const region = this.regions.getRegions().find(r => r.id === id);
        if (region) region.remove();
    }

    clearAllRegions() {
        if (!this.regions) return;
        this.regions.clearRegions();
    }
}