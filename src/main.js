// src/main.js
import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js';
import { SyncEngine } from './core/SyncEngine.js';
import { downloadLRC } from './utils/exporters.js';

// Init
const audioManager = new AudioManager('#waveform-container');
const lyricsManager = new LyricsManager('#lyrics-container');
const syncEngine = new SyncEngine(audioManager, lyricsManager);

// DOM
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

// Events
uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        audioManager.loadAudioFile(file);
        setTimeout(() => { // Restore regions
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
            lyricsManager.loadLyricsFromText(event.target.result);
            lyricsManager.saveToStorage();
        };
        reader.readAsText(file);
    }
});

btnPlay.addEventListener('click', () => { audioManager.playPause(); btnPlay.blur(); });
btnSplit.addEventListener('click', () => { syncEngine.split(); btnSplit.blur(); lyricsManager.saveToStorage(); });
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); syncEngine.split(); lyricsManager.saveToStorage(); }
});

btnDownload.addEventListener('click', () => {
    const data = lyricsManager.lyrics;
    if (!data || data.length === 0) return alert("Belum ada lirik!");
    downloadLRC(data, 'karaoke-result.lrc');
});

zoomSlider.addEventListener('input', (e) => audioManager.setZoom(e.target.value));
speedSelect.addEventListener('change', (e) => { audioManager.setPlaybackSpeed(e.target.value); speedSelect.blur(); });

// Reset
if (btnReset) {
    btnReset.addEventListener('click', () => {
        if (confirm('Reset semua marking?')) {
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
        lyricsManager.shiftAllLyrics(offset);
        audioManager.shiftAllRegions(offset);
        lyricsManager.saveToStorage();
    }
}
if (btnOffsetMinus) btnOffsetMinus.addEventListener('click', () => { applyGlobalOffset(-0.5); btnOffsetMinus.blur(); });
if (btnOffsetPlus) btnOffsetPlus.addEventListener('click', () => { applyGlobalOffset(0.5); btnOffsetPlus.blur(); });

// Callbacks
lyricsManager.onDelete((id) => { audioManager.removeRegion(id); lyricsManager.resetLyricTime(id); lyricsManager.saveToStorage(); });
lyricsManager.onLyricClick((time) => audioManager.seekToTime(time));
lyricsManager.onManualChange((id, s, e) => {
    lyricsManager.updateLyricById(id, s, e);
    audioManager.updateRegion(id, s, e);
    lyricsManager.saveToStorage();
});

// Sync & Preview
audioManager.onRegionChange((id, s, e) => { lyricsManager.updateLyricById(id, s, e); lyricsManager.saveToStorage(); });
audioManager.onTimeUpdate((time) => {
    const idx = lyricsManager.getIndexAtTime(time);
    if (idx !== -1 && idx !== lyricsManager.activeIndex) {
        lyricsManager.activeIndex = idx;
        lyricsManager.highlightActiveLine(idx);
    }
});

// Startup
if (lyricsManager.loadFromStorage()) console.log("Sesi dikembalikan.");
window.app = { audioManager, lyricsManager, syncEngine };
console.log('App Ready: v1.7 (Global Offset Enabled)');