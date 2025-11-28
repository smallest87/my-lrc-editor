// src/main.js
import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js';
import { SyncEngine } from './core/SyncEngine.js';
import { HistoryManager } from './core/HistoryManager.js';
import { downloadLRC } from './utils/exporters.js';

// 1. INISIALISASI
const audioManager = new AudioManager('#waveform-container');
const lyricsManager = new LyricsManager('#lyrics-container');
const syncEngine = new SyncEngine(audioManager, lyricsManager);
const historyManager = new HistoryManager(lyricsManager, audioManager);

// 2. DOM ELEMENTS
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

// 3. EVENT LISTENERS

// --- A. Uploads ---
uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        audioManager.loadAudioFile(file);
        setTimeout(() => { // Restore regions logic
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
            historyManager.pushState(); // Save state before loading new lyrics
            lyricsManager.loadLyricsFromText(event.target.result);
            lyricsManager.saveToStorage();
        };
        reader.readAsText(file);
    }
});

// --- B. Click Actions ---

// Play Button
btnPlay.addEventListener('click', () => { 
    audioManager.playPause(); 
    btnPlay.blur(); // Focus removal
});

// Helper untuk Split (digunakan oleh Klik dan Keyboard 'i')
const doSplit = () => {
    historyManager.pushState(); // Rekam History
    syncEngine.split();         // Aksi Split
    lyricsManager.saveToStorage(); // Simpan
};

// Split Button (Klik Mouse)
btnSplit.addEventListener('click', () => { 
    doSplit(); 
    btnSplit.blur(); 
});

// Download Button
btnDownload.addEventListener('click', () => {
    const data = lyricsManager.lyrics;
    if (!data || data.length === 0) return alert("Belum ada lirik!");
    downloadLRC(data, 'karaoke-result.lrc');
});


// --- C. KEYBOARD SHORTCUTS (UPDATED) ---
document.addEventListener('keydown', (e) => {
    // 0. Safety: Abaikan shortcut jika sedang mengetik di input manual
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return; 
    }

    // 1. Play / Pause = SPASI
    if (e.code === 'Space') {
        e.preventDefault(); // Cegah scroll halaman
        audioManager.playPause();
    }

    // 2. Marking / Split = 'i'
    if (e.code === 'KeyI' || e.key === 'i') {
        doSplit();
    }

    // 3. Download = Ctrl + S
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
        e.preventDefault(); // Cegah Save Page As browser
        const data = lyricsManager.lyrics;
        if (!data || data.length === 0) {
            alert("Belum ada lirik!");
        } else {
            downloadLRC(data, 'karaoke-result.lrc');
            console.log("Shortcut Ctrl+S: Download dipicu.");
        }
    }

    // 4. Undo = Ctrl + Z
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault();
        historyManager.undo();
    }

    // 5. Redo = Ctrl + Y
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
        e.preventDefault();
        historyManager.redo();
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

// Global Offset Logic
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


// 4. CALLBACKS & WIRING (Consumer Logic)

// Delete Line
lyricsManager.onDelete((id) => {
    historyManager.pushState();
    audioManager.removeRegion(id);
    lyricsManager.resetLyricTime(id);
    lyricsManager.saveToStorage();
});

// Click to Seek
lyricsManager.onLyricClick((time) => audioManager.seekToTime(time));

// Manual Input Edit
lyricsManager.onManualChange((id, s, e) => {
    historyManager.pushState();
    lyricsManager.updateLyricById(id, s, e);
    audioManager.updateRegion(id, s, e);
    lyricsManager.saveToStorage();
});

// Sync: Region Edit
audioManager.onRegionChange((id, s, e) => {
    historyManager.pushState();
    lyricsManager.updateLyricById(id, s, e);
    lyricsManager.saveToStorage();
});

// Sync: Preview Karaoke
audioManager.onTimeUpdate((time) => {
    const idx = lyricsManager.getIndexAtTime(time);
    if (idx !== -1 && idx !== lyricsManager.activeIndex) {
        lyricsManager.activeIndex = idx;
        lyricsManager.highlightActiveLine(idx);
    }
});

// Sync: Auto-Resync on Seek
audioManager.onSeek((time) => {
    syncEngine.resyncIndex(time);
});

// 5. STARTUP CHECK
if (lyricsManager.loadFromStorage()) {
    console.log("Sesi dikembalikan dari LocalStorage.");
}

// Debugging
window.app = { audioManager, lyricsManager, syncEngine, historyManager };
console.log('App Ready: v2.2 (New Shortcuts: Space, I, Ctrl+S)');