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

// Upload Audio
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

// Upload Lyrics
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

// Playback
btnPlay.addEventListener('click', () => { audioManager.playPause(); btnPlay.blur(); });

// Split (Mouse & Keyboard)
const doSplit = () => {
    historyManager.pushState();
    syncEngine.split();
    lyricsManager.saveToStorage();
};

btnSplit.addEventListener('click', () => { doSplit(); btnSplit.blur(); });

document.addEventListener('keydown', (e) => {
    // Spasi: Split
    if (e.code === 'Space') { 
        e.preventDefault(); 
        doSplit(); 
    }
    // Ctrl+Z: Undo
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault(); historyManager.undo();
    }
    // Ctrl+Y: Redo
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
        e.preventDefault(); historyManager.redo();
    }
});

// Download
btnDownload.addEventListener('click', () => {
    const data = lyricsManager.lyrics;
    if (!data || data.length === 0) return alert("Belum ada lirik!");
    downloadLRC(data, 'karaoke-result.lrc');
});

// Controls
zoomSlider.addEventListener('input', (e) => audioManager.setZoom(e.target.value));
speedSelect.addEventListener('change', (e) => { audioManager.setPlaybackSpeed(e.target.value); speedSelect.blur(); });

// Reset
if (btnReset) {
    btnReset.addEventListener('click', () => {
        if (confirm('Reset semua?')) {
            historyManager.pushState();
            audioManager.clearAllRegions();
            lyricsManager.resetAllLyrics();
            syncEngine.currentIndex = -1; 
            localStorage.removeItem('lrc_project_data');
            btnReset.blur();
        }
    });
}

// Global Offset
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

// Hapus Baris
lyricsManager.onDelete((id) => {
    historyManager.pushState();
    audioManager.removeRegion(id);
    lyricsManager.resetLyricTime(id);
    lyricsManager.saveToStorage();
});

// Navigasi
lyricsManager.onLyricClick((time) => audioManager.seekToTime(time));

// Edit Manual
lyricsManager.onManualChange((id, s, e) => {
    historyManager.pushState();
    lyricsManager.updateLyricById(id, s, e);
    audioManager.updateRegion(id, s, e);
    lyricsManager.saveToStorage();
});

// Sync: Edit Region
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

// --- FIX: RESYNC SAAT SEEKING ---
// Saat user klik waveform manual, update posisi index lirik
audioManager.onSeek((time) => {
    syncEngine.resyncIndex(time);
});


// 5. STARTUP
if (lyricsManager.loadFromStorage()) {
    console.log("Sesi dikembalikan.");
}

window.app = { audioManager, lyricsManager, syncEngine, historyManager };
console.log('App Ready: v2.1 (Auto-Resync Fixed)');