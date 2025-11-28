// src/utils/exporters.js
import { formatTimeLRC } from './formatters.js';

/**
 * Mendownload array lirik sebagai file .lrc
 * Support: Standard LRC & Enhanced LRC (Word Timing) & Gaps
 */
export function downloadLRC(lyrics, filename = 'lyrics.lrc') {
    // 1. Header Standar
    let content = "[re:Enhanced LRC Editor]\n[ve:3.00]\n";

    // 2. Filter & Sortir
    const validLyrics = lyrics
        .filter(l => l.startTime !== null)
        .sort((a, b) => a.startTime - b.startTime);

    // 3. Loop Logic
    validLyrics.forEach((item, index) => {
        
        // A. SIAPKAN KONTEN BARIS (Standard vs Enhanced)
        const startTag = formatTimeLRC(item.startTime);
        let lineContent = "";

        // Cek apakah baris ini punya data kata (Word Level)
        // Syarat: Array words ada DAN setidaknya satu kata punya startTime
        const hasWordTiming = item.words && item.words.some(w => w.startTime !== null);

        if (hasWordTiming) {
            // --- MODE ENHANCED ---
            // Format: <00:01.00>Kata <00:01.50>Kata
            lineContent = item.words.map(w => {
                if (w.startTime !== null) {
                    const wordTime = formatTimeLRC(w.startTime);
                    return `<${wordTime}>${w.text}`;
                }
                // Jika ada kata yang terlewat tidak di-mark, tampilkan teksnya saja
                return w.text; 
            }).join(' '); // Gabungkan dengan spasi
        } else {
            // --- MODE STANDARD ---
            lineContent = item.text;
        }

        // Tulis ke file: [00:10.50]<00:10.50>Terbuai <00:12.00>aku...
        content += `[${startTag}]${lineContent}\n`;

        // B. GAP LOGIC (Mark Out / 'o')
        // Menyisipkan baris kosong jika ada jeda instrumental
        if (item.endTime !== null) {
            const nextItem = validLyrics[index + 1];
            
            // Cek apakah ini baris terakhir atau ada jarak waktu ke baris berikutnya
            const isLastLine = !nextItem;
            const hasGap = nextItem && (nextItem.startTime - item.endTime > 0.1);

            if (isLastLine || hasGap) {
                const endTag = formatTimeLRC(item.endTime);
                content += `[${endTag}]\n`; // Baris kosong untuk membersihkan layar
            }
        }
    });

    // 4. Proses Download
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