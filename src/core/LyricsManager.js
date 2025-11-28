// src/core/LyricsManager.js
import { parseLyrics } from '../utils/parsers.js';
import { formatTimeLRC, parseTimeLRC } from '../utils/formatters.js'; // Import Formatter

export class LyricsManager {
    constructor(containerSelector) {
        this.container = document.querySelector(containerSelector);
        this.lyrics = [];         
        this.activeIndex = -1;
        this.onDeleteCallback = null;
        this.onLyricClickCallback = null;
        this.onManualChangeCallback = null; // Callback holder baru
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

            // Menghitung value awal untuk input
            const timeValue = lyric.startTime !== null ? formatTimeLRC(lyric.startTime) : '--:--';

            el.innerHTML = `
                <span class="text clickable-text" style="
                    flex: 1; padding-right: 10px; cursor: pointer; user-select: none;
                " title="Klik untuk lompat ke audio">${lyric.text}</span>
                
                <div style="display: flex; align-items: center; gap: 8px;">
                    <input type="text" class="timecode-input" value="${timeValue}" style="
                        color: #ecf0f1; 
                        font-family: 'Consolas', monospace; 
                        font-size: 0.9em;
                        background: #1a1a1a;
                        padding: 4px 6px;
                        border: 1px solid #444;
                        border-radius: 4px;
                        width: 70px;
                        text-align: center;
                    " title="Edit Waktu (mm:ss.xx)">

                    <button class="btn-delete-lyric" style="
                        background: #c0392b; color: white; border: none; 
                        border-radius: 3px; width: 24px; height: 24px; 
                        cursor: pointer; display: flex; align-items: center; 
                        justify-content: center; font-weight: bold; font-size: 12px;
                    " title="Hapus Waktu">✕</button>
                </div>
            `;

            // Listener: Hapus
            const btnDel = el.querySelector('.btn-delete-lyric');
            btnDel.addEventListener('click', (e) => {
                e.stopPropagation(); 
                if (this.onDeleteCallback) this.onDeleteCallback(lyric.id);
            });

            // Listener: Klik Teks (Navigasi)
            const textSpan = el.querySelector('.clickable-text');
            textSpan.addEventListener('click', () => {
                if (lyric.startTime !== null && this.onLyricClickCallback) {
                    this.onLyricClickCallback(lyric.startTime);
                }
            });

            // Listener: Input Manual (BARU)
            const inputTime = el.querySelector('.timecode-input');
            inputTime.addEventListener('change', (e) => {
                const newVal = e.target.value;
                const newTimeSeconds = parseTimeLRC(newVal);

                // Validasi sederhana
                if (newTimeSeconds !== null && this.onManualChangeCallback) {
                    // Update Start Time saja, End Time biarkan tetap (region memendek/memanjang)
                    // Atau, End Time = Start Time + Durasi lama. 
                    // Di sini kita asumsikan End Time tetap (hanya geser titik awal)
                    let newEnd = lyric.endTime;
                    
                    // Safety: Jika user set start > end, kita geser end sedikit
                    if (newEnd !== null && newTimeSeconds >= newEnd) {
                        newEnd = newTimeSeconds + 1.0; 
                    }

                    this.onManualChangeCallback(lyric.id, newTimeSeconds, newEnd);
                    
                    // Format ulang tampilan agar rapi (misal user ketik 5.5 jadi 00:05.50)
                    inputTime.value = formatTimeLRC(newTimeSeconds);
                    inputTime.style.color = '#e74c3c';
                    inputTime.style.borderColor = '#e74c3c';
                } else {
                    // Jika input ngawur, kembalikan ke nilai lama
                    alert("Format waktu salah! Gunakan format mm:ss.xx (Contoh: 01:05.50)");
                    this.updateTimeDisplay(index);
                }
            });
            
            // Fokus effect
            inputTime.addEventListener('focus', () => inputTime.select());

            this.container.appendChild(el);
        });
    }

    // --- 3. LOGIC & HELPERS ---

    getLyric(index) { return this.lyrics[index] || null; }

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
    onManualChange(callback) { this.onManualChangeCallback = callback; } // Baru

    // --- 5. UI UPDATES ---

    highlightActiveLine(activeIndex) {
        const allItems = this.container.querySelectorAll('.lyric-item');
        allItems.forEach(item => {
            item.style.backgroundColor = 'transparent';
            item.querySelector('.text').style.color = '#ecf0f1';
            item.style.borderLeft = 'none';
        });

        const activeItem = this.container.querySelector(`.lyric-item[data-index="${activeIndex}"]`);
        if (activeItem) {
            activeItem.style.backgroundColor = '#2c3e50';
            activeItem.querySelector('.text').style.color = '#3498db';           
            activeItem.style.borderLeft = '4px solid #e74c3c'; 
            activeItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    // Update value input, bukan innerText span lagi
    updateTimeDisplay(index) {
        const lyric = this.lyrics[index];
        const el = this.container.querySelector(`.lyric-item[data-index="${index}"] .timecode-input`);
        
        if (el && lyric) {
            // Gunakan formatter agar tampilan cantik (00:05.12)
            const timeStr = lyric.startTime !== null ? formatTimeLRC(lyric.startTime) : '--:--';
            el.value = timeStr;
            
            // Ubah warna border/teks jika terisi
            const color = lyric.startTime !== null ? '#e74c3c' : '#7f8c8d';
            el.style.color = lyric.startTime !== null ? '#fff' : '#7f8c8d';
            el.style.borderColor = lyric.startTime !== null ? '#e74c3c' : '#444';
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
        this.lyrics.forEach(lyric => { lyric.startTime = null; lyric.endTime = null; });
        this.render();
        this.activeIndex = -1;
    }

    // --- 6. STORAGE ---
    
    saveToStorage() {
        try {
            localStorage.setItem('lrc_project_data', JSON.stringify(this.lyrics));
        } catch (e) { console.error(e); }
    }

    loadFromStorage() {
        const json = localStorage.getItem('lrc_project_data');
        if (json) {
            try {
                this.lyrics = JSON.parse(json);
                this.render();
                return true;
            } catch (e) { console.error(e); }
        }
        return false;
    }
}