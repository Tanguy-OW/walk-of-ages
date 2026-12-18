'use strict';
// Les sons, fabriqués par le navigateur (aucun fichier audio pour l'instant).
(function (OA) {
  let ac = null, sortie = null, vent = null, actif = true;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    sortie = ac.createGain();
    sortie.gain.value = actif ? 0.8 : 0;
    sortie.connect(ac.destination);
  }

  function ton(f0, f1, dur, type, vol, retard) {
    if (!ac) return;
    const t = ac.currentTime + (retard || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(sortie);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function bruit(dur, freq, vol, q, retard, type) {
    if (!ac) return;
    const t = ac.currentTime + (retard || 0), n = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf;
    f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(sortie);
    s.start(t);
  }

  const SONS = {
    coup: () => bruit(0.12, 1400, 0.22, 0.8),
    impact: () => { bruit(0.09, 500, 0.5, 1); ton(170, 60, 0.11, 'triangle', 0.4); },
    impactBoss: () => { bruit(0.1, 320, 0.55, 1); ton(120, 45, 0.14, 'triangle', 0.5); },
    parade: () => { ton(1500, 900, 0.16, 'square', 0.14); ton(2200, 1800, 0.22, 'sine', 0.2); bruit(0.06, 3000, 0.3, 2); },
    bloque: () => { bruit(0.08, 900, 0.4, 2); ton(300, 180, 0.08, 'square', 0.12); },
    blesse: () => { ton(240, 80, 0.2, 'sawtooth', 0.26); bruit(0.12, 700, 0.35, 1); },
    mort: () => { ton(220, 50, 0.9, 'sawtooth', 0.26); },
    or: () => ton(1250, 1900, 0.07, 'sine', 0.13),
    potion: () => { ton(500, 900, 0.18, 'sine', 0.22); ton(700, 1300, 0.2, 'sine', 0.16, 0.08); },
    potionPrise: () => ton(600, 800, 0.1, 'sine', 0.16),
    objet: () => { ton(520, 780, 0.12, 'triangle', 0.22); ton(780, 1040, 0.16, 'triangle', 0.2, 0.1); },
    arme: () => { ton(392, 392, 0.14, 'triangle', 0.26); ton(523, 523, 0.14, 'triangle', 0.26, 0.12); ton(784, 784, 0.3, 'triangle', 0.26, 0.24); },
    coffre: () => { bruit(0.15, 300, 0.5, 1); ton(200, 120, 0.12, 'square', 0.14); },
    niveau: () => { [392, 494, 587, 784].forEach((f, i) => ton(f, f, 0.26, 'triangle', 0.26, i * 0.11)); },
    feu: () => { bruit(0.5, 800, 0.22, 0.6); ton(330, 440, 0.3, 'sine', 0.16); },
    rugit: () => { ton(110, 55, 0.95, 'sawtooth', 0.4); bruit(0.9, 220, 0.6, 0.7); },
    grogne: () => { ton(150, 95, 0.22, 'sawtooth', 0.14); },
    coupEnnemi: () => bruit(0.12, 800, 0.22, 0.8),
    lancer: () => bruit(0.18, 2200, 0.2, 1.5),
    choc: () => { bruit(0.4, 150, 0.9, 0.7); ton(90, 35, 0.4, 'sine', 0.6); },
    ecrase: () => { bruit(0.45, 120, 0.9, 0.7); ton(80, 30, 0.45, 'sine', 0.6); },
    saut: () => bruit(0.25, 1000, 0.2, 0.8),
    special: () => { bruit(0.4, 180, 0.9, 0.7); ton(140, 40, 0.4, 'triangle', 0.6); },
    bossMort: () => { ton(130, 35, 1.6, 'sawtooth', 0.4); bruit(1.2, 200, 0.5, 0.6); },
    victoire: () => { [392, 523, 659, 784, 1047].forEach((f, i) => ton(f, f, 0.4, 'triangle', 0.24, i * 0.16)); },
    gameover: () => { [330, 262, 196].forEach((f, i) => ton(f, f * 0.97, 0.5, 'triangle', 0.24, i * 0.3)); },
    clic: () => ton(700, 500, 0.05, 'square', 0.06),
    barrit: () => { ton(190, 520, 0.32, 'sawtooth', 0.3); ton(520, 300, 0.75, 'sawtooth', 0.3, 0.3); bruit(1.0, 620, 0.4, 1.2); },
    masse: () => { bruit(0.3, 160, 0.8, 0.7); ton(105, 40, 0.3, 'sine', 0.5); },
    tison: () => { bruit(0.28, 900, 0.5, 0.6); ton(260, 90, 0.2, 'triangle', 0.3); },
    // La détonation d'une arme à feu : un claquement sec, puis le grondement de la poudre.
    tir: () => { bruit(0.08, 2600, 0.7, 1.2); bruit(0.35, 260, 0.6, 0.8); ton(150, 50, 0.25, 'sine', 0.35); },
    // La rafale : un claquement court et sec à chaque balle.
    rafale: () => { bruit(0.05, 2200, 0.45, 1.3); ton(120, 60, 0.06, 'square', 0.12); },
    achat: () => { ton(880, 880, 0.09, 'triangle', 0.2); ton(1320, 1320, 0.2, 'triangle', 0.2, 0.08); },
  };

  function jouer(nom) { if (ac && actif && SONS[nom]) SONS[nom](); }

  // Le vent : un souffle continu sous le niveau.
  function souffler(oui) {
    if (!ac) return;
    if (oui && !vent) {
      const n = ac.sampleRate * 3, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      let v = 0;
      for (let i = 0; i < n; i++) { v = v * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = v * 6; }
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = buf; s.loop = true;
      f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.5;
      g.gain.value = 0.16;
      s.connect(f); f.connect(g); g.connect(sortie);
      s.start();
      vent = { s, g };
    } else if (!oui && vent) { vent.s.stop(); vent = null; }
  }

  function regler(oui) {
    actif = !!oui;
    if (sortie) sortie.gain.value = actif ? 0.8 : 0;
  }

  OA.son = { init, jouer, souffler, regler, estActif: () => actif, contexte: () => ac };
})(globalThis.OA);
