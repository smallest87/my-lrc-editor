// src/core/AudioManager.js

// Import ini akan diterjemahkan oleh browser ke URL CDN yang ada di index.html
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
        // Hapus elemen lama jika ada (untuk safety)
        const container = document.querySelector(this.containerSelector);
        if(!container) return; 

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

    loadAudioFile(file) {
        const url = URL.createObjectURL(file);
        this.wavesurfer.load(url);
    }

    playPause() {
        if(this.wavesurfer) this.wavesurfer.playPause();
    }
    
    // Fungsi Split/Add Region akan kita pakai nanti
    addRegion(start, end) {
        this.regions.addRegion({
            start: start,
            end: end,
            ...REGION_CONFIG
        });
    }
}