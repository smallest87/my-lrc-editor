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

        // 1. Setup Wavesurfer + Plugin Region
        this.wavesurfer = WaveSurfer.create({
            container: container,
            ...WAVEFORM_CONFIG,
            plugins: [
                RegionsPlugin.create()
            ]
        });

        this.regions = this.wavesurfer.plugins[0];

        // Event listener debugging
        this.wavesurfer.on('ready', () => console.log('Waveform Siap!'));
        this.wavesurfer.on('error', (e) => console.error('Error:', e));
    }

    // --- FUNGSI LOAD & PLAY ---
    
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

    // --- FUNGSI MANIPULASI REGION ---

    // Menambahkan region secara programatik (saat tombol Split ditekan)
    addRegion(start, end, id) {
        if (!this.regions) return;
        
        this.regions.addRegion({
            id: id,          // ID ini menghubungkan region dengan baris lirik
            start: start,
            end: end,
            ...REGION_CONFIG 
        });
    }

    // --- FITUR BARU: LISTENER PERUBAHAN ---
    
    /**
     * Mendaftarkan callback yang akan dipanggil saat user menggeser/resize region
     * @param {Function} callback - Menerima (id, newStart, newEnd)
     */
    onRegionChange(callback) {
        if (!this.regions) return;

        // Event bawaan plugin Regions saat user selesai drag/resize
        this.regions.on('region-updated', (region) => {
            console.log(`Region ${region.id} digeser.`);
            callback(region.id, region.start, region.end);
        });
    }
}