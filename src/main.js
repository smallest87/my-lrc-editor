// src/main.js

import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js';
import { SyncEngine } from './core/SyncEngine.js';

// =========================================
// 1. INISIALISASI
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
    btnPlay.blur(); // Hapus fokus agar spasi tidak menekan tombol ini
});

// D. Tombol Split (Klik Mouse)
btnSplit.addEventListener('click', () => {
    syncEngine.split();
    btnSplit.blur();
});

// E. Shortcut Spasi (Keyboard)
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault(); // Cegah scroll halaman
        syncEngine.split();
    }
});

// =========================================
// 4. SYNC LOGIC (WAVEFORM -> LYRICS)
// =========================================

// Mendengarkan perubahan saat region digeser/resize di waveform
audioManager.onRegionChange((id, start, end) => {
    // Kirim data baru ke Lyrics Manager
    lyricsManager.updateLyricById(id, start, end);
});

// =========================================
// 5. DEBUGGING
// =========================================
window.app = { audioManager, lyricsManager, syncEngine };
console.log('App Loaded.');