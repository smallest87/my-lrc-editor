// src/core/SyncEngine.js

export class SyncEngine {
    constructor(audioManager, lyricsManager) {
        this.audio = audioManager;
        this.lyrics = lyricsManager;
        this.currentIndex = -1; // -1 artinya belum mulai
    }

    // Fungsi utama yang dipanggil saat tombol SPLIT / Spasi ditekan
    split() {
        const currentTime = this.audio.getCurrentTime();
        const totalLyrics = this.lyrics.lyrics.length;

        if (totalLyrics === 0) {
            console.warn("Upload lirik dulu!");
            return;
        }

        // Jika belum mulai, set ke 0
        if (this.currentIndex === -1) {
            this.currentIndex = 0;
            this.setStartTime(0, currentTime);
        } else {
            // Tutup baris lama
            this.setEndTime(this.currentIndex, currentTime);
            this.createRegionForLyric(this.currentIndex);

            // Pindah ke baris berikutnya
            this.currentIndex++;

            // Buka baris baru jika masih ada
            if (this.currentIndex < totalLyrics) {
                this.setStartTime(this.currentIndex, currentTime);
            } else {
                console.log("Lirik habis!");
            }
        }

        // Update UI Highlight
        this.lyrics.highlightActiveLine(this.currentIndex);
    }

    // --- Helper Methods ---

    setStartTime(index, time) {
        const lyric = this.lyrics.getLyric(index);
        if (lyric) {
            lyric.startTime = time;
            this.lyrics.updateTimeDisplay(index); 
        }
    }

    setEndTime(index, time) {
        const lyric = this.lyrics.getLyric(index);
        if (lyric) {
            lyric.endTime = time;
            this.lyrics.updateTimeDisplay(index);
        }
    }

    createRegionForLyric(index) {
        const lyric = this.lyrics.getLyric(index);
        if (lyric && lyric.startTime !== null && lyric.endTime !== null) {
            this.audio.addRegion(lyric.startTime, lyric.endTime, lyric.id);
        }
    }

    /**
     * BARU: Reset posisi index lirik agar sesuai dengan waktu audio saat ini.
     * Dipanggil saat user melakukan "Seek" (klik mundur/maju di waveform).
     */
    resyncIndex(time) {
        const allLyrics = this.lyrics.lyrics;
        let foundIndex = -1;

        // Cari lirik terakhir yang sudah pernah dimulai sebelum waktu ini
        for (let i = 0; i < allLyrics.length; i++) {
            const lyric = allLyrics[i];
            // Jika lirik punya startTime dan startTime-nya sebelum waktu sekarang
            if (lyric.startTime !== null && lyric.startTime <= time) {
                foundIndex = i;
            }
        }

        // Logic Penentuan:
        // Jika ketemu lirik di detik ini, kita harus cek apakah dia sudah selesai atau belum.
        if (foundIndex !== -1) {
            const lyric = allLyrics[foundIndex];
            
            // Jika lirik ini sudah punya EndTime dan EndTime-nya juga sudah lewat...
            // Berarti lirik ini sudah selesai. Kita harus siap di lirik BERIKUTNYA.
            if (lyric.endTime !== null && lyric.endTime <= time) {
                this.currentIndex = foundIndex + 1;
            } else {
                // Jika lirik ini belum punya EndTime, atau EndTime-nya di masa depan...
                // Berarti kita sedang berada "di dalam" lirik ini.
                this.currentIndex = foundIndex;
            }
        } else {
            // Jika tidak ada lirik sebelum detik ini, berarti kita kembali ke awal
            this.currentIndex = -1;
        }

        // Safety check agar tidak overflow
        if (this.currentIndex >= allLyrics.length) {
            this.currentIndex = allLyrics.length;
        }

        console.log(`Auto-Resync: Kursor di ${time.toFixed(2)}s. Index lirik aktif diset ke: ${this.currentIndex}`);
        
        // Update highlight UI agar user tahu posisinya
        // Jika -1, matikan highlight. Jika >= length, biarkan.
        if (this.currentIndex >= 0 && this.currentIndex < allLyrics.length) {
            this.lyrics.activeIndex = this.currentIndex;
            this.lyrics.highlightActiveLine(this.currentIndex);
        } else {
            this.lyrics.highlightActiveLine(-1);
        }
    }
}