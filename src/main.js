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

// Elemen Baru (Zoom & Speed)
const zoomSlider = document.getElementById('zoom-slider');
const speedSelect = document.getElementById('speed-select');

// =========================================
// 3. EVENT LISTENERS
// =========================================

// A. Upload Audio
uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) audioManager.loadAudioFile(file);
});

// B. Upload Lirik
uploadLyrics.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => lyricsManager.loadLyricsFromText(event.target.result);
        reader.readAsText(file);
    }
});

// C. Play/Pause
btnPlay.addEventListener('click', () => {
    audioManager.playPause();
    btnPlay.blur(); 
});

// D. Tombol Split (Mouse)
btnSplit.addEventListener('click', () => {
    syncEngine.split();
    btnSplit.blur();
});

// E. Shortcut Spasi (Keyboard)
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault(); 
        syncEngine.split();
    }
});

// F. Download
btnDownload.addEventListener('click', () => {
    const currentLyrics = lyricsManager.lyrics;
    if (!currentLyrics || currentLyrics.length === 0) {
        alert("Belum ada lirik!");
        return;
    }
    downloadLRC(currentLyrics, 'result.lrc');
});

// --- FITUR BARU: ZOOM & SPEED ---

// G. Zoom Slider
zoomSlider.addEventListener('input', (e) => {
    const value = e.target.value;
    audioManager.setZoom(value);
});

// H. Speed Dropdown
speedSelect.addEventListener('change', (e) => {
    const rate = e.target.value;
    audioManager.setPlaybackSpeed(rate);
    // PENTING: Buang fokus agar Spasi tidak mengganti speed
    speedSelect.blur();
});


// =========================================
// 4. SYNC LOGIC (EDIT DUA ARAH)
// =========================================
audioManager.onRegionChange((id, start, end) => {
    lyricsManager.updateLyricById(id, start, end);
});

// =========================================
// 5. DEBUGGING
// =========================================
window.app = { audioManager, lyricsManager, syncEngine };
console.log('App Loaded (v1.1 - With Zoom & Speed)');