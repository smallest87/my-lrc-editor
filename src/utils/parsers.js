// src/utils/parsers.js

/**
 * Mengubah string teks mentah menjadi array objek lirik.
 * Support: Line Level & Word Level (Prepared)
 */
export function parseLyrics(rawText) {
    if (!rawText) return [];

    const lines = rawText.split(/\r?\n/);

    return lines
        .map((line, index) => {
            const cleanLine = line.trim();
            if (!cleanLine) return null;

            // 1. Pecah kalimat menjadi array kata berdasarkan spasi (support spasi ganda)
            const wordsRaw = cleanLine.split(/\s+/);
            
            // 2. Buat struktur objek untuk setiap kata
            // UPDATE: Kita siapkan slot startTime dan endTime untuk fitur Karaoke Kata
            const wordsObjects = wordsRaw.map(w => ({
                text: w,
                startTime: null, // Waktu mulai kata
                endTime: null    // Waktu selesai kata
            }));

            return {
                id: `lyric-${index}`,
                text: cleanLine,
                startTime: null,
                endTime: null,
                words: wordsObjects // Array kata tersimpan di sini
            };
        })
        .filter(item => item !== null);
}