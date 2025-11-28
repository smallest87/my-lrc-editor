// src/utils/exporters.js
import { formatTimeLRC } from './formatters.js';

/**
 * Mendownload array lirik sebagai file .lrc
 * @param {Array} lyrics - Array of lyric objects
 * @param {String} filename - Nama file output
 */
export function downloadLRC(lyrics, filename = 'lyrics.lrc') {
    // 1. Header Standar LRC (Opsional)
    let content = "[re:Enhanced LRC Editor]\n[ve:1.00]\n";

    // 2. Loop setiap baris lirik
    lyrics.forEach(item => {
        // Hanya ambil yang sudah punya waktu mulai (startTime)
        if (item.startTime !== null) {
            const timeTag = formatTimeLRC(item.startTime);
            content += `[${timeTag}]${item.text}\n`;
        }
    });

    // 3. Buat Blob (File Virtual)
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    // 4. Buat elemen <a> tersembunyi untuk memicu download
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();

    // 5. Bersihkan
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}