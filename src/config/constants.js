// src/config/constants.js

export const WAVEFORM_CONFIG = {
    height: 128,
    waveColor: '#4a90e2',      // Warna gelombang dasar
    progressColor: '#1abc9c',  // Warna gelombang yang sudah diputar
    cursorColor: '#e74c3c',    // Warna garis kursor
    barWidth: 2,
    barGap: 3,
    responsive: true,
};

export const REGION_CONFIG = {
    drag: true,    // Izinkan geser kotak
    resize: true,  // Izinkan ubah ukuran
    // Note: Property 'color' dihapus dari sini karena akan diset dinamis
};

export const APP_STATE = {
    IDLE: 'idle',
    PLAYING: 'playing',
    READY: 'ready'
};

// BARU: Palet Warna Selang-seling (Alternating Colors)
export const REGION_PALETTE = [
    'rgba(52, 152, 219, 0.35)', // Warna 0 (Genap): Biru Transparan
    'rgba(46, 204, 113, 0.35)'  // Warna 1 (Ganjil): Hijau Transparan
];