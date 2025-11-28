// src/main.js

import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js';
import { SyncEngine } from './core/SyncEngine.js';
import { downloadLRC } from './utils/exporters.js';

// =========================================
// 1. INISIALISASI CORE
// =========================================
const audioManager = new AudioManager('#waveform-container');
const lyricsManager = new LyricsManager('#lyrics-container');
const syncEngine = new SyncEngine(audioManager, lyricsManager);

// =========================================
// 2. DOM ELEMENTS
// =========================================
const uploadAudio = document.getElementById('audio-upload');
const uploadLyrics = document.getElementById('lyrics-upload');
const btnPlay = document.getElementById('btn-play-pause');
const btnSplit = document.getElementById('btn-split');
const btnDownload = document.getElementById('btn-download');
const btnReset = document.getElementById('btn-reset'); // Tombol Reset Baru

// Controls
const zoomSlider = document.getElementById('zoom-slider');
const speedSelect = document.getElementById('speed-select');

// =========================================
// 3. EVENT LISTENERS
// =========================================

// A. Uploads
uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) audioManager.loadAudioFile(file);
});

uploadLyrics.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => lyricsManager.loadLyricsFromText(event.target.result);
        reader.readAsText(file);
    }
});

// B. Playback & Split
btnPlay.addEventListener('click', () => {
    audioManager.playPause();
    btnPlay.blur(); 
});

btnSplit.addEventListener('click', () => {
    syncEngine.split();
    btnSplit.blur();
});

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault(); 
        syncEngine.split();
    }
});

// C. Download
btnDownload.addEventListener('click', () => {
    const currentLyrics = lyricsManager.lyrics;
    if (!currentLyrics || currentLyrics.length === 0) {
        alert("Belum ada lirik!");
        return;
    }
    downloadLRC(currentLyrics, 'karaoke-result.lrc');
});

// D. Zoom & Speed
zoomSlider.addEventListener('input', (e) => {
    audioManager.setZoom(e.target.value);
});

speedSelect.addEventListener('change', (e) => {
    audioManager.setPlaybackSpeed(e.target.value);
    speedSelect.blur();
});

// =========================================
// 4. LOGIKA KOREKSI (BARU)
// =========================================

// A. Tombol RESET ALL
if (btnReset) {
    btnReset.addEventListener('click', () => {
        if (confirm('Yakin ingin mereset semua marking?')) {
            audioManager.clearAllRegions();
            lyricsManager.resetAllLyrics();
            syncEngine.currentIndex = -1; 
            btnReset.blur();
        }
    });
}

// B. Tombol HAPUS PER BARIS (X)
lyricsManager.onDelete((id) => {
    // 1. Hapus kotak di waveform
    audioManager.removeRegion(id);
    // 2. Kosongkan waktu di list lirik
    lyricsManager.resetLyricTime(id);
});


// =========================================
// 5. SYNC LOGIC (WAVEFORM -> LYRICS)
// =========================================
audioManager.onRegionChange((id, start, end) => {
    lyricsManager.updateLyricById(id, start, end);
});

// Debugging
window.app = { audioManager, lyricsManager, syncEngine };
console.log('App Ready: v1.2 (Correction Features Added)');