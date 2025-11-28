// src/core/LyricsManager.js
import { parseLyrics } from '../utils/parsers.js';

export class LyricsManager {
    constructor(containerSelector) {
        this.container = document.querySelector(containerSelector);
        this.lyrics = [];         // Data mentah
        this.activeIndex = -1;    // Lirik mana yang sedang aktif
    }

    // 1. Load & Parse Data
    loadLyricsFromText(text) {
        this.lyrics = parseLyrics(text);
        this.render();
        console.log(`Berhasil memuat ${this.lyrics.length} baris lirik.`);
    }

    // 2. Render ke DOM (Tampilan List Vertikal)
    render() {
        this.container.innerHTML = ''; // Bersihkan container

        this.lyrics.forEach((lyric, index) => {
            // Buat elemen div untuk setiap baris
            const el = document.createElement('div');
            el.className = 'lyric-item';
            el.dataset.index = index; // Simpan index di atribut HTML
            el.style.padding = '10px';
            el.style.borderBottom = '1px solid #333';
            el.style.cursor = 'pointer';
            el.style.display = 'flex';
            el.style.justifyContent = 'space-between';

            // Konten HTML item
            // Kita siapkan tempat untuk waktu (Timecode)
            el.innerHTML = `
                <span class="text" style="flex: 1;">${lyric.text}</span>
                <span class="timecode" style="color: #e74c3c; font-family: monospace; font-size: 0.9em;">
                    --:--
                </span>
            `;

            this.container.appendChild(el);
        });
    }

    // Fungsi untuk mendapatkan lirik berdasarkan index
    getLyric(index) {
        return this.lyrics[index];
    }
}