'use strict';
// La logique du jeu : héros, ennemis, combat, zones, butin. Aucun affichage ici.
(function (OA) {
  const R = Math.random;
  const hyp = Math.hypot;
  const borne = (v, a, b) => (v < a ? a : v > b ? b : v);

  // Les trois coups de l'enchaînement (durées en secondes).
  const COUPS = [
    { prep: 0.07, actif: 0.09, recup: 0.2, mult: 1, recul: 3.5, pas: 0.3 },
    { prep: 0.07, actif: 0.09, recup: 0.2, mult: 1, recul: 3.5, pas: 0.3 },
    { prep: 0.12, actif: 0.1, recup: 0.3, mult: 1.6, recul: 8, pas: 0.45 },
  ];
  const FENETRE_PARADE = 0.3;
  const SPECIAL = { saut: 0.38, fin: 0.68, rayon: 2.6, mult: 2.2, recharge: 6 };
  const PREP_OURS = { patte: 0.8, charge: 1.1, ecrase: 1.2 };
  const OURS = { somme: 8, dort: 2.6, dortX: 1.7, porteePatte: 2.7, arcPatte: 1.15, rayonEcrase: 3.2, vitesseCharge: 10.5 };
  const PREP_MAMMOUTH = { defenses: 0.9, charge: 1.2, pietine: 1.25, roc: 1.15 };
  const MAMMOUTH = { porteeDef: 3.7, arcDef: 1.1, rayonPietine: 3.9, vitesseCharge: 11.5, rayonRoc: 1.7 };
  const PREP_HANNIBAL = { trompe: 0.75, charge: 0.85, pietine: 1.05, javelots: 0.9 };
  const HANNIBAL = { porteeTrompe: 3.6, arcTrompe: 1.1, rayonPietine: 3.8, vitesseCharge: 12, ecart: 0.24 };
  const PREP_ROLLON = { balaie: 0.75, epaule: 0.95, abat: 1.15, jet: 0.9 };
  const ROLLON = { porteeBalaie: 2.5, arcBalaie: 1.15, rayonAbat: 2.8, vitesseCharge: 9.5, ecartJet: 0.3, vitesseJet: 9.5, degatsJet: 14 };
  const PREP_SIGFRED = { hache: 0.7, haches: 0.85, bond: 1.0, mur: 0.35 };
  const SIGFRED = { porteeHache: 2.6, arcHache: 1.05, rayonBond: 1.9, ecart: 0.2, mur: 2.0 };
  // La crue que Sigfred lâche sur la rive, à chacun de ses appels : l'arène rétrécit par l'avant (la Seine) et par les côtés.
  const CRUE = { y1: [10.8, 9.2, 7.8], bord: [2, 4, 6], vitesse: 0.9 };
  // Sir Talbot de la Théière : coup de masse (parable), pluie de flèches de ses archers, et l'heure du thé.
  const PREP_TALBOT = { masse: 0.75 };
  const TALBOT = { porteeMasse: 2.5, arcMasse: 1.1, rayonFleche: 1.0, degFleche: 12, the: 3.4, soin: 0.045, brule: 2.4 };
  // Glacidas Glace-à-l'eau : trois coups d'épée d'affilée (parables), la bombarde du fort, des pots de poix qui laissent du feu.
  // Acte V. Hans Coucou-Horloge : espadon, toupie (puis le tournis), pendules à coucou qui sonnent au bout du compte à rebours.
  const PREP_HANS = { espadon: 0.7, toupie: 0.85 };
  const HANS = { porteeEspadon: 2.8, arcEspadon: 1.3, rayonToupie: 2.0, dureeToupie: 2.2, vitToupie: 2.3, tournis: 2.3, rayonPendule: 1.6, tic: 2.6, degPendule: 14 };
  // Le Cardinal Fondu : crosse en deux coups, pots de fondue (le fromage colle et ralentit), prêche (on l'interrompt en le frappant ;
  // sinon il se bénit et ne craint plus rien quelques secondes, et deux enfants perdus accourent).
  const PREP_CARDINAL = { crosse: 0.6, suite: 0.36, fondue: 0.95 };
  const CARDINAL = { porteeCrosse: 2.5, arcCrosse: 1.1, rayonFondue: 1.7, fromage: 7, dpsFromage: 4, ralenti: 0.5, flaquesMax: 4, preche: 2.6, halo: 4.5, sonne: 2.4 };
  // Acte VI. Lord Bouquinquant : feu de rang (des rangées de mousquets qui balaient l'arène d'un bord à l'autre), ferrets semés
  // qu'il court ramasser pour reprendre des forces, fente à la rapière. Jean Guiton : barils de poudre qui roulent (une balle les fait
  // sauter, et l'explosion le blesse s'il est tout près), bond sur toi, dague en deux coups.
  const PREP_BOUQ = { fente: 0.6 };
  const BOUQ = { larg: 1.5, degRang: 15, nFerrets: 3, soinFerret: 0.04, vexe: 2.2, lonFente: 4.2, largFente: 0.9 };
  const PREP_GUITON = { bond: 0.85, dague: 0.5, suite: 0.32 };
  const GUITON = { rayonBond: 1.5, porteeDague: 2.2, arcDague: 1.0, vitBaril: 3.3, rayonBaril: 2.0, degBaril: 20, degBarilEnnemi: 60, degBarilBoss: 150 };
  // Acte VII. L'hetman Vodkarov : charge à travers l'arène (un couloir orange, imparable), puis s'embourbe et reste à ta merci ;
  // bouteilles de vodka qui prennent feu en tombant ; sabre. Von Strudel : le carré (invulnérable tant qu'un de ses grenadiers tient),
  // la canonnade (des bandes orange en travers), la glace qui craque (l'eau glacée ralentit), l'épée.
  const PREP_VODKAROV = { charge: 0.95, sabre: 0.55 };
  const VODKAROV = { lonCharge: 9, largCharge: 1.4, embourbe: 1.9, rayonVodka: 1.4, feu: 4.5, dpsFeu: 6, feuxMax: 5, porteeSabre: 2.4, arcSabre: 1.1 };
  const PREP_STRUDEL = { epee: 0.6 };
  const STRUDEL = { nGardes: 4, largBoulet: 1.3, degBoulet: 18, rayonGlace: 1.5, glace: 6, glacesMax: 5, porteeEpee: 2.4, arcEpee: 1.0 };
  // Acte VIII. Le Hauptmann Kartoffel se terre dans son trou d'obus : les balles et la baïonnette passent au-dessus, seules les grenades
  // l'y atteignent ; de là, il lance ses grenades à manche. Il ouvre une bouteille de gaz : un nuage vert dérive vers toi. Masse de tranchée.
  // Le colonel Bretzel dans le Mastodonte : blindé de face (tes coups n'y font presque rien ; les grenades, si), il pivote lentement ;
  // canon en ligne droite, mitrailleuse qui arrose, écrasement.
  const PREP_KARTOFFEL = { masse: 0.6, lance: 0.9 };
  const KARTOFFEL = { terre: 3.8, cadence: 1.8, rayonLance: 1.4, degLance: 11, rayonGaz: 1.7, gaz: 6, dpsGaz: 5, vitGaz: 0.8, porteeMasse: 2.3, arcMasse: 1.1, grenadeX: 1.6 };
  const PREP_BRETZEL = { canon: 1.15, ecrase: 0.7 };
  const BRETZEL = { pivot: 0.75, blinde: 0.3, front: 0.45, lonCanon: 11, largCanon: 1.3, degCanon: 20, arrose: 2.0, cadenceMG: 0.22, degMG: 5, vitMG: 14, lonEcrase: 3.6, grenadeX: 1.3 };
  // Le baron von Roulette (acte IX) : la roulette (des cases rouges ou noires couvrent l'arène ; celles de la couleur annoncée sautent),
  // les jetons lancés en éventail, le râteau de croupier qui tire le héros vers lui.
  const PREP_ROULETTE = { roulette: 1.9, rateau: 0.7 };
  const ROULETTE = { pas: 2.3, rayon: 1.0, degCase: 18, jetons: 5, ecart: 0.85, vitJeton: 11, degJeton: 8, porteeRateau: 2.8, arcRateau: 0.8, tire: 9 };
  // Le général Choucroute : ses Goliath (des chenillettes explosives qui roulent vers le héros), le tir de barrage, le pistolet.
  const PREP_CHOUCROUTE = { canne: 0.6 };
  const CHOUCROUTE = { goliathMax: 3, obus: 5, rayonObus: 1.5, degObus: 18, prepObus: 1.4, pasObus: 0.3, tirs: 3, cadenceTir: 0.3, vitBalle: 13, degBalle: 10,
    rayonGoliath: 1.9, degGoliath: 22, degGoliathBoss: 110, degGoliathEnnemi: 60, bip: 0.9, vieGoliath: 8, porteeCanne: 2.0, arcCanne: 1.0 };
  const PREP_GLACIDAS = { combo: 0.6, suite: 0.34, poix: 0.9 };
  const GLACIDAS = { porteeEpee: 2.4, arcEpee: 1.0, bande: 2.4, degBombarde: 22, rayonPoix: 1.3, feu: 8, dpsFeu: 7, feuxMax: 6 };
  const PREP_DRUIDE = { foudre: 1.0, suite: 0.78, souffle: 0.85, baton: 0.65, corbeaux: 0.9 };
  const DRUIDE = { rayonFoudre: 1.15, rayonSouffle: 2.7, porteeBaton: 2.1, arcBaton: 1.0, seuilFuite: 75 };

  // Les grenades du poilu (acte VIII) : quatre au départ de chaque niveau, six à partir du niveau 3 du héros.
  const GRENADE = { vol: 0.75, portee: 6.5, rayon: 1.9, degats: 44, cd: 0.7, chute: 0.16 };
  const grenadesMax = (save) => (niveauDe(save.xp) >= 3 ? 6 : 4);
  function niveauDe(xp) {
    let n = 1;
    for (let i = 1; i < OA.SEUILS_XP.length; i++) if (xp >= OA.SEUILS_XP[i]) n = i + 1;
    return n;
  }

  // Ce que les améliorations achetées au camp apportent.
  function bonus(save) {
    const a = save.ameliorations || {}, A = OA.AMELIORATIONS;
    return {
      pv: (a.vigueur || 0) * A.vigueur.pas, degats: 1 + (a.force || 0) * A.force.pas,
      potions: (a.outre || 0) * A.outre.pas, recharge: (a.souffle || 0) * A.souffle.pas,
    };
  }

  function creer(save, N) {
    const diff = OA.DIFFICULTES[save.difficulte] || OA.DIFFICULTES.normal;
    save.niveaux = save.niveaux || {};
    const bo = bonus(save), pvMax = OA.HEROS.pv + bo.pv;
    return {
      N, save, diff, t: 0, etat: 'jeu', tEtat: 0, vies: diff.vies,
      bonus: bo, recharge: SPECIAL.recharge - bo.recharge,
      premiere: !(save.niveaux[N.id] && save.niveaux[N.id].victoires),
      joueur: {
        x: N.depart.x, y: N.depart.y, z: 0, fx: 1, fy: 0, kx: 0, ky: 0, rayon: 0.38,
        pv: pvMax, pvMax, etat: 'libre', t: 0, combo: 0, tampon: false, aFrappe: false,
        invul: 0, cdSpecial: 0, rechargeTir: 0, tGarde: 0, marche: 0, bouge: false, potions: Math.min(OA.POTIONS_MAX, diff.potions + bo.potions),
        grenades: OA.HEROS.grenades ? grenadesMax(save) : 0, cdGrenade: 0,
        effets: { force: 0, peau: 0, vif: 0 },
      },
      ennemis: [], projectiles: [], butin: [], effets: [], textes: [], dangers: [], ferrets: [],
      // Acte X : la navette de Gisèle, garée juste devant le départ.
      navette: OA.PERSOS[N.heros] && OA.PERSOS[N.heros].navette ? { x: N.depart.x + 1.3, y: N.depart.y, pv: NAVETTE.pv, pvMax: NAVETTE.pv, etat: 'libre', t: 0, cd: 0, cote: 1, fx: 1, fy: 0 } : null,
      coffres: N.coffres.map((c) => ({ x: c.x, y: c.y, contenu: c.contenu, ouvert: false })),
      feux: N.feux.map((f) => ({ x: f.x, y: f.y, allume: false })),
      zones: N.zones.map((z) => ({ def: z, etat: 'attente', vague: -1, attente: 0 })),
      zone: null, reprise: { x: N.depart.x, y: N.depart.y },
      vus: {}, evts: [], gel: 0, secousse: 0, ralenti: 0,
      xpGagne: 0, orGagne: 0, bossMort: false, armesTrouvees: [],
      stats: { coups: 0, degatsRecus: 0, parades: 0, morts: 0 },
      idSuivant: 1,
      mission: N.mission ? nouvelleMission(N) : null,
    };
  }

  // ---------- Les missions (second audit GPT, 18 déc.) ----------
  // Le niveau 3 de certains âges a un objectif à lui, montré par une jauge en haut de l'écran :
  // « tour » : une jauge qui baisse avec le temps, remontée à chaque arène gagnée (Petit-Pont) ;
  // « convoi » : un camion qui avance devant le héros et qu'il faut protéger (Voie sacrée) ;
  // « compte » : un compte à rebours avant le départ, et des débris qui tombent (port spatial).
  function nouvelleMission(N) {
    const m = N.mission, M = { def: m, v: m.type === 'compte' ? m.duree : 100, max: m.type === 'compte' ? m.duree : 100, t: 0, cd: 2 };
    if (m.type === 'convoi') { M.x = N.depart.x + 2.2; M.y = OA.milieu(N, M.x); M.fx = 1; M.fy = 0; M.marche = 0; M.arret = false; M.touche = 0; }
    return M;
  }
  function majMission(P, dt) {
    const M = P.mission, j = P.joueur;
    if (!M || P.etat !== 'jeu') return;
    const m = M.def;
    M.t += dt; M.touche = Math.max(0, (M.touche || 0) - dt);
    if (m.type === 'tour') M.v -= m.baisse * dt;
    else if (m.type === 'compte') {
      M.v -= dt;
      // Les débris : un cercle orange près du héros, puis l'impact.
      M.cd -= dt;
      if (M.cd <= 0 && M.v > 3) {
        M.cd = m.debris * (0.7 + R() * 0.6);
        const a = R() * 6.283, r = R() * 2.2, x = borne(j.x + 1.5 + Math.cos(a) * r, 1, P.N.longueur - 1.5);
        danger(P, { k: 'cercle', x, y: borne(j.y + Math.sin(a) * r, OA.yMin(P.N, x, 0.3), OA.yMax(P.N, x, 0.3)), r: m.rayon || 1.15, dur: 1.3, deg: m.degDebris, effet: m.effet || 'obus' });
      }
    } else if (m.type === 'convoi') {
      // Le camion roule devant le héros ; il s'arrête si un ennemi est tout près, et encaisse les coups de ceux qui le serrent.
      let proche = false;
      for (const e of P.ennemis) {
        if (e.etat === 'mort' || e.etat === 'cache' || e.etat === 'entre') continue;
        const d = hyp(e.x - M.x, e.y - M.y);
        if (d < 2.6) proche = true;
        if (d < 1.7) { M.v -= (m.dps * (e.boss ? 2 : 1)) * dt / 10; M.touche = 0.25; }
      }
      const fin = P.N.longueur - 2.2, devant = P.zone ? Math.min(P.zone.def.x1 - 1.2, j.x + 2.4) : j.x + 2.4;
      const cible = Math.min(fin, devant);
      M.arret = proche;
      if (!proche && M.x < cible - 0.1) {
        const pas = Math.min(cible - M.x, m.vitesse * dt);
        // Il suit la route, et contourne les tranchées et les obstacles (on cherche le passage libre le plus proche).
        const xm = M.x + pas, y0 = OA.milieu(P.N, xm), lo = OA.yMin(P.N, xm, 0.7), hi = OA.yMax(P.N, xm, 0.7);
        let ny = y0;
        for (const dy of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, 3, -3]) {
          const yy = borne(y0 + dy, lo, hi);
          if (!OA.dansMassif(P.N, xm, yy, 0.6) && !OA.dansMassif(P.N, xm + 1.2, yy, 0.5)) { ny = yy; break; }
        }
        M.fx = pas; M.fy = ny - M.y; const l = hyp(M.fx, M.fy) || 1; M.fx /= l; M.fy /= l;
        M.x += pas; M.y += (ny - M.y) * Math.min(1, dt * 3); M.marche += pas;
      }
      if (M.arret && !M.dit) { M.dit = 2.5; texte(P, M.x, M.y, 2.4, m.arret || 'Le convoi s’arrête : dégage la route !', '#f0e2c0', false); }
      M.dit = Math.max(0, (M.dit || 0) - dt);
    }
    if (M.v <= 0) {
      M.v = 0;
      // La mission est perdue : comme une chute du héros, le niveau recommence.
      P.defaiteMission = m.echec;
      texte(P, j.x, j.y, 3, m.echec, '#ff9a7a', true);
      j.etat = 'mort'; j.t = 0; P.vies = Math.min(P.vies, 0); P.stats.morts++;
      P.etat = 'mort'; P.tEtat = 0;
      evt(P, 'mort', { vies: P.vies, mission: true });
    }
  }
  // Une arène gagnée : la tour reprend courage.
  function arenaMission(P) {
    const M = P.mission;
    if (!M || M.def.type !== 'tour' || M.v <= 0) return;
    M.v = Math.min(M.max, M.v + M.def.gain);
    texte(P, P.joueur.x, P.joueur.y, 2.6, M.def.courage, '#cfe8b0', true);
  }

  // La navette (acte X) : on monte et on descend avec V ; elle va plus vite, survole les obstacles, et ses deux lasers
  // tirent par-dessus les abris. Ses coups encaissés usent sa coque ; à zéro, elle explose, Gisèle est éjectée,
  // et l'épave se répare au bout de « epave » secondes. Appuyer sur V loin d'elle la fait venir.
  // Le Grille-Pain 3000 (acte X) : tartines en éventail, plaques chauffantes, bond qui écrase, spatule de près.
  const GRILLEPAIN = { tartines: 5, eventail: 0.9, vitTartine: 8.5, degTartine: 10, volees: 2, plaques: 4, rayonPlaque: 1.15, prepPlaque: 1.1, pasPlaque: 0.18,
    degPlaque: 14, restePlaque: 2.2, dpsPlaque: 10, prepBond: 1.2, rayonBond: 2.0, degBond: 20, refroidit: 2.7, ouvertX: 1.8, porteeSpatule: 2.3, arcSpatule: 1.0 };
  // Madame Cloud (acte X) : drones kamikazes, faisceaux de mise à jour, pluie de données, décharge de près.
  const CLOUD = { pareFeu: 0.25, drones: 2, dronesMax: 4, bandes: 3, largBande: 1.7, prepBande: 1.3, pasBande: 0.5, degBande: 22, gouttes: 6, rayonGoutte: 1.05,
    prepGoutte: 1.0, pasGoutte: 0.16, degGoutte: 13, rayonDecharge: 2.4, degDecharge: 20 };
  const NAVETTE = { pv: 60, vitesse: 1.45, cadence: 0.14, degats: 6, portee: 9, vitLaser: 26, epave: 24, rappel: 9, prise: 1.8, degatsRecus: 1.2 };
  const evt = (P, type, d) => P.evts.push(Object.assign({ type }, d || {}));
  const niveau = (P) => niveauDe(P.save.xp);

  // L'arme qu'on a en main pour ce coup. Un fusil à baïonnette (acte VII) tire quand il est chargé ;
  // pendant qu'il recharge, on pique à la baïonnette : c'est alors une arme de corps à corps (arme.baionnette).
  const ESTOCS = {};
  function armeJ(P) {
    const a = OA.ARMES[P.save.arme];
    if (!P.joueur.estoc || !a.baionnette) return a;
    return ESTOCS[P.save.arme] || (ESTOCS[P.save.arme] = Object.assign({ nom: a.nom }, a.baionnette));
  }
  function degatsJoueur(P) {
    const arme = armeJ(P);
    return arme.degats * P.bonus.degats * (niveau(P) >= 5 ? 1.3 : 1) * (P.joueur.effets.force > 0 ? 1.5 : 1);
  }

  // ---------- Effets visuels (lus par l'affichage) ----------
  function etincelles(P, x, y, z, n, c) {
    P.effets.push({ type: 'impact', x, y, z, t: 0, vie: 0.16, c, gros: n >= 8 }); // l'éclat en étoile au point du coup
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283, v = 1.5 + R() * 3;
      P.effets.push({ type: 'part', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 2 + R() * 3, t: 0, vie: 0.3 + R() * 0.25, c, taille: 2 + R() * 2 });
    }
  }
  function poussiere(P, x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283, v = 0.5 + R() * 2;
      P.effets.push({ type: 'part', x, y, z: 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0.5 + R(), t: 0, vie: 0.5 + R() * 0.4, c: '#e4e9ec', taille: 3 + R() * 3, doux: true });
    }
  }
  function texte(P, x, y, z, txt, c, gros) {
    P.textes.push({ x: x + (R() - 0.5) * 0.3, y, z, txt, c, t: 0, vie: gros ? 1.1 : 0.7, gros: !!gros });
  }

  // ---------- Butin ----------
  function lacher(P, x, y, it) {
    const a = R() * 6.283, v = 1 + R() * 1.6;
    P.butin.push(Object.assign({ x, y, z: 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 5 + R() * 2, age: 0 }, it));
  }
  function lacherOr(P, x, y, n) {
    while (n > 0) {
      const v = n >= 10 ? 5 : Math.min(n, 1 + Math.floor(R() * 2));
      lacher(P, x, y, { k: 'or', n: v });
      n -= v;
    }
  }
  function ouvrirCoffre(P, c) {
    c.ouvert = true;
    evt(P, 'coffre');
    poussiere(P, c.x, c.y, 6);
    for (const it of c.contenu) {
      if (it.k === 'arme' && P.save.armes.includes(it.id)) lacherOr(P, c.x, c.y, 20);
      else if (it.k === 'or') lacherOr(P, c.x, c.y, it.n);
      else lacher(P, c.x, c.y, { k: it.k, id: it.id });
    }
  }

  function gainXp(P, n) {
    const avant = niveau(P);
    P.save.xp += n;
    P.xpGagne += n;
    const apres = niveau(P);
    if (apres > avant) {
      P.joueur.pv = P.joueur.pvMax;
      P.ralenti = 1.0;
      evt(P, 'niveau', { niveau: apres });
    }
  }

  function ramasser(P, b) {
    const j = P.joueur, s = P.save;
    if (b.k === 'or') { s.or += b.n; P.orGagne += b.n; evt(P, 'or', { n: b.n }); }
    else if (b.k === 'potion') {
      if (j.potions < OA.POTIONS_MAX) { j.potions++; evt(P, 'potionPrise'); texte(P, j.x, j.y, 1.9, 'Potion', '#ff9d8a'); }
      else { j.pv = Math.min(j.pvMax, j.pv + 25); evt(P, 'potion'); texte(P, j.x, j.y, 1.9, '+25', '#9be38c'); }
    } else if (b.k === 'grenade') {
      j.grenades = Math.min(grenadesMax(s) + 2, j.grenades + 1); evt(P, 'potionPrise'); texte(P, j.x, j.y, 1.9, 'Grenade', '#e8e2c8', true);
    } else if (b.k === 'soin') {
      // Le gigot laissé par un ennemi d'élite : il rend de la vie tout de suite.
      const n = Math.min(j.pvMax - j.pv, OA.SOIN_GIGOT);
      j.pv += n; evt(P, 'potion'); texte(P, j.x, j.y, 1.9, '+' + Math.round(n), '#9be38c', true);
    } else if (b.k === 'objet') {
      const o = OA.OBJETS[b.id];
      j.effets[o.effet] = o.duree;
      evt(P, 'objet', { id: b.id });
      texte(P, j.x, j.y, 2.3, o.nom, '#ffd27a', true);
      texte(P, j.x, j.y, 1.8, o.court + ' · ' + o.duree + ' s', '#ffe9b0', true);
    } else if (b.k === 'arme') {
      if (!s.armes.includes(b.id)) { s.armes.push(b.id); s.arme = b.id; P.armesTrouvees.push(b.id); }
      evt(P, 'arme', { id: b.id });
      texte(P, j.x, j.y, 1.9, OA.ARMES[b.id].nom, '#ffd27a', true);
    } else if (b.k === 'fin') {
      P.etat = 'victoire';
      j.pv = j.pvMax;
      const r = s.niveaux[P.N.id] || (s.niveaux[P.N.id] = { victoires: 0, meilleurTemps: null });
      r.victoires++;
      if (!r.meilleurTemps || P.t < r.meilleurTemps) r.meilleurTemps = P.t;
      // La médaille d'or de la frise demande les quatre niveaux de l'âge gagnés en Difficile.
      if (s.difficulte === 'difficile') r.difficile = true;
      evt(P, 'victoire');
    }
  }

  function majButin(P, dt) {
    const j = P.joueur, N = P.N;
    for (let i = P.butin.length - 1; i >= 0; i--) {
      const b = P.butin[i];
      b.age += dt;
      if (!b.fixe && (b.z > 0 || b.vz > 0)) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 20 * dt;
        if (b.z <= 0) { b.z = 0; b.vz = 0; }
        b.x = borne(b.x, 0.5, N.longueur - 1); b.y = borne(b.y, OA.yMin(N, b.x, 0.5), OA.yMax(N, b.x, 0.5));
        horsMassif(N, b, 0.3);
      }
      if (b.age < 0.45 || j.etat === 'mort') continue;
      const dx = j.x - b.x, dy = j.y - b.y, d = hyp(dx, dy) || 0.001;
      if (b.k === 'or' && d < 2.4 && b.z === 0) { b.x += (dx / d) * 9 * dt; b.y += (dy / d) * 9 * dt; }
      if (d < 0.85) { P.butin.splice(i, 1); ramasser(P, b); }
    }
  }

  // ---------- Coups du héros ----------
  function viserAuto(P) {
    const j = P.joueur, arme = armeJ(P);
    if (arme.tir) {
      // L'arme à feu vise l'ennemi le plus proche devant soi (dans un large cône), sinon le plus proche tout court.
      let cible = null, best = 1e9;
      for (const e of P.ennemis) {
        if (e.etat === 'mort' || e.etat === 'cache' || Math.abs(e.z) > 0.7) continue;
        const dx = e.x - j.x, dy = e.y - j.y, d = hyp(dx, dy) || 0.001;
        if (d - e.rayon > arme.portee + 0.5) continue;
        const cos = (dx * j.fx + dy * j.fy) / d, cout = d * (cos > 0.6 ? 1 : 3);
        if (cout < best) { best = cout; cible = e; }
      }
      if (!cible) for (const c of P.coffres) {
        if (c.ouvert) continue;
        const d = hyp(c.x - j.x, c.y - j.y);
        if (d < 1.6 && d < best) { best = d; cible = c; }
      }
      if (cible) { const dx = cible.x - j.x, dy = cible.y - j.y, m = hyp(dx, dy); if (m > 0.01) { j.fx = dx / m; j.fy = dy / m; } }
      return;
    }
    let cible = null, bd = arme.portee + 0.9;
    for (const e of P.ennemis) {
      if (e.etat === 'mort' || e.etat === 'cache' || Math.abs(e.z) > 0.7) continue;
      const d = hyp(e.x - j.x, e.y - j.y) - e.rayon;
      if (d < bd) { bd = d; cible = e; }
    }
    if (!cible) for (const c of P.coffres) {
      if (c.ouvert) continue;
      const d = hyp(c.x - j.x, c.y - j.y) - 0.4;
      if (d < bd) { bd = d; cible = c; }
    }
    if (cible) {
      const dx = cible.x - j.x, dy = cible.y - j.y, m = hyp(dx, dy);
      if (m > 0.01) { j.fx = dx / m; j.fy = dy / m; }
    }
  }

  function demarrerAttaque(P, n, inp) {
    const j = P.joueur;
    if (inp && (inp.mx || inp.my)) { const m = hyp(inp.mx, inp.my); j.fx = inp.mx / m; j.fy = inp.my / m; }
    viserAuto(P);
    j.etat = 'attaque'; j.t = 0; j.combo = n; j.tampon = false; j.aFrappe = false;
    evt(P, 'coup', { n });
  }

  function blesserEnnemi(P, e, deg, recul, nx, ny, fort) {
    if (e.etat === 'mort') return;
    // Le mur de bouclier de Sigfred : de face, les coups simples glissent dessus ; un coup fort le brise et le laisse sonné.
    if (e.etat === 'garde' && nx * e.ax + ny * e.ay < -0.2) {
      if (!fort) { etincelles(P, e.x - e.ax * 0.6, e.y - e.ay * 0.6, 1.4, 6, '#e8e2d0'); texte(P, e.x, e.y, 2.4, 'BLOQUÉ', '#cfd6dc'); evt(P, 'choc'); return; }
      e.etat = 'etourdi'; e.etourdi = 1.6; e.nAtt++; texte(P, e.x, e.y, 2.8, 'BOUCLIER BRISÉ', '#ffffff', true); evt(P, 'choc');
    }
    // Talbot frappé pendant son thé : la tasse vole, il se brûle et reste sonné.
    if (e.etat === 'the') { e.etat = 'etourdi'; e.etourdi = TALBOT.brule; e.nAtt++; texte(P, e.x, e.y, 2.8, 'THÉ RENVERSÉ !', '#ffffff', true); etincelles(P, e.x, e.y, 1.6, 10, '#c98a3a'); evt(P, 'choc'); }
    // Le Cardinal béni : rien ne l'atteint tant que brille son halo.
    // Le Hauptmann terré : seules les grenades l'atteignent au fond de son trou, et elles font plus mal.
    if (e.terre && !P.parGrenade) { texte(P, e.x, e.y, 2.4, 'TERRÉ', '#d8d0bc'); evt(P, 'choc'); return; }
    if (e.terre) deg *= KARTOFFEL.grenadeX;
    // Le Mastodonte : de face, le blindage arrête presque tout ; les grenades passent partout.
    if (e.type === 'bretzel') {
      if (P.parGrenade) deg *= BRETZEL.grenadeX;
      else {
        const j = P.joueur, d = hyp(j.x - e.x, j.y - e.y) || 1;
        if (((j.x - e.x) * e.fx + (j.y - e.y) * e.fy) / d > BRETZEL.front) {
          deg *= BRETZEL.blinde; etincelles(P, e.x, e.y, 1.2, 5, '#e8e2d0');
          if (!(e.tBlinde > 0)) { e.tBlinde = 0.8; texte(P, e.x, e.y, 2.6, 'BLINDÉ', '#d8d0bc'); }
        }
      }
    }
    if (e.carre) { etincelles(P, e.x, e.y, 1.6, 6, '#e8e2d4'); texte(P, e.x, e.y, 2.4, 'DANS LE CARRÉ', '#e8e2d4'); evt(P, 'choc'); return; }
    if (e.halo > 0) { etincelles(P, e.x, e.y, 1.6, 6, '#ffe58a'); texte(P, e.x, e.y, 2.4, 'BÉNI', '#ffe58a'); evt(P, 'choc'); return; }
    // Le Cardinal frappé pendant son prêche : il perd le fil, et reste sonné.
    if (e.etat === 'preche') { e.etat = 'etourdi'; e.etourdi = CARDINAL.sonne; texte(P, e.x, e.y, 2.8, 'SERMON INTERROMPU !', '#ffffff', true); evt(P, 'choc'); }
    if (e.d.fragile && e.etat === 'etourdi') deg *= e.d.fragile;
    // Split Lip endormi, le Grille-Pain qui refroidit grille ouverte : la faiblesse qu'on apprend en combattant.
    if (e.etat === 'dort') deg *= OURS.dortX;
    if (e.type === 'grillepain' && e.etat === 'refroidit') { deg *= GRILLEPAIN.ouvertX; if (!(e.tGrille > 0)) { e.tGrille = 0.9; texte(P, e.x, e.y, 2.8, 'GRILLE OUVERTE !', '#ffb347', true); } }
    deg = Math.max(1, Math.round(deg));
    e.pv -= deg;
    e.flash = 0.12;
    texte(P, e.x, e.y, e.boss ? 2.4 : 1.7, String(deg), '#ffe9b0');
    etincelles(P, e.x, e.y, e.boss ? 1.3 : 0.9, 5, '#ffe2a8');
    evt(P, 'impact', { boss: e.boss });
    if (e.pv <= 0) { tuer(P, e, nx, ny); return; }
    if (e.boss) { e.encaisse = (e.encaisse || 0) + deg; e.kx += nx * recul * 0.06; e.ky += ny * recul * 0.06; return; }
    // Un ennemi qui a lancé son attaque ne s'arrête que sur un coup fort (3e coup, spéciale), sauf en Facile.
    // Un ennemi lourd ne bronche pas sous les coups simples.
    if (e.d.lourd && !fort) { e.kx += nx * recul * 0.15; e.ky += ny * recul * 0.15; return; }
    // Une balle de rafale pique sans arrêter : sinon la mitraillette clouerait tout le monde sur place.
    if (P.parRafale) { e.kx += nx * recul * 0.25; e.ky += ny * recul * 0.25; return; }
    const lance = e.etat === 'prep' || e.etat === 'frappe';
    if (lance && !fort && !P.diff.interrompt && !e.d.tireur) { e.kx += nx * recul * 0.3; e.ky += ny * recul * 0.3; return; }
    e.kx += nx * recul; e.ky += ny * recul;
    if (e.etat !== 'entre' && e.etat !== 'etourdi') { e.etat = 'touche'; e.t = 0.3; e.jeton = false; e.z = 0; }
  }

  // Ce qu'il faut ramasser ou franchir, au bout du chemin, pour gagner le niveau.
  function ouvrirFin(P) {
    // Le combat du bout du chemin est gagné : la vie revient en entier.
    const j = P.joueur;
    if (j.etat !== 'mort' && j.pv < j.pvMax) { texte(P, j.x, j.y, 2.1, 'Vie pleine', '#9be38c', true); j.pv = j.pvMax; evt(P, 'potion'); }
    P.butin.push({ k: 'fin', id: P.N.fin.objet, x: P.N.longueur - 1.6, y: OA.milieu(P.N, P.N.longueur - 1.6), z: 0, vx: 0, vy: 0, vz: 0, age: 0, fixe: true });
  }

  function tuer(P, e, nx, ny) {
    e.etat = 'mort'; e.t = 0; e.jeton = false; e.pv = 0; e.z = 0;
    if (e.d.ia === 'goliath') exploserGoliath(P, e);
    e.kx = (nx || 0) * 6; e.ky = (ny || 0) * 6;
    const lieu = { x: borne(e.x, 0.6, P.N.longueur - 1.2), y: 0 };
    lieu.y = borne(e.y, OA.yMin(P.N, lieu.x, 0.6), OA.yMax(P.N, lieu.x, 0.6));
    horsMassif(P.N, lieu, 0.4);
    const bx = lieu.x, by = lieu.y;
    gainXp(P, e.d.xp);
    lacherOr(P, bx, by, e.d.or[0] + Math.floor(R() * (e.d.or[1] - e.d.or[0] + 1)));
    evt(P, 'mortEnnemi', { boss: e.boss });
    if (e.d.demonte && !P.bossMort) {
      // Le loup s'effondre ; son cavalier roule à terre, se relève et reprend le combat à pied.
      const c = apparaitre(P, e.d.demonte, { de: 'avant', y: e.y }, e.zone);
      c.x = c.ex = borne(e.x + (ny || 0) * 0.8, 0.6, P.N.longueur - 0.6); c.y = c.ey = borne(e.y - (nx || 0) * 0.8, OA.yMin(P.N, c.x, 0.6), OA.yMax(P.N, c.x, 0.6));
      c.etat = 'touche'; c.t = 0.6; c.cd = 1.2; c.kx = (nx || 0) * 3; c.ky = (ny || 0) * 3; c.d0 = 1;
      horsMassif(P.N, c, c.rayon);
      texte(P, c.x, c.y, 2.4, 'Désarçonné !', '#ffffff', true);
    }
    if (e.boss) {
      P.bossMort = true;
      P.ralenti = 1.6; P.secousse = 14;
      for (const o of P.ennemis) if (o !== e && o.etat !== 'mort') { o.etat = 'mort'; o.t = 0; o.jeton = false; o.z = 0; }
      if (e.d.arme && !P.save.armes.includes(e.d.arme)) lacher(P, bx, by, { k: 'arme', id: e.d.arme });
      ouvrirFin(P);
      evt(P, 'bossMort');
    } else if (!e.d.invoque) {
      if (e.d.lourd) lacher(P, bx, by, { k: 'soin' }); // les élites laissent toujours un gigot
      const r = R();
      if (OA.HEROS.grenades && R() < GRENADE.chute) lacher(P, bx + 0.3, by, { k: 'grenade' });
      if (r < P.diff.potion) lacher(P, bx, by, { k: 'potion' });
      else if (r < P.diff.potion + 0.06) { const l = OA.objetsDu(P.N.heros); lacher(P, bx, by, { k: 'objet', id: l[Math.floor(R() * l.length)] }); }
    }
  }

  // Une grenade : elle part vers l'ennemi le plus proche devant soi (sinon droit devant), vole par-dessus tout, et éclate en tombant.
  function lancerGrenade(P, inp) {
    const j = P.joueur;
    if (inp && (inp.mx || inp.my)) { const m = hyp(inp.mx, inp.my); j.fx = inp.mx / m; j.fy = inp.my / m; }
    let cible = null, best = 1e9;
    for (const e of P.ennemis) {
      if (e.etat === 'mort' || e.etat === 'entre') continue;
      const dx = e.x - j.x, dy = e.y - j.y, d = hyp(dx, dy) || 0.001;
      if (d > GRENADE.portee + 0.5) continue;
      const cos = (dx * j.fx + dy * j.fy) / d, cout = d * (cos > 0.3 ? 1 : 4);
      if (cout < best) { best = cout; cible = e; }
    }
    let tx = j.x + j.fx * 4.5, ty = j.y + j.fy * 4.5;
    if (cible) { tx = cible.x; ty = cible.y; const d = hyp(tx - j.x, ty - j.y) || 1; j.fx = (tx - j.x) / d; j.fy = (ty - j.y) / d; }
    ty = borne(ty, OA.yMin(P.N, tx, 0.2), OA.yMax(P.N, tx, 0.2));
    P.projectiles.push({ x: j.x, y: j.y, z: 1.4, x0: j.x, y0: j.y, tx, ty, t: 0, vie: GRENADE.vol, ami: true, grenade: true, vx: (tx - j.x) / GRENADE.vol, vy: (ty - j.y) / GRENADE.vol });
    j.grenades--; j.cdGrenade = GRENADE.cd;
    texte(P, j.x, j.y, 2.3, 'Grenade !', '#e8e2c8', false);
    evt(P, 'lancer');
  }
  function exploserGrenade(P, p) {
    const j = P.joueur, r = GRENADE.rayon;
    poussiere(P, p.x, p.y, 12); etincelles(P, p.x, p.y, 0.5, 16, '#ffb14a'); etincelles(P, p.x, p.y, 1, 8, '#fff0b0');
    P.effets.push({ type: 'tir', x: p.x, y: p.y, z: 0.5, ang: 0, t: 0, vie: 0.6, gros: true, boum: true });
    P.secousse = Math.max(P.secousse, 10); evt(P, 'ecrase');
    const deg = GRENADE.degats * P.bonus.degats * (niveau(P) >= 5 ? 1.3 : 1) * (j.effets.force > 0 ? 1.5 : 1);
    P.parGrenade = true;
    for (const e of P.ennemis) {
      if (e.etat === 'mort' || e.etat === 'entre' || hyp(e.x - p.x, e.y - p.y) > r + e.rayon) continue;
      const dx = e.x - p.x, dy = e.y - p.y, m = hyp(dx, dy) || 1;
      blesserEnnemi(P, e, deg, 7, dx / m, dy / m, true);
    }
    P.parGrenade = false;
    for (const co of P.coffres) if (!co.ouvert && hyp(p.x - co.x, p.y - co.y) < r) ouvrirCoffre(P, co);
  }
  // Les armes à feu : une balle part dans la direction visée. Elle traverse jusqu'à perce ennemis ; puis il faut recharger.
  function tirer(P) {
    const j = P.joueur, arme = OA.ARMES[P.save.arme], t = arme.tir, n = t.plombs || 1, a0 = Math.atan2(j.fy, j.fx) + (t.disperse ? (R() - 0.5) * t.disperse : 0);
    // Un coffre à bout portant, sous les pieds : le tir l'ouvre aussi.
    for (const co of P.coffres) if (!co.ouvert && hyp(co.x - j.x, co.y - j.y) < 0.9) ouvrirCoffre(P, co);
    for (let k = 0; k < n; k++) {
      const a = a0 + (n > 1 ? (k / (n - 1) - 0.5) * t.ecart : 0), ux = Math.cos(a), uy = Math.sin(a), v = t.vitesse * (n > 1 ? 0.92 + R() * 0.16 : 1);
      P.projectiles.push({ x: j.x + ux * 0.7, y: j.y + uy * 0.7, z: 1.15, vx: ux * v, vy: uy * v, t: 0, vie: (arme.portee + 0.6) / v,
        degats: degatsJoueur(P), ami: true, balle: true, plomb: n > 1, perce: t.perce, vus: [], recul: 4 * (arme.recul || 1), fort: !!arme.fort, rafale: !!t.rafale, laser: !!t.laser, plasma: !!t.plasma });
    }
    j.rechargeTir = t.recharge;
    if (t.rafale) {
      // La rafale : un petit recul, une flamme courte, un claquement sec à chaque balle.
      j.kx -= j.fx * 0.25; j.ky -= j.fy * 0.25;
      P.effets.push({ type: 'tir', x: j.x + j.fx * 0.9, y: j.y + j.fy * 0.9, z: 1.15, ang: Math.atan2(j.fy, j.fx), t: 0, vie: 0.12, gros: false });
      P.secousse = Math.max(P.secousse, 1.2);
      P.stats.coups++;
      evt(P, 'rafale');
      return;
    }
    j.kx -= j.fx * 1.2; j.ky -= j.fy * 1.2;
    P.effets.push({ type: 'tir', x: j.x + j.fx * 0.9, y: j.y + j.fy * 0.9, z: 1.15, ang: Math.atan2(j.fy, j.fx), t: 0, vie: 0.5, gros: t.vitesse > 22 });
    P.secousse = Math.max(P.secousse, arme.fort ? 5 : 2.5);
    P.stats.coups++;
    evt(P, 'tir', { gros: !!arme.fort });
  }
  // La durée d'un coup : préparation, coup, fin. Une arme à feu épaule, tire, et se relève aussitôt ; elle recharge en marchant.
  function tempsCoup(arme, n) {
    if (arme.tir) return [arme.tir.prep, arme.tir.prep + 0.06, arme.tir.prep + 0.26];
    const c = COUPS[n], cad = arme.cadence;
    return [c.prep * cad, (c.prep + c.actif) * cad, (c.prep + c.actif + c.recup) * cad];
  }

  function frapper(P, n) {
    const j = P.joueur, arme = armeJ(P), c = COUPS[n];
    if (arme.tir) { tirer(P); return; }
    const cosA = Math.cos(arme.arc), fort = n === 2 || !!arme.fort;
    let touche = false;
    const dansArc = (x, y, r) => {
      const dx = x - j.x, dy = y - j.y, d = hyp(dx, dy) || 0.001, bord = d - r;
      if (bord > arme.portee) return null;
      if (bord > 0.35 && (dx * j.fx + dy * j.fy) / d < cosA) return null;
      return [dx / d, dy / d];
    };
    for (const e of P.ennemis) {
      if (e.etat === 'mort' || e.etat === 'cache' || Math.abs(e.z) > 0.7) continue;
      const n2 = dansArc(e.x, e.y, e.rayon);
      if (!n2) continue;
      let deg = degatsJoueur(P) * c.mult;
      const crit = arme.critique && R() < arme.critique;
      if (crit) { deg *= 2; texte(P, e.x, e.y, 2.5, 'Critique !', '#ffb347', true); }
      blesserEnnemi(P, e, deg, c.recul * (arme.recul || 1), n2[0], n2[1], fort);
      if (e.etat !== 'mort') {
        if (arme.saigne) { e.saigne = 3; e.dps = arme.saigne; }
        // Le 3e coup d'une arme qui assomme étourdit (sauf les boss et les colosses).
        if (n === 2 && arme.assomme && !e.boss && !e.d.lourd && e.etat !== 'entre') { e.etat = 'etourdi'; e.etourdi = 1.1; e.jeton = false; e.z = 0; }
      }
      touche = true;
    }
    for (const co of P.coffres) if (!co.ouvert && dansArc(co.x, co.y, 0.45)) { ouvrirCoffre(P, co); touche = true; }
    for (let i = P.projectiles.length - 1; i >= 0; i--) {
      const p = P.projectiles[i];
      if (!p.ami && dansArc(p.x, p.y, 0.2)) { P.projectiles.splice(i, 1); etincelles(P, p.x, p.y, 1, 4, '#d8cfc0'); touche = true; }
    }
    P.effets.push({ type: 'arc', arme: P.save.arme, x: j.x, y: j.y, ang: Math.atan2(j.fy, j.fx), demi: arme.arc, r: arme.portee + 0.3, t: 0, vie: arme.cadence < 0.8 ? 0.1 : 0.16, fort: n === 2 });
    if (touche) {
      const lourd = arme.fort ? 1.8 : arme.cadence < 0.8 ? 0.5 : 1;
      P.gel = (n === 2 ? 0.09 : 0.045) * lourd; P.secousse = Math.max(P.secousse, (n === 2 ? 7 : 3) * lourd);
    }
    P.stats.coups++;
  }

  function frapperSpecial(P) {
    const j = P.joueur, deg = degatsJoueur(P) * SPECIAL.mult;
    for (const e of P.ennemis) {
      if (e.etat === 'mort' || e.etat === 'cache') continue;
      const dx = e.x - j.x, dy = e.y - j.y, d = hyp(dx, dy) || 0.001;
      if (d - e.rayon <= SPECIAL.rayon) blesserEnnemi(P, e, deg, 9, dx / d, dy / d, true);
    }
    for (const co of P.coffres) if (!co.ouvert && hyp(co.x - j.x, co.y - j.y) < SPECIAL.rayon) ouvrirCoffre(P, co);
    for (let i = P.projectiles.length - 1; i >= 0; i--) {
      const p = P.projectiles[i];
      if (!p.ami && hyp(p.x - j.x, p.y - j.y) < SPECIAL.rayon) P.projectiles.splice(i, 1);
    }
    P.effets.push({ type: 'onde', x: j.x, y: j.y, r0: 0.4, r1: SPECIAL.rayon, t: 0, vie: 0.35, c: '255,236,190' });
    poussiere(P, j.x, j.y, 14);
    P.gel = 0.1; P.secousse = 10;
    evt(P, 'special');
  }

  // ---------- Dégâts reçus par le héros ----------
  function blesserJoueur(P, deg, src, e, opts) {
    const j = P.joueur;
    if (j.etat === 'mort' || j.invul > 0 || P.etat !== 'jeu') return 'rien';
    opts = opts || {};
    if (j.pilote) return blesserNavette(P, deg, src);
    let dx = j.x - src.x, dy = j.y - src.y;
    const m = hyp(dx, dy) || 1;
    dx /= m; dy /= m;
    let garde = false;
    if (j.etat === 'garde') {
      if (j.tGarde <= FENETRE_PARADE && !opts.nonParable) {
        P.stats.parades++;
        P.gel = 0.08; P.secousse = Math.max(P.secousse, 5);
        texte(P, j.x, j.y, 2, 'PARADE', '#ffffff', true);
        etincelles(P, j.x - dx * 0.5, j.y - dy * 0.5, 1.1, 9, '#ffffff');
        if (e && !opts.imparable && e.etat !== 'mort') {
          e.etat = 'etourdi'; e.etourdi = e.boss ? 1.4 : 1.7; e.jeton = false; e.z = 0;
          e.kx = -dx * 3; e.ky = -dy * 3;
        }
        j.invul = 0.35;
        evt(P, 'parade');
        return 'parade';
      }
      garde = true;
      deg *= opts.briseGarde || opts.nonParable ? 0.5 : 0.25;
    }
    deg *= P.diff.degats * (niveau(P) >= 4 ? 0.75 : 1) * (j.effets.peau > 0 ? 0.5 : 1);
    deg = Math.max(1, Math.round(deg));
    j.pv -= deg;
    P.stats.degatsRecus += deg;
    texte(P, j.x, j.y, 1.9, '-' + deg, garde ? '#c9d4dc' : '#ff6b5a');
    if (garde) {
      j.kx += dx * 2; j.ky += dy * 2; j.invul = 0.15;
      etincelles(P, j.x - dx * 0.4, j.y - dy * 0.4, 1.1, 4, '#c9d4dc');
      evt(P, 'bloque');
    } else {
      const rc = opts.recul || 5;
      j.kx += dx * rc; j.ky += dy * rc;
      j.etat = 'touche'; j.t = 0.22; j.invul = 0.7; j.z = 0; j.combo = 0; j.estoc = false;
      P.secousse = Math.max(P.secousse, 6);
      etincelles(P, j.x, j.y, 1, 5, '#ff7a66');
      evt(P, 'blesse');
    }
    if (j.pv <= 0) {
      j.pv = 0; j.etat = 'mort'; j.t = 0; j.z = 0;
      P.vies--; P.stats.morts++;
      P.etat = 'mort'; P.tEtat = 0;
      evt(P, 'mort', { vies: P.vies });
    }
    return garde ? 'bloque' : 'touche';
  }

  function blesserNavette(P, deg, src) {
    const j = P.joueur, n = P.navette;
    deg = Math.max(1, Math.round(deg * P.diff.degats * NAVETTE.degatsRecus * (j.effets.peau > 0 ? 0.5 : 1)));
    n.pv -= deg; P.stats.degatsRecus += deg;
    j.invul = 0.35;
    texte(P, j.x, j.y, 2.2, '-' + deg, '#8ad8ff');
    etincelles(P, j.x, j.y, 0.8, 5, '#8ad8ff');
    P.secousse = Math.max(P.secousse, 4);
    evt(P, 'bloque');
    if (n.pv <= 0) {
      // La navette explose : Gisèle saute à terre, un peu sonnée mais entière.
      n.pv = 0; n.etat = 'epave'; n.t = NAVETTE.epave; j.pilote = false;
      j.z = 0; j.etat = 'touche'; j.t = 0.4; j.invul = 1.6;
      bloquer(P, j, 0.4, true);
      n.x = j.x; n.y = j.y;
      poussiere(P, j.x, j.y, 12); etincelles(P, j.x, j.y, 0.6, 18, '#ffb14a');
      P.effets.push({ type: 'tir', x: j.x, y: j.y, z: 0.6, ang: 0, t: 0, vie: 0.6, gros: true, boum: true });
      P.secousse = 12; evt(P, 'ecrase');
      texte(P, j.x, j.y, 2.6, 'Navette détruite !', '#ffb347', true);
    }
    return 'bloque';
  }
  // La navette, garée ou en route vers Gisèle ; « V » pour monter, descendre ou l'appeler.
  function majNavette(P, dt, inp) {
    const j = P.joueur, n = P.navette;
    n.cd = Math.max(0, n.cd - dt);
    if (n.etat === 'epave') {
      n.t -= dt;
      if (n.t <= 0) { n.etat = 'libre'; n.pv = n.pvMax; texte(P, n.x, n.y, 2.2, 'Navette réparée', '#8ad8ff', true); evt(P, 'potion'); }
      if (inp.navette) texte(P, j.x, j.y, 2.3, 'Navette en réparation : ' + Math.ceil(n.t) + ' s', '#d8d0bc', false);
      return;
    }
    if (j.pilote) {
      n.x = j.x; n.y = j.y; n.fx = j.fx; n.fy = j.fy;
      if (inp.navette) {
        // On ne descend pas au-dessus d'un obstacle ou de l'eau.
        if (OA.dansMassif(P.N, j.x, j.y, 0.35)) { texte(P, j.x, j.y, 2.3, 'Pas ici : pose-toi sur le sol', '#d8d0bc', false); return; }
        j.pilote = false; j.z = 0; j.etat = 'libre'; evt(P, 'garde');
      }
      return;
    }
    if (n.etat === 'garee') {
      // Garée à l'entrée d'un couloir : elle attend que l'arène soit vidée.
      if (P.zone && P.zone.def.aPied) { if (inp.navette) texte(P, j.x, j.y, 2.3, 'La navette ne passe pas ici', '#d8d0bc', false); return; }
      n.etat = 'libre';
    }
    if (n.etat === 'rappel') {
      // Elle vole droit vers Gisèle, par-dessus tout.
      const dx = j.x - n.x, dy = j.y - n.y, d = hyp(dx, dy) || 1;
      n.x += (dx / d) * Math.min(d, NAVETTE.rappel * dt); n.y += (dy / d) * Math.min(d, NAVETTE.rappel * dt);
      n.fx = dx / d; n.fy = dy / d;
      if (d < 0.5) n.etat = 'libre';
    }
    if (inp.navette && j.etat !== 'mort') {
      if (hyp(n.x - j.x, n.y - j.y) < NAVETTE.prise && (j.etat === 'libre' || j.etat === 'garde')) {
        j.pilote = true; j.etat = 'libre'; n.etat = 'libre'; j.combo = 0;
        texte(P, j.x, j.y, 2.3, 'Aux commandes !', '#8ad8ff', false); evt(P, 'changeArme', { id: 'navette' });
      } else if (n.etat !== 'rappel') { n.etat = 'rappel'; texte(P, j.x, j.y, 2.3, 'Navette, viens !', '#8ad8ff', false); }
    }
  }
  // Gisèle aux commandes : on file, et les deux lasers tirent tant qu'on tient J.
  function piloter(P, dt, inp) {
    const j = P.joueur, n = P.navette, mm = hyp(inp.mx, inp.my);
    const vit = OA.HEROS.vitesse * NAVETTE.vitesse * (j.effets.vif > 0 ? 1.3 : 1);
    if (j.etat === 'touche') { j.t -= dt; if (j.t <= 0) j.etat = 'libre'; }
    if (mm) {
      const ux = inp.mx / mm, uy = inp.my / mm;
      j.x += ux * vit * dt; j.y += uy * vit * dt; j.fx = ux; j.fy = uy; j.marche += vit * dt; j.bouge = true;
    }
    if ((inp.attaque || inp.tient) && n.cd <= 0) {
      n.cd = NAVETTE.cadence; n.cote = -n.cote;
      // Les lasers visent le robot le plus proche devant (ou à défaut le plus proche) ; à défaut, droit devant.
      let cible = null, best = 1e9;
      for (const e of P.ennemis) {
        if (e.etat === 'mort' || e.etat === 'cache' || e.etat === 'entre') continue;
        const dx = e.x - j.x, dy = e.y - j.y, d = hyp(dx, dy) || 0.01;
        if (d - e.rayon > NAVETTE.portee) continue;
        const cout = d * ((dx * j.fx + dy * j.fy) / d > 0.5 ? 1 : 3);
        if (cout < best) { best = cout; cible = e; }
      }
      if (!cible) for (const co of P.coffres) if (!co.ouvert && hyp(co.x - j.x, co.y - j.y) < 4) { cible = co; break; }
      let ux = j.fx, uy = j.fy;
      if (cible) { const dx = cible.x - j.x, dy = cible.y - j.y, d = hyp(dx, dy) || 1; ux = dx / d; uy = dy / d; j.fx = ux; j.fy = uy; }
      const ox = -uy * 0.42 * n.cote, oy = ux * 0.42 * n.cote, v = NAVETTE.vitLaser;
      for (const co of P.coffres) if (!co.ouvert && hyp(co.x - j.x, co.y - j.y) < 1.1) ouvrirCoffre(P, co);
      P.projectiles.push({ x: j.x + ux * 0.8 + ox, y: j.y + uy * 0.8 + oy, z: 1.0, vx: ux * v, vy: uy * v, t: 0, vie: (NAVETTE.portee + 0.6) / v,
        degats: Math.round(NAVETTE.degats * (j.effets.force > 0 ? 1.5 : 1)), ami: true, balle: true, laser: true, survole: true, perce: 1, vus: [], recul: 1.2, rafale: true });
      evt(P, 'rafale');
      P.stats.coups++;
    }
  }

  function reprendre(P) {
    const j = P.joueur;
    j.x = P.reprise.x; j.y = P.reprise.y; j.z = 0; j.kx = j.ky = 0; j.fx = 1; j.fy = 0;
    j.pv = j.pvMax; j.etat = 'libre'; j.invul = 2; j.combo = 0;
    P.ennemis.length = 0; P.projectiles.length = 0; P.crue = null; P.dangers = []; P.ferrets = [];
    if (P.zone) { P.zone.etat = P.zone.def.boss && P.bossMort ? 'finie' : 'attente'; P.zone.vague = -1; P.zone = null; }
    if (P.mission) { P.mission = nouvelleMission(P.N); P.defaiteMission = null; }
    P.etat = 'jeu';
    evt(P, 'reprise');
  }

  // ---------- Le héros ----------
  function majJoueur(P, dt, inp) {
    const j = P.joueur, N = P.N, niv = niveau(P);
    j.invul = Math.max(0, j.invul - dt);
    j.cdSpecial = Math.max(0, j.cdSpecial - dt);
    j.cdGrenade = Math.max(0, (j.cdGrenade || 0) - dt);
    j.rechargeTir = Math.max(0, (j.rechargeTir || 0) - dt);
    // La mitraillette chauffe en tirant, et refroidit dès qu'on lâche la détente.
    const A0 = OA.ARMES[P.save.arme];
    j.tirant = Math.max(0, (j.tirant || 0) - dt);
    if (j.chaleur > 0 && j.tirant <= 0) j.chaleur = Math.max(0, j.chaleur - ((A0.tir && A0.tir.refroidit) || 0.6) * dt);
    if (j.surchauffe && j.chaleur <= 0.3) { j.surchauffe = false; texte(P, j.x, j.y, 2.3, 'Refroidie', '#d8d0bc', false); }
    for (const k in j.effets) j.effets[k] = Math.max(0, j.effets[k] - dt);
    j.x += j.kx * dt; j.y += j.ky * dt;
    const fr = Math.exp(-9 * dt);
    j.kx *= fr; j.ky *= fr;
    j.bouge = false;
    if (j.etat === 'mort') { j.t += dt; contraindreJoueur(P); return; }

    if (inp.potion && j.potions > 0 && j.pv < j.pvMax) {
      j.potions--;
      j.pv = Math.min(j.pvMax, j.pv + OA.SOIN_POTION);
      texte(P, j.x, j.y, 1.9, '+' + OA.SOIN_POTION, '#9be38c', true);
      etincelles(P, j.x, j.y, 1, 8, '#9be38c');
      evt(P, 'potion');
    }

    if (P.navette) majNavette(P, dt, inp);
    if (j.pilote) { piloter(P, dt, inp); contraindreJoueur(P); finJoueur(P); return; }
    // Changer d'arme : seulement entre deux coups ; une demande faite en plein coup attend qu'il finisse.
    if (inp.arme) j.changer = inp.arme;
    if (j.changer && j.etat === 'libre') {
      const l = Object.keys(OA.ARMES).filter((k) => P.save.armes.includes(k));
      if (l.length > 1) {
        const i = l.indexOf(P.save.arme);
        P.save.arme = l[(i + j.changer + l.length) % l.length];
        texte(P, j.x, j.y, 2.3, OA.ARMES[P.save.arme].nom, '#f3e6c4', false);
        evt(P, 'changeArme', { id: P.save.arme });
      }
      j.changer = 0;
    }

    // La fondue du Cardinal colle aux bottes : on y avance à moitié moins vite.
    j.colle = P.dangers.some((g) => (g.effet === 'fromage' || g.effet === 'glace') && g.tombe && dansDanger(g, j.x, j.y, 0));
    const vit = OA.HEROS.vitesse * (j.effets.vif > 0 ? 1.3 : 1) * (j.colle ? CARDINAL.ralenti : 1);
    const mm = hyp(inp.mx, inp.my);
    const marcher = (f) => {
      if (!mm) return;
      const ux = inp.mx / mm, uy = inp.my / mm;
      j.x += ux * vit * f * dt; j.y += uy * vit * f * dt;
      j.fx = ux; j.fy = uy;
      j.marche += vit * f * dt; j.bouge = true;
    };

    switch (j.etat) {
      case 'libre':
        if (A0.tir && A0.tir.rafale && (inp.attaque || inp.tient)) {
          // La rafale : on tire tant que le bouton reste enfoncé, en marchant (moins vite) ; la jauge pleine, l'arme se bloque.
          if (j.surchauffe) { if (inp.attaque) texte(P, j.x, j.y, 2.3, 'Trop chaude !', '#ffb347', false); marcher(1); break; }
          marcher(A0.tir.marche || 0.8);
          if (j.rechargeTir <= 0) {
            viserAuto(P); tirer(P);
            j.chaleur = (j.chaleur || 0) + A0.tir.chauffe; j.tirant = 0.2;
            if (j.chaleur >= 1) { j.chaleur = 1; j.surchauffe = true; texte(P, j.x, j.y, 2.5, 'Surchauffe !', '#ff8a5a', true); evt(P, 'choc'); }
          }
          break;
        }
        if (inp.attaque && OA.ARMES[P.save.arme].baionnette) { j.estoc = j.rechargeTir > 0; demarrerAttaque(P, 0, inp); }
        else if (inp.attaque && OA.ARMES[P.save.arme].tir && j.rechargeTir > 0) { if (!j.avertiTir) { j.avertiTir = true; texte(P, j.x, j.y, 2.3, 'Rechargement…', '#d8d0bc', false); } marcher(1); }
        else if (inp.attaque) demarrerAttaque(P, 0, inp);
        else if (inp.special && OA.HEROS.grenades) {
          if (j.grenades > 0 && j.cdGrenade <= 0) lancerGrenade(P, inp);
          else if (j.grenades <= 0) texte(P, j.x, j.y, 2.3, 'Plus de grenades', '#d8d0bc', false);
          marcher(1);
        } else if (inp.special && niv >= 3 && j.cdSpecial <= 0) {
          j.etat = 'special'; j.t = 0; j.aFrappe = false; j.cdSpecial = P.recharge;
          j.invul = Math.max(j.invul, SPECIAL.fin + 0.1);
          evt(P, 'saut');
        } else if (inp.garde && niv >= 2) { j.etat = 'garde'; j.tGarde = 0; evt(P, 'garde'); }
        else marcher(1);
        break;
      case 'attaque': {
        const c = COUPS[j.combo], arme = armeJ(P);
        const [tPrep, tActif, tFin] = tempsCoup(arme, j.combo);
        j.t += dt;
        if (arme.tir) {
          // Épauler, tirer, se relever : pas d'enchaînement, on ne bouge pas en visant.
          if (!j.aFrappe && j.t >= tPrep) { j.aFrappe = true; frapper(P, 0); }
          if (inp.garde && niv >= 2 && j.aFrappe) { j.etat = 'garde'; j.tGarde = 0; evt(P, 'garde'); break; }
          if (j.t >= tFin) { j.etat = 'libre'; j.combo = 0; j.avertiTir = false; }
          break;
        }
        // La garde peut couper la fin d'un coup : on n'est jamais coincé dans son attaque.
        if (inp.garde && niv >= 2 && j.aFrappe) { j.etat = 'garde'; j.tGarde = 0; j.combo = 0; evt(P, 'garde'); break; }
        const pasA = c.pas * (j.combo === 2 && arme.fente ? arme.fente : 1);
        if (j.t < tActif) { j.x += j.fx * (pasA / tActif) * dt; j.y += j.fy * (pasA / tActif) * dt; }
        if (!j.aFrappe && j.t >= tPrep) { j.aFrappe = true; frapper(P, j.combo); }
        if (inp.attaque) j.tampon = true;
        if (j.t >= tActif + 0.08 && j.tampon && j.combo < 2) demarrerAttaque(P, j.combo + 1, inp);
        else if (j.t >= tFin) {
          j.etat = 'libre'; j.combo = 0; j.estoc = false;
          if (j.tampon) { if (OA.ARMES[P.save.arme].baionnette) j.estoc = j.rechargeTir > 0; demarrerAttaque(P, 0, inp); }
        }
        break;
      }
      case 'special':
        j.t += dt;
        if (j.t < SPECIAL.saut) { j.z = Math.sin((j.t / SPECIAL.saut) * Math.PI) * 1.3; marcher(0.6); }
        else {
          j.z = 0;
          if (!j.aFrappe) { j.aFrappe = true; frapperSpecial(P); }
          if (j.t >= SPECIAL.fin) j.etat = 'libre';
        }
        break;
      case 'garde':
        j.tGarde += dt;
        if (mm) { j.fx = inp.mx / mm; j.fy = inp.my / mm; }
        if (inp.attaque) demarrerAttaque(P, 0, inp);
        else if (!inp.garde && j.tGarde > 0.12) j.etat = 'libre';
        break;
      case 'touche':
        j.t -= dt;
        if (j.t <= 0) j.etat = 'libre';
        break;
    }
    contraindreJoueur(P);
    finJoueur(P);
  }
  function finJoueur(P) {
    const j = P.joueur, N = P.N;
    for (const f of P.feux) if (!f.allume && j.x >= f.x - 0.6) {
      f.allume = true;
      P.reprise = { x: f.x, y: OA.milieu(N, f.x) };
      evt(P, 'feu');
    }
    if (P.premiere) for (const c of N.conseils) if (!P.vus[c.id] && j.x >= c.x) {
      P.vus[c.id] = true;
      evt(P, 'conseil', { texte: c.texte, tactile: c.tactile });
    }
  }

  function contraindreJoueur(P) {
    const j = P.joueur, N = P.N;
    let x0 = 0.5, x1 = N.longueur - 0.8;
    if (P.zone) { x0 = Math.max(x0, P.zone.def.x0); x1 = Math.min(x1, P.zone.def.x1); }
    j.x = borne(j.x, x0, x1);
    // En navette, on survole la roche et l'eau ; seuls les bords du monde arrêtent.
    if (j.pilote) { j.y = borne(j.y, OA.yMin(N, j.x, 0.45), OA.yMax(N, j.x, 0.45)); horsCrue(P, j, 0.4); j._px = j.x; j._py = j.y; return; }
    horsCrue(P, j, 0.4);
    bloquer(P, j, 0.4, false);
  }
  // L'eau de la crue repousse vers la terre ferme ce qui s'y trouve.
  function horsCrue(P, o, m) {
    const c = P.crue;
    if (!c) return;
    if (o.y > c.y1 - m) o.y = c.y1 - m;
    o.x = borne(o.x, c.x0 + m, c.x1 - m);
  }
  // Les coups qui tombent sans attaquant à côté : les flèches des archers de Talbot, le boulet de la bombarde,
  // la poix de Glacidas. Annoncés en orange au sol, ils frappent à la fin de l'annonce (dur) ; la poix brûle encore (reste).
  // k : 'cercle' (x, y, r) ou 'bande' (toute la largeur de l'arène, entre x - larg/2 et x + larg/2).
  function danger(P, o) { P.dangers.push(Object.assign({ t: 0, tick: 0, tombe: false, reste: 0 }, o)); }
  const dansDanger = (g, x, y, m) => (g.k === 'bande' ? Math.abs(x - g.x) <= g.larg / 2 + m
    : g.k === 'rang' ? Math.abs(y - g.y) <= g.larg / 2 + m && x >= g.x0 - m && x <= g.x1 + m : hyp(x - g.x, y - g.y) <= g.r + m);
  function majDangers(P, dt) {
    if (!P.dangers.length) return;
    // Le boss tombé, tout s'éteint.
    if (P.bossMort || !P.zone) { P.dangers.length = 0; return; }
    const j = P.joueur, sol = j.z < 0.3;
    for (let i = P.dangers.length - 1; i >= 0; i--) {
      const g = P.dangers[i];
      g.t += dt;
      if (!g.tombe && g.t >= g.dur) {
        g.tombe = true;
        if (g.effet === 'boulet') { for (let y = OA.yMin(P.N, g.x, 0); y < OA.yMax(P.N, g.x, 0); y += 1.5) poussiere(P, g.x, y, 3); P.secousse = Math.max(P.secousse, 14); evt(P, 'ecrase'); }
        else if (g.effet === 'poix') { etincelles(P, g.x, g.y, 0.3, 12, '#ffb14a'); evt(P, 'tison'); }
        else if (g.effet === 'pendule') { poussiere(P, g.x, g.y, 6); etincelles(P, g.x, g.y, 0.6, 12, '#ffd27a'); texte(P, g.x, g.y, 1.6, 'COUCOU !', '#ffe6a8', true); P.secousse = Math.max(P.secousse, 7); evt(P, 'ecrase'); }
        else if (g.effet === 'salve') { for (let x = g.x0; x < g.x1; x += 1.2) etincelles(P, x, g.y, 1, 1, '#e8e2d0'); P.secousse = Math.max(P.secousse, 6); evt(P, 'tir', { gros: true }); }
        else if (g.effet === 'fromage') { etincelles(P, g.x, g.y, 0.3, 10, '#f2d36a'); evt(P, 'tison'); }
        else if (g.effet === 'roulette') { etincelles(P, g.x, g.y, 0.3, 6, g.coul === 'rouge' ? '#e04a3a' : '#2a2626'); etincelles(P, g.x, g.y, 0.6, 4, '#ffd27a'); P.secousse = Math.max(P.secousse, 7); if (!P.tBoumRoulette || P.t - P.tBoumRoulette > 0.2) { P.tBoumRoulette = P.t; evt(P, 'ecrase'); } }
        else if (g.effet === 'obus') { poussiere(P, g.x, g.y, 8); etincelles(P, g.x, g.y, 0.4, 12, '#ffb14a'); P.effets.push({ type: 'tir', x: g.x, y: g.y, z: 0.4, ang: 0, t: 0, vie: 0.5, gros: true, boum: true }); P.secousse = Math.max(P.secousse, 9); evt(P, 'ecrase'); }
        else if (g.effet === 'glace') { etincelles(P, g.x, g.y, 0.3, 14, '#dff4ff'); texte(P, g.x, g.y, 1.4, 'CRAC !', '#dff4ff', true); P.secousse = Math.max(P.secousse, 6); evt(P, 'ecrase'); }
        else { etincelles(P, g.x, g.y, 0.2, 5, '#e6dcc0'); }
        if (sol && dansDanger(g, j.x, j.y, j.rayon * 0.4)) blesserJoueur(P, g.deg, g.k === 'bande' ? { x: g.x, y: j.y } : g.k === 'rang' ? { x: j.x, y: g.y } : g, null, { nonParable: true, imparable: true, recul: g.effet === 'boulet' ? 10 : 5 });
      }
      if (g.tombe && g.t < g.dur + g.reste) {
        g.tick -= dt;
        // Le nuage de gaz dérive vers le héros.
        if (g.derive) { const dx = j.x - g.x, dy = j.y - g.y, m = hyp(dx, dy) || 1; if (m > 0.3) { g.x += (dx / m) * g.derive * dt; g.y += (dy / m) * g.derive * dt; } }
        if (g.dps && g.tick <= 0 && sol && dansDanger(g, j.x, j.y, 0)) { g.tick = 0.5; blesserJoueur(P, g.dps * 0.5, g, null, { nonParable: true, imparable: true, recul: g.effet === 'fromage' ? 0.5 : 4 }); }
      } else if (g.tombe) P.dangers.splice(i, 1);
    }
  }
  // Un feu de poix qui prend sur le pont ; au-delà de feuxMax, le plus ancien s'éteint.
  // Les ferrets de diamants que sème Lord Bouquinquant : le héros les ramasse (de l'or, et le duc, vexé, reste interdit),
  // ou le duc les reprend (il regagne de la vie).
  function majFerrets(P, dt) {
    if (!P.ferrets.length) return;
    const j = P.joueur, b = P.ennemis.find((e) => e.type === 'bouquinquant' && e.etat !== 'mort');
    if (!b || P.bossMort) { P.ferrets.length = 0; return; }
    for (let i = P.ferrets.length - 1; i >= 0; i--) {
      const f = P.ferrets[i];
      f.t += dt;
      if (j.etat !== 'mort' && hyp(j.x - f.x, j.y - f.y) < 0.75) {
        P.ferrets.splice(i, 1); lacherOr(P, j.x, j.y, 4); etincelles(P, f.x, f.y, 0.5, 10, '#dff4ff');
        texte(P, j.x, j.y, 2.2, 'Un ferret !', '#dff4ff', true); evt(P, 'objet');
        if (b.etat !== 'etourdi' && b.etat !== 'prep' && b.etat !== 'frappe') { b.etat = 'etourdi'; b.etourdi = BOUQ.vexe; texte(P, b.x, b.y, 2.8, 'MES FERRETS !', '#ffffff', true); }
      } else if (hyp(b.x - f.x, b.y - f.y) < 0.9) {
        P.ferrets.splice(i, 1); b.pv = Math.min(b.pvMax, b.pv + b.pvMax * BOUQ.soinFerret); etincelles(P, f.x, f.y, 1, 8, '#9be38c');
        texte(P, b.x, b.y, 2.6, '+' + Math.round(b.pvMax * BOUQ.soinFerret), '#9be38c', true);
      }
    }
  }
  // Un baril de poudre de Jean Guiton saute : il blesse tout ce qui est autour, le maire compris.
  function exploserBaril(P, p) {
    const j = P.joueur, r = GUITON.rayonBaril;
    poussiere(P, p.x, p.y, 10); etincelles(P, p.x, p.y, 0.5, 18, '#ffb14a'); etincelles(P, p.x, p.y, 1, 10, '#fff0b0');
    P.effets.push({ type: 'tir', x: p.x, y: p.y, z: 0.5, ang: 0, t: 0, vie: 0.6, gros: true, boum: true });
    P.secousse = Math.max(P.secousse, 12); evt(P, 'ecrase');
    texte(P, p.x, p.y, 1.8, 'BOUM !', '#ffb347', true);
    if (j.z < 0.6 && hyp(j.x - p.x, j.y - p.y) < r + j.rayon) blesserJoueur(P, GUITON.degBaril, p, null, { nonParable: true, imparable: true, recul: 9 });
    for (const e of P.ennemis) {
      if (e.etat === 'mort' || hyp(e.x - p.x, e.y - p.y) > r + e.rayon) continue;
      const dx = e.x - p.x, dy = e.y - p.y, m = hyp(dx, dy) || 1;
      blesserEnnemi(P, e, e.boss ? GUITON.degBarilBoss : GUITON.degBarilEnnemi, 8, dx / m, dy / m, true);
    }
  }
  // Un Goliath saute : il blesse tout ce qui est autour, le général compris (et fait sauter les autres Goliath).
  function exploserGoliath(P, g) {
    const j = P.joueur, r = CHOUCROUTE.rayonGoliath;
    poussiere(P, g.x, g.y, 12); etincelles(P, g.x, g.y, 0.5, 18, '#ffb14a'); etincelles(P, g.x, g.y, 1, 10, '#fff0b0');
    P.effets.push({ type: 'tir', x: g.x, y: g.y, z: 0.5, ang: 0, t: 0, vie: 0.6, gros: true, boum: true });
    P.secousse = Math.max(P.secousse, 12); evt(P, 'ecrase');
    texte(P, g.x, g.y, 1.8, 'BOUM !', '#ffb347', true);
    if (P.bossMort) return;
    if (j.z < 0.6 && hyp(j.x - g.x, j.y - g.y) < r + j.rayon) blesserJoueur(P, CHOUCROUTE.degGoliath, g, null, { nonParable: true, imparable: true, recul: 9 });
    for (const e of P.ennemis) {
      if (e === g || e.etat === 'mort' || e.etat === 'entre' || hyp(e.x - g.x, e.y - g.y) > r + e.rayon) continue;
      const dx = e.x - g.x, dy = e.y - g.y, m = hyp(dx, dy) || 1;
      if (e.boss) texte(P, e.x, e.y, 3.0, e.d.aieDrone || 'MEIN GOLIATH !', '#ffffff', true);
      blesserEnnemi(P, e, e.boss ? CHOUCROUTE.degGoliathBoss : e.d.ia === 'goliath' ? 99 : CHOUCROUTE.degGoliathEnnemi, 8, dx / m, dy / m, true);
    }
  }
  // Une flaque de fondue : elle colle et brûle un peu ; au-delà de flaquesMax, la plus ancienne refroidit.
  function flaqueDeFondue(P, x, y) {
    const fl = P.dangers.filter((g) => g.effet === 'fromage');
    if (fl.length >= CARDINAL.flaquesMax) P.dangers.splice(P.dangers.indexOf(fl[0]), 1);
    danger(P, { k: 'cercle', x, y, r: CARDINAL.rayonFondue, dur: 0.01, deg: 10, effet: 'fromage', reste: CARDINAL.fromage, dps: CARDINAL.dpsFromage });
  }
  function feuDePoix(P, x, y) {
    const feux = P.dangers.filter((g) => g.effet === 'poix');
    if (feux.length >= GLACIDAS.feuxMax) P.dangers.splice(P.dangers.indexOf(feux[0]), 1);
    danger(P, { k: 'cercle', x, y, r: GLACIDAS.rayonPoix, dur: 0.01, deg: 12, effet: 'poix', reste: GLACIDAS.feu, dps: GLACIDAS.dpsFeu });
  }
  // Un point au hasard dans l'arène, sur la terre ferme.
  function auHasard(P, zd, m) {
    for (let k = 0; k < 20; k++) {
      const x = zd.x0 + m + R() * (zd.x1 - zd.x0 - 2 * m), y = OA.yMin(P.N, x, m) + R() * (OA.yMax(P.N, x, m) - OA.yMin(P.N, x, m));
      if (!OA.dansMassif(P.N, x, y, 0.3)) return [x, y];
    }
    return [(zd.x0 + zd.x1) / 2, OA.milieu(P.N, (zd.x0 + zd.x1) / 2)];
  }
  // Les renforts qu'un boss appelle aux deux tiers, à la moitié… de sa vie (N.appels).
  function appeler(P, e, zd) {
    const appels = P.N.appels || [];
    e.nAppels = e.nAppels || 0;
    if (e.nAppels >= appels.length || e.pv >= e.pvMax * (1 - (e.nAppels + 1) / (appels.length + 1))) return null;
    const ap = appels[e.nAppels++];
    for (const q of ap.qui) apparaitre(P, q.t, q.dx === undefined ? q : { de: q.de, x: borne(e.x + q.dx, zd.x0 + 1, zd.x1 - 1) }, e.zone);
    e.etat = 'rugit'; e.t = 0; P.secousse = 8;
    evt(P, 'rugit'); evt(P, 'renfort', { texte: ap.texte });
    return ap;
  }

  // L'eau monte (ou se retire) doucement vers son niveau.
  function majCrue(P, dt) {
    const c = P.crue;
    if (!c) return;
    const W = P.N.largeur, v = CRUE.vitesse * dt;
    const cb = P.bossMort || !P.zone ? null : c.cible;
    const vers = (a, b) => (Math.abs(b - a) <= v ? b : a + Math.sign(b - a) * v);
    if (cb) { c.y1 = vers(c.y1, cb.y1); c.x0 = vers(c.x0, cb.x0); c.x1 = vers(c.x1, cb.x1); }
    else {
      // Sigfred tombé : la Seine rentre dans son lit.
      c.y1 = vers(c.y1, W + 0.5); c.x0 = vers(c.x0, c.x0 - 3); c.x1 = vers(c.x1, c.x1 + 3);
      if (c.y1 >= W + 0.5) P.crue = null;
    }
  }

  // Garde quelque chose (rayon m) hors de la roche : contre une paroi de face, il glisse le long ;
  // contre le flanc d'une avancée, il est arrêté, et glisse vers le chemin s'il en touche le coin (toujours, pour les ennemis).
  function bloquer(P, o, m, toujours) {
    const N = P.N;
    const ym = OA.yMin(N, o.x, m), yM = OA.yMax(N, o.x, m);
    // Côté eau, la même chose que côté roche : on glisse le long de la rive, le flanc d'une baie nous arrête.
    if (o.y > yM) {
      const px = o._px === undefined ? o.x : o._px, py = o._py === undefined ? yM : o._py;
      if (py <= yM) o.y = py;
      else if (o.y - yM <= 1.6 * Math.abs(o.x - px) + 0.02) o.y = yM; // une rive en pente douce : on glisse le long
      else if (o.y <= OA.yMax(N, px, m)) { if (toujours || o.y - yM < 0.6) o.y = Math.max(ym, o.y - 0.05); o.x = px; }
      else if (py <= OA.yMax(N, px, m)) { o.x = px; o.y = py; }
      else o.y = yM;
    }
    if (o.y < ym) {
      const px = o._px === undefined ? o.x : o._px, py = o._py === undefined ? ym : o._py;
      if (py >= ym) o.y = py;
      else if (ym - o.y <= 1.6 * Math.abs(o.x - px) + 0.02) o.y = ym; // une paroi en pente douce : on glisse le long
      else if (o.y >= OA.yMin(N, px, m)) { if (toujours || ym - o.y < 0.6) o.y = Math.min(OA.yMax(N, o.x, m), o.y + 0.05); o.x = px; }
      else if (py >= OA.yMin(N, px, m)) { o.x = px; o.y = py; }
      else o.y = ym;
    }
    horsMassif(N, o, m);
    o._px = o.x; o._py = o.y;
  }
  // Sort quelque chose (rayon m) d'un massif, par le côté le plus proche : on glisse le long de la roche.
  function horsMassif(N, o, m) {
    const M = N.massifs;
    if (!M) return;
    for (const s of M) {
      const x0 = s.x0 - m, x1 = s.x1 + m, y0 = s.y0 - m, y1 = s.y1 + m;
      if (o.x <= x0 || o.x >= x1 || o.y <= y0 || o.y >= y1) continue;
      const dg = o.x - x0, dd = x1 - o.x, dh = o.y - y0, db = y1 - o.y, mn = Math.min(dg, dd, dh, db);
      if (mn === dh) o.y = y0; else if (mn === db) o.y = y1; else if (mn === dg) o.x = x0; else o.x = x1;
    }
  }

  // ---------- Les ennemis ----------
  function apparaitre(P, type, sp, zone) {
    const d = OA.ENNEMIS[type], zd = zone.def, W = P.N.largeur;
    const e = {
      id: P.idSuivant++, type, d, zone, boss: !!d.boss, rayon: d.rayon,
      x: 0, y: 0, z: 0, ex: 0, ey: 0, z0: 0, kx: 0, ky: 0, fx: -1, fy: 0, ax: -1, ay: 0,
      pv: Math.round(d.pv * P.diff.pv), pvMax: Math.round(d.pv * P.diff.pv),
      etat: 'entre', t: 0, flash: 0, etourdi: 0, jeton: false, marche: R() * 6,
      cd: 0.4 + R() * 0.8, sens: R() < 0.5 ? 1 : -1, aTouche: false, nAtt: 0, att: null, parcouru: 0,
    };
    const dy = (R() - 0.5) * 0.6;
    if (sp.de === 'avant') { e.x = zd.x1 + 3 + R() * 2; e.y = sp.y + dy; e.ex = zd.x1 - 1.5 - R() * 2; e.ey = e.y; }
    else if (sp.de === 'arriere') { e.x = zd.x0 - 3 - R() * 2; e.y = sp.y + dy; e.ex = zd.x0 + 1.5 + R() * 2; e.ey = e.y; }
    else if (sp.de === 'haut') { const h = OA.bordHaut(P.N, sp.x); e.x = sp.x; e.y = h - 1.3; e.z = 1; e.ex = sp.x; e.ey = h + 1.3; }
    else if (sp.de === 'bas') { const yb = OA.bordBas(P.N, sp.x); e.x = sp.x; e.y = yb + 1.4; e.z = -0.6; e.ex = sp.x; e.ey = yb - 1.3; }
    else if (sp.de === 'fond') { e.x = P.N.longueur + 1.6 + (d.rayon - 1) * 2; e.ex = zd.x1 - 3.5 - (d.rayon - 1) * 2; e.y = e.ey = OA.milieu(P.N, e.ex); }
    e.ex = borne(e.ex, zd.x0 + 0.5, zd.x1 - 0.5);
    // Pendant la crue, on débarque sur ce qui reste de rive.
    if (P.crue) { e.ex = borne(e.ex, P.crue.x0 + 1, P.crue.x1 - 1); e.ey = Math.min(e.ey, P.crue.y1 - 1.3); }
    // Personne n'entre en traversant un massif : on décale la ligne d'entrée au-dessus ou au-dessous.
    for (const s of P.N.massifs || []) {
      const m = d.rayon + 0.25;
      if (Math.max(e.x, e.ex) <= s.x0 - m || Math.min(e.x, e.ex) >= s.x1 + m || e.ey <= s.y0 - m || e.ey >= s.y1 + m) continue;
      if (sp.de === 'avant' || sp.de === 'arriere') { e.ey = e.ey - s.y0 < s.y1 - e.ey ? s.y0 - m : s.y1 + m; e.y = e.ey; }
      else if (sp.de === 'haut') e.ey = Math.min(e.ey, s.y0 - m);
      else if (sp.de === 'bas') e.ey = Math.max(e.ey, s.y1 + m);
    }
    e.z0 = e.z;
    e.d0 = hyp(e.ex - e.x, e.ey - e.y) || 1;
    P.ennemis.push(e);
    return e;
  }

  const viser = (e, dx, dy, dist) => { e.fx = dx / dist; e.fy = dy / dist; };
  const avancer = (e, nx, ny, v, dt) => { e.x += nx * v * dt; e.y += ny * v * dt; e.marche += v * dt; };
  function orbiter(e, dx, dy, dist, rayon, v, dt) {
    const nx = dx / dist, ny = dy / dist, rad = borne(dist - rayon, -1, 1);
    const mx = nx * rad - ny * e.sens * 0.6, my = ny * rad + nx * e.sens * 0.6;
    const m = hyp(mx, my) || 1;
    avancer(e, mx / m, my / m, v, dt);
  }
  const jetonsPris = (P) => P.ennemis.reduce((n, e) => n + (e.jeton ? 1 : 0), 0);
  function prendreJeton(P, e) {
    if (e.jeton) return true;
    if (jetonsPris(P) >= P.diff.attaquants) return false;
    e.jeton = true;
    return true;
  }


  // ---------- Se battre à couvert (âges 8 et 9) ----------
  // Les obstacles qui arrêtent les balles : les massifs, sauf l'eau.
  const couverts = (N) => N._couverts || (N._couverts = (N.massifs || []).filter((m) => !m.eau));
  // Rien ne coupe la ligne de tir entre a et b ?
  const enVue = (N, ax, ay, bx, by) => !couverts(N).some((m) => OA.coupe(ax, ay, bx, by, m.x0, m.x1, m.y0, m.y1));
  const posable = (P, e, x, y) => x > e.zone.def.x0 + 0.4 && x < e.zone.def.x1 - 0.4 && y > OA.yMin(P.N, x, 0.45) && y < OA.yMax(P.N, x, 0.45) && !OA.dansMassif(P.N, x, y, e.rayon + 0.05);
  // Un abri : un point au pied d'un obstacle, caché du héros, ni trop près ni trop loin de lui, que personne d'autre n'a pris.
  function chercherAbri(P, e, dMin, dMax) {
    const j = P.joueur, zd = e.zone.def, m = e.rayon + 0.32;
    let mieux = null, best = 1e9;
    for (const b of couverts(P.N)) {
      if (b.x1 < zd.x0 - 1 || b.x0 > zd.x1 + 1) continue;
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      const pts = [[b.x0 - m, cy], [b.x1 + m, cy], [cx, b.y0 - m], [cx, b.y1 + m], [b.x0 - m, b.y0 + 0.3], [b.x0 - m, b.y1 - 0.3], [b.x1 + m, b.y0 + 0.3], [b.x1 + m, b.y1 - 0.3]];
      for (const [px, py] of pts) {
        if (!posable(P, e, px, py)) continue;
        const dj = hyp(px - j.x, py - j.y);
        if (dj < dMin || dj > dMax || enVue(P.N, j.x, j.y, px, py)) continue;
        if (P.ennemis.some((o) => o !== e && o.abri && hyp(o.abri[0] - px, o.abri[1] - py) < 1.0)) continue;
        const c = hyp(px - e.x, py - e.y) + Math.abs(dj - (dMin + dMax) / 2) * 0.6;
        if (c < best) { best = c; mieux = [px, py]; }
      }
    }
    return mieux;
  }
  // D'où tirer : le point le plus proche de l'abri, en vue du héros.
  function chercherSortie(P, e) {
    const j = P.joueur, a = e.abri || [e.x, e.y];
    let mieux = null, best = 1e9;
    for (const r of [0.8, 1.4, 2.1]) for (let k = 0; k < 12; k++) {
      const an = (k / 12) * Math.PI * 2, px = a[0] + Math.cos(an) * r, py = a[1] + Math.sin(an) * r;
      if (!posable(P, e, px, py) || !enVue(P.N, px, py, j.x, j.y)) continue;
      const c = r + hyp(px - j.x, py - j.y) * 0.05;
      if (c < best) { best = c; mieux = [px, py]; }
    }
    return mieux;
  }
  // Aller vers un point en contournant les obstacles.
  function allerVers(P, e, x, y, v, dt) {
    const w = OA.detour(P.N, e.x, e.y, x, y, 0.37) || [x, y];
    const wx = w[0] - e.x, wy = w[1] - e.y, wm = hyp(wx, wy) || 1;
    avancer(e, wx / wm, wy / wm, Math.min(v, wm / dt), dt);
    viser(e, wx, wy, wm);
    return hyp(x - e.x, y - e.y);
  }
  // La salve : n balles, une toutes les « cadence » secondes ; le balayage les répartit sur un arc.
  function tirerBalle(P, e, ang) {
    const d = e.d, v = d.vitBalle || 17, ax = Math.cos(ang), ay = Math.sin(ang);
    P.projectiles.push({ x: e.x + ax * 0.5, y: e.y + ay * 0.5, z: 1, vx: ax * v, vy: ay * v, t: 0, vie: (d.portee || 11) / v, degats: d.degats, ami: false, src: e, balle: true, laser: !!d.laser });
    P.effets.push({ type: 'tir', x: e.x + ax * 0.8, y: e.y + ay * 0.8, z: 1.1, ang, t: 0, vie: 0.3, gros: false });
    evt(P, 'lancer');
  }
  function salve(P, e, dt) {
    const d = e.d;
    e.tt -= dt;
    if (e.tirs > 0 && e.tt <= 0) {
      const n = d.salve || 1, i = n - e.tirs, base = Math.atan2(e.ay, e.ax);
      const ang = d.balayage ? base + e.sensTir * (-d.balayage / 2 + (d.balayage * i) / Math.max(1, n - 1)) : base + (R() - 0.5) * 2 * (d.disperse || 0);
      tirerBalle(P, e, ang);
      e.tirs--; e.tt = d.cadence || 0.12;
    }
    if (e.tirs <= 0 && e.tt <= 0) {
      e.etat = 'recup'; e.t = 0;
      if (d.enraye) texte(P, e.x, e.y, 2.4, d.enraye, '#ffd27a');
    }
  }

  // Un ennemi annonce son coup. e.dur : durée de l'annonce. e.forme : la zone rouge dessinée au sol,
  // { k: 'secteur', r, arc } | { k: 'couloir', lon, larg } | { k: 'cercle', r, x, y }.
  // fige : part de l'annonce pendant laquelle la visée suit encore le héros. parable : la parade renverse l'attaquant.
  function annoncer(e, att, dur, forme, dx, dy, dist) {
    e.att = att; e.etat = 'prep'; e.t = 0; e.dur = dur; e.forme = forme;
    e.ax = dx / dist; e.ay = dy / dist;
  }
  const suivre = (e, dx, dy, dist) => {
    if (e.forme.fige && e.t < e.dur * e.forme.fige) { e.ax = dx / dist; e.ay = dy / dist; viser(e, dx, dy, dist); return true; }
    return false;
  };
  const finCoup = (e) => { e.etat = 'approche'; e.jeton = false; e.cd = e.d.pause * (0.7 + R() * 0.6); };

  // La charge d'un boss : il fonce tout droit et s'assomme s'il rencontre un bord de l'arène.
  function foncer(P, e, dt, dist, v, deg, sonne, lonMax) {
    const j = P.joueur, zd = e.zone.def, W = P.N.largeur, my = e.rayon * 0.9 + 0.1;
    e.x += e.ax * v * dt; e.y += e.ay * v * dt;
    e.parcouru += v * dt; e.marche += v * dt;
    if (!e.aTouche && dist < e.rayon + j.rayon + 0.15) { e.aTouche = true; blesserJoueur(P, deg, e, e, { imparable: true, recul: 11 }); }
    // Audit GPT (18 déc.) : les rochers de l'arène comptent aussi ; attire-le dessus, il s'y assomme.
    const roc = OA.dansMassif(P.N, e.x + e.ax * e.rayon, e.y + e.ay * e.rayon, 0);
    const mur = e.x <= zd.x0 + 0.8 || e.x >= zd.x1 - 0.3 || e.y <= OA.yMin(P.N, e.x, my) + 0.01 || e.y >= OA.yMax(P.N, e.x, my) - 0.01 || (roc && !roc.eau);
    if (mur && e.parcouru > 1.5) {
      e.etat = 'etourdi'; e.etourdi = sonne; e.nAtt++; e.cd = 0.4;
      P.secousse = 12;
      poussiere(P, e.x + e.ax, e.y + e.ay, 12);
      texte(P, e.x, e.y, 2.6, 'SONNÉ', '#ffffff', true);
      evt(P, 'choc');
    } else if (e.parcouru >= lonMax) { e.etat = 'recup'; e.t = 0; }
  }

  function secouerSol(P, x, y, r, n, force) {
    P.secousse = Math.max(P.secousse, force);
    P.effets.push({ type: 'onde', x, y, r0: Math.min(0.8, r * 0.3), r1: r, t: 0, vie: 0.4, c: '255,120,90' });
    poussiere(P, x, y, n);
  }

  const IA = {
    chasseur(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur;
      if (e.etat === 'approche') {
        viser(e, dx, dy, dist);
        if (j.etat === 'mort') { orbiter(e, dx, dy, dist, 3.5, d.vitesse * 0.5, dt); return; }
        const peut = e.jeton || jetonsPris(P) < P.diff.attaquants;
        if (!peut || e.cd > 0.6) orbiter(e, dx, dy, dist, 2.9, d.vitesse * 0.7, dt);
        else if (dist - j.rayon > d.portee * 0.72) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
        else if (e.cd <= 0 && prendreJeton(P, e)) {
          annoncer(e, 'coup', d.prep, { k: 'secteur', r: d.portee, arc: d.arc, parable: true }, dx, dy, dist);
          evt(P, 'grogne');
        }
      } else if (e.etat === 'prep') {
        e.t += dt;
        if (e.t >= e.dur) {
          e.etat = 'frappe'; e.t = 0;
          evt(P, 'coupEnnemi');
          if (dist - j.rayon <= d.portee && (dx * e.ax + dy * e.ay) / dist >= Math.cos(d.arc)) blesserJoueur(P, d.degats, e, e);
        }
      } else if (e.etat === 'frappe') {
        e.t += dt;
        if (e.t >= 0.22) { e.etat = 'recup'; e.t = 0; }
      } else if (e.etat === 'recup') {
        e.t += dt;
        if (e.t >= d.recup) finCoup(e);
      }
    },

    // Le Briseur d'os : lent, lourd. Il abat sa massue sur un cercle devant lui, puis reste un long moment à découvert.
    briseur(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur;
      if (e.etat === 'approche') {
        viser(e, dx, dy, dist);
        if (j.etat === 'mort') { orbiter(e, dx, dy, dist, 3.8, d.vitesse * 0.5, dt); return; }
        const peut = e.jeton || jetonsPris(P) < P.diff.attaquants;
        if (!peut || e.cd > 0.6) orbiter(e, dx, dy, dist, 3.3, d.vitesse * 0.7, dt);
        else if (dist - j.rayon > d.portee + 0.2) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
        else if (e.cd <= 0 && prendreJeton(P, e)) {
          annoncer(e, 'masse', d.prep, { k: 'cercle', r: d.rayonCoup, fige: 0.4, x: e.x, y: e.y }, dx, dy, dist);
          evt(P, 'grogne');
        }
      } else if (e.etat === 'prep') {
        e.t += dt;
        suivre(e, dx, dy, dist);
        const f = e.forme;
        f.x = e.x + e.ax * d.portee; f.y = e.y + e.ay * d.portee;
        if (e.t >= e.dur) {
          e.etat = 'frappe'; e.t = 0;
          secouerSol(P, f.x, f.y, d.rayonCoup, 8, 7);
          evt(P, 'masse');
          if (hyp(j.x - f.x, j.y - f.y) <= d.rayonCoup + 0.2) blesserJoueur(P, d.degats, e, e, { briseGarde: true, recul: 8 });
        }
      } else if (e.etat === 'frappe') {
        e.t += dt;
        if (e.t >= 0.25) { e.etat = 'recup'; e.t = 0; }
      } else if (e.etat === 'recup') {
        e.t += dt;
        if (e.t >= d.recup) finCoup(e);
      }
    },

    loup(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur;
      if (e.etat === 'approche') {
        viser(e, dx, dy, dist);
        if (j.etat === 'mort') { orbiter(e, dx, dy, dist, 4, d.vitesse * 0.5, dt); return; }
        if (dist > 3.8) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
        else if (e.cd <= 0 && dist > 1.2 && prendreJeton(P, e)) {
          annoncer(e, 'bond', d.prep, { k: 'couloir', lon: 3.4, larg: 0.7, fige: 0.5 }, dx, dy, dist);
          evt(P, 'grogne');
        } else orbiter(e, dx, dy, dist, 2.8, d.vitesse * 0.75, dt);
      } else if (e.etat === 'prep') {
        e.t += dt;
        suivre(e, dx, dy, dist);
        if (e.t >= e.dur) { e.etat = 'frappe'; e.t = 0; e.aTouche = false; }
      } else if (e.etat === 'frappe') {
        e.t += dt;
        e.x += e.ax * 9.5 * dt; e.y += e.ay * 9.5 * dt;
        e.z = Math.sin(Math.min(1, e.t / 0.34) * Math.PI) * 0.5;
        if (!e.aTouche && dist < e.rayon + j.rayon + 0.15) { e.aTouche = true; blesserJoueur(P, d.degats, e, e); }
        if (e.t >= 0.34 && e.etat === 'frappe') { e.etat = 'recup'; e.t = 0; e.z = 0; }
      } else if (e.etat === 'recup') {
        e.t += dt;
        if (e.t >= d.recup) finCoup(e);
      }
    },

    // Le sonneur : il garde ses distances et, tant qu'il y a moins de deux sangliers, souffle dans sa corne pour en appeler deux.
    sonneur(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      if (e.etat === 'approche') {
        viser(e, dx, dy, dist);
        const meute = P.ennemis.filter((o) => o.type === (d.appelle || 'sanglier') && o.etat !== 'mort').length;
        if (j.etat !== 'mort' && e.cd <= 0 && meute < 2 && e.nAtt < 2) annoncer(e, 'appel', d.prep, { k: 'cercle', r: 0.9, x: e.x, y: e.y, fige: 0 }, dx, dy, dist);
        else if (dist < 4.5) avancer(e, -dx / dist, -dy / dist, d.vitesse, dt);
        else if (dist > 8) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
        else orbiter(e, dx, dy, dist, 6.5, d.vitesse * 0.5, dt);
      } else if (e.etat === 'prep') {
        e.t += dt;
        if (e.t >= e.dur) {
          e.etat = 'frappe'; e.t = 0;
          // Deux sangliers sortent des fourrés, de part et d'autre du chemin.
          for (const de of ['haut', 'bas']) {
            const x = borne(j.x + (R() - 0.5) * 4, zd.x0 + 1, zd.x1 - 1), s = apparaitre(P, d.appelle || 'sanglier', { de, x }, e.zone);
            s.cd = 0.6 + R() * 0.5;
          }
          texte(P, e.x, e.y, 2.4, d.cri || 'Sangliers !', '#ffd36a', true);
          e.nAtt++; // deux appels au plus : sa corne s'essouffle
          evt(P, 'grogne');
        }
      } else if (e.etat === 'frappe') {
        e.t += dt;
        if (e.t >= 0.5) { e.etat = 'recup'; e.t = 0; }
      } else if (e.etat === 'recup') {
        e.t += dt;
        if (e.t >= d.recup) finCoup(e);
      }
    },

    // Le tireur à couvert : il court s'abriter derrière un obstacle (les balles s'y brisent), en sort de côté pour une courte salve,
    // puis s'y remet. De temps en temps, il avance d'un bond vers un abri plus proche. On le prend à revers, ou on le cueille quand il se montre.
    abri(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, N = P.N;
      if (e.etat === 'approche') {
        if (j.etat === 'mort') return;
        e.reAbri = (e.reAbri || 0) - dt;
        if (e.reAbri <= 0) {
          e.reAbri = 0.8;
          if (!e.abri || e.bond || enVue(N, j.x, j.y, e.abri[0], e.abri[1]) || hyp(e.abri[0] - j.x, e.abri[1] - j.y) < 3) {
            const n = e.bond ? chercherAbri(P, e, 3.5, Math.max(4.5, dist - 2)) : null;
            e.abri = n || chercherAbri(P, e, d.loin ? 6 : 4, d.loin ? 11 : 8.5);
            e.bond = false;
          }
        }
        if (e.abri && hyp(e.abri[0] - e.x, e.abri[1] - e.y) > 0.25) { allerVers(P, e, e.abri[0], e.abri[1], d.vitesse * 1.25, dt); e.court = true; return; }
        e.court = false;
        viser(e, dx, dy, dist);
        if (!e.abri) {
          // Pas d'abri : il garde ses distances, comme un tireur ordinaire.
          if (dist < 3.6) avancer(e, -dx / dist, -dy / dist, d.vitesse, dt);
          else if (dist > 8) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          else orbiter(e, dx, dy, dist, 6, d.vitesse * 0.5, dt);
        }
        if (e.cd > 0 || !prendreJeton(P, e)) return;
        if (enVue(N, e.x, e.y, j.x, j.y) && dist < (d.portee || 11) - 1) annoncer(e, 'tir', d.prep, { k: 'couloir', lon: d.portee || 11, larg: d.balayage ? 0.5 : 0.25, fige: 0.7 }, dx, dy, dist);
        else { e.sortie = chercherSortie(P, e); if (e.sortie) { e.etat = 'sort'; e.t = 0; } else { e.etat = 'contourne'; e.t = 0; } }
      } else if (e.etat === 'contourne') {
        // Aucun angle de tir : il fait le tour de l'obstacle vers le héros, puis cherche un nouvel abri.
        e.t += dt;
        allerVers(P, e, j.x, j.y, d.vitesse, dt);
        if (e.t > 1.3 || enVue(N, e.x, e.y, j.x, j.y)) { finCoup(e); e.cd = 0.3; e.abri = null; e.reAbri = 0; }
      } else if (e.etat === 'sort') {
        e.t += dt;
        const r = allerVers(P, e, e.sortie[0], e.sortie[1], d.vitesse * 1.4, dt);
        if (r < 0.2 || e.t > 1.4) {
          if (enVue(N, e.x, e.y, j.x, j.y)) annoncer(e, 'tir', d.prep, { k: 'couloir', lon: d.portee || 11, larg: d.balayage ? 0.5 : 0.25, fige: 0.7 }, dx, dy, dist);
          else finCoup(e);
        }
      } else if (e.etat === 'prep') {
        e.t += dt;
        suivre(e, dx, dy, dist);
        if (e.t >= e.dur) { e.etat = 'frappe'; e.t = 0; e.tirs = d.salve || 1; e.tt = 0; e.sensTir = R() < 0.5 ? 1 : -1; }
      } else if (e.etat === 'frappe') salve(P, e, dt);
      else if (e.etat === 'recup') {
        e.t += dt;
        if (e.t >= d.recup) { finCoup(e); if (R() < (d.bond || 0.35)) { e.bond = true; e.reAbri = 0; } else e.reAbri = Math.min(e.reAbri, 0.1); }
      }
    },

    // La mitrailleuse lourde : son servant s'installe à l'abri et balaie tout un secteur d'une longue rafale, puis elle s'enraye
    // ou il change le canon : c'est le moment de foncer sur lui ou de le prendre de flanc. Il ne bronche pas sous les coups simples.
    nid(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, N = P.N;
      if (e.etat === 'approche') {
        if (j.etat === 'mort') return;
        e.reAbri = (e.reAbri || 0) - dt;
        if (!e.abri && e.reAbri <= 0) { e.reAbri = 1.5; e.abri = chercherAbri(P, e, 5, 10); }
        if (e.abri && !e.pose && hyp(e.abri[0] - e.x, e.abri[1] - e.y) > 0.25 && (e.tPose = (e.tPose || 0) + dt) < 5) { allerVers(P, e, e.abri[0], e.abri[1], d.vitesse, dt); return; }
        e.pose = true;
        viser(e, dx, dy, dist);
        // Collé à lui, on l'oblige à reculer pour reprendre sa place.
        if (dist < 2.2) { avancer(e, -dx / dist, -dy / dist, d.vitesse * 0.6, dt); e.pose = false; e.abri = null; e.tPose = 0; }
        if (e.cd > 0 || !prendreJeton(P, e)) return;
        if (enVue(N, e.x, e.y, j.x, j.y)) annoncer(e, 'rafale', d.prep, { k: 'secteur', r: d.portee, arc: d.balayage + 0.25, fige: 0.6 }, dx, dy, dist);
        else { e.sortie = chercherSortie(P, e); if (e.sortie) { e.etat = 'sort'; e.t = 0; } else { e.etat = 'contourne'; e.t = 0; e.abri = null; e.pose = false; e.tPose = 0; } }
      } else if (e.etat === 'contourne') {
        e.t += dt;
        allerVers(P, e, j.x, j.y, d.vitesse, dt);
        if (e.t > 2 || enVue(N, e.x, e.y, j.x, j.y)) { finCoup(e); e.cd = 0.2; e.abri = [e.x, e.y]; e.pose = true; }
      } else if (e.etat === 'sort') {
        e.t += dt;
        const r = allerVers(P, e, e.sortie[0], e.sortie[1], d.vitesse, dt);
        if (r < 0.2 || e.t > 2) {
          e.abri = [e.x, e.y]; e.pose = true;
          if (enVue(N, e.x, e.y, j.x, j.y)) annoncer(e, 'rafale', d.prep, { k: 'secteur', r: d.portee, arc: d.balayage + 0.25, fige: 0.6 }, dx, dy, dist);
          else finCoup(e);
        }
      } else if (e.etat === 'prep') {
        e.t += dt;
        suivre(e, dx, dy, dist);
        if (e.t >= e.dur) { e.etat = 'frappe'; e.t = 0; e.tirs = d.salve; e.tt = 0; e.sensTir = R() < 0.5 ? 1 : -1; }
      } else if (e.etat === 'frappe') salve(P, e, dt);
      else if (e.etat === 'recup') {
        e.t += dt;
        if (e.t >= d.recup) finCoup(e);
      }
    },

    lanceur(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur;
      if (e.etat === 'approche') {
        viser(e, dx, dy, dist);
        if (j.etat === 'mort') return;
        if (e.cd <= 0 && dist > 2.6 && dist < 9.5 && prendreJeton(P, e)) annoncer(e, 'tir', d.prep, { k: 'couloir', lon: 11, larg: 0.22, fige: 0.75 }, dx, dy, dist);
        else if (dist < 3.4) avancer(e, -dx / dist, -dy / dist, d.vitesse, dt);
        else if (dist > 7.5) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
        else orbiter(e, dx, dy, dist, 6, d.vitesse * 0.5, dt);
      } else if (e.etat === 'prep') {
        e.t += dt;
        suivre(e, dx, dy, dist);
        if (e.t >= e.dur) {
          e.etat = 'frappe'; e.t = 0;
          const v = d.balle ? 17 : 11;
          P.projectiles.push({ x: e.x + e.ax * 0.5, y: e.y + e.ay * 0.5, z: 1, vx: e.ax * v, vy: e.ay * v, t: 0, vie: 14.3 / v, degats: d.degats, ami: false, src: e, pierre: !!d.pierre, fleche: !!d.fleche, balle: !!d.balle });
          if (d.balle) P.effets.push({ type: 'tir', x: e.x + e.ax * 0.8, y: e.y + e.ay * 0.8, z: 1.1, ang: Math.atan2(e.ay, e.ax), t: 0, vie: 0.45, gros: false });
          evt(P, 'lancer');
        }
      } else if (e.etat === 'frappe') {
        e.t += dt;
        if (e.t >= 0.2) { e.etat = 'recup'; e.t = 0; }
      } else if (e.etat === 'recup') {
        e.t += dt;
        if (e.t >= d.recup) finCoup(e);
      }
    },

    // Le Lancier libyen : il s'arrête à longueur de lance et pique tout droit, loin. Parable ; après le coup, la lance est longue à ramener.
    piquier(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur;
      if (e.etat === 'approche') {
        viser(e, dx, dy, dist);
        if (j.etat === 'mort') { orbiter(e, dx, dy, dist, 3.8, d.vitesse * 0.5, dt); return; }
        const peut = e.jeton || jetonsPris(P) < P.diff.attaquants;
        if (!peut || e.cd > 0.6) orbiter(e, dx, dy, dist, 3.4, d.vitesse * 0.7, dt);
        else if (dist - j.rayon > d.portee * 0.85) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
        else if (e.cd <= 0 && prendreJeton(P, e)) {
          annoncer(e, 'pique', d.prep, { k: 'couloir', lon: d.portee, larg: d.larg, fige: 0.5, parable: true }, dx, dy, dist);
          evt(P, 'grogne');
        }
      } else if (e.etat === 'prep') {
        e.t += dt;
        suivre(e, dx, dy, dist);
        if (e.t >= e.dur) {
          e.etat = 'frappe'; e.t = 0;
          evt(P, 'coupEnnemi');
          const along = dx * e.ax + dy * e.ay, cote = Math.abs(dx * -e.ay + dy * e.ax);
          if (along > -0.3 && along - j.rayon <= d.portee && cote <= d.larg / 2 + j.rayon) blesserJoueur(P, d.degats, e, e, { recul: 7 });
        }
      } else if (e.etat === 'frappe') {
        e.t += dt;
        if (e.t >= 0.22) { e.etat = 'recup'; e.t = 0; }
      } else if (e.etat === 'recup') {
        e.t += dt;
        if (e.t >= d.recup) finCoup(e);
      }
    },

    // Le Porte-braise : il se tient à distance et lance un tison qui retombe là où se tenait le héros.
    braise(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur;
      if (e.etat === 'approche') {
        viser(e, dx, dy, dist);
        if (j.etat === 'mort') return;
        if (e.cd <= 0 && dist > 2.4 && dist < 8.5 && prendreJeton(P, e)) {
          annoncer(e, 'tison', d.prep, { k: 'cercle', r: d.rayonCoup, x: j.x, y: j.y, fige: 0.55 }, dx, dy, dist);
        } else if (dist < 3.2) avancer(e, -dx / dist, -dy / dist, d.vitesse, dt);
        else if (dist > 7) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
        else orbiter(e, dx, dy, dist, 5.5, d.vitesse * 0.5, dt);
      } else if (e.etat === 'prep') {
        e.t += dt;
        const f = e.forme;
        if (suivre(e, dx, dy, dist)) { f.x = j.x; f.y = j.y; }
        if (e.t >= e.dur) {
          e.etat = 'frappe'; e.t = 0;
          secouerSol(P, f.x, f.y, d.rayonCoup, 6, 5);
          etincelles(P, f.x, f.y, 0.3, 12, '#ffb14a');
          evt(P, 'tison');
          if (hyp(j.x - f.x, j.y - f.y) <= d.rayonCoup + 0.15) blesserJoueur(P, d.degats, { x: f.x, y: f.y }, null, { recul: 6 });
        }
      } else if (e.etat === 'frappe') {
        e.t += dt;
        if (e.t >= 0.2) { e.etat = 'recup'; e.t = 0; }
      } else if (e.etat === 'recup') {
        e.t += dt;
        if (e.t >= d.recup) finCoup(e);
      }
    },

    ours(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      if (e.etat !== 'dort' && e.rugi) e.somme = (e.somme || 0) + dt;
      switch (e.etat) {
        case 'approche':
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 9; evt(P, 'rugit'); break; }
          if (!e.renfort && e.pv < e.pvMax * 0.5) {
            e.renfort = true; e.etat = 'rugit'; e.t = 0; P.secousse = 9;
            apparaitre(P, 'loup', { de: 'haut', x: borne(e.x - 2, zd.x0 + 1, zd.x1 - 1) }, e.zone);
            apparaitre(P, 'loup', { de: 'bas', x: borne(e.x + 2, zd.x0 + 1, zd.x1 - 1) }, e.zone);
            evt(P, 'rugit'); evt(P, 'renfort', { texte: 'Split Lip appelle la meute.' });
            break;
          }
          if (j.etat === 'mort') break;
          // Split Lip, l'ours qui ronfle : toutes les huit secondes de combat, il s'assoupit. Il ronfle : frappe-le, ça fait plus mal.
          if (e.somme >= OURS.somme && e.cd <= 0) { e.somme = 0; e.etat = 'dort'; e.t = 0; e.zzz = 0; texte(P, e.x, e.y, 3, 'Zzz… IL RONFLE !', '#cfe3ff', true); evt(P, 'grogne'); break; }
          if (e.cd <= 0) {
            let att = null;
            if (e.pv < e.pvMax * 0.5 && e.nAtt % 3 === 2 && dist < 4.5) att = 'ecrase';
            else if (dist > 4.5 || e.nAtt % 4 === 3) att = 'charge';
            else if (dist < 3.0) att = 'patte';
            if (att) {
              const forme = att === 'patte' ? { k: 'secteur', r: OURS.porteePatte, arc: OURS.arcPatte, parable: true }
                : att === 'ecrase' ? { k: 'cercle', r: OURS.rayonEcrase }
                  : { k: 'couloir', lon: 11, larg: 3.0, fige: 0.6 };
              annoncer(e, att, PREP_OURS[att], forme, dx, dy, dist);
              evt(P, att === 'charge' ? 'rugit' : 'grogne');
              break;
            }
          }
          if (dist > 2.2) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.1) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'prep':
          e.t += dt;
          suivre(e, dx, dy, dist);
          if (e.t >= e.dur) {
            if (e.att === 'patte') {
              e.etat = 'frappe'; e.t = 0;
              evt(P, 'coupEnnemi');
              if (dist - j.rayon <= OURS.porteePatte && (dx * e.ax + dy * e.ay) / dist >= Math.cos(OURS.arcPatte)) blesserJoueur(P, d.degats, e, e, { recul: 8 });
            } else if (e.att === 'ecrase') {
              e.etat = 'frappe'; e.t = 0;
              secouerSol(P, e.x, e.y, OURS.rayonEcrase, 16, 12);
              evt(P, 'ecrase');
              if (dist - j.rayon <= OURS.rayonEcrase) blesserJoueur(P, 26, e, e, { imparable: true, recul: 9 });
            } else { e.etat = 'charge'; e.t = 0; e.parcouru = 0; e.aTouche = false; }
          }
          break;
        case 'charge':
          foncer(P, e, dt, dist, OURS.vitesseCharge, 28, 1.8, 11);
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.28) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) {
            e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; e.nAtt++;
          }
          break;
        case 'dort':
          e.t += dt; e.zzz -= dt;
          if (e.zzz <= 0) { e.zzz = 0.8; texte(P, e.x + 0.4, e.y, 2.6, 'Z', '#cfe3ff', false); }
          if (e.t >= OURS.dort) { e.etat = 'rugit'; e.t = 0; P.secousse = 7; evt(P, 'rugit'); texte(P, e.x, e.y, 3, 'RÉVEILLÉ !', '#ffffff', true); }
          break;
      }
    },

    // Vieux-Père : défenses (devant lui), charge, rocher lancé de loin, piétinement sous la moitié de sa vie.
    // À 75 %, 50 % et 25 %, il barrit et fait accourir des adversaires qui se battent chacun à leur façon.
    mammouth(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 10; evt(P, 'barrit'); break; }
          const appels = P.N.appels || [];
          e.nAppels = e.nAppels || 0;
          if (e.nAppels < appels.length && e.pv < e.pvMax * (1 - (e.nAppels + 1) / (appels.length + 1))) {
            const ap = appels[e.nAppels++];
            for (const q of ap.qui) apparaitre(P, q.t, q.dx === undefined ? q : { de: q.de, x: borne(e.x + q.dx, zd.x0 + 1, zd.x1 - 1) }, e.zone);
            e.etat = 'rugit'; e.t = 0; P.secousse = 10;
            evt(P, 'barrit'); evt(P, 'renfort', { texte: ap.texte });
            break;
          }
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            let att = null;
            if (e.pv < e.pvMax * 0.5 && e.nAtt % 3 === 2 && dist < 5.2) att = 'pietine';
            else if (dist > 6 && e.nAtt % 2 === 0) att = 'roc';
            else if (dist > 5.2 || e.nAtt % 4 === 3) att = 'charge';
            else if (dist < 4.4) att = 'defenses';
            if (att) {
              const forme = att === 'defenses' ? { k: 'secteur', r: MAMMOUTH.porteeDef, arc: MAMMOUTH.arcDef, parable: true }
                : att === 'pietine' ? { k: 'cercle', r: MAMMOUTH.rayonPietine }
                  : att === 'roc' ? { k: 'cercle', r: MAMMOUTH.rayonRoc, x: j.x, y: j.y, fige: 0.5 }
                    : { k: 'couloir', lon: 14, larg: 3.9, fige: 0.55 };
              annoncer(e, att, PREP_MAMMOUTH[att], forme, dx, dy, dist);
              evt(P, att === 'charge' ? 'barrit' : 'grogne');
              break;
            }
          }
          if (dist > 3.1) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.2) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'prep': {
          e.t += dt;
          const f = e.forme;
          if (suivre(e, dx, dy, dist) && e.att === 'roc') { f.x = j.x; f.y = j.y; }
          if (e.t >= e.dur) {
            if (e.att === 'defenses') {
              e.etat = 'frappe'; e.t = 0;
              evt(P, 'coupEnnemi');
              if (dist - j.rayon <= MAMMOUTH.porteeDef && (dx * e.ax + dy * e.ay) / dist >= Math.cos(MAMMOUTH.arcDef)) blesserJoueur(P, d.degats, e, e, { recul: 10 });
            } else if (e.att === 'pietine') {
              e.etat = 'frappe'; e.t = 0;
              secouerSol(P, e.x, e.y, MAMMOUTH.rayonPietine, 18, 13);
              evt(P, 'ecrase');
              if (dist - j.rayon <= MAMMOUTH.rayonPietine) blesserJoueur(P, 26, e, e, { imparable: true, recul: 9 });
            } else if (e.att === 'roc') {
              e.etat = 'frappe'; e.t = 0;
              secouerSol(P, f.x, f.y, MAMMOUTH.rayonRoc, 10, 9);
              evt(P, 'choc');
              if (hyp(j.x - f.x, j.y - f.y) <= MAMMOUTH.rayonRoc + 0.15) blesserJoueur(P, 20, { x: f.x, y: f.y }, null, { recul: 7 });
            } else { e.etat = 'charge'; e.t = 0; e.parcouru = 0; e.aTouche = false; }
          }
          break;
        }
        case 'charge':
          foncer(P, e, dt, dist, MAMMOUTH.vitesseCharge, 30, 2.2, 14);
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.3) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = (e.pv < e.pvMax * 0.25 ? 0.2 : 0.5) + R() * 0.5; e.nAtt++; }
          break;
      }
    },

    // Hannibal sur Surus : l'éléphant balaie de la trompe (parable), charge et s'assomme contre les bords et les rochers,
    // piétine quand il est blessé ; de loin, Hannibal lance trois javelots en éventail.
    hannibal(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 10; evt(P, 'barrit'); break; }
          const appels = P.N.appels || [];
          e.nAppels = e.nAppels || 0;
          if (e.nAppels < appels.length && e.pv < e.pvMax * (1 - (e.nAppels + 1) / (appels.length + 1))) {
            const ap = appels[e.nAppels++];
            for (const q of ap.qui) apparaitre(P, q.t, q.dx === undefined ? q : { de: q.de, x: borne(e.x + q.dx, zd.x0 + 1, zd.x1 - 1) }, e.zone);
            e.etat = 'rugit'; e.t = 0; P.secousse = 10;
            evt(P, 'barrit'); evt(P, 'renfort', { texte: ap.texte });
            break;
          }
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            let att = null;
            if (e.pv < e.pvMax * 0.5 && e.nAtt % 3 === 2 && dist < 5) att = 'pietine';
            else if (dist > 5.5 && e.nAtt % 2 === 0) att = 'javelots';
            else if (dist > 5 || e.nAtt % 4 === 3) att = 'charge';
            else if (dist < 4.4) att = 'trompe';
            if (att) {
              const forme = att === 'trompe' ? { k: 'secteur', r: HANNIBAL.porteeTrompe, arc: HANNIBAL.arcTrompe, parable: true }
                : att === 'pietine' ? { k: 'cercle', r: HANNIBAL.rayonPietine }
                  : att === 'javelots' ? { k: 'couloir', lon: 11, larg: 2.4, fige: 0.6 }
                    : { k: 'couloir', lon: 14, larg: 3.9, fige: 0.55 };
              annoncer(e, att, PREP_HANNIBAL[att], forme, dx, dy, dist);
              evt(P, att === 'charge' ? 'barrit' : 'grogne');
              break;
            }
          }
          if (dist > 3.1) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.2) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'prep':
          e.t += dt;
          suivre(e, dx, dy, dist);
          if (e.t >= e.dur) {
            if (e.att === 'trompe') {
              e.etat = 'frappe'; e.t = 0;
              evt(P, 'coupEnnemi');
              if (dist - j.rayon <= HANNIBAL.porteeTrompe && (dx * e.ax + dy * e.ay) / dist >= Math.cos(HANNIBAL.arcTrompe)) blesserJoueur(P, d.degats, e, e, { recul: 10 });
            } else if (e.att === 'pietine') {
              e.etat = 'frappe'; e.t = 0;
              secouerSol(P, e.x, e.y, HANNIBAL.rayonPietine, 18, 13);
              evt(P, 'ecrase');
              if (dist - j.rayon <= HANNIBAL.rayonPietine) blesserJoueur(P, 26, e, e, { imparable: true, recul: 9 });
            } else if (e.att === 'javelots') {
              // Trois javelots en éventail, lancés du dos de l'éléphant.
              e.etat = 'frappe'; e.t = 0;
              const a0 = Math.atan2(e.ay, e.ax);
              for (const k of [-1, 0, 1]) {
                const a = a0 + k * HANNIBAL.ecart, ux = Math.cos(a), uy = Math.sin(a);
                P.projectiles.push({ x: e.x + ux * 1.2, y: e.y + uy * 1.2, z: 2.2, vx: ux * 12, vy: uy * 12, t: 0, vie: 1.1, degats: 12, ami: false, src: e });
              }
              evt(P, 'lancer');
            } else { e.etat = 'charge'; e.t = 0; e.parcouru = 0; e.aTouche = false; }
          }
          break;
        case 'charge':
          foncer(P, e, dt, dist, HANNIBAL.vitesseCharge, 30, 2.2, 14);
          // Un rocher ou une mare l'arrête net, comme le bord de l'arène.
          if (e.etat === 'charge' && e.parcouru > 1.5 && OA.dansMassif(P.N, e.x + e.ax * 1.6, e.y + e.ay * 1.6, 0)) {
            e.etat = 'etourdi'; e.etourdi = 2.2; e.nAtt++; e.cd = 0.4; P.secousse = 12;
            poussiere(P, e.x + e.ax, e.y + e.ay, 12); texte(P, e.x, e.y, 2.6, 'SONNÉ', '#ffffff', true); evt(P, 'choc');
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.3) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = (e.pv < e.pvMax * 0.25 ? 0.2 : 0.5) + R() * 0.5; e.nAtt++; }
          break;
      }
    },

    // Rollon le Marcheur : il balaie de sa francisque (parable), fonce épaule en avant et s'assomme contre les murs,
    // abat sa hache à deux mains quand il est blessé ; aux deux tiers et au tiers de sa vie, il rameute ses hommes.
    rollon(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          const appels = P.N.appels || [];
          e.nAppels = e.nAppels || 0;
          if (e.nAppels < appels.length && e.pv < e.pvMax * (1 - (e.nAppels + 1) / (appels.length + 1))) {
            const ap = appels[e.nAppels++];
            for (const q of ap.qui) apparaitre(P, q.t, q.dx === undefined ? q : { de: q.de, x: borne(e.x + q.dx, zd.x0 + 1, zd.x1 - 1) }, e.zone);
            e.etat = 'rugit'; e.t = 0; P.secousse = 8;
            evt(P, 'rugit'); evt(P, 'renfort', { texte: ap.texte });
            break;
          }
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            let att = null;
            if (e.pv < e.pvMax * 0.5 && e.nAtt % 3 === 2 && dist < 4) att = 'abat';
            else if (dist > 3.5 && e.nAtt % 3 === 1) att = 'jet';
            else if (dist > 4.5 || e.nAtt % 4 === 3) att = 'epaule';
            else if (dist < 3.0) att = 'balaie';
            if (att) {
              const forme = att === 'balaie' ? { k: 'secteur', r: ROLLON.porteeBalaie, arc: ROLLON.arcBalaie, parable: true }
                : att === 'abat' ? { k: 'cercle', r: ROLLON.rayonAbat }
                  : att === 'jet' ? { k: 'eventail', lon: 9, arc: ROLLON.ecartJet, n: e.pv < e.pvMax * 0.5 ? 5 : 3, imparable: true, fige: 0.7 }
                    : { k: 'couloir', lon: 10, larg: 2.4, fige: 0.6 };
              annoncer(e, att, PREP_ROLLON[att], forme, dx, dy, dist);
              if (att === 'jet') texte(P, e.x, e.y, 3.2, e.type === 'talbot' ? 'VOLÉE !' : 'IMPARABLE', '#ffb347', true);
              evt(P, att === 'epaule' ? 'rugit' : 'grogne');
              break;
            }
          }
          if (dist > 2.0) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'prep':
          e.t += dt;
          suivre(e, dx, dy, dist);
          if (e.t >= e.dur) {
            if (e.att === 'balaie') {
              e.etat = 'frappe'; e.t = 0;
              evt(P, 'coupEnnemi');
              if (dist - j.rayon <= ROLLON.porteeBalaie && (dx * e.ax + dy * e.ay) / dist >= Math.cos(ROLLON.arcBalaie)) blesserJoueur(P, d.degats, e, e, { recul: 8 });
            } else if (e.att === 'abat') {
              e.etat = 'frappe'; e.t = 0;
              secouerSol(P, e.x + e.ax * 0.8, e.y + e.ay * 0.8, ROLLON.rayonAbat, 14, 11);
              evt(P, 'ecrase');
              if (hyp(j.x - e.x - e.ax * 0.8, j.y - e.y - e.ay * 0.8) - j.rayon <= ROLLON.rayonAbat) blesserJoueur(P, 25, e, e, { imparable: true, recul: 9 });
            } else if (e.att === 'jet') {
              // Des francisques lancées de toute sa force, en éventail : la garde n'en arrête que la moitié, la parade rien.
              e.etat = 'frappe'; e.t = 0;
              const n = e.forme.n, a0 = Math.atan2(e.ay, e.ax);
              for (let k = 0; k < n; k++) {
                const a = a0 + (k - (n - 1) / 2) * ROLLON.ecartJet, ux = Math.cos(a), uy = Math.sin(a);
                // Talbot, lui, fait tirer ses archers : des flèches plus rapides, tout aussi impossibles à parer.
                if (e.type === 'talbot') P.projectiles.push({ x: e.x + ux * 1.0, y: e.y + uy * 1.0, z: 1.5, vx: ux * 12, vy: uy * 12, t: 0, vie: 1.0, degats: ROLLON.degatsJet - 2, ami: false, src: e, fleche: true, lourde: true });
                else P.projectiles.push({ x: e.x + ux * 1.0, y: e.y + uy * 1.0, z: 1.5, vx: ux * ROLLON.vitesseJet, vy: uy * ROLLON.vitesseJet, t: 0, vie: 1.2, degats: ROLLON.degatsJet, ami: false, src: e, hache: true, lourde: true });
              }
              evt(P, 'lancer');
            } else { e.etat = 'charge'; e.t = 0; e.parcouru = 0; e.aTouche = false; }
          }
          break;
        case 'charge':
          foncer(P, e, dt, dist, ROLLON.vitesseCharge, 24, 1.8, 10);
          // Un mur ou une tombe l'arrête net : il reste sonné.
          if (e.etat === 'charge' && e.parcouru > 1.2 && OA.dansMassif(P.N, e.x + e.ax * 1.0, e.y + e.ay * 1.0, 0)) {
            e.etat = 'etourdi'; e.etourdi = 2.0; e.nAtt++; e.cd = 0.4; P.secousse = 10;
            poussiere(P, e.x + e.ax, e.y + e.ay, 10); texte(P, e.x, e.y, 2.4, 'SONNÉ', '#ffffff', true); evt(P, 'choc');
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.28) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; e.nAtt++; }
          break;
      }
    },

    // Sigfred, roi de mer : grande hache (parable), deux haches de jet en éventail, un bond qui retombe là où tu es,
    // et le mur de bouclier : de face, il bloque les coups simples ; un coup fort le brise, ou bien passe derrière lui.
    sigfred(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          const appels = P.N.appels || [];
          e.nAppels = e.nAppels || 0;
          if (e.nAppels < appels.length && e.pv < e.pvMax * (1 - (e.nAppels + 1) / (appels.length + 1))) {
            const ap = appels[e.nAppels++];
            // La Seine monte d'un cran : l'eau gagne la rive et les deux bouts de l'arène.
            const k = Math.min(e.nAppels, CRUE.y1.length) - 1;
            if (!P.crue) P.crue = { y1: P.N.largeur, x0: zd.x0, x1: zd.x1, zx0: zd.x0, zx1: zd.x1 };
            P.crue.cible = { y1: CRUE.y1[k], x0: zd.x0 + CRUE.bord[k], x1: zd.x1 - CRUE.bord[k] };
            for (const q of ap.qui) apparaitre(P, q.t, q.dx === undefined ? q : { de: q.de, x: borne(e.x + q.dx, zd.x0 + 1, zd.x1 - 1) }, e.zone);
            e.etat = 'rugit'; e.t = 0; P.secousse = 8;
            evt(P, 'rugit'); evt(P, 'renfort', { texte: ap.texte });
            break;
          }
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            let att = null;
            if (e.nAtt % 4 === 1 && dist < 4.5) att = 'mur';
            else if (e.pv < e.pvMax * 0.5 && e.nAtt % 3 === 2 && dist > 2.5 && dist < 7) att = 'bond';
            else if (dist > 4.5 && e.nAtt % 2 === 0) att = 'haches';
            else if (dist < 3.2) att = 'hache';
            if (att === 'mur') { e.etat = 'garde'; e.t = 0; evt(P, 'grogne'); break; }
            if (att) {
              const forme = att === 'hache' ? { k: 'secteur', r: SIGFRED.porteeHache, arc: SIGFRED.arcHache, parable: true }
                : att === 'bond' ? { k: 'cercle', r: SIGFRED.rayonBond, x: j.x, y: j.y, fige: 0.45 }
                  : { k: 'couloir', lon: 10, larg: 2.2, fige: 0.6 };
              annoncer(e, att, PREP_SIGFRED[att], forme, dx, dy, dist);
              evt(P, 'grogne');
              break;
            }
          }
          if (dist > 2.2) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'garde':
          // Derrière son bouclier, il avance pas à pas vers le héros.
          e.t += dt;
          viser(e, dx, dy, dist); e.ax = e.fx; e.ay = e.fy;
          if (dist > 1.8) avancer(e, dx / dist, dy / dist, d.vitesse * 0.45, dt);
          if (e.t >= SIGFRED.mur) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep': {
          e.t += dt;
          const f = e.forme;
          if (suivre(e, dx, dy, dist) && e.att === 'bond') { f.x = j.x; f.y = j.y; }
          if (e.t >= e.dur) {
            if (e.att === 'hache') {
              e.etat = 'frappe'; e.t = 0;
              evt(P, 'coupEnnemi');
              if (dist - j.rayon <= SIGFRED.porteeHache && (dx * e.ax + dy * e.ay) / dist >= Math.cos(SIGFRED.arcHache)) blesserJoueur(P, d.degats, e, e, { recul: 9 });
            } else if (e.att === 'bond') {
              // Il retombe au milieu du cercle, la hache la première.
              e.etat = 'frappe'; e.t = 0;
              e.x = borne(f.x - e.ax * 0.6, zd.x0, zd.x1); e.y = f.y - e.ay * 0.6;
              secouerSol(P, f.x, f.y, SIGFRED.rayonBond, 12, 10);
              evt(P, 'ecrase');
              if (hyp(j.x - f.x, j.y - f.y) <= SIGFRED.rayonBond + 0.15) blesserJoueur(P, 22, { x: f.x, y: f.y }, null, { recul: 8 });
            } else {
              // Deux haches de jet, en éventail.
              e.etat = 'frappe'; e.t = 0;
              const a0 = Math.atan2(e.ay, e.ax);
              for (const k of [-1, 1]) {
                const a = a0 + k * SIGFRED.ecart, ux = Math.cos(a), uy = Math.sin(a);
                P.projectiles.push({ x: e.x + ux * 0.8, y: e.y + uy * 0.8, z: 1.2, vx: ux * 11, vy: uy * 11, t: 0, vie: 1.1, degats: 13, ami: false, src: e, hache: true });
              }
              evt(P, 'lancer');
            }
          }
          break;
        }
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.3) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = (e.pv < e.pvMax * 0.25 ? 0.2 : 0.5) + R() * 0.5; e.nAtt++; }
          break;
      }
    },

    // Sir Talbot de la Théière. Près de toi, il abat sa masse (parable). De loin, il fait tirer ses archers : une pluie de
    // flèches tombe en cercles orange, un sur toi, les autres dans l'arène (plus nombreux sous la moitié de sa vie).
    // Blessé, il s'assoit pour l'heure du thé et se soigne : frappe-le, il renverse sa tasse et reste sonné.
    talbot(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            // Le compteur avance à chaque attaque lancée, même parée : il passe ainsi d'une attaque à l'autre.
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.pv < e.pvMax * 0.8 && e.nAtt % 4 === 3) {
              e.etat = 'the'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'L’HEURE DU THÉ', '#ffe6a8', true); evt(P, 'grogne');
              break;
            }
            if (dist > 4.5 || e.nAtt % 3 === 1) {
              // La volée : un cercle sur toi, un devant toi, les autres au hasard ; ils tombent l'un après l'autre.
              const n = e.pv < e.pvMax * 0.5 ? 9 : 6, pts = [[j.x, j.y], [j.x + j.fx * 1.8, j.y + j.fy * 1.8]];
              while (pts.length < n) pts.push(auHasard(P, zd, 1));
              pts.forEach(([x, y], k) => danger(P, { k: 'cercle', x, y, r: TALBOT.rayonFleche, dur: 1.05 + k * 0.13, deg: TALBOT.degFleche, effet: 'fleche' }));
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'ARCHERS, TIREZ !', '#ffb347', true); evt(P, 'rugit');
              break;
            }
            // Il siffle : ses chats noirs accourent des tentes (pas plus de quatre à la fois).
            const chats = P.ennemis.filter((o) => o.type === 'chat' && o.etat !== 'mort').length;
            if (e.nAtt % 3 === 2 && chats < 3) {
              const n = Math.min(4 - chats, e.pv < e.pvMax * 0.5 ? 3 : 2);
              for (let k = 0; k < n; k++) apparaitre(P, 'chat', { de: k % 2 ? 'bas' : 'haut', x: borne(e.x + (k - 1) * 2.5, zd.x0 + 1, zd.x1 - 1) }, e.zone);
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'MINOUS, À L’ATTAQUE !', '#ffb347', true); evt(P, 'rugit');
              break;
            }
            if (dist < 2.9) {
              annoncer(e, 'masse', PREP_TALBOT.masse, { k: 'secteur', r: TALBOT.porteeMasse, arc: TALBOT.arcMasse, parable: true }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            e.nAtt--; // rien de lancé : il s'approche encore
          }
          if (dist > 2.1) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'the':
          // Il boit, et reprend des forces.
          e.t += dt;
          e.pv = Math.min(e.pvMax, e.pv + e.pvMax * TALBOT.soin * dt);
          if (e.t >= TALBOT.the) { e.etat = 'approche'; e.cd = 0.4; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.9) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep':
          e.t += dt;
          suivre(e, dx, dy, dist);
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0;
            evt(P, 'coupEnnemi');
            if (dist - j.rayon <= TALBOT.porteeMasse && (dx * e.ax + dy * e.ay) / dist >= Math.cos(TALBOT.arcMasse)) blesserJoueur(P, d.degats, e, e, { recul: 8 });
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.28) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; }
          break;
      }
    },

    // Glacidas Glace-à-l'eau, capitaine des Tourelles. Près de toi, trois coups d'épée d'affilée (chacun se pare).
    // De loin, il jette un pot de poix : là où il tombe, le pont brûle un bon moment. Tous les trois coups, il fait tirer
    // la bombarde du fort : un boulet traverse l'arène d'un bord à l'autre, sur une bande à quitter (deux sous la moitié de sa vie).
    // À chaque appel de renforts, une barque en feu heurte le pont : deux feux de plus.
    glacidas(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) { for (let k = 0; k < 2; k++) { const [x, y] = auHasard(P, zd, 1.2); feuDePoix(P, x, y); } break; }
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.nAtt % 3 === 2) {
              const xs = [borne(j.x, zd.x0 + 1.5, zd.x1 - 1.5)];
              if (e.pv < e.pvMax * 0.5) xs.push(borne(j.x + (j.x < (zd.x0 + zd.x1) / 2 ? 4.5 : -4.5), zd.x0 + 1.5, zd.x1 - 1.5));
              xs.forEach((x, k) => danger(P, { k: 'bande', x, larg: GLACIDAS.bande, dur: 1.3 + k * 0.45, deg: GLACIDAS.degBombarde, effet: 'boulet' }));
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'BOMBARDE !', '#ffb347', true); evt(P, 'rugit');
              break;
            }
            if (dist < 3.0 && e.nAtt % 3 !== 0) {
              e.coups = 3;
              annoncer(e, 'combo', PREP_GLACIDAS.combo, { k: 'secteur', r: GLACIDAS.porteeEpee, arc: GLACIDAS.arcEpee, parable: true }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            annoncer(e, 'poix', PREP_GLACIDAS.poix, { k: 'cercle', r: GLACIDAS.rayonPoix, x: j.x, y: j.y, fige: 0.5, imparable: true }, dx, dy, dist);
            evt(P, 'grogne'); break;
          }
          if (dist > 2.2) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.8) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep': {
          e.t += dt;
          const f = e.forme;
          if (suivre(e, dx, dy, dist) && e.att === 'poix') { f.x = j.x; f.y = j.y; }
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0;
            if (e.att === 'poix') { feuDePoix(P, f.x, f.y); evt(P, 'lancer'); break; }
            evt(P, 'coupEnnemi');
            e.coups--;
            if (dist - j.rayon <= GLACIDAS.porteeEpee && (dx * e.ax + dy * e.ay) / dist >= Math.cos(GLACIDAS.arcEpee)) blesserJoueur(P, d.degats * 0.7, e, e, { recul: 6 });
          }
          break;
        }
        case 'frappe':
          e.t += dt;
          // Entre deux coups de l'enchaînement, un pas en avant et il relève l'épée.
          if (e.att === 'combo' && e.coups > 0 && e.t >= 0.14) {
            const m = dist || 1;
            if (dist > 1.6) avancer(e, dx / m, dy / m, 3, 0.15);
            annoncer(e, 'combo', PREP_GLACIDAS.suite, { k: 'secteur', r: GLACIDAS.porteeEpee, arc: GLACIDAS.arcEpee, parable: true }, dx, dy, m);
            break;
          }
          if (e.t >= 0.3) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = (e.pv < e.pvMax * 0.25 ? 0.2 : 0.5) + R() * 0.5; }
          break;
      }
    },

    // Hans Coucou-Horloge, capitaine des piquiers d'Uri. Près de toi, un large coup d'espadon (parable).
    // Tous les trois coups, il tourne sur lui-même, espadon tendu, et te poursuit (la toupie : sors du cercle et fuis-le) ;
    // après, il a le tournis : il titube, sans défense. De loin, il pose ses pendules à coucou : quand le coucou sort, elles éclatent.
    hans(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.nAtt % 3 === 0) {
              annoncer(e, 'toupie', PREP_HANS.toupie, { k: 'cercle', r: HANS.rayonToupie, imparable: true }, dx, dy, dist);
              texte(P, e.x, e.y, 3.3, 'LA TOUPIE !', '#ffb347', true); evt(P, 'grogne'); break;
            }
            if (dist > 4.2 || e.nAtt % 3 === 1) {
              // Les pendules : une à tes pieds, les autres dans l'arène ; chacune sonne un peu après la précédente.
              const n = e.pv < e.pvMax * 0.5 ? 4 : 3, pts = [[j.x, j.y]];
              while (pts.length < n) pts.push(auHasard(P, zd, 1));
              pts.forEach(([x, y], k) => danger(P, { k: 'cercle', x, y, r: HANS.rayonPendule, dur: HANS.tic + k * 0.4, deg: HANS.degPendule, effet: 'pendule' }));
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'TIC-TAC…', '#ffe6a8', true); evt(P, 'lancer');
              break;
            }
            if (dist < 3.2) {
              annoncer(e, 'espadon', PREP_HANS.espadon, { k: 'secteur', r: HANS.porteeEspadon, arc: HANS.arcEspadon, parable: true }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            e.nAtt--;
          }
          if (dist > 2.2) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.7) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep':
          e.t += dt;
          if (e.att !== 'toupie') suivre(e, dx, dy, dist);
          if (e.t >= e.dur) {
            if (e.att === 'toupie') { e.etat = 'toupie'; e.t = 0; e.tick = 0; evt(P, 'coupEnnemi'); break; }
            e.etat = 'frappe'; e.t = 0;
            evt(P, 'coupEnnemi');
            if (dist - j.rayon <= HANS.porteeEspadon && (dx * e.ax + dy * e.ay) / dist >= Math.cos(HANS.arcEspadon)) blesserJoueur(P, d.degats, e, e, { recul: 8 });
          }
          break;
        case 'toupie':
          // Il tourne et te poursuit ; tout ce qui entre dans le cercle est frappé.
          e.t += dt; e.tick -= dt;
          e.fx = Math.cos(e.t * 14); e.fy = Math.sin(e.t * 14);
          if (dist > 0.6) avancer(e, dx / dist, dy / dist, HANS.vitToupie, dt);
          if (e.tick <= 0 && dist - j.rayon <= HANS.rayonToupie) { e.tick = 0.6; blesserJoueur(P, d.degats * 0.45, e, e, { nonParable: true, imparable: true, recul: 7 }); }
          if (e.t >= HANS.dureeToupie) { e.etat = 'etourdi'; e.etourdi = HANS.tournis; e.t = 0; texte(P, e.x, e.y, 2.8, 'IL A LE TOURNIS !', '#ffffff', true); }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.3) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; }
          break;
      }
    },

    // Le Cardinal Fondu, qui mène les Suisses au combat. Près de toi, deux coups de crosse (chacun se pare). De loin, un pot
    // de fondue : là où il tombe, le fromage colle (on y marche moitié moins vite) et brûle un peu. Tous les quatre coups,
    // il prêche : frappe-le (une balle suffit), il perd le fil et reste sonné. Sinon, il se bénit : rien ne l'atteint
    // quelques secondes, et deux enfants perdus accourent.
    cardinal(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      if (e.halo > 0) e.halo = Math.max(0, e.halo - dt);
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.nAtt % 4 === 2 && !(e.halo > 0)) {
              e.etat = 'preche'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'MES FRÈRES…', '#ffe6a8', true); evt(P, 'rugit');
              break;
            }
            if (dist < 3.0 && e.nAtt % 2 === 1) {
              e.coups = 2;
              annoncer(e, 'crosse', PREP_CARDINAL.crosse, { k: 'secteur', r: CARDINAL.porteeCrosse, arc: CARDINAL.arcCrosse, parable: true }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            annoncer(e, 'fondue', PREP_CARDINAL.fondue, { k: 'cercle', r: CARDINAL.rayonFondue, x: j.x, y: j.y, fige: 0.5, imparable: true }, dx, dy, dist);
            evt(P, 'grogne'); break;
          }
          if (dist > 2.2) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'preche':
          e.t += dt;
          if (e.t >= CARDINAL.preche) {
            // Personne ne l'a interrompu : il se bénit, et appelle deux enfants perdus (pas plus de trois à la fois).
            e.halo = CARDINAL.halo;
            const n = Math.min(2, 3 - P.ennemis.filter((o) => o.type === 'enfant' && o.etat !== 'mort').length);
            for (let k = 0; k < n; k++) apparaitre(P, 'enfant', { de: k % 2 ? 'bas' : 'haut', x: borne(e.x + (k ? 2.5 : -2.5), zd.x0 + 1, zd.x1 - 1) }, e.zone);
            texte(P, e.x, e.y, 3.3, 'BÉNÉDICTION !', '#ffe58a', true); evt(P, 'rugit');
            e.etat = 'ordre'; e.t = 0;
          }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.7) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep': {
          e.t += dt;
          const f = e.forme;
          if (suivre(e, dx, dy, dist) && e.att === 'fondue') { f.x = j.x; f.y = j.y; }
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0;
            if (e.att === 'fondue') {
              if (P.joueur.z < 0.3 && hyp(j.x - f.x, j.y - f.y) <= f.r) blesserJoueur(P, 10, f, null, { nonParable: true, imparable: true, recul: 3 });
              flaqueDeFondue(P, f.x, f.y); evt(P, 'lancer'); break;
            }
            evt(P, 'coupEnnemi');
            e.coups--;
            if (dist - j.rayon <= CARDINAL.porteeCrosse && (dx * e.ax + dy * e.ay) / dist >= Math.cos(CARDINAL.arcCrosse)) blesserJoueur(P, d.degats * 0.8, e, e, { recul: 7 });
          }
          break;
        }
        case 'frappe':
          e.t += dt;
          if (e.att === 'crosse' && e.coups > 0 && e.t >= 0.16) {
            const m = dist || 1;
            if (dist > 1.6) avancer(e, dx / m, dy / m, 3, 0.15);
            annoncer(e, 'crosse', PREP_CARDINAL.suite, { k: 'secteur', r: CARDINAL.porteeCrosse, arc: CARDINAL.arcCrosse, parable: true }, dx, dy, m);
            break;
          }
          if (e.t >= 0.3) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = (e.pv < e.pvMax * 0.25 ? 0.2 : 0.5) + R() * 0.5; }
          break;
      }
    },

    // Lord Bouquinquant, duc anglais. De loin, le feu de rang : des rangées de mousquetaires tirent d'un bord à l'autre de l'arène
    // (des bandes orange en travers, une sur toi ; on se glisse entre deux). Il sème les ferrets de diamants de la reine et court
    // les ramasser : chacun lui rend de la vie, sauf si tu passes dessus avant lui. Près de toi, une fente à la rapière (parable).
    bouquinquant(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (P.ferrets.length && e.cherche > 0) {
            // Il court après ses ferrets.
            e.cherche -= dt;
            const f = P.ferrets.reduce((a, b) => (hyp(b.x - e.x, b.y - e.y) < hyp(a.x - e.x, a.y - e.y) ? b : a));
            const fx = f.x - e.x, fy = f.y - e.y, fm = hyp(fx, fy) || 1;
            viser(e, fx, fy, fm); avancer(e, fx / fm, fy / fm, d.vitesse * 1.3, dt);
            break;
          }
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.nAtt % 3 === 2 && !P.ferrets.length) {
              for (let k = 0; k < BOUQ.nFerrets; k++) { const [x, y] = auHasard(P, zd, 1.2); P.ferrets.push({ x, y, t: 0 }); }
              e.cherche = 4.5; e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'OH ! MES FERRETS !', '#dff4ff', true); evt(P, 'grogne');
              break;
            }
            if (dist > 4.5 || e.nAtt % 3 === 1) {
              // Le feu de rang : une bande sur toi, les autres ailleurs, jamais collées.
              const n = e.pv < e.pvMax * 0.5 ? 4 : 3, xm = (zd.x0 + zd.x1) / 2, y0 = OA.yMin(P.N, xm, 0.6), y1 = OA.yMax(P.N, xm, 0.6), ys = [j.y];
              for (let k = 0; k < 30 && ys.length < n; k++) { const y = y0 + R() * (y1 - y0); if (ys.every((u) => Math.abs(u - y) > BOUQ.larg + 1.4)) ys.push(y); }
              ys.forEach((y, k) => danger(P, { k: 'rang', y, larg: BOUQ.larg, x0: zd.x0, x1: zd.x1, dur: 1.4 + k * 0.3, deg: BOUQ.degRang, effet: 'salve' }));
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'FEU DE RANG !', '#ffb347', true); evt(P, 'rugit');
              break;
            }
            if (dist < 4.6) {
              annoncer(e, 'fente', PREP_BOUQ.fente, { k: 'couloir', lon: BOUQ.lonFente, larg: BOUQ.largFente, parable: true, fige: 0.6 }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            e.nAtt--;
          }
          if (dist > 2.4) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.7) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep':
          e.t += dt;
          suivre(e, dx, dy, dist);
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0; evt(P, 'coupEnnemi');
            // La fente : il bondit en avant, lame tendue, et touche tout ce qui est dans la bande.
            const along = dx * e.ax + dy * e.ay, cote = Math.abs(dx * -e.ay + dy * e.ax);
            if (along > -0.3 && along - j.rayon <= BOUQ.lonFente && cote <= BOUQ.largFente / 2 + j.rayon) blesserJoueur(P, d.degats, e, e, { recul: 8 });
            const pas = Math.max(0, Math.min(BOUQ.lonFente - 1.2, along - 1));
            e.x += e.ax * pas; e.y += e.ay * pas;
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.3) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; }
          break;
      }
    },

    // Jean Guiton, maire de La Rochelle. Il fait rouler des barils de poudre vers toi : ils sautent contre toi ou contre la roche ;
    // une balle les fait sauter où ils sont, et l'explosion le blesse s'il est tout près. Il bondit sur toi, dague en avant
    // (un cercle orange : sors-en). Près de toi, deux coups de dague (chacun se pare).
    guiton(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.nAtt % 3 === 1) {
              const n = e.pv < e.pvMax * 0.5 ? 3 : 2, a0 = Math.atan2(dy, dx);
              for (let k = 0; k < n; k++) {
                const a = a0 + (k - (n - 1) / 2) * 0.32, ux = Math.cos(a), uy = Math.sin(a);
                P.projectiles.push({ x: e.x + ux * 0.9, y: e.y + uy * 0.9, z: 0.35, vx: ux * GUITON.vitBaril, vy: uy * GUITON.vitBaril, t: 0, vie: 4, degats: GUITON.degBaril, ami: false, src: e, baril: true });
              }
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'LES BARILS !', '#ffb347', true); evt(P, 'lancer');
              break;
            }
            if (e.nAtt % 3 === 2) {
              annoncer(e, 'bond', PREP_GUITON.bond, { k: 'cercle', r: GUITON.rayonBond, x: j.x, y: j.y, fige: 0.6, imparable: true }, dx, dy, dist);
              texte(P, e.x, e.y, 3.3, 'POUR LA ROCHELLE !', '#ffb347', true); evt(P, 'grogne'); break;
            }
            if (dist < 2.8) {
              e.coups = 2;
              annoncer(e, 'dague', PREP_GUITON.dague, { k: 'secteur', r: GUITON.porteeDague, arc: GUITON.arcDague, parable: true }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            e.nAtt--;
          }
          if (dist > 2.0) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.6) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep': {
          e.t += dt;
          const f = e.forme;
          if (suivre(e, dx, dy, dist) && e.att === 'bond') { f.x = j.x; f.y = j.y; }
          if (e.att === 'bond') e.z = Math.sin(Math.min(1, Math.max(0, (e.t - e.dur * 0.6) / (e.dur * 0.4))) * Math.PI) * 1.2;
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0; e.z = 0;
            if (e.att === 'bond') {
              e.x = borne(f.x, zd.x0 + 0.8, zd.x1 - 0.8); e.y = borne(f.y, OA.yMin(P.N, e.x, 0.7), OA.yMax(P.N, e.x, 0.7));
              poussiere(P, e.x, e.y, 8); P.secousse = Math.max(P.secousse, 10); evt(P, 'ecrase');
              if (j.z < 0.6 && hyp(j.x - f.x, j.y - f.y) <= f.r + j.rayon * 0.4) blesserJoueur(P, d.degats, f, null, { nonParable: true, imparable: true, recul: 9 });
              break;
            }
            evt(P, 'coupEnnemi');
            e.coups--;
            if (dist - j.rayon <= GUITON.porteeDague && (dx * e.ax + dy * e.ay) / dist >= Math.cos(GUITON.arcDague)) blesserJoueur(P, d.degats * 0.75, e, e, { recul: 6 });
          }
          break;
        }
        case 'frappe':
          e.t += dt;
          if (e.att === 'dague' && e.coups > 0 && e.t >= 0.14) {
            const m = dist || 1;
            if (dist > 1.5) avancer(e, dx / m, dy / m, 3, 0.15);
            annoncer(e, 'dague', PREP_GUITON.suite, { k: 'secteur', r: GUITON.porteeDague, arc: GUITON.arcDague, parable: true }, dx, dy, m);
            break;
          }
          if (e.t >= 0.35) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = (e.pv < e.pvMax * 0.25 ? 0.2 : 0.5) + R() * 0.5; }
          break;
      }
    },

    // L'hetman Vodkarov, chef cosaque. Il charge d'un bout à l'autre de l'arène, sabre en avant (un long couloir orange :
    // on s'écarte, on ne pare pas) ; au bout, il s'embourbe dans la neige et reste à ta merci. Il jette des bouteilles de vodka
    // qui prennent feu en tombant. Près de toi, un coup de sabre (parable).
    vodkarov(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.nAtt % 3 === 1 && dist > 2.5) {
              annoncer(e, 'charge', PREP_VODKAROV.charge, { k: 'couloir', lon: VODKAROV.lonCharge, larg: VODKAROV.largCharge, fige: 0.55, imparable: true }, dx, dy, dist);
              texte(P, e.x, e.y, 3.3, 'OURRAAA !', '#ffb347', true); evt(P, 'rugit'); break;
            }
            if (e.nAtt % 3 === 2 || dist > 4.5) {
              const n = e.pv < e.pvMax * 0.5 ? 4 : 3;
              const feux = P.dangers.filter((g) => g.effet === 'poix');
              for (let k = 0; k < feux.length + n - VODKAROV.feuxMax; k++) P.dangers.splice(P.dangers.indexOf(feux[k]), 1);
              for (let k = 0; k < n; k++) {
                const [x, y] = k === 0 ? [j.x, j.y] : auHasard(P, zd, 1.2);
                danger(P, { k: 'cercle', x, y, r: VODKAROV.rayonVodka, dur: 1.1 + k * 0.25, deg: 12, effet: 'poix', reste: VODKAROV.feu, dps: VODKAROV.dpsFeu });
              }
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'NA ZDOROVIE !', '#ffb347', true); evt(P, 'lancer');
              break;
            }
            if (dist < 3) {
              annoncer(e, 'sabre', PREP_VODKAROV.sabre, { k: 'secteur', r: VODKAROV.porteeSabre, arc: VODKAROV.arcSabre, parable: true }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            e.nAtt--;
          }
          if (dist > 2.0) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.6) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep':
          e.t += dt;
          suivre(e, dx, dy, dist);
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0; evt(P, 'coupEnnemi');
            if (e.att === 'charge') {
              // Il traverse le couloir d'un trait ; s'il touche, il renverse. Puis il s'embourbe.
              const along = dx * e.ax + dy * e.ay, cote = Math.abs(dx * -e.ay + dy * e.ax);
              if (along > -0.3 && along - j.rayon <= VODKAROV.lonCharge && cote <= VODKAROV.largCharge / 2 + j.rayon) blesserJoueur(P, d.degats * 1.2, e, e, { recul: 10, nonParable: true, imparable: true });
              let pas = VODKAROV.lonCharge - 0.5;
              for (let k = 0; k < 18; k++) {
                const x = e.x + e.ax * pas, y = e.y + e.ay * pas;
                if (x > zd.x0 + 0.8 && x < zd.x1 - 0.8 && y > OA.yMin(P.N, x, 0.8) && y < OA.yMax(P.N, x, 0.8) && !OA.dansMassif(P.N, x, y, 0.5)) break;
                pas -= 0.5;
              }
              for (let k = 0; k < 6; k++) poussiere(P, e.x + e.ax * pas * k / 5, e.y + e.ay * pas * k / 5, 2);
              e.x += e.ax * Math.max(0, pas); e.y += e.ay * Math.max(0, pas);
              e.etat = 'etourdi'; e.etourdi = VODKAROV.embourbe; P.secousse = Math.max(P.secousse, 9);
              texte(P, e.x, e.y, 2.8, 'IL S’EMBOURBE !', '#ffffff', true);
              break;
            }
            if (dist - j.rayon <= VODKAROV.porteeSabre && (dx * e.ax + dy * e.ay) / dist >= Math.cos(VODKAROV.arcSabre)) blesserJoueur(P, d.degats, e, e, { recul: 6 });
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.35) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; }
          break;
      }
    },

    // Le feld-maréchal von Strudel. Il forme le carré : quatre grenadiers autour de lui, et tant qu'un seul tient debout,
    // rien ne l'atteint. Il fait tirer ses canons (des bandes orange en travers du chemin) et briser la glace (là où elle craque,
    // l'eau glacée ralentit). Près de toi, un coup d'épée (parable).
    strudel(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      e.carre = P.ennemis.some((o) => o.type === 'garde' && o.etat !== 'mort');
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.nAtt % 4 === 1 && !e.carre) {
              for (let k = 0; k < STRUDEL.nGardes; k++) {
                apparaitre(P, 'garde', { de: k % 2 ? 'bas' : 'haut', x: borne(e.x + (k < 2 ? -1.5 : 1.5), zd.x0 + 1, zd.x1 - 1) }, e.zone);
                const g = P.ennemis[P.ennemis.length - 1], a = k * 1.5708 + 0.785;
                g.ex = borne(e.x + Math.cos(a) * 1.6, zd.x0 + 0.8, zd.x1 - 0.8); g.ey = borne(e.y + Math.sin(a) * 1.6, OA.yMin(P.N, g.ex, 0.6), OA.yMax(P.N, g.ex, 0.6));
              }
              e.carre = true; e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'FORMEZ LE CARRÉ !', '#e8e2d4', true); evt(P, 'rugit');
              break;
            }
            if (e.nAtt % 4 === 2 || (e.nAtt % 4 === 1 && dist > 3)) {
              // La canonnade : une bande sur toi, les autres ailleurs.
              const n = e.pv < e.pvMax * 0.5 ? 4 : 3, xs = [j.x];
              for (let k = 0; k < 30 && xs.length < n; k++) { const x = zd.x0 + 1 + R() * (zd.x1 - zd.x0 - 2); if (xs.every((u) => Math.abs(u - x) > STRUDEL.largBoulet + 1.5)) xs.push(x); }
              xs.forEach((x, k) => danger(P, { k: 'bande', x, larg: STRUDEL.largBoulet, dur: 1.4 + k * 0.35, deg: STRUDEL.degBoulet, effet: 'boulet' }));
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'FEU, LES CANONS !', '#ffb347', true); evt(P, 'rugit');
              break;
            }
            if (e.nAtt % 4 === 3) {
              const n = e.pv < e.pvMax * 0.5 ? 4 : 3, gl = P.dangers.filter((g) => g.effet === 'glace');
              for (let k = 0; k < gl.length + n - STRUDEL.glacesMax; k++) P.dangers.splice(P.dangers.indexOf(gl[k]), 1);
              for (let k = 0; k < n; k++) {
                const [x, y] = k === 0 ? [j.x, j.y] : auHasard(P, zd, 1.2);
                danger(P, { k: 'cercle', x, y, r: STRUDEL.rayonGlace, dur: 1.2 + k * 0.25, deg: 10, effet: 'glace', reste: STRUDEL.glace, dps: 0 });
              }
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'CASSEZ LA GLACE !', '#dff4ff', true); evt(P, 'rugit');
              break;
            }
            if (dist < 2.9) {
              annoncer(e, 'epee', PREP_STRUDEL.epee, { k: 'secteur', r: STRUDEL.porteeEpee, arc: STRUDEL.arcEpee, parable: true }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            e.nAtt--;
          }
          // Dans le carré, il reste au milieu de ses grenadiers ; sinon il vient à toi.
          if (!e.carre && dist > 2.2) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.7) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep':
          e.t += dt;
          suivre(e, dx, dy, dist);
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0; evt(P, 'coupEnnemi');
            if (dist - j.rayon <= STRUDEL.porteeEpee && (dx * e.ax + dy * e.ay) / dist >= Math.cos(STRUDEL.arcEpee)) blesserJoueur(P, d.degats, e, e, { recul: 6 });
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.35) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.6 + R() * 0.5; }
          break;
      }
    },

    // Le baron von Roulette, croupier du casino de Ouistreham. « Faites vos jeux ! » : des cases rouges et noires couvrent l'arène ;
    // « Rien ne va plus ! » : celles de la couleur sortie sautent (on se met sur l'autre couleur). Il lance ses jetons en éventail
    // (des balles, qui se parent), et de près, son râteau de croupier frappe et tire le héros vers lui (parable).
    roulette(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.nAtt % 3 === 1) {
              // La roulette : les cases de la couleur sortie, sur toute l'arène.
              const coul = R() < 0.5 ? 'rouge' : 'noir', x0 = zd.x0 + 0.6, x1 = zd.x1 - 0.6;
              for (let i = 0; x0 + i * ROULETTE.pas <= x1; i++) {
                const x = x0 + i * ROULETTE.pas, y0 = OA.yMin(P.N, x, 0.3), y1 = OA.yMax(P.N, x, 0.3);
                for (let k = 0; y0 + k * ROULETTE.pas <= y1 + 0.4; k++) {
                  if (((i + k) % 2 === 0) !== (coul === 'rouge')) continue;
                  danger(P, { k: 'cercle', x, y: y0 + k * ROULETTE.pas, r: ROULETTE.rayon, dur: PREP_ROULETTE.roulette, deg: ROULETTE.degCase, effet: 'roulette', coul });
                }
              }
              e.etat = 'ordre'; e.t = 0; e.dur = PREP_ROULETTE.roulette;
              texte(P, e.x, e.y, 3.3, 'FAITES VOS JEUX… ' + (coul === 'rouge' ? 'ROUGE !' : 'NOIR !'), coul === 'rouge' ? '#ff7a66' : '#e8e2d0', true); evt(P, 'grogne');
              break;
            }
            if (e.nAtt % 3 === 2 || dist > 3) {
              // Les jetons : un éventail de cinq, lancés d'un revers de main.
              const a0 = Math.atan2(dy, dx), n = ROULETTE.jetons;
              for (let k = 0; k < n; k++) {
                const a = a0 + (k / (n - 1) - 0.5) * ROULETTE.ecart, ux = Math.cos(a), uy = Math.sin(a);
                P.projectiles.push({ x: e.x + ux * 0.8, y: e.y + uy * 0.8, z: 1, vx: ux * ROULETTE.vitJeton, vy: uy * ROULETTE.vitJeton, t: 0, vie: 9 / ROULETTE.vitJeton, degats: ROULETTE.degJeton, ami: false, src: e, jeton: k % 2 ? 'rouge' : 'noir' });
              }
              e.etat = 'ordre'; e.t = 0; e.dur = 0.6;
              texte(P, e.x, e.y, 3.1, 'MISEZ !', '#ffd27a', true); evt(P, 'lancer');
              break;
            }
            annoncer(e, 'rateau', PREP_ROULETTE.rateau, { k: 'secteur', r: ROULETTE.porteeRateau, arc: ROULETTE.arcRateau, parable: true }, dx, dy, dist);
            evt(P, 'grogne'); break;
          }
          if (dist > 2.2) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= e.dur) { e.etat = 'recup'; e.t = 0; if (e.dur > 1) texte(P, e.x, e.y, 3.1, 'RIEN NE VA PLUS !', '#ffffff', true); }
          break;
        case 'prep':
          e.t += dt;
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0; evt(P, 'coupEnnemi');
            if (dist - j.rayon <= ROULETTE.porteeRateau && (dx * e.ax + dy * e.ay) / dist >= Math.cos(ROULETTE.arcRateau)) {
              // Le râteau : il ramasse le héros comme une mise perdue.
              const r = blesserJoueur(P, d.degats, e, e, { recul: 2 });
              if (r !== 'parade' && r !== 'rien') { j.kx = -(dx / dist) * ROULETTE.tire; j.ky = -(dy / dist) * ROULETTE.tire; texte(P, j.x, j.y, 2.6, 'RAMASSÉ !', '#ffd27a', true); }
            }
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.35) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; }
          break;
      }
    },

    // Le général Choucroute. Il garde ses distances et lâche ses Goliath, de petites chenillettes pleines d'explosif qui roulent
    // vers le héros et sautent ; une rafale les fait sauter là où elles sont, et l'explosion le blesse s'il est à côté.
    // « Feuer frei ! » : des obus tombent les uns après les autres autour du héros. Il tire aussi au pistolet ; de près, il frappe de sa canne.
    choucroute(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (dist < 2.4) {
              annoncer(e, 'canne', PREP_CHOUCROUTE.canne, { k: 'secteur', r: CHOUCROUTE.porteeCanne, arc: CHOUCROUTE.arcCanne, parable: true }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            const nG = P.ennemis.filter((o) => o.d.ia === 'goliath' && o.etat !== 'mort').length;
            if (e.nAtt % 3 === 1 && nG < CHOUCROUTE.goliathMax) {
              for (let k = 0; k < Math.min(2, CHOUCROUTE.goliathMax - nG); k++) {
                const g = apparaitre(P, 'goliath', { de: 'avant', y: e.y }, e.zone);
                const a = Math.atan2(dy, dx) + (k ? 0.9 : -0.9);
                g.x = g.ex = borne(e.x + Math.cos(a) * 1.3, zd.x0 + 0.8, zd.x1 - 0.8); g.y = g.ey = borne(e.y + Math.sin(a) * 1.3, OA.yMin(P.N, g.x, 0.5), OA.yMax(P.N, g.x, 0.5));
                g.etat = 'approche'; g.z = 0; g.vie = 0;
              }
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'LOS, GOLIATH !', '#ffb347', true); evt(P, 'lancer');
              break;
            }
            if (e.nAtt % 3 === 2) {
              // Le tir de barrage : un obus là où tu te tiens, les autres autour, l'un après l'autre.
              for (let k = 0; k < CHOUCROUTE.obus; k++) {
                const a = R() * 6.283, rr = k ? 1.6 + R() * 2.2 : 0, x = borne(j.x + Math.cos(a) * rr, zd.x0 + 0.5, zd.x1 - 0.5);
                const y = borne(j.y + Math.sin(a) * rr, OA.yMin(P.N, x, 0.2), OA.yMax(P.N, x, 0.2));
                danger(P, { k: 'cercle', x, y, r: CHOUCROUTE.rayonObus, dur: CHOUCROUTE.prepObus + k * CHOUCROUTE.pasObus, deg: CHOUCROUTE.degObus, effet: 'obus' });
              }
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'FEUER FREI !', '#ffb347', true); evt(P, 'grogne');
              break;
            }
            e.etat = 'pistolet'; e.t = 0; e.tTir = 0.35; e.nTirs = 0;
            break;
          }
          // Il garde ses distances : il recule si on l'approche, avance si on s'éloigne.
          if (dist < 3.5) avancer(e, -dx / dist, -dy / dist, d.vitesse * 0.8, dt);
          else if (dist > 6.5) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'pistolet':
          // Trois balles, visées l'une après l'autre.
          viser(e, dx, dy, dist);
          e.t += dt; e.tTir -= dt;
          if (e.tTir <= 0 && e.nTirs < CHOUCROUTE.tirs) {
            e.tTir = CHOUCROUTE.cadenceTir; e.nTirs++;
            const ux = dx / dist, uy = dy / dist;
            P.projectiles.push({ x: e.x + ux * 0.8, y: e.y + uy * 0.8, z: 1.1, vx: ux * CHOUCROUTE.vitBalle, vy: uy * CHOUCROUTE.vitBalle, t: 0, vie: 10 / CHOUCROUTE.vitBalle, degats: CHOUCROUTE.degBalle, ami: false, src: e, balle: true });
            P.effets.push({ type: 'tir', x: e.x + ux * 0.9, y: e.y + uy * 0.9, z: 1.15, ang: Math.atan2(uy, ux), t: 0, vie: 0.3, gros: false });
            evt(P, 'tir', { gros: false });
          }
          if (e.nTirs >= CHOUCROUTE.tirs && e.tTir <= 0) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.7) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep':
          e.t += dt;
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0; evt(P, 'coupEnnemi');
            if (dist - j.rayon <= CHOUCROUTE.porteeCanne && (dx * e.ax + dy * e.ay) / dist >= Math.cos(CHOUCROUTE.arcCanne)) blesserJoueur(P, d.degats, e, e, { recul: 7 });
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.35) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.6 + R() * 0.5; }
          break;
      }
    },

    // Le Grille-Pain 3000. Il tient à distance moyenne : il lance ses tartines brûlantes en éventail, chauffe des plaques
    // au sol autour de toi, et bondit pour t'écraser (« DING ! ») ; après le bond, il refroidit un long moment. De près, la spatule.
    grillepain(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def, G = GRILLEPAIN;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; texte(P, e.x, e.y, 3.3, 'PRÉCHAUFFAGE…', '#ffb347', true); evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (dist < 2.2) { annoncer(e, 'spatule', 0.6, { k: 'secteur', r: G.porteeSpatule, arc: G.arcSpatule, parable: true }, dx, dy, dist); evt(P, 'grogne'); break; }
            if (e.nAtt % 3 === 1) { e.etat = 'tartines'; e.t = 0; e.nV = 0; e.tV = 0.45; texte(P, e.x, e.y, 3.3, 'TARTINES !', '#ffb347', true); break; }
            if (e.nAtt % 3 === 2) {
              for (let k = 0; k < G.plaques; k++) {
                const a = R() * 6.283, rr = k ? 1.5 + R() * 2.4 : 0, x = borne(j.x + Math.cos(a) * rr, zd.x0 + 0.6, zd.x1 - 0.6);
                const y = borne(j.y + Math.sin(a) * rr, OA.yMin(P.N, x, 0.3), OA.yMax(P.N, x, 0.3));
                danger(P, { k: 'cercle', x, y, r: G.rayonPlaque, dur: G.prepPlaque + k * G.pasPlaque, deg: G.degPlaque, effet: 'poix', reste: G.restePlaque, dps: G.dpsPlaque });
              }
              e.etat = 'ordre'; e.t = 0; texte(P, e.x, e.y, 3.3, 'THERMOSTAT 10 !', '#ffb347', true); evt(P, 'grogne');
              break;
            }
            // Le bond : il vise là où tu te tiens ; le cercle orange dit où il retombe.
            e.etat = 'bond'; e.t = 0; e.bx0 = e.x; e.by0 = e.y; e.bx1 = j.x; e.by1 = j.y;
            danger(P, { k: 'cercle', x: j.x, y: j.y, r: G.rayonBond, dur: G.prepBond, deg: G.degBond, effet: 'obus' });
            texte(P, e.x, e.y, 3.3, 'DING !', '#fff0b0', true); evt(P, 'saut');
            break;
          }
          if (dist < 3) avancer(e, -dx / dist, -dy / dist, d.vitesse * 0.8, dt);
          else if (dist > 6) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          else orbiter(e, dx, dy, dist, 4.5, d.vitesse * 0.5, dt);
          break;
        }
        case 'tartines':
          viser(e, dx, dy, dist);
          e.t += dt; e.tV -= dt;
          if (e.tV <= 0 && e.nV < G.volees) {
            e.tV = 0.7; e.nV++;
            const a0 = Math.atan2(dy, dx) + (e.nV % 2 ? 0 : G.eventail / (G.tartines - 1) / 2);
            for (let k = 0; k < G.tartines; k++) {
              const a = a0 + (k / (G.tartines - 1) - 0.5) * G.eventail, ux = Math.cos(a), uy = Math.sin(a);
              P.projectiles.push({ x: e.x + ux * 0.9, y: e.y + uy * 0.9, z: 1.2, vx: ux * G.vitTartine, vy: uy * G.vitTartine, t: 0, vie: 11 / G.vitTartine, degats: G.degTartine, ami: false, src: e, tartine: true });
            }
            evt(P, 'lancer');
          }
          if (e.nV >= G.volees && e.tV <= 0.2) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'bond': {
          e.t += dt;
          const k = Math.min(1, e.t / G.prepBond);
          e.x = e.bx0 + (e.bx1 - e.bx0) * k; e.y = e.by0 + (e.by1 - e.by0) * k; e.z = Math.sin(k * Math.PI) * 2.6;
          if (k >= 1) {
            e.z = 0; horsMassif(P.N, e, e.rayon); poussiere(P, e.x, e.y, 14); P.secousse = Math.max(P.secousse, 12);
            e.etat = 'refroidit'; e.t = 0; texte(P, e.x, e.y, 2.6, 'Refroidissement… grille ouverte !', '#8ad8ff', true);
          }
          break;
        }
        case 'refroidit':
          e.t += dt;
          if (e.t >= G.refroidit) { e.etat = 'approche'; e.cd = 0.4; }
          break;
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.7) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep':
          e.t += dt;
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0; evt(P, 'coupEnnemi');
            if (dist - j.rayon <= G.porteeSpatule && (dx * e.ax + dy * e.ay) / dist >= Math.cos(G.arcSpatule)) blesserJoueur(P, d.degats, e, e, { recul: 7 });
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.35) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; }
          break;
      }
    },

    // Madame Cloud. Elle flotte loin de toi : elle lâche des drones kamikazes (abattus près d'elle, ils la blessent),
    // lance la « mise à jour » (des faisceaux en bandes qui balaient l'arène : se mettre entre deux), fait pleuvoir des données
    // (des cercles orange), et, si tu la serres de près, se décharge tout autour d'elle.
    cloud(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def, C = CLOUD;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; texte(P, e.x, e.y, 3.4, 'BONJOUR, ERREUR HUMAINE.', '#bfe8ff', true); evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (dist < 2.4) { annoncer(e, 'decharge', 0.85, { k: 'cercle', r: C.rayonDecharge, x: e.x, y: e.y }, dx, dy, dist); texte(P, e.x, e.y, 3.2, 'DÉCHARGE !', '#bfe8ff', true); break; }
            const nD = P.ennemis.filter((o) => o.type === 'droneK' && o.etat !== 'mort').length;
            if (e.nAtt % 3 === 1 && nD < C.dronesMax) {
              for (let k = 0; k < Math.min(C.drones, C.dronesMax - nD); k++) {
                const g = apparaitre(P, 'droneK', { de: 'avant', y: e.y }, e.zone);
                const a = Math.atan2(dy, dx) + (k ? 0.9 : -0.9);
                g.x = g.ex = borne(e.x + Math.cos(a) * 1.4, zd.x0 + 0.8, zd.x1 - 0.8); g.y = g.ey = borne(e.y + Math.sin(a) * 1.4, OA.yMin(P.N, g.x, 0.5), OA.yMax(P.N, g.x, 0.5));
                g.etat = 'approche'; g.z = 0; g.vie = 0;
              }
              e.etat = 'ordre'; e.t = 0; texte(P, e.x, e.y, 3.3, 'DRONES, ALLEZ !', '#bfe8ff', true); evt(P, 'lancer');
              break;
            }
            if (e.nAtt % 3 === 2) {
              // La mise à jour : des bandes qui tombent les unes après les autres, avec un passage entre chacune.
              const x0 = zd.x0 + 1, x1 = zd.x1 - 1, pas = (x1 - x0) / C.bandes, dec = R() * pas * 0.5;
              for (let k = 0; k < C.bandes; k++) danger(P, { k: 'bande', x: x0 + dec + pas * (k + 0.25), larg: C.largBande, dur: C.prepBande + k * C.pasBande, deg: C.degBande, effet: 'boulet' });
              e.etat = 'ordre'; e.t = 0; texte(P, e.x, e.y, 3.3, 'MISE À JOUR !', '#bfe8ff', true); evt(P, 'grogne');
              break;
            }
            for (let k = 0; k < C.gouttes; k++) {
              const a = R() * 6.283, rr = k ? 1.4 + R() * 2.6 : 0, x = borne(j.x + Math.cos(a) * rr, zd.x0 + 0.5, zd.x1 - 0.5);
              const y = borne(j.y + Math.sin(a) * rr, OA.yMin(P.N, x, 0.2), OA.yMax(P.N, x, 0.2));
              danger(P, { k: 'cercle', x, y, r: C.rayonGoutte, dur: C.prepGoutte + k * C.pasGoutte, deg: C.degGoutte, effet: 'obus' });
            }
            e.etat = 'ordre'; e.t = 0; texte(P, e.x, e.y, 3.3, 'PLUIE DE DONNÉES', '#bfe8ff', true); evt(P, 'grogne');
            break;
          }
          if (dist < 4) avancer(e, -dx / dist, -dy / dist, d.vitesse, dt);
          else if (dist > 7.5) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          else orbiter(e, dx, dy, dist, 5.5, d.vitesse * 0.6, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.2) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.7) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep':
          e.t += dt;
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0; evt(P, 'ecrase'); etincelles(P, e.x, e.y, 1, 16, '#bfe8ff'); P.secousse = Math.max(P.secousse, 8);
            if (dist - j.rayon <= C.rayonDecharge) blesserJoueur(P, C.degDecharge, e, null, { nonParable: true, recul: 9 });
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.4) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; }
          break;
      }
    },

    // Le Goliath : il roule droit sur le héros ; arrivé tout près (ou au bout de sa batterie), il bipe, puis saute.
    goliath(P, e, dt, dx, dy, dist) {
      const d = e.d;
      e.vie = (e.vie || 0) + dt;
      if (e.etat === 'approche') {
        viser(e, dx, dy, dist);
        avancer(e, dx / dist, dy / dist, d.vitesse, dt);
        if (dist < 1.15 || e.vie > CHOUCROUTE.vieGoliath) { e.etat = 'bip'; e.t = 0; texte(P, e.x, e.y, 1.6, 'BIP BIP', '#ff6a4a', true); }
      } else if (e.etat === 'bip') {
        e.t += dt;
        if (e.t >= CHOUCROUTE.bip) { e.pv = 0; tuer(P, e, 0, 0); }
      } else e.etat = 'approche';
    },

    // Le Hauptmann Kartoffel. Il se terre dans son trou d'obus : tes balles et ta baïonnette passent au-dessus, seule une grenade
    // l'atteint au fond (et lui fait plus mal) ; de là, il lance des grenades à manche là où tu te tiens. Il ouvre une bouteille
    // de gaz : un nuage vert qui dérive lentement vers toi. Hors de son trou, il frappe à la masse de tranchée (parable).
    kartoffel(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 8; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (e.nAtt % 3 === 1) {
              e.etat = 'terre'; e.t = 0; e.terre = true; e.tLance = 0.6;
              texte(P, e.x, e.y, 3.0, 'IN DEN BUNKER !', '#d8d0bc', true); evt(P, 'grogne'); poussiere(P, e.x, e.y, 8);
              break;
            }
            if (e.nAtt % 3 === 2) {
              const gz = P.dangers.filter((g) => g.effet === 'gaz');
              if (gz.length >= 2) P.dangers.splice(P.dangers.indexOf(gz[0]), 1);
              danger(P, { k: 'cercle', x: e.x + (dx / dist) * 1.2, y: e.y + (dy / dist) * 1.2, r: KARTOFFEL.rayonGaz, dur: 0.6, deg: 0, effet: 'gaz', reste: KARTOFFEL.gaz, dps: KARTOFFEL.dpsGaz, derive: KARTOFFEL.vitGaz });
              e.etat = 'ordre'; e.t = 0;
              texte(P, e.x, e.y, 3.3, 'GAS ! GAS !', '#b8e070', true); evt(P, 'lancer');
              break;
            }
            if (dist < 3) {
              annoncer(e, 'masse', PREP_KARTOFFEL.masse, { k: 'secteur', r: KARTOFFEL.porteeMasse, arc: KARTOFFEL.arcMasse, parable: true }, dx, dy, dist);
              evt(P, 'grogne'); break;
            }
            e.nAtt--;
          }
          if (dist > 2.0) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          break;
        }
        case 'terre':
          // Au fond du trou : il lance ses grenades à manche, puis ressort.
          e.t += dt; e.tLance -= dt;
          if (e.tLance <= 0 && e.t < KARTOFFEL.terre - 0.5) {
            e.tLance = KARTOFFEL.cadence;
            danger(P, { k: 'cercle', x: j.x, y: j.y, r: KARTOFFEL.rayonLance, dur: PREP_KARTOFFEL.lance, deg: KARTOFFEL.degLance, effet: 'grenadeA' });
            evt(P, 'lancer');
          }
          if (e.t >= KARTOFFEL.terre) { e.terre = false; e.etat = 'recup'; e.t = 0; poussiere(P, e.x, e.y, 8); texte(P, e.x, e.y, 2.8, 'Kartoffel ressort !', '#ffffff', true); }
          break;
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.0) { e.etat = 'approche'; e.cd = 0.3; }
          break;
        case 'ordre':
          e.t += dt;
          if (e.t >= 0.6) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'prep':
          e.t += dt;
          suivre(e, dx, dy, dist);
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0; evt(P, 'coupEnnemi');
            if (dist - j.rayon <= KARTOFFEL.porteeMasse && (dx * e.ax + dy * e.ay) / dist >= Math.cos(KARTOFFEL.arcMasse)) blesserJoueur(P, d.degats, e, e, { recul: 7 });
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.35) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.5 + R() * 0.5; }
          break;
      }
    },

    // Le colonel Bretzel et son char, le Mastodonte. Blindé de face : tes balles et ta baïonnette n'y font presque rien ;
    // de côté ou par-derrière, si. Il pivote lentement vers toi : tourne autour. Les grenades le touchent de partout.
    // Il tire au canon en ligne droite (un long couloir orange, imparable), arrose à la mitrailleuse (des balles en éventail,
    // qui se parent), et fonce pour écraser ce qui est juste devant lui.
    bretzel(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      if (e.cap === undefined) e.cap = Math.atan2(dy, dx);
      e.tBlinde = Math.max(0, (e.tBlinde || 0) - dt);
      // Il pivote lentement vers le héros, sauf en plein tir.
      if (e.etat !== 'frappe' && !(e.etat === 'prep' && e.att === 'canon' && e.t > e.dur * 0.5)) {
        let da = Math.atan2(dy, dx) - e.cap; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        e.cap += Math.max(-BRETZEL.pivot * dt, Math.min(BRETZEL.pivot * dt, da));
      }
      const cx = Math.cos(e.cap), cy = Math.sin(e.cap);
      e.fx = cx; e.fy = cy;
      const face = (dx * cx + dy * cy) / dist;
      switch (e.etat) {
        case 'approche': {
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 10; evt(P, 'rugit'); break; }
          if (appeler(P, e, zd)) break;
          if (j.etat === 'mort') break;
          if (e.cd <= 0) {
            e.nAtt = (e.nAtt || 0) + 1;
            if (dist < 3.2 && face > 0.8) {
              annoncer(e, 'ecrase', PREP_BRETZEL.ecrase, { k: 'couloir', lon: BRETZEL.lonEcrase, larg: 2.0, imparable: true }, cx * dist, cy * dist, dist);
              texte(P, e.x, e.y, 3.3, 'VROOOM !', '#ffb347', true); evt(P, 'rugit'); break;
            }
            if (e.nAtt % 2 === 1 && face > 0.7) {
              annoncer(e, 'canon', PREP_BRETZEL.canon, { k: 'couloir', lon: BRETZEL.lonCanon, larg: BRETZEL.largCanon, imparable: true }, cx * dist, cy * dist, dist);
              texte(P, e.x, e.y, 3.3, 'FEUER !', '#ffb347', true); evt(P, 'grogne'); break;
            }
            if (e.nAtt % 2 === 0) {
              e.etat = 'arrose'; e.t = 0; e.tTir = 0;
              texte(P, e.x, e.y, 3.3, 'RATATATA !', '#ffb347', true); break;
            }
            e.nAtt--;
          }
          // Il avance droit devant lui, à petite vitesse.
          if (dist > 3 && face > 0.5) avancer(e, cx, cy, d.vitesse, dt);
          break;
        }
        case 'arrose':
          // La mitrailleuse balaie de gauche à droite devant le char.
          e.t += dt; e.tTir -= dt;
          if (e.tTir <= 0) {
            e.tTir = BRETZEL.cadenceMG;
            const a = e.cap + Math.sin(e.t * 2.6) * 0.75, ux = Math.cos(a), uy = Math.sin(a);
            P.projectiles.push({ x: e.x + ux * 1.2, y: e.y + uy * 1.2, z: 1, vx: ux * BRETZEL.vitMG, vy: uy * BRETZEL.vitMG, t: 0, vie: 12 / BRETZEL.vitMG, degats: BRETZEL.degMG, ami: false, src: e, balle: true });
            P.effets.push({ type: 'tir', x: e.x + ux * 1.3, y: e.y + uy * 1.3, z: 1.1, ang: a, t: 0, vie: 0.3, gros: false });
            if (Math.floor(e.t / BRETZEL.cadenceMG) % 3 === 0) evt(P, 'tir', { gros: false });
          }
          if (e.t >= BRETZEL.arrose) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.2) { e.etat = 'approche'; e.cd = 0.5; }
          break;
        case 'prep':
          e.t += dt;
          if (e.t >= e.dur) {
            e.etat = 'frappe'; e.t = 0;
            const along = dx * e.ax + dy * e.ay, cote = Math.abs(dx * -e.ay + dy * e.ax), f = e.forme;
            if (e.att === 'canon') {
              P.secousse = Math.max(P.secousse, 16); evt(P, 'ecrase');
              P.effets.push({ type: 'tir', x: e.x + e.ax * 1.6, y: e.y + e.ay * 1.6, z: 1.2, ang: Math.atan2(e.ay, e.ax), t: 0, vie: 0.6, gros: true, boum: true });
              for (let k = 2; k < f.lon; k += 1.5) poussiere(P, e.x + e.ax * k, e.y + e.ay * k, 2);
              if (along > -0.3 && along - j.rayon <= f.lon && cote <= f.larg / 2 + j.rayon) blesserJoueur(P, BRETZEL.degCanon, e, e, { recul: 11, nonParable: true, imparable: true });
            } else {
              evt(P, 'coupEnnemi'); P.secousse = Math.max(P.secousse, 9);
              if (along > -0.3 && along - j.rayon <= f.lon && cote <= f.larg / 2 + j.rayon) blesserJoueur(P, d.degats, e, e, { recul: 10, nonParable: true, imparable: true });
              const pas = Math.max(0, Math.min(f.lon - 1.4, along - 1.2));
              e.x += e.ax * pas; e.y += e.ay * pas;
            }
          }
          break;
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.4) { e.etat = 'recup'; e.t = 0; }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= d.recup) { e.etat = 'approche'; e.cd = 0.6 + R() * 0.5; }
          break;
      }
    },

    // Le Druide aux corbeaux : foudre en salves (3, puis 5 sous la moitié de sa vie), corbeaux, coup de bâton,
    // souffle qui repousse quand on le serre de près, puis il s'évanouit dans la brume et reparaît loin du héros.
    druide(P, e, dt, dx, dy, dist) {
      const d = e.d, j = P.joueur, zd = e.zone.def;
      switch (e.etat) {
        case 'approche': {
          viser(e, dx, dy, dist);
          if (!e.rugi) { e.rugi = true; e.etat = 'rugit'; e.t = 0; P.secousse = 6; evt(P, 'rugit'); break; }
          const appels = P.N.appels || [];
          e.nAppels = e.nAppels || 0;
          if (e.nAppels < appels.length && e.pv < e.pvMax * (1 - (e.nAppels + 1) / (appels.length + 1))) {
            const ap = appels[e.nAppels++];
            for (const q of ap.qui) apparaitre(P, q.t, q.dx === undefined ? q : { de: q.de, x: borne(e.x + q.dx, zd.x0 + 1, zd.x1 - 1) }, e.zone);
            e.etat = 'rugit'; e.t = 0; P.secousse = 8;
            evt(P, 'rugit'); evt(P, 'renfort', { texte: ap.texte });
            break;
          }
          if (j.etat === 'mort') { orbiter(e, dx, dy, dist, 5, d.vitesse * 0.5, dt); break; }
          // Trop de coups encaissés d'affilée : il se dérobe.
          if ((e.encaisse || 0) >= DRUIDE.seuilFuite) { disparaitre(P, e); break; }
          if (e.cd <= 0) {
            let att = null;
            const corbeaux = P.ennemis.filter((o) => o.type === 'corbeau' && o.etat !== 'mort').length;
            if (dist < 2.7) att = e.nAtt % 2 === 0 ? 'souffle' : 'baton';
            else if (e.nAtt % 3 === 2 && corbeaux < 3) att = 'corbeaux';
            else if (dist < 11) att = 'foudre';
            if (att) {
              const forme = att === 'souffle' ? { k: 'cercle', r: DRUIDE.rayonSouffle }
                : att === 'baton' ? { k: 'secteur', r: DRUIDE.porteeBaton, arc: DRUIDE.arcBaton, parable: true }
                  : att === 'foudre' ? { k: 'cercle', r: DRUIDE.rayonFoudre, x: j.x, y: j.y, fige: 0.6 } : null;
              e.salve = att === 'foudre' ? (e.pv < e.pvMax * 0.5 ? 4 : 3) : 0;
              annoncer(e, att, PREP_DRUIDE[att], forme, dx, dy, dist);
              evt(P, 'grogne');
              break;
            }
          }
          // Il garde ses distances.
          if (dist < 3.4) avancer(e, -dx / dist, -dy / dist, d.vitesse, dt);
          else if (dist > 7.5) avancer(e, dx / dist, dy / dist, d.vitesse, dt);
          else orbiter(e, dx, dy, dist, 5.5, d.vitesse * 0.6, dt);
          break;
        }
        case 'rugit':
          e.t += dt;
          if (e.t >= 1.1) { e.etat = 'approche'; e.cd = 0.4; }
          break;
        case 'prep': {
          e.t += dt;
          const f = e.forme;
          if (f && suivre(e, dx, dy, dist) && e.att === 'foudre') { f.x = j.x; f.y = j.y; }
          if (e.t < e.dur) break;
          if (e.att === 'foudre') {
            P.effets.push({ type: 'eclair', x: f.x, y: f.y, t: 0, vie: 0.3 });
            secouerSol(P, f.x, f.y, DRUIDE.rayonFoudre, 6, 6);
            etincelles(P, f.x, f.y, 0.4, 10, '#d9f2ff');
            evt(P, 'choc');
            if (hyp(j.x - f.x, j.y - f.y) <= DRUIDE.rayonFoudre + 0.15) blesserJoueur(P, Math.round(d.degats * 0.7), { x: f.x, y: f.y }, null, { imparable: true, recul: 6 });
            e.salve--;
            // La salve continue : chaque éclair vise là où tu es maintenant. Après le dernier, il s'affaisse, épuisé.
            if (e.salve > 0) annoncer(e, 'foudre', PREP_DRUIDE.suite, { k: 'cercle', r: DRUIDE.rayonFoudre, x: j.x, y: j.y, fige: 0.4 }, dx, dy, dist);
            else { e.etat = 'recup'; e.t = 0; e.epuise = true; e.encaisse = 0; }
          } else if (e.att === 'souffle') {
            e.etat = 'frappe'; e.t = 0; e.apres = 'cache';
            secouerSol(P, e.x, e.y, DRUIDE.rayonSouffle, 14, 9);
            evt(P, 'ecrase');
            if (dist - j.rayon <= DRUIDE.rayonSouffle) blesserJoueur(P, d.degats, e, e, { imparable: true, recul: 11 });
          } else if (e.att === 'baton') {
            e.etat = 'frappe'; e.t = 0;
            evt(P, 'coupEnnemi');
            if (dist - j.rayon <= DRUIDE.porteeBaton && (dx * e.ax + dy * e.ay) / dist >= Math.cos(DRUIDE.arcBaton)) blesserJoueur(P, d.degats, e, e, { recul: 8 });
          } else {
            // Deux corbeaux s'envolent de son manteau.
            for (const s of [-1, 1]) {
              const c = apparaitre(P, 'corbeau', { de: 'avant', y: e.y }, e.zone), a = Math.atan2(dy, dx) + s * 1.2;
              c.x = e.x; c.y = e.y; c.z = c.z0 = 1.6;
              c.ex = borne(e.x + Math.cos(a) * 2.2, zd.x0 + 0.6, zd.x1 - 0.6); c.ey = borne(e.y + Math.sin(a) * 2.2, OA.yMin(P.N, c.ex, 0.6), OA.yMax(P.N, c.ex, 0.6));
              c.d0 = hyp(c.ex - c.x, c.ey - c.y) || 1;
            }
            e.etat = 'frappe'; e.t = 0;
            evt(P, 'lancer');
          }
          break;
        }
        case 'frappe':
          e.t += dt;
          if (e.t >= 0.3) { if (e.apres === 'cache') { e.apres = null; disparaitre(P, e); } else { e.etat = 'recup'; e.t = 0; } }
          break;
        case 'recup':
          e.t += dt;
          if (e.t >= (e.epuise ? d.recup : 0.45)) { e.epuise = false; e.etat = 'approche'; e.cd = 0.5 + R() * 0.6; e.nAtt++; }
          break;
        case 'cache':
          e.t += dt;
          if (e.t >= 0.75) reparaitre(P, e);
          break;
      }
    },
  };

  // Le druide s'évanouit dans une brume verte...
  function brume(P, x, y) {
    for (let i = 0; i < 16; i++) {
      const a = R() * 6.283, v = 0.4 + R() * 1.6;
      P.effets.push({ type: 'part', x, y, z: 0.2 + R() * 1.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0.4 + R() * 0.8, t: 0, vie: 0.7 + R() * 0.5, c: '#9fd6a8', taille: 4 + R() * 4, doux: true });
    }
  }
  function disparaitre(P, e) {
    brume(P, e.x, e.y);
    e.etat = 'cache'; e.t = 0; e.encaisse = 0; e.jeton = false; e.forme = null;
    evt(P, 'saut');
  }
  // ... et reparaît là où le héros est le plus loin, hors des pierres.
  function reparaitre(P, e) {
    const j = P.joueur, zd = e.zone.def, W = P.N.largeur;
    let mieux = null, bd = -1;
    for (let i = 0; i < 24; i++) {
      const x = zd.x0 + 2 + R() * (zd.x1 - zd.x0 - 4), y = OA.yMin(P.N, x, 1.5) + R() * Math.max(0, OA.yMax(P.N, x, 1.5) - OA.yMin(P.N, x, 1.5));
      if (OA.dansMassif(P.N, x, y, e.rayon + 0.4) || y < OA.yMin(P.N, x, e.rayon)) continue;
      const d = hyp(x - j.x, y - j.y);
      if (d > bd && d < 9.5) { bd = d; mieux = [x, y]; }
    }
    if (mieux) { e.x = mieux[0]; e.y = mieux[1]; e._px = e.x; e._py = e.y; }
    brume(P, e.x, e.y);
    e.etat = 'approche'; e.cd = 0.7; e.nAtt++;
  }

  function majEnnemi(P, e, dt) {
    const j = P.joueur, d = e.d, W = P.N.largeur;
    e.flash = Math.max(0, e.flash - dt);
    e.cd -= dt; if (e.tPare > 0) e.tPare -= dt; if (e.tGrille > 0) e.tGrille -= dt;
    e.x += e.kx * dt; e.y += e.ky * dt;
    const fr = Math.exp(-8 * dt);
    e.kx *= fr; e.ky *= fr;
    if (e.etat === 'mort') { e.t += dt; return; }
    const dx = j.x - e.x, dy = j.y - e.y, dist = hyp(dx, dy) || 0.001;
    if (e.etat === 'entre') {
      const tx = e.ex - e.x, ty = e.ey - e.y, m = hyp(tx, ty);
      const v = d.vitesse * 1.5;
      if (m < 0.15) { e.etat = 'approche'; e.z = 0; }
      else {
        avancer(e, tx / m, ty / m, Math.min(v, m / dt), dt);
        e.fx = tx / m; e.fy = ty / m;
        e.z = e.z0 * Math.min(1, m / e.d0) + (e.z0 ? Math.sin(Math.min(1, m / e.d0) * Math.PI) * 0.5 : 0);
      }
      return;
    }
    if (e.etat === 'touche') { e.t -= dt; if (e.t <= 0) { e.etat = 'approche'; e.cd = Math.max(e.cd, 0.25); } }
    else if (e.etat === 'etourdi') { e.etourdi -= dt; if (e.etourdi <= 0) { e.etat = 'approche'; e.cd = Math.max(e.cd, 0.4); } }
    else {
      // Un massif sépare l'ennemi du héros : il le contourne avant de reprendre le combat.
      const w = e.etat === 'approche' && !e.boss && !d.couvert && j.etat !== 'mort' ? OA.detour(P.N, e.x, e.y, j.x, j.y, 0.37) : null;
      if (w) { const wx = w[0] - e.x, wy = w[1] - e.y, wm = hyp(wx, wy) || 1; viser(e, wx, wy, wm); avancer(e, wx / wm, wy / wm, d.vitesse, dt); }
      else IA[d.ia || e.type](P, e, dt, dx, dy, dist);
    }
    if (e.etat === 'mort') return;
    // Rester dans l'arène.
    const zd = e.zone.def, my = e.boss ? e.rayon * 0.9 : 0.35;
    e.x = borne(e.x, zd.x0, zd.x1);
    if (e.y < OA.yMin(P.N, e.x, my) || e.y > OA.yMax(P.N, e.x, my)) e.sens = -e.sens;
    horsCrue(P, e, my);
    bloquer(P, e, my, true);
  }

  function separer(P) {
    const j = P.joueur, es = P.ennemis;
    for (let a = 0; a < es.length; a++) {
      const e = es[a];
      if (e.etat === 'mort' || e.etat === 'entre' || e.etat === 'cache') continue;
      for (let b = a + 1; b < es.length; b++) {
        const o = es[b];
        if (o.etat === 'mort' || o.etat === 'entre' || o.etat === 'cache') continue;
        let dx = o.x - e.x, dy = o.y - e.y;
        if (dx === 0 && dy === 0) dx = 0.01; // deux ennemis exactement au même point : on les écarte quand même
        const d = hyp(dx, dy), min = e.rayon + o.rayon;
        if (d < min) {
          const p = (min - d) / 2, pe = o.boss ? 2 : e.boss ? 0 : 1, po = 2 - pe;
          e.x -= (dx / d) * p * pe; e.y -= (dy / d) * p * pe;
          o.x += (dx / d) * p * po; o.y += (dy / d) * p * po;
        }
      }
      if (j.etat === 'mort' || j.z > 0.3 || e.etat === 'charge' || ((e.d.ia || e.type) === 'loup' && e.etat === 'frappe')) continue;
      const dx = j.x - e.x, dy = j.y - e.y, d = hyp(dx, dy) || 0.001, min = e.rayon + j.rayon;
      if (d < min) {
        const p = min - d, pj = e.boss ? 1 : 0.35;
        j.x += (dx / d) * p * pj; j.y += (dy / d) * p * pj;
        e.x -= (dx / d) * p * (1 - pj); e.y -= (dy / d) * p * (1 - pj);
      }
    }
    contraindreJoueur(P);
  }

  function majProjectiles(P, dt) {
    const j = P.joueur, W = P.N.largeur;
    for (let i = P.projectiles.length - 1; i >= 0; i--) {
      const p = P.projectiles[i];
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.grenade) {
        // La grenade vole en cloche, par-dessus les murs et l'eau ; elle éclate en touchant le sol.
        const k = Math.min(1, p.t / p.vie);
        p.z = 1.4 * (1 - k) + Math.sin(k * Math.PI) * 2.6;
        if (p.t >= p.vie) { P.projectiles.splice(i, 1); exploserGrenade(P, p); }
        continue;
      }
      if (p.baril) {
        // Le baril roule ; il saute contre le héros, contre la roche, ou au bout de sa course.
        const m = OA.dansMassif(P.N, p.x, p.y, 0);
        if (p.t >= p.vie || (m && !m.eau) || p.y < OA.yMin(P.N, p.x, 0.3) || p.y > OA.yMax(P.N, p.x, 0.3) || (j.etat !== 'mort' && hyp(p.x - j.x, p.y - j.y) < 0.65)) {
          P.projectiles.splice(i, 1); exploserBaril(P, p);
        }
        continue;
      }
      let fini = p.t >= p.vie || p.y < -1 || p.y > Math.max(W, OA.bordBas(P.N, p.x)) + 1;
      if (!fini && !p.survole && OA.dansMassif(P.N, p.x, p.y, 0) && !OA.dansMassif(P.N, p.x, p.y, 0).eau) { fini = true; etincelles(P, p.x, p.y, 1, 4, '#d8cfc0'); }
      if (!fini && !p.ami && hyp(p.x - j.x, p.y - j.y) < 0.6 && j.z < 0.6) {
        const r = blesserJoueur(P, p.degats, { x: p.x - p.vx, y: p.y - p.vy }, null, { nonParable: !!p.lourde, recul: p.lourde ? 7 : 5 });
        if (r === 'parade') { p.ami = true; p.vx *= -1.2; p.vy *= -1.2; p.t = 0; }
        else if (r !== 'rien') fini = true;
      } else if (!fini && p.ami && p.vus) {
        // La balle d'Emmeline : elle traverse jusqu'à « perce » ennemis, et ouvre les coffres.
        const m = hyp(p.vx, p.vy) || 1;
        for (const e of P.ennemis) {
          if (e.etat === 'mort' || e.etat === 'cache' || Math.abs(e.z) > 0.9 || p.vus.includes(e)) continue;
          if (hyp(p.x - e.x, p.y - e.y) < e.rayon + 0.3) {
            p.vus.push(e);
            P.parRafale = !!p.rafale;
            // Madame Cloud : son pare-feu arrête presque tout des lasers de la navette ; il faut descendre et la frapper à pied.
            let dg = p.degats;
            if (e.type === 'cloud' && p.survole) { dg *= CLOUD.pareFeu; if (!(e.tPare > 0)) { e.tPare = 1.2; texte(P, e.x, e.y, 2.8, 'PARE-FEU : DESCENDS !', '#bfe8ff', true); } }
            blesserEnnemi(P, e, dg, p.recul, p.vx / m, p.vy / m, p.fort);
            P.parRafale = false;
            if (!p.rafale) { P.gel = Math.max(P.gel, 0.04); P.secousse = Math.max(P.secousse, 3); }
            if (--p.perce <= 0) { fini = true; break; }
          }
        }
        for (const co of P.coffres) if (!fini && !co.ouvert && hyp(p.x - co.x, p.y - co.y) < 0.6) { ouvrirCoffre(P, co); fini = true; }
        // Une balle dans un baril de poudre : il saute là où il est.
        for (let k = P.projectiles.length - 1; k >= 0 && !fini; k--) {
          const b = P.projectiles[k];
          if (b.baril && hyp(p.x - b.x, p.y - b.y) < 0.55) { P.projectiles.splice(k, 1); if (k < i) i--; exploserBaril(P, b); fini = true; }
        }
      } else if (!fini && p.ami) {
        for (const e of P.ennemis) {
          if (e.etat === 'mort' || e.etat === 'cache') continue;
          if (hyp(p.x - e.x, p.y - e.y) < e.rayon + 0.35) {
            const m = hyp(p.vx, p.vy) || 1;
            blesserEnnemi(P, e, 22, 5, p.vx / m, p.vy / m, true);
            fini = true;
            break;
          }
        }
      }
      if (fini) P.projectiles.splice(i, 1);
    }
  }

  function majZones(P, dt) {
    const j = P.joueur;
    if (!P.zone) {
      for (const z of P.zones) if (z.etat === 'attente' && j.x >= z.def.x) {
        z.etat = 'active'; z.vague = -1; z.attente = 0;
        P.zone = z;
        // Un couloir trop étroit pour la navette : Gisèle saute à terre, la navette se gare à l'entrée.
        if (z.def.aPied && P.navette) {
          const n = P.navette;
          if (j.pilote) { j.pilote = false; j.z = 0; j.etat = 'libre'; evt(P, 'garde'); }
          if (n.etat !== 'epave') { n.etat = 'garee'; n.x = z.def.x0 - 1.2; n.y = borne(j.y, OA.yMin(P.N, n.x, 0.6), OA.yMax(P.N, n.x, 0.6)); }
          texte(P, j.x, j.y, 2.4, 'Trop étroit pour la navette : à pied !', '#8ad8ff', true);
        }
        evt(P, 'zone', { boss: !!z.def.boss });
        break;
      }
    }
    const z = P.zone;
    if (!z || P.etat !== 'jeu') return;
    if (P.ennemis.some((e) => e.etat !== 'mort')) return;
    if (z.vague + 1 < z.def.vagues.length) {
      z.attente -= dt;
      if (z.attente <= 0) {
        z.vague++;
        z.attente = 0.7;
        for (const sp of z.def.vagues[z.vague]) apparaitre(P, sp.t, sp, z);
        if (z.def.boss) evt(P, 'boss');
      }
    } else {
      z.etat = 'finie';
      P.zone = null;
      // Un niveau sans boss se gagne en vidant sa dernière zone.
      const derniere = !z.def.boss && z === P.zones[P.zones.length - 1];
      arenaMission(P);
      if (derniere) ouvrirFin(P);
      evt(P, 'zoneFinie', { boss: !!z.def.boss, fin: derniere });
    }
  }

  function majEffets(P, dt) {
    for (let i = P.effets.length - 1; i >= 0; i--) {
      const f = P.effets[i];
      f.t += dt;
      if (f.type === 'part') {
        f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
        f.vz -= (f.doux ? 2 : 14) * dt;
        if (f.z < 0) f.z = 0;
      }
      if (f.t >= f.vie) P.effets.splice(i, 1);
    }
    for (let i = P.textes.length - 1; i >= 0; i--) {
      const t = P.textes[i];
      t.t += dt;
      if (t.t >= t.vie) P.textes.splice(i, 1);
    }
  }

  // Une image de jeu. inp : { mx, my, attaque, special, garde, potion }.
  function maj(P, dtReel, inp) {
    if (P.etat !== 'jeu' && P.etat !== 'mort') return;
    P.secousse = Math.max(0, P.secousse - dtReel * 30);
    if (P.gel > 0) { P.gel -= dtReel; majEffets(P, dtReel * 0.3); return; }
    let dt = dtReel;
    if (P.ralenti > 0) { P.ralenti -= dtReel; dt *= 0.4; }
    if (P.etat === 'jeu') P.t += dt;
    majJoueur(P, dt, inp);
    if (P.etat === 'victoire') return;
    majZones(P, dt);
    majMission(P, dt);
    for (const e of P.ennemis) {
      // Les plaies des lames de silex saignent.
      if (e.saigne > 0 && e.etat !== 'mort') {
        e.saigne -= dt; e.pv -= e.dps * dt; e.tSang = (e.tSang || 0) - dt;
        if (e.tSang <= 0) { e.tSang = 0.35; P.effets.push({ type: 'part', x: e.x, y: e.y, z: 0.9 + R() * 0.5, vx: 0, vy: 0, vz: -1, t: 0, vie: 0.5, taille: 2.2, c: '#a8221a' }); }
        if (e.pv <= 0) tuer(P, e, 0, 0);
      }
      majEnnemi(P, e, dt);
    }
    separer(P);
    for (let i = P.ennemis.length - 1; i >= 0; i--) {
      const e = P.ennemis[i];
      if (e.etat === 'mort' && e.t > (e.boss ? 2.2 : 0.8)) P.ennemis.splice(i, 1);
    }
    majProjectiles(P, dt);
    majCrue(P, dt);
    majDangers(P, dt);
    majFerrets(P, dt);
    majButin(P, dt);
    majEffets(P, dt);
    if (P.etat === 'mort') {
      P.tEtat += dt;
      if (P.tEtat >= 1.9) {
        if (P.vies > 0) reprendre(P);
        else { P.etat = 'gameover'; evt(P, 'gameover'); }
      }
    }
  }

  OA.jeu = { creer, maj, niveauDe, bonus, COUPS, SPECIAL, FENETRE_PARADE, tempsCoup, armeJ, GRENADE, KARTOFFEL, BRETZEL, ROULETTE, CHOUCROUTE, NAVETTE, GRILLEPAIN, CLOUD, HANS, CARDINAL, BOUQ, GUITON, VODKAROV, STRUDEL };
})(globalThis.OA);
