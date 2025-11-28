// src/utils/exporters.js
import { formatTimeLRC } from './formatters.js';

/**
 * Mendownload array lirik sebagai file .lrc dengan dukungan GAP (Mark Out)
 * @param {Array} lyrics - Array of lyric objects
 * @param {String} filename - Nama file output
 */
export function downloadLRC(lyrics, filename = 'lyrics.lrc') {
    // 1. Header Standar
    let content = "[re:Enhanced LRC Editor]\n[ve:2.00]\n";

    // 2. Filter & Sortir (Pastikan urut waktu)
    const validLyrics = lyrics
        .filter(l => l.startTime !== null)
        .sort((a, b) => a.startTime - b.startTime);

    // 3. Loop Logic
    validLyrics.forEach((item, index) => {
        // A. Tulis Baris Lirik (Mark In)
        const startTag = formatTimeLRC(item.startTime);
        content += `[${startTag}]${item.text}\n`;

        // B. Cek apakah perlu menyisipkan Baris Kosong (Mark Out)
        // Kita hanya menyisipkan baris kosong jika user melakukan 'Mark Out' (endTime terisi)
        if (item.endTime !== null) {
            
            const nextItem = validLyrics[index + 1];
            
            // Logika Gap:
            // Jika ini baris terakhir...
            // ATAU jika waktu mulai baris berikutnya lebih besar dari waktu selesai baris ini (ada jeda > 0.1 detik)
            const isLastLine = !nextItem;
            const hasGap = nextItem && (nextItem.startTime - item.endTime > 0.1);

            if (isLastLine || hasGap) {
                const endTag = formatTimeLRC(item.endTime);
                // Tulis timestamp dengan teks kosong untuk membersihkan layar
                content += `[${endTag}]\n`; 
            }
        }
    });

    // 4. Proses Download Blob
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}