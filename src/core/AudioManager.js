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

    // --- ADVANCED CONTROLS (Zoom & Speed) ---

    setZoom(value) {
        if (this.wavesurfer) {
            this.wavesurfer.zoom(Number(value));
        }
    }

    setPlaybackSpeed(rate) {
        if (this.wavesurfer) {
            this.wavesurfer.setPlaybackRate(Number(rate));
        }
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

    /**
     * BARU: Menghapus region tertentu berdasarkan ID
     */
    removeRegion(id) {
        if (!this.regions) return;
        
        // Cari region di dalam daftar region plugin
        const region = this.regions.getRegions().find(r => r.id === id);
        if (region) {
            region.remove();
            console.log(`Region ${id} dihapus.`);
        }
    }

    /**
     * BARU: Menghapus SEMUA region (Reset Total)
     */
    clearAllRegions() {
        if (!this.regions) return;
        this.regions.clearRegions();
        console.log("Semua region dibersihkan.");
    }
}