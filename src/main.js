// src/main.js

import { AudioManager } from './core/AudioManager.js';
import { LyricsManager } from './core/LyricsManager.js';
import { SyncEngine } from './core/SyncEngine.js';
import { downloadLRC } from './utils/exporters.js';

// 1. INISIALISASI
const audioManager = new AudioManager('#waveform-container');
const lyricsManager = new LyricsManager('#lyrics-container');
const syncEngine = new SyncEngine(audioManager, lyricsManager);

// 2. DOM ELEMENTS
const uploadAudio = document.getElementById('audio-upload');
const uploadLyrics = document.getElementById('lyrics-upload');
const btnPlay = document.getElementById('btn-play-pause');
const btnSplit = document.getElementById('btn-split');
const btnDownload = document.getElementById('btn-download');
const btnReset = document.getElementById('btn-reset');
const zoomSlider = document.getElementById('zoom-slider');
const speedSelect = document.getElementById('speed-select');

// 3. EVENT LISTENERS

// A. Upload Audio
uploadAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        audioManager.loadAudioFile(file);
        // Restore Regions
        setTimeout(() => {
            const savedLyrics = lyricsManager.lyrics;
            if (savedLyrics.length > 0) {
                audioManager.clearAllRegions(); 
                savedLyrics.forEach(lyric => {
                    if (lyric.startTime !== null && lyric.endTime !== null) {
                        audioManager.addRegion(lyric.startTime, lyric.endTime, lyric.id);
                    }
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

btnSplit.addEventListener('click', () => {
    syncEngine.split();
    btnSplit.blur();
    lyricsManager.saveToStorage();
});

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault(); 
        syncEngine.split();
        lyricsManager.saveToStorage();
    }
});

btnDownload.addEventListener('click', () => {
    const currentLyrics = lyricsManager.lyrics;
    if (!currentLyrics || currentLyrics.length === 0) return alert("Belum ada lirik!");
    downloadLRC(currentLyrics, 'karaoke-result.lrc');
});

// D. Zoom & Speed
zoomSlider.addEventListener('input', (e) => audioManager.setZoom(e.target.value));
speedSelect.addEventListener('change', (e) => {
    audioManager.setPlaybackSpeed(e.target.value);
    speedSelect.blur();
});

// 4. LOGIKA KOREKSI & EDITING

// Reset
if (btnReset) {
    btnReset.addEventListener('click', () => {
        if (confirm('Reset semua?')) {
            audioManager.clearAllRegions();
            lyricsManager.resetAllLyrics();
            syncEngine.currentIndex = -1; 
            localStorage.removeItem('lrc_project_data');
            btnReset.blur();
        }
    });
}

// Hapus Baris
lyricsManager.onDelete((id) => {
    audioManager.removeRegion(id);
    lyricsManager.resetLyricTime(id);
    lyricsManager.saveToStorage();
});

// Navigasi (Klik Lirik)
lyricsManager.onLyricClick((time) => audioManager.seekToTime(time));

// Edit Manual (Ketik Input) - BARU!
lyricsManager.onManualChange((id, newStart, newEnd) => {
    // 1. Update Memory
    lyricsManager.updateLyricById(id, newStart, newEnd);
    // 2. Update Waveform
    audioManager.updateRegion(id, newStart, newEnd);
    // 3. Save
    lyricsManager.saveToStorage();
});

// 5. SYNC LOGIC

// Waveform Geser -> Input Update
audioManager.onRegionChange((id, start, end) => {
    lyricsManager.updateLyricById(id, start, end);
    lyricsManager.saveToStorage();
});

// Preview Karaoke
audioManager.onTimeUpdate((currentTime) => {
    const index = lyricsManager.getIndexAtTime(currentTime);
    if (index !== -1 && index !== lyricsManager.activeIndex) {
        lyricsManager.activeIndex = index;
        lyricsManager.highlightActiveLine(index);
    }
});

// 6. STARTUP
if (lyricsManager.loadFromStorage()) {
    console.log("Sesi dikembalikan.");
}

window.app = { audioManager, lyricsManager, syncEngine };
console.log('App Ready: v1.6 (Manual Edit Enabled)');