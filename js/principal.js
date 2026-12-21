'use strict';
// Le chef d'orchestre : clavier, boucle de jeu, affichage en jeu, écrans et sauvegarde.
(function (OA) {
  // Avec « ?essai » au bout de l'adresse, le jeu range sa sauvegarde à part : les tests ne touchent jamais à la vraie partie.
  const ESSAI = /[?&]essai\b/.test(location.search) ? '.essai' : '';
  // Les outils de test (camp, pause, « ?epoque=N ») ne servent qu'avec « ?essai » : la version publique ne les montre pas.
  const OUTILS = !!ESSAI;
  const CLE = 'os-et-acier.sauvegarde.v1' + ESSAI, CLE_REGLAGES = 'os-et-acier.reglages.v1';
  const NIVEAUX = OA.NIVEAUX;
  const $ = (id) => document.getElementById(id);
  const niveauDe = OA.jeu.niveauDe;

  // Ce qui appartient en propre à un héros : chacun repart de zéro.
  const PROPRE = ['xp', 'or', 'armes', 'arme', 'peintures', 'peinture', 'ameliorations', 'niveau'];
  const premierNiveau = (id) => Math.max(0, NIVEAUX.findIndex((n) => n.heros === id));
  function persoNeuf(id) {
    const a = OA.PERSOS[id].arme;
    return { xp: 0, or: 0, armes: [a], arme: a, peintures: ['ocre'], peinture: 'ocre', ameliorations: {}, niveau: premierNiveau(id) };
  }
  // heros : le héros en jeu (ses biens sont à la racine de la sauvegarde). banc : les biens des autres héros, en attente.
  function saveDefaut() {
    return Object.assign(persoNeuf('cro'), { difficulte: null, heros: 'cro', banc: {}, niveaux: {}, heritier: false, parties: 0, conseils: {}, version: 2 });
  }
  function changerHeros(id) {
    if (!OA.PERSOS[id] || id === save.heros) return;
    const range = {};
    for (const k of PROPRE) range[k] = save[k];
    save.banc[save.heros] = range;
    Object.assign(save, save.banc[id] || persoNeuf(id));
    delete save.banc[id];
    save.heros = id;
    OA.HEROS = OA.PERSOS[id];
    habiller();
  }
  // Les menus et la fiche du héros prennent l'habillage de son âge (style.css, body[data-age]).
  function habiller() { if (save && document.body.dataset.age !== save.heros) document.body.dataset.age = save.heros; }
  function charger() {
    try {
      const s = JSON.parse(localStorage.getItem(CLE));
      if (s && typeof s === 'object') {
        const r = Object.assign(saveDefaut(), s);
        // Une bourse ou une expérience illisible (« null ») repart de zéro au lieu de s'afficher telle quelle.
        for (const p of [r, ...Object.values(r.banc || {})]) for (const k of ['or', 'xp']) if (p && !Number.isFinite(p[k])) p[k] = 0;
        // Les sauvegardes d'avant le niveau 2 ne connaissaient qu'un seul niveau.
        if (s.victoires && !s.niveaux) r.niveaux = { vallee: { victoires: s.victoires, meilleurTemps: s.meilleurTemps || null } };
        // Depuis que l'acte compte quatre niveaux, le camp propose le premier niveau ouvert qui n'est pas encore terminé.
        if (r.version !== 2) {
          r.version = 2;
          const fini = (n) => !!(r.niveaux[n.id] && r.niveaux[n.id].victoires);
          let i = NIVEAUX.findIndex((n, k) => !fini(n) && (k === 0 || fini(NIVEAUX[k - 1])));
          if (i < 0) i = NIVEAUX.length - 1;
          r.niveau = i;
        }
        if (!OA.PERSOS[r.heros]) r.heros = 'cro';
        // Les armes retirées du jeu (lames de silex, épieu d'ivoire) disparaissent aussi des anciennes sauvegardes.
        // Un héros sans arme valable retrouve son arme de départ.
        for (const [id, b] of [[r.heros, r], ...Object.entries(r.banc || {})]) {
          if (!b || !OA.PERSOS[id]) continue;
          b.armes = Array.isArray(b.armes) ? b.armes.filter((a) => OA.ARMES[a]) : [];
          if (!b.armes.length) b.armes = [OA.PERSOS[id].arme];
          if (!b.armes.includes(b.arme)) b.arme = b.armes[0];
        }
        if (!NIVEAUX[r.niveau] || NIVEAUX[r.niveau].heros !== r.heros) r.niveau = premierNiveau(r.heros);
        return r;
      }
    } catch (e) { /* pas de sauvegarde */ }
    return saveDefaut();
  }
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch (e) { /* stockage indisponible */ } }

  const reglages = { son: true, musique: true };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem(CLE_REGLAGES)) || {}); } catch (e) { /* réglages par défaut */ }
  function appliquerReglages() {
    OA.son.regler(reglages.son); OA.musique.regler(reglages.musique);
    $('b-son').textContent = 'Bruitages : ' + (reglages.son ? 'oui' : 'non');
    $('b-musique').textContent = 'Musique : ' + (reglages.musique ? 'oui' : 'non');
    try { localStorage.setItem(CLE_REGLAGES, JSON.stringify(reglages)); } catch (e) { /* stockage indisponible */ }
  }

  let save = charger();
  OA.HEROS = OA.PERSOS[save.heros];
  let N = NIVEAUX[save.niveau], P = null, ecran = 'titre', dernier = 0, tFin = 0;
  const touches = {}, appuis = {};
  const chrono = { avance: 0, annonce: 0, conseil: 0, intro: 0 };

  const record = (n) => save.niveaux[n.id] || { victoires: 0, meilleurTemps: null };
  // Le premier niveau d'un héros est toujours ouvert ; les suivants s'ouvrent en terminant celui d'avant.
  const ouvert = (i) => !!save.toutOuvert || !NIVEAUX[i - 1] || NIVEAUX[i - 1].heros !== NIVEAUX[i].heros || record(NIVEAUX[i - 1]).victoires > 0 || record(NIVEAUX[i]).victoires > 0;
  const nom = () => OA.HEROS.nom;
  const duHeros = () => NIVEAUX.map((n, i) => ({ n, i })).filter((v) => v.n.heros === save.heros);
  // Un acte est fini quand son dernier niveau a été gagné.
  const acteFini = (id = save.heros) => { const l = NIVEAUX.filter((n) => n.heros === id); return l.length > 0 && record(l[l.length - 1]).victoires > 0; };
  // Les héros ouverts : Dominique d'office, le légionnaire avec l'ancien « heritier », les suivants dans save.ouverts.
  const estOuvert = (id) => id === 'cro' || (!!save.toutOuvert && !!OA.PERSOS[id]) || (id === 'rome' && save.heritier) || (save.ouverts || []).includes(id);
  const ouvrirHeros = (id) => { if (id === 'rome') save.heritier = true; else if (!estOuvert(id)) save.ouverts = (save.ouverts || []).concat(id); };
  // Le héros qui vient après le dernier ouvert, s'il existe dans le jeu.
  const suivant = () => OA.ORDRE.find((id) => !estOuvert(id) && OA.PERSOS[id]);
  const avant = (id) => OA.ORDRE[OA.ORDRE.indexOf(id) - 1];

  // ---------- Clavier ----------
  const JEU = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyK', 'KeyL', 'KeyI', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyQ', 'KeyE', 'KeyN'];
  // Code secret (SHIBAINU) : tapé au clavier sur n'importe quel menu, ou saisi dans l'écran « Code secret ».
  const CODE = 'SHIBAINU';
  let codeTape = '';
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter') { const b = document.querySelector('#panneau button.principal'); if (b) b.click(); } return; }
    if (ecran !== 'jeu' && e.key && e.key.length === 1) {
      codeTape = (codeTape + e.key.toUpperCase()).slice(-CODE.length);
      if (codeTape === CODE) { codeTape = ''; activerCode(); return; }
    }
    if (JEU.includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    touches[e.code] = true; appuis[e.code] = true;
    if (ecran === 'jeu') { if (e.code === 'Escape' || e.code === 'KeyP') ecranPause(); }
    else if (e.code === 'Escape' && ecran === 'pause') ACTIONS.reprendre();
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { const b = document.querySelector('#panneau button.principal'); if (b) b.click(); }
  });
  addEventListener('keyup', (e) => { touches[e.code] = false; });
  addEventListener('blur', () => { for (const k in touches) touches[k] = false; if (typeof stickRepos === 'function') stickRepos(); if (ecran === 'jeu') ecranPause(); });

  // ---------- Écran tactile ----------
  // Sur téléphone ou tablette : un joystick sous le pouce gauche, les boutons d'action sous le pouce droit.
  // Les boutons font comme des touches du clavier : toucher « Frapper », c'est appuyer sur J.
  let tactile = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const stick = { id: null, ox: 0, oy: 0, mx: 0, my: 0 };
  function modeTactile(oui) {
    if (tactile === oui) return;
    tactile = oui;
    document.body.classList.toggle('tactile', oui);
    cache.nA = null;
    $('b-pause').textContent = oui ? 'Pause' : 'Pause (Échap)';
    if (ecran === 'titre' || ecran === 'pause') $('panneau').querySelectorAll('.touches').forEach((el) => { el.outerHTML = aide(); });
  }
  addEventListener('touchstart', () => modeTactile(true), { passive: true });
  // Sur iPhone, Safari agrandit la page quand on touche deux fois de suite (trois coups de « Frapper »)
  // ou quand on pince l'écran : on l'en empêche partout, sauf sur les écrans du camp, qu'on fait défiler du doigt.
  const libre = (e) => e.target.closest && e.target.closest('#ecran, button');
  document.addEventListener('touchend', (e) => { if (!libre(e)) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || !libre(e)) e.preventDefault(); }, { passive: false });
  for (const g of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
  addEventListener('keydown', (e) => { if (JEU.includes(e.code)) modeTactile(false); });
  const BOUTONS = { 'a-frapper': 'KeyJ', 'a-special': 'KeyK', 'a-garde': 'KeyL', 'a-potion': 'KeyI', 'a-arme': 'KeyE', 'a-navette': 'KeyN' };
  for (const id in BOUTONS) {
    const el = $(id), c = BOUTONS[id];
    const lacher = (e) => { touches[c] = false; el.classList.remove('appui'); try { el.releasePointerCapture(e.pointerId); } catch (x) { /* déjà relâché */ } };
    el.addEventListener('pointerdown', (e) => {
      if (!tactile) return;
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* rien */ }
      touches[c] = true; appuis[c] = true; el.classList.add('appui');
      if (navigator.vibrate) navigator.vibrate(12);
    });
    el.addEventListener('pointerup', lacher);
    el.addEventListener('pointercancel', lacher);
  }
  const zone = $('t-zone'), socle = $('t-socle'), pouce = $('t-pouce'), RAYON = 52;
  function placerStick(x, y, dx, dy) {
    socle.style.transform = 'translate(' + (x - RAYON) + 'px,' + (y - RAYON) + 'px)';
    pouce.style.transform = 'translate(' + (dx) + 'px,' + (dy) + 'px)';
  }
  function stickRepos() {
    stick.id = null; stick.mx = stick.my = 0; socle.classList.remove('actif');
    placerStick(zone.clientWidth * 0.32, zone.clientHeight - 110, 0, 0);
  }
  zone.addEventListener('pointerdown', (e) => {
    if (stick.id !== null) return;
    e.preventDefault();
    try { zone.setPointerCapture(e.pointerId); } catch (x) { /* rien */ }
    const r = zone.getBoundingClientRect();
    stick.id = e.pointerId; stick.ox = e.clientX - r.left; stick.oy = e.clientY - r.top;
    socle.classList.add('actif');
    placerStick(stick.ox, stick.oy, 0, 0);
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stick.id) return;
    const r = zone.getBoundingClientRect();
    let dx = e.clientX - r.left - stick.ox, dy = e.clientY - r.top - stick.oy;
    const d = Math.hypot(dx, dy);
    if (d > RAYON) {
      // Le pouce va trop loin : le joystick le suit, pour qu'on n'ait jamais à revenir en arrière.
      const k = (d - RAYON) / d; stick.ox += dx * k; stick.oy += dy * k; dx -= dx * k; dy -= dy * k;
    }
    const m = Math.hypot(dx, dy);
    stick.mx = m > 12 ? dx / m : 0; stick.my = m > 12 ? dy / m : 0;
    placerStick(stick.ox, stick.oy, dx, dy);
  });
  const finStick = (e) => { if (e.pointerId === stick.id) stickRepos(); };
  zone.addEventListener('pointerup', finStick);
  zone.addEventListener('pointercancel', finStick);
  addEventListener('resize', () => { if (stick.id === null) stickRepos(); });
  // Sur Android, le jeu passe en plein écran et à l'horizontale (l'iPhone ne le permet pas : la page reste dans Safari).
  function pleinEcran() {
    if (!tactile || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    document.documentElement.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => { /* refusé : on joue quand même */ });
  }

  function lire() {
    const t = (c) => !!touches[c], a = (c) => !!appuis[c];
    if (stick.id !== null && (stick.mx || stick.my)) {
      return { mx: stick.mx, my: stick.my, attaque: a('KeyJ'), tient: t('KeyJ'), special: a('KeyK'), garde: t('KeyL'), potion: a('KeyI'), arme: a('KeyE') ? 1 : 0, navette: a('KeyN') };
    }
    return {
      mx: (t('ArrowRight') || t('KeyD') ? 1 : 0) - (t('ArrowLeft') || t('KeyA') ? 1 : 0),
      my: (t('ArrowDown') || t('KeyS') ? 1 : 0) - (t('ArrowUp') || t('KeyW') ? 1 : 0),
      attaque: a('KeyJ') || a('KeyX'),
      tient: t('KeyJ') || t('KeyX'), // la mitraillette tire tant qu'on garde le bouton enfoncé
      special: a('KeyK') || a('KeyC'),
      garde: t('KeyL') || (t('KeyV') && !OA.HEROS.navette),
      navette: a('KeyN') || (a('KeyV') && !!OA.HEROS.navette), // acte X : monter dans la navette, en descendre, l'appeler
      potion: a('KeyI') || a('KeyB'),
      // A et E sur un clavier français (Q et E sur un clavier anglais) : l'arme précédente, l'arme suivante.
      arme: (a('KeyE') ? 1 : 0) - (a('KeyQ') ? 1 : 0),
    };
  }

  // ---------- Affichage en jeu ----------
  const cache = {};
  function txt(id, v) { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } }
  function larg(id, r) { const v = Math.round(Math.max(0, Math.min(1, r)) * 1000) / 10 + '%'; if (cache['w' + id] !== v) { cache['w' + id] = v; $(id).style.width = v; } }
  function classe(el, nom, oui) { if (el.classList.contains(nom) !== oui) el.classList.toggle(nom, oui); }

  function annonce(titre, texte, duree) {
    const el = $('h-annonce');
    el.querySelector('b').textContent = titre;
    el.querySelector('span').textContent = texte || '';
    el.hidden = false;
    chrono.annonce = duree || 3.5;
  }
  function conseil(texte, duree) { const el = $('h-conseil'); el.textContent = texte; el.hidden = false; chrono.conseil = duree || 6; }

  function xpTexte() {
    const niv = niveauDe(save.xp), S = OA.SEUILS_XP;
    if (niv >= S.length) return { r: 1, t: 'Niveau maximum' };
    return { r: (save.xp - S[niv - 1]) / (S[niv] - S[niv - 1]), t: save.xp + ' / ' + S[niv] + ' XP' };
  }

  function majHud(dt) {
    habiller();
    const j = P.joueur, niv = niveauDe(save.xp);
    txt('h-niveau', 'Niveau ' + niv);
    // En navette, la barre de vie montre la coque (en bleu).
    if (j.pilote && P.navette) { larg('h-pv', P.navette.pv / P.navette.pvMax); txt('h-pv-txt', 'Coque ' + Math.ceil(P.navette.pv) + ' / ' + P.navette.pvMax); }
    else { larg('h-pv', j.pv / j.pvMax); txt('h-pv-txt', Math.ceil(j.pv) + ' / ' + j.pvMax); }
    classe($('h-pv'), 'coque', !!j.pilote);
    const x = xpTexte();
    larg('h-xp', x.r); txt('h-xp-txt', x.t);
    $('h-vies').hidden = true;
    txt('h-or', save.or + ' ' + OA.epoque().monnaie);
    let ef = '';
    for (const k in j.effets) if (j.effets[k] > 0) ef += '<span>' + OA.nomEffet(save.heros, k) + ' ' + Math.ceil(j.effets[k]) + ' s</span>';
    if (cache.ef !== ef) { cache.ef = ef; $('h-effets').innerHTML = ef; }
    const boss = P.ennemis.find((e) => e.boss && e.etat !== 'mort');
    $('h-boss').hidden = !boss;
    if (boss) {
      larg('h-boss-pv', boss.pv / boss.pvMax); txt('h-boss-nom', boss.d.nom);
      // Le boss passe sous la moitié de sa vie : la musique s'emballe.
      if (boss.pv < boss.pvMax * 0.5 && OA.musique.mode() === 'boss') OA.musique.jouer('rage', N.musique.ton);
    }
    // La jauge de mission.
    const M = P.mission;
    $('h-mission').hidden = !M || !!boss;
    if (M && !boss) {
      txt('h-mission-nom', M.def.nom);
      larg('h-mission-v', M.v / M.max);
      txt('h-mission-txt', M.def.type === 'compte' ? Math.floor(M.v / 60) + ':' + String(Math.floor(M.v % 60)).padStart(2, '0') : Math.ceil(M.v) + ' %');
      const bar = $('h-mission-v').parentNode;
      classe(bar, 'danger', M.v / M.max < 0.25); classe(bar, 'touche', M.touche > 0);
    }
    const aS = $('a-special'), aG = $('a-garde'), aP = $('a-potion');
    // Le poilu (acte VIII) : le bouton de l'attaque spéciale lance ses grenades.
    const gre = !!OA.HEROS.grenades;
    classe(aS, 'verrou', gre ? false : niv < 3); classe(aG, 'verrou', niv < 2); classe(aP, 'vide', j.potions <= 0);
    if (gre) classe(aS, 'vide', j.grenades <= 0);
    const nS = gre ? 'Grenades' : 'Spéciale';
    if (cache.nS !== nS) { cache.nS = nS; aS.querySelector('span').textContent = nS; }
    const tS = gre ? '× ' + j.grenades : niv < 3 ? 'Niveau 3' : j.cdSpecial > 0 ? Math.ceil(j.cdSpecial) + ' s' : 'Prêt';
    if (cache.tS !== tS) { cache.tS = tS; aS.querySelector('em').textContent = tS; }
    const tG = niv < 2 ? 'Niveau 2' : 'Maintenir';
    if (cache.tG !== tG) { cache.tG = tG; aG.querySelector('em').textContent = tG; }
    const hr = Math.round((gre ? j.cdGrenade / OA.jeu.GRENADE.cd : niv >= 3 ? j.cdSpecial / P.recharge : 0) * 100) + '%';
    if (cache.hr !== hr) { cache.hr = hr; aS.querySelector('.recharge').style.height = hr; }
    txt('h-potions', '× ' + j.potions); txt('h-nompotion', OA.epoque().nomPotion.split(' ')[0]);
    const aA = $('a-arme'), nA = OA.ARMES[save.arme].nom.split(' ')[0], nb = save.armes.length;
    // Acte X : le bouton de la navette dit ce qu'il fera.
    const aN = $('a-navette'), nv = P.navette;
    aN.hidden = !nv;
    if (nv) {
      const eN = nv.etat === 'epave' ? 'Réparation ' + Math.ceil(nv.t) + ' s' : j.pilote ? 'Descendre' : Math.hypot(nv.x - j.x, nv.y - j.y) < OA.jeu.NAVETTE.prise ? 'Monter' : 'Appeler';
      if (cache.eN !== eN) { cache.eN = eN; aN.querySelector('em').textContent = eN; classe(aN, 'vide', nv.etat === 'epave'); }
    }
    if (cache.nA !== nA + nb) { cache.nA = nA + nb; aA.querySelector('span').textContent = nA; aA.querySelector('em').textContent = nb > 1 ? (tactile ? 'Toucher : changer' : 'A / E pour changer') : 'Une seule arme'; classe(aA, 'vide', nb < 2); }
    for (const k of ['avance', 'annonce', 'conseil', 'intro']) {
      if (chrono[k] > 0) { chrono[k] -= dt; if (chrono[k] <= 0) $('h-' + k).hidden = true; }
    }
    if (chrono.intro > 0 && j.x > N.depart.x + 5) { chrono.intro = 0; $('h-intro').hidden = true; }
  }

  // Ce que la logique vient de signaler : sons, messages, musique, sauvegarde.
  function traiter() {
    let sale = false;
    for (const e of P.evts) {
      switch (e.type) {
        case 'impact': OA.son.jouer(e.boss ? 'impactBoss' : 'impact'); break;
        case 'mortEnnemi': sale = true; break;
        case 'or': OA.son.jouer('or'); sale = true; break;
        case 'niveau': {
          const c = OA.CAPACITES[e.niveau - 1];
          let t = c.texte;
          if (e.niveau === 2) t = (tactile ? 'Maintiens « Parade »' : 'Tiens L (ou V)') + ' pour encaisser. Levée juste avant le coup, la garde renverse l’adversaire.';
          if (e.niveau === 3 && OA.HEROS.grenades) t = 'Ta réserve de grenades passe à six au début de chaque niveau.';
          else if (e.niveau === 3) t = OA.HEROS.special + '. ' + (tactile ? '« Spéciale »' : 'K (ou C)') + ' : un bond qui frappe tout autour de toi. Se recharge en ' + P.recharge + ' secondes.';
          annonce('Niveau ' + e.niveau + ' — ' + c.nom, t, 7);
          OA.son.jouer('niveau'); sale = true;
          break;
        }
        case 'zone': $('h-avance').hidden = true; chrono.avance = 0; if (OA.musique.mode() === 'niveau') OA.musique.jouer('combat', N.musique.ton); break;
        case 'zoneFinie':
          if (e.boss) annonce(N.textes.bossTombe[0], N.textes.bossTombe[1], 6);
          else if (e.fin) { annonce(N.textes.libre[0], N.textes.libre[1], 6); OA.musique.jouer('camp', N.musique.ton); }
          else { $('h-avance').hidden = false; chrono.avance = 4; OA.musique.jouer('niveau', N.musique.ton); }
          break;
        case 'boss': {
          const b = P.ennemis.find((x) => x.boss);
          annonce(b ? b.d.nom : '', N.textes.boss, 3.5); OA.musique.jouer('boss', N.musique.ton);
          break;
        }
        case 'bossMort': OA.son.jouer('bossMort'); OA.musique.jouer('camp', N.musique.ton); break;
        case 'reprise': OA.musique.jouer('niveau', N.musique.ton); break;
        case 'conseil': conseil(tactile && e.tactile ? e.tactile : e.texte, 8); break;
        case 'feu': annonce('Feu allumé', 'Si tu tombes, tu repartiras d’ici.', 3.5); OA.son.jouer('feu'); break;
        case 'mort':
          OA.son.jouer('mort'); sale = true;
          break;
        case 'arme': {
          const a = OA.ARMES[e.id];
          annonce('Nouvelle arme', a.nom + '. ' + a.texte + ' Elle est à toi pour de bon.', 6);
          OA.son.jouer('arme'); sale = true;
          break;
        }
        case 'changeArme': OA.son.jouer('objet'); break;
        case 'objet': annonce(OA.OBJETS[e.id].nom, OA.OBJETS[e.id].texte.replace(/^[^:]+: /, '').replace(/^./, (c) => c.toUpperCase()) + ' Le cercle à tes pieds dure autant que l’effet.', 5.5); OA.son.jouer('objet'); break;
        case 'potionPrise':
          OA.son.jouer('potionPrise');
          if (!save.conseils.potion) { save.conseils.potion = true; conseil(OA.epoque().nomPotion + ' ramassée. ' + (tactile ? 'Touche « ' + OA.epoque().nomPotion.split(' ')[0] + ' »' : 'I (ou B)') + ' pour te soigner.', 7); sale = true; }
          break;
        case 'victoire':
          OA.son.jouer('victoire'); sale = true;
          // Un niveau gagné ouvre le suivant : c'est lui que le camp proposera.
          if (NIVEAUX[save.niveau + 1] && NIVEAUX[save.niveau + 1].heros === save.heros && N === NIVEAUX[save.niveau] && record(N).victoires === 1) save.niveau++;
          break;
        case 'gameover': OA.son.jouer('gameover'); sale = true; break;
        case 'renfort': conseil(e.texte, 5); break;
        default: OA.son.jouer(e.type);
      }
    }
    P.evts.length = 0;
    if (sale) sauver();
  }

  // ---------- Écrans ----------
  // L'aide suit le héros (second audit GPT) : la navette de Gisèle prend V, les grenades de Firmin sont là dès le départ.
  const aide = () => {
    const H = OA.HEROS || {}, nav = !!H.navette, gre = !!H.grenades;
    const l = (a, b) => '<span>' + a + '</span><span>' + b + '</span>';
    return '<div class="touches">' + (tactile
      ? l('Se déplacer', 'Pouce gauche, n’importe où à gauche') + l('Frapper', 'Le grand bouton') + l('Parade (niveau 2)', 'Maintenir « Parade »')
        + (gre ? l('Grenades (dès le départ)', 'Le bouton des grenades') : l('Attaque spéciale (niveau 3)', '« Spéciale »'))
        + (nav ? l('Navette : monter, descendre, l’appeler', '« Navette »') : '')
        + l('Boire une potion', '« Potion »') + l('Changer d’arme', 'Toucher le nom de l’arme') + l('Pause', 'Bouton en haut à droite')
      : l('Se déplacer', 'Flèches ou ZQSD') + l('Frapper', 'J ou X') + l('Parade (niveau 2)', nav ? 'L, en maintenant' : 'L ou V, en maintenant')
        + (gre ? l('Grenades (dès le départ)', 'K ou C') : l('Attaque spéciale (niveau 3)', 'K ou C'))
        + (nav ? l('Navette : monter, descendre, l’appeler', 'N ou V') : '')
        + l('Boire une potion', 'I ou B') + l('Changer d’arme', 'A (précédente) ou E (suivante)') + l('Pause', 'Échap')) + '</div>';
  };

  function montrer(nom, html, cl) {
    const haut = ecran === nom ? $('panneau').scrollTop : 0; // on reste où l'on était quand l'écran se redessine (un achat au camp)
    ecran = nom;
    habiller();
    $('panneau').className = 'panneau' + (cl ? ' ' + cl : '');
    $('panneau').innerHTML = html;
    $('panneau').scrollTop = haut;
    $('ecran').hidden = false;
    $('b-pause').hidden = true;
  }
  function decor() {
    P = OA.jeu.creer(save, N);
    OA.dessin.preparer(N, N.depart);
    $('hud').hidden = true;
    OA.son.souffler(false);
    OA.musique.jouer('camp', 0);
  }

  function ecranTitre() {
    decor();
    const suite = !!save.difficulte;
    montrer('titre',
      '<div class="titre-jeu">Walk <em>of</em> Ages</div>'
      + '<p class="accroche">Trente mille ans de combats. Un seul chemin.</p>'
      + '<div class="boutons">'
      + (suite ? '<button class="principal" data-a="continuer">Continuer — ' + nom() + ', niveau ' + niveauDe(save.xp) + '</button><button data-a="nouvelle">Nouvelle partie</button>'
        : '<button class="principal" data-a="nouvelle">Nouvelle partie</button>')
      + '</div>' + aide()
      + '<div class="boutons">' + (save.toutOuvert ? '<button data-a="selection">Choisir un niveau</button>' : '') + '<button class="mini" data-a="code">Code secret</button></div>'
      + '<p class="note">Dix époques jouables, de la Préhistoire au futur de 2084 : quatre niveaux chacune.</p>', 'nu');
  }

  function ecranDifficulte() {
    let h = '<h1>Choisis ta difficulté</h1>'
      + '<p class="doux">Si tu tombes, le niveau recommence depuis le début. L’expérience et l’argent gagnés te restent.</p>'
      + '<div class="choix">';
    for (const k in OA.DIFFICULTES) { const d = OA.DIFFICULTES[k]; h += '<button data-a="diff" data-v="' + k + '"' + (k === 'normal' ? ' class="principal"' : '') + '><b>' + d.nom + '</b><span>' + d.texte + '</span></button>'; }
    h += '</div>';
    if (save.difficulte) h += '<p class="note" style="margin-top:14px">Attention : la progression actuelle de ' + nom() + ' sera effacée.</p>';
    h += '<div class="boutons"><button data-a="titre">Retour</button></div>';
    montrer('difficulte', h);
  }

  function ecranCamp() {
    decor();
    const niv = niveauDe(save.xp), x = xpTexte(), S = OA.SEUILS_XP, bo = OA.jeu.bonus(save);
    let h = '<h1>Le camp</h1><p class="doux">Entre deux combats : dépense tes ' + OA.epoque().monnaie + ' pour devenir plus fort, choisis ton arme, puis repars.</p>';
    // Second audit GPT : le bouton pour repartir, visible dès l'arrivée au camp.
    const prochainNiv = NIVEAUX[save.niveau];
    if (prochainNiv && ouvert(save.niveau)) h += '<div class="boutons haut"><button class="principal" data-a="partir" data-v="' + save.niveau + '">Partir au combat : ' + prochainNiv.titre + '</button></div>';
    h += annonceMedaille();
    h += '<div class="camp">';

    h += '<div class="carte"><h2>' + OA.HEROS.nom + '</h2><p>' + OA.HEROS.titre[0].toUpperCase() + OA.HEROS.titre.slice(1) + '.</p>'
      + '<div><b>Niveau ' + niv + '</b> sur 5</div>'
      + '<div class="barre xp"><i style="width:' + Math.round(x.r * 100) + '%"></i><span>' + x.t + '</span></div>'
      + '<div class="or">' + save.or + ' ' + OA.epoque().monnaie + '</div>'
      + '<p class="note" style="margin-top:8px">' + (OA.HEROS.pv + bo.pv) + ' points de vie'
      + '<br>Difficulté : ' + OA.DIFFICULTES[save.difficulte || 'normal'].nom + '</p></div>';

    h += '<div class="carte"><h2>Capacités</h2>';
    for (const c0 of OA.CAPACITES) {
      const ok = niv >= c0.niveau;
      const c = OA.HEROS.grenades && c0.niveau === 3 ? { niveau: 3, nom: 'Grenades', texte: 'Dès le début : K (ou C) lance une grenade par-dessus les obstacles. Quatre par niveau ; six à partir d’ici.' } : c0;
      h += '<div class="ligne' + (ok ? '' : ' verrou') + '"><div><b>' + c.nom + '</b><small>' + c.texte + '</small></div>'
        + '<span class="etat">' + (ok ? 'Acquis' : S[c.niveau - 1] + ' XP') + '</span></div>';
    }
    h += '</div>';

    h += '<div class="carte"><h2>Armes</h2>';
    for (const id in OA.ARMES) {
      const a = OA.ARMES[id];
      if ((a.heros || 'cro') !== save.heros) continue;
      if (save.armes.includes(id)) {
        h += '<div class="ligne"><div><b>' + a.nom + '</b><small>Dégâts ' + a.degats + (a.tir ? ' · Portée ' : ' · Allonge ') + String(a.portee).replace('.', ',') + (a.tir ? ' · Recharge ' + String(a.tir.recharge).replace('.', ',') + ' s' : '') + '. ' + a.texte + '</small></div>'
          + (save.arme === id ? '<span class="etat">En main</span>' : '<button class="mini" data-a="equiper" data-v="' + id + '">Prendre</button>') + '</div>';
      } else h += '<div class="ligne verrou"><div><b>Arme inconnue</b><small>À trouver : ' + a.origine[0].toLowerCase() + a.origine.slice(1) + '.</small></div></div>';
    }
    h += '</div>';

    h += '<div class="carte deux"><h2>Améliorations <span class="bourse or">' + save.or + ' ' + OA.epoque().monnaie + '</span></h2>'
      + '<p class="note">Ce que tes ' + OA.epoque().monnaie + ' achètent, pour de bon. Chaque rang coûte plus cher que le précédent.</p>';
    for (const id in OA.AMELIORATIONS) {
      const a = OA.AMELIORATIONS[id], r = save.ameliorations[id] || 0, max = a.prix.length;
      h += '<div class="ligne"><div><b>' + a.nom + '</b><span class="rangs">' + '●'.repeat(r) + '○'.repeat(max - r) + '</span><small>' + a.texte + '</small></div>'
        + (r >= max ? '<span class="etat">Au maximum</span>'
          : '<button class="mini" data-a="ameliorer" data-v="' + id + '"' + (save.or < a.prix[r] ? ' disabled' : '') + '>' + a.prix[r] + ' ' + OA.epoque().monnaie + '</button>') + '</div>';
    }
    h += '</div>';

    h += '<div class="carte"><h2>' + OA.HEROS.parure + '</h2>';
    const med = medailleDe(save.heros);
    for (const id in OA.PEINTURES) {
      const p = OA.PEINTURES[id], a = save.peintures.includes(id) || (p.medaille && med >= p.medaille);
      h += '<div class="ligne"><div><i class="pastille' + (p.medaille ? ' metal' : '') + '" style="background:' + p.couleur + '"></i>' + p.nom
        + (p.medaille && !a ? '<small>' + ['', 'Médaille de bronze : finis les 4 niveaux de l’époque.', 'Médaille d’argent : finis les 4 niveaux et trouve les 3 armes.', 'Médaille d’or : en plus de l’argent, gagne les 4 niveaux en Difficile.'][p.medaille] + '</small>' : '') + '</div>'
        + (save.peinture === id ? '<span class="etat">Portée</span>'
          : p.medaille && !a ? '<span class="etat verrou">Trophée</span>'
          : a ? '<button class="mini" data-a="peinture" data-v="' + id + '">Porter</button>'
            : '<button class="mini" data-a="peinture" data-v="' + id + '"' + (save.or < p.prix ? ' disabled' : '') + '>' + p.prix + ' ' + OA.epoque().monnaie + '</button>') + '</div>';
    }
    h += '</div>';

    h += '<div class="carte"><h2>Trouvé en chemin</h2><p class="note">Ce que laissent les ennemis et les ' + OA.epoque().coffres + '.</p>'
      + '<div class="ligne"><div><b>' + OA.epoque().nomPotion + '</b><small>Se garde (' + OA.POTIONS_MAX + ' au plus). Bue, elle rend ' + OA.SOIN_POTION + ' points de vie.</small></div></div>'
      + '<div class="ligne"><div><b>' + OA.epoque().nomSoin + '</b><small>Laissé par les colosses. Rend ' + OA.SOIN_GIGOT + ' points de vie tout de suite.</small></div></div>';
    for (const id of OA.objetsDu(save.heros)) { const o = OA.OBJETS[id]; h += '<div class="ligne"><div><b>' + o.nom + '</b><small>' + o.texte.replace(/^[^:]+: /, '').replace(/^./, (c) => c.toUpperCase()) + '</small></div></div>'; }
    h += '</div>';

    h += '<div class="carte tout"><h2>' + OA.HEROS.acte + '</h2><div class="niveaux">';
    const liste = duHeros();
    liste.forEach(({ n, i }, rang) => {
      const r = record(n), ok = ouvert(i);
      h += '<div class="niveau' + (ok ? '' : ' verrou') + '"><b>' + (rang + 1) + '. ' + n.titre + '</b>'
        + '<small>Au bout du chemin : ' + n.bout + '.</small>'
        + '<small>' + (!ok ? 'Termine « ' + NIVEAUX[i - 1].titre + ' » pour ouvrir ce niveau.'
          : r.victoires ? 'Terminé ' + r.victoires + ' fois' + (r.meilleurTemps ? ' · meilleur temps ' + duree(r.meilleurTemps) : '') : 'Pas encore terminé.') + '</small>'
        + (ok ? '<button' + (i === save.niveau ? ' class="principal"' : '') + ' data-a="partir" data-v="' + i + '">Partir au combat</button>' : '') + '</div>';
    });
    h += '</div>';
    if (save.heros === OA.ORDRE[OA.ORDRE.length - 1]) h += '<p class="note">L’' + OA.HEROS.acte.split(' — ')[0].replace('Acte', 'acte') + ' est le dernier fait pour l’instant. La suite de la frise viendra.</p>';
    h += '</div>';

    h += '<div class="carte tout"><h2>La frise des combattants</h2><div class="frise">';
    const moi = OA.ORDRE.indexOf(save.heros), prochain = suivant();
    OA.FRISE.forEach((f, i) => {
      const id = OA.ORDRE[i], connu = id && (estOuvert(id) || id === prochain);
      h += '<div class="' + (i === moi ? 'actif' : id && id === prochain ? 'prochain' : '') + '"><b>' + f.epoque + '</b>' + (connu || i <= 1 ? f.nom : '?')
        + (id && estOuvert(id) && OA.PERSOS[id] ? trophees(id) : '') + '</div>';
    });
    h += '</div>';
    const autres = OA.ORDRE.filter((id) => id !== save.heros && estOuvert(id) && OA.PERSOS[id]);
    if (autres.length) {
      h += '<p><b>' + ['', '', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix'][autres.length + 1] + ' combattants sont à toi.</b> Chacun garde son expérience, son or et ses armes.</p><div class="boutons">'
        + autres.map((id) => '<button class="mini" data-a="heros" data-v="' + id + '">Jouer ' + OA.PERSOS[id].nom + ', ' + OA.PERSOS[id].titre + '</button>').join('') + '</div>';
    }
    if (prochain) {
      // 17 déc. : finir les quatre niveaux de l'époque d'avant suffit, sans payer d'or ni viser le niveau 5.
      const prec = avant(prochain), fini = acteFini(prec), pp = OA.PERSOS[prec], i = OA.ORDRE.indexOf(prochain);
      const li = (ok, t) => '<span class="' + (ok ? 'ok' : 'non') + '">' + (ok ? '✓ ' : '○ ') + t + '</span>';
      h += '<div class="conditions"><b>Pour débloquer ' + (OA.FRISE[i].art || 'le ') + OA.FRISE[i].nom.toLowerCase() + ' :</b>'
        + li(fini, 'les 4 niveaux de l’' + pp.acte.split(' — ')[0].replace('Acte', 'acte') + ' terminés avec ' + pp.nom)
        + '<button class="mini" data-a="heritier"' + (fini ? '' : ' disabled') + '>Débloquer</button></div>';
    }
    h += '</div></div>';

    h += '<div class="boutons"><button data-a="titre">Écran-titre</button>' + (save.toutOuvert ? '<button data-a="selection">Choisir un niveau</button>' : '<button class="mini" data-a="code">Code secret</button>') + '</div>'
      + (!OUTILS ? '' : '<details class="outils"' + (outilsOuverts ? ' open' : '') + '><summary>Outils de test (pour toi, pas pour le joueur)</summary><div class="boutons">'
      + '<button class="mini" data-a="testNiveau">Monter d’un niveau</button><button class="mini" data-a="testOr">+ 200 or</button>'
      + '<button class="mini" data-a="testOuvrir">Ouvrir tous les niveaux</button>'
      + (suivant() ? '<button class="mini" data-a="testRome">Débloquer l’époque suivante</button>' : '')
      + '<button class="mini" data-a="testDiff">Difficulté : ' + OA.DIFFICULTES[save.difficulte || 'normal'].nom + ' (changer)</button>'
      + '<button class="mini" data-a="testEffacer">Effacer la sauvegarde</button></div></details>');
    montrer('camp', h, 'large');
  }
  let outilsOuverts = false;

  // ---------- Les trophées de la frise (second audit GPT) ----------
  // Sous chaque combattant ouvert : ses deux boss (battus ou non), ses armes trouvées, son meilleur temps sur l'âge, sa médaille.
  // Bronze : les quatre niveaux terminés ; argent : et les trois armes de l'âge ; or : et les quatre niveaux gagnés en Difficile.
  // La médaille d'une époque : 0 rien, 1 bronze (4 niveaux finis), 2 argent (+ les 3 armes), 3 or (+ les 4 en Difficile).
  function medailleDe(id) {
    const niv = NIVEAUX.filter((n) => n.heros === id), recs = niv.map(record);
    const armes = (id === save.heros ? save.armes : (save.banc[id] || {}).armes) || [OA.PERSOS[id].arme];
    const toutes = Object.keys(OA.ARMES).filter((k) => (OA.ARMES[k].heros || 'cro') === id);
    if (!niv.length || !recs.every((r) => r.victoires > 0)) return 0;
    return toutes.some((k) => !armes.includes(k)) ? 1 : recs.every((r) => r.difficile) ? 3 : 2;
  }
  // Une médaille gagnée depuis la dernière fois : on l'annonce, une seule fois, avec la couleur qu'elle ouvre.
  function annonceMedaille() {
    const m = medailleDe(save.heros);
    save.medaillesVues = save.medaillesVues || {};
    const avant = save.medaillesVues[save.heros] || 0;
    if (m <= avant) return '';
    save.medaillesVues[save.heros] = m; sauver();
    const neuves = ['bronze', 'argent', 'or'].slice(avant, m).map((c) => OA.PEINTURES[c].nom.toLowerCase());
    const k = ['', 'bronze', 'argent', 'or'][m], de = ['', 'de bronze', 'd’argent', 'd’or'][m];
    return '<p class="annonce-medaille"><em class="medaille ' + k + '">' + OA.PEINTURES[k].nom + '</em> <b>Médaille ' + de + ' pour ' + nom() + '.</b> '
      + (neuves.length > 1 ? 'Nouvelles couleurs au camp : ' + neuves.join(' et ') : 'Nouvelle couleur au camp : ' + neuves[0]) + ', à porter dans « ' + OA.HEROS.parure + ' ».</p>';
  }
  function trophees(id) {
    const niv = NIVEAUX.filter((n) => n.heros === id), recs = niv.map(record);
    const armes = (id === save.heros ? save.armes : (save.banc[id] || {}).armes) || [OA.PERSOS[id].arme];
    const toutes = Object.keys(OA.ARMES).filter((k) => (OA.ARMES[k].heros || 'cro') === id);
    const nArmes = toutes.filter((k) => armes.includes(k)).length;
    const finis = recs.filter((r) => r.victoires > 0).length, tous = finis === niv.length && niv.length > 0;
    const medaille = !tous ? '' : nArmes < toutes.length ? 'bronze' : recs.every((r) => r.difficile) ? 'or' : 'argent';
    const NOMS = { bronze: 'Médaille de bronze', argent: 'Médaille d’argent', or: 'Médaille d’or' };
    const boss = niv.filter((n, k) => k % 2 === 1).map((n) => {
      const r = record(n), court = n.bout.split(',')[0].replace(/^(le |la |l’|les )/, ''), lettre = court.replace(/^(Lord |Jean |Madame |Messire )/, '')[0].toUpperCase();
      return '<i class="trophee' + (r.victoires ? ' gagne' : '') + '" title="' + (r.victoires ? 'Trophée : ' + n.bout + ', battu' : 'Pas encore battu : ' + n.bout) + '">' + (r.victoires ? lettre : '?') + '</i>';
    }).join('');
    const temps = tous ? recs.reduce((t, r) => t + (r.meilleurTemps || 0), 0) : 0;
    const manque = !tous ? 'Termine les 4 niveaux pour le bronze.' : medaille === 'bronze' ? 'Trouve les ' + toutes.length + ' armes pour l’argent.' : medaille === 'argent' ? 'Gagne les 4 niveaux en Difficile pour l’or.' : 'Tout est gagné.';
    return '<span class="troph">' + boss + '</span>'
      + '<span class="armes-f" title="Armes trouvées">' + toutes.map((k) => '<i class="' + (armes.includes(k) ? 'oui' : '') + '" title="' + (armes.includes(k) ? OA.ARMES[k].nom : 'Arme pas encore trouvée') + '"></i>').join('') + '</span>'
      + '<small>' + finis + '/' + niv.length + ' niveaux' + (temps ? '<br>' + Math.floor(temps / 60) + ' min ' + String(Math.floor(temps % 60)).padStart(2, '0') : '') + '</small>'
      + (medaille ? '<em class="medaille ' + medaille + '" title="' + NOMS[medaille] + ' — ' + manque + '">' + ({ bronze: 'Bronze', argent: 'Argent', or: 'Or' })[medaille] + '</em>' : '<em class="medaille vide" title="' + manque + '">—</em>');
  }

  // ---------- Code secret : tout débloquer, puis choisir n'importe quel niveau ----------
  function activerCode() {
    save.toutOuvert = true;
    for (const id of OA.ORDRE) if (OA.PERSOS[id]) ouvrirHeros(id);
    if (!save.difficulte) save.difficulte = 'normal';
    sauver(); OA.son.jouer('achat');
    ecranSelection('Code accepté : les dix époques et leurs quarante niveaux sont ouverts.');
  }
  function ecranCode(msg) {
    montrer('code', '<h1>Code secret</h1><p class="doux">Entre le code, puis valide.</p>'
      + '<input id="code" class="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20">'
      + (msg ? '<p class="note">' + msg + '</p>' : '')
      + '<div class="boutons"><button class="principal" data-a="validerCode">Valider</button><button data-a="' + (ecranRetour()) + '">Retour</button></div>');
    setTimeout(() => { const c = $('code'); if (c) c.focus(); }, 50);
  }
  const ecranRetour = () => (save.difficulte && OA.HEROS ? 'continuer' : 'titre');
  function ecranSelection(msg) {
    let h = '<h1>Tous les niveaux</h1><p class="doux">' + (msg || 'Choisis l’époque et le niveau à jouer.') + '</p><div class="selection">';
    OA.ORDRE.forEach((id, k) => {
      const p = OA.PERSOS[id]; if (!p) return;
      h += '<div class="carte"><h2>' + p.acte + '</h2><p class="note">' + p.nom + ', ' + p.titre + '</p><div class="liste">';
      NIVEAUX.forEach((n, i) => { if ((n.heros || 'cro') === id) h += '<button class="mini" data-a="choisir" data-v="' + i + '">' + n.titre + '</button>'; });
      h += '</div></div>';
    });
    h += '</div><div class="boutons"><button data-a="' + ecranRetour() + '">Retour</button></div>';
    montrer('selection', h, 'large');
  }

  function ecranPause() {
    if (ecran !== 'jeu') return;
    montrer('pause', '<h1>Pause</h1>' + aide()
      + '<div class="boutons"><button class="principal" data-a="reprendre">Reprendre</button><button data-a="partir">Recommencer le niveau</button><button data-a="camp">Quitter vers le camp</button></div>'
      + (!OUTILS ? '' : '<details class="outils"><summary>Outils de test (pour toi, pas pour le joueur)</summary><div class="boutons">'
      + '<button class="mini" data-a="testNiveauJeu">Monter d’un niveau</button><button class="mini" data-a="testSoin">Soin complet</button></div></details>'));
  }

  const duree = (s) => Math.floor(s / 60) + ' min ' + String(Math.floor(s % 60)).padStart(2, '0') + ' s';

  function ecranFin(gagne) {
    const niv = niveauDe(save.xp), x = xpTexte(), i = NIVEAUX.indexOf(N), suivant = NIVEAUX[i + 1];
    let h = gagne
      ? '<h1>' + N.textes.victoire[0] + '</h1><p class="doux">' + N.textes.victoire[1] + '</p>'
      : P.defaiteMission ? '<h1>' + P.defaiteMission + '</h1><p class="doux">La mission est manquée : retour au début du niveau. L’expérience et l’or gagnés te restent.</p>'
      : '<h1>' + N.textes.defaite + '</h1><p class="doux">Tu n’as plus de vie : retour au début du niveau. L’expérience et l’or gagnés te restent.</p>';
    h += '<div class="bilan">';
    if (gagne) h += '<span>Temps</span><span>' + duree(P.t) + '</span>';
    h += '<span>Expérience gagnée</span><span>+ ' + P.xpGagne + '</span>'
      + '<span>' + nom() + '</span><span>Niveau ' + niv + ' · ' + x.t + '</span>'
      + '<span>' + OA.epoque().monnaie[0].toUpperCase() + OA.epoque().monnaie.slice(1) + ' ramassés</span><span class="or">+ ' + P.orGagne + '</span>'
      + '<span>Ta bourse</span><span class="or">' + save.or + ' ' + OA.epoque().monnaie + '</span>';
    for (const id of P.armesTrouvees) h += '<span>Arme trouvée</span><span>' + OA.ARMES[id].nom + '</span>';
    h += '</div>';
    if (gagne && suivant && record(N).victoires === 1) h += '<p><b>Nouveau niveau ouvert : ' + suivant.titre + '.</b></p>';
    if (gagne) h += annonceMedaille();
    h += '<p class="note">' + (gagne ? 'Au camp, tes ' + OA.epoque().monnaie + ' achètent de la vie, de la force et des soins.'
      : 'Au camp, tes ' + OA.epoque().monnaie + ' achètent de la vie, de la force et des soins : de quoi revenir plus fort.') + '</p>';
    h += '<div class="boutons">' + (gagne
      ? '<button class="principal" data-a="camp">Retour au camp</button><button data-a="partir">Rejouer le niveau</button>'
      : '<button class="principal" data-a="partir">Recommencer le niveau</button><button data-a="camp">Retour au camp</button>') + '</div>';
    OA.son.souffler(false);
    OA.musique.jouer('camp', 0);
    $('hud').hidden = true;
    montrer(gagne ? 'victoire' : 'gameover', h);
  }

  // i : le numéro du niveau à lancer ; sans lui, on relance le niveau en cours.
  function lancer(i) {
    if (i !== undefined && NIVEAUX[i] && ouvert(Number(i))) N = NIVEAUX[i];
    OA.son.init();
    P = OA.jeu.creer(save, N);
    OA.dessin.preparer(N, N.depart);
    for (const k of ['avance', 'annonce', 'conseil', 'intro']) { chrono[k] = 0; $('h-' + k).hidden = true; }
    for (const k in touches) touches[k] = false;
    $('h-nom').textContent = nom();
    pleinEcran();
    tFin = 0;
    $('ecran').hidden = true;
    $('hud').hidden = false;
    $('b-pause').hidden = false;
    stickRepos();
    ecran = 'jeu';
    if (P.premiere) {
      $('h-intro').innerHTML = N.intro.map((l) => '<p>' + l + '</p>').join('');
      $('h-intro').hidden = false;
      chrono.intro = 12;
    }
    save.parties++;
    sauver();
    OA.son.souffler(true);
    OA.musique.jouer('niveau', N.musique.ton);
  }

  const ACTIONS = {
    continuer: ecranCamp,
    nouvelle: ecranDifficulte,
    titre: ecranTitre,
    camp: () => { sauver(); N = NIVEAUX[save.niveau]; ecranCamp(); },
    partir: lancer,
    diff: (v) => { save = saveDefaut(); OA.HEROS = OA.PERSOS.cro; save.difficulte = v; N = NIVEAUX[0]; sauver(); lancer(); },
    heros: (v) => { if (!estOuvert(v)) return; changerHeros(v); N = NIVEAUX[save.niveau]; sauver(); ecranCamp(); },
    testRome: () => { const id = suivant(); if (!id) return; ouvrirHeros(id); changerHeros(id); N = NIVEAUX[save.niveau]; sauver(); ecranCamp(); },
    reprendre: () => { $('ecran').hidden = true; $('b-pause').hidden = false; ecran = 'jeu'; for (const k in touches) touches[k] = false; stickRepos(); },
    equiper: (v) => { if (save.armes.includes(v)) save.arme = v; sauver(); ecranCamp(); },
    ameliorer: (v) => {
      const a = OA.AMELIORATIONS[v], r = save.ameliorations[v] || 0;
      if (!a || r >= a.prix.length || save.or < a.prix[r]) return;
      save.or -= a.prix[r]; save.ameliorations[v] = r + 1;
      OA.son.jouer('achat'); sauver(); ecranCamp();
    },
    peinture: (v) => {
      const p = OA.PEINTURES[v];
      if (p.medaille && medailleDe(save.heros) < p.medaille) return;
      if (!save.peintures.includes(v)) { if (save.or < p.prix) return; save.or -= p.prix; save.peintures.push(v); OA.son.jouer('achat'); }
      save.peinture = v; sauver(); ecranCamp();
    },
    heritier: () => {
      const id = suivant();
      if (!id || !acteFini(avant(id))) return;
      ouvrirHeros(id); OA.son.jouer('achat'); sauver(); ecranCamp();
    },
    testNiveau: () => { monterNiveau(); ecranCamp(); },
    testNiveauJeu: () => { monterNiveau(); ACTIONS.reprendre(); },
    testSoin: () => { if (P) P.joueur.pv = P.joueur.pvMax; ACTIONS.reprendre(); },
    testOr: () => { save.or += 200; sauver(); ecranCamp(); },
    code: () => ecranCode(),
    validerCode: () => {
      const v = (($('code') || {}).value || '').trim().toUpperCase().replace(/\s+/g, '');
      if (v === CODE) activerCode(); else ecranCode(v ? 'Ce code ne fait rien.' : '');
    },
    selection: () => ecranSelection(),
    choisir: (v) => {
      const i = Number(v), n = NIVEAUX[i];
      if (!n) return;
      if (!save.difficulte) save.difficulte = 'normal';
      changerHeros(n.heros || 'cro');
      save.niveau = i; N = n; sauver(); lancer(i);
    },
    testOuvrir: () => {
      const l = duHeros();
      for (const v of l.slice(0, -1)) if (!record(v.n).victoires) save.niveaux[v.n.id] = { victoires: 1, meilleurTemps: null };
      save.niveau = l[l.length - 1].i; N = NIVEAUX[save.niveau];
      sauver(); ecranCamp();
    },
    testDiff: () => { const k = Object.keys(OA.DIFFICULTES); save.difficulte = k[(k.indexOf(save.difficulte || 'normal') + 1) % k.length]; sauver(); ecranCamp(); },
    testEffacer: () => { save = saveDefaut(); OA.HEROS = OA.PERSOS.cro; N = NIVEAUX[0]; sauver(); ecranTitre(); },
  };
  function monterNiveau() {
    const niv = niveauDe(save.xp), S = OA.SEUILS_XP;
    if (niv < S.length) save.xp = S[niv];
    sauver();
  }

  $('panneau').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-a]');
    if (!b || b.disabled) return;
    const o = $('panneau').querySelector('details.outils');
    outilsOuverts = !!(o && o.open);
    OA.son.init(); OA.son.jouer('clic');
    ACTIONS[b.dataset.a](b.dataset.v);
    OA.musique.reveiller();
  });
  $('b-pause').addEventListener('click', ecranPause);
  $('b-son').addEventListener('click', () => { OA.son.init(); reglages.son = !reglages.son; appliquerReglages(); OA.musique.reveiller(); $('b-son').blur(); });
  $('b-musique').addEventListener('click', () => { OA.son.init(); reglages.musique = !reglages.musique; appliquerReglages(); OA.musique.reveiller(); $('b-musique').blur(); });

  // ---------- Boucle ----------
  function boucle(ts) {
    requestAnimationFrame(boucle);
    const dt = Math.min(0.034, Math.max(0.001, (ts - dernier) / 1000));
    dernier = ts;
    if (ecran === 'jeu' && P) {
      OA.jeu.maj(P, dt, lire());
      traiter();
      majHud(dt);
      if (P.etat === 'gameover') {
        // Une seule vie : on tombe, le niveau recommence aussitôt depuis le début (l'expérience et l'or gagnés restent).
        const raison = P.defaiteMission;
        lancer(); annonce(raison || 'Tu es tombé', raison ? 'Mission manquée : le niveau recommence depuis le début.' : 'Le niveau recommence depuis le début.', 3);
      }
      else if (P.etat === 'victoire') { tFin += dt; if (tFin > 1.4) ecranFin(true); }
    }
    for (const k in appuis) delete appuis[k];
    if (P) OA.dessin.rendre(P, dt, ts / 1000);
  }

  $('h-nom').textContent = nom();
  document.body.classList.toggle('tactile', tactile);
  if (tactile) $('b-pause').textContent = 'Pause';
  stickRepos();
  OA.dessin.init($('scene'));
  appliquerReglages();
  // Avec « ?epoque=2 » au bout de l'adresse, on entre directement dans l'acte II : le légionnaire est débloqué
  // et la partie démarre à son niveau en cours (le premier de Rome s'il n'a jamais joué).
  // « ?epoque=3 » fait de même pour l'acte III (et ouvre aussi le légionnaire).
  const ep = (location.search.match(/[?&]epoque=(\d+)\b/) || [])[1], idEp = ep && OA.ORDRE[ep - 1];
  if (OUTILS && idEp && OA.PERSOS[idEp]) {
    if (!save.difficulte) save.difficulte = 'normal';
    for (const id of OA.ORDRE.slice(1, OA.ORDRE.indexOf(idEp) + 1)) ouvrirHeros(id);
    changerHeros(idEp); N = NIVEAUX[save.niveau]; sauver(); lancer();
  } else ecranTitre();
  requestAnimationFrame(boucle);

  // Accès pour les tests.
  if (!OUTILS) for (const k of Object.keys(ACTIONS)) if (/^test/.test(k)) ACTIONS[k] = () => {};
  globalThis.__OA = { get P() { return P; }, get save() { return save; }, get ecran() { return ecran; }, get N() { return N; }, touches, appuis, ACTIONS };
})(globalThis.OA);
