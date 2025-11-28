// src/core/LyricsManager.js
import { parseLyrics } from '../utils/parsers.js';

export class LyricsManager {
    constructor(containerSelector) {
        this.container = document.querySelector(containerSelector);
        this.lyrics = [];         
        this.activeIndex = -1;
        this.onDeleteCallback = null;
        this.onLyricClickCallback = null;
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
            
            el.style.padding = '8px 12px';
            el.style.borderBottom = '1px solid #333';
            el.style.display = 'flex';
            el.style.justifyContent = 'space-between';
            el.style.alignItems = 'center';
            el.style.transition = 'all 0.2s ease';

            el.innerHTML = `
                <span class="text clickable-text" style="
                    flex: 1; padding-right: 10px; cursor: pointer; user-select: none;
                " title="Klik untuk lompat ke audio">${lyric.text}</span>
                
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span class="timecode" style="
                        color: #7f8c8d; font-family: 'Consolas', monospace; font-size: 0.85em;
                        background: #1a1a1a; padding: 2px 6px; border-radius: 4px;
                        min-width: 100px; text-align: center;
                    ">--:--</span>

                    <button class="btn-delete-lyric" style="
                        background: #c0392b; color: white; border: none; 
                        border-radius: 3px; width: 24px; height: 24px; 
                        cursor: pointer; display: flex; align-items: center; 
                        justify-content: center; font-weight: bold; font-size: 12px;
                    " title="Hapus Waktu">✕</button>
                </div>
            `;

            // Listener Hapus
            const btnDel = el.querySelector('.btn-delete-lyric');
            btnDel.addEventListener('click', (e) => {
                e.stopPropagation(); 
                if (this.onDeleteCallback) this.onDeleteCallback(lyric.id);
            });

            // Listener Klik Teks
            const textSpan = el.querySelector('.clickable-text');
            textSpan.addEventListener('click', () => {
                if (lyric.startTime !== null && this.onLyricClickCallback) {
                    this.onLyricClickCallback(lyric.startTime);
                }
            });

            this.container.appendChild(el);
        });
        
        // Update tampilan waktu jika data dimuat dari storage (sudah ada isinya)
        this.lyrics.forEach((lyric, index) => {
             if (lyric.startTime !== null) this.updateTimeDisplay(index);
        });
    }

    // --- 3. HELPER LOGIC ---

    getLyric(index) {
        return (index >= 0 && index < this.lyrics.length) ? this.lyrics[index] : null;
    }

    getIndexAtTime(seconds) {
        return this.lyrics.findIndex(lyric => {
            return lyric.startTime !== null && 
                   lyric.endTime !== null &&
                   seconds >= lyric.startTime && 
                   seconds < lyric.endTime;
        });
    }

    // --- 4. CALLBACKS ---

    onDelete(callback) { this.onDeleteCallback = callback; }
    onLyricClick(callback) { this.onLyricClickCallback = callback; }

    // --- 5. UI UPDATES & STATE ---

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

    updateTimeDisplay(index) {
        const lyric = this.lyrics[index];
        const el = this.container.querySelector(`.lyric-item[data-index="${index}"] .timecode`);
        if (el && lyric) {
            const start = lyric.startTime !== null ? lyric.startTime.toFixed(2) : '--';
            const end = lyric.endTime !== null ? lyric.endTime.toFixed(2) : '--';
            el.innerText = `[${start} - ${end}]`;
            el.style.color = lyric.startTime !== null ? '#e74c3c' : '#7f8c8d';
        }
    }

    updateLyricById(id, newStart, newEnd) {
        const index = this.lyrics.findIndex(item => item.id === id);
        if (index !== -1) {
            this.lyrics[index].startTime = newStart;
            this.lyrics[index].endTime = newEnd;
            this.updateTimeDisplay(index);
        }
    }

    resetLyricTime(id) {
        const index = this.lyrics.findIndex(item => item.id === id);
        if (index !== -1) {
            this.lyrics[index].startTime = null;
            this.lyrics[index].endTime = null;
            this.updateTimeDisplay(index);
            if (this.activeIndex === index) {
                this.activeIndex = -1;
                this.highlightActiveLine(-1);
            }
        }
    }

    resetAllLyrics() {
        this.lyrics.forEach(lyric => {
            lyric.startTime = null;
            lyric.endTime = null;
        });
        this.render();
        this.activeIndex = -1;
    }

    // --- 6. STORAGE (AUTO-SAVE) ---

    saveToStorage() {
        try {
            const json = JSON.stringify(this.lyrics);
            localStorage.setItem('lrc_project_data', json);
            console.log('Auto-Saved: Data tersimpan.');
        } catch (e) {
            console.error('Gagal menyimpan ke storage:', e);
        }
    }

    loadFromStorage() {
        const json = localStorage.getItem('lrc_project_data');
        if (json) {
            try {
                this.lyrics = JSON.parse(json);
                this.render(); 
                return true; 
            } catch (e) {
                console.error('Data storage rusak:', e);
            }
        }
        return false;
    }
}