let ac = null, soundOn = false, noise = null;
function boom(delay, size) {
  if (!soundOn || !ac) return; const t = ac.currentTime + Math.min(delay, 4), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.playbackRate.value = rr(.7, 1.1); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(70, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5 * size / 70, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + 1.6);
}

/* ---------- water: a mirror broken up by ripples ---------- */
