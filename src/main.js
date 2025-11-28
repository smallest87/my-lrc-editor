// src/main.js
import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js';
import { SyncEngine } from './core/SyncEngine.js';
import { HistoryManager } from './core/HistoryManager.js';
import { WordSyncEditor } from './core/WordSyncEditor.js';
import { downloadLRC } from './utils/exporters.js';

// 1. INISIALISASI
const audioManager = new AudioManager('#waveform-container');
const lyricsManager = new LyricsManager('#lyrics-container');
const syncEngine = new SyncEngine(audioManager, lyricsManager);
const historyManager = new HistoryManager(lyricsManager, audioManager);

// Init Editor Modal (Focus Mode)
const wordSyncEditor = new WordSyncEditor('#word-editor-modal', audioManager, lyricsManager);

// Variabel Global file audio mentah
let rawAudioFile = null; 

// 2. DOM ELEMENTS
const uploadAudio = document.getElementById('audio-upload');
const uploadLyrics = document.getElementById('lyrics-upload');
const btnPlay = document.getElementById('btn-play-pause');
const btnDownload = document.getElementById('btn-download');
const btnReset = document.getElementById('btn-reset');
const zoomSlider = document.getElementById('zoom-slider');
const speedSelect = document.getElementById('speed-select');
const btnOffsetMinus = document.getElementById('btn-offset-minus');
const btnOffsetPlus = document.getElementById('btn-offset-plus');

// Marking Buttons
const btnMarkIn = document.getElementById('btn-mark-in');
const btnMarkOut = document.getElementById('btn-mark-out');


// 3. EVENT LISTENERS

// --- A. Uploads ---

uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        rawAudioFile = file; 
        audioManager.loadAudioFile(file);
        
        // Restore Regions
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

uploadLyrics.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            historyManager.pushState();
            lyricsManager.loadLyricsFromText(event.target.result);
            lyricsManager.saveToStorage();
        };
        reader.readAsText(file);
    }
});

// --- B. Click Actions ---

btnPlay.addEventListener('click', () => { 
    audioManager.playPause(); 
    btnPlay.blur(); 
});

// Helper Marking Wrappers
const doMarkIn = () => {
    historyManager.pushState();
    syncEngine.markIn(); 
    lyricsManager.saveToStorage();
};

const doMarkOut = () => {
    historyManager.pushState();
    syncEngine.markOut(); 
    lyricsManager.saveToStorage();
};

if (btnMarkIn) btnMarkIn.addEventListener('click', () => { doMarkIn(); btnMarkIn.blur(); });
if (btnMarkOut) btnMarkOut.addEventListener('click', () => { doMarkOut(); btnMarkOut.blur(); });

btnDownload.addEventListener('click', () => {
    const data = lyricsManager.lyrics;
    if (!data || data.length === 0) return alert("Belum ada lirik!");
    downloadLRC(data, 'karaoke-result.lrc');
});


// --- C. KEYBOARD SHORTCUTS (DENGAN SECURITY CHECK) ---
document.addEventListener('keydown', (e) => {
    // 1. SAFETY CHECK INPUT: Abaikan jika mengetik di input manual
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    // 2. SAFETY CHECK MODAL (PENTING!):
    // Jika Modal Word Editor sedang terbuka, STOP proses di sini.
    // Jangan biarkan shortcut utama (Spasi/I/O) bocor.
    const wordModal = document.getElementById('word-editor-modal');
    if (wordModal && wordModal.style.display !== 'none') {
        return; 
    }

    // --- Shortcut Utama ---

    // Spasi: Play/Pause
    if (e.code === 'Space') {
        e.preventDefault(); 
        audioManager.playPause();
    }

    // Huruf 'i': Mark IN
    if (e.code === 'KeyI' || e.key === 'i') {
        doMarkIn();
    }

    // Huruf 'o': Mark OUT (Gap)
    if (e.code === 'KeyO' || e.key === 'o') {
        doMarkOut();
    }

    // Ctrl+S: Download
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
        e.preventDefault();
        const data = lyricsManager.lyrics;
        if (!data || data.length === 0) return alert("Belum ada lirik!");
        downloadLRC(data, 'karaoke-result.lrc');
    }

    // Undo / Redo
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault(); historyManager.undo();
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
        e.preventDefault(); historyManager.redo();
    }
});


// --- D. Controls (Zoom, Speed, Offset) ---
zoomSlider.addEventListener('input', (e) => audioManager.setZoom(e.target.value));
speedSelect.addEventListener('change', (e) => { 
    audioManager.setPlaybackSpeed(e.target.value); 
    speedSelect.blur(); 
});

if (btnReset) {
    btnReset.addEventListener('click', () => {
        if (confirm('Reset semua marking?')) {
            historyManager.pushState();
            audioManager.clearAllRegions();
            lyricsManager.resetAllLyrics();
            syncEngine.currentIndex = -1; 
            localStorage.removeItem('lrc_project_data');
            btnReset.blur();
        }
    });
}

function applyGlobalOffset(offset) {
    if (confirm(`Geser semua waktu ${offset > 0 ? 'MAJU' : 'MUNDUR'} ${Math.abs(offset)}s?`)) {
        historyManager.pushState();
        lyricsManager.shiftAllLyrics(offset);
        audioManager.shiftAllRegions(offset);
        lyricsManager.saveToStorage();
    }
}
if (btnOffsetMinus) btnOffsetMinus.addEventListener('click', () => { applyGlobalOffset(-0.5); btnOffsetMinus.blur(); });
if (btnOffsetPlus) btnOffsetPlus.addEventListener('click', () => { applyGlobalOffset(0.5); btnOffsetPlus.blur(); });


// 4. CALLBACKS & WIRING

// Focus Mode Trigger (Double Click)
const lyricsContainer = document.getElementById('lyrics-container');
lyricsContainer.addEventListener('dblclick', (e) => {
    const item = e.target.closest('.lyric-item');
    if (item) {
        const index = parseInt(item.dataset.index);
        if (rawAudioFile) {
            historyManager.pushState(); 
            wordSyncEditor.open(index, rawAudioFile);
        } else {
            alert("Mohon upload file audio terlebih dahulu.");
        }
    }
});

// Callbacks Lainnya
lyricsManager.onDelete((id) => {
    historyManager.pushState();
    audioManager.removeRegion(id);
    lyricsManager.resetLyricTime(id);
    lyricsManager.saveToStorage();
});

lyricsManager.onLyricClick((time) => audioManager.seekToTime(time));

lyricsManager.onManualChange((id, s, e) => {
    historyManager.pushState();
    lyricsManager.updateLyricById(id, s, e);
    audioManager.updateRegion(id, s, e);
    lyricsManager.saveToStorage();
});

audioManager.onRegionChange((id, s, e) => {
    historyManager.pushState();
    lyricsManager.updateLyricById(id, s, e);
    lyricsManager.saveToStorage();
});

audioManager.onTimeUpdate((time) => {
    const idx = lyricsManager.getIndexAtTime(time);
    if (idx !== -1 && idx !== lyricsManager.activeIndex) {
        lyricsManager.activeIndex = idx;
        lyricsManager.highlightActiveLine(idx);
    }
});

audioManager.onSeek((time) => {
    syncEngine.resyncIndex(time);
});

// 5. STARTUP
if (lyricsManager.loadFromStorage()) console.log("Sesi dikembalikan.");

window.app = { audioManager, lyricsManager, syncEngine, historyManager, wordSyncEditor };
console.log('App Ready: v3.1 (Shortcut Safety Fix)');