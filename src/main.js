// src/main.js

import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js';
import { SyncEngine } from './core/SyncEngine.js';
// Import fungsi export baru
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
const btnDownload = document.getElementById('btn-download'); // Referensi tombol download

// =========================================
// 3. EVENT LISTENERS
// =========================================

// --- A. Upload Audio ---
uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        audioManager.loadAudioFile(file);
        // Reset lirik saat ganti lagu (opsional, tapi disarankan)
        console.log('Audio dimuat.');
    }
});

// --- B. Upload Lirik ---
uploadLyrics.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => lyricsManager.loadLyricsFromText(event.target.result);
        reader.readAsText(file);
    }
});

// --- C. Play/Pause ---
btnPlay.addEventListener('click', () => {
    audioManager.playPause();
    btnPlay.blur(); 
});

// --- D. Tombol Split (Klik Mouse) ---
btnSplit.addEventListener('click', () => {
    syncEngine.split();
    btnSplit.blur();
});

// --- E. Tombol Download LRC (BARU) ---
btnDownload.addEventListener('click', () => {
    // 1. Ambil data lirik saat ini
    const currentLyrics = lyricsManager.lyrics;

    // 2. Cek apakah ada data
    if (!currentLyrics || currentLyrics.length === 0) {
        alert("Belum ada lirik untuk diunduh. Silakan upload teks dan lakukan marking.");
        return;
    }

    // 3. Jalankan fungsi download
    // Nama file output bisa dibuat dinamis nanti, sekarang kita set static dulu
    downloadLRC(currentLyrics, 'karaoke-result.lrc');
});

// --- F. Shortcut Spasi (Keyboard) ---
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault(); 
        syncEngine.split();
    }
});

// =========================================
// 4. SYNC LOGIC (EDIT DUA ARAH)
// =========================================

// Saat region digeser di waveform, update waktu di list lirik
audioManager.onRegionChange((id, start, end) => {
    lyricsManager.updateLyricById(id, start, end);
});

// =========================================
// 5. DEBUGGING
// =========================================
window.app = { audioManager, lyricsManager, syncEngine };
console.log('App Loaded. Ready to Create!');