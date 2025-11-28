// src/utils/formatters.js

/**
 * Mengubah detik (float) menjadi format string [mm:ss.xx]
 * Contoh: 65.5 -> "01:05.50"
 */
export function formatTimeLRC(seconds) {
    if (seconds === null || isNaN(seconds)) return "00:00.00";

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    
    // Ambil 2 digit milidetik
    const ms = Math.floor((seconds % 1) * 100);

    // Helper untuk menambah angka 0 di depan (padding)
    const pad = (num) => String(num).padStart(2, '0');

    return `${pad(mins)}:${pad(secs)}.${pad(ms)}`;
}