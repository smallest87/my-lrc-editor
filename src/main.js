// src/main.js

import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js';
import { SyncEngine } from './core/SyncEngine.js';
import { HistoryManager } from './core/HistoryManager.js'; // <--- IMPORT BARU
import { downloadLRC } from './utils/exporters.js';

// =========================================
// 1. INISIALISASI
// =========================================
const audioManager = new AudioManager('#waveform-container');
const lyricsManager = new LyricsManager('#lyrics-container');
const syncEngine = new SyncEngine(audioManager, lyricsManager);

// Inisialisasi History Manager (BARU)
const historyManager = new HistoryManager(lyricsManager, audioManager);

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
const btnOffsetMinus = document.getElementById('btn-offset-minus');
const btnOffsetPlus = document.getElementById('btn-offset-plus');

// =========================================
// 3. EVENT LISTENERS
// =========================================

// A. Upload Audio
uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        audioManager.loadAudioFile(file);
        setTimeout(() => {
            const saved = lyricsManager.lyrics;
            if (saved.length > 0) {
                audioManager.clearAllRegions(); 
                saved.forEach(l => {
                    if (l.startTime !== null) audioManager.addRegion(l.startTime, l.endTime, l.id);
                });
            }
        }, 500);
    }
});

// B. Upload Lyrics
uploadLyrics.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            historyManager.pushState(); // Rekam sebelum ditimpa lirik baru
            lyricsManager.loadLyricsFromText(event.target.result);
            lyricsManager.saveToStorage();
        };
        reader.readAsText(file);
    }
});

// C. Playback Controls
btnPlay.addEventListener('click', () => { 
    audioManager.playPause(); 
    btnPlay.blur(); 
});

// D. Split Actions (+ HISTORY)
btnSplit.addEventListener('click', () => { 
    historyManager.pushState(); // <--- REKAM
    syncEngine.split(); 
    btnSplit.blur(); 
    lyricsManager.saveToStorage(); 
});

document.addEventListener('keydown', (e) => {
    // 1. Shortcut Spasi (Split)
    if (e.code === 'Space') { 
        e.preventDefault(); 
        historyManager.pushState(); // <--- REKAM
        syncEngine.split(); 
        lyricsManager.saveToStorage(); 
    }

    // 2. Shortcut Undo (Ctrl+Z) & Redo (Ctrl+Y) - BARU!
    if (e.ctrlKey || e.metaKey) {
        if (e.code === 'KeyZ') {
            e.preventDefault();
            historyManager.undo();
        }
        if (e.code === 'KeyY') {
            e.preventDefault();
            historyManager.redo();
        }
    }
});

// E. Download
btnDownload.addEventListener('click', () => {
    const data = lyricsManager.lyrics;
    if (!data || data.length === 0) return alert("Belum ada lirik!");
    downloadLRC(data, 'karaoke-result.lrc');
});

// F. View Controls
zoomSlider.addEventListener('input', (e) => audioManager.setZoom(e.target.value));
speedSelect.addEventListener('change', (e) => { 
    audioManager.setPlaybackSpeed(e.target.value); 
    speedSelect.blur(); 
});


// =========================================
// 4. LOGIKA EDITING (+ HISTORY)
// =========================================

// Reset All
if (btnReset) {
    btnReset.addEventListener('click', () => {
        if (confirm('Reset semua marking?')) {
            historyManager.pushState(); // <--- REKAM
            audioManager.clearAllRegions();
            lyricsManager.resetAllLyrics();
            syncEngine.currentIndex = -1; 
            localStorage.removeItem('lrc_project_data');
            btnReset.blur();
        }
    });
}

// Global Offset Logic
function applyGlobalOffset(offset) {
    if (confirm(`Geser semua waktu ${offset > 0 ? 'MAJU' : 'MUNDUR'} ${Math.abs(offset)}s?`)) {
        historyManager.pushState(); // <--- REKAM
        lyricsManager.shiftAllLyrics(offset);
        audioManager.shiftAllRegions(offset);
        lyricsManager.saveToStorage();
    }
}
if (btnOffsetMinus) btnOffsetMinus.addEventListener('click', () => { applyGlobalOffset(-0.5); btnOffsetMinus.blur(); });
if (btnOffsetPlus) btnOffsetPlus.addEventListener('click', () => { applyGlobalOffset(0.5); btnOffsetPlus.blur(); });

// Callback: Delete Per Baris
lyricsManager.onDelete((id) => {
    historyManager.pushState(); // <--- REKAM
    audioManager.removeRegion(id);
    lyricsManager.resetLyricTime(id);
    lyricsManager.saveToStorage();
});

// Callback: Navigasi
lyricsManager.onLyricClick((time) => audioManager.seekToTime(time));

// Callback: Manual Input
lyricsManager.onManualChange((id, s, e) => {
    historyManager.pushState(); // <--- REKAM
    lyricsManager.updateLyricById(id, s, e);
    audioManager.updateRegion(id, s, e);
    lyricsManager.saveToStorage();
});

// =========================================
// 5. SYNC LOGIC
// =========================================

// Edit Waveform (Drag/Resize)
audioManager.onRegionChange((id, s, e) => {
    historyManager.pushState(); // <--- REKAM
    lyricsManager.updateLyricById(id, s, e);
    lyricsManager.saveToStorage();
});

// Preview Karaoke
audioManager.onTimeUpdate((time) => {
    const idx = lyricsManager.getIndexAtTime(time);
    if (idx !== -1 && idx !== lyricsManager.activeIndex) {
        lyricsManager.activeIndex = idx;
        lyricsManager.highlightActiveLine(idx);
    }
});

// =========================================
// 6. STARTUP CHECK
// =========================================
if (lyricsManager.loadFromStorage()) {
    console.log("Sesi dikembalikan dari penyimpanan lokal.");
}

// Debugging
window.app = { audioManager, lyricsManager, syncEngine, historyManager };
console.log('App Ready: v2.0 (Undo/Redo Enabled)');