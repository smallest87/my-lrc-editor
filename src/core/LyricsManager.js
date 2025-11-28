// src/core/LyricsManager.js
import { parseLyrics } from '../utils/parsers.js';

export class LyricsManager {
    constructor(containerSelector) {
        this.container = document.querySelector(containerSelector);
        this.lyrics = [];         
        this.activeIndex = -1;
        this.onDeleteCallback = null; // Callback holder
    }

    // --- 1. LOAD DATA ---
    loadLyricsFromText(text) {
        this.lyrics = parseLyrics(text);
        this.activeIndex = -1; 
        this.render();
        console.log(`Berhasil memuat ${this.lyrics.length} baris lirik.`);
    }

    // --- 2. RENDER TAMPILAN (UPDATE UI) ---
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
            
            // Styling Container Baris
            el.style.padding = '8px 12px';
            el.style.borderBottom = '1px solid #333';
            el.style.display = 'flex';
            el.style.justifyContent = 'space-between';
            el.style.alignItems = 'center';
            el.style.transition = 'all 0.2s ease';

            // HTML Structure: Teks + Waktu + Tombol Hapus
            el.innerHTML = `
                <span class="text" style="flex: 1; padding-right: 10px;">${lyric.text}</span>
                
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span class="timecode" style="
                        color: #7f8c8d; 
                        font-family: 'Consolas', monospace; 
                        font-size: 0.85em;
                        background: #1a1a1a;
                        padding: 2px 6px;
                        border-radius: 4px;
                        min-width: 100px;
                        text-align: center;
                    ">
                        --:--
                    </span>

                    <button class="btn-delete-lyric" style="
                        background: #c0392b; 
                        color: white; 
                        border: none; 
                        border-radius: 3px; 
                        width: 24px; 
                        height: 24px; 
                        cursor: pointer;
                        display: flex; 
                        align-items: center; 
                        justify-content: center;
                        font-weight: bold;
                        font-size: 12px;
                    " title="Hapus Waktu Baris Ini">✕</button>
                </div>
            `;

            // Listener Khusus Tombol Hapus
            const btnDel = el.querySelector('.btn-delete-lyric');
            btnDel.addEventListener('click', (e) => {
                e.stopPropagation(); // Biar tidak dianggap klik baris
                if (this.onDeleteCallback) {
                    this.onDeleteCallback(lyric.id);
                }
            });

            this.container.appendChild(el);
        });
    }

    // --- 3. LOGIKA KOREKSI (BARU) ---

    // Mendaftarkan fungsi dari luar yang dijalankan saat tombol X ditekan
    onDelete(callback) {
        this.onDeleteCallback = callback;
    }

    // Reset satu baris jadi kosong
    resetLyricTime(id) {
        const index = this.lyrics.findIndex(item => item.id === id);
        if (index !== -1) {
            this.lyrics[index].startTime = null;
            this.lyrics[index].endTime = null;
            this.updateTimeDisplay(index);
            
            // Jika baris yang dihapus sedang aktif, matikan highlight
            if (this.activeIndex === index) {
                this.activeIndex = -1;
                this.highlightActiveLine(-1);
            }
        }
    }

    // Reset SEMUA baris
    resetAllLyrics() {
        this.lyrics.forEach(lyric => {
            lyric.startTime = null;
            lyric.endTime = null;
        });
        this.render(); // Render ulang agar bersih
        this.activeIndex = -1;
    }

    // --- 4. STANDARD METHODS ---
    getLyric(index) {
        if (index >= 0 && index < this.lyrics.length) return this.lyrics[index];
        return null;
    }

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
            
            // Ubah warna jika sudah terisi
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
}