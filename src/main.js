// src/main.js

import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js';
import { SyncEngine } from './core/SyncEngine.js';
import { downloadLRC } from './utils/exporters.js';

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
const btnDownload = document.getElementById('btn-download');
const btnReset = document.getElementById('btn-reset');

const zoomSlider = document.getElementById('zoom-slider');
const speedSelect = document.getElementById('speed-select');

// =========================================
// 3. EVENT LISTENERS
// =========================================

// A. Upload Audio (+ RESTORE REGION LOGIC)
uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        audioManager.loadAudioFile(file);
        
        // Trik: Tunggu waveform siap, lalu gambar ulang region dari data yang tersimpan
        setTimeout(() => {
            const savedLyrics = lyricsManager.lyrics;
            if (savedLyrics.length > 0) {
                console.log("Menggambar ulang region dari data tersimpan...");
                audioManager.clearAllRegions(); 
                
                savedLyrics.forEach(lyric => {
                    if (lyric.startTime !== null && lyric.endTime !== null) {
                        audioManager.addRegion(lyric.startTime, lyric.endTime, lyric.id);
                    }
                });
            }
        }, 500); // Delay 500ms
    }
});

// B. Upload Lyrics (+ AUTO SAVE)
uploadLyrics.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            lyricsManager.loadLyricsFromText(event.target.result);
            lyricsManager.saveToStorage(); // Save
        };
        reader.readAsText(file);
    }
});

// C. Playback & Split (+ AUTO SAVE)
btnPlay.addEventListener('click', () => {
    audioManager.playPause();
    btnPlay.blur(); 
});

btnSplit.addEventListener('click', () => {
    syncEngine.split();
    btnSplit.blur();
    lyricsManager.saveToStorage(); // Save
});

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault(); 
        syncEngine.split();
        lyricsManager.saveToStorage(); // Save
    }
});

// D. Download
btnDownload.addEventListener('click', () => {
    const currentLyrics = lyricsManager.lyrics;
    if (!currentLyrics || currentLyrics.length === 0) {
        alert("Belum ada lirik!");
        return;
    }
    downloadLRC(currentLyrics, 'karaoke-result.lrc');
});

// E. Zoom & Speed
zoomSlider.addEventListener('input', (e) => audioManager.setZoom(e.target.value));
speedSelect.addEventListener('change', (e) => {
    audioManager.setPlaybackSpeed(e.target.value);
    speedSelect.blur();
});

// =========================================
// 4. LOGIKA KOREKSI & NAVIGASI
// =========================================

// Reset (+ CLEAR STORAGE)
if (btnReset) {
    btnReset.addEventListener('click', () => {
        if (confirm('Yakin ingin mereset semua marking?')) {
            audioManager.clearAllRegions();
            lyricsManager.resetAllLyrics();
            syncEngine.currentIndex = -1; 
            localStorage.removeItem('lrc_project_data'); // Clear Storage
            btnReset.blur();
        }
    });
}

// Hapus Baris (+ AUTO SAVE)
lyricsManager.onDelete((id) => {
    audioManager.removeRegion(id);
    lyricsManager.resetLyricTime(id);
    lyricsManager.saveToStorage(); // Save
});

// Navigasi
lyricsManager.onLyricClick((time) => {
    audioManager.seekToTime(time);
});


// =========================================
// 5. SYNC LOGIC & PREVIEW
// =========================================

// A. Edit Region (+ AUTO SAVE)
audioManager.onRegionChange((id, start, end) => {
    lyricsManager.updateLyricById(id, start, end);
    lyricsManager.saveToStorage(); // Save
});

// B. Preview Karaoke
audioManager.onTimeUpdate((currentTime) => {
    const index = lyricsManager.getIndexAtTime(currentTime);
    if (index !== -1 && index !== lyricsManager.activeIndex) {
        lyricsManager.activeIndex = index;
        lyricsManager.highlightActiveLine(index);
    }
});


// =========================================
// 6. STARTUP CHECK
// =========================================
// Cek apakah ada data sesi sebelumnya saat aplikasi dibuka
if (lyricsManager.loadFromStorage()) {
    console.log("Sesi dikembalikan.");
    // Opsional: Alert agar user sadar
    // alert("Sesi terakhir dikembalikan! Silakan unggah file AUDIO untuk melanjutkan.");
}

// Debugging
window.app = { audioManager, lyricsManager, syncEngine };
console.log('App Ready: v1.5 (Auto-Save Enabled)');