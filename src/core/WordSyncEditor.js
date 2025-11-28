// src/core/WordSyncEditor.js
import WaveSurfer from 'wavesurfer.js';

export class WordSyncEditor {
    constructor(modalSelector, audioManager, lyricsManager) {
        this.modal = document.querySelector(modalSelector);
        this.audioManager = audioManager;
        this.lyricsManager = lyricsManager;
        
        // UI
        this.containerText = this.modal.querySelector('#word-editor-text');
        this.waveformContainer = this.modal.querySelector('#word-waveform');
        this.btnClose = this.modal.querySelector('#btn-close-modal');
        this.btnSave = this.modal.querySelector('#btn-save-words');
        
        // State
        this.currentLine = null;
        this.currentLineIndex = -1;
        this.wavesurfer = null;
        this.audioFile = null;
        
        this.activeWordIndex = 0;
        this.isHolding = false;
        
        this.init();
    }

    init() {
        this.wavesurfer = WaveSurfer.create({
            container: this.waveformContainer,
            height: 100,
            waveColor: '#f1c40f',
            progressColor: '#d35400',
            cursorColor: '#fff',
            barWidth: 2,
            interact: false
        });

        this.btnClose.addEventListener('click', () => this.close());
        this.btnSave.addEventListener('click', () => this.saveAndClose());

        document.addEventListener('keydown', (e) => this.handleKeydown(e));
        document.addEventListener('keyup', (e) => this.handleKeyup(e));
    }

    // --- HELPER TOAST (BARU) ---
    showToast(message) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<span>✔</span> ${message}`;
        
        container.appendChild(toast);

        // Trigger animasi masuk (perlu sedikit delay agar transisi CSS jalan)
        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        // Hapus otomatis setelah 2.5 detik
        setTimeout(() => {
            toast.classList.remove('show');
            // Tunggu animasi CSS selesai baru hapus elemen
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }

    open(lineIndex, audioFile) {
        this.audioFile = audioFile;
        this.currentLineIndex = lineIndex;
        this.currentLine = this.lyricsManager.getLyric(lineIndex);

        if (!this.currentLine || !this.audioFile) return alert("Data invalid.");

        this.audioManager.wavesurfer.pause(); // Pause Main Audio
        this.modal.style.display = 'flex';
        this.activeWordIndex = 0;
        this.isHolding = false;
        
        if (!this.currentLine.words) {
             const cleanLine = this.currentLine.text.trim();
             this.currentLine.words = cleanLine.split(/\s+/).map(w => ({ 
                 text: w, startTime: null, endTime: null 
             }));
        }

        this.renderWords();

        this.wavesurfer.load(URL.createObjectURL(this.audioFile));
        this.wavesurfer.on('ready', () => {
            this.wavesurfer.zoom(50);
            const start = this.currentLine.startTime || 0;
            this.wavesurfer.setTime(Math.max(0, start - 0.5)); 
        });
        
        this.wavesurfer.on('timeupdate', (time) => {
             const start = this.currentLine.startTime || 0;
             const end = this.currentLine.endTime || this.wavesurfer.getDuration();
             if (time >= end) {
                 this.wavesurfer.pause();
                 this.wavesurfer.setTime(start); 
             }
        });
    }

    close() {
        this.modal.style.display = 'none';
        if (this.wavesurfer) this.wavesurfer.pause();
    }

    saveAndClose() {
        this.lyricsManager.saveToStorage();
        // GANTI ALERT DENGAN TOAST
        this.showToast("Timing kata tersimpan!");
        this.close();
    }

    renderWords() {
        this.containerText.innerHTML = '';
        if (!this.currentLine.words) return;

        this.currentLine.words.forEach((word, index) => {
            const span = document.createElement('span');
            span.textContent = word.text + ' ';
            span.style.padding = '5px 8px';
            span.style.borderRadius = '4px';
            span.style.margin = '0 2px';
            span.style.border = '1px solid transparent';
            
            if (word.startTime !== null && word.endTime !== null) {
                span.style.backgroundColor = 'rgba(46, 204, 113, 0.2)';
                span.style.borderColor = '#2ecc71';
                span.style.color = '#fff';
            } else if (index === this.activeWordIndex) {
                if (this.isHolding) {
                    span.style.backgroundColor = '#e74c3c';
                    span.style.color = 'white';
                    span.style.transform = 'scale(1.1)';
                } else {
                    span.style.backgroundColor = 'transparent';
                    span.style.borderBottom = '3px solid #f1c40f';
                    span.style.color = '#f1c40f';
                }
            } else {
                span.style.color = '#7f8c8d';
            }
            this.containerText.appendChild(span);
        });
    }

    handleKeydown(e) {
        if (this.modal.style.display === 'none') return;
        if (e.code === 'Space') {
            e.preventDefault();
            this.wavesurfer.playPause();
            return;
        }
        if (['ArrowDown', 'Enter'].includes(e.code)) {
            e.preventDefault();
            if (this.isHolding) return; 
            this.isHolding = true;
            this.markWordStart();
        }
        if (e.code === 'Escape') this.close();
    }

    handleKeyup(e) {
        if (this.modal.style.display === 'none') return;
        if (['ArrowDown', 'Enter'].includes(e.code)) {
            e.preventDefault();
            if (this.isHolding) {
                this.isHolding = false;
                this.markWordEnd();
            }
        }
    }

    markWordStart() {
        const words = this.currentLine.words;
        if (!words || this.activeWordIndex >= words.length) return;
        const time = this.wavesurfer.getCurrentTime();
        words[this.activeWordIndex].startTime = time;
        words[this.activeWordIndex].endTime = null; 
        this.renderWords();
    }

    markWordEnd() {
        const words = this.currentLine.words;
        if (!words || this.activeWordIndex >= words.length) return;
        
        const time = this.wavesurfer.getCurrentTime();
        if (time > words[this.activeWordIndex].startTime) {
            words[this.activeWordIndex].endTime = time;
        } else {
            words[this.activeWordIndex].endTime = words[this.activeWordIndex].startTime + 0.1;
        }

        // Silent Save (Simpan ke storage setiap selesai 1 kata biar aman)
        this.lyricsManager.saveToStorage();

        this.activeWordIndex++;
        this.renderWords();
    }
}