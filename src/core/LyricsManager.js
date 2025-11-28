// src/core/LyricsManager.js
import { parseLyrics } from '../utils/parsers.js';
import { formatTimeLRC, parseTimeLRC } from '../utils/formatters.js';

export class LyricsManager {
    constructor(containerSelector) {
        this.container = document.querySelector(containerSelector);
        this.lyrics = [];         
        this.activeIndex = -1;
        this.onDeleteCallback = null;
        this.onLyricClickCallback = null;
        this.onManualChangeCallback = null;
    }

    loadLyricsFromText(text) {
        this.lyrics = parseLyrics(text);
        this.activeIndex = -1; 
        this.render();
    }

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
            el.style.cssText = 'padding: 8px 12px; border-bottom: 1px solid #333; display: flex; justify-content: space-between; align-items: center; transition: all 0.2s ease;';

            const timeValue = lyric.startTime !== null ? formatTimeLRC(lyric.startTime) : '--:--';

            el.innerHTML = `
                <span class="text clickable-text" style="flex: 1; padding-right: 10px; cursor: pointer; user-select: none;" title="Klik untuk lompat">${lyric.text}</span>
                <div style="display: flex; align-items: center; gap: 8px;">
                    <input type="text" class="timecode-input" value="${timeValue}" style="color: #ecf0f1; font-family: 'Consolas', monospace; font-size: 0.9em; background: #1a1a1a; padding: 4px 6px; border: 1px solid #444; border-radius: 4px; width: 70px; text-align: center;" title="Edit Waktu">
                    <button class="btn-delete-lyric" style="background: #c0392b; color: white; border: none; border-radius: 3px; width: 24px; height: 24px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px;" title="Hapus">✕</button>
                </div>
            `;

            // Listeners
            el.querySelector('.btn-delete-lyric').addEventListener('click', (e) => {
                e.stopPropagation(); 
                if (this.onDeleteCallback) this.onDeleteCallback(lyric.id);
            });

            el.querySelector('.clickable-text').addEventListener('click', () => {
                if (lyric.startTime !== null && this.onLyricClickCallback) this.onLyricClickCallback(lyric.startTime);
            });

            const inputTime = el.querySelector('.timecode-input');
            inputTime.addEventListener('change', (e) => {
                const newTime = parseTimeLRC(e.target.value);
                if (newTime !== null && this.onManualChangeCallback) {
                    let newEnd = lyric.endTime;
                    if (newEnd !== null && newTime >= newEnd) newEnd = newTime + 1.0; 
                    this.onManualChangeCallback(lyric.id, newTime, newEnd);
                    inputTime.value = formatTimeLRC(newTime);
                } else {
                    this.updateTimeDisplay(index); // Revert if invalid
                }
            });
            inputTime.addEventListener('focus', () => inputTime.select());

            this.container.appendChild(el);
        });
        
        // Update tampilan input awal (pewarnaan)
        this.lyrics.forEach((l, i) => { if (l.startTime !== null) this.updateTimeDisplay(i); });
    }

    // --- Helpers ---
    getLyric(index) { return this.lyrics[index] || null; }
    getIndexAtTime(seconds) {
        return this.lyrics.findIndex(l => l.startTime !== null && l.endTime !== null && seconds >= l.startTime && seconds < l.endTime);
    }

    // --- Callbacks ---
    onDelete(cb) { this.onDeleteCallback = cb; }
    onLyricClick(cb) { this.onLyricClickCallback = cb; }
    onManualChange(cb) { this.onManualChangeCallback = cb; }

    // --- UI Updates ---
    highlightActiveLine(idx) {
        this.container.querySelectorAll('.lyric-item').forEach(el => {
            el.style.backgroundColor = 'transparent';
            el.querySelector('.text').style.color = '#ecf0f1';
            el.style.borderLeft = 'none';
        });
        const active = this.container.querySelector(`.lyric-item[data-index="${idx}"]`);
        if (active) {
            active.style.backgroundColor = '#2c3e50';
            active.querySelector('.text').style.color = '#3498db';           
            active.style.borderLeft = '4px solid #e74c3c'; 
            active.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    updateTimeDisplay(index) {
        const lyric = this.lyrics[index];
        const el = this.container.querySelector(`.lyric-item[data-index="${index}"] .timecode-input`);
        if (el && lyric) {
            el.value = lyric.startTime !== null ? formatTimeLRC(lyric.startTime) : '--:--';
            el.style.color = lyric.startTime !== null ? '#fff' : '#7f8c8d';
            el.style.borderColor = lyric.startTime !== null ? '#e74c3c' : '#444';
        }
    }

    updateLyricById(id, start, end) {
        const idx = this.lyrics.findIndex(l => l.id === id);
        if (idx !== -1) {
            this.lyrics[idx].startTime = start;
            this.lyrics[idx].endTime = end;
            this.updateTimeDisplay(idx);
        }
    }

    resetLyricTime(id) {
        const idx = this.lyrics.findIndex(l => l.id === id);
        if (idx !== -1) {
            this.lyrics[idx].startTime = null;
            this.lyrics[idx].endTime = null;
            this.updateTimeDisplay(idx);
            if (this.activeIndex === idx) { this.activeIndex = -1; this.highlightActiveLine(-1); }
        }
    }

    resetAllLyrics() {
        this.lyrics.forEach(l => { l.startTime = null; l.endTime = null; });
        this.render();
        this.activeIndex = -1;
    }

    /**
     * BARU: Geser semua waktu (Global Offset)
     */
    shiftAllLyrics(offset) {
        this.lyrics.forEach((lyric, index) => {
            if (lyric.startTime !== null && lyric.endTime !== null) {
                lyric.startTime = Math.max(0, lyric.startTime + offset);
                lyric.endTime = Math.max(0, lyric.endTime + offset);
                this.updateTimeDisplay(index);
            }
        });
    }

    // --- Storage ---
    saveToStorage() {
        try { localStorage.setItem('lrc_project_data', JSON.stringify(this.lyrics)); } catch (e) { console.error(e); }
    }
    loadFromStorage() {
        const json = localStorage.getItem('lrc_project_data');
        if (json) {
            try { this.lyrics = JSON.parse(json); this.render(); return true; } catch (e) { console.error(e); }
        }
        return false;
    }
}