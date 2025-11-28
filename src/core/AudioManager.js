// src/core/AudioManager.js
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js'; 
// Import REGION_PALETTE yang baru
import { WAVEFORM_CONFIG, REGION_CONFIG, REGION_PALETTE } from '../config/constants.js';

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

    /**
     * Listener waktu realtime (untuk Preview Karaoke)
     */
    onTimeUpdate(callback) {
        if (!this.wavesurfer) return;
        this.wavesurfer.on('timeupdate', (currentTime) => callback(currentTime));
    }

    /**
     * Listener Interaksi User (Klik/Geser Waveform manual)
     * Digunakan untuk Auto-Resync SyncEngine
     */
    onSeek(callback) {
        if (!this.wavesurfer) return;
        this.wavesurfer.on('interaction', (newTime) => {
            const time = this.getCurrentTime();
            callback(time);
        });
    }

    // --- REGION MANAGEMENT ---

    /**
     * Menambahkan region dengan warna selang-seling
     */
    addRegion(start, end, id) {
        if (!this.regions) return;
        
        // LOGIKA PEWARNAAN DINAMIS
        // 1. Ambil nomor index dari ID (misal "lyric-5" -> 5)
        const index = parseInt(id.split('-')[1]) || 0;

        // 2. Pilih warna berdasarkan Ganjil/Genap (Modulo)
        const dynamicColor = REGION_PALETTE[index % REGION_PALETTE.length];

        this.regions.addRegion({
            id: id,
            start: start,
            end: end,
            color: dynamicColor, // Set warna di sini
            ...REGION_CONFIG 
        });
    }

    onRegionChange(callback) {
        if (!this.regions) return;
        this.regions.on('region-updated', (region) => {
            callback(region.id, region.start, region.end);
        });
    }

    updateRegion(id, newStart, newEnd) {
        if (!this.regions) return;
        const region = this.regions.getRegions().find(r => r.id === id);
        if (region) {
            region.setOptions({
                start: newStart,
                end: newEnd
            });
        }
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

    /**
     * Menggeser semua region sekaligus (Global Offset)
     */
    shiftAllRegions(offset) {
        if (!this.regions) return;
        this.regions.getRegions().forEach(region => {
            const newStart = Math.max(0, region.start + offset);
            const newEnd = Math.max(0, region.end + offset);
            
            region.setOptions({
                start: newStart,
                end: newEnd
            });
        });
    }
}