// src/core/AudioManager.js
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js'; 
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

        this.wavesurfer = WaveSurfer.create({
            container: container,
            ...WAVEFORM_CONFIG,
            plugins: [ RegionsPlugin.create() ]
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

    // --- ADVANCED CONTROLS ---
    setZoom(value) {
        if (this.wavesurfer) this.wavesurfer.zoom(Number(value));
    }

    setPlaybackSpeed(rate) {
        if (this.wavesurfer) this.wavesurfer.setPlaybackRate(Number(rate));
    }

    seekToTime(seconds) {
        if (this.wavesurfer) this.wavesurfer.setTime(seconds);
    }

    onTimeUpdate(callback) {
        if (!this.wavesurfer) return;
        this.wavesurfer.on('timeupdate', (currentTime) => callback(currentTime));
    }

    onSeek(callback) {
        if (!this.wavesurfer) return;
        this.wavesurfer.on('interaction', (newTime) => {
            const time = this.getCurrentTime();
            callback(time);
        });
    }

    // --- REGION MANAGEMENT ---
    addRegion(start, end, id) {
        if (!this.regions) return;
        
        const index = parseInt(id.split('-')[1]) || 0;
        const dynamicColor = REGION_PALETTE[index % REGION_PALETTE.length];

        this.regions.addRegion({
            id: id, start: start, end: end, color: dynamicColor, ...REGION_CONFIG 
        });
    }

    /**
     * UPDATE: Menambahkan Logika MAGNET (Snapping) + Anti-Overlap
     */
    onRegionChange(callback) {
        if (!this.regions) return;
        
        // Toleransi magnet (detik). Jika jarak < 0.15s, akan nempel otomatis.
        const SNAP_TOLERANCE = 0.15; 

        this.regions.on('region-updated', (region) => {
            
            // 1. Ambil semua region, urutkan
            const allRegions = this.regions.getRegions().sort((a, b) => a.start - b.start);
            const index = allRegions.findIndex(r => r.id === region.id);

            // 2. LOGIKA MAGNET KIRI (Start)
            if (index > 0) {
                const prevRegion = allRegions[index - 1];
                
                // Hitung jarak antara Start saya dengan End tetangga kiri
                const gap = region.start - prevRegion.end;

                // Jika jaraknya sangat dekat (kurang dari toleransi) ATAU sudah overlap (negatif)
                if (gap < SNAP_TOLERANCE) {
                    // SNAP! Tempelkan Start ke End tetangga
                    region.setOptions({ start: prevRegion.end });
                    
                    // Safety: Jangan sampai durasi jadi negatif
                    if (region.end < region.start) region.setOptions({ end: region.start + 0.1 });
                }
            }

            // 3. LOGIKA MAGNET KANAN (End)
            if (index < allRegions.length - 1) {
                const nextRegion = allRegions[index + 1];
                
                // Hitung jarak antara Start tetangga kanan dengan End saya
                const gap = nextRegion.start - region.end;

                // Jika jarak sangat dekat ATAU overlap
                if (gap < SNAP_TOLERANCE) {
                    // SNAP! Tempelkan End ke Start tetangga
                    region.setOptions({ end: nextRegion.start });
                    
                    // Safety
                    if (region.start > region.end) region.setOptions({ start: region.end - 0.1 });
                }
            }

            // 4. Kirim hasil akhir ke Main
            callback(region.id, region.start, region.end);
        });
    }

    updateRegion(id, newStart, newEnd) {
        if (!this.regions) return;
        const region = this.regions.getRegions().find(r => r.id === id);
        if (region) {
            region.setOptions({ start: newStart, end: newEnd });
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

    shiftAllRegions(offset) {
        if (!this.regions) return;
        this.regions.getRegions().forEach(region => {
            const newStart = Math.max(0, region.start + offset);
            const newEnd = Math.max(0, region.end + offset);
            region.setOptions({ start: newStart, end: newEnd });
        });
    }
}