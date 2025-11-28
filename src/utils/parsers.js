// src/utils/parsers.js

/**
 * Mengubah string teks mentah menjadi array objek lirik.
 * @param {string} rawText - Teks dari file .txt
 * @returns {Array} - Array of objects { id, text, startTime, endTime }
 */
export function parseLyrics(rawText) {
    if (!rawText) return [];

    // Pisahkan berdasarkan baris baru (support Windows \r\n dan Unix \n)
    const lines = rawText.split(/\r?\n/);

    return lines
        .map((line, index) => {
            const cleanLine = line.trim();
            // Abaikan baris kosong
            if (!cleanLine) return null;

            return {
                id: `lyric-${index}`, // ID unik untuk setiap baris
                text: cleanLine,
                startTime: null,      // Belum ada waktu (menunggu Split)
                endTime: null
            };
        })
        .filter(item => item !== null); // Hapus yang null (baris kosong)
}