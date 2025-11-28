// src/main.js
import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js'; // <--- Import Baru

// Inisialisasi Core
const audioManager = new AudioManager('#waveform-container');
const lyricsManager = new LyricsManager('#lyrics-container'); // <--- Instance Baru

// DOM Elements
const uploadAudio = document.getElementById('audio-upload');
const uploadLyrics = document.getElementById('lyrics-upload'); // <--- Element Baru
const btnPlay = document.getElementById('btn-play-pause');

// --- Event Listeners ---

// 1. Upload Audio
uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) audioManager.loadAudioFile(file);
});

// 2. Upload Lirik (Logika FileReader ada di sini)
uploadLyrics.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        
        // Saat file selesai dibaca...
        reader.onload = (event) => {
            const textContent = event.target.result;
            // Kirim teks ke LyricsManager
            lyricsManager.loadLyricsFromText(textContent);
        };
        
        // Mulai baca sebagai teks biasa
        reader.readAsText(file);
    }
});

// 3. Play/Pause
btnPlay.addEventListener('click', () => {
    audioManager.playPause();
});

// Debugging
window.app = { audioManager, lyricsManager };