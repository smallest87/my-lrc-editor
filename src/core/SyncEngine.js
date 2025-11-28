// src/core/SyncEngine.js

export class SyncEngine {
    constructor(audioManager, lyricsManager) {
        this.audio = audioManager;
        this.lyrics = lyricsManager;
        this.currentIndex = -1; // -1 artinya belum mulai
    }

    // Fungsi utama yang dipanggil saat tombol SPLIT / Spasi ditekan
    split() {
        // 1. Cek apakah audio sedang main & lirik sudah ada
        const currentTime = this.audio.getCurrentTime();
        const totalLyrics = this.lyrics.lyrics.length;

        if (totalLyrics === 0) {
            console.warn("Upload lirik dulu!");
            return;
        }

        // 2. Logika Pemindahan Baris
        if (this.currentIndex === -1) {
            // KASUS A: Baru Mulai (Baris Pertama)
            this.currentIndex = 0;
            this.setStartTime(0, currentTime);
            
        } else {
            // KASUS B: Pindah dari baris lama ke baris baru
            
            // a. Tutup baris yang sedang aktif (Mark Out)
            this.setEndTime(this.currentIndex, currentTime);
            
            // b. Buat visual Region di Waveform untuk baris yang baru selesai
            this.createRegionForLyric(this.currentIndex);

            // c. Pindah ke baris berikutnya
            this.currentIndex++;

            // d. Buka baris baru (Mark In) - jika masih ada lirik
            if (this.currentIndex < totalLyrics) {
                this.setStartTime(this.currentIndex, currentTime);
            } else {
                console.log("Lirik habis!");
                // Opsional: Pause audio jika lirik habis
            }
        }

        // 3. Update Tampilan (Highlight baris aktif)
        this.lyrics.highlightActiveLine(this.currentIndex);
    }

    // --- Helper Methods ---

    setStartTime(index, time) {
        const lyric = this.lyrics.getLyric(index);
        if (lyric) {
            lyric.startTime = time;
            console.log(`Baris ${index + 1} Mulai: ${time.toFixed(2)}`);
            // Update teks waktu di UI Lirik (akan kita buat methodnya nanti)
            this.lyrics.updateTimeDisplay(index); 
        }
    }

    setEndTime(index, time) {
        const lyric = this.lyrics.getLyric(index);
        if (lyric) {
            lyric.endTime = time;
            console.log(`Baris ${index + 1} Selesai: ${time.toFixed(2)}`);
            this.lyrics.updateTimeDisplay(index);
        }
    }

    createRegionForLyric(index) {
        const lyric = this.lyrics.getLyric(index);
        if (lyric && lyric.startTime !== null && lyric.endTime !== null) {
            // Panggil AudioManager untuk gambar kotak di waveform
            this.audio.addRegion(lyric.startTime, lyric.endTime, lyric.id);
        }
    }
}