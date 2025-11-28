// src/core/LyricsManager.js
import { parseLyrics } from '../utils/parsers.js';

export class LyricsManager {
    constructor(containerSelector) {
        this.container = document.querySelector(containerSelector);
        this.lyrics = [];         
        this.activeIndex = -1;    
    }

    // --- 1. LOAD DATA ---
    loadLyricsFromText(text) {
        this.lyrics = parseLyrics(text);
        this.activeIndex = -1; 
        this.render();
        console.log(`Berhasil memuat ${this.lyrics.length} baris lirik.`);
    }

    // --- 2. RENDER TAMPILAN ---
    render() {
        this.container.innerHTML = ''; 

        if (this.lyrics.length === 0) {
            this.container.innerHTML = '<p style="color:#666; text-align:center;">Data lirik kosong.</p>';
            return;
        }

        this.lyrics.forEach((lyric, index) => {
            const el = document.createElement('div');
            el.className = 'lyric-item';
            el.dataset.index = index; 
            
            // Styling
            el.style.padding = '8px 12px';
            el.style.borderBottom = '1px solid #333';
            el.style.cursor = 'pointer';
            el.style.display = 'flex';
            el.style.justifyContent = 'space-between';
            el.style.alignItems = 'center';
            el.style.transition = 'all 0.2s ease';

            // HTML Structure
            el.innerHTML = `
                <span class="text" style="flex: 1; padding-right: 10px;">${lyric.text}</span>
                <span class="timecode" style="
                    color: #7f8c8d; 
                    font-family: 'Consolas', monospace; 
                    font-size: 0.85em;
                    background: #1a1a1a;
                    padding: 2px 6px;
                    border-radius: 4px;
                    min-width: 110px;
                    text-align: center;
                ">
                    --:--
                </span>
            `;

            this.container.appendChild(el);
        });
    }

    // --- 3. AKSES DATA ---
    getLyric(index) {
        if (index >= 0 && index < this.lyrics.length) {
            return this.lyrics[index];
        }
        return null;
    }

    // --- 4. UI HELPER: HIGHLIGHT ---
    highlightActiveLine(activeIndex) {
        const allItems = this.container.querySelectorAll('.lyric-item');
        allItems.forEach(item => {
            item.style.backgroundColor = 'transparent';
            item.style.color = '#ecf0f1';
            item.style.borderLeft = 'none';
        });

        const activeItem = this.container.querySelector(`.lyric-item[data-index="${activeIndex}"]`);
        if (activeItem) {
            activeItem.style.backgroundColor = '#2c3e50';
            activeItem.style.color = '#3498db';           
            activeItem.style.borderLeft = '4px solid #e74c3c'; 
            activeItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    // --- 5. UI HELPER: UPDATE TEXT WAKTU ---
    updateTimeDisplay(index) {
        const lyric = this.lyrics[index];
        const el = this.container.querySelector(`.lyric-item[data-index="${index}"] .timecode`);
        
        if (el && lyric) {
            const start = lyric.startTime !== null ? lyric.startTime.toFixed(2) : '--';
            const end = lyric.endTime !== null ? lyric.endTime.toFixed(2) : '--';
            
            el.innerText = `[${start} - ${end}]`;
            el.style.color = '#e74c3c'; 
        }
    }

    // --- 6. FITUR BARU: UPDATE DARI WAVEFORM (BY ID) ---
    updateLyricById(id, newStart, newEnd) {
        // Cari index array berdasarkan string ID (misal: "lyric-5")
        const index = this.lyrics.findIndex(item => item.id === id);

        if (index !== -1) {
            // Update Data di Memori
            this.lyrics[index].startTime = newStart;
            this.lyrics[index].endTime = newEnd;

            // Update Tampilan
            this.updateTimeDisplay(index);
        }
    }
}