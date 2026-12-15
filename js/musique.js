'use strict';
// La musique d'ambiance, jouée note à note par le navigateur (aucun fichier audio) :
// un bourdon grave, des tambours de peau, un hochet, une flûte d'os qui improvise sur cinq notes.
// Cinq humeurs : « camp » (calme), « niveau » (marche), « combat » (l'arène se ferme), « boss » (basse, corne, tambours serrés)
// et « rage » (le boss blessé à mort : plus vite, plus haut, roulements).
(function (OA) {
  const GAMME = [0, 3, 5, 7, 10]; // pentatonique mineure
  const MODES = {
    camp: { bpm: 58, grave: [0, 10], medium: [], hochet: 0, flute: 0.9, corne: false, bourdon: 0.1, filtre: 230 },
    niveau: { bpm: 92, grave: [0, 3, 6, 8, 11], medium: [4, 12, 14], hochet: 1, flute: 0.6, corne: false, bourdon: 0.085, filtre: 260 },
    combat: { bpm: 108, grave: [0, 3, 6, 8, 10, 11, 14], medium: [4, 12, 13, 15], hochet: 2, flute: 0.35, corne: false, bourdon: 0.1, filtre: 300, basse: [0, 0, 0, 3, 0, 0, 5, 3] },
    boss: { bpm: 128, grave: [0, 2, 3, 6, 8, 10, 11, 14], medium: [4, 7, 12, 15], hochet: 2, flute: 0, corne: true, bourdon: 0.12, filtre: 360, basse: [0, 0, 12, 0, 3, 0, 10, 7], roulement: 4 },
    rage: { bpm: 146, grave: [0, 1, 2, 3, 6, 8, 9, 10, 11, 14], medium: [4, 5, 7, 12, 13, 15], hochet: 2, flute: 0, corne: true, bourdon: 0.14, filtre: 460, basse: [0, 12, 0, 10, 0, 7, 3, 5], roulement: 2, ton: 2 },
  };
  const CORNE = [0, 0, 1, 0, -2, 0, 1, 3]; // la phrase de la corne, en demi-tons, une note par cycle
  const VOLUME = 0.55;

  // E : la « scène » sonore en cours (le vrai contexte audio, ou un contexte de test hors ligne).
  let E = null, actif = true, voulu = null, tonVoulu = 0, minuteur = null;
  let mode = null, ton = 0, pas = 0, tProchain = 0, phrase = [], graine = 1;
  const compte = { tambours: 0, flute: 0, corne: 0 };

  function alea() { graine = (graine * 1664525 + 1013904223) % 4294967296; return graine / 4294967296; }
  const racine = () => 146.83 * Math.pow(2, (ton + ((mode && MODES[mode].ton) || 0)) / 12); // ré, décalé selon le niveau
  function freqFlute(degre) { return racine() * 2 * Math.pow(2, (GAMME[degre % 5] + 12 * Math.floor(degre / 5)) / 12); }

  function monter(ac, sortieFinale) {
    const bus = ac.createGain(), comp = ac.createDynamicsCompressor(), echo = ac.createDelay(1), retour = ac.createGain(), voile = ac.createBiquadFilter();
    bus.gain.value = VOLUME;
    bus.connect(comp); comp.connect(sortieFinale);
    echo.delayTime.value = 0.41; retour.gain.value = 0.32; voile.type = 'lowpass'; voile.frequency.value = 1700;
    echo.connect(voile); voile.connect(retour); retour.connect(echo); voile.connect(bus);
    const n = ac.sampleRate, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return { ac, bus, echo, bruit: buf, bourdon: null };
  }

  // ---------- Les instruments ----------
  function tambour(t, vol, f0, long) {
    const ac = E.ac, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t + 0.2);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + long);
    o.connect(g); g.connect(E.bus);
    o.start(t); o.stop(t + long + 0.02);
    souffle(t, 0.05, 'lowpass', 420, 1, vol * 0.5, E.bus); // le claquement de la peau
    compte.tambours++;
  }
  function souffle(t, dur, type, freq, q, vol, vers) {
    const ac = E.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = E.bruit; s.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(vers);
    s.start(t, Math.random() * 0.9); s.stop(t + dur + 0.02);
  }
  function flute(t, f, dur) {
    const ac = E.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
    const vib = ac.createOscillator(), vg = ac.createGain();
    o.type = 'sine'; o2.type = 'triangle';
    o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.07); // l'attaque par en dessous, comme un souffle
    o2.frequency.value = f * 2; g2.gain.value = 0.1;
    vib.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.008, t + Math.min(dur, 0.45));
    vib.connect(vg); vg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.15, t + 0.06);
    g.gain.setValueAtTime(0.15, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.25);
    o.connect(g); o2.connect(g2); g2.connect(g);
    g.connect(E.bus); g.connect(E.echo);
    for (const n of [o, o2, vib]) { n.start(t); n.stop(t + dur + 0.3); }
    souffle(t, dur * 0.8 + 0.1, 'bandpass', f * 2.5, 4, 0.035, E.echo);
    compte.flute++;
  }
  function corne(t, f, dur) {
    const ac = E.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.006;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(260, t); fl.frequency.linearRampToValueAtTime(620, t + dur * 0.5); fl.frequency.linearRampToValueAtTime(300, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.18); g.gain.setValueAtTime(0.13, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.2);
    o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(E.bus); g.connect(E.echo);
    for (const n of [o, o2]) { n.start(t); n.stop(t + dur + 0.25); }
    compte.corne++;
  }

  // La basse : une corde grave et sèche qui martèle un motif obstiné, deux croches par note.
  function basse(t, f, dur) {
    const ac = E.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f / 2;
    fl.type = 'lowpass'; fl.Q.value = 6; fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(160, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(E.bus);
    for (const n of [o, o2]) { n.start(t); n.stop(t + dur + 0.05); }
    compte.basse = (compte.basse || 0) + 1;
  }

  // Le bourdon : une note grave tenue tout le temps, avec sa quinte.
  function reglerBourdon(M, t) {
    const ac = E.ac;
    if (!E.bourdon) {
      const g = ac.createGain(), fl = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain(), os = [];
      fl.type = 'lowpass'; fl.frequency.value = 240; g.gain.value = 0.0001;
      for (let i = 0; i < 3; i++) { const o = ac.createOscillator(); o.type = i === 2 ? 'sine' : 'sawtooth'; o.connect(fl); o.start(t); os.push(o); }
      lfo.frequency.value = 0.08; lg.gain.value = 50; lfo.connect(lg); lg.connect(fl.frequency); lfo.start(t);
      fl.connect(g); g.connect(E.bus);
      E.bourdon = { g, fl, os };
    }
    const b = E.bourdon, f = racine() / 2;
    [f, f * 1.498, f / 2].forEach((v, i) => b.os[i].frequency.setTargetAtTime(v, t, 0.4));
    b.fl.frequency.setTargetAtTime(M ? M.filtre : 200, t, 0.6);
    b.g.gain.setTargetAtTime(M ? M.bourdon : 0.0001, t, M ? 0.9 : 0.4);
  }

  // La flûte improvise une petite phrase par cycle, puis retombe sur la note de repos.
  function composer(M) {
    phrase = [];
    if (alea() > M.flute) return;
    let d = [0, 2, 3, 4, 5][Math.floor(alea() * 5)], p = alea() < 0.5 ? 0 : 2;
    const n = 3 + Math.floor(alea() * 4);
    for (let k = 0; k < n && p < 15; k++) {
      const len = [1, 2, 2, 3, 4][Math.floor(alea() * 5)];
      phrase.push({ p, len: Math.min(len, 16 - p), d });
      p += len;
      d = Math.max(0, Math.min(8, d + [-2, -1, -1, 1, 1, 2][Math.floor(alea() * 6)]));
    }
    const f = phrase[phrase.length - 1];
    f.d = alea() < 0.6 ? (f.d >= 4 ? 5 : 0) : 3;
    f.len = Math.max(f.len, 3);
  }

  // Un pas = une croche. Seize pas font un cycle.
  function jouerPas(t) {
    const M = MODES[mode], dp = 60 / M.bpm / 2, i = pas % 16, cycle = Math.floor(pas / 16);
    if (i === 0) composer(M);
    if (M.grave.includes(i)) tambour(t, i === 0 ? 0.55 : 0.4, 92, 0.42);
    if (M.medium.includes(i)) tambour(t, 0.26, 172, 0.2);
    if (M.hochet && (M.hochet === 2 || i % 2 === 1)) souffle(t, 0.045, 'highpass', 6000, 0.7, i % 2 === 1 ? 0.07 : 0.035, E.bus);
    for (const n of phrase) if (n.p === i) flute(t, freqFlute(n.d), n.len * dp * 0.92);
    if (M.basse && i % 2 === 0) basse(t, racine() / 2 * Math.pow(2, M.basse[(i / 2) % M.basse.length] / 12), dp * 1.8);
    // Le roulement de tambours qui relance, à la fin de certains cycles.
    if (M.roulement && cycle % M.roulement === M.roulement - 1 && i >= 12) { tambour(t, 0.3, 120, 0.15); tambour(t + dp / 2, 0.34, 130, 0.15); }
    if (M.corne) {
      if (i === 0) corne(t, racine() * Math.pow(2, CORNE[cycle % CORNE.length] / 12), dp * 7);
      if (i % 2 === 0) tambour(t, 0.16, 73, 0.16); // le pas lourd qui approche
    }
    pas++;
    return dp;
  }

  function tic() {
    if (!E || !mode) return;
    const ac = E.ac;
    if (tProchain < ac.currentTime) tProchain = ac.currentTime + 0.05;
    while (tProchain < ac.currentTime + 0.5) tProchain += jouerPas(tProchain);
  }

  function appliquer() {
    if (!E) {
      const ac = OA.son.contexte();
      if (!ac) return;
      E = monter(ac, ac.destination);
      E.bus.gain.value = actif ? VOLUME : 0;
    }
    if (voulu === mode && tonVoulu === ton) return;
    mode = voulu; ton = tonVoulu; pas = 0; phrase = [];
    tProchain = E.ac.currentTime + 0.12;
    reglerBourdon(mode ? MODES[mode] : null, E.ac.currentTime);
    if (mode && !minuteur) minuteur = setInterval(tic, 80);
    if (!mode && minuteur) { clearInterval(minuteur); minuteur = null; }
  }

  // nom : 'camp', 'niveau', 'boss' ou null (silence). t : décalage de hauteur, en demi-tons.
  function jouer(nom, t) { voulu = nom && MODES[nom] ? nom : null; tonVoulu = t || 0; appliquer(); }
  function regler(oui) { actif = !!oui; if (E) E.bus.gain.setTargetAtTime(actif ? VOLUME : 0, E.ac.currentTime, 0.05); }

  // Pour les tests : fabrique quelques secondes de musique sans la jouer, et mesure ce qui en sort.
  async function essai(nom, secondes, t) {
    const OC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
    const oc = new OC(1, Math.floor(44100 * secondes), 44100);
    const garde = { E, mode, ton, pas, tProchain, phrase, graine };
    const avant = Object.assign({}, compte);
    E = monter(oc, oc.destination); mode = nom; ton = t || 0; pas = 0; phrase = []; graine = 7;
    reglerBourdon(MODES[nom], 0);
    let tp = 0.05;
    while (tp < secondes) tp += jouerPas(tp);
    const notes = { tambours: compte.tambours - avant.tambours, flute: compte.flute - avant.flute, corne: compte.corne - avant.corne };
    ({ E, mode, ton, pas, tProchain, phrase, graine } = garde);
    Object.assign(compte, avant);
    const d = (await oc.startRendering()).getChannelData(0);
    let pic = 0, somme = 0, muets = 0, fen = 0;
    const F = 22050;
    for (let i = 0; i < d.length; i += F) {
      let s = 0;
      for (let k = i; k < Math.min(d.length, i + F); k++) { const v = d[k]; s += v * v; if (Math.abs(v) > pic) pic = Math.abs(v); if (!Number.isFinite(v)) return { erreur: 'valeur invalide' }; }
      somme += s; fen++;
      if (Math.sqrt(s / F) < 0.004) muets++;
    }
    return { mode: nom, secondes, pic: +pic.toFixed(3), volumeMoyen: +Math.sqrt(somme / d.length).toFixed(4), demiSecondesMuettes: muets + '/' + fen, notes };
  }

  OA.musique = { jouer, regler, reveiller: appliquer, essai, estActive: () => actif, mode: () => mode };
})(globalThis.OA);
