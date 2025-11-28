// src/core/HistoryManager.js

export class HistoryManager {
    constructor(lyricsManager, audioManager) {
        this.lyricsManager = lyricsManager;
        this.audioManager = audioManager;
        
        this.past = [];   // Tumpukan Undo
        this.future = []; // Tumpukan Redo
        
        this.limit = 50;  // Batas riwayat simpanan agar memori tidak penuh
        this.isLocked = false; // Flag untuk mencegah rekursif saat undo/redo berjalan
    }

    /**
     * Merekam kondisi saat ini ke dalam riwayat (Past)
     * PENTING: Panggil fungsi ini SEBELUM melakukan perubahan data!
     */
    pushState() {
        if (this.isLocked) return;

        // Deep copy data lirik saat ini agar terlepas dari referensi aslinya
        const currentState = JSON.parse(JSON.stringify(this.lyricsManager.lyrics));
        
        this.past.push(currentState);
        
        // Jaga agar tumpukan tidak terlalu besar
        if (this.past.length > this.limit) {
            this.past.shift(); // Buang yang paling lama
        }

        // Setiap kali ada aksi baru (bukan undo/redo), masa depan harus direset
        this.future = [];
        
        // Debugging (Opsional)
        // console.log(`History Saved. Undo Stack: ${this.past.length}`);
    }

    /**
     * Mundur satu langkah (Undo)
     */
    undo() {
        if (this.past.length === 0) {
            console.log("Tidak ada riwayat Undo.");
            return;
        }

        // 1. Simpan kondisi sekarang ke Future (agar bisa di-Redo nanti)
        const currentState = JSON.parse(JSON.stringify(this.lyricsManager.lyrics));
        this.future.push(currentState);

        // 2. Ambil kondisi terakhir dari Past
        const previousState = this.past.pop();

        // 3. Terapkan state tersebut
        this.applyState(previousState);
        console.log("Undo Berhasil.");
    }

    /**
     * Maju satu langkah (Redo)
     */
    redo() {
        if (this.future.length === 0) {
            console.log("Tidak ada riwayat Redo.");
            return;
        }

        // 1. Simpan kondisi sekarang ke Past
        const currentState = JSON.parse(JSON.stringify(this.lyricsManager.lyrics));
        this.past.push(currentState);

        // 2. Ambil kondisi masa depan
        const nextState = this.future.pop();

        // 3. Terapkan state tersebut
        this.applyState(nextState);
        console.log("Redo Berhasil.");
    }

    /**
     * Helper: Menerapkan data lirik ke UI, Waveform, dan Storage
     */
    applyState(lyricsData) {
        this.isLocked = true; // Kunci agar aksi ini tidak dianggap sebagai input baru

        // 1. Update Data & UI List
        this.lyricsManager.lyrics = lyricsData;
        this.lyricsManager.render();

        // 2. Update Waveform (Reset & Gambar Ulang)
        this.audioManager.clearAllRegions();
        lyricsData.forEach(lyric => {
            if (lyric.startTime !== null && lyric.endTime !== null) {
                this.audioManager.addRegion(lyric.startTime, lyric.endTime, lyric.id);
            }
        });

        // 3. Simpan ke LocalStorage agar sinkron
        this.lyricsManager.saveToStorage();

        this.isLocked = false; // Buka kunci
    }
}