// src/core/SyncEngine.js

export class SyncEngine {
    constructor(audioManager, lyricsManager) {
        this.audio = audioManager;
        this.lyrics = lyricsManager;
        this.currentIndex = -1; 
        
        // Status: True = Sedang di dalam baris lirik, False = Sedang di Gap/Instrumental
        this.isRecordingPhrase = false; 
    }

    /**
     * MARK IN ('i')
     * Fungsi: Memulai baris lirik baru.
     */
    markIn() {
        const currentTime = this.audio.getCurrentTime();
        const totalLyrics = this.lyrics.lyrics.length;

        if (totalLyrics === 0) return console.warn("Upload lirik dulu!");

        // KASUS A: Baru Pertama Kali Mulai
        if (this.currentIndex === -1) {
            this.currentIndex = 0;
            this.startPhrase(this.currentIndex, currentTime);
            return;
        }

        // KASUS B: Sedang Merekam (Legato/Sambung)
        // Tutup baris lama, langsung buka baris baru
        if (this.isRecordingPhrase) {
            this.endPhrase(this.currentIndex, currentTime);
            this.currentIndex++;
            
            if (this.currentIndex < totalLyrics) {
                this.startPhrase(this.currentIndex, currentTime);
            } else {
                console.log("Lirik Habis.");
                this.isRecordingPhrase = false;
            }
        } 
        // KASUS C: Sedang Istirahat/Gap (Staccato)
        // Mulai baris baru dari posisi saat ini
        else {
            if (this.currentIndex < totalLyrics) {
                this.startPhrase(this.currentIndex, currentTime);
            }
        }
    }

    /**
     * MARK OUT ('o')
     * Fungsi: Mengakhiri baris lirik saat ini dan masuk ke mode diam (Gap).
     */
    markOut() {
        // Hanya bisa Out kalau sedang In
        if (!this.isRecordingPhrase) return;

        const currentTime = this.audio.getCurrentTime();
        
        // 1. Tutup baris sekarang
        this.endPhrase(this.currentIndex, currentTime);
        
        // 2. Siapkan index untuk baris berikutnya (tapi jangan dimulai dulu)
        this.currentIndex++;
        
        // 3. Masuk mode istirahat
        this.isRecordingPhrase = false;
        console.log("Mark Out (Gap Instrumental dimulai)");
        
        // 4. Matikan highlight di UI
        this.lyrics.highlightActiveLine(-1);
    }

    // --- Helper Methods Internal ---

    startPhrase(index, time) {
        const lyric = this.lyrics.getLyric(index);
        if (lyric) {
            lyric.startTime = time;
            lyric.endTime = null; // Reset end time
            this.lyrics.updateTimeDisplay(index);
            
            this.lyrics.highlightActiveLine(index);
            this.isRecordingPhrase = true;
            console.log(`Start Line ${index + 1} at ${time.toFixed(2)}`);
        }
    }

    endPhrase(index, time) {
        const lyric = this.lyrics.getLyric(index);
        if (lyric) {
            // Validasi: Waktu akhir harus setelah waktu mulai
            if (time > lyric.startTime) {
                lyric.endTime = time;
                this.lyrics.updateTimeDisplay(index);
                // Gambar visual di waveform
                this.audio.addRegion(lyric.startTime, lyric.endTime, lyric.id);
            }
        }
    }

    /**
     * Resync: Menentukan posisi index dan status recording saat user melakukan Seek
     */
    resyncIndex(time) {
        const allLyrics = this.lyrics.lyrics;
        let foundIndex = -1;
        let insideLyric = false;

        for (let i = 0; i < allLyrics.length; i++) {
            const l = allLyrics[i];
            
            // Cek 1: Apakah kursor ada DI DALAM rentang lirik yang sudah jadi?
            if (l.startTime !== null && l.endTime !== null) {
                if (time >= l.startTime && time <= l.endTime) {
                    foundIndex = i;
                    insideLyric = true;
                    break;
                }
            }
            
            // Cek 2: Apakah kursor ada SETELAH start time lirik ini?
            // (Digunakan untuk mencari lirik terakhir yang dilewati jika berada di gap)
            if (l.startTime !== null && l.startTime <= time) {
                foundIndex = i;
            }
        }

        if (insideLyric) {
            // Kursor di tengah lirik
            this.currentIndex = foundIndex;
            this.isRecordingPhrase = true;
            this.lyrics.highlightActiveLine(this.currentIndex);
        } else {
            // Kursor di area kosong (Gap) atau lirik belum di-set end-nya
            if (foundIndex !== -1) {
                // Kita berada setelah lirik 'foundIndex', bersiap untuk lirik berikutnya
                this.currentIndex = foundIndex + 1;
            } else {
                this.currentIndex = 0;
            }
            this.isRecordingPhrase = false;
            this.lyrics.highlightActiveLine(-1); // Matikan highlight
        }

        // Safety cap
        if (this.currentIndex >= allLyrics.length) this.currentIndex = allLyrics.length;
        
        console.log(`Resync: Index ${this.currentIndex}, Recording: ${this.isRecordingPhrase}`);
    }
}