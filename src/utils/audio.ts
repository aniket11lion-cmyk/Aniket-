/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AlarmAudioEngine {
  private ctx: AudioContext | null = null;
  private intervalId: any = null;

  start() {
    this.stop();
    
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      console.warn('Web Audio API not supported in this browser.');
      return;
    }
    
    this.ctx = new AudioContextClass();
    
    let tickCount = 0;
    this.intervalId = setInterval(() => {
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      
      // Classic digital wrist watch chime pattern: beep-beep -- beep-beep --
      // Every 1 second (two beats block), we play beep-beep
      if (tickCount % 2 === 0) {
        this.playBeep(2400, 0.08, 0);       // first beep
        this.playBeep(2400, 0.08, 0.15);    // second beep
      }
      tickCount++;
    }, 500); // 500ms ticker, runs double beep every second
  }

  private playBeep(frequency: number, duration: number, delay: number) {
    if (!this.ctx) return;
    
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      // Use standard sine wave for a clean high pitched crystal beep
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, t);
      
      // Slight volume envelope to sound crisp
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(t);
      osc.stop(t + duration);
    } catch (e) {
      console.error('Error playing beep frequency:', e);
    }
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx) {
      try {
        if (this.ctx.state !== 'closed') {
          this.ctx.close();
        }
      } catch (e) {
        console.error('Error closing AudioContext:', e);
      }
      this.ctx = null;
    }
  }
}

export const alarmAudio = new AlarmAudioEngine();
