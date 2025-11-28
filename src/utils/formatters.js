// src/utils/formatters.js

/**
 * Mengubah detik (float) menjadi format string [mm:ss.xx]
 * Contoh: 65.5 -> "01:05.50"
 */
export function formatTimeLRC(seconds) {
    if (seconds === null || isNaN(seconds)) return "--:--";

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);

    const pad = (num) => String(num).padStart(2, '0');

    return `${pad(mins)}:${pad(secs)}.${pad(ms)}`;
}

/**
 * BARU: Mengubah string [mm:ss.xx] menjadi detik (float)
 * Contoh: "01:05.50" -> 65.5
 */
export function parseTimeLRC(timeString) {
    if (!timeString || timeString.trim() === '--:--' || timeString.trim() === '') return null;

    // Hapus kurung siku atau spasi jika ada
    const cleanStr = timeString.replace(/[\[\]]/g, '').trim();
    
    // Pisahkan menit dan detik
    const parts = cleanStr.split(':');

    if (parts.length === 2) {
        const minutes = parseFloat(parts[0]);
        const seconds = parseFloat(parts[1]);
        
        if (!isNaN(minutes) && !isNaN(seconds)) {
            return (minutes * 60) + seconds;
        }
    }
    return null;
}