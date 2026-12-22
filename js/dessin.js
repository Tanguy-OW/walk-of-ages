'use strict';
// L'affichage : décor isométrique, personnages, effets. Formes provisoires, à remplacer par de vraies images.
(function (OA) {
  const TW = 32, TH = 16, TZ = 30; // une case = losange de 64 x 32 ; une hauteur de 1 = 30 px
  const HAUT_VUE = 420;            // hauteur visible, en pixels du monde (470 avant le second audit GPT : héros trop petits)
  let cv, ctx, lw = 1, lh = 1, dpr = 1, zoom = 1;
  // Le pixel art : tout le monde du jeu est dessiné dans une petite image (bas), puis agrandi d'un nombre entier de fois,
  // sans lissage, sur l'écran (ctx0). PIX : la taille d'un pixel du jeu, en pixels de l'écran.
  let ctx0 = null, bas = null, ctxBas = null, PIX = 3;
  // Les personnages passent par une petite image à part (spr) : bords nets, puis contour sombre (sil).
  let spr = null, ctxSpr = null, sil = null, ctxSil = null;
  const SPR = 300, CONTOUR = '#140f0d';
  let N = null, props = [], flocons = [], reflets = [];
  // La taille de l'ombre portée de chaque élément du décor (en cases, multipliée par sa taille).
  const OMBRE_PROP = { lampadaire: 0.25, borne: 0.45, fusee: 1.0, parabole: 0.6, herisson: 0.5, blockhaus: 1.4, souche: 0.4, barbele: 0.3, moulin: 1.0, tasSel: 0.8, cypres: 0.5, meule: 0.9, pavillon: 1.1, banniere: 0.25, pieu: 0.2, chaumiere: 1.2, croix: 0.3, tombe: 0.3, oriflamme: 0.25, cheval: 0.9, pin: 0.9, chene: 1.2, olivier: 1.0, arbre: 1.0, roc: 0.45, menhir: 0.5, enseigne: 0.25, totem: 0.35, hutte: 1.1, tente: 1.1, portique: 0.4, squelette: 0.5 };
  const cam = { x: 0, y: 0 };

  const proj = (x, y, z) => [(x + y) * TW, (y - x) * TH - (z || 0) * TZ];
  function h2(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

  const HERBE = ['#75845f', '#6e7d59', '#7b8a66', '#697853'];
  const NEIGE = ['#dfe6ea', '#d3dce2', '#e8eef1'];
  const TERRE = ['#8c7859', '#857150', '#93805f'];
  const FORET = ['#c9d3d8', '#bcc8ce', '#5c6b55', '#d6dee2'];
  const GLACE = ['#9fb8c6', '#a9c1cd', '#93adbc', '#b4cad5'];
  const BERGE = ['#77694f', '#6f6249'];
  const ROC = ['#5b6068', '#555a62', '#61666e'];

  // Un décor par niveau : couleurs du sol, de la roche, du ciel.
  const THEMES = {
    vallee: { fond: '#3a4048', herbe: HERBE, neige: NEIGE, terre: TERRE, haut: FORET, bas: GLACE, berge: BERGE, roc: ROC,
      givre: 'rgba(232,238,242,.9)', bergeFace: ['#5a4f3c', '#524836'], rocHaut: '#e2e9ed', rocCorps: '#6a7078',
      colonne: ['#4b5059', '#454a53', '#5d626b', '#575c65', '#dfe6ea', '#cfd8de'], flocons: 80, flocon: 'rgba(245,249,252,.8)', voile: null },
    steppe: { fond: '#4b4338',
      herbe: ['#8f8656', '#877e50', '#978d5d', '#7f774a'], neige: ['#cfcdb8', '#c5c3ad', '#d8d6c2'], terre: ['#7a6748', '#735f42', '#82704f'],
      haut: ['#9d9462', '#a69c6a', '#8d8557', '#b3aa7a'], bas: ['#48564f', '#505e57', '#414f49', '#586660'], berge: ['#665a3f', '#5e5239'],
      roc: ['#6b6252', '#645b4c', '#72695a'], givre: 'rgba(196,188,146,.92)', bergeFace: ['#4d4430', '#463e2c'], rocHaut: '#b0a88c', rocCorps: '#766d5e',
      colonne: ['#5a5045', '#544a40', '#6e6356', '#685d51', '#b9b08a', '#aaa17c'], flocons: 26, flocon: 'rgba(240,234,205,.55)', voile: 'rgba(255,170,90,.075)' },
    // La grotte : de la pierre, un lac noir en contrebas, et l'obscurité autour du héros.
    grotte: { fond: '#0d0b0f',
      herbe: ['#57514a', '#514b45', '#5d5750', '#4c4741'], neige: ['#716a60', '#6a6359', '#787166'], terre: ['#66594a', '#5f5244', '#6d6050'],
      haut: ['#3f3a36', '#3a3532', '#45403b', '#35312e'], bas: ['#15212b', '#192631', '#121c25', '#1c2b37'], berge: ['#3d3833', '#37322e'],
      roc: ['#34302e', '#2f2b2a', '#393533'], givre: 'rgba(132,122,108,.55)', bergeFace: ['#27231f', '#221e1b'], rocHaut: '#7a7267', rocCorps: '#443f3b',
      colonne: ['#2b2826', '#262322', '#383432', '#33302d', '#4a443d', '#423d37'], flocons: 16, flocon: 'rgba(255,186,110,.5)', voile: 'rgba(8,6,16,.2)',
      detail: 'pierre', nuit: 0.74, plafond: true },
    // Le fleuve gelé : on marche sur la glace, entre la berge enneigée et l'eau libre.
    fleuve: { fond: '#2c3944',
      herbe: ['#a9c4d2', '#a2bdcb', '#b1cbd8', '#9bb6c5'], neige: NEIGE, terre: ['#8fb0c2', '#88a9bb', '#96b6c7'],
      haut: ['#d6dee2', '#c9d3d8', '#bcc8ce', '#e0e7ea'], bas: ['#27404f', '#2c4655', '#233a48', '#315060'], berge: ['#c7d8e0', '#bccfd9'],
      roc: ROC, givre: 'rgba(240,245,248,.95)', bergeFace: ['#7d9aa9', '#7391a1'], rocHaut: '#e2e9ed', rocCorps: '#6a7078',
      colonne: ['#4b5059', '#454a53', '#5d626b', '#575c65', '#dfe6ea', '#cfd8de'], flocons: 80, flocon: 'rgba(245,249,252,.8)', voile: 'rgba(120,165,205,.07)',
      detail: 'glace' },
    // La forêt des Boïens : sous-bois d'automne, feuilles mortes, une rivière sombre en contrebas.
    foret: { fond: '#1f2a1c', rocHaut: '#a9a48e', rocCorps: '#6b6657', flocons: 22, flocon: 'rgba(214,138,52,.75)', voile: null },
    // Le bois sacré : chênes serrés, mousse, brume verte au ras du sol, des lucioles qui flottent.
    nemeton: { fond: '#141c17', rocHaut: '#9aa497', rocCorps: '#5d665c', flocons: 34, flocon: 'rgba(200,245,170,.7)', voile: 'rgba(70,130,100,.09)' },
    // La Trébie : herbe d'hiver sous la neige, une rivière grise et glacée qui coupe le chemin, la neige qui tombe dru.
    // Le lac Trasimène : un matin d'été noyé de brouillard, des collines d'oliviers, le lac gris et lisse.
    trasimene: { fond: '#59605e', rocHaut: '#c9c6b4', rocCorps: '#7a7766', flocons: 0, flocon: 'rgba(0,0,0,0)', voile: 'rgba(215,220,214,.2)', brouillard: true },
    trebie: { fond: '#2f3740', rocHaut: '#dfe6ea', rocCorps: '#6a7078', flocons: 110, flocon: 'rgba(245,249,252,.85)', voile: 'rgba(150,175,200,.08)' },
    // Acte III. Les rives de la Seine : un soir de novembre, les villages brûlent ; des cendres et des braises volent.
    seine: { fond: '#2a2420', rocHaut: '#b0a48c', rocCorps: '#6e6352', flocons: 40, flocon: 'rgba(255,140,60,.75)', voile: 'rgba(255,120,50,.06)' },
    // L'abbaye de Saint-Germain : le crépuscule, les dalles du cloître, des tombes, la lueur des incendies.
    abbaye: { fond: '#1a1820', rocHaut: '#b4ad9c', rocCorps: '#6a6458', flocons: 30, flocon: 'rgba(255,160,80,.7)', voile: 'rgba(60,50,90,.12)' },
    // La tour du Petit-Pont : février, la Seine en crue, une eau boueuse qui a tout envahi, du grésil.
    petitpont: { fond: '#2c3036', rocHaut: '#cfd4d6', rocCorps: '#6a6c6e', flocons: 90, flocon: 'rgba(230,236,240,.7)', voile: 'rgba(140,150,160,.1)' },
    // Les remparts de la Cité : un matin d'été, les murs de pierre au-dessus du chemin, la Seine couverte de navires.
    cite: { fond: '#3a3a36', rocHaut: '#cfc6b0', rocCorps: '#7a705e', flocons: 0, flocon: 'rgba(0,0,0,0)', voile: 'rgba(255,230,190,.05)' },
    // Acte IV. La Loire au printemps : herbe neuve, saules, le fleuve large et bleu, des pétales qui volent.
    loire: { fond: '#3a4234', rocHaut: '#d4ccb0', rocCorps: '#867c62', flocons: 26, flocon: 'rgba(255,240,245,.8)', voile: 'rgba(255,240,200,.04)' },
    // La bastille Saint-Loup : la boue piétinée du camp anglais, la fumée des feux.
    bastille: { fond: '#2e2a24', rocHaut: '#b8aa8a', rocCorps: '#6e6250', flocons: 20, flocon: 'rgba(210,200,190,.5)', voile: 'rgba(160,150,140,.08)' },
    // Les Augustins : les bancs de sable de la rive sud, un matin clair de mai.
    augustins: { fond: '#4a4636', rocHaut: '#e0d4ae', rocCorps: '#9a8a64', flocons: 0, flocon: 'rgba(0,0,0,0)', voile: 'rgba(255,236,190,.05)' },
    // Les Tourelles : le soir du 7 mai, le pont en feu, les braises qui montent.
    tourelles: { fond: '#2a201c', rocHaut: '#c8b89a', rocCorps: '#76664e', flocons: 50, flocon: 'rgba(255,150,60,.8)', voile: 'rgba(255,110,40,.07)' },
    // Acte V. La plaine lombarde en septembre : chaume doré, cyprès, la poussière de la route.
    lombardie: { fond: '#4a4430', rocHaut: '#e2d4a8', rocCorps: '#9c8a62', flocons: 18, flocon: 'rgba(255,240,200,.5)', voile: 'rgba(255,230,170,.05)' },
    // Le camp de Marignan : l'après-midi, la fumée de la poudre.
    marignan: { fond: '#3e3a2c', rocHaut: '#d0c29c', rocCorps: '#8a7a5a', flocons: 30, flocon: 'rgba(220,214,200,.5)', voile: 'rgba(200,190,170,.08)' },
    // La bataille de nuit : le clair de lune, des lucioles au-dessus des canaux.
    nuit: { fond: '#141a26', rocHaut: '#8a96a8', rocCorps: '#4a5262', flocons: 36, flocon: 'rgba(220,255,160,.8)', voile: 'rgba(60,80,140,.14)' },
    // Zivido à l'aube : la brume rose sur les étangs.
    // Acte VIII. Verdun : la boue, les arbres hachés, la fumée des obus.
    caures: { fond: '#26241f', rocHaut: '#8a8270', rocCorps: '#5a5446', flocons: 30, flocon: 'rgba(200,190,170,.45)', voile: 'rgba(150,140,120,.1)' },
    douaumont: { fond: '#221f1b', rocHaut: '#9a9080', rocCorps: '#5e564a', flocons: 40, flocon: 'rgba(190,180,160,.45)', voile: 'rgba(130,120,100,.14)' },
    voie: { fond: '#14161c', rocHaut: '#7a7a74', rocCorps: '#4a4a46', flocons: 50, flocon: 'rgba(200,210,230,.5)', voile: 'rgba(60,70,100,.1)' },
    morthomme: { fond: '#2a241e', rocHaut: '#a09078', rocCorps: '#62584a', flocons: 30, flocon: 'rgba(220,200,170,.4)', voile: 'rgba(200,150,90,.06)' },
    // Acte IX. La Normandie, juin 1944 : le sable gris de la Manche, le béton, le canal, le bocage vert.
    sword: { fond: '#3e4446', rocHaut: '#e2d8bc', rocCorps: '#a49878', flocons: 30, flocon: 'rgba(240,244,248,.55)', voile: 'rgba(200,214,224,.08)' },
    casino: { fond: '#34363a', rocHaut: '#c8c6be', rocCorps: '#7a7a74', flocons: 34, flocon: 'rgba(200,200,196,.5)', voile: 'rgba(160,160,156,.1)' },
    pegasus: { fond: '#2e3a34', rocHaut: '#b8c4a0', rocCorps: '#6a7656', flocons: 0, flocon: 'rgba(0,0,0,0)', voile: 'rgba(220,240,220,.05)' },
    bocage: { fond: '#24301e', rocHaut: '#98b070', rocCorps: '#56683e', flocons: 14, flocon: 'rgba(255,250,220,.5)', voile: 'rgba(240,230,170,.05)' },
    // Acte X. 2084 : la mégapole de nuit et ses néons, l'usine, le port spatial, la station dans les étoiles.
    megapole: { fond: '#0e1020', rocHaut: '#8a92a8', rocCorps: '#3a4054', flocons: 40, flocon: 'rgba(255,120,220,.55)', voile: 'rgba(120,60,200,.1)' },
    usine: { fond: '#1a1614', rocHaut: '#c8a060', rocCorps: '#5a4a3a', flocons: 30, flocon: 'rgba(255,190,90,.6)', voile: 'rgba(255,140,40,.08)' },
    spatioport: { fond: '#1a2030', rocHaut: '#d0d8e2', rocCorps: '#5a6474', flocons: 10, flocon: 'rgba(220,240,255,.5)', voile: 'rgba(160,200,255,.06)' },
    station: { fond: '#04060c', rocHaut: '#c8d0dc', rocCorps: '#3e4656', flocons: 80, flocon: 'rgba(255,255,255,.8)', voile: 'rgba(90,140,255,.06)' },
    // Acte VII. Austerlitz, décembre : la neige, le brouillard, puis le soleil.
    bivouac: { fond: '#1c2028', rocHaut: '#dfe6ec', rocCorps: '#6a7078', flocons: 70, flocon: 'rgba(240,244,250,.7)', voile: 'rgba(255,150,70,.05)' },
    sokolnitz: { fond: '#2a2e34', rocHaut: '#e2e8ec', rocCorps: '#767c84', flocons: 40, flocon: 'rgba(240,244,250,.6)', voile: 'rgba(200,210,220,.16)' },
    pratzen: { fond: '#3a4048', rocHaut: '#f2f6f8', rocCorps: '#8a9098', flocons: 10, flocon: 'rgba(255,255,255,.6)', voile: 'rgba(255,240,210,.05)' },
    etangs: { fond: '#283038', rocHaut: '#e6eef2', rocCorps: '#727a84', flocons: 50, flocon: 'rgba(240,248,255,.6)', voile: 'rgba(180,200,220,.1)' },
    // Acte VI. L'île de Ré : dunes blondes, vignes, moulins, le ciel blanc de l'Atlantique.
    re: { fond: '#4a4a44', rocHaut: '#e8dcc0', rocCorps: '#a8987a', flocons: 14, flocon: 'rgba(255,255,255,.5)', voile: 'rgba(230,240,255,.06)' },
    // Saint-Martin : les tranchées, la boue, la fumée des canons.
    saintmartin: { fond: '#36322a', rocHaut: '#c8bc9c', rocCorps: '#7a6e56', flocons: 26, flocon: 'rgba(210,205,195,.5)', voile: 'rgba(170,165,150,.08)' },
    // Les marais salants : l'eau qui brille, les tas de sel blancs.
    marais: { fond: '#3e4648', rocHaut: '#f0ece2', rocCorps: '#a8a49a', flocons: 0, flocon: 'rgba(0,0,0,0)', voile: 'rgba(240,248,255,.06)' },
    // La digue : octobre, la mer grise, les embruns.
    digue: { fond: '#2c3236', rocHaut: '#c4c6c2', rocCorps: '#6e726e', flocons: 60, flocon: 'rgba(230,240,245,.6)', voile: 'rgba(140,160,170,.1)' },
    zivido: { fond: '#3a3640', rocHaut: '#d8c8b8', rocCorps: '#8a7a70', flocons: 0, flocon: 'rgba(0,0,0,0)', voile: 'rgba(255,200,190,.08)' },
  };
  // Le pixel art : chaque surface a une rampe de couleurs, du plus sombre au plus clair ; le tramage passe de l'une à l'autre.
  // sol : la matière du chemin ; haut : le plateau ; eau : ce qu'il y a en contrebas ; grade : la couleur de la lumière (multiplier, ajouter) ;
  // amb : la lumière ambiante (1 en plein jour) ; vig : l'assombrissement des bords.
  const RAMPES = {
    vallee: { sol: 'herbe', haut: 'neige', eau: 'glace', brins: [0.34, 3], amb: 1, vig: 0.55, grade: [0.97, 1.0, 1.05, 0, 2, 8],
      herbe: ['#33402c', '#47553a', '#5e6e49', '#77875a', '#94a273'], neige: ['#8d9fab', '#aebfc9', '#cbd8df', '#e2eaee', '#f5f8fa'],
      terre: ['#3f3224', '#56442f', '#6d5840', '#857053', '#9e8868'], falaise: ['#262a31', '#363b44', '#4a5059', '#5f666f', '#787f89'],
      berge: ['#2f261c', '#43372a', '#594a38', '#6e5d48'], glace: ['#56768a', '#6f8fa3', '#8aa9bb', '#a9c3d1', '#cfe0e8'] },
    steppe: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.62, 6], amb: 1, vig: 0.5, grade: [1.08, 1.0, 0.84, 12, 5, 0],
      herbe: ['#4f3f1c', '#735f2a', '#987f38', '#bea24c', '#dcc26a', '#efdc96'], neige: ['#7f6f3e', '#9e8b53', '#bfa96a', '#d6c486', '#e9dca6'],
      terre: ['#4c3e2f', '#655341', '#7f6c56', '#99866d', '#b3a186'], falaise: ['#3d3226', '#524433', '#695842', '#816e54', '#9b8869'],
      berge: ['#3b3022', '#504130', '#66543f', '#7c684f'], eau: ['#1b2724', '#25352f', '#30443c', '#46605a', '#7a958a'] },
    grotte: { sol: 'pierre', haut: 'pierre', eau: 'eau', brins: [0, 0], amb: 0.34, vig: 0.6, grade: [1.06, 0.93, 0.84, 0, 0, 2],
      herbe: ['#161312', '#241f1c', '#342d28', '#463d35', '#5a4e43', '#6e6052'], neige: ['#2a2420', '#3a322c', '#4b4139', '#5d5146'],
      terre: ['#251d18', '#352a22', '#463830', '#58473b', '#6b5848'], falaise: ['#120f0e', '#1c1715', '#28211d', '#352c26', '#443930'],
      haut: ['#141110', '#1f1a17', '#2b2420', '#38302a', '#463c34'], berge: ['#1a1513', '#26201c', '#332a25', '#40362f'],
      eau: ['#04070a', '#091017', '#0f1922', '#192837', '#2c4255'] },
    fleuve: { sol: 'glace', haut: 'neige', eau: 'eau', brins: [0, 0], amb: 1, vig: 0.55, grade: [0.93, 1.0, 1.08, 0, 3, 10],
      herbe: ['#55788e', '#6d90a6', '#89abbf', '#a8c5d5', '#cde0ea'], neige: ['#8d9fab', '#aebfc9', '#cbd8df', '#e2eaee', '#f5f8fa'],
      terre: ['#6a889c', '#83a1b4', '#9fbacb', '#bed4e0', '#dde9ef'], falaise: ['#262a31', '#363b44', '#4a5059', '#5f666f', '#787f89'],
      berge: ['#6c8797', '#86a1b0', '#a3bcc8', '#c3d6df'], eau: ['#0c1d29', '#13293a', '#1c384c', '#2a5068', '#5a87a1'] },
    foret: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.5, 4], amb: 1, vig: 0.6, grade: [1.04, 1.0, 0.9, 5, 3, 0],
      herbe: ['#22331b', '#33492a', '#486232', '#628041', '#86a05a'], neige: ['#553518', '#774b1f', '#9a6727', '#b98837', '#d4aa58'],
      terre: ['#33271b', '#4a3927', '#624c35', '#7b6347', '#957c5d'], falaise: ['#26251f', '#38362d', '#4d4a3d', '#646050', '#7e7966'],
      berge: ['#2a2419', '#3d3424', '#524732', '#685b41'], eau: ['#0d1a17', '#142823', '#1c3830', '#2e5245', '#5b8572'] },
    trasimene: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.45, 4], amb: 0.95, vig: 0.5, grade: [0.97, 1.0, 1.0, 10, 11, 10],
      herbe: ['#4a5234', '#5f6a40', '#77834f', '#929d66', '#b1b987'], neige: ['#7a7a52', '#929266', '#aaa97c', '#c1bf96', '#d6d4b2'],
      terre: ['#4a3f30', '#5f5240', '#776852', '#8f8068', '#a99a82'], falaise: ['#3a3a32', '#4c4c42', '#605f53', '#767466', '#8e8b7c'],
      berge: ['#55554a', '#6d6d60', '#878778', '#a3a394'], eau: ['#3e4c50', '#4c5c60', '#5d6f72', '#768a8c', '#a3b4b3'] },
    trebie: { sol: 'herbe', haut: 'neige', eau: 'eau', brins: [0.25, 3], amb: 0.95, vig: 0.58, grade: [0.94, 0.99, 1.06, 0, 2, 8],
      herbe: ['#3a4434', '#4e5a45', '#66725a', '#808b72', '#a0a892'], neige: ['#8d9fab', '#aebfc9', '#cbd8df', '#e2eaee', '#f5f8fa'],
      terre: ['#3a3128', '#51453a', '#6a5c4e', '#837565', '#9e917f'], falaise: ['#262a31', '#363b44', '#4a5059', '#5f666f', '#787f89'],
      berge: ['#4a4a44', '#64655d', '#808279', '#a2a59b'], eau: ['#16232c', '#1f3240', '#2c4556', '#47677a', '#8aa6b6'] },
    seine: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.5, 4], amb: 0.92, vig: 0.6, grade: [1.04, 0.99, 0.93, 5, 2, 0],
      herbe: ['#2f3320', '#444a2c', '#5e6338', '#7a7d48', '#9a9a60'], neige: ['#3e3424', '#524430', '#66573c', '#7c6c4c', '#94835e'],
      terre: ['#33271c', '#4a3a29', '#614e38', '#7a654b', '#947f62'], falaise: ['#2a2620', '#3c372e', '#504a3e', '#686052', '#827a68'],
      berge: ['#2e2518', '#423624', '#584a33', '#6e5e44'], eau: ['#141c20', '#1c2a30', '#283a40', '#3e5458', '#6e8484'] },
    abbaye: { sol: 'pierre', haut: 'herbe', eau: 'eau', brins: [0.3, 3], amb: 0.72, vig: 0.66, grade: [0.98, 0.95, 1.08, 4, 0, 8],
      herbe: ['#3a3834', '#4a4842', '#5c5a52', '#706d64', '#8a867a', '#a29e90'], neige: ['#2a3624', '#3a4a30', '#4e623e', '#667c50', '#829868'],
      terre: ['#2e2a24', '#403a31', '#544c40', '#6a6050', '#827864'], falaise: ['#24222a', '#34313a', '#47444c', '#5d5a62', '#77747a'],
      haut: ['#23301f', '#30402a', '#405436', '#526a44', '#6a8456'], berge: ['#26231e', '#36322a', '#484238', '#5c5548'],
      eau: ['#0c1014', '#141c22', '#1e2a32', '#30424c', '#56707a'] },
    petitpont: { sol: 'herbe', haut: 'neige', eau: 'eau', brins: [0.25, 3], amb: 0.9, vig: 0.6, grade: [0.96, 0.98, 1.03, 2, 3, 6],
      herbe: ['#3a3a30', '#4e4c3e', '#666250', '#807a64', '#9c967e'], neige: ['#8f969a', '#aab0b2', '#c4c9ca', '#dadedd', '#eceeed'],
      terre: ['#3a3026', '#504336', '#685948', '#82725e', '#9c8c76'], falaise: ['#2a2c30', '#3a3d42', '#4e5258', '#64686e', '#7e8288'],
      berge: ['#4a4234', '#625948', '#7c725e', '#968c76'], eau: ['#2a2418', '#3a3222', '#4c432e', '#665a40', '#8c8064'] },
    cite: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.4, 4], amb: 1, vig: 0.5, grade: [1.04, 1.0, 0.94, 8, 6, 2],
      herbe: ['#3e4628', '#525c32', '#6a743e', '#848e50', '#a2aa6c'], neige: ['#5a5a3a', '#72724a', '#8c8c5e', '#a6a476', '#c0be94'],
      terre: ['#4a3c2c', '#5f4f3b', '#77654d', '#907d63', '#aa977c'], falaise: ['#4a4236', '#5e5546', '#746a58', '#8c826e', '#a69c86'],
      berge: ['#4e4434', '#665a46', '#80735c', '#9a8d74'], eau: ['#1e2c34', '#283a44', '#344a56', '#4e6a76', '#7e9aa4'] },
    loire: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.55, 4], amb: 1.02, vig: 0.45, grade: [1.0, 1.03, 0.97, 2, 6, 4],
      herbe: ['#38502a', '#4a6834', '#5e8240', '#7a9c52', '#9cb86c'], neige: ['#4a5a30', '#5e723c', '#768c4a', '#90a65e', '#aec07a'],
      terre: ['#4a3c2a', '#605038', '#786648', '#927e5c', '#ac9874'], falaise: ['#4a4436', '#5e5846', '#746c58', '#8c846e', '#a69e88'],
      berge: ['#5a5038', '#74684a', '#8e8260', '#a89c7a'], eau: ['#1a3448', '#22445c', '#305a74', '#4a7a94', '#86aec4'] },
    bastille: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.3, 3], amb: 0.9, vig: 0.6, grade: [1.02, 0.98, 0.94, 4, 2, 0],
      herbe: ['#3a3624', '#4e4a2e', '#646038', '#7c7646', '#968e5a'], neige: ['#3e3424', '#524430', '#66573c', '#7c6c4c', '#94835e'],
      terre: ['#3a2c1e', '#4e3c2a', '#645038', '#7c664a', '#967e60'], falaise: ['#3a3228', '#4c4436', '#625846', '#7a6e5a', '#948870'],
      berge: ['#3e3222', '#54462e', '#6a5a3c', '#82704e'], eau: ['#1e2620', '#28342c', '#36463a', '#4e6050', '#7a8c78'] },
    augustins: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.3, 3], amb: 1.04, vig: 0.42, grade: [1.04, 1.01, 0.94, 8, 5, 0],
      herbe: ['#4e5230', '#646a3c', '#7c844a', '#96a05e', '#b2ba7a'], neige: ['#8a7a54', '#a6946a', '#c0ae82', '#d6c69c', '#e8dcb8'],
      terre: ['#6a583a', '#84704c', '#9e8a62', '#b8a47c', '#d0be96'], falaise: ['#5a4e38', '#706448', '#887c5c', '#a29674', '#bcb08e'],
      berge: ['#9a8a62', '#b4a47a', '#cabc94', '#ddd2ae'], eau: ['#1e3a4a', '#284c5e', '#346276', '#4e7e92', '#8ab0c0'] },
    tourelles: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.35, 4], amb: 0.86, vig: 0.66, grade: [1.08, 0.97, 0.88, 10, 3, 0],
      herbe: ['#38361e', '#4c4a28', '#626032', '#7c783e', '#989250'], neige: ['#5a4a32', '#705c3e', '#88704c', '#a0885e', '#b8a074'],
      terre: ['#3e2e20', '#54402c', '#6c543a', '#866c4c', '#a08662'], falaise: ['#3e342a', '#524638', '#685a48', '#80725c', '#9a8c74'],
      berge: ['#4a3c2a', '#625038', '#7a6648', '#947e5c'], eau: ['#1a2228', '#223038', '#2e4048', '#465c64', '#7a8c90'] },
    caures: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.1, 2], amb: 0.84, vig: 0.66, grade: [1.0, 0.97, 0.9, 4, 2, 0],
      herbe: ['#4a4a36', '#5a5840', '#6c684c', '#7e785a', '#928a6a'], neige: ['#3e3428', '#4e4232', '#60523e', '#74644c', '#8a785c'],
      terre: ['#3e3428', '#4e4232', '#60523e', '#74644c', '#8a785c'], falaise: ['#4a4236', '#5c5244', '#6e6454', '#827866', '#968c7a'],
      berge: ['#4a3e30', '#5e503e', '#72644e', '#887a62'], eau: ['#2a2a22', '#36362c', '#444438', '#5a5a4c', '#7a7a68'] },
    douaumont: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.05, 2], amb: 0.8, vig: 0.7, grade: [1.0, 0.96, 0.9, 4, 1, 0],
      herbe: ['#3e3428', '#4e4232', '#60523e', '#74644c', '#8a785c'], neige: ['#3e3428', '#4e4232', '#60523e', '#74644c', '#8a785c'],
      terre: ['#3a3024', '#4a3e2e', '#5c4e3a', '#6e5e48', '#827058'], falaise: ['#5a5a52', '#6e6e64', '#828278', '#98988e', '#aeaea4'],
      berge: ['#40362a', '#52463a', '#665a4a', '#7c6e5c'], eau: ['#2c2a22', '#38362c', '#46443a', '#5c5a4e', '#7c7a6c'] },
    voie: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.15, 2], amb: 0.62, vig: 0.72, grade: [0.88, 0.94, 1.1, 0, 2, 12],
      herbe: ['#3a4038', '#4a5046', '#5a6256', '#6c7466', '#808878'], neige: ['#3e3428', '#4e4232', '#60523e', '#74644c', '#8a785c'],
      terre: ['#4a4640', '#5c5852', '#6e6a62', '#827e74', '#969288'], falaise: ['#3e4046', '#50525a', '#62646c', '#767880', '#8a8c94'],
      berge: ['#444238', '#56544a', '#6a685c', '#807e70'], eau: ['#18202a', '#202a36', '#2a3644', '#3e4c5c', '#5e6e80'] },
    morthomme: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.05, 2], amb: 0.92, vig: 0.6, grade: [1.06, 0.98, 0.88, 8, 3, 0],
      herbe: ['#5a4e3a', '#6c5e46', '#806e54', '#948064', '#aa9476'], neige: ['#3e3428', '#4e4232', '#60523e', '#74644c', '#8a785c'],
      terre: ['#3e3428', '#4e4232', '#60523e', '#74644c', '#8a785c'], falaise: ['#5a5040', '#6e6250', '#827662', '#988a74', '#ae9e88'],
      berge: ['#4e4230', '#625440', '#786852', '#8e7e66'], eau: ['#2e2a22', '#3a362c', '#48443a', '#5e5a4e', '#7e7a6c'] },
    megapole: { sol: 'metal', haut: 'pierre', eau: 'eau', brins: [0, 0], amb: 0.66, vig: 0.66, grade: [0.94, 0.9, 1.12, 6, 0, 14],
      herbe: ['#1e2230', '#2c3244', '#3c4458', '#525c74', '#7a86a0'], neige: ['#242a3a', '#343c50', '#465068', '#5e6a84', '#8492ae'],
      terre: ['#242a3a', '#343c50', '#465068', '#5e6a84', '#8492ae'], falaise: ['#1a1e2a', '#262c3c', '#343c50', '#465068', '#5e6a84'],
      berge: ['#2c3244', '#3c4458', '#525c74', '#6a7690'], eau: ['#100a20', '#1a1034', '#2a1a50', '#4a2a7a', '#8a5ac8'] },
    usine: { sol: 'metal', haut: 'pierre', eau: 'eau', brins: [0, 0], amb: 0.78, vig: 0.62, grade: [1.08, 0.98, 0.86, 10, 4, 0],
      herbe: ['#2a2622', '#3a3430', '#4e4640', '#665c54', '#8a7e72'], neige: ['#3a3430', '#4e4640', '#665c54', '#807468', '#a09284'],
      terre: ['#3a3430', '#4e4640', '#665c54', '#807468', '#a09284'], falaise: ['#2a2420', '#3a322c', '#4e443c', '#665a50', '#827468'],
      berge: ['#4e4640', '#665c54', '#807468', '#9a8e80'], eau: ['#3a1a08', '#5a2a0a', '#8a4210', '#c86a1a', '#ffb04a'] },
    spatioport: { sol: 'metal', haut: 'pierre', eau: 'eau', brins: [0, 0], amb: 0.92, vig: 0.5, grade: [0.98, 1.0, 1.06, 2, 4, 8],
      herbe: ['#3a404a', '#4e5662', '#66707e', '#808a9a', '#a6b0be'], neige: ['#4a525e', '#5e6876', '#76808e', '#909aa8', '#b4bcc8'],
      terre: ['#4a525e', '#5e6876', '#76808e', '#909aa8', '#b4bcc8'], falaise: ['#363c46', '#48505c', '#5c6672', '#747e8c', '#909aa8'],
      berge: ['#5e6876', '#76808e', '#909aa8', '#aab4c0'], eau: ['#0a2a3a', '#103a52', '#18506e', '#2a7096', '#5aa8d0'] },
    station: { sol: 'metal', haut: 'pierre', eau: 'eau', brins: [0, 0], amb: 0.72, vig: 0.7, grade: [0.92, 0.96, 1.14, 0, 4, 14],
      herbe: ['#262c38', '#363e4e', '#4a5466', '#646e82', '#8e98ac'], neige: ['#2e3644', '#404a5a', '#566072', '#707a8e', '#98a2b6'],
      terre: ['#2e3644', '#404a5a', '#566072', '#707a8e', '#98a2b6'], falaise: ['#1e2430', '#2a3240', '#3a4252', '#4e5868', '#687284'],
      berge: ['#363e4e', '#4a5466', '#646e82', '#7e889c'], eau: ['#000004', '#02040c', '#060a18', '#0e1428', '#1e2840'] },
    sword: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.25, 3], amb: 0.98, vig: 0.48, grade: [0.98, 1.0, 1.04, 2, 4, 8],
      herbe: ['#6a6450', '#827c64', '#9c967c', '#b6b096', '#d0caae'], neige: ['#8a826a', '#a29a80', '#bab298', '#d2cab0', '#e6dec6'],
      terre: ['#7a7260', '#928a76', '#aaa28c', '#c2baa2', '#d8d0b8'], falaise: ['#6a6656', '#807c6a', '#989480', '#b0ac98', '#c8c4b0'],
      berge: ['#a49c84', '#bab29a', '#cec8b0', '#e0dac6'], eau: ['#2a3c46', '#344a56', '#405a68', '#5a7682', '#8aa4ae'] },
    casino: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.15, 2], amb: 0.9, vig: 0.58, grade: [0.98, 0.98, 1.0, 2, 2, 4],
      herbe: ['#5a5a4c', '#6e6e5e', '#848472', '#9a9a88', '#b2b2a0'], neige: ['#5a5852', '#706e66', '#88867c', '#a09e94', '#b8b6ac'],
      terre: ['#5a564c', '#706c60', '#888476', '#a09c8e', '#b8b4a6'], falaise: ['#6a6a66', '#80807c', '#989894', '#b0b0ac', '#c8c8c4'],
      berge: ['#6e6a5e', '#868274', '#9e9a8c', '#b6b2a4'], eau: ['#2a343a', '#344048', '#405058', '#5a6a72', '#8a9aa0'] },
    pegasus: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.35, 4], amb: 1.02, vig: 0.44, grade: [1.0, 1.02, 0.98, 4, 6, 2],
      herbe: ['#3e5230', '#4e663c', '#627c4a', '#78945c', '#92ae74'], neige: ['#6a6a4e', '#828262', '#9a9a78', '#b2b290', '#cacaa8'],
      terre: ['#5a503c', '#70644c', '#887a5e', '#a09272', '#b8aa8a'], falaise: ['#545a48', '#6a705c', '#828872', '#9aa08a', '#b2b8a2'],
      berge: ['#5e5a44', '#767056', '#8e886c', '#a6a084'], eau: ['#2a4448', '#325258', '#3e6468', '#58808a', '#8aaeb4'] },
    bocage: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.4, 4], amb: 1.0, vig: 0.5, grade: [1.02, 1.02, 0.94, 6, 6, 0],
      herbe: ['#34482a', '#445c34', '#567240', '#6c8a50', '#86a464'], neige: ['#5e5a3e', '#767250', '#8e8a64', '#a6a27a', '#beba92'],
      terre: ['#4e4430', '#645840', '#7a6c50', '#928464', '#aa9c7a'], falaise: ['#3e4a30', '#4e5c3c', '#62704c', '#78865e', '#909e74'],
      berge: ['#4e4a34', '#646046', '#7c7858', '#94906e'], eau: ['#26363a', '#2e4248', '#3a5258', '#526e74', '#82a0a4'] },
    bivouac: { sol: 'herbe', haut: 'neige', eau: 'eau', brins: [0.15, 2], amb: 0.74, vig: 0.68, grade: [0.94, 0.96, 1.08, 0, 2, 10],
      herbe: ['#8a96a2', '#a6b2bc', '#c2ccd4', '#dce4ea', '#f2f6f8'], neige: ['#8a96a2', '#a6b2bc', '#c2ccd4', '#dce4ea', '#f2f6f8'],
      terre: ['#4a4440', '#605a54', '#78706a', '#928a82', '#aca49c'], falaise: ['#4a4e54', '#5e626a', '#767a82', '#90949c', '#aaaeb6'],
      berge: ['#6a6e74', '#868a90', '#a2a6ac', '#bec2c8'], eau: ['#1a2a3a', '#22364a', '#2e465c', '#4a6276', '#7a92a4'] },
    sokolnitz: { sol: 'herbe', haut: 'neige', eau: 'eau', brins: [0.2, 2], amb: 0.86, vig: 0.6, grade: [0.98, 0.99, 1.03, 2, 3, 6],
      herbe: ['#8a96a2', '#a6b2bc', '#c2ccd4', '#dce4ea', '#f2f6f8'], neige: ['#8a96a2', '#a6b2bc', '#c2ccd4', '#dce4ea', '#f2f6f8'],
      terre: ['#5a504a', '#706660', '#887e76', '#a2988e', '#bcb2a8'], falaise: ['#545860', '#686c74', '#80848c', '#9a9ea6', '#b4b8c0'],
      berge: ['#76787c', '#909296', '#aaacb0', '#c4c6ca'], eau: ['#22323e', '#2c4050', '#3a5264', '#566e80', '#8aa0b0'] },
    pratzen: { sol: 'herbe', haut: 'neige', eau: 'eau', brins: [0.25, 3], amb: 1.08, vig: 0.4, grade: [1.04, 1.01, 0.97, 8, 6, 2],
      herbe: ['#9aa29a', '#b6bcb2', '#d0d4ca', '#e6e8e0', '#fafaf4'], neige: ['#9aa29a', '#b6bcb2', '#d0d4ca', '#e6e8e0', '#fafaf4'],
      terre: ['#6a5e50', '#827462', '#9c8c78', '#b4a690', '#ccc0aa'], falaise: ['#686c70', '#7e8286', '#989ca0', '#b2b6ba', '#cccfd2'],
      berge: ['#868a8c', '#a0a4a6', '#babec0', '#d4d6d8'], eau: ['#2a4656', '#36586a', '#466e82', '#6a90a2', '#a6c4d2'] },
    etangs: { sol: 'herbe', haut: 'neige', eau: 'eau', brins: [0.15, 2], amb: 0.92, vig: 0.56, grade: [0.96, 1.0, 1.08, 0, 4, 10],
      herbe: ['#8a96a2', '#a6b2bc', '#c2ccd4', '#dce4ea', '#f2f6f8'], neige: ['#8a96a2', '#a6b2bc', '#c2ccd4', '#dce4ea', '#f2f6f8'],
      terre: ['#4e4a48', '#64605c', '#7c7872', '#96928a', '#b0aca4'], falaise: ['#4e5660', '#626a74', '#7a828c', '#949ca6', '#aeb6c0'],
      berge: ['#8a9aa6', '#a2b2bc', '#bccad2', '#d6e2e8'], eau: ['#6a8aa0', '#80a0b4', '#9ab6c8', '#bcd2de', '#e2eef4'] },
    re: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.3, 3], amb: 1.06, vig: 0.4, grade: [1.02, 1.02, 1.0, 6, 6, 6],
      herbe: ['#6a6646', '#847e56', '#a09a6c', '#bcb688', '#d8d2a8'], neige: ['#8a7e5e', '#a49874', '#bcb08c', '#d2c8a6', '#e6dec2'],
      terre: ['#7a6a4c', '#94845e', '#ae9e76', '#c6b890', '#dcd0ac'], falaise: ['#6a6250', '#827a66', '#9c947e', '#b6ae98', '#d0c8b2'],
      berge: ['#b0a27e', '#c6b894', '#dacfae', '#ece4ca'], eau: ['#1e3e52', '#285068', '#346880', '#4e889e', '#8ab8c8'] },
    saintmartin: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.25, 3], amb: 0.92, vig: 0.58, grade: [1.0, 0.98, 0.94, 4, 2, 0],
      herbe: ['#3e3e2a', '#525236', '#6a6844', '#828054', '#9e9a6c'], neige: ['#4a4030', '#5e523e', '#74664e', '#8c7e62', '#a69878'],
      terre: ['#3e3224', '#544432', '#6a5842', '#846e56', '#9e886e'], falaise: ['#4a4438', '#5e584a', '#746e5e', '#8c8676', '#a6a090'],
      berge: ['#4e4434', '#665a46', '#80745c', '#9a8e74'], eau: ['#1e2c32', '#283a42', '#344a54', '#4e666e', '#7e969c'] },
    marais: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.3, 3], amb: 1.06, vig: 0.42, grade: [1.0, 1.02, 1.04, 4, 6, 8],
      herbe: ['#4a5640', '#5e6c4e', '#768660', '#90a076', '#acba92'], neige: ['#7a7866', '#94927e', '#aeac98', '#c8c6b4', '#e2e0d2'],
      terre: ['#5a5244', '#726856', '#8c826e', '#a69c88', '#c0b8a4'], falaise: ['#5a5852', '#706e66', '#8a887e', '#a4a298', '#bebcb2'],
      berge: ['#7a7464', '#948e7c', '#aea896', '#c8c2b2'], eau: ['#3a5a6a', '#4a6e7e', '#5e8696', '#7ea4b2', '#b4d0da'] },
    digue: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.2, 3], amb: 0.86, vig: 0.62, grade: [0.94, 0.98, 1.04, 0, 3, 8],
      herbe: ['#3a4036', '#4a5244', '#5e6856', '#76806c', '#929c88'], neige: ['#5a5c56', '#72746c', '#8a8c84', '#a4a69e', '#bec0b8'],
      terre: ['#4a4640', '#605a52', '#787268', '#928c80', '#aca69a'], falaise: ['#46484a', '#5a5c5e', '#707274', '#8a8c8e', '#a4a6a8'],
      berge: ['#5e5c56', '#76746c', '#8e8c84', '#a8a69e'], eau: ['#1a2a34', '#223644', '#2e4656', '#486270', '#7a949e'] },
    lombardie: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.4, 4], amb: 1.04, vig: 0.42, grade: [1.06, 1.02, 0.9, 10, 6, 0],
      herbe: ['#5a5228', '#766c34', '#928642', '#b0a256', '#cabe74'], neige: ['#6a5a30', '#84723e', '#9e8a50', '#b8a466', '#d0be82'],
      terre: ['#5a4630', '#74603e', '#8e7850', '#a89266', '#c2ac80'], falaise: ['#5a4e38', '#706448', '#887c5c', '#a29674', '#bcb08e'],
      berge: ['#6a5a3c', '#84744e', '#9e8e64', '#b8a87e'], eau: ['#1e3a44', '#284c56', '#34626c', '#4e7e88', '#8ab0b4'] },
    marignan: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.35, 4], amb: 0.98, vig: 0.5, grade: [1.04, 1.0, 0.92, 8, 4, 0],
      herbe: ['#4a4a26', '#62622e', '#7c7a3a', '#96924c', '#b2ac66'], neige: ['#5a4c30', '#72623e', '#8a784e', '#a29062', '#bca87a'],
      terre: ['#4e3e2a', '#665238', '#7e684a', '#98805e', '#b09a76'], falaise: ['#4e4636', '#645a46', '#7a705a', '#948a72', '#aea48c'],
      berge: ['#5a4c34', '#726446', '#8c7c5a', '#a69672'], eau: ['#22343a', '#2c444a', '#3a585e', '#56747a', '#8aa4a6'] },
    nuit: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.3, 3], amb: 0.62, vig: 0.75, grade: [0.78, 0.9, 1.2, 0, 4, 16],
      herbe: ['#2a3426', '#36442e', '#465838', '#5a6e46', '#768a5c'], neige: ['#3a3a30', '#4a4a3c', '#5e5e4a', '#74745c', '#8e8e74'],
      terre: ['#3a3226', '#4a4032', '#5e5240', '#746652', '#8e8068'], falaise: ['#363a40', '#464a52', '#585e66', '#6e747c', '#8a9098'],
      berge: ['#3e3a30', '#504a3e', '#645e4e', '#7a7462'], eau: ['#121c2a', '#1a2838', '#24384c', '#3a5268', '#7090aa'] },
    zivido: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.4, 4], amb: 0.94, vig: 0.52, grade: [1.08, 0.98, 0.96, 12, 4, 6],
      herbe: ['#3e4a2c', '#526034', '#687a42', '#829454', '#a2b06e'], neige: ['#5a5040', '#72664e', '#8a7e62', '#a49878', '#beb292'],
      terre: ['#4a3c30', '#62503e', '#7a6650', '#947e66', '#ae987e'], falaise: ['#4a4442', '#5e5854', '#746e68', '#8c8680', '#a6a09a'],
      berge: ['#5a5040', '#726650', '#8a7e66', '#a4987e'], eau: ['#2a3442', '#364456', '#46586c', '#647a8c', '#9aaebc'] },
    nemeton: { sol: 'herbe', haut: 'herbe', eau: 'eau', brins: [0.45, 4], amb: 0.82, vig: 0.68, grade: [0.94, 1.02, 0.98, 0, 4, 3],
      herbe: ['#16251a', '#213624', '#2f4a2f', '#41613b', '#5f7f4e'], neige: ['#2c3a26', '#3c4f31', '#51683f', '#6a8450', '#8aa068'],
      terre: ['#2a241b', '#3b3226', '#4e4333', '#635643', '#7b6d57'], falaise: ['#1f2420', '#2d332d', '#3f4740', '#555e55', '#6f786d'],
      berge: ['#221f17', '#332e22', '#463f2f', '#5a513d'], eau: ['#0a1412', '#10201c', '#183028', '#284a3d', '#4f7a66'] },
  };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  for (const [k, r] of Object.entries(RAMPES)) {
    const R = {};
    for (const n of ['herbe', 'neige', 'terre', 'falaise', 'berge', 'glace', 'eau', 'haut']) if (Array.isArray(r[n])) R[n] = r[n].map(rgb);
    if (!R.haut) R.haut = R[r.haut === 'herbe' ? 'herbe' : 'neige'];
    if (!R.glace) R.glace = R.herbe;
    Object.assign(THEMES[k], { R, sol: r.sol, solHaut: Array.isArray(r.haut) ? 'pierre' : r.haut, eau: r.eau, brins: r.brins, amb: r.amb, vig: r.vig, grade: r.grade });
  }
  // La lumière du jour qui bouge : ombres de nuages qui glissent, ou taches de soleil sous les feuilles ;
  // des rayons de soleil obliques dans les bois et la brume. (nuage, feuilles : force de l'ombre ; rayons : couleur, force.)
  const AMBIANCE = {
    vallee: { nuage: 0.15, rayons: ['230,240,255', 0.05] },
    fleuve: { nuage: 0.14, rayons: ['230,240,255', 0.05] },
    steppe: { nuage: 0.2, rayons: ['255,214,150', 0.07] },
    foret: { nuage: 0.06, feuilles: 0.34, rayons: ['255,214,140', 0.13] },
    nemeton: { feuilles: 0.4, rayons: ['200,255,190', 0.12] },
    trebie: { nuage: 0.12 },
    trasimene: { nuage: 0.07, rayons: ['255,248,226', 0.12] },
    seine: { nuage: 0.16, rayons: ['255,170,100', 0.08] },
    abbaye: { nuage: 0.1 },
    petitpont: { nuage: 0.14 },
    cite: { nuage: 0.12, rayons: ['255,240,210', 0.1] },
    loire: { nuage: 0.1, rayons: ['255,246,220', 0.12] },
    bastille: { nuage: 0.18 },
    augustins: { nuage: 0.08, rayons: ['255,240,200', 0.11] },
    tourelles: { nuage: 0.16, rayons: ['255,150,80', 0.09] },
    lombardie: { nuage: 0.08, rayons: ['255,236,180', 0.13] },
    re: { nuage: 0.12, rayons: ['255,250,235', 0.1] },
    megapole: { nuage: 0.06 }, usine: { nuage: 0.14, rayons: ['255,180,90', 0.1] }, spatioport: { nuage: 0.08, rayons: ['220,235,255', 0.08] }, station: {},
    sword: { nuage: 0.2, rayons: ['240,246,255', 0.08] }, casino: { nuage: 0.24 }, pegasus: { nuage: 0.1, rayons: ['255,248,220', 0.12] }, bocage: { nuage: 0.08, rayons: ['255,240,190', 0.14] },
    caures: { nuage: 0.22 }, douaumont: { nuage: 0.26 }, voie: { nuage: 0.12 }, morthomme: { nuage: 0.16, rayons: ['255,210,150', 0.1] },
    bivouac: { nuage: 0.18 }, sokolnitz: { nuage: 0.22 }, pratzen: { nuage: 0.06, rayons: ['255,236,190', 0.18] }, etangs: { nuage: 0.14, rayons: ['230,240,255', 0.08] }, saintmartin: { nuage: 0.18 }, marais: { nuage: 0.1, rayons: ['240,248,255', 0.1] }, digue: { nuage: 0.2 },
    marignan: { nuage: 0.14, rayons: ['255,220,170', 0.09] },
    nuit: { nuage: 0.1, rayons: ['180,200,255', 0.08] },
    zivido: { nuage: 0.1, rayons: ['255,200,190', 0.12] },
  };
  // Deux motifs de 128 × 128 qui se raccordent sur les bords : de gros nuages doux, et des feuillages découpés.
  let TEX_NUAGE = null, TEX_FEUILLES = null;
  function texturesOmbre() {
    if (TEX_NUAGE) return;
    const n = 128, bruit = (x, y, P, g) => {
      const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const v = (i, j) => hs(((i % P) + P) % P + g, ((j % P) + P) % P + g * 3);
      return (v(ix, iy) * (1 - fx) + v(ix + 1, iy) * fx) * (1 - fy) + (v(ix, iy + 1) * (1 - fx) + v(ix + 1, iy + 1) * fx) * fy;
    };
    TEX_NUAGE = new Float32Array(n * n); TEX_FEUILLES = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const c = bruit(x / 32, y / 32, 4, 11) * 0.65 + bruit(x / 16, y / 16, 8, 17) * 0.35;
      TEX_NUAGE[y * n + x] = Math.max(0, Math.min(1, (c - 0.45) * 3.2));
      const f = bruit(x / 16, y / 16, 8, 23) * 0.65 + bruit(x / 8, y / 8, 16, 29) * 0.35;
      TEX_FEUILLES[y * n + x] = f > 0.52 ? 1 : f > 0.47 ? 0.55 : 0;
    }
  }
  let HMAX = 0; // le bord haut le plus bas du niveau : au-delà, aucune paroi
  let TAB0 = 0, TABN = 0, TABH = new Float32Array(1), TABB = new Float32Array(1);
  const tab = (T, x) => { let f = (x - TAB0) * 16; if (f <= 0) return T[0]; if (f >= TABN) return T[TABN]; const i = f | 0; f -= i; return T[i] + (T[i + 1] - T[i]) * f; };
  const bH = (x) => tab(TABH, x), bB = (x) => tab(TABB, x);
  let T = THEMES.vallee, gap0 = 0, gap1 = 0; // gap : l'ouverture du défilé au bout du niveau

  // Le Briseur d'os, d'après la planche de Tanguy (ennemis-prehistoire-2) : crâne d'aurochs aux cornes sombres, large manteau de mammouth, cicatrices claires.
  const PAL_BRISEUR = { torseNu: true, botte: '#6a4527', cuir: '#5a3a22', peau: '#b8743f', jambe: '#b8743f', fourrure: '#a89a84', pagne: '#6a4a2e', bord: '#e2d2b0', col: '#b4a68e', cheveux: '#1e1612', arme: '#8a5a32', pointe: '#efe6d0',
    peinture: '#e6b08a', rayures: true, collier: '#efe6d0', boucle: '#efe6d0', masque: '#ece0c6', cornes: '#3e2e24', loup: true, cape: 'large' };
  // L'éléphant de guerre d'Hannibal : peau gris-brun ridée, grandes oreilles, housse pourpre à palmettes et franges d'or, harnais de cuir à anneaux de bronze.
  const PAL_ELEPHANT = { corps: '#6c645a', clair: '#8a7f71', sombre: '#48413a', patte: '#5c554c', ivoire: '#f0e6cc', ivoire2: '#d4c8a8',
    housse: '#6e2450', or: '#d8a83e', harnais: '#5a3820', anneau: '#c9973a' };
  // Hannibal d'après la planche de Tanguy (graphisme/references/boss-hannibal.webp) : casque de bronze à crête pourpre,
  // cuirasse de bronze sculptée en muscles, tunique blanche bordée de pourpre, grand manteau pourpre, barbe noire, l'œil perdu, la falcata levée.
  const PAL_HANNIBAL_CHEF = { style: 'rome', sansCol: true, sandale: true, manches: true, musclee: true, casque: '#c9a04a', crete: '#6e2450', botte: '#7a4a26', cuir: '#6a4426',
    peau: '#b07a52', jambe: '#b07a52', tunique: '#ece4d4', ourlet: '#6e2450', fourrure: '#c29a46', bronze: '#e2bd62', manteau: '#6e2450', cape: 'large',
    bord: '#c9a24a', cheveux: '#17120f', barbe: '#17120f', arme: '#6b4a2c', pointe: '#dfe3e6', boucle: '#c9a24a', borgne: true };
  // Vieux-Père d'après la planche de Tanguy (graphisme/references/boss-mammouth.webp) : toison rousse en longues mèches qui pendent
  // jusqu'aux genoux, trompe gris-brun ridée, petite oreille, crâne en dôme, défenses crème recourbées, ongles clairs.
  const PAL_MAMMOUTH = { corps: '#7c4528', clair: '#a8683a', sombre: '#4e2814', patte: '#6e3a20', trompe: '#7a5e4c', ivoire: '#efe2c4', ivoire2: '#cfc0a0', ongle: '#d8c8a8' };
  const HAUTEUR = { androide: 92, sniperBot: 90, mitrailBot: 98, soudeur: 100, relais: 98, tourelle: 70, droneB: 70, droneK: 62, grillepain: 150, cloud: 140, mousse: 60, roulette: 146, choucroute: 146, feldwebel: 96, berger: 40, goliath: 40, kartoffel: 146, bretzel: 120, colosse: 96, rat: 22, vodkarov: 146, strudel: 140, grenadierR: 100, garde: 80, bouquinquant: 146, guiton: 140, portefaix: 96, dogue: 40, hans: 150, cardinal: 140, doppel: 96, enfant: 74, chat: 28, rollon: 150, talbot: 146, sigfred: 132, glacidas: 132, berserk: 96, chevalierA: 94, loup: 40, molosse: 40, cavalier: 78, sanglier: 40, briseur: 94, gesate: 94, ours: 136, mammouth: 150, hannibal: 178, druide: 124, corbeau: 62 }; // où poser la barre de vie et le « ! »
  // Le légionnaire : casque de bronze à cimier, cotte de mailles, tunique, grand bouclier ovale. La tunique et le bouclier prennent la couleur choisie au camp.
  const PAL_LEGION = { style: 'rome', sandale: true, sansCol: true, manches: true, maille: true, casque: '#c9a24a', botte: '#6b4a2c', cuir: '#5a3a22', peau: '#c98e62', jambe: '#c98e62',
    fourrure: '#8f979e', bord: '#c9a24a', tunique: '#a52a1f', cheveux: '#2a1c14', arme: '#5a3a22', pointe: '#d5dadd', peinture: null, boucle: '#c9a24a', bronze: '#c9a24a',
    bouclier: { w: 8.5, h: 15, c: '#a52a1f', bord: '#d9d4c6', umbo: '#c9a24a', dos: '#6b4528' } };
  // Le guerrier boïen et le frondeur, d'après la planche de Tanguy (graphisme/references/ennemis-gaulois-1.webp) :
  // braies à carreaux vert et ocre, manteau de laine verte, cheveux blonds et moustache ; le bouclier vert à spirales d'or et bosse de fer.
  const PAL_GAULOIS = { style: 'celte', torseNu: true, gilet: false, sansCol: true, sandale: true, botte: '#6a4a2e', cuir: '#5a3a22', peau: '#d39a6a', jambe: '#5e6a32', braies: '#5e6a32', carreaux: '#c08a2a',
    fourrure: '#4e5e34', cape: true, bord: '#d9c27a', cheveux: '#e0c47a', arme: '#6b4a2c', pointe: '#cfd3d6', peinture: null, torque: '#e0b040', moustache: true, boucle: '#c9a24a',
    bouclier: { w: 7.5, h: 13.5, c: '#4f6a2e', bord: '#8a5a32', umbo: '#b8bcc0', dos: '#6b4528', spirales: '#d9b24a' } };
  const PAL_FRONDEUR = { style: 'celte', sansCol: true, sandale: true, botte: '#6a4a2e', cuir: '#6a4426', peau: '#d39a6a', jambe: '#7a5234', braies: '#7a5234',
    fourrure: '#d8c8a6', bord: '#c8b48e', cheveux: '#7a4a24', arme: '#8a5a32', pointe: '#b9b2a4', peinture: null, boucle: '#c9a24a', bonnet: '#d6c8aa', sacoche: true };
  // Le sonneur boïen : un ancien au manteau rouge sombre, qui souffle dans une corne d'aurochs pour appeler les sangliers.
  const PAL_SONNEUR = { style: 'celte', sansCol: true, sandale: true, botte: '#6a4a2e', cuir: '#5a3a22', peau: '#c98e60', jambe: '#6a3a2a', braies: '#6a3a2a', carreaux: '#a8823a',
    fourrure: '#7a2e22', cape: true, bord: '#d9c27a', cheveux: '#cfc2a0', barbe: '#cfc2a0', moustache: true, arme: '#e8dcc0', pointe: '#c9a24a', peinture: null, torque: '#e0b040', boucle: '#c9a24a' };
  const PAL_SANGLIER = { corps: '#4a3a2e', clair: '#7a6450', sombre: '#2e241c', patte: '#3a2e24', groin: '#b88a74', defense: '#efe6cf' };
  // Le Gésate d'après la planche de Tanguy (graphisme/references/ennemis-gaulois-2.webp) : torse nu couvert de spirales bleues,
  // cheveux blonds chaulés en épis, longue moustache, gros torque d'or, pagne de laine rouille, longue épée.
  const PAL_GESATE = { style: 'celte', torseNu: true, gilet: false, sansCol: true, sandale: true, spirales: true, botte: '#7a4a26', cuir: '#5a3a22', peau: '#d9a680', jambe: '#d9a680', braies: '#9a4428',
    fourrure: '#9a4428', bord: '#d9c27a', cheveux: '#e2c886', arme: '#6b4a2c', pointe: '#cfd3d6', peinture: '#4a5aa8', courts: true, torque: '#e0b040', grosTorque: true, moustache: true, boucle: '#d9c27a' };
  // Les chats noirs de Melvil : pelage noir, museau à peine plus clair, yeux jaunes (dessinés comme un petit loup).
  const PAL_CHAT = { corps: '#1c1a20', clair: '#3c3842', patte: '#24212a' };
  const PAL_MOLOSSE = { corps: '#a2602f', clair: '#c98a56', patte: '#8a4e26', collier: true };
  // L'armée d'Hannibal. Le Numide : peau brune, cheveux noirs bouclés, tunique courte claire, javelots.
  // Le Numide et le Baléare d'après la planche de Tanguy (graphisme/references/ennemis-carthage-1.webp) :
  // le Numide en tunique de laine écrue, un faisceau de javelots et un petit bouclier rond de cuir à bosse de fer.
  const PAL_NUMIDE = { style: 'celte', sansCol: true, sandale: true, botte: '#7a4a26', cuir: '#5a3a22', peau: '#a8703f', jambe: '#a8703f', braies: '#e0d2b0',
    fourrure: '#e0d2b0', bord: '#c8b48e', cheveux: '#17120f', arme: '#b8863a', pointe: '#c9ccd0', boucle: '#b8893a', javelots: true,
    bouclier: { w: 6.2, h: 6.4, c: '#8a4a26', bord: '#6a3a1e', umbo: '#c0c4c8', dos: '#5a3a22' } };
  // Le Baléare : torse nu, bandeau, fronde de jonc.
  const PAL_BALEARE = { style: 'celte', torseNu: true, gilet: false, sansCol: true, sandale: true, botte: '#7a4a26', cuir: '#6a4426', peau: '#b8784a', jambe: '#b8784a', braies: '#6a6a42',
    fourrure: '#6a6a42', bord: '#d9c27a', cheveux: '#5a3a22', arme: '#d8c49a', pointe: '#b9b2a4', bandeau: '#d8c49a', boucle: '#b8893a', sacoche: true }; // bandeau de corde, short de laine olive, sacoche de peau
  // L'Ibère : tunique blanche bordée de pourpre, petit bouclier rond (la caetra), épée courbe (la falcata).
  // L'Ibère et le Libyen d'après la planche de Tanguy (graphisme/references/ennemis-carthage-2.webp).
  // L'Ibère : tunique écrue brodée de rouge, bonnet de laine, caetra de cuir à bosse de bronze, falcata.
  const PAL_IBERE = { style: 'celte', sansCol: true, sandale: true, botte: '#7a4a26', cuir: '#5a3a22', peau: '#b8784a', jambe: '#b8784a', braies: '#e6dcc4',
    fourrure: '#e6dcc4', bord: '#a8282a', cheveux: '#1e1612', arme: '#4a3423', pointe: '#d0d4d8', boucle: '#c9a24a', bonnet: '#b0a080',
    bouclier: { w: 6, h: 6.2, c: '#7a4422', bord: '#c9a24a', umbo: '#d9b24a', dos: '#5a3a22' } };
  // Le Libyen : tunique de lin, grand bouclier rond de bronze, longue lance.
  // Le Libyen : casque de bronze à crête rouge, cuirasse de bronze, lambrequins de cuir sur une tunique écrue, grand bouclier rond de bronze, longue lance.
  const PAL_LIBYEN = { style: 'rome', sansCol: true, sandale: true, manches: true, casque: '#c08a3a', crete: '#a52a1f', botte: '#7a4a26', cuir: '#6a4426', peau: '#a8703f', jambe: '#a8703f',
    tunique: '#e6dcc4', fourrure: '#b8843a', bord: '#c9a24a', cheveux: '#17120f', barbe: '#17120f', arme: '#b8863a', pointe: '#d0d4d8', boucle: '#c9a24a', bronze: '#d9b04a',
    bouclier: { w: 8.5, h: 9, c: '#b8892e', bord: '#d9b04a', umbo: '#d9b04a', dos: '#6b4528' } };
  const PAL_HANNIBAL = { numide: [PAL_NUMIDE, 'sagaie'], baleare: [PAL_BALEARE, 'fronde'], ibere: [PAL_IBERE, 'falcata'], libyen: [PAL_LIBYEN, 'lance'] };
  // Le Druide aux corbeaux, d'après la planche de Tanguy (graphisme/references/boss-druide.webp) : robe de laine crème, grand manteau
  // vert olive frangé, fibule d'or au triskèle, serpe d'or à la ceinture, longs cheveux blancs dans le dos, couronne de chêne,
  // bâton noueux recourbé en crosse où pend le gui, et un corbeau sur l'épaule.
  const PAL_DRUIDE = { style: 'celte', sansCol: true, sandale: true, robe: '#cbb994', botte: '#7a4a26', cuir: '#6b4426', peau: '#d2a07c', jambe: '#cbb994', braies: '#cbb994',
    fourrure: '#4c5a2c', cape: 1.5, frange: true, broche: '#d6a640', serpe: '#d6a640', corbeau: true, cheveuxLongs: true,
    bord: '#c9a24a', cheveux: '#e8e1cf', barbe: '#e8e1cf', couronne: '#4f7a3a', arme: '#8a5a2c', pointe: '#eef0e0', boucle: '#c9a24a' };
  // L'Eubage : tunique écrue et manteau vert, crâne rasé sur le devant.
  // L'Eubage d'après la même planche : jeune, imberbe, robe de laine bise à capuchon, ceinture de cuir, une touffe de gui à la hanche,
  // un encensoir de bronze plein de braises pendu à sa chaîne (c'est de là qu'il tire ses tisons).
  const PAL_EUBAGE = { style: 'celte', sansCol: true, sandale: true, robe: '#a8946e', botte: '#7a4a26', cuir: '#6b4426', peau: '#d6a37c', jambe: '#a8946e', braies: '#a8946e',
    fourrure: '#a8946e', bord: '#6b4426', cheveux: '#a8946e', capuche: true, cheveuxLongs: true, gui: true, arme: '#4a3423', pointe: '#ece5d3', peinture: null, boucle: '#c9a24a' };
  // ---------- Acte III : Michel Saint-Michel et les Danois de Sigfred ----------
  // Michel : broigne grise sur une tunique, braies et bandes molletières, casque conique à nasal, manteau et bouclier rond
  // à la couleur choisie au camp. Il frappe de taille (pal.taille), pas d'estoc comme le légionnaire.
  const PAL_FRANC = { style: 'celte', sansCol: true, taille: true, botte: '#3e2c1e', cuir: '#5a3a22', peau: '#d0a07a', jambe: '#5e5446', braies: '#5e5446',
    fourrure: '#555c66', cape: true, manteau: '#2f4a7a', bord: '#c9a24a', cheveux: '#5a3a22', moustache: true, arme: '#5a3a22', pointe: '#d5dadd', boucle: '#c9a24a',
    casque: '#9aa2a8', conique: true, bouclier: { w: 7.2, h: 7.4, c: '#2f4a7a', peint: '#e6dcc4', bord: '#5a3a22', umbo: '#c9a24a', dos: '#6b4528' } };
  // Les Danois : tuniques de laine, braies, barbes ; boucliers ronds peints en quartiers ; casques coniques de fer.
  const PAL_PILLARD = { style: 'celte', sansCol: true, botte: '#4a3424', cuir: '#4a3020', peau: '#d8a88a', jambe: '#6e6450', braies: '#6e6450', fourrure: '#4e5a6a',
    bord: '#c8b48e', cheveux: '#c9a05a', barbe: '#c9a05a', moustache: true, casque: '#7f878c', conique: true, arme: '#5a3a22', pointe: '#c9cdd0', boucle: '#8a8a8a',
    bouclier: { w: 7, h: 7.2, c: '#a8382a', peint: '#e0d2b0', bord: '#5a3a22', umbo: '#9aa0a4', dos: '#6b4528' } };
  const PAL_ARCHER = { style: 'celte', sansCol: true, botte: '#4a3424', cuir: '#4a3020', peau: '#d8a88a', jambe: '#7a6a50', braies: '#7a6a50', fourrure: '#5e6a52',
    bord: '#c8b48e', cheveux: '#7a4a24', barbe: '#7a4a24', moustache: true, bonnet: '#6a4a2c', carquois: true, arme: '#6b4a2c', pointe: '#c9cdd0', boucle: '#8a8a8a' };
  const PAL_LANCIER_D = { style: 'celte', sansCol: true, botte: '#4a3424', cuir: '#4a3020', peau: '#d0a080', jambe: '#5a5446', braies: '#5a5446', fourrure: '#4e5a36',
    bord: '#c8b48e', cheveux: '#3a2a1e', barbe: '#3a2a1e', moustache: true, casque: '#80888e', conique: true, arme: '#6b4a2c', pointe: '#d0d4d8', boucle: '#8a8a8a',
    bouclier: { w: 8.4, h: 8.6, c: '#d8b040', peint: '#2a2a2a', bord: '#5a3a22', umbo: '#9aa0a4', dos: '#6b4528' } };
  const PAL_PORTEFEU = { style: 'celte', sansCol: true, botte: '#3a2a1e', cuir: '#3a2618', peau: '#c8906a', jambe: '#3a332c', braies: '#3a332c', fourrure: '#4a4038',
    bord: '#8a7a60', cheveux: '#2a1e16', barbe: '#2a1e16', moustache: true, bourse: true, arme: '#4a3423', pointe: '#ece5d3', boucle: '#8a6a3a' };
  // Le berserk : torse nu peint de suie, une peau d'ours sur les épaules, la grande hache danoise à deux mains.
  const PAL_BERSERK = { style: 'celte', torseNu: true, gilet: false, sansCol: true, botte: '#3a2a1e', cuir: '#3a2618', peau: '#d8a07a', jambe: '#4a3e32', braies: '#4a3e32',
    fourrure: '#4e3626', cape: 'large', bord: '#2a1e16', cheveux: '#b07a3a', barbe: '#b07a3a', moustache: true, peinture: '#2a2830', rayures: true, arme: '#5a3a22', pointe: '#c9cdd0', boucle: '#8a8a8a' };
  // Rollon le Marcheur : un géant roux, tunique rouge et manteau sombre, la francisque au poing.
  const PAL_ROLLON = { style: 'celte', sansCol: true, botte: '#3a2a1e', cuir: '#4a3020', peau: '#e0aa86', jambe: '#4a4438', braies: '#4a4438', fourrure: '#7a2a24',
    cape: 'large', manteau: '#3a3a52', bord: '#c9a24a', cheveux: '#c46a2a', barbe: '#c46a2a', moustache: true, torque: '#d9b24a', arme: '#5a3a22', pointe: '#c9cdd0', boucle: '#c9a24a' };
  // Sigfred, roi de mer : casque de fer, tunique bleu nuit bordée d'or, grand manteau rouge, barbe blonde tressée, bouclier noir et rouge.
  const PAL_SIGFRED = { style: 'celte', sansCol: true, botte: '#2e2218', cuir: '#3a2618', peau: '#dcae8c', jambe: '#3a3a40', braies: '#3a3a40', fourrure: '#22304e',
    cape: 'large', manteau: '#7a1a1a', bord: '#d9b24a', cheveux: '#e0cc98', barbe: '#e0cc98', moustache: true, torque: '#d9b24a', casque: '#b0b6ba', conique: true,
    arme: '#5a3a22', pointe: '#d8dce0', boucle: '#d9b24a', bouclier: { w: 8.4, h: 8.6, c: '#1e1c1e', peint: '#b0281e', bord: '#d9b24a', umbo: '#d9b24a', dos: '#5a3a22' } };
  // ---------- Acte IV : Messire Sylvain Mollépée et les Anglais devant Orléans (1429) ----------
  // Sylvain : armure de plates d'acier poli, bassinet, et par-dessus un tabard à la couleur choisie au camp.
  const PAL_MOYEN = { style: 'celte', sansCol: true, taille: true, botte: '#7d858c', cuir: '#4a3020', peau: '#d6a47c', jambe: '#9aa3aa', braies: '#9aa3aa',
    fourrure: '#2f4a7a', cape: true, manteau: '#2f4a7a', bord: '#e6dcc4', cheveux: '#6a4426', moustache: true, arme: '#4a3020', pointe: '#e2e6ea', boucle: '#c9a24a',
    casque: '#b4bcc2', bassinet: true };
  // Les Anglais : le tabard blanc à croix rouge de saint Georges, des bassinets d'acier, des jaques matelassées.
  const ANG = { croixRouge: true, style: 'celte', sansCol: true, botte: '#4a3424', cuir: '#4a3020', peau: '#e0b494', jambe: '#6e665a', braies: '#6e665a', fourrure: '#e8e2d4',
    bord: '#b8241e', cheveux: '#8a5a2c', moustache: false, arme: '#5a3a22', pointe: '#d0d4d8', boucle: '#8a8a8a' };
  const PAL_COUTILIER = Object.assign({}, ANG, { casque: '#9aa2a8', bassinet: true, barbe: null,
    bouclier: { w: 6, h: 6.2, c: '#e8e2d4', peint: '#b8241e', bord: '#8a8a8a', umbo: '#9aa0a4', dos: '#6b4528' } });
  const PAL_LONGBOW = Object.assign({}, ANG, { fourrure: '#c8bfa8', bonnet: '#b8241e', carquois: true, jambe: '#7a6a50', braies: '#7a6a50', cheveux: '#c9a05a' });
  const PAL_VOUGIER = Object.assign({}, ANG, { casque: '#8a9298', bassinet: true, fourrure: '#ddd6c4', jambe: '#5a5446', braies: '#5a5446' });
  const PAL_CANONNIER = Object.assign({}, ANG, { fourrure: '#5a4a3a', bord: '#b8241e', bonnet: '#3a332c', bourse: true, cheveux: '#2a1e16', barbe: '#2a1e16', moustache: true, peau: '#c8906a' });
  const PAL_CHEVALIER_A = Object.assign({}, ANG, { casque: '#c0c6ca', bassinet: true, visiere: true, botte: '#8a9298', jambe: '#a8b0b6', braies: '#a8b0b6', cape: 'large', manteau: '#e8e2d4' });
  // Talbot : grande armure, tabard écartelé rouge et or aux lions, plumet sur le bassinet.
  const PAL_TALBOT = Object.assign({}, ANG, { croixRouge: false, casque: '#cfd5d8', bassinet: true, botte: '#8a9298', jambe: '#b0b8be', braies: '#b0b8be', fourrure: '#a8201a', bord: '#e0b84a',
    cape: 'large', manteau: '#1e2a52', barbe: '#d8d0c0', moustache: true, cheveux: '#d8d0c0', torque: '#e0b84a' });
  // Archi-Brune de Sainte Bertil : armure noircie, tabard blanc à croix rouge, grand manteau rouge, bouclier à croix ;
  // tête nue, ses longs cheveux bruns sur les épaules.
  const PAL_GLACIDAS = Object.assign({}, ANG, { casque: null, bassinet: false, visiere: false, cheveuxLongs: true, cheveux: '#4a2a18', peau: '#e8bc9c', botte: '#5e666c', jambe: '#7a8288', braies: '#7a8288', fourrure: '#e8e2d4', bord: '#b8241e',
    cape: 'large', manteau: '#8a1a16', bouclier: { w: 8.2, h: 8.6, c: '#e8e2d4', peint: '#b8241e', bord: '#5e666c', umbo: '#9aa0a4', dos: '#5a3a22' } });
  // ---------- Acte V : Emmeline Tire-à-Gauche et les Suisses à Marignan (1515) ----------
  // Emmeline : un pourpoint à la couleur choisie au camp, de longs cheveux auburn, une toque noire à plume blanche, des bottes hautes.
  const PAL_RENAIS = { style: 'celte', sansCol: true, taille: true, botte: '#3e2a1c', cuir: '#4a3020', peau: '#ecc4a4', jambe: '#34323c', braies: '#34323c',
    fourrure: '#2f4a7a', bord: '#e6dcc4', cheveux: '#8a3e1e', cheveuxLongs: true, moustache: false, arme: '#5a3a22', pointe: '#e2e6ea', boucle: '#c9a24a',
    beret: '#1e1e24', plume: '#f2ede0' };
  // Les Suisses : pourpoints rayés aux couleurs de leur canton, la croix blanche cousue sur la poitrine, la toque à plume.
  const SUI = { croix: '#f2ede0', style: 'celte', sansCol: true, botte: '#3a2a1e', cuir: '#4a3020', peau: '#e0b494', jambe: '#e0c04a', braies: '#e0c04a',
    fourrure: '#b8241e', bord: '#2a2420', cheveux: '#a8783c', moustache: true, arme: '#5a3a22', pointe: '#d0d4d8', boucle: '#8a8a8a', beret: '#2a2420', plume: '#f2ede0' };
  const PAL_HALLEBARDIER = Object.assign({}, SUI, {});
  const PAL_FANTASSIN = Object.assign({}, SUI, { fourrure: '#2a2a2e', jambe: '#b8241e', braies: '#b8241e', beret: '#b8241e', plume: '#f2d040', moustache: false, barbe: '#6a4a2a' });
  const PAL_ARBALETRIER = Object.assign({}, SUI, { fourrure: '#3a5a8a', jambe: '#e8e2d4', braies: '#e8e2d4', beret: null, bonnet: '#3a5a8a', cheveux: '#c9a05a' });
  const PAL_ARQUEBUSIER = Object.assign({}, SUI, { fourrure: '#e0c04a', jambe: '#2a2a2e', braies: '#2a2a2e', beret: '#2a2a2e', plume: '#b8241e', cheveux: '#5a3a22' });
  const PAL_PIQUIER_S = Object.assign({}, SUI, { fourrure: '#b8241e', jambe: '#e8e2d4', braies: '#e8e2d4', beret: null, casque: '#a8b0b6', bassinet: true });
  const PAL_DOPPEL = Object.assign({}, SUI, { fourrure: '#2a2a2e', jambe: '#e0c04a', braies: '#e0c04a', bord: '#e0c04a', plume: '#e0c04a', barbe: '#c9a05a', cheveux: '#c9a05a' });
  const PAL_COULEUVRINIER = Object.assign({}, SUI, { croix: null, fourrure: '#5a4a3a', jambe: '#6a5a46', braies: '#6a5a46', beret: null, bonnet: '#3a332c', barbe: '#2a1e16', cheveux: '#2a1e16', bourse: true });
  const PAL_TAMBOUR = Object.assign({}, SUI, { fourrure: '#e0c04a', jambe: '#b8241e', braies: '#b8241e', plume: '#b8241e', moustache: false });
  const PAL_ENFANT = Object.assign({}, SUI, { fourrure: '#c8b890', jambe: '#8a6a4a', braies: '#8a6a4a', beret: null, moustache: false, cheveux: '#e0c070' });
  // Hans Coucou-Horloge : géant blond, pourpoint jaune et noir d'Uri, toque énorme à plumes, l'espadon à deux mains.
  const PAL_HANS = Object.assign({}, SUI, { fourrure: '#e0c04a', jambe: '#2a2a2e', braies: '#2a2a2e', bord: '#2a2a2e', barbe: '#e0c070', cheveux: '#e0c070', beret: '#2a2a2e', plume: '#f2ede0', grandePlume: true, torque: '#c9a24a' });
  // Le Cardinal Fondu : la robe rouge, la cape rouge, le chapeau rouge à larges bords, une croix d'or sur la poitrine, la crosse.
  const PAL_CARDINAL = { croix: '#e0b84a', style: 'celte', sansCol: true, sandale: true, robe: '#a8141a', botte: '#5a1a14', cuir: '#5a1a14', peau: '#e0b090', jambe: '#a8141a', braies: '#a8141a',
    fourrure: '#a8141a', cape: 1.5, manteau: '#8a1014', bord: '#f2ede0', cheveux: '#d8d0c0', barbe: '#d8d0c0', arme: '#c9a24a', pointe: '#e0b84a', boucle: '#e0b84a', beret: '#a8141a', plume: null, galero: true };
  // ---------- Acte VI : Barnabé Mèche-Courte et le siège de La Rochelle (1627-1628) ----------
  // Le mousquetaire : la casaque à la couleur choisie au camp, la croix blanche des mousquetaires du roi, le grand feutre à plume, la moustache.
  const PAL_GRAND = { croix: '#f2ede0', style: 'celte', sansCol: true, taille: true, botte: '#3a2618', cuir: '#5a3a22', peau: '#e8bc9c', jambe: '#4a3a2c', braies: '#4a3a2c',
    fourrure: '#2f4f9a', bord: '#e6dcc4', cheveux: '#3a2418', cheveuxLongs: true, moustache: true, barbe: null, arme: '#5a3a22', pointe: '#e2e6ea', boucle: '#c9a24a',
    beret: '#2a2420', plume: '#e8e2d4', feutre: true };
  // Les Anglais de Buckingham : casaques rouges, la croix de Saint-Georges sur le cœur.
  const ANG6 = { croix: null, style: 'celte', sansCol: true, botte: '#3a2a1e', cuir: '#4a3020', peau: '#e8bc9c', jambe: '#5a5048', braies: '#5a5048',
    fourrure: '#a82a22', bord: '#e8e2d4', cheveux: '#a8783c', moustache: true, arme: '#5a3a22', pointe: '#d0d4d8', boucle: '#8a8a8a' };
  const PAL_MATELOT = Object.assign({}, ANG6, { fourrure: '#e8e2d4', bord: '#3a5a8a', jambe: '#3a5a8a', braies: '#3a5a8a', bonnet: '#b8241e', moustache: false, barbe: '#6a4a2a' });
  const PAL_MOUSQUETAIRE_A = Object.assign({}, ANG6, { beret: '#2a2420', plume: '#b8241e', feutre: true });
  const PAL_PIQUIER_A = Object.assign({}, ANG6, { casque: '#a8b0b6', bassinet: true, fourrure: '#c8a878' });
  // Les Rochelais : des gens du port, en gris et brun, le col blanc des protestants.
  const PAL_PORTEFAIX = Object.assign({}, ANG6, { torseNu: false, fourrure: '#6a5a46', bord: '#e8e2d4', jambe: '#3e3a34', braies: '#3e3a34', bonnet: '#3a332c', barbe: '#2a1e16', cheveux: '#2a1e16' });
  const PAL_GRENADIER = Object.assign({}, ANG6, { fourrure: '#4a4a52', bord: '#e8e2d4', jambe: '#2a2a2e', braies: '#2a2a2e', beret: '#2a2a2e', plume: null, feutre: true, bourse: true });
  const PAL_DOGUE = { corps: '#c8b090', clair: '#e8dcc4', patte: '#a08868', collier: true };
  // Lord Bouquinquant : satin bleu pâle brodé de perles, grande fraise blanche, feutre à plumes blanches, une rapière.
  const PAL_BOUQ = Object.assign({}, ANG6, { fourrure: '#8aa8c8', bord: '#f2ede0', jambe: '#e8e2d4', braies: '#e8e2d4', cheveux: '#6a4424', cheveuxLongs: true, barbe: '#6a4424',
    beret: '#1e1e24', plume: '#f2ede0', grandePlume: true, feutre: true, torque: '#f2ede0', cape: 1.2, manteau: '#3a5a8a', taille: true });
  // Jean Guiton : maire de La Rochelle, tout en noir, le col blanc, un baudrier de cuir, une dague.
  const PAL_GUITON = Object.assign({}, ANG6, { fourrure: '#2a2a2e', bord: '#f2ede0', jambe: '#2a2a2e', braies: '#2a2a2e', cheveux: '#8a8a88', barbe: '#8a8a88', beret: '#1e1e24', plume: null, feutre: true, cape: 1.3, manteau: '#1e1e24' });
  // ---------- Acte VIII : Firmin Gratte-Boue à Verdun (1916) ----------
  // Le poilu : capote bleu horizon (ou la couleur du camp), bandes molletières, casque Adrian, musette et moustache.
  const PAL_GUERRE = { croix: null, style: 'celte', sansCol: true, botte: '#3a2e22', cuir: '#5a4a32', peau: '#e2b490', jambe: '#7f93a8', braies: '#7f93a8',
    fourrure: '#7f93a8', bord: '#5f7088', cheveux: '#3a2a1e', moustache: true, barbe: null, arme: '#5a3e26', pointe: '#d8dce0', boucle: '#a8a08a',
    shako: 'adrian', coiffe: '#6c7e90', courts: true };
  const ALL = { croix: null, style: 'celte', sansCol: true, botte: '#2a2420', cuir: '#4a3e30', peau: '#e2b494', jambe: '#6e6e5a', braies: '#6e6e5a',
    fourrure: '#76765e', bord: '#5a5a48', cheveux: '#a8783c', moustache: true, arme: '#4a3a2a', pointe: '#c8ccd0', boucle: '#8a8a7a', shako: 'stahl', coiffe: '#5c6056', courts: true };
  const PAL_FELDGRAU = Object.assign({}, ALL, {});
  const PAL_STOSS = Object.assign({}, ALL, { bourse: true, moustache: false });
  const PAL_TIREUR_A = Object.assign({}, ALL, { shako: 'pickel', coiffe: '#2a2622', fourrure: '#7a7a62' });
  const PAL_MITRAILLEUR = Object.assign({}, ALL, { barbe: '#6a4a2a' });
  const PAL_FLAMMES = Object.assign({}, ALL, { fourrure: '#5a5a4a', bourse: true });
  const PAL_GRENADIER_A = Object.assign({}, ALL, { bourse: true });
  const PAL_COLOSSE = Object.assign({}, ALL, { fourrure: '#5e6266', bord: '#3e4246', barbe: '#2a1e16' });
  const PAL_CLAIRON = Object.assign({}, ALL, { shako: 'pickel', coiffe: '#2a2622', moustache: false });
  const PAL_RAT = { corps: '#4a4440', clair: '#6e6660', patte: '#8a6a60' };
  // Le Hauptmann Kartoffel : casque à pointe, grosses moustaches en croc, capote grise, masse de tranchée.
  const PAL_KARTOFFEL = Object.assign({}, ALL, { shako: 'pickel', coiffe: '#2a2622', fourrure: '#7a7a66', bord: '#b8241e', barbe: null, cheveux: '#c9a05a', cape: 1.2, manteau: '#5e5e4e', torque: '#c9a24a' });
  // ---------- Acte IX : Raymond Pied-Mouillé en Normandie (1944) ----------
  // Le commando : battle-dress kaki, guêtres et brelage clairs, béret vert (ou la couleur choisie au camp).
  const PAL_COMMANDO = { croix: null, style: 'celte', sansCol: true, botte: '#2a2420', cuir: '#a89c70', peau: '#e2b490', jambe: '#7a7048', braies: '#7a7048',
    fourrure: '#7e744c', bord: '#5e5638', cheveux: '#3a2a1e', moustache: false, barbe: null, arme: '#4a3a2a', pointe: '#d8dce0', boucle: '#a8a08a',
    beret: '#2e5a34', courts: true };
  // Les Allemands de 1944 : vareuse feldgrau, casque d'acier.
  const ALL44 = { croix: null, style: 'celte', sansCol: true, botte: '#1e1c1a', cuir: '#2e2a24', peau: '#e2b494', jambe: '#5e6252', braies: '#5e6252',
    fourrure: '#6a6e5a', bord: '#4e5244', cheveux: '#a8783c', moustache: false, arme: '#4a3a2a', pointe: '#c8ccd0', boucle: '#8a8a7a', shako: 'stahl', coiffe: '#565a4e', courts: true };
  // Acte X, 2084. Gisèle Rétrofusée : la combinaison de la Patrouille, la queue de cheval rousse.
  const PAL_PILOTE = { croix: null, style: 'celte', sansCol: true, botte: '#e8ecf0', cuir: '#2a3442', peau: '#f0c8a8', jambe: '#2e6a9a', braies: '#2e6a9a',
    fourrure: '#2e6a9a', bord: '#e8ecf0', cheveux: '#d8542a', cheveuxLongs: true, moustache: false, barbe: null, arme: '#c8d0d8', pointe: '#8ae0ff', boucle: '#8ae0ff' };
  // Les robots : des corps de métal, un casque lisse sans visage, la visière qui brille (pal.oeil).
  const ROBOT = { croix: null, style: 'celte', sansCol: true, courts: true, botte: '#3a3e46', cuir: '#2a2e36', peau: '#b8bec8', jambe: '#8a929c', braies: '#8a929c',
    fourrure: '#dfe4ea', bord: '#3a3e46', cheveux: '#b8bec8', moustache: false, barbe: null, arme: '#e8ecf0', pointe: '#6ae0ff', boucle: '#6ae0ff', shako: 'robot', coiffe: '#e2e6ec', oeil: '#ff3a3a' };
  const PAL_ANDROIDE = Object.assign({}, ROBOT, {});
  const PAL_SNIPERBOT = Object.assign({}, ROBOT, { fourrure: '#4a5058', jambe: '#2e3238', braies: '#2e3238', coiffe: '#5a6068', peau: '#6a7078', oeil: '#5aff7a', bord: '#1e2228' });
  const PAL_MITRAILBOT = Object.assign({}, ROBOT, { fourrure: '#e0a030', jambe: '#3a3e46', braies: '#3a3e46', coiffe: '#e8b040', bord: '#2a2e36', oeil: '#ff3a3a' });
  const PAL_SOUDEUR = Object.assign({}, ROBOT, { fourrure: '#e8c020', jambe: '#2a2a2e', braies: '#2a2a2e', coiffe: '#2a2a2e', bord: '#2a2a2e', oeil: '#6ae0ff', peau: '#8a8a84' });
  const PAL_RELAIS = Object.assign({}, ROBOT, { fourrure: '#f2f4f6', jambe: '#6a7480', braies: '#6a7480', coiffe: '#f2f4f6', oeil: '#ffd03a', antenne: true });
  const PAL_LANDSER = Object.assign({}, ALL44, {});
  const PAL_TIREUR44 = Object.assign({}, ALL44, { fourrure: '#5e6a4a', bord: '#4a5638', coiffe: '#4e5a3c' });
  const PAL_MORTIER = Object.assign({}, ALL44, { bourse: true });
  const PAL_FELDWEBEL = Object.assign({}, ALL44, { fourrure: '#64685a', moustache: true, barbe: '#6a4a2a' });
  const PAL_BERGER = { corps: '#6a4a2a', clair: '#c89a62', patte: '#a87c4c', collier: true };
  // Le baron von Roulette : smoking noir, plastron blanc, nœud papillon, cheveux gominés, une chaîne de montre en or.
  const PAL_ROULETTE = Object.assign({}, ALL44, { shako: null, fourrure: '#1e1e24', bord: '#f2ede0', jambe: '#1e1e24', braies: '#1e1e24', cheveux: '#1a1614', moustache: true,
    torque: '#e0b84a', arme: '#6a4a2a' });
  // Le général Choucroute : casquette d'officier, manteau de cuir, revers rouges, grosses moustaches blanches.
  const PAL_CHOUCROUTE = Object.assign({}, ALL44, { shako: 'casquette', coiffe: '#5a5e50', fourrure: '#6a6e5c', bord: '#b8241e', cheveux: '#e8e4dc', moustache: true, barbe: null,
    cape: 1.2, manteau: '#2a2622', torque: '#e0b84a' });
  // ---------- Acte VII : Séraphin Grandcoquin à Austerlitz (1805) ----------
  // Le voltigeur : l'habit bleu de la Grande Armée (couleur du camp), le gilet et la culotte blancs, le shako à plumet jaune et vert.
  const PAL_EMPIRE = { croix: null, style: 'celte', sansCol: true, taille: true, botte: '#1e1c1c', cuir: '#e8e2d4', peau: '#ecc4a4', jambe: '#ece6d8', braies: '#ece6d8',
    fourrure: '#2a3e7a', bord: '#b8241e', cheveux: '#5a3a22', moustache: true, barbe: null, arme: '#6a4424', pointe: '#e2e6ea', boucle: '#e0b84a',
    shako: true, coiffe: '#1e1e22', plumet: '#d8c040', courts: true };
  // Les Russes : habits vert sombre ; les Autrichiens : habits blancs.
  const RUS = { croix: null, style: 'celte', sansCol: true, botte: '#1e1c1c', cuir: '#e8e2d4', peau: '#e8bc9c', jambe: '#e8e2d4', braies: '#e8e2d4',
    fourrure: '#2e4a32', bord: '#b8241e', cheveux: '#a8783c', moustache: true, arme: '#5a3a22', pointe: '#d0d4d8', boucle: '#c9a24a', shako: true, coiffe: '#1e1e22', plumet: null, courts: true };
  const PAL_FANTASSIN_R = Object.assign({}, RUS, {});
  const PAL_TIRAILLEUR = Object.assign({}, RUS, { fourrure: '#ece8dc', bord: '#b8241e', jambe: '#7a8aa0', braies: '#7a8aa0', moustache: false });
  const PAL_UHLAN = Object.assign({}, RUS, { fourrure: '#2a3a5a', bord: '#e0c04a', jambe: '#2a3a5a', braies: '#2a3a5a', shako: null, casque: '#2a3a5a', bassinet: true });
  const PAL_ARTILLEUR = Object.assign({}, RUS, { fourrure: '#3a3a36', bord: '#b8241e', jambe: '#3a3a36', braies: '#3a3a36', bourse: true });
  const PAL_GRENADIER_R = Object.assign({}, RUS, { shako: 'mitre', barbe: '#6a4a2a' });
  const PAL_COSAQUE = Object.assign({}, RUS, { fourrure: '#3a4a6a', bord: '#b8241e', jambe: '#b8241e', braies: '#b8241e', shako: null, bonnet: '#2a2420', barbe: '#2a1e16', cheveux: '#2a1e16' });
  const PAL_GARDE = Object.assign({}, RUS, { fourrure: '#ece8dc', bord: '#b8241e', jambe: '#ece8dc', braies: '#ece8dc', shako: 'mitre' });
  // L'hetman Vodkarov : caftan rouge, pantalon bleu, grand bonnet d'astrakan, moustaches immenses.
  const PAL_VODKAROV = Object.assign({}, RUS, { fourrure: '#a8241e', bord: '#e0c04a', jambe: '#2a3a6a', braies: '#2a3a6a', shako: null, bonnet: '#1e1a18', barbe: '#e0d4c0', cheveux: '#e0d4c0',
    cape: 1.3, manteau: '#3a2a22', torque: '#e0c04a' });
  // Von Strudel : habit blanc à revers rouges, bicorne à plumes vertes, écharpe or et noir, une épée.
  const PAL_STRUDEL = Object.assign({}, RUS, { fourrure: '#f2eee4', bord: '#b8241e', jambe: '#b8241e', braies: '#b8241e', shako: 'bicorne', plumet: '#4a8a4a', cheveux: '#e8e8e4', moustache: false,
    torque: '#e0b84a', cape: 1.2, manteau: '#5a5a5e' });
  const PAL_VIKINGS = { pillard: [PAL_PILLARD, 'hacheFer', 0.95], archer: [PAL_ARCHER, 'arc', 0.92], lancier: [PAL_LANCIER_D, 'lance', 1.0],
    portefeu: [PAL_PORTEFEU, 'torche', 0.92], berserk: [PAL_BERSERK, 'hacheDanoise', 1.2],
    coutilier: [PAL_COUTILIER, 'glaive', 0.95], longbow: [PAL_LONGBOW, 'arc', 0.94], vougier: [PAL_VOUGIER, 'hallebarde', 1.0],
    canonnier: [PAL_CANONNIER, 'torche', 0.92], chevalierA: [PAL_CHEVALIER_A, 'hacheDanoise', 1.18],
    hallebardier: [PAL_HALLEBARDIER, 'hallebarde', 0.98], fantassin: [PAL_FANTASSIN, 'glaive', 0.94], arbaletrier: [PAL_ARBALETRIER, 'arbalete', 0.94],
    arquebusier: [PAL_ARQUEBUSIER, 'arquebuse', 0.94], piquierS: [PAL_PIQUIER_S, 'pique', 1.0], doppel: [PAL_DOPPEL, 'grandeEpee', 1.18],
    couleuvrinier: [PAL_COULEUVRINIER, 'torche', 0.92], tambour: [PAL_TAMBOUR, 'tambour', 0.94], enfant: [PAL_ENFANT, 'glaive', 0.86],
    matelot: [PAL_MATELOT, 'glaive', 0.95], mousse: [PAL_MATELOT, 'poignard', 0.8], mousquetaireA: [PAL_MOUSQUETAIRE_A, 'arquebuse', 0.95], piquierA: [PAL_PIQUIER_A, 'pique', 1.0],
    portefaix: [PAL_PORTEFAIX, 'masse', 1.18], grenadier: [PAL_GRENADIER, 'torche', 0.93],
    feldgrau: [PAL_FELDGRAU, 'fusil', 0.95], stoss: [PAL_STOSS, 'pistolets', 0.95], tireurA: [PAL_TIREUR_A, 'fusil', 0.94], mitrailleur: [PAL_MITRAILLEUR, 'chauchat', 0.96],
    flammes: [PAL_FLAMMES, 'lanceFlammes', 1.0], grenadierA: [PAL_GRENADIER_A, 'torche', 0.93], colosse: [PAL_COLOSSE, 'bren', 1.18], clairon: [PAL_CLAIRON, 'tambour', 0.93],
    landser: [PAL_LANDSER, 'thompson', 0.95], tireur44: [PAL_TIREUR44, 'fusil', 0.94], mortier: [PAL_MORTIER, 'torche', 0.93], feldwebel: [PAL_FELDWEBEL, 'bren', 1.18],
    androide: [PAL_ANDROIDE, 'fusilLaser', 0.97], sniperBot: [PAL_SNIPERBOT, 'fusilLaser', 0.95], mitrailBot: [PAL_MITRAILBOT, 'plasma', 1.05],
    soudeur: [PAL_SOUDEUR, 'chalumeau', 1.08], relais: [PAL_RELAIS, 'antenne', 0.95],
    fantassinR: [PAL_FANTASSIN_R, 'fusil', 0.95], tirailleur: [PAL_TIRAILLEUR, 'fusil', 0.94], uhlan: [PAL_UHLAN, 'lance', 1.0],
    artilleur: [PAL_ARTILLEUR, 'torche', 0.93], grenadierR: [PAL_GRENADIER_R, 'fusil', 1.18], cosaque: [PAL_COSAQUE, 'lance', 0.95], garde: [PAL_GARDE, 'fusil', 0.98] };
  const PAL_HEROS = { torseNu: true, botte: '#7a5232', cuir: '#5a3a22', peau: '#c47e4c', jambe: '#c47e4c', fourrure: '#6e4a2c', bord: '#e6cfa2', cheveux: '#1b1715', arme: '#7a4f2c', pointe: '#cfd3d6', peinture: '#c8281e', collier: '#f2ead8', bandeau: '#c8281e', boucle: '#efe6d0' };
  // Le Chasseur de la Dent et le lanceur, d'après la planche de Tanguy (graphisme/references/ennemis-prehistoire-1.webp) :
  // l'un torse nu sous une cape de loup gris, un crâne de loup pour masque ; l'autre en peau claire, demi-masque d'os, carquois au dos.
  const PAL_CHASSEUR = { torseNu: true, botte: '#6a4a2e', cuir: '#4a3020', peau: '#b0703f', jambe: '#b0703f', fourrure: '#7a726b', pagne: '#6a4a2e', bord: '#d8c8a6', col: '#8a827a', cheveux: '#1e1814',
    arme: '#e6dfcf', pointe: '#e6dfcf', peinture: '#ece2cc', rayures: true, collier: '#efe6d0', boucle: '#e6dfcf', masque: '#ece5d3', loup: true, cape: true };
  const PAL_LANCEUR = { botte: '#6a4a2e', cuir: '#4a3020', peau: '#a86c40', jambe: '#7a4e2e', fourrure: '#c4a274', bord: '#dccaa4', cheveux: '#1e1814', arme: '#8a5a32', pointe: '#ece5d3',
    peinture: null, collier: '#efe6d0', boucle: '#8a6a3a', masque: '#ece5d3', demiMasque: true, carquois: true, baudrier: true, coutures: true };
  // Le Porte-braise (même planche) : torse nu peint de bandes de cendre, pagne de fourrure, bourse de braises à la ceinture.
  const PAL_BRAISE = { torseNu: true, botte: '#6a4a2e', cuir: '#4a3020', peau: '#b0703f', jambe: '#b0703f', fourrure: '#5a4232', bord: '#d8c8a6', cheveux: '#1e1814', arme: '#4a3423', pointe: '#ece5d3',
    peinture: '#bdb6aa', rayures: true, collier: '#efe6d0', boucle: '#e6dfcf', bourse: true, sansCol: true };
  // Le loup et le molosse d'après la planche de Tanguy (graphisme/references/loups.webp) : loup gris-brun au ventre et aux pattes crème ; molosse fauve, collier clouté.
  const PAL_LOUP = { corps: '#6c6660', clair: '#d2c6b0', patte: '#a89c86' };
  // Slip Lip garde sa silhouette ; de la planche de Tanguy (graphisme/references/boss-ours.webp) il prend un brun plus chaud,
  // les griffes sombres, les cicatrices claires sur le museau, l'œil ambré et le croc qui dépasse.
  const PAL_OURS = { corps: '#563d2c', clair: '#86664c', patte: '#3f2d20', sombre: '#2a1f1a', griffe: '#2a221c', cicatrice: '#d8b48a', museau: '#a07a52' };

  function init(canvas) {
    cv = canvas; ctx0 = cv.getContext('2d');
    bas = document.createElement('canvas'); ctxBas = bas.getContext('2d');
    spr = document.createElement('canvas'); spr.width = spr.height = SPR; ctxSpr = spr.getContext('2d', { willReadFrequently: true });
    sil = document.createElement('canvas'); sil.width = sil.height = SPR; ctxSil = sil.getContext('2d');
    ctx = ctxBas;
    for (let i = 0; i < 120; i++) flocons.push({ x: Math.random(), y: Math.random(), v: 0.03 + Math.random() * 0.05, d: Math.random() * 6.28, r: 0.8 + Math.random() * 1.6 });
    taille();
    addEventListener('resize', taille);
  }
  function taille() {
    dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    lw = cv.clientWidth || innerWidth; lh = cv.clientHeight || innerHeight;
    cv.width = Math.round(lw * dpr); cv.height = Math.round(lh * dpr);
    zoom = Math.max(0.8, lh / HAUT_VUE);
    if (lw / zoom < 760) zoom = lw / 760;
    // Un pixel du jeu vaut à peu près un pixel du monde : un personnage mesure une soixantaine de pixels, comme sur les consoles 16 bits.
    PIX = Math.max(1, Math.round(dpr * zoom));
    if (PIX > 1 && lw * dpr / PIX < 680) PIX--; // au moins 680 pixels de large : on voit encore les tireurs au bout de l'arène
    zoom = PIX / dpr; // ainsi, un pixel du monde tombe pile sur un pixel du jeu : les textures restent nettes
    bas.width = Math.ceil(cv.width / PIX); bas.height = Math.ceil(cv.height / PIX);
  }

  // Le décor fixe du niveau, généré une fois.
  function preparer(niv, depart) {
    N = niv; props = []; reflets = [];
    T = THEMES[N.decor] || THEMES.vallee;
    morceaux.clear(); cacheDecor.clear(); motifs = null;
    const L = N.longueur, W = N.largeur, defile = N.fin.type === 'defile';
    gap0 = defile ? Math.floor(W / 2 - 2.5) : 0; gap1 = defile ? Math.ceil(W / 2 + 2.5) : 0;
    const DECORS = {
      steppe() {
        for (let ix = -18; ix < L; ix++) {
          for (let iy = -12; iy < 0; iy++) {
            const r = h2(ix + 40, iy);
            if (r < 0.045 && iy < -1) props.push({ k: 'arbre', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.6 });
            else if (r < 0.2) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix, iy + 5) * 0.8 });
            else if (r > 0.95) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix, iy + 5) * 0.8 });
          }
          const rb = h2(ix, 77);
          if (rb < 0.45) props.push({ k: 'roseaux', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.9 + rb * 1.6 });
          else if (rb > 0.93) props.push({ k: 'roc', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.6 });
          if (h2(ix, 91) < 0.3) props.push({ k: 'roseaux', x: ix + 0.5, y: W + 2.5 + h2(ix, 12) * 5, z: -0.6, s: 1 + h2(ix, 13) });
        }
        // Les troupeaux, au loin sur le plateau.
        for (const [x, y, e] of [[13, -9.5, 0.55], [15.6, -8.3, 0.42], [46, -10, 0.5], [70, -9, 0.55], [72.4, -10.6, 0.4], [99, -9.4, 0.5]]) props.push({ k: 'troupeau', x, y, z: 1, s: e });
        for (const [x, y] of [[24, -2.0], [50.5, -2.4], [68, -1.9]]) props.push({ k: 'squelette', x, y, z: 1, s: 1 });
        // Le camp du clan de la Dent : des huttes en os de mammouth.
        for (const [x, y] of [[78.5, -2.2], [83.6, -3.1], [88.2, -2.1]]) props.push({ k: 'hutte', x, y, z: 1, s: 1 });
        for (const z of N.zones.slice(1)) {
          props.push({ k: 'portique', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1 }, { k: 'portique', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1 });
        }
      },
      vallee() {
        for (let ix = -18; ix < L; ix++) {
          for (let iy = -12; iy < 0; iy++) {
            const r = h2(ix, iy);
            const lim = iy === -1 ? 0.06 : 0.2;
            if (r < lim) props.push({ k: 'pin', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.7 });
            else if (r > 0.93) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix, iy + 5) * 0.8 });
          }
          const rb = h2(ix, 77);
          if (rb < 0.22) props.push({ k: 'roseaux', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.8 + rb * 2 });
          else if (rb > 0.9) props.push({ k: 'roc', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.6 });
        }
        props.push({ k: 'squelette', x: 33, y: -2.2, z: 1, s: 1 });
        for (const [x, y] of [[59, -1.6], [60.6, -2.4], [62, -1.5]]) props.push({ k: 'pierre', x, y, z: 1, s: 1 });
        for (const z of N.zones.slice(1)) {
          props.push({ k: 'totem', x: z.x0 - 0.6, y: 0.35, z: 0, s: 1 }, { k: 'totem', x: z.x0 - 0.6, y: W - 0.35, z: 0, s: 1 });
        }
      },
      grotte() {
        for (let ix = -18; ix < L; ix++) {
          for (let iy = -12; iy < 0; iy++) {
            // La paroi : de plus en plus haute en s'éloignant du chemin.
            if (iy <= -3) { props.push({ k: 'colonne', x: ix, y: iy, ix, iy, z: 0, h: 2.1 + (-3 - iy) * 0.55 + h2(ix, iy) * 1.2, b: iy - ix }); continue; }
            const r = h2(ix + 13, iy);
            if (r < 0.2) props.push({ k: 'stalag', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix + 9, iy) * 0.9 });
            else if (r > 0.9) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 + h2(ix, iy + 5) * 0.6 });
          }
          const rb = h2(ix, 77);
          if (rb < 0.2) props.push({ k: 'stalag', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.5 + rb * 2 });
          else if (rb > 0.9) props.push({ k: 'roc', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.6 });
          if (h2(ix, 91) < 0.12) props.push({ k: 'roc', x: ix + 0.5, y: W + 2.5 + h2(ix, 12) * 6, z: -0.6, s: 0.8 + h2(ix, 13) * 0.8 });
          if (ix > 0 && ix % 9 === 4) props.push({ k: 'torche', x: ix + 0.5, y: -0.45, z: 1, s: 1 });
        }
        for (const x of [14, 33.5, 48, 65, 83]) props.push({ k: 'fresque', x, y: 0, z: 0, s: 1 });
        props.push({ k: 'squelette', x: 52, y: -1.9, z: 1, s: 1 });
        for (const z of N.zones.slice(1)) {
          props.push({ k: 'torche', x: z.x0 - 0.6, y: 0.35, z: 0, s: 1 }, { k: 'torche', x: z.x0 - 0.6, y: W - 0.35, z: 0, s: 1 });
        }
      },
      fleuve() {
        for (let ix = -18; ix < L; ix++) {
          for (let iy = -12; iy < 0; iy++) {
            const r = h2(ix + 71, iy);
            const lim = iy === -1 ? 0.04 : 0.13;
            if (r < lim) props.push({ k: 'pin', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.7 });
            else if (r > 0.95) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix, iy + 5) * 0.8 });
            else if (r > 0.91 && iy < -1) props.push({ k: 'arbre', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.5 });
          }
          if (h2(ix, 77) > 0.9) props.push({ k: 'roc', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.55 });
          // Les glaçons qui dérivent sur l'eau libre.
          if (h2(ix, 91) < 0.42) props.push({ k: 'glacon', x: ix + 0.5, y: W + 1.8 + h2(ix, 12) * 7, z: -0.6, s: 0.7 + h2(ix, 13) * 1.1 });
        }
        props.push({ k: 'squelette', x: 31, y: -2.2, z: 1, s: 1 });
        // Le campement du barrage.
        for (const [x, y] of [[79.5, -2.2], [84.6, -3.1], [90, -2.2]]) props.push({ k: 'hutte', x, y, z: 1, s: 1 });
        for (const z of N.zones.slice(1)) {
          props.push({ k: 'totem', x: z.x0 - 0.6, y: 0.35, z: 0, s: 1 }, { k: 'totem', x: z.x0 - 0.6, y: W - 0.35, z: 0, s: 1 });
        }
        props.push({ k: 'portique', x: L - 0.5, y: gap0 + 0.3, z: 0, s: 1 }, { k: 'portique', x: L - 0.5, y: gap1 - 0.3, z: 0, s: 1 });
      },
    };
    DECORS.foret = () => {
      for (let ix = -18; ix < L; ix++) {
        for (let iy = -12; iy < 0; iy++) {
          const r = h2(ix + 23, iy);
          if (r < (iy === -1 ? 0.07 : 0.24)) props.push({ k: 'chene', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.85 + h2(ix + 9, iy) * 0.5, v: Math.floor(h2(ix, iy + 3) * 3) });
          else if (r > 0.94) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix, iy + 5) * 0.8 });
          else if (r > 0.62 && r < 0.76) props.push({ k: 'fougere', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix, iy + 5) * 0.8 });
        }
        const rb = h2(ix, 77);
        if (rb < 0.3) props.push({ k: 'roseaux', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.9 + rb * 1.6 });
        else if (rb > 0.92) props.push({ k: 'roc', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.6 });
      }
      // Les enseignes de la cohorte, plantées là où elle s'est battue.
      for (const z of N.zones.slice(1)) props.push({ k: 'enseigne', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1 }, { k: 'enseigne', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1 });
    };
    DECORS.trasimene = () => {
      for (let ix = -18; ix < L; ix++) {
        for (let iy = -12; iy < 0; iy++) {
          const r = h2(ix + 83, iy);
          if (r < (iy === -1 ? 0.05 : 0.17)) props.push({ k: 'olivier', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.5 });
          else if (r > 0.94) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix, iy + 5) * 0.8 });
          else if (r > 0.6 && r < 0.7) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix, iy + 5) * 0.8 });
        }
        const rb = h2(ix, 77);
        if (rb < 0.45) props.push({ k: 'roseaux', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.9 + rb * 1.4 });
        else if (rb > 0.93) props.push({ k: 'roc', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.55 });
      }
      for (const z of N.zones.slice(1)) props.push({ k: 'enseigne', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1 }, { k: 'enseigne', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1 });
    };
    DECORS.trebie = () => {
      for (let ix = -18; ix < L; ix++) {
        for (let iy = -12; iy < 0; iy++) {
          const r = h2(ix + 41, iy);
          if (r < (iy === -1 ? 0.04 : 0.12)) props.push({ k: 'pin', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.7 });
          else if (r > 0.95) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix, iy + 5) * 0.8 });
          else if (r > 0.9 && iy < -1) props.push({ k: 'arbre', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.5 });
        }
        const rb = h2(ix, 77);
        if (rb < 0.4) props.push({ k: 'roseaux', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.9 + rb * 1.4 });
        else if (rb > 0.92) props.push({ k: 'roc', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.55 });
        if (h2(ix, 91) < 0.3) props.push({ k: 'glacon', x: ix + 0.5, y: W + 1.8 + h2(ix, 12) * 7, z: -0.6, s: 0.6 + h2(ix, 13) * 0.9 });
      }
      // Les enseignes des légions, plantées à chaque gué franchi.
      for (const z of N.zones.slice(1)) props.push({ k: 'enseigne', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1 }, { k: 'enseigne', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1 });
    };
    DECORS.nemeton = () => {
      for (let ix = -18; ix < L; ix++) {
        for (let iy = -12; iy < 0; iy++) {
          const r = h2(ix + 57, iy);
          if (r < (iy === -1 ? 0.09 : 0.3)) props.push({ k: 'chene', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.9 + h2(ix + 9, iy) * 0.55, v: h2(ix, iy + 3) < 0.75 ? 0 : 2 });
          else if (r > 0.95) props.push({ k: 'menhir', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix, iy + 5) * 0.5 });
          else if (r > 0.6 && r < 0.78) props.push({ k: 'fougere', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix, iy + 5) * 0.8 });
        }
        const rb = h2(ix, 77);
        if (rb < 0.32) props.push({ k: 'fougere', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.9 + rb * 1.6 });
        else if (rb > 0.9) props.push({ k: 'roc', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.6 });
      }
      // À l'entrée de chaque clairière, deux pierres levées.
      for (const z of N.zones.slice(1)) props.push({ k: 'menhir', x: z.x0 - 0.6, y: 0.45, z: 0, s: 0.7 }, { k: 'menhir', x: z.x0 - 0.6, y: W - 0.45, z: 0, s: 0.7 });
    };

    // ---------- Acte III ----------
    // Le chemin de halage le long de la Seine : des champs, des chaumières (certaines brûlées), des drakkars sur l'eau.
    const rive = (graine, eau) => {
      for (let ix = -18; ix < L; ix++) {
        const rb = h2(ix, 77 + graine);
        if (rb < 0.35) props.push({ k: 'roseaux', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.9 + rb * 1.4 });
        else if (rb > 0.93) props.push({ k: 'roc', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.55 });
      }
      for (const [x, d, v] of eau) props.push({ k: 'drakkar', x, y: W + d, z: -0.55, s: 1, v });
    };
    DECORS.seine = () => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 29, iy);
        if (r < (iy === -1 ? 0.04 : 0.1)) props.push({ k: 'arbre', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.5 });
        else if (r > 0.6 && r < 0.72) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix, iy + 5) * 0.8 });
        else if (r > 0.97) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 });
      }
      for (const [x, y, b] of [[8, -4.5, 0], [11.5, -6, 1], [27, -4, 1], [44, -5.5, 0], [47.5, -4.2, 1], [71, -5, 1], [88, -4.6, 0], [91.5, -6.4, 1]]) props.push({ k: 'chaumiere', x, y, z: 1, s: 1, v: b });
      for (const x of [19, 63, 99]) props.push({ k: 'croix', x, y: -1.4, z: 1, s: 1 });
      rive(0, [[16, 4.2, 1], [38, 6.5, 0], [58, 4.6, 1], [84, 6, 1], [104, 4.8, 0]]);
      for (const z of N.zones.slice(1)) props.push({ k: 'oriflamme', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1 }, { k: 'oriflamme', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1 });
    };
    // L'abbaye de Saint-Germain : l'église au fond, le cimetière, des croix de pierre.
    DECORS.abbaye = () => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 31, iy);
        if (iy < -1 && r < 0.09) props.push({ k: 'tombe', x: ix + 0.5 + (h2(ix, iy + 2) - 0.5) * 0.4, y: iy + 0.5, z: 1, s: 1 });
        else if (r > 0.95 && iy < -2) props.push({ k: 'chene', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8, v: 0 });
        else if (r > 0.6 && r < 0.66) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 });
      }
      for (const x of [22, 58, 84]) props.push({ k: 'eglise', x, y: -6.5, z: 1, s: 1 });
      for (const x of [12, 36, 49, 72, 96]) props.push({ k: 'croixPierre', x, y: -1.5, z: 1, s: 1 });
      for (let ix = -18; ix < L; ix++) { const rb = h2(ix, 79); if (rb < 0.25) props.push({ k: 'touffe', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.8 }); else if (rb > 0.9) props.push({ k: 'tombe', x: ix + 0.5, y: W + 0.6, z: 0, s: 1 }); }
      for (const z of N.zones.slice(1)) props.push({ k: 'croixPierre', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1 }, { k: 'croixPierre', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1 });
    };
    // Le Petit-Pont en crue : des maisons à demi noyées, des drakkars au mouillage.
    DECORS.petitpont = () => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 37, iy);
        if (r < (iy === -1 ? 0.03 : 0.08)) props.push({ k: 'arbre', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix + 9, iy) * 0.5 });
        else if (r > 0.95) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 });
      }
      for (const [x, y] of [[14, -5], [33, -4.4], [52, -5.6], [79, -4.8]]) props.push({ k: 'chaumiere', x, y, z: 1, s: 1, v: 0 });
      rive(3, [[10, 4.4, 1], [26, 6.2, 1], [45, 4.6, 0], [67, 5.8, 1], [90, 4.4, 1]]);
      for (const z of N.zones.slice(1)) props.push({ k: 'oriflamme', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1 }, { k: 'oriflamme', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1 });
    };
    // Sous les remparts de la Cité : le mur et ses tours au fond, la Seine couverte de navires.
    DECORS.cite = () => {
      for (let ix = -18; ix < L; ix++) {
        props.push({ k: 'rempart', x: ix + 0.5, y: -3.5, z: 1, s: 1, v: ((ix % 12) + 12) % 12 === 5 ? 1 : 0, b: -3.5 - ix - 0.5 });
        for (let iy = -3; iy < 0; iy++) { const r = h2(ix + 43, iy); if (r < 0.12) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 }); else if (r > 0.96) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 }); }
      }
      rive(5, [[6, 4.4, 1], [18, 6.6, 1], [30, 4.6, 0], [44, 6.2, 1], [57, 4.4, 1], [71, 6.8, 0], [84, 4.6, 1], [97, 6.2, 1]]);
      for (const z of N.zones.slice(1)) props.push({ k: 'oriflamme', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1 }, { k: 'oriflamme', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1 });
    };
    // ---------- Acte IV : autour d'Orléans ----------
    const bannieres = (v) => { for (const z of N.zones.slice(1)) props.push({ k: 'banniere', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1, v }, { k: 'banniere', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1, v }); };
    // La rive de la Loire : saules et vergers en fleurs, fermes, croix de chemin ; les bannières à fleurs de lis du convoi.
    DECORS.loire = () => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 51, iy);
        if (r < (iy === -1 ? 0.03 : 0.08)) props.push({ k: 'chene', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix + 9, iy) * 0.4, v: 0 });
        else if (r > 0.55 && r < 0.7) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix, iy + 5) * 0.8 });
        else if (r > 0.97) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 });
      }
      for (const [x, y] of [[10, -5], [30, -4.6], [49, -5.8], [73, -4.8], [92, -5.4]]) props.push({ k: 'chaumiere', x, y, z: 1, s: 1, v: 0 });
      for (const x of [19, 63, 99]) props.push({ k: 'croix', x, y: -1.4, z: 1, s: 1 });
      rive(7, []);
      bannieres(1);
    };
    // La bastille Saint-Loup : les tentes et les feux du camp anglais, une palissade de pieux le long du fossé.
    DECORS.bastille = () => {
      for (let ix = -18; ix < L; ix++) {
        if (h2(ix, 61) < 0.8) props.push({ k: 'pieu', x: ix + 0.5, y: -1.3, z: 1, s: 0.9 + h2(ix, 62) * 0.3 });
        for (let iy = -12; iy < -2; iy++) { const r = h2(ix + 57, iy); if (r < 0.05) props.push({ k: 'pavillon', x: ix + 0.5, y: iy + 0.5, z: 1, s: 1, v: h2(ix, iy + 9) > 0.5 ? 1 : 0 }); else if (r > 0.6 && r < 0.68) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 }); }
      }
      for (const x of [22, 58, 84]) props.push({ k: 'eglise', x, y: -7, z: 1, s: 1 });
      for (let ix = -18; ix < L; ix++) { const rb = h2(ix, 83); if (rb < 0.3) props.push({ k: 'touffe', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.8 }); else if (rb > 0.82) props.push({ k: 'pieu', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.9 }); }
      bannieres(0);
    };
    // Les Augustins : les bancs de sable, des saules, le couvent au fond et des vignes sur la levée.
    DECORS.augustins = () => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 67, iy);
        if (r < (iy === -1 ? 0.03 : 0.07)) props.push({ k: 'chene', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 + h2(ix + 9, iy) * 0.4, v: 0 });
        else if (iy < -2 && (ix % 3 === 0) && r > 0.3 && r < 0.6) props.push({ k: 'pieu', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 });
        else if (r > 0.95) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 });
      }
      for (const x of [40, 96]) props.push({ k: 'eglise', x, y: -6.5, z: 1, s: 1 });
      rive(9, []);
      bannieres(0);
    };
    // Les Tourelles : les murs du fort au-dessus du chemin, le fleuve en contrebas.
    DECORS.tourelles = () => {
      for (let ix = -18; ix < L; ix++) {
        props.push({ k: 'rempart', x: ix + 0.5, y: -3.5, z: 1, s: 1, v: ((ix % 10) + 10) % 10 === 4 ? 1 : 0, b: -3.5 - ix - 0.5 });
        for (let iy = -3; iy < 0; iy++) { const r = h2(ix + 71, iy); if (r < 0.1) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 }); else if (r > 0.95) props.push({ k: 'pieu', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 }); }
      }
      rive(11, []);
      bannieres(0);
    };
    // ---------- Acte V : Marignan ----------
    // Un champ : des meules de foin dans le chaume, une ferme, une rangée de cyprès.
    const champs = (graine, dens) => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + graine, iy);
        if (iy === -1 && r < 0.05) props.push({ k: 'cypres', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.4 });
        else if (iy < -2 && r < dens) props.push({ k: 'cypres', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 9, iy) * 0.5 });
        else if (iy < -2 && r > 0.3 && r < 0.33) props.push({ k: 'meule', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.9 });
        else if (r > 0.55 && r < 0.66) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix, iy + 5) * 0.8 });
        else if (r > 0.97) props.push({ k: 'olivier', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 });
      }
    };
    DECORS.lombardie = () => {
      champs(91, 0.05);
      for (const [x, y] of [[12, -5.5], [40, -4.8], [66, -6], [94, -5]]) props.push({ k: 'chaumiere', x, y, z: 1, s: 1, v: 1 });
      for (const x of [27, 81]) props.push({ k: 'eglise', x, y: -7.5, z: 1, s: 1 });
      for (let ix = -18; ix < L; ix++) { const rb = h2(ix, 93); if (rb < 0.25) props.push({ k: 'touffe', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.9 }); else if (rb > 0.9) props.push({ k: 'cypres', x: ix + 0.5, y: W + 0.9, z: 0, s: 0.8 }); }
      bannieres(1);
    };
    // Le camp de Marignan : les pavillons bleus et blancs du roi, les meules, les fossés.
    DECORS.marignan = () => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < -1; iy++) {
        const r = h2(ix + 97, iy);
        if (r < 0.045) props.push({ k: 'pavillon', x: ix + 0.5, y: iy + 0.5, z: 1, s: 1, v: 0 });
        else if (r > 0.3 && r < 0.33) props.push({ k: 'meule', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.9 });
        else if (r > 0.6 && r < 0.7) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 });
        else if (r > 0.97) props.push({ k: 'cypres', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.9 });
      }
      for (let ix = -18; ix < L; ix++) if (h2(ix, 98) < 0.18) props.push({ k: 'touffe', x: ix + 0.5, y: -1.3, z: 1, s: 0.8 });
      props.push({ k: 'eglise', x: 60, y: -7.5, z: 1, s: 1 });
      for (let ix = -18; ix < L; ix++) { const rb = h2(ix, 99); if (rb < 0.3) props.push({ k: 'touffe', x: ix + 0.5, y: W + 0.55, z: 0, s: 0.8 }); else if (rb > 0.9) props.push({ k: 'meule', x: ix + 0.5, y: W + 0.9, z: 0, s: 0.8 }); }
      bannieres(1);
    };
    // La nuit : les cyprès en ombre noire, les fermes, les canaux.
    DECORS.nuit = () => {
      champs(101, 0.07);
      for (const [x, y] of [[18, -5], [52, -6], [86, -4.8]]) props.push({ k: 'chaumiere', x, y, z: 1, s: 1, v: 1 });
      rive(13, []);
      bannieres(1);
    };
    // Zivido : les étangs, les roseaux, la ferme et l'église de Santa Brigida.
    DECORS.zivido = () => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 107, iy);
        if (r < (iy === -1 ? 0.03 : 0.06)) props.push({ k: 'olivier', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix + 9, iy) * 0.4 });
        else if (iy < -2 && r > 0.3 && r < 0.34) props.push({ k: 'cypres', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.9 });
        else if (r > 0.55 && r < 0.68) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix, iy + 5) * 0.8 });
      }
      for (const [x, y] of [[24, -5], [70, -5.6]]) props.push({ k: 'chaumiere', x, y, z: 1, s: 1, v: 1 });
      props.push({ k: 'eglise', x: 100, y: -7, z: 1, s: 1 });
      rive(17, []);
      bannieres(1);
    };
    // ---------- Acte VI : La Rochelle ----------
    const vignes = (graine) => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + graine, iy);
        if (iy < -2 && ix % 2 === 0 && r > 0.2 && r < 0.55) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 1.1 });
        else if (r > 0.6 && r < 0.68) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 });
        else if (r > 0.97) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 });
      }
    };
    // ---------- Acte VIII : Verdun ----------
    const verdun = (graine, souches, barbeles) => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + graine, iy);
        if (r < souches) props.push({ k: 'souche', x: ix + 0.5 + (h2(ix, iy + 1) - 0.5) * 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 3, iy) * 0.6 });
        else if (iy === -1 && r > 1 - barbeles) props.push({ k: 'barbele', x: ix + 0.5, y: -0.6, z: 1, s: 1 });
        else if (r > 0.6 && r < 0.64) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.5 });
      }
      for (let ix = -18; ix < L; ix++) { const rb = h2(ix, graine + 2); if (rb < 0.3) props.push({ k: 'barbele', x: ix + 0.5, y: W + 0.6, z: 0, s: 1 }); else if (rb > 0.85) props.push({ k: 'souche', x: ix + 0.5, y: W + 1.4, z: 0, s: 0.9 }); }
    };
    DECORS.caures = () => { verdun(151, 0.14, 0.3); rive(43, []); bannieres(1); };
    DECORS.douaumont = () => { verdun(157, 0.04, 0.5); props.push({ k: 'rempart', x: 60, y: -6, z: 1, s: 1, v: 1, b: -66 }); rive(47, []); bannieres(1); };
    DECORS.voie = () => { verdun(163, 0.07, 0.15); rive(53, []); bannieres(1); };
    DECORS.morthomme = () => { verdun(167, 0.03, 0.55); rive(59, []); bannieres(1); };
    // ---------- Acte X : le futur ----------
    const futur = (graine, o) => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + graine, iy);
        if (iy === -1 && (ix % 6 === 0)) props.push({ k: 'lampadaire', x: ix + 0.5, y: -0.6, z: 1, s: 1, v: Math.floor(h2(ix, graine) * 4) });
        else if (iy === -1 && r < o.bornes) props.push({ k: 'borne', x: ix + 0.5, y: -0.7, z: 1, s: 1, v: ix & 3 });
        else if (o.tours && iy <= -6 && r < o.tours) props.push({ k: 'tour', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix + 5, iy) * 0.6, v: Math.floor(h2(ix, iy + 3) * 3) });
        else if (o.paraboles && iy < -2 && r > 0.97) props.push({ k: 'parabole', x: ix + 0.5, y: iy + 0.5, z: 1, s: 1 });
        else if (iy < -1 && r > 0.6 && r < 0.6 + (o.caisses || 0)) props.push({ k: 'borne', x: ix + 0.5, y: iy + 0.5, z: 1, s: 1, v: (ix + iy) & 3 });
      }
      for (const [x, y] of o.fusees || []) props.push({ k: 'fusee', x, y, z: 1, s: 1 });
      for (let ix = -18; ix < L; ix++) { if (ix % 6 === 3) props.push({ k: 'lampadaire', x: ix + 0.5, y: W + 0.7, z: 0, s: 1, v: (ix >> 1) & 3 }); else if (h2(ix, graine + 2) < 0.15) props.push({ k: 'borne', x: ix + 0.5, y: W + 0.9, z: 0, s: 1, v: ix & 3 }); }
      for (const z of N.zones.slice(1)) props.push({ k: 'lampadaire', x: z.x0 - 0.6, y: 0.4, z: 0, s: 1, v: 1 }, { k: 'lampadaire', x: z.x0 - 0.6, y: W - 0.4, z: 0, s: 1, v: 1 });
    };
    DECORS.megapole = () => futur(201, { bornes: 0.12, tours: 0.12, caisses: 0.03 });
    DECORS.usine = () => futur(211, { bornes: 0.3, caisses: 0.12, paraboles: true });
    DECORS.spatioport = () => futur(221, { bornes: 0.1, caisses: 0.04, paraboles: true, fusees: [[20, -6], [52, -6.5], [86, -6]] });
    DECORS.station = () => futur(231, { bornes: 0.15, caisses: 0.06, paraboles: true });
    // ---------- Acte IX : la Normandie ----------
    DECORS.sword = () => {
      // La plage : des hérissons d'acier et des barbelés le long du chemin, les dunes et leurs touffes, des blockhaus au loin.
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 171, iy);
        if (iy === -1 && r < 0.22) props.push({ k: 'herisson', x: ix + 0.5, y: -0.7, z: 1, s: 1 });
        else if (iy === -1 && r > 0.8) props.push({ k: 'barbele', x: ix + 0.5, y: -0.6, z: 1, s: 1 });
        else if (iy < -2 && r > 0.55 && r < 0.68) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix, iy + 2) * 0.6 });
      }
      for (const [x, y] of [[22, -6], [58, -6.5], [92, -6]]) props.push({ k: 'blockhaus', x, y, z: 1, s: 1 });
      for (let ix = -18; ix < L; ix++) { const rb = h2(ix, 173); if (rb < 0.28) props.push({ k: 'herisson', x: ix + 0.5, y: W + 1.0, z: 0, s: 1 }); }
      rive(71, []);
      bannieres(1);
    };
    DECORS.casino = () => {
      // Le front de mer de Ouistreham : un mur de béton, des blockhaus, des barbelés et des hérissons.
      for (let ix = -18; ix < L; ix++) {
        props.push({ k: 'rempart', x: ix + 0.5, y: -3.5, z: 1, s: 1, v: 0, b: -3.5 - ix - 0.5 });
        for (let iy = -3; iy < 0; iy++) { const r = h2(ix + 179, iy); if (r < 0.1) props.push({ k: 'barbele', x: ix + 0.5, y: iy + 0.5, z: 1, s: 1 }); else if (r > 0.93) props.push({ k: 'herisson', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 }); }
      }
      for (const [x, y] of [[16, -5], [44, -5], [74, -5]]) props.push({ k: 'blockhaus', x, y, z: 1, s: 1 });
      for (let ix = -18; ix < L; ix++) { const rb = h2(ix, 181); if (rb < 0.3) props.push({ k: 'barbele', x: ix + 0.5, y: W + 0.6, z: 0, s: 1 }); }
      bannieres(1);
    };
    DECORS.pegasus = () => {
      // La campagne au bord du canal : des pommiers, des haies, une ferme, les planeurs des parachutistes posés dans les champs.
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 187, iy);
        if (r < 0.05) props.push({ k: 'arbre', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix + 9, iy) * 0.4 });
        else if (iy < -1 && r > 0.4 && r < 0.47) props.push({ k: 'fougere', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.9 + h2(ix, iy + 4) * 0.5 });
        else if (r > 0.6 && r < 0.7) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 });
      }
      for (const [x, y] of [[30, -5.5], [78, -6]]) props.push({ k: 'chaumiere', x, y, z: 1, s: 1, v: 0 });
      rive(73, []);
      bannieres(1);
    };
    DECORS.bocage = () => {
      // Le bocage : des champs minuscules fermés de haies épaisses, des pommiers, une ferme brûlée.
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 191, iy), haie = iy === -1 || ix % 9 === 0 || iy === -6;
        if (haie && r < 0.75) props.push({ k: 'fougere', x: ix + 0.5, y: iy + 0.5, z: 1, s: 1.1 + h2(ix, iy + 6) * 0.5 });
        else if (!haie && r < 0.06) props.push({ k: 'arbre', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 + h2(ix + 2, iy) * 0.3 });
        else if (!haie && r > 0.7 && r < 0.78) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 });
      }
      props.push({ k: 'chaumiere', x: 48, y: -4, z: 1, s: 1, v: 1 });
      for (let ix = -18; ix < L; ix++) { const rb = h2(ix, 193); if (rb < 0.55) props.push({ k: 'fougere', x: ix + 0.5, y: W + 1.0, z: 0, s: 1.1 }); }
      rive(79, []);
      bannieres(1);
    };
    // ---------- Acte VII : Austerlitz ----------
    const neigeux = (graine, pins) => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + graine, iy);
        if (r < pins) props.push({ k: 'pin', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 + h2(ix + 7, iy) * 0.5 });
        else if (r > 0.97) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 });
      }
    };
    DECORS.bivouac = () => {
      neigeux(131, 0.06);
      for (const [x, y] of [[9, -4.5], [24, -5], [40, -4.6], [57, -5.2], [75, -4.4], [93, -5]]) props.push({ k: 'pavillon', x, y, z: 1, s: 0.9, v: 2 });
      rive(31, []);
      bannieres(1);
    };
    DECORS.sokolnitz = () => {
      neigeux(137, 0.03);
      for (const [x, y, b] of [[8, -4.5, 0], [13, -6, 1], [29, -4, 1], [46, -5.5, 0], [50, -4.2, 1], [73, -5, 1], [90, -4.6, 0]]) props.push({ k: 'chaumiere', x, y, z: 1, s: 1, v: b });
      props.push({ k: 'eglise', x: 62, y: -6.5, z: 1, s: 1 });
      bannieres(1);
    };
    DECORS.pratzen = () => {
      neigeux(139, 0.09);
      props.push({ k: 'eglise', x: 80, y: -7, z: 1, s: 1 });
      rive(37, []);
      bannieres(1);
    };
    DECORS.etangs = () => {
      neigeux(149, 0.02);
      for (const [x, y] of [[30, -6], [70, -6.5]]) props.push({ k: 'moulin', x, y, z: 1, s: 1 });
      rive(41, []);
      bannieres(1);
    };
    DECORS.re = () => {
      vignes(113);
      for (const [x, y] of [[14, -6], [48, -5], [83, -6.5]]) props.push({ k: 'moulin', x, y, z: 1, s: 1 });
      for (const [x, y] of [[30, -5], [64, -5.5]]) props.push({ k: 'chaumiere', x, y, z: 1, s: 1, v: 1 });
      rive(19, []);
      bannieres(1);
    };
    DECORS.saintmartin = () => {
      for (let ix = -18; ix < L; ix++) {
        props.push({ k: 'rempart', x: ix + 0.5, y: -3.5, z: 1, s: 1, v: ((ix % 9) + 9) % 9 === 3 ? 1 : 0, b: -3.5 - ix - 0.5 });
        for (let iy = -3; iy < 0; iy++) { const r = h2(ix + 117, iy); if (r < 0.12) props.push({ k: 'pieu', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 }); else if (r > 0.9) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.7 }); }
      }
      for (let ix = -18; ix < L; ix++) { const rb = h2(ix, 119); if (rb < 0.25) props.push({ k: 'pavillon', x: ix + 0.5, y: W + 1.2, z: 0, s: 0.8, v: 1 }); else if (rb > 0.8) props.push({ k: 'pieu', x: ix + 0.5, y: W + 0.5, z: 0, s: 0.9 }); }
      bannieres(1);
    };
    DECORS.marais = () => {
      for (let ix = -18; ix < L; ix++) for (let iy = -12; iy < 0; iy++) {
        const r = h2(ix + 121, iy);
        if (iy < -2 && r < 0.06) props.push({ k: 'tasSel', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.9 + h2(ix, iy + 3) * 0.4 });
        else if (r > 0.55 && r < 0.66) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 });
      }
      for (const [x, y] of [[20, -6], [62, -6.5]]) props.push({ k: 'moulin', x, y, z: 1, s: 1 });
      props.push({ k: 'chaumiere', x: 42, y: -5, z: 1, s: 1, v: 1 });
      rive(23, []);
      bannieres(1);
    };
    DECORS.digue = () => {
      for (let ix = -18; ix < L; ix++) {
        props.push({ k: 'rempart', x: ix + 0.5, y: -3.5, z: 1, s: 1, v: ((ix % 14) + 14) % 14 === 6 ? 1 : 0, b: -3.5 - ix - 0.5 });
        for (let iy = -3; iy < 0; iy++) { const r = h2(ix + 127, iy); if (r < 0.1) props.push({ k: 'roc', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.8 }); else if (r > 0.9) props.push({ k: 'touffe', x: ix + 0.5, y: iy + 0.5, z: 1, s: 0.6 }); }
      }
      rive(29, []);
      bannieres(1);
    };
    (DECORS[N.decor] || DECORS.vallee)();
    // Le lieu marquant du premier niveau de l'âge, au bord du chemin : on dégage la place autour.
    if (LIEUX[N.id]) {
      // Un bord sans recoin ni avancée, entre 20 et 40 ; le monument se tient un peu en retrait derrière ce bord.
      const libre = (x) => !(N.reliefs || []).some((r) => x > r.x0 - 2.5 && x < r.x1 + 2.5);
      let lx = 21;
      for (let x = 20; x < 40; x += 0.5) if (libre(x)) { lx = x; break; }
      let bh = 1e9;
      for (let x = lx - 2.5; x <= lx + 2.5; x += 0.5) bh = Math.min(bh, OA.bordHaut(N, x));
      const ly = bh - 0.8 - (N.vague ? OA.decalage(N, lx) : 0);
      for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; if (Math.abs(p.x - lx) < 4.2 && p.y < ly + 2.6 && p.y > ly - 3.5) props.splice(i, 1); }
      props.push({ k: 'lieu', v: N.id, x: lx, y: ly, z: 1, s: 1 });
    }
    // Les décors sont écrits pour un chemin tout droit : on les pose sur le chemin qui serpente.
    if (N.vague) for (const p of props) p.y += OA.decalage(N, p.x);
    // La paroi au bout du chemin : percée d'une grotte, ou ouverte par un défilé.
    const prof = defile ? 14 : 9;
    for (let ix = L; ix < L + prof; ix++) for (let iy = -12; iy < W + 10; iy++) {
      if (defile && iy >= gap0 && iy < gap1) continue;
      props.push({ k: 'colonne', x: ix, y: iy, ix, iy, z: 0, h: 2.7 + Math.min(9, ix - L) * 0.6 + h2(ix, iy) * 0.9, b: iy - ix });
    }
    if (N.heros === 'franc') props.push({ k: 'cheval', x: 1.0, y: 1.0, z: 0, s: 1 });
    else if (N.heros === 'moyen' || N.heros === 'renais' || N.heros === 'grand' || N.heros === 'empire' || N.heros === 'guerre' || N.heros === 'commando') props.push({ k: 'banniere', x: 1.0, y: 0.8, z: 0, s: 1, v: 1 }, { k: 'banniere', x: 1.0, y: W - 0.8, z: 0, s: 1, v: 1 });
    else if (N.heros !== 'rome' && N.heros !== 'pilote' && N.decor !== 'grotte') props.push({ k: 'tente', x: 1.2, y: 1.1, z: 0, s: 1 }, { k: 'tente', x: 0.6, y: W - 1.4, z: 0, s: 0.9 });
    // Les recoins et les avancées de roche, posés sur le chemin qui serpente.
    const rel = N.reliefs || [], D = (x) => OA.decalage(N, x);
    // Les deux bords, mis en table (16 points par case) : le sol les consulte pour chaque pixel.
    TAB0 = -30; TABN = Math.ceil((L + 60) * 16);
    TABH = new Float32Array(TABN + 1); TABB = new Float32Array(TABN + 1);
    for (let i = 0; i <= TABN; i++) { const x = TAB0 + i / 16; TABH[i] = OA.bordHaut(N, x); TABB[i] = OA.bordBas(N, x); }
    HMAX = -1e9;
    for (let x = -2; x < L + 2; x += 0.25) HMAX = Math.max(HMAX, bH(x));
    HMAX += 0.5;
    // Là où le bord haut redescend vers la droite, la roche cache ce qui se tient juste derrière elle.
    for (const r of rel) {
      const rr = Math.min(1.5, (r.x1 - r.x0) / 4);
      const [c, hg, hd] = r.h > 0 ? [r.x1 - rr / 2, OA.bordHaut(N, r.x1 - rr), OA.bordHaut(N, r.x1)] : [r.x0 + rr / 2, OA.bordHaut(N, r.x0), OA.bordHaut(N, r.x0 + rr)];
      props.push({ k: 'masque', c, hg, hd, x: c, y: hg, z: 0, b: hg - c - 0.25 });
    }
    const dansRelief = (x, y, r, marge) => x > r.x0 - marge && x < r.x1 + marge;
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i];
      if (p.k === 'masque' || p.k === 'colonne') continue;
      const r = rel.find((r) => dansRelief(p.x, p.y, r, 0));
      // Ce qui est accroché au bord du chemin (torches, fresques, totems) suit la roche.
      if (r && Math.abs(p.y - D(p.x)) <= 0.6) { p.y += OA.bosse(r, p.x); continue; }
      // Rien ne pousse au milieu d'un recoin.
      const rc = rel.find((r) => r.h < 0 && dansRelief(p.x, p.y, r, 0.35));
      if (rc && p.y < D(p.x) && p.y > OA.bordHaut(N, p.x) - 0.6) props.splice(i, 1);
    }
    // Devant une anse, les grands arbres et les bâtisses cacheraient le héros qui y entre : on dégage la vue.
    const HAUTS = new Set(['moulin', 'cypres', 'meule', 'arbre', 'chene', 'pin', 'olivier', 'chaumiere', 'hutte', 'eglise', 'rempart', 'totem', 'menhir', 'stalag']);
    for (const r of rel) if (r.h < 0) for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i];
      if (HAUTS.has(p.k) && p.x > r.x0 - 3.5 && p.x < r.x1 + 0.3 && p.y > D(p.x) + r.h - 1.2 && p.y < D(p.x) + 1) props.splice(i, 1);
    }
    // Sur les avancées : des arbres, des rochers, des stalagmites selon le lieu.
    const pousse = { megapole: 'borne', usine: 'borne', spatioport: 'borne', station: 'borne', sword: 'touffe', casino: 'barbele', pegasus: 'fougere', bocage: 'fougere', caures: 'souche', douaumont: 'barbele', voie: 'souche', morthomme: 'barbele', bivouac: 'pin', sokolnitz: 'touffe', pratzen: 'pin', etangs: 'touffe', re: 'touffe', saintmartin: 'touffe', marais: 'touffe', digue: 'touffe', lombardie: 'cypres', marignan: 'olivier', nuit: 'cypres', zivido: 'olivier', loire: 'chene', bastille: 'touffe', augustins: 'chene', tourelles: 'touffe', seine: 'arbre', abbaye: 'tombe', petitpont: 'arbre', cite: 'touffe', vallee: 'pin', fleuve: 'pin', trebie: 'pin', trasimene: 'olivier', steppe: 'touffe', grotte: 'stalag', foret: 'chene', nemeton: 'chene' }[N.decor] || 'roc';
    for (const r of rel) {
      if (r.h <= 0) { props.push({ k: 'roc', x: r.x1 - 0.6, y: OA.bordHaut(N, r.x1 - 0.6) + 0.45, z: 0, s: 0.55 }); continue; }
      for (let ix = Math.ceil(r.x0); ix < r.x1; ix++) for (let iy = Math.floor(D(ix)); iy < D(ix) + r.h; iy++) {
        const q = h2(ix + 5, iy + 50), x = ix + 0.5 + (h2(ix, iy + 7) - 0.5) * 0.4, y = iy + 0.5, bord = OA.bordHaut(N, x);
        if (y < D(x) || y > bord - 0.3) continue;
        if (q < (y > bord - 1.3 ? 0.25 : 0.5)) props.push({ k: pousse, x, y, z: 1, s: 0.75 + h2(ix + 9, iy) * 0.6 });
        else if (q > 0.85) props.push({ k: 'roc', x, y, z: 1, s: 0.6 + h2(ix, iy + 5) * 0.6 });
      }
    }
    // Les massifs : des amas de gros rochers au milieu du chemin, avec un arbre ou des broussailles selon le lieu.
    const coiffe = { megapole: 'lampadaire', usine: 'borne', spatioport: 'parabole', station: 'borne', sword: 'herisson', casino: 'barbele', pegasus: 'fougere', bocage: 'fougere', caures: 'souche', douaumont: 'barbele', voie: 'touffe', morthomme: 'barbele', bivouac: 'pin', sokolnitz: 'touffe', pratzen: 'pin', etangs: 'roc', re: 'touffe', saintmartin: 'pieu', marais: 'tasSel', digue: 'touffe', lombardie: 'touffe', marignan: 'touffe', nuit: 'touffe', zivido: 'touffe', loire: 'touffe', bastille: 'pieu', augustins: 'touffe', tourelles: 'touffe', seine: 'touffe', abbaye: 'croixPierre', petitpont: 'touffe', cite: 'touffe', trebie: 'pin', trasimene: 'touffe', grotte: 'stalag', steppe: 'touffe', foret: 'fougere', nemeton: 'fougere', vallee: 'pin', fleuve: 'pin' }[N.decor] || 'roc';
    for (const s of N.massifs || []) {
      // Un bras d'eau : des roseaux sur les bords, rien au milieu (l'eau est peinte avec le sol).
      if (s.eau) {
        if (N.heros !== 'pilote') for (let ix = s.x0; ix < s.x1; ix++) for (const iy of [s.y0, s.y1]) if (h2(ix + 3, iy + 7) < 0.45 && iy > 0.5 && iy < W - 0.5) props.push({ k: 'roseaux', x: ix + 0.5, y: iy + (iy === s.y0 ? -0.1 : 0.1), z: 0, s: 0.8 + h2(ix, iy) * 0.6 });
        continue;
      }
      // Une palissade ou une haie (les chicanes d'Orléans, le bocage) : une rangée serrée de pieux ou de buissons, sur toute sa longueur.
      if (s.mur) {
        for (let iy = s.y0 + 0.3; iy < s.y1 - 0.2; iy += 0.5) for (const dx of [0.3, 0.75]) {
          const x = s.x0 + dx + (h2(iy * 7, dx * 9) - 0.5) * 0.12;
          if (iy < OA.bordHaut(N, x) - 0.2 || iy > OA.bordBas(N, x) + 0.2) continue;
          props.push({ k: s.mur, x, y: iy + (dx > 0.5 ? 0.25 : 0), z: 0, s: (s.mur === 'pieu' ? 1.15 : 1.25) + h2(iy * 3, dx * 5) * 0.3 });
        }
        continue;
      }
      // Une pierre levée : un menhir seul, sur sa case.
      if (s.menhir) { props.push({ k: 'menhir', x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2, z: 0, s: 1.15 }); continue; }
      // Une meule de foin, dans les champs de Lombardie.
      if (s.meule) { props.push({ k: 'meule', x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2, z: 0, s: 1.1 }); continue; }
      for (let ix = s.x0; ix < s.x1; ix++) for (let iy = s.y0; iy < s.y1; iy++) {
        const q = h2(ix + 15, iy + 2), bord = ix === s.x0 || ix === s.x1 - 1 || iy === s.y0 || iy === s.y1 - 1;
        props.push({ k: 'roc', x: ix + 0.5 + (h2(ix, iy + 31) - 0.5) * 0.3, y: iy + 0.5 + (h2(ix + 31, iy) - 0.5) * 0.3, z: 0, s: (bord ? 1.9 : 2.5) + q * 0.7 });
        if (q > 0.55) props.push({ k: 'roc', x: ix + 0.25, y: iy + 0.8, z: 0, s: 1.1 + q * 0.5 });
      }
      // Au cœur du massif, ce qui pousse dans le pays.
      const cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2;
      props.push({ k: coiffe, x: cx + 0.1, y: cy - 0.1, z: 0.9, s: coiffe === 'pin' ? 0.7 : 1.2, v: 1, b: cy - cx + 0.6 });
      if (s.x1 - s.x0 > 2) props.push({ k: coiffe === 'pin' || coiffe === 'chene' ? 'roc' : coiffe, x: s.x0 + 0.8, y: s.y1 - 0.7, z: 0.8, s: 0.9, b: s.y1 - 0.7 - s.x0 - 0.8 + 0.5 });
    }
    // Les baies et les langues de terre : ce qui poussait sur la rive et se retrouve dans l'eau disparaît, et inversement.
    if (N.rives) for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i];
      if (p.k === 'colonne' || p.k === 'masque') continue;
      const yb = OA.bordBas(N, p.x);
      if ((p.y <= W + 0.3 && p.y > yb - 0.3) || (p.y > W + 0.3 && p.y < yb + 1.4)) props.splice(i, 1);
    }
    for (const p of props) if (p.b === undefined) p.b = p.y - p.x;
    // Les éclats de lumière sur l'eau : sur le lac en contrebas et sur les bras d'eau du chemin.
    for (let i = 0; i < L * 3; i++) {
      const x = -10 + h2(i, 401) * (L + 10), yb = Math.min(W, OA.bordBas(N, x));
      const y = yb + 1.6 + h2(i, 402) * (8 + W - yb);
      if (y > OA.bordBas(N, x) + 1.5) reflets.push({ x, y, z: -0.6, ph: h2(i, 403) * 6.28, v: 0.8 + h2(i, 404) * 1.6, l: 1 + Math.floor(h2(i, 405) * 3) });
    }
    for (const s of N.massifs || []) if (s.eau) {
      const nb = Math.round((s.x1 - s.x0) * (s.y1 - s.y0) * 1.5);
      for (let i = 0; i < nb; i++) reflets.push({ x: s.x0 + 0.2 + h2(i + s.x0, s.y0 + 7) * (s.x1 - s.x0 - 0.4), y: s.y0 + 0.2 + h2(s.y1, i + 9) * (s.y1 - s.y0 - 0.4), z: 0, ph: h2(i, s.x1) * 6.28, v: 0.8 + h2(s.x0, i) * 1.6, l: 1 + Math.floor(h2(i, 77) * 2) });
    }
    cam.x = (depart ? depart.x : 2) + 1.6; cam.y = W / 2;
  }

  // ---------- Petits outils de tracé ----------
  const ligne = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const disque = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); };
  const ovale = (x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); ctx.fill(); };
  function poly(pts) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); }
  function solPoly(pts, z) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { const p = proj(pts[i], pts[i + 1], z); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); } ctx.closePath(); }
  function cercleSol(x, y, r) { ctx.beginPath(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * 6.2832, p = proj(x + Math.cos(a) * r, y + Math.sin(a) * r, 0); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); } ctx.closePath(); }
  function secteurSol(x, y, ang, demi, r, z) {
    ctx.beginPath();
    let p = proj(x, y, z); ctx.moveTo(p[0], p[1]);
    for (let i = 0; i <= 12; i++) { const a = ang - demi + (i / 12) * demi * 2; p = proj(x + Math.cos(a) * r, y + Math.sin(a) * r, z); ctx.lineTo(p[0], p[1]); }
    ctx.closePath();
  }
  function couloirSol(x, y, ax, ay, lon, larg) {
    const nx = -ay * larg / 2, ny = ax * larg / 2;
    solPoly([x + nx, y + ny, x + ax * lon + nx, y + ay * lon + ny, x + ax * lon - nx, y + ay * lon - ny, x - nx, y - ny], 0);
  }

  // ---------- Le pixel art : bruit, tramage ----------
  function hs(i, j) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vn(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = hs(ix, iy), b = hs(ix + 1, iy), c = hs(ix, iy + 1), d = hs(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1 + 17, y * 2.1 + 5) * 0.3 + vn(x * 4.3 + 3, y * 4.3 + 29) * 0.15;
  // La trame de Bayer : un motif régulier qui mélange deux couleurs voisines sans flou.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  function poser(o, rampe, v, by) {
    let i = Math.floor(v * (rampe.length - 1) + by);
    if (i < 0) i = 0; else if (i >= rampe.length) i = rampe.length - 1;
    const c = rampe[i]; o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
  }
  // Les cellules de Voronoï : des dalles de pierre, des plaques de glace.
  const VO = { e: 0, id: 0, db: 0 };
  function voro(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = ix + i, cy = iy + j, px = cx + 0.1 + hs(cx, cy) * 0.8, py = cy + 0.1 + hs(cy + 7, cx + 3) * 0.8;
      const d = (px - x) * (px - x) + (py - y) * (py - y);
      if (d < d1) { d2 = d1; d1 = d; VO.id = hs(cx + 11, cy - 5); VO.db = (py - y) - (px - x); } else if (d < d2) d2 = d;
    }
    VO.e = Math.sqrt(d2) - Math.sqrt(d1);
  }
  // Un brin d'herbe passe-t-il par ce pixel ? Renvoie sa hauteur relative (0 au pied, 1 à la pointe), ou -1.
  function brin(px, py, dens, haut) {
    if (dens <= 0) return -1;
    for (let k = 0; k < 3; k++) {
      const cy = Math.floor(py / 3) + k;
      for (let kx = -1; kx <= 1; kx++) {
        const cx = Math.floor(px / 4) + kx;
        if (hs(cx * 3 + 1, cy * 7 + 2) > dens) continue;
        const rx = cx * 4 + Math.floor(hs(cx, cy + 99) * 4), ry = cy * 3 + Math.floor(hs(cy, cx + 55) * 3);
        const hg = 2 + Math.floor(hs(cx + 5, cy + 3) * haut);
        if (py > ry || py <= ry - hg) continue;
        const pente = hs(cx + 9, cy + 1) < 0.5 ? -1 : 1;
        if (px === rx + pente * Math.floor((ry - py) / 3)) return (ry - py) / hg;
      }
    }
    return -1;
  }

  // ---------- Les détails du sol, d'après la planche de Tanguy (graphisme/references/decor-sols.webp) ----------
  // Par décor : touffes d'herbe, fleurs, feuilles mortes, mousse, flaques sur le chemin, traces de pas dans la neige.
  const DETAILS = {
    vallee: { touffes: 0.14, pas: true }, fleuve: { pas: true }, steppe: { touffes: 0.5 }, grotte: {},
    foret: { touffes: 0.12, feuilles: 0.3, mousse: 0.16, flaques: 0.74 }, nemeton: { touffes: 0.1, mousse: 0.3, fleurs: 0.05, flaques: 0.76 },
    trebie: { touffes: 0.2, flaques: 0.7, pas: true }, trasimene: { touffes: 0.28, fleurs: 0.2 },
    seine: { touffes: 0.2, feuilles: 0.28, flaques: 0.74 }, abbaye: { touffes: 0.08, mousse: 0.22 },
    petitpont: { touffes: 0.15, flaques: 0.6, pas: true }, cite: { touffes: 0.18, flaques: 0.8 },
    loire: { touffes: 0.26, fleurs: 0.22 }, bastille: { touffes: 0.1, flaques: 0.6, pas: true }, augustins: { touffes: 0.12, fleurs: 0.06 }, tourelles: { touffes: 0.14, flaques: 0.8 },
    megapole: { flaques: 0.62 }, usine: { flaques: 0.85 }, spatioport: {}, station: {},
    sword: { touffes: 0.12, flaques: 0.7, pas: true }, casino: { touffes: 0.06, flaques: 0.6, pas: true }, pegasus: { touffes: 0.3, fleurs: 0.1 }, bocage: { touffes: 0.3, fleurs: 0.16 },
    caures: { touffes: 0.06, flaques: 0.6, pas: true }, douaumont: { touffes: 0.02, flaques: 0.5, pas: true }, voie: { touffes: 0.1, flaques: 0.7 }, morthomme: { touffes: 0.02, flaques: 0.55, pas: true },
    bivouac: { touffes: 0.06, pas: true }, sokolnitz: { touffes: 0.06, pas: true, flaques: 0.8 }, pratzen: { touffes: 0.08, pas: true }, etangs: { touffes: 0.04, flaques: 0.6 },
    re: { touffes: 0.3, fleurs: 0.08 }, saintmartin: { touffes: 0.12, flaques: 0.65, pas: true }, marais: { touffes: 0.2, flaques: 0.72 }, digue: { touffes: 0.1, flaques: 0.7 },
    lombardie: { touffes: 0.3, fleurs: 0.1 }, marignan: { touffes: 0.16, flaques: 0.7, pas: true }, nuit: { touffes: 0.2, flaques: 0.6 }, zivido: { touffes: 0.22, fleurs: 0.12, flaques: 0.76 },
  };
  const DT = () => DETAILS[N.decor] || {};
  // Un motif posé sur une grille de l'écran : une case sur quelques-unes porte un objet ;
  // MC donne la position du pixel par rapport au centre de l'objet, et un nombre propre à l'objet.
  const MC = { dx: 0, dy: 0, id: 0 };
  function cellule(px, py, cw, chh, dens, g, marge) {
    const cx = Math.floor(px / cw), cy = Math.floor(py / chh);
    if (hs(cx * 13 + g, cy * 7 - g) > dens) return false;
    const ox = Math.floor(cx * cw + marge + hs(cx + g, cy + 31) * (cw - 2 * marge)), oy = Math.floor(cy * chh + marge + hs(cy + g, cx + 17) * (chh - 2 * marge));
    MC.dx = px - ox; MC.dy = py - oy; MC.id = hs(cx + 3 * g, cy + 5); return true;
  }
  // Une touffe d'herbe en éventail : des brins qui partent du même pied, clairs au bout, une ombre au pied.
  function touffe(px, py, dens, g) {
    if (!dens || !cellule(px, py, 18, 12, dens, g, 7)) return -1;
    const h = 6 + Math.floor(MC.id * 6), up = -MC.dy;
    if (up < 0) return up > -2 && Math.abs(MC.dx) < 4 ? 0.04 : -1;
    if (up > h) return -1;
    for (let k = -3; k <= 3; k++) {
      const hk = h - Math.abs(k) * 1.2 - (k & 1 ? 1 : 0), xb = k * (0.35 + (up / h) * 1.5) + (up / h) * (up / h) * (k > 0 ? 1 : k < 0 ? -1 : 0.6);
      if (up <= hk && Math.abs(MC.dx - xb) < 0.65) return 0.28 + (up / hk) * 0.7 - (k & 1 ? 0.1 : 0);
    }
    return -1;
  }
  // Un caillou : clair dessus, sombre dessous, son ombre sur la terre.
  function caillou(px, py, dens, g, rmax) {
    if (!cellule(px, py, 11, 7, dens, g, 3)) return -1;
    const rx = 1.4 + MC.id * rmax, ry = Math.max(1, rx * 0.62), q = (MC.dx / rx) ** 2 + (MC.dy / ry) ** 2;
    if (q > 1) return MC.dy > 0 && (MC.dx / rx) ** 2 + ((MC.dy - 1.2) / ry) ** 2 <= 1 ? 0 : -1;
    return MC.dy < -ry * 0.35 ? 0.95 : MC.dy < ry * 0.3 ? 0.66 : 0.4;
  }
  const C_FLEUR = [[240, 236, 214], [236, 200, 70]], C_COEUR = [[222, 170, 50], [196, 120, 36]], C_TIGE = [58, 92, 40];
  const C_FEUILLE = [[198, 108, 40], [160, 84, 34], [214, 158, 58]];
  const posC = (o, c, f = 1) => { o[0] = c[0] * f; o[1] = c[1] * f; o[2] = c[2] * f; };
  // Les petits détails posés sur l'herbe : fleur, feuille morte, coussin de mousse, touffe. Renvoie vrai si le pixel est pris.
  function detailHerbe(px, py, by, o, rampe) {
    const D = DT();
    if (D.mousse && cellule(px, py, 22, 14, D.mousse, 41, 8)) {
      const r = 4.5 + MC.id * 3.5, q = (MC.dx / r) ** 2 + (MC.dy / (r * 0.6)) ** 2;
      if (q <= 1) { poser(o, rampe, q > 0.7 && MC.dy > 0 ? 0.3 : MC.dy < -r * 0.2 ? 0.95 : 0.72, by); return true; }
    }
    // Les feuilles mortes tombent par tas : grandes, lobées, une nervure sombre, plus claires côté lumière.
    if (D.feuilles && vn(px * 0.025, py * 0.05) > 0.5 && cellule(px, py, 15, 10, D.feuilles, 23, 5)) {
      const a = Math.abs(MC.dx), b = Math.abs(MC.dy), r = 3 + MC.id * 1.6;
      if (a * 0.55 + b * 1.05 <= r || (a <= r + 1.5 && b === 0) || (a === 0 && b <= r * 0.9 + 0.5) || (a === b && a <= r * 0.75)) {
        const c = C_FEUILLE[Math.floor(MC.id * 3)];
        posC(o, c, (MC.dx === 0 || MC.dy === 0) && a + b > 0 && a + b < r ? 0.66 : MC.dx + MC.dy < 0 ? 1.12 : 0.88); return true;
      }
    }
    if (D.fleurs && vn(px * 0.03 + 7, py * 0.06) > 0.6 && cellule(px, py, 8, 6, D.fleurs * 2.6, 57, 2)) {
      const a = Math.abs(MC.dx), b = Math.abs(MC.dy), t = MC.id < 0.55 ? 0 : 1;
      if (a + b === 0) { posC(o, C_COEUR[t]); return true; }
      if (a + b === 1) { posC(o, C_FLEUR[t], MC.dy > 0 || MC.dx > 0 ? 0.86 : 1); return true; }
      if (MC.dx === 0 && MC.dy === 2) { posC(o, C_TIGE); return true; }
    }
    const tf = touffe(px, py, D.touffes, 3);
    if (tf >= 0) { poser(o, rampe, tf, by); return true; }
    return false;
  }

  // ---------- Le sol, texturé pixel par pixel ----------
  // On retrouve, pour chaque pixel de l'écran, la surface qu'il montre : le plateau, la paroi, le chemin, la berge ou l'eau.
  function texel(px, py, o) {
    const L = N.longueur, W = N.largeur, R = T.R, a = px / TW, b = py / TH, by = BAYER[(py & 3) * 4 + (px & 3)];
    const b1 = b + TZ / TH, x1 = (a - b1) / 2, y1 = (a + b1) / 2;
    if (x1 < L) { const h1 = bH(x1); if (y1 < h1) return plateau(x1, y1, px, py, by, o, y1 - h1); }
    const x = (a - b) / 2, y = (a + b) / 2;
    if (x >= L) return chemin(x, W / 2, px, py, by, o);
    if (y < HMAX) {
      // Le rayon descend du haut de la paroi vers le sol : là où il entre pour la première fois dans la roche, on voit la paroi.
      const dedans = (z) => { const bz = b + z * TZ / TH, xx = (a - bz) / 2; return xx < L && (a + bz) / 2 < bH(xx); };
      let zp = 1;
      for (let i = 1; i <= 8; i++) {
        const z = 1 - i / 8;
        if (!dedans(z)) { zp = z; continue; }
        let hi = zp, lo = z;
        for (let k = 0; k < 6; k++) { const m = (hi + lo) / 2; if (dedans(m)) lo = m; else hi = m; }
        const zh = (hi + lo) / 2, bz = b + zh * TZ / TH, xh = (a - bz) / 2, yh = (a + bz) / 2;
        paroi(xh + yh * 0.6, zh, px, py, by, o);
        // La paroi tournée vers la gauche (là où le bord monte vers la droite) est dans l'ombre.
        const pente = (bH(xh + 0.12) - bH(xh - 0.12)) / 0.24;
        if (pente > 0) { const f = 1 - 0.26 * Math.min(1, pente / 1.5); o[0] *= f; o[1] *= f; o[2] *= Math.min(1, f * 1.08); }
        return;
      }
    }
    if (y < bB(x) + 1) return chemin(x, y, px, py, by, o);
    // La berge : une pente qui descend de 0,6 jusqu'à l'eau. Le rayon y entre là où il repasse sous le bord.
    const terre = (z) => { const bz = b + z * TZ / TH, xx = (a - bz) / 2; return (a + bz) / 2 < bB(xx) + 1; };
    let zp = 0;
    for (let i = 1; i <= 6; i++) {
      const z = -0.6 * i / 6;
      if (!terre(z)) { zp = z; continue; }
      let hi = zp, lo = z;
      for (let k = 0; k < 6; k++) { const m = (hi + lo) / 2; if (terre(m)) lo = m; else hi = m; }
      const zh = (hi + lo) / 2, xh = (a - (b + zh * TZ / TH)) / 2;
      berge(xh, -zh / 0.6, px, py, by, o);
      const pente = (bB(xh + 0.12) - bB(xh - 0.12)) / 0.24;
      if (pente > 0) { const f = 1 - 0.26 * Math.min(1, pente / 1.5); o[0] *= f; o[1] *= f; o[2] *= f; }
      return;
    }
    const bm = b - 0.6 * TZ / TH;
    return eau((a - bm) / 2, (a + bm) / 2, px, py, by, o);
  }
  function herbe(x, y, px, py, by, o, rampe, dens, haut) {
    if (dens > 0 && detailHerbe(px, py, by, o, rampe)) return;
    let v = 0.36 + (fbm(x * 0.9, y * 0.9) - 0.5) * 0.6;
    const g = brin(px, py, dens * (0.55 + fbm(x * 0.4 + 9, y * 0.4) * 0.9), haut);
    if (g >= 0) v = g < 0.2 ? v - 0.2 : 0.5 + g * 0.5;
    poser(o, rampe, v, by);
  }
  // Le sol du futur : des plaques de métal carrées, les joints sombres, un liseré clair, des rivets.
  function plaques(x, y, by, o, rampe) {
    const fu = x - Math.floor(x), fw = y - Math.floor(y);
    let v = 0.46 + (h2(Math.floor(x), Math.floor(y)) - 0.5) * 0.18 + (fbm(x * 3, y * 3) - 0.5) * 0.14;
    if (fu < 0.035 || fw < 0.035) v = 0.04;
    else if (fu < 0.075 || fw < 0.075) v += 0.22;
    else if (fu > 0.93 || fw > 0.93) v -= 0.12;
    if ((Math.abs(fu - 0.14) < 0.03 || Math.abs(fu - 0.86) < 0.03) && (Math.abs(fw - 0.14) < 0.03 || Math.abs(fw - 0.86) < 0.03)) v = 0.95;
    poser(o, rampe, v, by);
  }
  function dalles(x, y, by, o, rampe, k) {
    voro(x * k, y * k);
    let v = 0.42 + (VO.id - 0.5) * 0.32 + (fbm(x * 3, y * 3) - 0.5) * 0.28;
    if (VO.e < 0.06) v = 0.0;
    else if (VO.e < 0.15) v += VO.db > 0 ? 0.2 : -0.14; // le rebord éclairé d'un côté, dans l'ombre de l'autre
    poser(o, rampe, v, by);
  }
  function glace(x, y, by, o, rampe) {
    let v = 0.5 + (fbm(x * 0.5, y * 0.5) - 0.5) * 0.55 + (vn(x * 0.35 + 3, y * 4) - 0.5) * 0.25;
    voro(x * 0.55, y * 0.55);
    if (VO.e < 0.025) v = 0.98;
    else if (VO.e < 0.05) v -= 0.18;
    poser(o, rampe, v, by);
  }
  function neige(x, y, by, o, rampe) {
    let v = 0.62 + (fbm(x * 0.7, y * 0.7) - 0.5) * 0.45 + (vn(x * 2.5, y * 2.5) - 0.5) * 0.12;
    if (DT().pas) {
      // Des traces de pas qui traversent la neige, par endroits : l'empreinte creusée, l'ombre sur le bord du haut.
      const k = Math.floor(y / 2.6);
      if (hs(k, 404) < 0.5) {
        const yt = k * 2.6 + 1.3 + Math.sin(x * 0.25 + k) * 0.45, st = Math.floor(x / 0.44), fx = x - (st + 0.5) * 0.44, fy = y - yt - (st & 1 ? 0.12 : -0.12);
        if (vn(x * 0.12, k * 3.1) > 0.48 && (fx * fx) / 0.018 + (fy * fy) / 0.0045 < 1) v = fy < 0 ? 0.28 : 0.5;
      }
    }
    poser(o, rampe, v, by);
  }
  function plateau(x, y, px, py, by, o, yb = y) {
    const R = T.R, bord = yb > -0.13;
    if (T.solHaut === 'pierre') { dalles(x, y, by, o, R.haut, 1.1); if (bord) { o[0] += 18; o[1] += 14; o[2] += 10; } return; }
    if (T.solHaut === 'herbe') { herbe(x, y, px, py, by, o, R.haut, T.brins[0] * 1.15, T.brins[1] + 2); if (bord) poser(o, R.haut, 0.85, by); return; }
    // La neige de la forêt, percée de touffes d'herbe.
    const n = fbm(x * 0.45 + 20, y * 0.45);
    if (n + (by - 0.5) * 0.12 > 0.62 && N.decor === 'vallee') herbe(x, y, px, py, by, o, R.herbe, 0.4, 2);
    else neige(x, y, by, o, R.haut);
    if (bord) poser(o, R.neige, 0.95, by);
  }
  // Un bras d'eau posé sur le chemin (massif « eau ») : la berge de galets, puis l'eau froide, plus sombre au pied de la berge.
  function brasDEau(x, y, m = 0.16) {
    const M = N.massifs;
    if (M) for (const s of M) if (s.eau && x > s.x0 - m && x < s.x1 + m && y > s.y0 - m && y < s.y1 + m) return s;
    return null;
  }
  function chemin(x, y, px, py, by, o) {
    const R = T.R, W = N.largeur, yb = bB(x);
    const be = y < yb ? brasDEau(x, y, 0.5) : null;
    if (be) {
      // La forme de la mare : un rectangle aux coins arrondis, au bord irrégulier. d : la distance au bord, négative dans l'eau.
      const r = Math.min(0.6, (be.x1 - be.x0) / 2 - 0.05, (be.y1 - be.y0) / 2 - 0.05);
      const qx = Math.abs(x - (be.x0 + be.x1) / 2) - ((be.x1 - be.x0) / 2 - r), qy = Math.abs(y - (be.y0 + be.y1) / 2) - ((be.y1 - be.y0) / 2 - r);
      const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r + (fbm(x * 2.6, y * 2.6) - 0.5) * 0.26;
      if (d >= 0) {
        // Autour de l'eau, un anneau de vase mouillée, plus sombre au ras de l'eau ; plus loin, le sol ordinaire.
        if (d < 0.3) { poser(o, R.berge, 0.2 + d * 1.1 + (hs(Math.floor(x * 9), Math.floor(y * 9)) - 0.5) * 0.3, by); return; }
      } else {
        // L'eau est un peu plus basse que le sol : sur la rive d'en face (en haut de l'écran), on voit le talus de terre,
        // puis l'ombre qu'il jette sur l'eau ; sur la rive proche, un liseré d'écume.
        const loin = Math.min(y - be.y0, be.x1 - x) < Math.min(be.y1 - y, x - be.x0);
        if (loin && d > -0.2) { poser(o, R.berge, 0.48 + d * 1.4 + (vn(x * 4, y * 4) - 0.5) * 0.2, by); return; }
        let v = 0.42 + (fbm(x * 0.5, y * 0.5) - 0.5) * 0.3 - 0.22 * Math.max(0, 1 + d / 0.9);
        if (loin && d > -0.45) v -= 0.2;
        if (!loin && d > -0.09) v = 0.88;
        else if (!loin && d > -0.16 && vn(x * 7, y * 7) > 0.5) v = 0.7;
        const w = vn(px * 0.07, py * 0.42);
        if (w > 0.8) v += 0.42; else if (w > 0.74) v += 0.18;
        if (hs(Math.floor(x * 3), Math.floor(y * 3)) > 0.97) v = 0.9; // un bloc de glace qui dérive
        poser(o, R.eau, v, by); return;
      }
    }
    if (y >= yb) { // le rebord, côté eau
      poser(o, R.berge, 0.55 + (fbm(x * 2, y * 2) - 0.5) * 0.5 + (y > yb + 0.8 ? -0.25 : 0), by); return;
    }
    // Le chemin de terre serpente : il s'écarte des avancées de roche et des baies.
    let av = 0, ab = 0;
    for (let k = -3; k <= 3; k++) { av += Math.max(0, bH(x + k * 0.9)); ab += Math.min(W, bB(x + k * 0.9)); }
    const centre = (av / 7 + ab / 7) / 2 + Math.sin(x * 0.21) * 1.2;
    const dc = Math.abs(y + 0.5 - centre) + (fbm(x * 1.4, y * 1.4) - 0.5) * 1.1;
    if (dc < 1.35) {
      let v = 0.46 + (fbm(x * 1.1, y * 1.1) - 0.5) * 0.45 + (vn(x * 0.8, y * 6) - 0.5) * 0.3;
      if (dc > 1.05) v -= 0.18;
      const D = DT();
      if (D.flaques && dc < 1.0) {
        // Une flaque dans une ornière : un bord de boue sombre, l'eau claire qui reflète le ciel.
        const f = fbm(x * 0.8 + 40, y * 1.1 + 11);
        if (f > D.flaques) {
          if (f < D.flaques + 0.025) { poser(o, R.terre, 0.02, by); return; }
          const w = vn(px * 0.09, py * 0.5);
          poser(o, R.eau, 0.62 + (f - D.flaques) * 1.2 + (w > 0.78 ? 0.25 : 0), by); return;
        }
      }
      if (T.sol !== 'glace') { const c = caillou(px, py, 0.13, 5, 2.4); if (c >= 0) { poser(o, R.falaise, c, by); return; } }
      const cail = hs(Math.floor(x * 7), Math.floor(y * 9));
      if (cail > 0.985) v = 0.95; else if (cail > 0.975) v = 0.1;
      poser(o, R.terre, v, by); return;
    }
    if (T.sol === 'metal') return plaques(x, y, by, o, R.herbe);
    if (T.sol === 'pierre') return dalles(x, y, by, o, R.herbe, 1.25);
    if (T.sol === 'glace') {
      const n = Math.sin(x * 0.35 + Math.sin(y * 0.5) * 1.3) + Math.sin(y * 0.6 + x * 0.15) + (fbm(x * 2, y * 2) - 0.5) * 0.6;
      if (n + (by - 0.5) * 0.3 > 1.0) return neige(x, y, by, o, R.neige);
      return glace(x, y, by, o, R.herbe);
    }
    const n = Math.sin(x * 0.35 + Math.sin(y * 0.5) * 1.3) + Math.sin(y * 0.6 + x * 0.15) + (fbm(x * 2, y * 2) - 0.5) * 0.7;
    if (n + (by - 0.5) * 0.3 > 1.05) return N.decor === 'steppe' ? herbe(x, y, px, py, by, o, R.neige, 0.3, 3) : neige(x, y, by, o, R.neige);
    herbe(x, y, px, py, by, o, R.herbe, T.brins[0], T.brins[1]);
  }
  // La paroi verticale sous le plateau : des strates, des fissures, l'ombre au pied, la neige ou l'herbe qui déborde en haut.
  function paroi(u, v, px, py, by, o) {
    const R = T.R;
    const lev = 0.92 - hs(px >> 1, 77) * 0.08 - (hs(px >> 2, 78) > 0.85 ? 0.12 : 0);
    if (v > lev) { poser(o, R.haut, v > 0.97 ? 0.75 : 0.42, by); return; }
    let w = 0.5 + (vn(u * 1.6, v * 4) - 0.5) * 0.45 + (vn(u * 6, v * 14) - 0.5) * 0.2;
    const st = (v * 3.3 + vn(u * 0.7, 3) * 0.9) % 1;
    if (st < 0.1) w -= 0.3; else if (st < 0.18) w += 0.14;
    if (hs(Math.floor(u * 6), 31) > 0.82 && Math.abs((u * 6) % 1 - 0.5) < 0.09) w -= 0.35;
    w -= (1 - v) * 0.3 + (v > lev - 0.06 ? 0.25 : 0);
    poser(o, R.falaise, w, by);
  }
  function berge(u, t, px, py, by, o) {
    let w = 0.55 + (vn(u * 2, t * 3) - 0.5) * 0.4 - t * 0.35;
    if ((t * 2.2 + vn(u, 9) * 0.6) % 1 < 0.12) w -= 0.25;
    if (t > 0.86) w = 0.05;
    poser(o, T.R.berge, w, by);
  }
  function eau(x, y, px, py, by, o) {
    const R = T.R, W = bB(x);
    if (T.eau === 'glace') return glace(x, y, by, o, R.glace);
    let v = 0.32 + (fbm(x * 0.35, y * 0.35) - 0.5) * 0.3;
    v -= 0.3 * Math.max(0, 1 - (y - W - 1) / 0.9); // l'ombre de la berge sur l'eau
    const w = vn(px * 0.07, py * 0.42);
    if (w > 0.8) v += 0.45; else if (w > 0.74) v += 0.2;
    poser(o, R.eau, v, by);
  }

  // Le sol est cuit par morceaux de 256 pixels, une fois pour toutes, puis simplement recopié.
  const CH = 256, morceaux = new Map(), TX = [0, 0, 0];
  function morceau(cx, cy) {
    const k = (cx + 5000) * 10000 + cy + 5000;
    let m = morceaux.get(k);
    if (!m) {
      const c = document.createElement('canvas'); c.width = c.height = CH;
      const g = c.getContext('2d');
      m = { c, g, im: g.createImageData(CH, CH), row: 0, x0: cx * CH, y0: cy * CH };
      morceaux.set(k, m);
    }
    return m;
  }
  function cuire(m, rangs) {
    if (!m.im) return;
    const d = m.im.data, fin = Math.min(CH, m.row + rangs);
    for (let j = m.row; j < fin; j++) for (let i = 0; i < CH; i++) {
      texel(m.x0 + i, m.y0 + j, TX);
      const q = (j * CH + i) * 4;
      d[q] = TX[0]; d[q + 1] = TX[1]; d[q + 2] = TX[2]; d[q + 3] = 255;
    }
    m.row = fin;
    if (fin === CH) { m.g.putImageData(m.im, 0, 0); m.im = null; }
  }

  function dessinerSol(vue, tps) {
    const cx0 = Math.floor(vue.x0 / CH), cx1 = Math.floor(vue.x1 / CH), cy0 = Math.floor(vue.y0 / CH), cy1 = Math.floor(vue.y1 / CH);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const m = morceau(cx, cy);
      cuire(m, CH);
      ctx.drawImage(m.c, m.x0, m.y0);
    }
    // On prépare à l'avance, un peu à chaque image, les morceaux juste hors de l'écran.
    let budget = 40;
    for (let cy = cy0 - 1; cy <= cy1 + 1 && budget > 0; cy++) for (const cx of [cx1 + 1, cx0 - 1, cx1 + 2]) {
      const m = morceau(cx, cy);
      if (m.im) { cuire(m, budget); budget = 0; break; }
    }
    // Des reflets qui scintillent sur l'eau libre.
    if (T.eau === 'eau') {
      const W = N.largeur;
      ctx.fillStyle = N.decor === 'grotte' ? '#3a5770' : '#a8c4d2';
      const pas = 22;
      for (let gx = Math.floor(vue.x0 / pas) * pas; gx < vue.x1; gx += pas) for (let gy = Math.floor(vue.y0 / pas) * pas; gy < vue.y1; gy += pas) {
        const r = hs(gx, gy);
        if (r < 0.7) continue;
        const a = gx / TW, b = (gy - 0.6 * TZ) / TH;
        if ((a + b) / 2 < bB((a - b) / 2) + 1.4) continue;
        const f = Math.sin(tps * 2.2 + r * 40);
        if (f < 0.55) continue;
        ctx.fillRect(gx + Math.round(r * 12), gy, f > 0.85 ? 4 : 2, 1);
      }
    }
    // Quelques os sur le chemin.
    const L = N.longueur, W = N.largeur;
    const xMin = Math.max(0, Math.floor((vue.aMin - vue.bMax) / 2) - 1), xMax = Math.min(L - 1, Math.ceil((vue.aMax - vue.bMin) / 2) + 1);
    ctx.fillStyle = '#e4ddcc';
    for (let ix = xMin; ix <= xMax; ix++) for (let iy = 0; iy < W; iy++) {
      const r = h2(ix + 31, iy + 17);
      if (r > 0.09 || r < 0.065 || iy < bH(ix + 0.5) + 0.3 || iy > bB(ix + 0.5) - 1) continue;
      const p = proj(ix + 0.3 + r * 4, iy + 0.5, 0), x = Math.round(p[0]), y = Math.round(p[1]);
      ctx.fillRect(x - 4, y, 8, 1); ctx.fillRect(x - 5, y - 1, 2, 3); ctx.fillRect(x + 3, y - 1, 2, 3);
      ctx.fillStyle = '#7d7466'; ctx.fillRect(x - 3, y + 1, 7, 1); ctx.fillStyle = '#e4ddcc';
    }
  }

  // ---------- Les décors cuits : bords nets, relief, contour ----------
  let masque = new Uint8Array(0);
  const lum8 = (d, p) => d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11;
  // Rend une petite image « pixel art » : chaque pixel est plein ou vide, les bords en haut à droite prennent la lumière,
  // ceux d'en bas à gauche l'ombre, les détails sont cernés d'un trait sombre à l'intérieur, et le tout d'un contour.
  function pixeliser(d, w, h, contour, relief) {
    if (masque.length < w * h) masque = new Uint8Array(w * h);
    const m = masque; m.fill(0, 0, w * h);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let i = 0, p = 3; i < w * h; i++, p += 4) {
      const a = d[p];
      if (!a) continue;
      if (a < 110) { d[p] = 0; continue; }
      // (getImageData rend déjà les couleurs sans la transparence : les multiplier encore blanchissait les pixels du bord.)
      d[p] = 255; m[i] = 1;
      const x = i % w, y = (i / w) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return null;
    if (relief) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * w + x;
        if (!m[i]) continue;
        const p = i * 4;
        const haut = y > 0 && m[i - w], droite = x < w - 1 && m[i + 1], bas = y < h - 1 && m[i + w], gauche = x > 0 && m[i - 1];
        let f = 1, add = 0;
        if (!haut || !droite) { f = 1.1; add = 4; } // la lumière sur l'arête : douce, pour ne pas semer de pixels blancs
        else if (!bas || !gauche) f = 0.7;
        else if (relief > 1) {
          // Un trait sombre là où deux matières de clarté très différente se touchent.
          const l = lum8(d, p);
          if ((m[i + 1] && lum8(d, p + 4) - l > 75) || (m[i + w] && lum8(d, p + w * 4) - l > 75)) f = 0.62;
        }
        if (f !== 1) { d[p] = Math.min(255, d[p] * f + add); d[p + 1] = Math.min(255, d[p + 1] * f + add); d[p + 2] = Math.min(255, d[p + 2] * f + add * 0.6); }
      }
    }
    if (contour) {
      for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x1 + 1); x++) {
        const i = y * w + x;
        if (m[i]) continue;
        // Le contour prend une teinte très sombre de la couleur qu'il borde (un rouge sombre contre la tunique,
        // un brun contre la peau) : plus fin qu'un noir uniforme, comme dans le pixel art soigné.
        const v = x > 0 && m[i - 1] ? i - 1 : x < w - 1 && m[i + 1] ? i + 1 : y > 0 && m[i - w] ? i - w : y < h - 1 && m[i + w] ? i + w : -1;
        if (v >= 0) {
          const p = i * 4, q = v * 4;
          d[p] = 14 + d[q] * 0.2; d[p + 1] = 10 + d[q + 1] * 0.16; d[p + 2] = 10 + d[q + 2] * 0.16; d[p + 3] = 255;
        }
      }
    }
    return [Math.max(0, x0 - 1), Math.max(0, y0 - 1), Math.min(w - 1, x1 + 1), Math.min(h - 1, y1 + 1)];
  }
  const cacheDecor = new Map(), DW = 320, DH = 340, DAX = 140, DAY = 300;
  function decorCuit(cle, dessiner, contour) {
    let c = cacheDecor.get(cle);
    if (c) return c;
    c = document.createElement('canvas'); c.width = DW; c.height = DH;
    const g = c.getContext('2d', { willReadFrequently: true }), avant = ctx;
    g.setTransform(1, 0, 0, 1, DAX, DAY);
    ctx = g;
    try { dessiner(); } finally { ctx = avant; }
    const im = g.getImageData(0, 0, DW, DH);
    pixeliser(im.data, DW, DH, contour, contour ? 2 : 0);
    g.putImageData(im, 0, 0);
    cacheDecor.set(cle, c);
    return c;
  }
  function poserDecor(cle, x, y, z, dessiner, contour = true, dy = 0) {
    const p = proj(x, y, z), c = decorCuit(cle, dessiner, contour);
    ctx.drawImage(c, Math.round(p[0]) - DAX, Math.round(p[1] + dy) - DAY);
  }

  // Les motifs de roche des parois : faces sombre et claire, et le dessus.
  let motifs = null;
  function motifRoche(rampe, decal, dessus) {
    const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data;
    const vnP = (x, y, P) => { // un bruit qui se raccorde sur les bords du motif
      const ix = Math.floor(x), iy = Math.floor(y);
      let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const H = (i, j) => hs(((i % P) + P) % P, ((j % P) + P) % P);
      const a = H(ix, iy), b = H(ix + 1, iy), cc = H(ix, iy + 1), dd = H(ix + 1, iy + 1);
      return a + (b - a) * fx + (cc - a) * fy + (a - b - cc + dd) * fx * fy;
    };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const by = BAYER[(y & 3) * 4 + (x & 3)];
      let v = 0.5 + decal + (vnP(x / 16, y / (dessus ? 16 : 8), 8) - 0.5) * 0.5 + (vnP(x / 4, y / 4, 32) - 0.5) * 0.18;
      if (!dessus) { const st = (y + Math.floor(vnP(x / 32, 0.5, 4) * 10)) % 16; if (st === 0) v -= 0.3; else if (st === 1) v += 0.12; }
      else { voro(x / 18, y / 18); if (VO.e < 0.05) v -= 0.3; }
      poser(TX, rampe, v, by);
      const q = (y * n + x) * 4; d[q] = TX[0]; d[q + 1] = TX[1]; d[q + 2] = TX[2]; d[q + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return ctx.createPattern(c, 'repeat');
  }

  // ---- Le décor d'après les planches de Tanguy (graphisme/references/decor-arbres.webp, decor-rochers.webp) ----
  const clarte = (h) => { const v = parseInt(h.slice(1), 16); return ((v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255; };
  // Une touffe de feuillage : une boule sombre couverte de petites feuilles, plus claires vers la lumière (en haut à gauche).
  // F : quatre tons, du plus sombre au reflet. l : la forme des feuilles (1 rondes, plus grand = allongées).
  function feuilles(cx, cy, r, F, g, l = 1) {
    ctx.fillStyle = F[0]; ovale(cx, cy, r, r * 0.88);
    const n = Math.round(r * 2.2);
    for (let i = 0; i < n; i++) {
      const a = hasard(i, g) * 6.2832, d = Math.sqrt(hasard(i, g + 7)) * r * 0.92;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.88;
      const lum = ((cx - x) * 0.7 + (cy - y)) / r + (hasard(i, g + 3) - 0.5) * 0.5;
      ctx.fillStyle = lum > 0.45 ? F[2] : lum > -0.25 ? F[1] : nuance(F[0], 0.08);
      const t = r * (0.2 + hasard(i, g + 5) * 0.08);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ovale(0, 0, t * (l > 1 ? 1.3 : 1), t / l * 0.8); ctx.restore();
      if (lum > 0.75) { ctx.fillStyle = F[3]; ctx.fillRect(x - t * 0.3, y - t * 0.45, t * 0.7, t * 0.4); }
    }
  }
  // Une branche qui s'amincit en se tordant.
  function branche(x0, y0, x1, y1, xc, yc, w0, w1, col) {
    const N = 8; let px = x0, py = y0;
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let k = 1; k <= N; k++) {
      const u = k / N, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
      const x = a * x0 + b * xc + c * x1, y = a * y0 + b * yc + c * y1;
      ctx.lineWidth = w0 + (w1 - w0) * u; ligne(px, py, x, y); px = x; py = y;
    }
    ctx.lineCap = 'butt';
  }
  // Un tronc noueux : large au pied, avec des racines qui s'étalent, l'écorce veinée, un côté dans la lumière.
  function tronc(x, y, s, h, l, E, g, pench = 0) {
    const pts = [x - l * 2.2 * s, y + 1, x - l * 1.1 * s, y - 2 * s, x - l * 0.75 * s + pench * 0.5 * s, y - h * 0.5 * s, x - l * 0.62 * s + pench * s, y - h * s,
      x + l * 0.62 * s + pench * s, y - h * s, x + l * 0.8 * s + pench * 0.5 * s, y - h * 0.5 * s, x + l * 1.2 * s, y - 2 * s, x + l * 2.3 * s, y + 1.5];
    ctx.fillStyle = E[0]; poly(pts);
    ctx.fillStyle = E[1]; poly([x + pench * 0.3 * s, y + 1, x + pench * s, y - h * s, x + l * 0.55 * s + pench * s, y - h * s, x + l * 0.8 * s + pench * 0.5 * s, y - h * 0.5 * s, x + l * 1.2 * s, y - 2 * s, x + l * 2.3 * s, y + 1.5]);
    // Les racines, et l'écorce en longues veines.
    ctx.fillStyle = E[0]; poly([x - l * 2.2 * s, y + 1, x - l * 3 * s, y + 2.5, x - l * 0.6 * s, y - 3 * s]);
    ctx.fillStyle = E[1]; poly([x + l * 2.3 * s, y + 1.5, x + l * 3.1 * s, y + 3, x + l * 0.6 * s, y - 3 * s]);
    ctx.lineWidth = Math.max(1, 0.7 * s);
    for (let k = 0; k < 5; k++) {
      const u = -0.7 + k * 0.35, b = hasard(k, g) * 6 - 3;
      ctx.strokeStyle = k % 2 ? E[2] : nuance(E[0], -0.25);
      ctx.beginPath(); ctx.moveTo(x + u * l * 1.4 * s, y - 1); ctx.quadraticCurveTo(x + (u * l + b * 0.2) * s + pench * 0.5 * s, y - h * 0.5 * s, x + u * l * 0.7 * s + pench * s, y - h * 0.95 * s); ctx.stroke();
    }
  }
  // Un bloc de roche : facettes éclairées dessus, sombre à droite, fissures, mousse sur le dessus (ou neige si la roche est enneigée).
  function bloc(cx, cy, w, h, g, base, haut, mousse) {
    const j = (k, a) => 1 + (hasard(k, g) - 0.5) * a;
    const P = [cx - w, cy, cx - w * 1.02 * j(1, 0.15), cy - h * 0.48, cx - w * 0.62, cy - h * 0.95 * j(2, 0.12), cx - w * 0.05, cy - h, cx + w * 0.58, cy - h * 0.86 * j(3, 0.12), cx + w * j(4, 0.1), cy - h * 0.36, cx + w * 0.94, cy];
    ctx.fillStyle = base; poly(P);
    ctx.fillStyle = nuance(base, -0.3); poly([P[8], P[9], P[10], P[11], P[12], P[13], cx + w * 0.18, cy, cx + w * 0.12, cy - h * 0.55]);
    ctx.fillStyle = haut; poly([P[2], P[3], P[4], P[5], P[6], P[7], P[8], P[9], cx + w * 0.12, cy - h * 0.55, cx - w * 0.55, cy - h * 0.46]);
    ctx.fillStyle = nuance(base, 0.12); poly([P[2], P[3], cx - w * 0.55, cy - h * 0.46, cx - w * 0.4, cy - h * 0.1, P[0], P[1]]);
    // Le grain de la pierre et les fissures.
    for (let k = 0; k < Math.round(w * h * 0.04); k++) { const x = cx + (hasard(k, g + 9) - 0.5) * w * 1.5, y = cy - hasard(k, g + 11) * h * 0.85; ctx.fillStyle = k % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,240,210,.14)'; ctx.fillRect(x, y, 1.4, 1); }
    ctx.strokeStyle = nuance(base, -0.45); ctx.lineWidth = 1;
    ligne(cx - w * 0.2, cy - h * 0.7, cx - w * 0.05, cy - h * 0.35); ligne(cx - w * 0.05, cy - h * 0.35, cx + w * 0.3, cy - h * 0.2);
    ligne(cx + w * 0.5, cy - h * 0.7, cx + w * 0.62, cy - h * 0.3);
    ctx.strokeStyle = nuance(haut, 0.15); ligne(P[4], P[5] + 1, P[6], P[7] + 1);
    if (mousse) for (let k = 0; k < 4; k++) {
      const x = cx + (hasard(k, g + 13) - 0.5) * w * 1.1, y = cy - h * (0.72 + hasard(k, g + 14) * 0.2), r = w * (0.12 + hasard(k, g + 15) * 0.1);
      ctx.fillStyle = '#5a6a22'; ovale(x, y, r, r * 0.55); ctx.fillStyle = '#8a9a34'; ovale(x - r * 0.2, y - r * 0.15, r * 0.6, r * 0.3);
    }
  }
  // Un sapin enneigé : six étages de branches qui retombent en pointes, la neige en paquets sur chaque étage, le tronc et ses racines au pied.
  function dPin(x, y, s) {
    tronc(x, y, s, 12, 2, ['#3a2a1c', '#5e4630', '#7a5c40'], 5);
    for (let i = 0; i < 6; i++) {
      const w = (24 - i * 3.7) * s, yb = y - (8 + i * 9.6) * s, yt = yb - (19 - i * 1.3) * s;
      const bord = [];
      for (let k = 8; k >= 0; k--) { const u = k / 8; bord.push(x - w + u * 2 * w, yb + (k % 2 ? -2.5 * s : 1.8 * s) + Math.abs(u - 0.5) * 3 * s); }
      ctx.fillStyle = '#18291f'; poly([x, yt].concat(bord));
      ctx.fillStyle = '#284636'; poly([x, yt, x + w, yb + 1.5 * s, x + w * 0.5, yb - 1 * s, x + w * 0.05, yb]);
      ctx.fillStyle = '#365a44'; poly([x + 0.5 * s, yt + 3 * s, x + w * 0.62, yb - 1 * s, x + w * 0.2, yb - 2 * s]);
      // Les aiguilles : de petits traits qui pendent.
      ctx.strokeStyle = '#0f1e16'; ctx.lineWidth = 0.8;
      for (let k = 1; k < 8; k += 2) { const bx = x - w + (k / 8) * 2 * w; ligne(bx, yb - 4 * s, bx + 0.5, yb + 0.5 * s); }
      // La neige : une couche posée sur le dessus de l'étage, qui retombe en festons, ombrée de bleu dessous.
      const h0 = yb - yt, fest = [];
      for (let k = 6; k >= 0; k--) { const u = k / 6, bx = x - w * 0.86 + u * w * 1.6, by = yt + h0 * (0.5 + Math.abs(u - 0.42) * 0.55) + (k % 2 ? 1.6 * s : -0.4 * s); fest.push(bx, by); }
      ctx.fillStyle = '#9fb3c4'; poly([x, yt].concat(fest.map((v, k) => (k % 2 ? v + 1.6 * s : v))));
      ctx.fillStyle = '#eaf0f4'; poly([x, yt].concat(fest));
      ctx.fillStyle = '#ffffff'; poly([x - 0.5 * s, yt + 1, x - w * 0.55, yt + h0 * 0.62, x - w * 0.2, yt + h0 * 0.5]);
    }
    ctx.fillStyle = '#eef3f6'; poly([x, y - 77 * s, x - 2 * s, y - 70 * s, x + 2 * s, y - 70 * s]);
  }
  // Un éboulis : un gros bloc, deux plus petits devant, des cailloux ; mousse, ou neige dans les niveaux d'hiver.
  function dRoc(x, y, s) {
    const enneige = clarte(T.rocHaut) > 0.82, haut = enneige ? T.rocHaut : nuance(T.rocCorps, 0.28), g = Math.round(s * 10);
    bloc(x - 1 * s, y - 1, 12 * s, 16 * s, g, T.rocCorps, haut, !enneige);
    bloc(x - 10 * s, y + 1.5, 6.5 * s, 8 * s, g + 20, nuance(T.rocCorps, -0.06), haut, !enneige);
    bloc(x + 10 * s, y + 2.5, 6 * s, 9 * s, g + 40, nuance(T.rocCorps, -0.03), haut, false);
    for (const [dx, dy, r] of [[-16, 3, 2.2], [4, 4, 2], [16, 4, 1.8]]) { ctx.fillStyle = nuance(T.rocCorps, -0.25); ovale(x + dx * s, y + dy, r * s, r * 0.65 * s); ctx.fillStyle = nuance(T.rocCorps, 0.15); ovale(x + (dx - 0.5) * s, y + dy - 0.6 * s, r * 0.6 * s, r * 0.3 * s); }
  }
  // Des roseaux : de longues tiges souples, des feuilles en lame, des plumets beiges et duveteux au bout.
  function dRoseaux(x, y, s) {
    ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      const h = (20 + hasard(i + 3, 31) * 10) * s, b = i * 2.6 * s + (hasard(i + 3, 32) - 0.3) * 5 * s;
      ctx.strokeStyle = i & 1 ? '#6e7a34' : '#8f9440'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x + i * 2, y); ctx.quadraticCurveTo(x + i * 2.2, y - h * 0.6, x + b, y - h); ctx.stroke();
      if (i % 2 === 0) {
        // Le plumet : un épi penché, clair dessus, plus sombre dessous.
        const px = x + b, py = y - h;
        ctx.fillStyle = '#a8865a'; ctx.save(); ctx.translate(px + 1.5 * s, py - 3 * s); ctx.rotate(0.45 + i * 0.05); ovale(0, 0, 1.7 * s, 4.6 * s); ctx.fillStyle = '#d9c08e'; ovale(-0.5 * s, -0.6 * s, 1.1 * s, 3.6 * s); ctx.restore();
      }
    }
    // Les feuilles en lame, à la base.
    for (let i = -2; i <= 2; i++) { ctx.strokeStyle = i & 1 ? '#5d6a2a' : '#9aa046'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + i, y); ctx.quadraticCurveTo(x + i * 3 * s, y - 9 * s, x + i * 6.5 * s, y - 7 * s + Math.abs(i) * s); ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  // La tente de peaux d'après la planche (graphisme/references/decor-objets.webp) : perches croisées au sommet, liées de corde,
  // peaux claires et sombres rapiécées, coutures en lanières, l'entrée sombre, des pierres qui tiennent le bas.
  function dTente(x, y, s) {
    const enneige = clarte(T.rocHaut) > 0.82, g = Math.round(s * 10) + 61;
    // Les perches, derrière.
    ctx.strokeStyle = '#4a3624'; ctx.lineCap = 'round'; ctx.lineWidth = 1.5 * s;
    for (const [a, b] of [[-5, -60], [4, -61]]) ligne(x, y - 48 * s, x + a * s, y + b * s);
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#5e4630'; poly([x - 31 * s, y + 4, x, y - 50 * s, x + 8 * s, y + 10]);
    ctx.fillStyle = '#8a6a48'; poly([x + 8 * s, y + 10, x, y - 50 * s, x + 33 * s, y - 2]);
    // Les pièces de peau, claires et sombres, cousues de grands points.
    const piece = (pts, c) => { ctx.fillStyle = c; poly(pts.flatMap(([a, b]) => [x + a * s, y + b * s])); };
    piece([[-22, -6], [-12, -24], [-4, -20], [-8, 0]], '#c8ae82'); piece([[-6, -36], [0, -46], [3, -30], [-3, -26]], '#d8c49a');
    piece([[12, -22], [20, -12], [26, -3], [16, 2], [10, -8]], '#a8875e'); piece([[2, -42], [8, -36], [6, -28], [1, -32]], '#6e5236');
    for (let k = 0; k < 6; k++) { const px = x + (-24 + hasard(k, g) * 50) * s, py = y - hasard(k, g + 1) * 40 * s; ctx.fillStyle = k % 2 ? 'rgba(255,240,210,.18)' : 'rgba(0,0,0,.2)'; ctx.fillRect(px, py, 3 * s, 1.2 * s); }
    ctx.strokeStyle = '#e2cc94'; ctx.lineWidth = Math.max(1, 0.8 * s);
    for (const [x0, y0, x1, y1] of [[-12, -24, -22, -6], [-3, -26, 3, -30], [10, -8, 12, -22]]) for (let u = 0.1; u < 1; u += 0.22) { const qx = x + (x0 + (x1 - x0) * u) * s, qy = y + (y0 + (y1 - y0) * u) * s; ligne(qx - 1.2 * s, qy - 0.8 * s, qx + 1.2 * s, qy + 0.8 * s); }
    // Les perches qui dépassent, croisées et liées de corde.
    ctx.strokeStyle = '#3e2c1c'; ctx.lineWidth = 1.5 * s; ctx.lineCap = 'round';
    ligne(x - 1 * s, y - 44 * s, x - 7 * s, y - 60 * s); ligne(x + 1 * s, y - 44 * s, x + 7 * s, y - 59 * s); ligne(x, y - 44 * s, x + 1 * s, y - 62 * s);
    ctx.strokeStyle = '#e2cc94'; ctx.lineWidth = 1.2 * s; ligne(x - 3 * s, y - 50 * s, x + 3 * s, y - 49 * s); ligne(x - 3 * s, y - 52 * s, x + 3 * s, y - 51 * s);
    ctx.lineCap = 'butt';
    // L'entrée, rabat relevé.
    ctx.fillStyle = '#1e1610'; poly([x + 10 * s, y + 8, x + 14 * s, y - 22 * s, x + 23 * s, y + 3]);
    ctx.fillStyle = '#b49470'; poly([x + 14 * s, y - 22 * s, x + 23 * s, y + 3, x + 26 * s, y - 1, x + 18 * s, y - 20 * s]);
    if (enneige) { ctx.fillStyle = 'rgba(236,242,246,.95)'; poly([x - 16 * s, y - 22 * s, x, y - 50 * s, x + 2 * s, y - 30 * s, x - 6 * s, y - 24 * s]); }
    // Les pierres qui tiennent le bas.
    for (const [a, b, r] of [[-30, 4, 3.2], [-14, 8, 2.6], [30, -1, 3], [24, 6, 2.4]]) bloc(x + a * s, y + b, r * s, r * 0.9 * s, g + a, '#6e6a60', enneige ? '#e2e9ed' : '#9a9486', !enneige);
  }
  // Le totem : un poteau d'écorce, un crâne d'aurochs aux grandes cornes sur la traverse, un second crâne plus bas,
  // des os et des plumes rousses qui pendent, des côtes liées autour du poteau, des pierres au pied.
  function dTotem(x, y) {
    const OS = '#e8e0cc', OS2 = '#b8ae96';
    bloc(x - 4, y + 2, 4, 3.5, 71, '#6a665c', '#9a9486', true); bloc(x + 4, y + 3, 3.5, 3, 72, '#6a665c', '#9a9486', false);
    ctx.fillStyle = '#4a3624'; poly([x - 2.6, y + 1, x - 2, y - 50, x + 2, y - 50, x + 2.8, y + 1]);
    ctx.fillStyle = '#6e5236'; poly([x + 0.3, y + 1, x + 0.4, y - 50, x + 2, y - 50, x + 2.8, y + 1]);
    ctx.strokeStyle = '#2e2216'; ctx.lineWidth = 0.8; for (const dx of [-1.4, 1]) ligne(x + dx, y - 2, x + dx + 0.3, y - 46);
    // La traverse, et ce qui y pend : os, plumes.
    ctx.strokeStyle = '#4a3624'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ligne(x - 12, y - 41, x + 12, y - 43);
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 0.8;
    for (const [dx, l] of [[-10, 9], [10, 10], [-6, 6], [6, 7]]) ligne(x + dx, y - 41.5, x + dx, y - 41.5 + l * 0.4);
    ctx.strokeStyle = OS; ctx.lineWidth = 1.6; ligne(x - 6, y - 39, x - 6, y - 33); ligne(x + 6, y - 39, x + 6, y - 32);
    ctx.fillStyle = OS; disque(x - 6, y - 32.6, 1.3); disque(x + 6, y - 31.6, 1.3);
    const plume = (px, py) => { ctx.fillStyle = '#a8521e'; poly([px - 1.2, py, px + 1.2, py, px + 0.8, py + 9, px, py + 11, px - 0.8, py + 9]); ctx.fillStyle = '#d07a34'; ctx.fillRect(px - 0.3, py + 1, 0.6, 9); };
    plume(x - 10, y - 39); plume(x + 10, y - 40);
    // Les côtes liées autour du poteau.
    ctx.strokeStyle = OS; ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(x, y - 20 + k * 3.2, 5.5 - k * 0.6, 2, 0, 0.1, Math.PI - 0.1); ctx.stroke(); }
    ctx.strokeStyle = '#e2cc94'; ctx.lineWidth = 0.9; ligne(x - 2.5, y - 22, x + 2.5, y - 14); ligne(x + 2.5, y - 22, x - 2.5, y - 14);
    ctx.lineCap = 'butt';
    // Les crânes : celui d'aurochs en haut, avec ses cornes, un plus petit dessous.
    const crane = (cx, cy, k, cornes) => {
      if (cornes) {
        ctx.strokeStyle = '#d8ccb0'; ctx.lineWidth = 2.4 * k; ctx.lineCap = 'round';
        for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sd * 3 * k, cy - 3 * k); ctx.quadraticCurveTo(cx + sd * 11 * k, cy - 4 * k, cx + sd * 9 * k, cy - 11 * k); ctx.stroke(); }
        ctx.strokeStyle = '#3a3026'; ctx.lineWidth = 1.4 * k; for (const sd of [-1, 1]) ligne(cx + sd * 9.5 * k, cy - 9.5 * k, cx + sd * 9 * k, cy - 11.5 * k);
        ctx.lineCap = 'butt';
      }
      ctx.fillStyle = OS2; poly([cx - 4.4 * k, cy - 4 * k, cx + 4.4 * k, cy - 4 * k, cx + 2.6 * k, cy + 6 * k, cx, cy + 8 * k, cx - 2.6 * k, cy + 6 * k]);
      ctx.fillStyle = OS; poly([cx - 3.8 * k, cy - 4 * k, cx + 3.8 * k, cy - 4 * k, cx + 2 * k, cy + 5 * k, cx - 2 * k, cy + 5 * k]);
      ctx.fillStyle = '#2a2019'; disque(cx - 1.8 * k, cy - 1 * k, 1.2 * k); disque(cx + 1.8 * k, cy - 1 * k, 1.2 * k); ctx.fillRect(cx - 1 * k, cy + 4.5 * k, 0.8 * k, 1.4 * k); ctx.fillRect(cx + 0.3 * k, cy + 4.5 * k, 0.8 * k, 1.4 * k);
    };
    crane(x, y - 30, 0.8, false); crane(x, y - 47, 1.05, true);
  }
  // Un arbre mort : tronc tordu et creusé, racines étalées, branches nues qui se divisent en fourches.
  function dArbre(x, y, s) {
    const E = ['#4a3e32', '#6e604e', '#8a7a64'], g = Math.round(s * 10);
    tronc(x, y, s, 30, 4.6, E, g, 3);
    ctx.fillStyle = '#241c16'; ovale(x + 1.5 * s, y - 14 * s, 1.6 * s, 3 * s); // le creux
    const pousse = (x0, y0, a, L, w, n, k) => {
      const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L, cb = (hasard(k, g) - 0.5) * L * 0.5;
      branche(x0, y0, x1, y1, (x0 + x1) / 2 + cb, (y0 + y1) / 2 - Math.abs(cb) * 0.3, w, w * 0.55, k % 3 ? E[0] : E[1]);
      if (n > 0) { pousse(x1, y1, a - 0.45 - hasard(k, g + 1) * 0.3, L * 0.62, w * 0.55, n - 1, k * 2 + 1); pousse(x1, y1, a + 0.4 + hasard(k, g + 2) * 0.3, L * 0.6, w * 0.55, n - 1, k * 2 + 2); }
    };
    pousse(x + 3 * s, y - 29 * s, -1.35, 13 * s, 3 * s, 2, 1);
    pousse(x + 1 * s, y - 24 * s, -2.5, 12 * s, 2.6 * s, 2, 2);
    pousse(x + 4 * s, y - 22 * s, -0.5, 11 * s, 2.4 * s, 2, 3);
  }
  // Un chêne : tronc noueux aux racines moussues, grosses branches, houppier en touffes de feuilles.
  // v : 0 vert sombre (avec des boules de gui), 1 roux d'automne, 2 vert-jaune.
  function dChene(x, y, s, v) {
    const PAL = [['#1e3319', '#35521f', '#58782e', '#8aa646'], ['#5a2610', '#9c4818', '#cf762a', '#f0ac52'], ['#343414', '#5c6222', '#8a8a34', '#bcba58']][v || 0];
    const VERT = ['#25381a', '#3e5a22', '#62803a', '#90aa50'];
    const g = Math.round(s * 10) + (v || 0) * 50;
    tronc(x, y, s, 36, 7.4, ['#3e2c1e', '#664a30', '#8a6a48'], g, 1);
    if (!v) { ctx.fillStyle = '#4f6a24'; ovale(x - 8 * s, y + 0.5, 5 * s, 1.6 * s); ovale(x + 9 * s, y + 1, 4 * s, 1.4 * s); ctx.fillStyle = '#7a9234'; ovale(x - 9 * s, y, 2.5 * s, 0.8 * s); } // la mousse au pied
    const E = '#4a3626';
    branche(x - 2 * s, y - 30 * s, x - 27 * s, y - 46 * s, x - 14 * s, y - 34 * s, 6 * s, 2.4 * s, E);
    branche(x + 2 * s, y - 31 * s, x + 28 * s, y - 49 * s, x + 16 * s, y - 34 * s, 6 * s, 2.4 * s, E);
    branche(x + 1 * s, y - 34 * s, x + 2 * s, y - 64 * s, x - 4 * s, y - 50 * s, 5 * s, 2 * s, E);
    // Le houppier, large et bas comme sur la planche : les touffes du fond d'abord, celles du bas devant.
    const B = [[-6, -80, 14], [12, -78, 13], [-22, -72, 13], [26, -66, 13], [-32, -56, 11], [33, -52, 10], [2, -64, 17], [-16, -52, 14], [18, -50, 14]];
    B.forEach(([bx, by, r], i) => feuilles(x + bx * s, y + by * s, r * s, v === 1 && i === 4 ? VERT : PAL, g + i * 17));
    if (!v && hasard(g, 3) < 0.6) for (const [gx, gy] of [[-22, -40], [24, -41]]) {
      // Le gui : une boule vert pâle qui pend sous une branche, piquée de baies blanches.
      ctx.strokeStyle = '#3a4a22'; ctx.lineWidth = 0.8; ligne(x + gx * s, y + (gy - 5) * s, x + gx * s, y + (gy - 2) * s);
      ctx.fillStyle = '#6e8a3c'; ovale(x + gx * s, y + gy * s, 3.6 * s, 3.2 * s); ctx.fillStyle = '#a4b866'; ovale(x + (gx - 0.8) * s, y + (gy - 0.8) * s, 2 * s, 1.6 * s);
      ctx.fillStyle = '#f4f2e6'; for (const [bx, by] of [[-1.5, 1], [1.2, 1.6], [0, 2.6]]) disque(x + (gx + bx) * s, y + (gy + by) * s, 0.8 * s);
    }
  }
  // Un olivier : tronc tordu en torsade, creusé d'un trou, feuillage gris-vert en touffes de feuilles allongées.
  function dOlivier(x, y, s) {
    const E = ['#4a3e30', '#7a6a54', '#9a8a70'], g = Math.round(s * 10) + 7;
    tronc(x, y, s, 18, 3.6, E, g, -2);
    branche(x - 2 * s, y - 17 * s, x - 14 * s, y - 34 * s, x - 12 * s, y - 22 * s, 4.4 * s, 2 * s, E[0]);
    branche(x + 1 * s, y - 17 * s, x + 13 * s, y - 36 * s, x + 4 * s, y - 28 * s, 4 * s, 2 * s, E[1]);
    branche(x - 1 * s, y - 18 * s, x + 1 * s, y - 42 * s, x - 5 * s, y - 30 * s, 3 * s, 1.5 * s, E[0]);
    ctx.fillStyle = '#2a221a'; ovale(x - 1 * s, y - 9 * s, 1.6 * s, 2.8 * s); ctx.fillStyle = E[2]; ctx.fillRect(x - 4 * s, y - 14 * s, 1.2 * s, 6 * s);
    const F = ['#46553e', '#77876a', '#a6b392', '#dde3cc'];
    const B = [[-7, -57, 10], [9, -58, 10], [-15, -42, 11], [14, -44, 12], [0, -50, 13], [-23, -34, 8], [23, -36, 8]];
    B.forEach(([bx, by, r], i) => feuilles(x + bx * s, y + by * s, r * s, F, g + i * 13, 1.6));
  }
  // Un menhir : une pierre levée, effilée en haut, gravée d'une spirale, mousse sur les arêtes et cailloux au pied.
  function dMenhir(x, y, s) {
    const base = '#6e6656', g = Math.round(s * 10) + 3;
    const P = [x - 10 * s, y + 2, x - 9 * s, y - 30 * s, x - 4 * s, y - 46 * s, x + 3 * s, y - 47 * s, x + 9 * s, y - 32 * s, x + 10 * s, y + 3];
    ctx.fillStyle = nuance(base, 0.08); poly(P);
    ctx.fillStyle = nuance(base, -0.25); poly([x + 3 * s, y - 47 * s, x + 9 * s, y - 32 * s, x + 10 * s, y + 3, x + 5 * s, y + 3, x + 6 * s, y - 30 * s]);
    ctx.fillStyle = nuance(base, 0.3); poly([x - 4 * s, y - 46 * s, x + 3 * s, y - 47 * s, x + 1 * s, y - 40 * s, x - 6 * s, y - 34 * s]);
    for (let k = 0; k < 40; k++) { const px = x + (hasard(k, g) - 0.5) * 16 * s, py = y - hasard(k, g + 1) * 42 * s; ctx.fillStyle = k % 2 ? 'rgba(0,0,0,.18)' : 'rgba(255,240,210,.16)'; ctx.fillRect(px, py, 1.4, 1); }
    // La spirale gravée : un sillon sombre et son bord éclairé.
    for (const [col, d] of [['rgba(30,26,20,.85)', 0], ['rgba(230,215,180,.5)', 0.8]]) {
      ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let k = 0; k < 30; k++) { const a = k * 0.55, r = 0.4 + k * 0.2; const px = x + (-1 + Math.cos(a) * r) * s + d, py = y + (-22 + Math.sin(a) * r) * s + d; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke();
    }
    // La mousse et les cailloux au pied.
    for (const [mx, my, r] of [[-7, -38, 3], [-9, -16, 2.5], [6, -6, 2.8]]) { ctx.fillStyle = '#5a6a22'; ovale(x + mx * s, y + my * s, r * s, r * 0.6 * s); ctx.fillStyle = '#8a9a34'; ovale(x + (mx - 0.6) * s, y + (my - 0.5) * s, r * 0.5 * s, r * 0.3 * s); }
    bloc(x - 9 * s, y + 3, 4 * s, 4.5 * s, g + 5, nuance(base, -0.05), nuance(base, 0.3), true);
    bloc(x + 9 * s, y + 4, 3.5 * s, 4 * s, g + 9, nuance(base, -0.1), nuance(base, 0.25), false);
  }
  // Un corbeau : corps noir, ailes qui battent, bec gris. o : { miroir, marche, pose, p, flash, alpha, tps }.
  // Le sanglier : massif et bas, une crête de soies sur le dos, le groin rose, deux défenses recourbées.
  function dSanglier(sx, sy, o) {
    const c = (k, f) => (o.flash ? '#ffffff' : f ? nuance(PAL_SANGLIER[k], f) : PAL_SANGLIER[k]);
    ctx.save(); ctx.translate(sx, sy); ctx.scale(o.miroir ? -1.2 : 1.2, 1.2);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    if (o.pose === 'mort') ctx.rotate(-1.4 * Math.min(1, o.p * 1.6));
    else if (o.pose === 'touche') ctx.rotate(-0.2);
    const pas = o.pose === 'marche' ? Math.sin(pasNet(o.marche * 6)) : o.pose === 'frappe' ? 1 : 0;
    const bas = o.pose === 'prep' ? 3 : 0, av = o.pose === 'frappe' ? 3 : o.pose === 'prep' ? -2 : 0;
    ctx.lineCap = 'round';
    ctx.strokeStyle = c('patte', -0.3); ctx.lineWidth = 4; ligne(-8, -8, -9 - pas * 3, -1); ligne(8, -8, 7 + pas * 3, -1);
    masse([[av, -13 + bas, 16, 9], [5 + av, -16 + bas, 9, 7]], c('corps'), { plat: !!o.flash, poil: 34, graine: 11 }); // le corps trapu et le garrot haut
    ctx.fillStyle = c('sombre'); poly([-14 + av, -16 + bas, -6 + av, -23 + bas, 6 + av, -23.5 + bas, 13 + av, -19 + bas, 4 + av, -18 + bas]);
    ctx.fillStyle = c('sombre'); for (let k = 0; k < 7; k++) { const x = -11 + k * 3.6 + av; poly([x, -20 + bas - (k > 2 ? 1 : 0), x + 1.4, -26 + bas - (k > 2 && k < 6 ? 1.5 : 0), x + 2.6, -20 + bas]); }
    ctx.fillStyle = c('clair', -0.1); ovale(av + 1, -8.5 + bas, 11, 3);
    ctx.strokeStyle = c('corps', -0.35); ctx.lineWidth = 0.9; for (const x of [-8, -3, 2, 7]) ligne(x + av, -18 + bas, x - 1.5 + av, -12 + bas);
    ctx.strokeStyle = c('patte'); ctx.lineWidth = 4.2; ligne(-4, -8, -3 + pas * 3, -1); ligne(11, -8, 12 - pas * 3, -1);
    // La queue en tire-bouchon, la tête basse.
    ctx.strokeStyle = c('sombre'); ctx.lineWidth = 1.2; ligne(-16 + av, -15 + bas, -19 + av, -12 + bas);
    const tx = 15 + av, ty = -13 + bas + (o.pose === 'frappe' ? 2 : 0);
    ctx.fillStyle = c('corps', -0.1); poly([tx - 5, ty - 8, tx + 4, ty - 6, tx + 10, ty + 0, tx + 9, ty + 4, tx - 3, ty + 5]);
    ctx.fillStyle = c('sombre'); poly([tx - 3, ty - 7, tx - 1, ty - 13, tx + 2, ty - 6.5]);
    ctx.fillStyle = c('groin'); ovale(tx + 10, ty + 2, 1.8, 2.6);
    ctx.fillStyle = '#2a1c14'; ctx.fillRect(tx + 9.6, ty + 1.2, 0.9, 1); ctx.fillRect(tx + 2.5, ty - 3, 1.6, 1.4);
    ctx.strokeStyle = c('defense'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(tx + 6, ty + 3.5); ctx.quadraticCurveTo(tx + 10, ty + 3, tx + 9, ty - 1.5); ctx.stroke();
    if (o.pose === 'etourdi') { ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 3; i++) { const a = o.tps * 5 + i * 2.1; disque(14 + Math.cos(a) * 8, -30 + Math.sin(a) * 3, 1.6); } }
    ctx.restore();
  }

  function dCorbeau(sx, sy, o) {
    ctx.save(); ctx.translate(sx, sy); ctx.scale(o.miroir ? -1.45 : 1.45, 1.45);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    const mort = o.pose === 'mort', bat = mort ? 0.2 : Math.sin(o.tps * (o.pose === 'frappe' ? 30 : 16) + o.marche);
    const plonge = o.pose === 'frappe' ? 10 : o.pose === 'prep' ? -4 : 0;
    const vol = mort ? Math.min(30, o.p * 40) : 0;
    ctx.translate(0, -30 + vol + (mort ? 0 : Math.sin(o.tps * 3 + o.marche) * 2));
    ctx.rotate(o.pose === 'frappe' ? 0.5 : o.pose === 'prep' ? -0.3 : mort ? 1.2 : 0);
    // Le grand corbeau d'après la planche de Tanguy : noir à reflets bleutés, rémiges écartées en doigts au bout des ailes,
    // queue en losange, gros bec gris, plumes hérissées sous la gorge.
    const fl = !!o.flash, n = fl ? '#ffffff' : '#16151c', n2 = fl ? '#ffffff' : '#262535', lu = fl ? '#ffffff' : '#46506e', bec = fl ? '#ffffff' : '#55555c';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // Une aile : du bord d'attaque à la pointe, cinq rémiges écartées en doigts, puis le bord de fuite festonné.
    const aile = (R, T, W, col, reflet) => {
      const wx = T[0] - R[0], wy = T[1] - R[1], L = Math.hypot(wx, wy) || 1, ux = wx / L, uy = wy / L;
      let px = -uy, py = ux; if (px > 0) { px = -px; py = -py; }
      const at = (a, b) => [R[0] + ux * a + px * b, R[1] + uy * a + py * b];
      const pts = [at(0, -1.2), at(L * 0.5, -2), at(L * 0.86, -1.2)];
      for (let k = 0; k < 5; k++) { pts.push(at(L - k * 1.1, k * 1.5)); pts.push(at(L - k * 1.1 - 2.4, k * 1.5 + 0.7)); }
      for (let m = 0; m <= 4; m++) pts.push(at(L * 0.62 - m * L * 0.15, W - (m % 2) * 1.1));
      pts.push(at(0, W * 0.75));
      ctx.fillStyle = col; poly(pts.flat());
      if (fl) return;
      // Les couvertures, plus claires, et le reflet bleuté sur le dessus.
      ctx.fillStyle = reflet; poly([...at(0, -1), ...at(L * 0.48, -1.6), ...at(L * 0.44, W * 0.5), ...at(0, W * 0.55)]);
      ctx.strokeStyle = n; ctx.lineWidth = 0.6;
      for (let k = 0; k < 5; k++) { const a = at(L - k * 1.1 - 0.4, k * 1.5 + 0.2), b = at(L * 0.55 - k * 0.6, k * 0.9 + 1.4); ligne(a[0], a[1], b[0], b[1]); }
      for (let m = 0; m < 4; m++) { const a = at(L * 0.45 - m * L * 0.12, W * 0.5), b = at(L * 0.5 - m * L * 0.12, W - 0.8); ligne(a[0], a[1], b[0], b[1]); }
    };
    // L'aile du fond, plus sombre.
    aile([-1, -1.5], [-8 - bat * 2, -10 - bat * 13], 6, n2, n);
    // La queue en losange, les plumes en éventail.
    ctx.fillStyle = n; poly([-7, -2.2, -14, -4.2, -18.5, -0.4, -14, 3.6, -7, 2.2]);
    if (!fl) { ctx.strokeStyle = n2; ctx.lineWidth = 0.6; for (const y of [-2.4, -0.4, 1.6]) ligne(-8, y * 0.6, -17, y); }
    // Le corps fuselé, le ventre plus sombre, le reflet sur le dos.
    ctx.fillStyle = n; ovale(0, 0, 9.5, 4.4);
    if (!fl) { ctx.fillStyle = lu; ovale(-0.5, -2.6, 6, 1.2); ctx.fillStyle = '#0e0d12'; ovale(1, 2.4, 6.5, 1.6); }
    // Les pattes : repliées en vol, serres en avant quand il pique.
    ctx.strokeStyle = fl ? '#ffffff' : '#2a2a30'; ctx.lineWidth = 0.9;
    if (o.pose === 'frappe') { ligne(1, 3, 6, 7.5); ligne(3, 3, 8, 6.5); for (const [x, y] of [[6, 7.5], [8, 6.5]]) { ligne(x, y, x + 1.6, y + 0.6); ligne(x, y, x + 0.6, y + 1.6); } }
    else { ligne(-1, 3.4, -4.5, 4.6); ligne(0.5, 3.4, -3, 5); }
    // La tête, la gorge hérissée, le gros bec gris, l'œil.
    ctx.fillStyle = n; disque(8.4, -2.6, 3.7);
    poly([6.5, 0.4, 9, 3.4, 9.6, 0.8, 11, 2.6, 11.2, 0]); // les plumes de la gorge
    ctx.fillStyle = bec; poly([10.6, -4.8, 13.6, -4.4, 17.6, -2.2 + plonge * 0.05, 11, -0.9]);
    if (!fl) {
      ctx.fillStyle = '#2e2e34'; poly([11, -1.9, 17.2, -2 + plonge * 0.05, 11, -0.9]); // la mandibule
      ctx.fillStyle = '#8a8a92'; ctx.fillRect(11.4, -4.4, 2.2, 0.7); // le reflet du bec
      ctx.fillStyle = lu; ovale(7.6, -4.6, 2.4, 0.9);
      ctx.fillStyle = '#0a0a0c'; disque(9.4, -3.4, 0.95); ctx.fillStyle = '#d8dce6'; ctx.fillRect(9.4, -3.9, 0.7, 0.7);
    }
    // L'aile de devant.
    aile([1.5, -1], [6 + bat * 3, -11 - bat * 13], 6.5, n, lu);
    ctx.restore();
  }

  // L'aigle de la légion : une hampe, l'aigle d'or aux ailes levées sur sa couronne.
  function dAigle(x, y, tps) {
    ctx.strokeStyle = '#5a3d26'; ctx.lineWidth = 3.4; ligne(x, y + 2, x, y - 58);
    ctx.fillStyle = '#c9a24a'; ctx.fillRect(x - 6, y - 60, 12, 3); disque(x, y - 30, 3);
    ctx.fillStyle = '#e0b84f'; poly([x - 2, y - 62, x - 16, y - 82, x - 12, y - 70, x - 18, y - 74, x - 7, y - 61]);
    poly([x + 2, y - 62, x + 16, y - 82, x + 12, y - 70, x + 18, y - 74, x + 7, y - 61]);
    ctx.fillStyle = '#f2d276'; ovale(x, y - 66, 4, 6); disque(x + 1, y - 73, 3);
    ctx.fillStyle = '#b08a32'; poly([x + 3, y - 74, x + 7, y - 72, x + 3, y - 71]);
    const g = 0.5 + Math.sin(tps * 4) * 0.25; ctx.fillStyle = 'rgba(255,240,180,' + g.toFixed(2) + ')'; ctx.fillRect(x - 13, y - 79, 2, 2); ctx.fillRect(x + 10, y - 77, 2, 2);
  }
  // L'enseigne romaine : la hampe à pointe de bronze, la traverse aux embouts dorés, l'étendard rouge à franges d'or,
  // l'aigle de bronze aux ailes ouvertes au sommet.
  function dEnseigne(x, y) {
    ctx.strokeStyle = '#4a321e'; ctx.lineWidth = 3; ligne(x, y, x + 1, y - 64);
    ctx.strokeStyle = '#7a5636'; ctx.lineWidth = 1; ligne(x + 0.8, y - 2, x + 1.6, y - 62);
    ctx.fillStyle = '#c9a24a'; poly([x - 1.4, y, x + 1.6, y, x + 0.2, y + 5]);
    // La traverse et l'étendard.
    ctx.strokeStyle = '#a8842e'; ctx.lineWidth = 2.6; ligne(x - 10, y - 55, x + 12, y - 56);
    ctx.fillStyle = '#e0bc5a'; disque(x - 10.5, y - 55, 1.8); disque(x + 12.5, y - 56, 1.8);
    ctx.fillStyle = '#7a1812'; poly([x - 8, y - 54, x + 10, y - 55, x + 10, y - 34, x - 8, y - 33]);
    ctx.fillStyle = '#a8261c'; poly([x - 8, y - 54, x + 4, y - 54.6, x + 5, y - 33.6, x - 8, y - 33]);
    ctx.fillStyle = '#c23a2a'; poly([x - 6, y - 52, x - 1, y - 52.3, x, y - 36, x - 6, y - 35.6]);
    ctx.strokeStyle = '#d8b04c'; ctx.lineWidth = 1; ligne(x - 7, y - 51.5, x + 9, y - 52.3); ligne(x - 7, y - 36, x + 9, y - 36.6);
    ctx.strokeStyle = '#e6c058'; ctx.lineWidth = 0.9; for (let k = 0; k <= 9; k++) { const fx = x - 8 + k * 2; ligne(fx, y - 33 - k * 0.1, fx, y - 30 - k * 0.1); }
    // L'aigle.
    const ay = y - 64;
    ctx.fillStyle = '#c9a24a'; ctx.fillRect(x - 2.5, ay - 1, 6, 2.4);
    ctx.fillStyle = '#a8842e'; poly([x + 0.5, ay - 4, x - 9, ay - 11, x - 7, ay - 6, x - 2, ay - 2]); poly([x + 1.5, ay - 4, x + 11, ay - 11, x + 9, ay - 6, x + 4, ay - 2]);
    ctx.fillStyle = '#e0bc5a'; poly([x + 0.5, ay - 5, x - 8, ay - 10.5, x - 4, ay - 6]); poly([x + 1.5, ay - 5, x + 10, ay - 10.5, x + 6, ay - 6]);
    ctx.fillStyle = '#c9a24a'; ovale(x + 1, ay - 4, 2.4, 3.4); disque(x + 2, ay - 8.4, 1.6);
    ctx.fillStyle = '#f0d27a'; ctx.fillRect(x + 0.3, ay - 6, 1, 2); ctx.fillStyle = '#7a5a1e'; ctx.fillRect(x + 3.2, ay - 8.6, 1.4, 0.9);
  }
  function dTouffe(x, y, s, c1 = '#c2b678', c2 = '#7f774a') {
    // Une touffe d'herbe : des brins souples qui retombent, deux tons.
    ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) { ctx.strokeStyle = i & 1 ? c1 : c2; const h = (9 + ((i + 3) % 3) * 4) * s; ctx.beginPath(); ctx.moveTo(x + i * 2.4, y); ctx.quadraticCurveTo(x + i * 2.8 * s, y - h, x + i * 4.6 * s, y - h * 0.8); ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  // Un buisson : un dôme de feuilles vertes, quelques brindilles au pied.
  function dBuisson(x, y, s) {
    const F = ['#22361a', '#3c5a24', '#62823a', '#9ab456'], g = Math.round(s * 10) + 11;
    ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 1.2; ligne(x - 3 * s, y, x - 5 * s, y - 5 * s); ligne(x + 2 * s, y, x + 4 * s, y - 5 * s);
    feuilles(x - 9 * s, y - 8 * s, 8.5 * s, F, g); feuilles(x + 9 * s, y - 8 * s, 8.5 * s, F, g + 9); feuilles(x, y - 14 * s, 10 * s, F, g + 21);
  }
  // La hutte en os de mammouth : un dôme de peaux poilues, des défenses courbes plantées en arceaux et liées de corde,
  // un crâne de mammouth au sommet, l'entrée sombre entre deux défenses, des os au pied.
  function dHutte(x, y) {
    const OS = '#e8dfc6', OS2 = '#b8ab8a';
    ctx.fillStyle = '#4a3624'; ctx.beginPath(); ctx.ellipse(x, y, 34, 15, 0, 0, Math.PI); ctx.ellipse(x, y, 34, 40, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    // Les peaux : des pans de fourrure brune et claire, poils dessinés dedans.
    masse([[x - 14, y - 16, 20, 20], [x + 14, y - 16, 20, 20], [x, y - 24, 26, 18]], '#7a5636', { poil: 120, graine: 81, plat: false });
    ctx.fillStyle = '#c8b088'; poly([x - 26, y - 14, x - 16, y - 30, x - 8, y - 26, x - 14, y - 10]); poly([x + 8, y - 34, x + 20, y - 30, x + 22, y - 18, x + 12, y - 22]);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let k = 0; k < 8; k++) ctx.fillRect(x - 24 + hasard(k, 82) * 44, y - 6 - hasard(k, 83) * 28, 4, 1);
    // Les défenses en arceaux, avec leur côté éclairé, liées de corde.
    ctx.lineCap = 'round';
    // Chaque défense part du sol, longe le dôme et se recourbe vers le haut sans rejoindre les autres.
    for (const [d, h] of [[-30, 26], [-20, 36], [-8, 40], [30, 26]]) {
      const x0 = x + d, sens = d < 0 ? 1 : -1, xt = x0 + sens * 9, yt = y - h;
      for (const [c, w, o] of [[OS2, 4.4, 0], [OS, 2.4, -0.8]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0 + o, y + 6 + o); ctx.quadraticCurveTo(x0 - sens * 2 + o, yt + h * 0.3, xt + o, yt + o); ctx.stroke(); }
      ctx.strokeStyle = '#c89a52'; ctx.lineWidth = 1.2; const ym = y - h * 0.45; ligne(x0 - sens * 1 - 2.5, ym, x0 - sens * 1 + 2.5, ym + 1);
    }
    ctx.lineCap = 'butt';
    // L'entrée : un trou sombre encadré de deux défenses qui se rejoignent.
    ctx.fillStyle = '#1a120d'; ctx.beginPath(); ctx.ellipse(x + 10, y + 7, 8, 5, 0, 0, Math.PI); ctx.ellipse(x + 10, y + 7, 8, 17, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OS2; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 1, y + 9); ctx.quadraticCurveTo(x + 1, y - 18, x + 10, y - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 21, y + 8); ctx.quadraticCurveTo(x + 19, y - 18, x + 10, y - 14); ctx.stroke();
    ctx.strokeStyle = OS; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x - 1.8, y + 8); ctx.quadraticCurveTo(x + 0.2, y - 18, x + 9.4, y - 15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 20.2, y + 7); ctx.quadraticCurveTo(x + 18.2, y - 18, x + 10, y - 15); ctx.stroke();
    // Le crâne de mammouth au sommet, et deux os au pied.
    // Le crâne : un dôme d'os, deux orbites, les alvéoles des défenses et le trou de la trompe.
    const cy0 = y - 41;
    ctx.fillStyle = OS2; poly([x - 9, cy0 + 2, x - 7, cy0 - 6, x, cy0 - 9, x + 7, cy0 - 6, x + 9, cy0 + 2, x + 4, cy0 + 7, x - 4, cy0 + 7]);
    ctx.fillStyle = OS; poly([x - 7.5, cy0 + 1, x - 6, cy0 - 5, x, cy0 - 8, x + 6, cy0 - 5, x + 7, cy0, x + 2, cy0 + 2, x - 3, cy0 + 2]);
    ctx.fillStyle = '#2a2019'; ovale(x - 4, cy0 - 1, 1.8, 1.4); ovale(x + 4, cy0 - 1, 1.8, 1.4); ovale(x, cy0 + 4, 1.6, 1.4);
    ctx.fillStyle = '#4a3a2a'; disque(x - 4.5, cy0 + 5, 1.4); disque(x + 4.5, cy0 + 5, 1.4);
    ctx.strokeStyle = OS; ctx.lineWidth = 2;
    for (const [a, b, c2, d2] of [[-30, 10, -20, 12], [24, 11, 33, 9]]) { ligne(x + a, y + b, x + c2, y + d2); ctx.fillStyle = OS; disque(x + a, y + b, 1.8); disque(x + c2, y + d2, 1.8); }
    ctx.lineCap = 'butt';
  }
  function dPortique(x, y) {
    ctx.strokeStyle = '#e9e3d2'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.quadraticCurveTo(x - 15, y - 36, x + 7, y - 56); ctx.stroke();
    ctx.strokeStyle = '#cfc4a6';
    ctx.beginPath(); ctx.moveTo(x + 9, y + 2); ctx.quadraticCurveTo(x + 15, y - 34, x - 7, y - 54); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#9c2f22'; ctx.fillRect(x - 1.5, y - 46, 3, 12);
  }
  function dSquelette(x, y) {
    ctx.strokeStyle = '#e9e3d2'; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 40 + i * 13, y - 4 + i * 3); ctx.quadraticCurveTo(x - 36 + i * 13, y - 52, x - 22 + i * 13, y - 44 + i * 3); ctx.stroke(); }
    ctx.lineWidth = 4; ligne(x - 46, y - 46, x + 36, y - 30);
    ctx.fillStyle = '#e9e3d2'; ovale(x + 52, y - 22, 13, 15);
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 50, y - 12); ctx.quadraticCurveTo(x + 62, y + 22, x + 92, y - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 58, y - 14); ctx.quadraticCurveTo(x + 74, y + 12, x + 98, y - 12); ctx.stroke();
    ctx.lineCap = 'butt';
  }
  function dPierre(x, y) {
    // Une pierre dressée, peinte d'une main à l'ocre rouge, la neige sur le sommet.
    ctx.fillStyle = '#6f757c'; poly([x - 9, y, x - 7, y - 52, x + 4, y - 58, x + 10, y - 4]);
    ctx.fillStyle = '#4e545a'; poly([x + 4, y - 58, x + 10, y - 4, x + 15, y - 8, x + 9, y - 54]);
    for (let k = 0; k < 30; k++) { ctx.fillStyle = k % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.12)'; ctx.fillRect(x - 7 + hasard(k, 71) * 15, y - 4 - hasard(k, 72) * 48, 1.4, 1); }
    mainOcre(x, y - 32, 1);
    ctx.fillStyle = 'rgba(232,238,242,.95)'; poly([x - 7, y - 52, x + 4, y - 58, x + 9, y - 54, x - 2, y - 49]);
  }
  // Une main peinte à l'ocre : la paume et cinq doigts écartés.
  function mainOcre(hx, hy, s, a = 0) {
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(a);
    ctx.fillStyle = '#a8321e'; ovale(0, 0, 3.4 * s, 3 * s);
    ctx.strokeStyle = '#a8321e'; ctx.lineCap = 'round'; ctx.lineWidth = 1.5 * s;
    for (const [dx, l, b] of [[-2.4, 5, -0.35], [-0.8, 6.4, -0.1], [0.8, 6.6, 0.08], [2.3, 5.6, 0.3]]) ligne(dx * s, -2 * s, (dx + Math.sin(b) * l) * s, (-2 - Math.cos(b) * l) * s);
    ligne(-3 * s, 0.5 * s, -6.5 * s, -2 * s); // le pouce
    ctx.fillStyle = '#d0563a'; ovale(-0.8 * s, -0.6 * s, 1.4 * s, 1 * s);
    ctx.lineCap = 'butt'; ctx.restore();
  }
  // Des stalagmites : une grande aiguille et ses petites sœurs, la pierre beige coulée en gouttes figées.
  function dStalag(x, y, s) {
    const g = Math.round(s * 10) + 17;
    const aiguille = (cx, w, h, k) => {
      ctx.fillStyle = '#3e3226'; poly([cx - w * s, y + 2, cx - w * 0.25 * s, y - h * 0.7 * s, cx, y - h * s, cx + w * 0.3 * s, y - h * 0.65 * s, cx + w * s, y + 3]);
      ctx.fillStyle = '#6a5a44'; poly([cx - w * 0.85 * s, y + 2, cx - w * 0.2 * s, y - h * 0.68 * s, cx, y - h * s, cx + w * 0.05 * s, y + 3]);
      ctx.fillStyle = '#8c7a5e'; poly([cx - w * 0.5 * s, y - h * 0.2 * s, cx - w * 0.12 * s, y - h * 0.72 * s, cx - 0.3 * s, y - h * 0.9 * s, cx - w * 0.2 * s, y - h * 0.3 * s]);
      // Les coulées : des gouttes figées, claires, qui pendent sur les flancs.
      for (let i = 0; i < 3; i++) { const u = 0.25 + i * 0.22 + hasard(i + k, g) * 0.1, gx = cx + (hasard(i + k, g + 1) - 0.5) * w * 0.9 * s, gy = y - h * u * s; ctx.fillStyle = '#9c8a6a'; ctx.fillRect(gx - 0.8 * s, gy, 1.6 * s, 3.5 * s); disque(gx, gy + 3.5 * s, 1 * s); }
    };
    aiguille(x + 9 * s, 4, 17, 3); aiguille(x - 9 * s, 4.5, 20, 6); aiguille(x, 8, 38, 0); aiguille(x + 5 * s, 3.5, 12, 9);
    bloc(x - 4 * s, y + 4, 4 * s, 3 * s, g, '#4a3e30', '#7a6a52', false);
  }
  // La torche : un manche de bois, la tête enroulée de corde et de poix, la flamme en trois couleurs, des étincelles.
  function dTorche(x, y, tps) {
    lumiere(x, y - 30, 230, 0.85 + Math.sin(tps * 8 + x) * 0.07 + Math.sin(tps * 13 + x) * 0.04, 1);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3d2e22'; ctx.lineWidth = 3.5; ligne(x, y, x + 1, y - 30);
    ctx.strokeStyle = '#6e5236'; ctx.lineWidth = 1.2; ligne(x + 0.8, y - 1, x + 1.6, y - 28);
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#4a3020'; poly([x - 3, y - 26, x + 5, y - 27, x + 4.5, y - 35, x - 2.5, y - 34]);
    ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 0.9; for (const k of [0, 2.4, 4.8, 7.2]) ligne(x - 2.8, y - 27 - k, x + 4.8, y - 28.5 - k);
    const o = Math.sin(tps * 10 + x) * 1.6, o2 = Math.sin(tps * 13 + x * 2) * 1.2;
    ctx.fillStyle = '#d2421a'; ctx.beginPath(); ctx.moveTo(x - 5, y - 33); ctx.quadraticCurveTo(x - 7, y - 45, x + 1 + o, y - 55); ctx.quadraticCurveTo(x + 9, y - 45, x + 7, y - 33); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f59a23'; ctx.beginPath(); ctx.moveTo(x - 3.5, y - 34); ctx.quadraticCurveTo(x - 4, y - 43, x + 1 + o2, y - 49); ctx.quadraticCurveTo(x + 7, y - 42, x + 5.5, y - 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe48a'; ctx.beginPath(); ctx.moveTo(x - 1.5, y - 34); ctx.quadraticCurveTo(x - 1.5, y - 39, x + 1 + o * 0.5, y - 43); ctx.quadraticCurveTo(x + 4, y - 39, x + 3.5, y - 34); ctx.closePath(); ctx.fill();
    // Des étincelles qui montent.
    ctx.fillStyle = '#ffc860';
    for (let k = 0; k < 3; k++) { const u = (tps * 0.9 + k / 3 + x * 0.01) % 1; ctx.globalAlpha = 1 - u; ctx.fillRect(x + 1 + Math.sin(u * 9 + k * 2) * 4, y - 50 - u * 18, 1.3, 1.3); }
    ctx.globalAlpha = 1;
  }
  // Des peintures à l'ocre sur le rebord de la roche : des mains aux doigts écartés, une bête.
  function dFresque(x, y) {
    mainOcre(x + 6, y - 22, 1, -0.15); mainOcre(x + 19, y - 30, 1.1, 0.1); mainOcre(x + 31, y - 34, 0.95, -0.05);
    ctx.strokeStyle = '#a8321e'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    const bx = x + 52, by = y - 44;
    ctx.beginPath(); ctx.moveTo(bx - 10, by + 3); ctx.quadraticCurveTo(bx, by - 9, bx + 12, by - 3); ctx.stroke();
    ligne(bx - 8, by + 3, bx - 9, by + 10); ligne(bx + 7, by - 1, bx + 8, by + 6); ligne(bx + 12, by - 3, bx + 17, by - 8);
    ctx.lineCap = 'butt';
  }
  function dGlacon(x, y, s) {
    ctx.fillStyle = '#8fa9b8'; poly([x - 22 * s, y + 3, x - 8 * s, y - 6 * s, x + 16 * s, y - 4 * s, x + 24 * s, y + 4, x + 4 * s, y + 10 * s]);
    ctx.fillStyle = '#e6eef2'; poly([x - 22 * s, y, x - 8 * s, y - 9 * s, x + 16 * s, y - 7 * s, x + 24 * s, y + 1, x + 4 * s, y + 7 * s]);
  }
  function dColonne(p, tps) {
    const L = N.longueur, W = N.largeur, ix = p.ix, iy = p.iy, h = p.h;
    const a = proj(ix, iy, 0), b = proj(ix, iy + 1, 0), c = proj(ix + 1, iy + 1, 0);
    const v = h2(ix, iy);
    if (!motifs) motifs = { g: motifRoche(T.R.falaise, -0.22, false), d: motifRoche(T.R.falaise, 0.08, false), t: motifRoche(T.R.haut, 0.08, true) };
    ctx.fillStyle = motifs.g;
    poly([a[0], a[1], b[0], b[1], b[0], b[1] - h * TZ, a[0], a[1] - h * TZ]);
    ctx.fillStyle = motifs.d;
    poly([b[0], b[1], c[0], c[1], c[0], c[1] - h * TZ, b[0], b[1] - h * TZ]);
    ctx.fillStyle = motifs.t;
    const t = proj(ix, iy, h);
    poly([t[0], t[1], t[0] + TW, t[1] - TH, t[0] + 2 * TW, t[1], t[0] + TW, t[1] + TH]);
    // Le rebord éclairé du dessus, et l'ombre au pied de la paroi.
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(Math.round(b[0]) - 1, Math.round(b[1] - h * TZ), 2, Math.round(h * TZ));
    ctx.fillStyle = 'rgba(0,0,0,.25)'; poly([a[0], a[1], b[0], b[1], c[0], c[1], c[0], c[1] - 8, b[0], b[1] - 8, a[0], a[1] - 8]);
    if (v > 0.9) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(Math.round(b[0] + 6 + v * 10), Math.round(b[1] - h * TZ * 0.7), 1, Math.round(h * TZ * 0.45)); }
    // L'entrée de la grotte, peinte sur la paroi.
    if (ix === L && N.fin.type === 'grotte') {
      const cy = W / 2, arche = (y) => 2.35 * Math.sqrt(Math.max(0, 1 - ((y - cy) / 2) * ((y - cy) / 2)));
      if (iy + 1 > cy - 2 && iy < cy + 2) {
        const y0 = Math.max(iy, cy - 2), y1 = Math.min(iy + 1, cy + 2);
        ctx.fillStyle = '#120d0c';
        ctx.beginPath();
        let q = proj(L, y0, 0); ctx.moveTo(q[0], q[1]);
        q = proj(L, y1, 0); ctx.lineTo(q[0], q[1]);
        for (let i = 0; i <= 6; i++) { const yy = y1 + (y0 - y1) * (i / 6); q = proj(L, yy, arche(yy)); ctx.lineTo(q[0], q[1]); }
        ctx.closePath(); ctx.fill();
        const lueur = 0.16 + Math.sin(tps * 7) * 0.04 + Math.sin(tps * 13) * 0.03;
        ctx.fillStyle = 'rgba(255,140,50,' + lueur.toFixed(3) + ')';
        ctx.fill();
      }
    }
  }
  function dFeu(x, y, allume, tps, gros) {
    const s = gros ? 1.5 : 1;
    // Le cercle de pierres (celles du fond d'abord), les bûches croisées, leur bout clair et le rougeoiement des braises.
    const pierreFeu = (i) => { const a = (i / 8) * 6.283, px = x + Math.cos(a) * 13 * s, py = y + Math.sin(a) * 6 * s;
      ctx.fillStyle = '#545454'; ovale(px, py, 4 * s, 2.8 * s); ctx.fillStyle = '#8a8a84'; ovale(px - 0.6 * s, py - 0.9 * s, 3 * s, 1.7 * s); ctx.fillStyle = '#6a7a34'; ctx.fillRect(px - 1.6 * s, py - 2.2 * s, 2 * s, 0.9 * s); };
    for (let i = 4; i < 8; i++) pierreFeu(i);
    ctx.lineCap = 'round';
    for (const [x0, y0, x1, y1] of [[-9, 1, 8, -4], [-7, -4, 8, 2], [-2, 3, 3, -7]]) {
      ctx.strokeStyle = '#3d2a1c'; ctx.lineWidth = 4 * s; ligne(x + x0 * s, y + y0 * s, x + x1 * s, y + y1 * s);
      ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 1.4 * s; ligne(x + x0 * s, y + (y0 - 1) * s, x + x1 * s, y + (y1 - 1) * s);
      ctx.fillStyle = '#b08858'; disque(x + x0 * s, y + y0 * s, 1.6 * s);
    }
    ctx.lineCap = 'butt';
    if (allume) { ctx.fillStyle = '#e8641e'; for (let k = 0; k < 5; k++) ctx.fillRect(x + (-6 + k * 3) * s, y + (-1 + (k % 2) * 2) * s, 1.6 * s, 1.2 * s); }
    for (let i = 0; i < 4; i++) pierreFeu(i);
    if (!allume) return;
    const f = (k, c, w, hh) => {
      const o = Math.sin(tps * 9 + k) * 2.5 * s;
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x - w, y - 3 * s);
      ctx.quadraticCurveTo(x - w * 1.1, y - hh * 0.5, x + o, y - hh - Math.sin(tps * 11 + k) * 3);
      ctx.quadraticCurveTo(x + w * 1.1, y - hh * 0.5, x + w, y - 3 * s);
      ctx.closePath(); ctx.fill();
    };
    f(0, '#e2561e', 9 * s, 30 * s); f(1.7, '#f59a23', 6.5 * s, 22 * s); f(3.1, '#ffe07a', 3.5 * s, 13 * s);
    ctx.fillStyle = '#ffc860';
    for (let k = 0; k < 4; k++) { const u = (tps * 0.8 + k / 4) % 1; ctx.globalAlpha = 1 - u; ctx.fillRect(x + Math.sin(u * 7 + k * 3) * 6 * s, y - (22 + u * 26) * s, 1.4, 1.4); }
    ctx.globalAlpha = 1;
  }
  // Les lumières ne sont plus peintes : elles sont notées, puis appliquées à toute l'image en paliers tramés.
  const lumieres = [];
  function lumiere(x, y, r, a, chaud) { lumieres.push(x, y, r, a, chaud); }
  function lueur(x, y, r, a) { lumiere(x, y, r * 2.2, a * 1.8, 1); }
  function dCoffre(x, y, ouvert, tps, style) {
    const etoile = (ex, ey) => {
      const e = (Math.sin(tps * 3) + 1) / 2;
      ctx.fillStyle = 'rgba(255,240,190,' + (0.35 + e * 0.5).toFixed(2) + ')';
      poly([ex, ey - 7, ex + 2, ey - 2, ex + 7, ey, ex + 2, ey + 2, ex, ey + 7, ex - 2, ey + 2, ex - 7, ey, ex - 2, ey - 2]);
    };
    if (style === 'amphore') {
      // Deux amphores de terre cuite, calées l'une contre l'autre ; ouvertes, il n'en reste que des tessons.
      if (ouvert) {
        ctx.fillStyle = '#6e3a22'; poly([x - 9, y + 2, x - 10, y - 7, x - 6, y - 4, x - 3, y - 9, x + 1, y - 4, x + 5, y - 8, x + 8, y + 1, x, y + 5]);
        ctx.fillStyle = '#2a1812'; poly([x - 7, y - 3, x - 3, y - 6, x + 1, y - 2, x + 5, y - 5, x + 6, y - 1, x, y + 2]);
        ctx.fillStyle = '#b5633a'; poly([x + 10, y + 3, x + 16, y + 1, x + 14, y + 5]); poly([x - 15, y + 1, x - 11, y - 1, x - 12, y + 4]); poly([x + 2, y + 7, x + 7, y + 6, x + 5, y + 9]);
        return;
      }
      const amphore = (ax, ay, k, pen) => {
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(pen); ctx.scale(k, k);
        ctx.fillStyle = '#7a3f24'; poly([-3, 2, 3, 2, 1, 6, -1, 6]); ovale(0, -8, 8.5, 11);
        ctx.fillStyle = '#b5633a'; ovale(1.2, -9, 7, 10);
        ctx.fillStyle = '#d68a55'; ovale(3.4, -12, 2.6, 5);
        ctx.fillStyle = '#7a3f24'; ctx.fillRect(-3, -24, 6, 7);
        ctx.fillStyle = '#b5633a'; ctx.fillRect(-1.6, -24, 4.6, 7);
        ctx.fillStyle = '#8a4a2a'; ctx.fillRect(-4.5, -26.5, 9, 3);
        ctx.strokeStyle = '#8a4a2a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-3.5, -22); ctx.quadraticCurveTo(-10, -21, -7, -13); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(3.5, -22); ctx.quadraticCurveTo(10, -21, 7, -13); ctx.stroke();
        ctx.lineCap = 'butt';
        // Les bandes peintes en clair, et la terre usée par endroits.
        ctx.fillStyle = '#e0b088'; ctx.fillRect(-7.2, -13, 14.4, 1.3); ctx.fillRect(-6.6, -10.5, 13.2, 0.9); ctx.fillRect(-5.2, -3, 10.4, 1);
        ctx.fillStyle = '#6e3a22'; ctx.fillRect(-6.5, -6, 13, 1.2);
        ctx.fillStyle = 'rgba(120,130,70,.55)'; ctx.fillRect(-5, -2, 3, 1.4); ctx.fillRect(2, -15, 2, 1.2);
        ctx.restore();
      };
      amphore(x - 7, y + 1, 0.82, -0.28); amphore(x + 4, y + 3, 1, 0.1);
      etoile(x + 13, y - 30);
      return;
    }
    if (style === 'tonneau') {
      // Deux tonneaux de La Rochelle, cerclés de fer, l'un debout, l'autre couché ; ouverts, les douelles éclatées.
      if (ouvert) {
        ctx.fillStyle = '#5a3a20'; for (const [a, b, r] of [[-10, 2, 0.3], [-2, 6, -0.4], [7, 0, 0.9], [12, 6, 0.2], [-14, -3, 1.3]]) { ctx.save(); ctx.translate(x + a, y + b); ctx.rotate(r); ctx.fillRect(-7, -1.6, 14, 3.2); ctx.fillStyle = '#8a5a30'; ctx.fillRect(-7, -1.6, 14, 1.2); ctx.fillStyle = '#5a3a20'; ctx.restore(); }
        ctx.strokeStyle = '#3a3a40'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x, y + 2, 10, 4, 0, 0, 6.283); ctx.stroke();
        return;
      }
      const debout = (bx, by) => {
        ctx.fillStyle = '#5a3a20'; ctx.fillRect(bx - 9, by - 22, 18, 22); ovale(bx, by, 9, 3.6);
        ctx.fillStyle = '#8a5a30'; ctx.beginPath(); ctx.moveTo(bx - 9, by - 22); ctx.quadraticCurveTo(bx - 11.5, by - 11, bx - 9, by); ctx.lineTo(bx + 1, by + 3); ctx.lineTo(bx + 1, by - 19); ctx.fill();
        ctx.fillStyle = '#a06c3a'; ctx.fillRect(bx - 5, by - 20, 3, 20);
        ctx.fillStyle = '#6e4826'; ovale(bx, by - 22, 9, 3.6); ctx.fillStyle = '#4a2e1a'; ovale(bx, by - 22, 7, 2.6);
        ctx.fillStyle = '#34343a'; for (const h of [-19, -11, -3]) ctx.fillRect(bx - 10, by + h, 20, 1.8);
      };
      debout(x - 7, y + 2);
      // Le tonneau couché, devant.
      ctx.fillStyle = '#5a3a20'; ovale(x + 8, y - 3, 10, 7.5); ctx.fillStyle = '#8a5a30'; ovale(x + 7, y - 4.5, 8.5, 5.5);
      ctx.fillStyle = '#6e4826'; ovale(x + 16, y - 3, 3.6, 7.2); ctx.fillStyle = '#4a2e1a'; ovale(x + 16.5, y - 3, 2.4, 5.4);
      ctx.fillStyle = '#34343a'; ctx.fillRect(x + 1, y - 10, 1.8, 14); ctx.fillRect(x + 10, y - 10.5, 1.8, 15);
      etoile(x + 14, y - 30);
      return;
    }
    if (style === 'capsule') {
      // Une capsule de ravitaillement : une coque blanche en œuf couché, une bande bleue, un voyant ; ouverte, les deux moitiés écartées.
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(x + 2, y + 2, 18, 6);
      if (ouvert) {
        ctx.fillStyle = '#b8c0ca'; ovale(x - 9, y - 4, 9, 6); ctx.fillStyle = '#1e2630'; ovale(x - 9, y - 5, 6.5, 3.6);
        ctx.fillStyle = '#b8c0ca'; ovale(x + 10, y - 3, 9, 6); ctx.fillStyle = '#1e2630'; ovale(x + 10, y - 4, 6.5, 3.6);
        return;
      }
      ctx.fillStyle = '#9aa4b0'; ovale(x, y - 7, 17, 10); ctx.fillStyle = '#e8ecf0'; ovale(x - 1, y - 9, 15.5, 8.5);
      ctx.fillStyle = '#ffffff'; ovale(x - 6, y - 12, 5, 2.4);
      ctx.fillStyle = '#2e6a9a'; ctx.fillRect(x - 2, y - 17, 4, 17);
      ctx.fillStyle = Math.floor(tps * 2) % 2 ? '#6ae0ff' : '#2a6a8a'; disque(x + 8, y - 8, 1.8);
      etoile(x + 14, y - 26);
      return;
    }
    if (style === 'conteneur') {
      // Un conteneur largué de nuit : un cylindre vert olive, son parachute blanc affaissé à côté ; ouvert, les cellules sorties.
      ctx.fillStyle = '#e8e4d8'; poly([x - 20, y + 2, x - 14, y - 6, x - 6, y - 3, x - 2, y + 5, x - 12, y + 8]);
      ctx.fillStyle = '#c8c2b0'; poly([x - 20, y + 2, x - 14, y - 2, x - 10, y + 6]);
      ctx.strokeStyle = '#d8d4c8'; ctx.lineWidth = 0.8; for (const k of [-6, -3, 0]) ligne(x - 6, y + k, x + 4, y - 4);
      if (ouvert) {
        ctx.fillStyle = '#3e4a2e'; ovale(x + 4, y - 2, 12, 5); ctx.fillStyle = '#1e2418'; ovale(x + 4, y - 3, 10, 3.5);
        ctx.fillStyle = '#56643e'; ctx.fillRect(x + 10, y + 2, 8, 6); ctx.fillRect(x - 2, y + 4, 7, 5);
        return;
      }
      ctx.fillStyle = '#3e4a2e'; ctx.save(); ctx.translate(x + 4, y - 6); ctx.rotate(-0.42);
      ctx.fillRect(-14, -6, 28, 12); ctx.fillStyle = '#56643e'; ctx.fillRect(-14, -6, 28, 5);
      ctx.fillStyle = '#2a3220'; for (const u of [-8, 0, 8]) ctx.fillRect(u, -6, 1.4, 12);
      ctx.fillStyle = '#2a3220'; ovale(14, 0, 3, 6); ctx.fillStyle = '#e8e4d8'; ctx.fillRect(-5, -2, 8, 3.2);
      ctx.restore();
      etoile(x + 16, y - 26);
      return;
    }
    // Les caisses et coffres « à l'ancienne » : un bloc de bois, et ce qui le distingue.
    const CAISSES = {
      bahut: ['#3e2a1a', '#6a4426', '#7e5430', '#2a2a2e', '#c9a24a', 0.55],
      cassone: ['#5a1e18', '#8a2e22', '#a03a2a', '#d8b040', '#d8b040', 0.5],
      caisse: ['#26324a', '#34466a', '#3e5280', '#d8b040', '#e8e2d0', 0.45],
      munitions: ['#4a4630', '#6a6444', '#7a7450', '#2a2a24', '#e8e2c8', 0.4],
    };
    if (CAISSES[style]) {
      const [cg, cd, ch, ferr, deco, h] = CAISSES[style];
      ctx.save(); ctx.translate(x, y);
      bloc(-0.34, 0.34, -0.22, 0.22, 0, h, cg, cd, ouvert ? '#1a120a' : ch);
      ctx.fillStyle = ferr; for (const u of [-0.24, 0.2]) poly([...Pi(u, 0.22, 0), ...Pi(u + 0.06, 0.22, 0), ...Pi(u + 0.06, 0.22, h), ...Pi(u, 0.22, h)]);
      if (ouvert) {
        ctx.fillStyle = cd; poly([...Pi(-0.34, -0.22, h), ...Pi(0.34, -0.22, h), ...Pi(0.34, -0.3, h + 0.5), ...Pi(-0.34, -0.3, h + 0.5)]);
        ctx.restore(); return;
      }
      if (style === 'bahut') { ctx.fillStyle = deco; const q = Pi(0, 0.22, h * 0.7); ctx.fillRect(q[0] - 2, q[1] - 2, 4, 4); }
      else if (style === 'cassone') {
        // Le coffre peint de la Renaissance : un cartouche doré au flanc.
        const q = Pi(0, 0.22, h * 0.5); ctx.strokeStyle = deco; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(q[0], q[1], 6, 3.6, 0, 0, 6.283); ctx.stroke();
        ctx.fillStyle = deco; disque(q[0], q[1], 1.6);
      } else if (style === 'caisse') {
        // La caisse du régiment : bleue, l'aigle peint en blanc.
        const q = Pi(0, 0.22, h * 0.5); ctx.fillStyle = deco; poly([q[0] - 5, q[1] - 2, q[0], q[1] - 4, q[0] + 5, q[1] - 2, q[0] + 2, q[1] + 2, q[0] - 2, q[1] + 2]);
      } else if (style === 'munitions') {
        // La caisse de munitions : des lettres au pochoir, des poignées de corde.
        const q = Pi(0, 0.22, h * 0.5); ctx.fillStyle = deco; for (let k = -2; k <= 2; k++) ctx.fillRect(q[0] + k * 3 - 1, q[1] - 2 - k * 0.6, 2, 3.4);
      }
      ctx.restore();
      etoile(x + 14, y - 24);
      return;
    }
    if (style === 'coffre') {
      // Un coffre de chêne cerclé de fer, pris à un drakkar ; ouvert, le couvercle rabattu en arrière.
      ctx.save(); ctx.translate(x, y);
      bloc(-0.32, 0.32, -0.2, 0.2, 0, 0.55, '#4a2e1a', '#7a4a28', ouvert ? '#1a100a' : null);
      ctx.fillStyle = '#2a2a2e'; for (const u of [-0.22, 0.2]) poly([...Pi(u, 0.2, 0), ...Pi(u + 0.07, 0.2, 0), ...Pi(u + 0.07, 0.2, 0.56), ...Pi(u, 0.2, 0.56)]);
      if (ouvert) {
        ctx.fillStyle = '#5a3820'; poly([...Pi(-0.32, -0.2, 0.55), ...Pi(0.32, -0.2, 0.55), ...Pi(0.32, -0.25, 1.05), ...Pi(-0.32, -0.25, 1.05)]);
        ctx.restore(); return;
      }
      ctx.fillStyle = '#8a5a30'; ctx.beginPath(); const a0 = Pi(-0.32, -0.2, 0.55), a1 = Pi(-0.32, 0.2, 0.55), a2 = Pi(0.32, 0.2, 0.55), a3 = Pi(0.32, -0.2, 0.55);
      poly([...a0, ...a1, ...a2, ...a3, a3[0], a3[1] - 5, a0[0], a0[1] - 5]); poly([...a1, ...a2, a2[0], a2[1] - 5, a1[0], a1[1] - 5]);
      ctx.fillStyle = '#d8b040'; { const q = Pi(0, 0.2, 0.42); ctx.fillRect(q[0] - 2, q[1] - 2, 4, 4); }
      ctx.restore();
      etoile(x + 14, y - 26);
      return;
    }
    // Un ballot de peaux roulées, ficelé de lanières, une ramure passée dans le nœud ; ouvert, les peaux sont étalées.
    if (ouvert) {
      ctx.fillStyle = '#4a3423'; poly([x - 17, y - 1, x - 10, y - 7, x - 1, y - 5, x + 8, y - 8, x + 17, y - 2, x + 12, y + 5, x + 1, y + 7, x - 11, y + 5]);
      ctx.fillStyle = '#7a5838'; poly([x - 13, y - 1, x - 8, y - 5, x - 1, y - 3, x + 7, y - 6, x + 13, y - 2, x + 9, y + 3, x, y + 5, x - 9, y + 3]);
      ctx.fillStyle = '#d9c9a4'; poly([x - 17, y - 1, x - 13, y - 1, x - 11, y + 5]); poly([x + 17, y - 2, x + 13, y - 2, x + 12, y + 5]);
      ctx.strokeStyle = '#e6dcc0'; ctx.lineWidth = 1.4; ligne(x - 6, y + 6, x - 12, y + 9); ligne(x + 5, y + 6, x + 13, y + 8);
      return;
    }
    ctx.fillStyle = '#3a2819'; ovale(x, y - 6, 17, 10.5);
    ctx.fillStyle = '#7a5838'; ovale(x + 0.8, y - 7.5, 15.4, 9.2);
    ctx.fillStyle = '#96714a'; ovale(x + 4, y - 11, 8.5, 4.2);
    // La fourrure claire qui dépasse aux deux bouts du rouleau.
    ctx.fillStyle = '#d9c9a4';
    for (const sd of [-1, 1]) for (let k = -2; k <= 2; k++) poly([x + sd * 13.5, y - 7.5 + k * 3 - 1.6, x + sd * 13.5, y - 7.5 + k * 3 + 1.6, x + sd * (18 + (k & 1) * 1.6), y - 7.5 + k * 3.4]);
    ctx.fillStyle = '#5a4028'; ctx.fillRect(x - 9, y - 4.5, 5, 1.2); ctx.fillRect(x + 2, y - 3, 6, 1.2); ctx.fillRect(x - 3, y - 13, 4, 1.2);
    // Les lanières et le nœud.
    ctx.strokeStyle = '#e6dcc0'; ctx.lineWidth = 2;
    for (const dx of [-6, 6]) { ctx.beginPath(); ctx.ellipse(x + dx, y - 7.5, 2.6, 9.4, 0, -1.75, 1.75); ctx.stroke(); }
    ctx.strokeStyle = '#efe7d2'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ligne(x - 9, y - 19, x + 10, y - 14); ligne(x - 9, y - 19, x - 12, y - 24); ligne(x - 5, y - 18, x - 5, y - 23); ligne(x + 10, y - 14, x + 13, y - 19);
    ctx.lineCap = 'butt';
    etoile(x + 14, y - 26);
  }


  // ---------- Acte III : Paris en 885 ----------
  // Un point du monde, en pixels, autour de l'objet posé (dx vers le haut à droite, dy vers le bas à droite, dz en hauteur).
  const Pi = (dx, dy, dz) => [(dx + dy) * TW, (dy - dx) * TH - (dz || 0) * TZ];
  // Un bloc vu de biais : la face de gauche (côté -x), la face de droite (côté +y), le dessus.
  function bloc(x0, x1, y0, y1, z0, z1, cg, cd, ch) {
    const q = (a, b, c) => Pi(a, b, c), f = (pts) => poly(pts.flat());
    if (cg) { ctx.fillStyle = cg; f([q(x0, y0, z0), q(x0, y1, z0), q(x0, y1, z1), q(x0, y0, z1)]); }
    if (cd) { ctx.fillStyle = cd; f([q(x0, y1, z0), q(x1, y1, z0), q(x1, y1, z1), q(x0, y1, z1)]); }
    if (ch) { ctx.fillStyle = ch; f([q(x0, y0, z1), q(x0, y1, z1), q(x1, y1, z1), q(x1, y0, z1)]); }
  }
  // Un toit à deux pentes, le faîte dans l'axe x.
  function toit(x0, x1, y0, y1, z0, zf, deb, c1, c2, cp) {
    const ym = (y0 + y1) / 2, q = Pi, f = (pts) => poly(pts.flat());
    // Le pignon de gauche (triangle), puis le pan de droite, celui qu'on voit.
    ctx.fillStyle = cp; f([q(x0, y0 - deb, z0), q(x0, y1 + deb, z0), q(x0, ym, zf)]);
    ctx.fillStyle = c1; f([q(x0 - deb, ym, zf), q(x1 + deb, ym, zf), q(x1 + deb, y1 + deb, z0 - 0.15), q(x0 - deb, y1 + deb, z0 - 0.15)]);
    ctx.fillStyle = c2; f([q(x0 - deb, ym, zf), q(x0 - deb, y1 + deb, z0 - 0.15), q(x0 - deb + 0.12, y1 + deb, z0 - 0.15), q(x0 - deb + 0.12, ym, zf)]);
  }
  // Une chaumière franque : murs de torchis à pans de bois, toit de chaume. Brûlée, le chaume est noir et percé.
  function dChaumiere(brule) {
    bloc(-0.9, 0.9, -0.6, 0.6, 0, 1.25, '#a08a62', '#c4ad80', null);
    ctx.strokeStyle = '#4a3422'; ctx.lineWidth = 2.2;
    for (const u of [-0.9, -0.3, 0.3, 0.9]) { const a = Pi(u, 0.6, 0), b = Pi(u, 0.6, 1.25); ligne(a[0], a[1], b[0], b[1]); }
    for (const v of [-0.6, 0, 0.6]) { const a = Pi(-0.9, v, 0), b = Pi(-0.9, v, 1.25); ligne(a[0], a[1], b[0], b[1]); }
    { const a = Pi(-0.9, 0.6, 0.62), b = Pi(0.9, 0.6, 0.62); ligne(a[0], a[1], b[0], b[1]); }
    // La porte basse.
    ctx.fillStyle = '#2a1c12'; poly([...Pi(-0.1, 0.6, 0), ...Pi(0.25, 0.6, 0), ...Pi(0.25, 0.6, 0.85), ...Pi(-0.1, 0.6, 0.85)]);
    const ch = brule ? ['#2a221c', '#3a2e24', '#1c1612'] : ['#a88a4a', '#c8a85c', '#7a6234'];
    toit(-0.9, 0.9, -0.6, 0.6, 1.2, 2.35, 0.22, ch[1], ch[2], brule ? '#5a4a38' : '#8a7452');
    // Les touffes et les lignes du chaume.
    ctx.strokeStyle = brule ? '#120e0a' : '#8a6c38'; ctx.lineWidth = 1;
    for (let k = 1; k < 9; k++) { const u = -1.1 + k * 0.25, a = Pi(u, 0, 2.35), b = Pi(u, 0.82, 1.05); ligne(a[0], a[1], b[0], b[1]); }
    ctx.fillStyle = brule ? '#3e3228' : '#d8bc70'; { const a = Pi(-1.12, 0, 2.35), b = Pi(1.12, 0, 2.35); ctx.lineWidth = 3; ctx.strokeStyle = ctx.fillStyle; ligne(a[0], a[1], b[0], b[1]); }
    if (brule) {
      // Le toit crevé, les chevrons noircis à nu.
      ctx.fillStyle = '#0e0a08'; poly([...Pi(-0.2, 0.15, 2.1), ...Pi(0.5, 0.15, 2.1), ...Pi(0.6, 0.6, 1.5), ...Pi(-0.3, 0.6, 1.5)]);
      ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 1.6; for (const u of [-0.05, 0.25, 0.5]) { const a = Pi(u, 0.05, 2.25), b = Pi(u, 0.6, 1.5); ligne(a[0], a[1], b[0], b[1]); }
    }
  }
  // Une croix de bois au bord du chemin, ou de pierre dans le cimetière de l'abbaye.
  function dCroix(pierre) {
    const c = pierre ? ['#8a8478', '#b4ad9c'] : ['#4a3422', '#7a5636'];
    ctx.fillStyle = c[0]; ctx.fillRect(-2.5, -46, 5, 46); ctx.fillRect(-11, -38, 22, 4.5);
    ctx.fillStyle = c[1]; ctx.fillRect(-0.5, -45, 2, 44); ctx.fillRect(-10, -37.5, 20, 1.6);
    if (pierre) { ctx.strokeStyle = c[1]; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, -36, 7, 0, 6.2832); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(1, 0, 8, 3);
  }
  // Une tombe : une dalle levée, arrondie, une croix gravée.
  function dTombe() {
    ctx.fillStyle = '#5e5a50'; poly([-7, 0, -7, -14, -5, -18, 0, -19.5, 5, -18, 7, -14, 7, 0]);
    ctx.fillStyle = '#8a857a'; poly([-5, 0, -5, -14, -3, -17, 0, -18, 3, -17, 5, -14, 5, 0]);
    ctx.fillStyle = '#4a463e'; ctx.fillRect(-0.7, -15, 1.4, 9); ctx.fillRect(-3, -12.5, 6, 1.4);
    ctx.fillStyle = 'rgba(80,110,60,.6)'; ctx.fillRect(-5, -3, 4, 3); ctx.fillRect(2, -1.5, 3, 1.5);
  }
  // L'oriflamme : la bannière rouge des Francs, en queues d'aronde, au bout d'une lance.
  function dOriflamme() {
    ctx.strokeStyle = '#4a321e'; ctx.lineWidth = 2.6; ligne(0, 0, 0.6, -66);
    ctx.fillStyle = '#c9cdd0'; poly([-1.5, -66, 2.4, -66, 0.6, -73]);
    ctx.fillStyle = '#8a1410'; poly([1, -63, 24, -61, 17, -55, 26, -49, 1, -47]);
    ctx.fillStyle = '#c42a1e'; poly([1, -63, 18, -61.5, 13, -56, 1, -55]);
    ctx.fillStyle = '#e8c860'; for (const k of [0, 1, 2]) disque(6 + k * 5, -58 + k * 0.4, 1.3);
  }
  // Les bannières de 1429 : la croix rouge de saint Georges des Anglais, ou le blanc semé de lis d'or des Français.
  function dBanniere(france) {
    ctx.strokeStyle = '#4a321e'; ctx.lineWidth = 2.6; ligne(0, 0, 0.6, -66);
    ctx.fillStyle = '#c9cdd0'; poly([-1.5, -66, 2.4, -66, 0.6, -73]);
    ctx.fillStyle = '#b8b0a0'; poly([1, -63, 24, -62, 24, -44, 1, -45]);
    ctx.fillStyle = '#efe9dc'; poly([1, -63, 22.5, -62, 22.5, -45.5, 1, -46.5]);
    if (france) { ctx.fillStyle = '#d8a83a'; for (const [a, b] of [[6, -58], [15, -57.5], [10, -52], [19, -51.5], [6, -49.5]]) { poly([a, b - 2.6, a + 1.6, b, a, b + 2, a - 1.6, b]); } }
    else { ctx.fillStyle = '#b8241e'; ctx.fillRect(9.5, -62.5, 4, 16.5); ctx.fillRect(1, -56.5, 21.5, 4); }
  }
  // Un pavillon de toile du camp anglais : une tente ronde rayée, toit en cône, un fanion au sommet.
  function dPavillon(rouge) {
    const R = 26, H = 22, T = 44, c1 = rouge ? '#b8342a' : '#2f4a7a', c2 = '#ece4d2';
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * Math.PI, a1 = ((k + 1) / 8) * Math.PI, x0 = -Math.cos(a0) * R, x1 = -Math.cos(a1) * R, y0 = Math.sin(a0) * R * 0.45, y1 = Math.sin(a1) * R * 0.45;
      ctx.fillStyle = k % 2 ? c1 : c2; poly([x0, y0, x1, y1, x1, y1 - H, x0, y0 - H]);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.05 + 0.25 * (k / 8)).toFixed(2) + ')'; poly([x0, y0, x1, y1, x1, y1 - H, x0, y0 - H]);
    }
    ctx.fillStyle = '#2a1c14'; poly([-4, R * 0.45, 4, R * 0.45, 3, R * 0.45 - 15, -3, R * 0.45 - 15]);
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * Math.PI, a1 = ((k + 1) / 8) * Math.PI;
      ctx.fillStyle = k % 2 ? c2 : c1; poly([-Math.cos(a0) * (R + 3), Math.sin(a0) * R * 0.48 - H, -Math.cos(a1) * (R + 3), Math.sin(a1) * R * 0.48 - H, 0, -T - H * 0.4]);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.12 * (1 - k / 8)).toFixed(2) + ')'; poly([-Math.cos(a0) * (R + 3), Math.sin(a0) * R * 0.48 - H, -Math.cos(a1) * (R + 3), Math.sin(a1) * R * 0.48 - H, 0, -T - H * 0.4]);
    }
    ctx.strokeStyle = '#4a321e'; ctx.lineWidth = 1.6; ligne(0, -T - H * 0.4, 0, -T - H * 0.4 - 12);
    ctx.fillStyle = c1; poly([0, -T - H * 0.4 - 12, 10, -T - H * 0.4 - 9, 0, -T - H * 0.4 - 6]);
  }
  // Un cyprès d'Italie : une flamme vert sombre, étroite et haute, feuillage en écailles.
  function dCypres(s) {
    const h = 64 * s, w = 9 * s;
    ctx.fillStyle = '#3a2a1c'; ctx.fillRect(-1.5 * s, -6 * s, 3 * s, 6 * s);
    const F = ['#1c2c1e', '#2a4028', '#3a5634', '#547048'];
    ctx.fillStyle = F[0]; ctx.beginPath(); ctx.moveTo(0, -h); ctx.quadraticCurveTo(w * 1.3, -h * 0.45, w * 0.7, -4 * s); ctx.lineTo(-w * 0.7, -4 * s); ctx.quadraticCurveTo(-w * 1.3, -h * 0.45, 0, -h); ctx.fill();
    ctx.fillStyle = F[1]; ctx.beginPath(); ctx.moveTo(0, -h + 2); ctx.quadraticCurveTo(-w * 1.1, -h * 0.45, -w * 0.55, -6 * s); ctx.lineTo(w * 0.1, -6 * s); ctx.quadraticCurveTo(-w * 0.2, -h * 0.5, 0, -h + 2); ctx.fill();
    for (let k = 0; k < 14; k++) {
      const v = 0.12 + (k / 14) * 0.8, lw = Math.sin(v * Math.PI * 0.95 + 0.15) * w * 0.9, x = -lw * 0.6 + ((k * 0.37) % 1) * lw * 1.1, y = -h + v * h;
      ctx.fillStyle = F[k % 3 === 0 ? 3 : 2]; ovale(x, y, 1.8 * s, 1.1 * s);
    }
  }
  // Une meule de foin : un gros tas doré en cloche, bossu, hérissé de brins, une ceinture de corde, l'ombre au pied.
  function dMeule(s, sel) {
    if (sel) {
      // Un tas de sel des marais : un cône blanc, bleuté à l'ombre, qui scintille.
      const r = 15 * s, h = 18 * s;
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ovale(2, 1, r * 1.05, r * 0.32);
      ctx.fillStyle = '#b8c4cc'; poly([-r, 0, -r * 0.2, -h, r * 0.15, -h * 1.02, r, 0]);
      ctx.fillStyle = '#eef2f4'; poly([-r, 0, -r * 0.2, -h, r * 0.15, -h * 1.02, -r * 0.1, 0]);
      ctx.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) ctx.fillRect(-r * 0.7 + k * r * 0.22, -h * (0.2 + ((k * 0.37) % 1) * 0.5), 1.2, 1.2);
      return;
    }
    const r = 17 * s, h = 26 * s;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ovale(2, 1, r * 1.1, r * 0.36);
    const bord = (k0, dr) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = Math.PI * t, bos = 1 + Math.sin(i * 2.7 + k0) * 0.06; pts.push(-Math.cos(a) * r * (dr) * bos * (1 - 0.25 * Math.sin(a) * Math.sin(a) * 0), -Math.sin(a) * h * (0.55 + 0.45 * Math.sin(a)) * bos); } return pts; };
    ctx.fillStyle = '#8a6a2c'; poly([-r, 0, ...bord(0, 1), r, 0]);
    ctx.fillStyle = '#b8923e'; poly([-r * 0.9, -1, ...bord(1, 0.9).slice(0, 18), 0, -2]);
    ctx.fillStyle = '#d8b65e'; poly([-r * 0.6, -h * 0.5, -r * 0.45, -h * 0.85, -r * 0.1, -h * 0.97, r * 0.05, -h * 0.7, -r * 0.3, -h * 0.4]);
    ctx.strokeStyle = '#efd88a'; ctx.lineWidth = 0.9;
    for (let k = 0; k < 18; k++) { const u = (k * 0.618) % 1, x = -r * 0.85 + u * r * 1.7, y = -h * (0.1 + ((k * 0.37) % 1) * 0.75) * (1 - Math.abs(u - 0.5)); ligne(x, y, x + (k % 2 ? 3 : -3) * s, y - 2.5 * s); }
    ctx.strokeStyle = '#6a4e22'; ctx.lineWidth = 0.8;
    for (let k = 0; k < 10; k++) { const x = -r * 0.8 + k * r * 0.18; ligne(x, -2, x * 0.7, -h * 0.35); }
    ctx.strokeStyle = '#5a3e1a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, -h * 0.34, r * 0.95, r * 0.2, 0, 0.1, Math.PI - 0.1); ctx.stroke();
  }
  // Un arbre haché par les obus : un tronc nu, cassé net, deux moignons de branches.
  function dSouche(s) {
    const h = 34 * s, w = 4.2 * s;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ovale(2, 1, 8 * s, 3 * s);
    ctx.fillStyle = '#2e2620'; poly([-w, 0, -w * 0.8, -h, -w * 0.2, -h - 5 * s, w * 0.3, -h + 2 * s, w * 0.7, -h - 3 * s, w, 0]);
    ctx.fillStyle = '#4a3e32'; poly([-w, 0, -w * 0.8, -h, -w * 0.2, -h - 5 * s, -w * 0.1, 0]);
    ctx.strokeStyle = '#2e2620'; ctx.lineWidth = 2 * s; ligne(0, -h * 0.6, 9 * s, -h * 0.75); ligne(0, -h * 0.4, -8 * s, -h * 0.55);
    ctx.fillStyle = '#c8b89a'; poly([-w * 0.2, -h - 5 * s, w * 0.3, -h + 2 * s, w * 0.7, -h - 3 * s]);
  }
  // Les barbelés : deux piquets de fer tordus, et le fil qui s'enroule entre eux.
  // Le hérisson tchèque : trois poutrelles d'acier croisées, plantées sur la plage contre les bateaux et les chars.
  function dHerisson() {
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ovale(1, 2, 14, 4);
    for (const [a, b, c2, d2, col] of [[-12, 2, 10, -18, '#4a4440'], [12, 3, -9, -17, '#5a5450'], [-2, 6, 2, -20, '#3a3632']]) {
      ctx.strokeStyle = col; ctx.lineWidth = 4; ligne(a, b, c2, d2);
      ctx.strokeStyle = 'rgba(160,110,70,.55)'; ctx.lineWidth = 1.2; ligne(a + 1, b - 1, c2 + 1, d2 - 1);
    }
  }
  // Un blockhaus du mur de l'Atlantique : un bloc de béton gris, une meurtrière noire, de l'herbe sur le toit.
  // ---------- Acte X : le décor du futur ----------
  // Un lampadaire de la mégapole : un mât fin, un néon de couleur au bout du bras.
  const NEONS = ['#ff4ad8', '#4ae0ff', '#ffd04a', '#7aff7a'];
  function dLampadaire(v) {
    const c0 = NEONS[v % NEONS.length];
    ctx.strokeStyle = '#2a2e36'; ctx.lineWidth = 3; ligne(0, 0, 0, -78); ligne(0, -78, 12, -84);
    ctx.fillStyle = '#3a3e46'; ctx.fillRect(-4, -4, 8, 4);
    ctx.fillStyle = c0; ctx.fillRect(8, -86, 12, 3); ctx.globalAlpha = 0.3; disque(14, -84, 10); ctx.globalAlpha = 1;
    ctx.fillStyle = c0; ctx.fillRect(-1, -60, 2, 30);
  }
  // Une borne : un petit terminal de métal, son écran allumé.
  function dBorne(v) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(2, 1, 14, 5);
    ctx.fillStyle = '#4a5058'; poly([-10, 0, -9, -26, 9, -26, 10, 0]); ctx.fillStyle = '#6a7078'; poly([-10, 0, -9, -26, 0, -26, -1, 0]);
    ctx.fillStyle = '#2a2e36'; poly([-10, -26, -6, -30, 12, -30, 9, -26]);
    ctx.fillStyle = '#10161c'; ctx.fillRect(-6, -22, 11, 8); ctx.fillStyle = NEONS[(v + 1) % NEONS.length]; ctx.fillRect(-5, -21, 9, 2); ctx.fillRect(-5, -17, 5, 1.5);
  }
  // Un gratte-ciel au loin : une tour sombre, ses fenêtres allumées, une antenne rouge au sommet.
  function dTour(s0, v) {
    const w = 26 * s0, h = 200 * s0 + v * 20;
    ctx.fillStyle = '#1e2430'; ctx.fillRect(-w, -h, w * 2, h); ctx.fillStyle = '#2a3242'; ctx.fillRect(-w, -h, w * 0.8, h);
    ctx.fillStyle = '#141820'; ctx.fillRect(-w - 2, -h - 4, w * 2 + 4, 5);
    for (let yy = -h + 10; yy < -6; yy += 9) for (let xx = -w + 4; xx < w - 4; xx += 7) if (h2(xx + v * 13, yy) > 0.55) { ctx.fillStyle = h2(xx, yy + v) > 0.85 ? '#ff9ad8' : '#ffe0a0'; ctx.fillRect(xx, yy, 3, 4); }
    ctx.strokeStyle = '#3a4250'; ctx.lineWidth = 1.5; ligne(0, -h - 4, 0, -h - 26); ctx.fillStyle = '#ff3a3a'; disque(0, -h - 26, 2.2);
  }
  // Une fusée sur son pas de tir : un fuselage blanc, une bande de couleur, trois ailerons, la tour de lancement.
  function dFusee() {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(4, 2, 34, 10);
    ctx.fillStyle = '#5a6068'; ctx.fillRect(-30, -8, 60, 8);
    ctx.strokeStyle = '#c84a2a'; ctx.lineWidth = 2; for (let k = 0; k < 9; k++) { ligne(18, -8 - k * 20, 26, -28 - k * 20); ligne(26, -8 - k * 20, 18, -28 - k * 20); }
    ligne(18, -8, 18, -188); ligne(26, -8, 26, -188);
    ctx.fillStyle = '#c8ced6'; poly([-12, -10, -12, -170, 12, -170, 12, -10]); ctx.fillStyle = '#f2f4f6'; poly([-12, -10, -12, -170, 0, -170, 0, -10]);
    ctx.fillStyle = '#e8ecf0'; poly([-12, -170, 0, -210, 12, -170]); ctx.fillStyle = '#c8302a'; poly([-12, -170, 0, -210, 0, -170]);
    ctx.fillStyle = '#2e6a9a'; ctx.fillRect(-12, -120, 24, 10);
    ctx.fillStyle = '#c8302a'; poly([-12, -40, -24, -10, -12, -14]); poly([12, -40, 24, -10, 12, -14]);
    ctx.fillStyle = '#1e2630'; disque(0, -146, 4); ctx.fillStyle = '#6ae0ff'; disque(-1, -147, 2);
  }
  // Une antenne parabolique sur son pied.
  function dParabole() {
    ctx.strokeStyle = '#4a5058'; ctx.lineWidth = 3; ligne(0, 0, 0, -30);
    ctx.fillStyle = '#c8ced6'; ctx.beginPath(); ctx.ellipse(4, -40, 16, 12, -0.6, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#e8ecf0'; ctx.beginPath(); ctx.ellipse(5, -41, 12, 9, -0.6, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = '#8a929c'; ctx.lineWidth = 1.2; ligne(5, -41, 16, -52); ctx.fillStyle = '#ff3a3a'; disque(16, -52, 1.8);
  }
  function dBlockhaus() {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(4, 2, 34, 9);
    ctx.fillStyle = '#8a8a84'; poly([-30, 0, -26, -22, 26, -22, 30, 0]);
    ctx.fillStyle = '#a2a29c'; poly([-30, 0, -26, -22, 0, -22, -2, 0]);
    ctx.fillStyle = '#6a6a64'; poly([-27, -22, -20, -30, 20, -30, 27, -22]);
    ctx.fillStyle = '#5a6a3e'; poly([-22, -29, -12, -33, 8, -32, 19, -29]);
    ctx.fillStyle = '#141414'; poly([-14, -14, 14, -14, 12, -9, -12, -9]);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(-26, -21, 52, 2);
    ctx.strokeStyle = 'rgba(60,60,56,.6)'; ctx.lineWidth = 0.8; for (const x of [-18, -6, 8, 20]) ligne(x, -2, x + 1, -20);
  }
  function dBarbele() {
    ctx.strokeStyle = '#3a342c'; ctx.lineWidth = 2; ligne(-12, 4, -11, -14); ligne(12, -4, 13, -20);
    ctx.strokeStyle = 'rgba(150,145,135,.9)'; ctx.lineWidth = 0.8;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24, x = -12 + t * 25, y = 2 - t * 8 - 4 - k * 4 + Math.sin(i * 1.6) * 3; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.fillStyle = '#9a948a'; for (let i = 0; i < 8; i++) ctx.fillRect(-10 + i * 3, -6 - (i % 3) * 4, 1.4, 1.4);
  }
  // ---------- Les lieux marquants (second audit GPT, 18 déc.) ----------
  // Un grand monument par âge, au bord du chemin, dans le premier niveau : on reconnaît l'époque d'un coup d'œil.
  // Les trois plus hauts (campanile, phare, tour du futur) sont posés plus petits : sinon leur sommet sort de l'écran.
  const LIEU_HAUT = new Set(['lombardie', 'sword', 'megapole']);
  const LIEUX = {
    // I. La grande hutte en os de mammouth (comme à Mejyritch, il y a 15 000 ans) : un dôme de peaux, cerclé d'os et de mâchoires,
    // l'entrée sous une arche de deux défenses, la fumée du foyer.
    vallee() {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ovale(6, 4, 92, 24);
      ctx.fillStyle = '#6a4a32'; ctx.beginPath(); ctx.ellipse(0, 0, 80, 92, 0, Math.PI, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = '#87603f'; ctx.beginPath(); ctx.ellipse(-12, 0, 62, 86, 0, Math.PI, 1.62 * Math.PI); ctx.lineTo(-12, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(40,26,16,.5)'; ctx.lineWidth = 1.2; for (const a of [-50, -20, 10, 40]) { ctx.beginPath(); ctx.moveTo(a, -2); ctx.quadraticCurveTo(a * 0.6, -60, a * 0.15, -88); ctx.stroke(); }
      // Les os : des mâchoires empilées au pied, des os longs en travers du dôme.
      for (let i = 0; i < 13; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 13, x = Math.cos(a) * 82, y = Math.sin(a) * 18 - 4; ctx.fillStyle = '#e8dcc0'; ovale(x, y, 9, 6); ctx.fillStyle = '#b8a888'; ovale(x + 2, y + 2, 6, 3); }
      ctx.strokeStyle = '#e2d6ba'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const [a, b, c, d] of [[-70, -30, -30, -70], [60, -36, 20, -76], [-40, -62, 10, -86], [30, -66, -6, -90]]) ligne(a, b, c, d);
      // L'entrée et l'arche de défenses.
      ctx.fillStyle = '#1e140c'; ctx.beginPath(); ctx.ellipse(10, 0, 18, 30, 0, Math.PI, 2 * Math.PI); ctx.fill();
      ctx.strokeStyle = '#f2e8d0'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-14, 2); ctx.quadraticCurveTo(-18, -46, 12, -52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(34, 2); ctx.quadraticCurveTo(38, -46, 8, -52); ctx.stroke();
      ctx.lineCap = 'butt';
      // La neige sur le dôme, la fumée qui sort du sommet.
      ctx.fillStyle = 'rgba(240,246,252,.85)'; ctx.beginPath(); ctx.ellipse(-6, -84, 40, 12, 0, Math.PI, 2 * Math.PI); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(200,200,200,' + (0.35 - i * 0.07) + ')'; disque(-2 + i * 6, -100 - i * 16, 7 + i * 3); }
    },
    // II. La porte d'un camp romain : la palissade sur son talus, deux tours de bois, la porte, l'aigle et l'étendard rouge.
    boiens() {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ovale(6, 4, 110, 22);
      ctx.fillStyle = '#5a6a3a'; poly([-110, 6, -96, -14, 96, -14, 110, 6]);
      for (let x = -100; x < 100; x += 7) { if (x > -22 && x < 22) continue; ctx.fillStyle = (x / 7) & 1 ? '#7a5a3a' : '#6a4c30'; poly([x, -12, x, -52, x + 3.5, -58, x + 7, -52, x + 7, -12]); }
      for (const tx of [-40, 26]) {
        ctx.fillStyle = '#5a4028'; ctx.fillRect(tx, -110, 14, 98); ctx.fillStyle = '#6e5034'; ctx.fillRect(tx, -110, 6, 98);
        ctx.fillStyle = '#7a5a3a'; ctx.fillRect(tx - 8, -128, 30, 20); ctx.fillStyle = '#8c6a46'; ctx.fillRect(tx - 8, -128, 14, 20);
        ctx.fillStyle = '#3a2a1a'; poly([tx - 11, -128, tx + 7, -142, tx + 25, -128]);
        ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.5; ligne(tx - 6, -112, tx + 20, -112);
      }
      ctx.fillStyle = '#4a3420'; ctx.fillRect(-26, -86, 52, 10); ctx.fillStyle = '#2a1c10'; ctx.fillRect(-20, -76, 40, 64);
      ctx.fillStyle = '#6a4c30'; ctx.fillRect(-20, -76, 19, 64); ctx.fillRect(1, -76, 19, 64);
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1; for (let y = -70; y < -14; y += 8) ligne(-20, y, 20, y);
      // L'aigle d'or au sommet d'une hampe, l'étendard rouge (vexillum).
      ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 2.5; ligne(0, -86, 0, -168);
      ctx.fillStyle = '#d8a83a'; poly([-12, -166, 0, -174, 12, -166, 4, -168, 0, -160, -4, -168]); disque(0, -176, 3.4);
      ctx.fillStyle = '#9a2a24'; poly([-14, -152, 14, -152, 14, -126, 0, -120, -14, -126]); ctx.fillStyle = '#d8a83a'; ctx.fillRect(-10, -146, 20, 3); ctx.fillRect(-6, -140, 12, 10);
    },
    // III. L'abbaye pillée au bord de la Seine : une église romane, son clocher carré, le toit éventré qui fume encore.
    seine() {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ovale(8, 4, 96, 22);
      ctx.fillStyle = '#a89c84'; poly([-90, 0, -90, -62, 30, -62, 30, 0]); ctx.fillStyle = '#c2b69c'; poly([-90, 0, -90, -62, -30, -62, -30, 0]);
      ctx.fillStyle = '#5a3a2a'; poly([-96, -60, -30, -96, 36, -60]); ctx.fillStyle = '#6e4a34'; poly([-96, -60, -30, -96, -30, -60]);
      ctx.fillStyle = '#1e1612'; poly([-22, -82, -2, -70, -14, -64, -30, -72]);
      for (const x of [-78, -54, -6, 14]) { ctx.fillStyle = '#2a2018'; ctx.fillRect(x, -44, 10, 22); ctx.beginPath(); ctx.arc(x + 5, -44, 5, Math.PI, 0); ctx.fill(); }
      ctx.fillStyle = '#9a8e76'; ctx.fillRect(30, -140, 42, 140); ctx.fillStyle = '#b8ac92'; ctx.fillRect(30, -140, 20, 140);
      ctx.fillStyle = '#4a3020'; poly([26, -138, 51, -176, 76, -138]); ctx.fillStyle = '#5e3e2a'; poly([26, -138, 51, -176, 51, -138]);
      for (const y of [-120, -86]) { ctx.fillStyle = '#1e1612'; ctx.fillRect(38, y, 8, 16); ctx.fillRect(56, y, 8, 16); }
      ctx.fillStyle = '#2a1c14'; ctx.fillRect(40, -36, 22, 36); ctx.beginPath(); ctx.arc(51, -36, 11, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#2a1c14'; ctx.lineWidth = 2; ligne(51, -176, 51, -190); ligne(45, -184, 57, -184);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(70,66,62,' + (0.45 - i * 0.08) + ')'; disque(-14 + i * 8, -96 - i * 18, 8 + i * 4); }
    },
    // IV. La tour de guet du roi sur la Loire : un donjon rond crénelé, ses meurtrières, la bannière bleue aux lys d'or.
    loire() {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ovale(6, 4, 70, 20);
      ctx.fillStyle = '#9a9488'; ctx.fillRect(-42, -150, 84, 150); ctx.fillStyle = '#b8b2a4'; ctx.fillRect(-42, -150, 34, 150);
      ctx.fillStyle = '#7e786c'; ctx.fillRect(14, -150, 28, 150);
      ctx.strokeStyle = 'rgba(70,66,58,.45)'; ctx.lineWidth = 1; for (let y = -140; y < 0; y += 12) ligne(-42, y, 42, y);
      for (let x = -46; x < 46; x += 14) { ctx.fillStyle = '#a8a294'; ctx.fillRect(x, -166, 9, 16); }
      ctx.fillStyle = '#8a8478'; ctx.fillRect(-48, -152, 96, 6);
      for (const [x, y] of [[-12, -120], [10, -86], [-14, -54]]) { ctx.fillStyle = '#1a1612'; ctx.fillRect(x, y, 4, 16); }
      ctx.fillStyle = '#2a1e14'; ctx.fillRect(-12, -34, 24, 34); ctx.beginPath(); ctx.arc(0, -34, 12, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#3a3026'; ctx.lineWidth = 2.5; ligne(0, -166, 0, -226);
      ctx.fillStyle = '#2a4a9a'; poly([2, -224, 50, -216, 44, -202, 50, -188, 2, -194]);
      ctx.fillStyle = '#e8c440'; for (const [x, y] of [[14, -214], [30, -210], [20, -200]]) { disque(x, y, 2.6); ctx.fillRect(x - 0.8, y, 1.6, 5); }
    },
    // V. Le campanile lombard : une haute tour de brique, ses arcades, la cloche, le toit en pointe ; un cyprès à son pied.
    lombardie() {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ovale(6, 4, 54, 16);
      ctx.fillStyle = '#a8583a'; ctx.fillRect(-26, -210, 52, 210); ctx.fillStyle = '#c4704c'; ctx.fillRect(-26, -210, 22, 210);
      ctx.strokeStyle = 'rgba(90,40,24,.5)'; ctx.lineWidth = 1; for (let y = -200; y < 0; y += 40) ligne(-26, y, 26, y);
      for (const y of [-160, -110, -60]) { ctx.fillStyle = '#5a2a1a'; ctx.fillRect(-6, y, 12, 18); ctx.beginPath(); ctx.arc(0, y, 6, Math.PI, 0); ctx.fill(); }
      ctx.fillStyle = '#e8dcc4'; ctx.fillRect(-30, -214, 60, 6);
      ctx.fillStyle = '#2a160e'; for (const x of [-20, 4]) { ctx.fillRect(x, -244, 16, 28); ctx.beginPath(); ctx.arc(x + 8, -244, 8, Math.PI, 0); ctx.fill(); }
      ctx.fillStyle = '#c89a3a'; poly([-4, -236, 4, -236, 6, -224, -6, -224]);
      ctx.fillStyle = '#b4603e'; ctx.fillRect(-26, -254, 52, 4);
      ctx.fillStyle = '#7a3a24'; poly([-28, -254, 0, -298, 28, -254]); ctx.fillStyle = '#94482c'; poly([-28, -254, 0, -298, 0, -254]);
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.6; ligne(0, -298, 0, -300);
      ctx.fillStyle = '#2e4a2a'; ctx.beginPath(); ctx.ellipse(46, -40, 10, 44, 0, 0, 6.2832); ctx.fill(); ctx.fillStyle = '#3e5e36'; ctx.beginPath(); ctx.ellipse(43, -44, 5, 36, 0, 0, 6.2832); ctx.fill();
    },
    // VI. Le fort de la Prée sur l'île de Ré : un bastion de pierre blonde en pointe, sa guérite, le drapeau blanc du roi.
    re() {
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ovale(6, 6, 118, 22);
      ctx.fillStyle = '#c8b48a'; poly([-116, 4, -100, -44, 0, -60, 100, -44, 116, 4, 0, 22]);
      ctx.fillStyle = '#dccaa0'; poly([-116, 4, -100, -44, 0, -60, 0, 22]);
      ctx.fillStyle = '#b8a47a'; poly([-100, -44, 0, -60, 100, -44, 0, -30]);
      ctx.strokeStyle = 'rgba(120,100,70,.5)'; ctx.lineWidth = 1; for (let k = 1; k < 4; k++) { ligne(-116 + k * 4, 4 - k * 12, 0, 22 - k * 20); ligne(0, 22 - k * 20, 116 - k * 4, 4 - k * 12); }
      ctx.fillStyle = '#e4d6b0'; ctx.fillRect(-12, -92, 24, 34); ctx.fillStyle = '#5a4a36'; poly([-16, -92, 0, -110, 16, -92]);
      ctx.fillStyle = '#2a2018'; ctx.fillRect(-4, -82, 8, 10);
      ctx.fillStyle = '#4a4440'; for (const x of [-64, 48]) { ctx.fillRect(x, -56, 18, 5); disque(x + 18, -53, 3); }
      ctx.strokeStyle = '#3a3026'; ctx.lineWidth = 2.5; ligne(60, -50, 60, -150);
      ctx.fillStyle = '#f4f0e4'; poly([62, -148, 110, -140, 104, -126, 110, -112, 62, -118]);
      ctx.fillStyle = '#d8b040'; for (const [x, y] of [[78, -136], [92, -130]]) { disque(x, y, 2.4); ctx.fillRect(x - 0.7, y, 1.4, 4); }
    },
    // VII. La tente de l'Empereur au bivouac : la grande tente rayée, l'aigle de la Garde sur sa hampe, le drapeau tricolore,
    // deux braseros allumés devant l'entrée.
    bivouac() {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ovale(6, 4, 96, 22);
      ctx.fillStyle = '#2e4a8a'; poly([-90, 0, -60, -70, 60, -70, 90, 0]);
      for (let i = 0; i < 9; i++) { const a = -90 + i * 20, b = a + 10; ctx.fillStyle = '#f2eee2'; poly([a, 0, b, 0, -60 + (b + 90) * 120 / 180, -70, -60 + (a + 90) * 120 / 180, -70]); }
      ctx.fillStyle = '#1e2e5a'; poly([-64, -70, 0, -112, 64, -70]); ctx.fillStyle = '#2a3e72'; poly([-64, -70, 0, -112, 0, -70]);
      ctx.fillStyle = '#d8b040'; ctx.fillRect(-64, -72, 128, 4);
      ctx.fillStyle = '#16100c'; poly([-16, 0, 0, -52, 16, 0]); ctx.fillStyle = '#e8dcbc'; poly([-16, 0, -6, -30, -2, 0]);
      ctx.strokeStyle = '#2a1e14'; ctx.lineWidth = 2; ligne(0, -112, 0, -124);
      ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 2.5; ligne(70, -6, 70, -150);
      ctx.fillStyle = '#2a4a9a'; ctx.fillRect(72, -146, 14, 30); ctx.fillStyle = '#f4f0e4'; ctx.fillRect(86, -146, 14, 30); ctx.fillStyle = '#c8302a'; ctx.fillRect(100, -146, 14, 30);
      ctx.fillStyle = '#d8b040'; poly([62, -152, 70, -160, 78, -152, 72, -154, 70, -148, 68, -154]); disque(70, -162, 3);
      for (const x of [-34, 34]) { ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 2; ligne(x - 5, 0, x, -16); ligne(x + 5, 0, x, -16); ctx.fillStyle = '#3a3430'; ctx.fillRect(x - 6, -20, 12, 5); ctx.fillStyle = '#ff9a3a'; poly([x - 5, -20, x, -34, x + 5, -20]); ctx.fillStyle = '#ffe08a'; poly([x - 2, -20, x, -27, x + 2, -20]); }
    },
    // VIII. Le clocher en ruine de Flabas : la tour éventrée par les obus, les poutres noircies, le coq penché.
    caures() {
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(6, 4, 74, 20);
      ctx.fillStyle = '#8a847a'; poly([-40, 0, -40, -170, -24, -184, -8, -162, 6, -196, 18, -176, 40, -150, 40, 0]);
      ctx.fillStyle = '#a49e92'; poly([-40, 0, -40, -170, -24, -184, -8, -162, -6, 0]);
      ctx.fillStyle = '#26221e'; poly([-14, -120, 10, -132, 18, -96, -4, -84]); ctx.fillRect(-10, -58, 18, 30); ctx.beginPath(); ctx.arc(-1, -58, 9, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 3; ligne(-30, -150, 30, -170); ligne(-20, -176, 26, -140);
      ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 1.6; ligne(6, -196, 14, -214); ctx.fillStyle = '#6a5a3a'; poly([12, -216, 22, -212, 16, -208]);
      ctx.fillStyle = '#7a746a'; for (const [x, y, r] of [[-56, -4, 10], [-44, 2, 7], [48, -2, 12], [62, 2, 8], [30, 4, 6]]) ovale(x, y, r, r * 0.6);
      ctx.fillStyle = '#5a5248'; ctx.fillRect(-62, -30, 20, 30); ctx.fillRect(44, -22, 18, 22);
    },
    // IX. Le phare de Ouistreham : la tour blanche, la lanterne au sommet, le haut peint en rouge.
    sword() {
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ovale(6, 4, 46, 14);
      ctx.fillStyle = '#d8d6d0'; poly([-22, 0, -14, -226, 14, -226, 22, 0]); ctx.fillStyle = '#f2f0ec'; poly([-22, 0, -14, -226, -2, -226, -4, 0]);
      ctx.fillStyle = '#c8302a'; poly([-15.5, -196, -14, -226, 14, -226, 15.5, -196]); ctx.fillStyle = '#e04a3a'; poly([-15.5, -196, -14, -226, -2, -226, -3, -196]);
      ctx.fillStyle = '#3a3a3a'; ctx.fillRect(-20, -230, 40, 5);
      ctx.fillStyle = '#ffe9a0'; ctx.fillRect(-9, -250, 18, 20); ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 1.5; ligne(-3, -250, -3, -230); ligne(3, -250, 3, -230);
      ctx.fillStyle = '#2a2a2a'; poly([-12, -250, 0, -262, 12, -250]);
      ctx.fillStyle = 'rgba(255,240,180,.25)'; poly([0, -240, -110, -262, -110, -222]);
      for (const y of [-160, -110, -60]) { ctx.fillStyle = '#2a2e34'; ctx.fillRect(-3, y, 6, 10); }
      ctx.fillStyle = '#2a2018'; ctx.fillRect(-7, -22, 14, 22);
      ctx.fillStyle = '#c8c4b8'; ctx.fillRect(-46, -16, 26, 16); ctx.fillStyle = '#7a3a2a'; poly([-48, -16, -33, -28, -18, -16]);
    },
    // X. La tour Hélios de la mégapole : un gratte-ciel de verre, son anneau holographique qui tourne, l'écran géant.
    megapole() {
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(6, 4, 64, 18);
      ctx.fillStyle = '#1a2030'; poly([-40, 0, -32, -280, 32, -280, 40, 0]); ctx.fillStyle = '#26304a'; poly([-40, 0, -32, -280, -6, -280, -8, 0]);
      for (let y = -270; y < -6; y += 8) for (let x = -30; x < 30; x += 6) if (h2(x + 7, y) > 0.5) { ctx.fillStyle = h2(x, y + 3) > 0.8 ? '#ff7ae0' : '#8ae8ff'; ctx.fillRect(x, y, 3, 3); }
      ctx.fillStyle = '#ff4ad8'; ctx.fillRect(-36, -120, 72, 3); ctx.fillStyle = '#4ae0ff'; ctx.fillRect(-34, -200, 68, 3);
      ctx.fillStyle = '#0c1018'; ctx.fillRect(-58, -176, 46, 30); ctx.fillStyle = '#ff4ad8'; ctx.fillRect(-55, -173, 40, 24);
      ctx.fillStyle = '#ffe0f6'; ctx.fillRect(-50, -168, 22, 3); ctx.fillRect(-50, -162, 30, 3); ctx.fillRect(-50, -156, 16, 3);
      ctx.strokeStyle = 'rgba(120,240,255,.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, -240, 60, 14, 0, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,240,255,.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, -240, 60, 14, 0, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = '#3a4250'; ctx.lineWidth = 2; ligne(0, -280, 0, -298); ctx.fillStyle = '#ff3a3a'; disque(0, -298, 2.6);
    },
  };

  // Un moulin de l'île de Ré : une tour ronde blanchie à la chaux, un toit conique, quatre ailes de toile.
  function dMoulin() {
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ovale(3, 1, 18, 6);
    ctx.fillStyle = '#d8d2c4'; poly([-12, 0, -10, -46, 10, -46, 12, 0]);
    ctx.fillStyle = '#f2eee4'; poly([-12, 0, -10, -46, 0, -46, -1, 0]);
    ctx.fillStyle = '#3a2a1e'; ctx.fillRect(-3, -14, 6, 14); ctx.fillRect(4, -32, 3, 4);
    ctx.fillStyle = '#6a4a32'; poly([-13, -45, 0, -62, 13, -45]); ctx.fillStyle = '#8a6444'; poly([-13, -45, 0, -62, 0, -45]);
    ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 2;
    const cx = 2, cy = -52;
    for (let k = 0; k < 4; k++) {
      const a = k * 1.5708 + 0.4, ex = cx + Math.cos(a) * 30, ey = cy + Math.sin(a) * 30;
      ligne(cx, cy, ex, ey);
      ctx.fillStyle = 'rgba(240,232,214,.9)'; const nx = -Math.sin(a) * 6, ny = Math.cos(a) * 6;
      poly([cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, ex, ey, ex + nx, ey + ny, cx + Math.cos(a) * 8 + nx, cy + Math.sin(a) * 8 + ny]);
    }
    ctx.fillStyle = '#2a1e16'; disque(cx, cy, 2.4);
  }
  // Un pieu taillé en pointe : les palissades des bastilles anglaises.
  function dPieu(s) {
    const h = 26 * s;
    ctx.fillStyle = '#4a3220'; poly([-3.2, 0, -3.2, -h, 0, -h - 7, 3.2, -h, 3.2, 0]);
    ctx.fillStyle = '#6e4c30'; poly([-1, 0, -1, -h, 0, -h - 6, 2.2, -h, 2.2, 0]);
    ctx.fillStyle = '#c8a878'; poly([0, -h - 7, 3.2, -h, 1.2, -h - 1]);
    ctx.fillStyle = 'rgba(30,20,12,.5)'; ctx.fillRect(-3.2, -h * 0.45, 6.4, 1.2);
  }
  // Un drakkar sur la Seine : coque de clin, boucliers peints sur le plat-bord, la voile rayée, la proue en dragon.
  function dDrakkar(voile) {
    const L = 2.6, f = (pts) => poly(pts.flat());
    // La coque : une longue ellipse effilée, plus sombre sous la ligne d'eau.
    const bord = [], fond = [];
    for (let k = 0; k <= 12; k++) { const u = -L + (2 * L * k) / 12, l = 0.42 * Math.sqrt(1 - (u / L) * (u / L)) + 0.02; bord.push(Pi(u, l, 0.55 + Math.pow(u / L, 6) * 0.6)); fond.push(Pi(u, l * 0.7, 0)); }
    ctx.fillStyle = '#3a2618'; f([...bord, ...fond.slice().reverse()]);
    ctx.strokeStyle = '#5a3c24'; ctx.lineWidth = 1;
    for (const h of [0.15, 0.3, 0.45]) { ctx.beginPath(); for (let k = 0; k <= 12; k++) { const u = -L + (2 * L * k) / 12, l = 0.42 * Math.sqrt(1 - (u / L) * (u / L)) + 0.02, q = Pi(u, l * (0.7 + h * 0.6), h + Math.pow(u / L, 6) * 0.6 * h / 0.55); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke(); }
    // Les boucliers sur le flanc.
    const cs = ['#a8382a', '#d8b040', '#2a2a2a', '#e0d2b0', '#2f4a7a'];
    for (let k = 0; k < 9; k++) { const u = -1.7 + k * 0.42, l = 0.42 * Math.sqrt(1 - (u / L) * (u / L)), q = Pi(u, l, 0.5); ctx.fillStyle = '#2a1c12'; ovale(q[0], q[1], 5.2, 4.4); ctx.fillStyle = cs[k % 5]; ovale(q[0], q[1], 4.2, 3.6); ctx.fillStyle = '#9aa0a4'; disque(q[0], q[1], 1.2); }
    // La proue : le cou et la tête du dragon ; la poupe enroulée.
    const pr = Pi(L, 0, 0.9), pr2 = Pi(L + 0.35, 0, 1.9), po = Pi(-L, 0, 0.9), po2 = Pi(-L - 0.25, 0, 1.7);
    ctx.strokeStyle = '#3a2618'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pr[0], pr[1]); ctx.quadraticCurveTo(pr2[0] + 6, pr2[1] + 10, pr2[0], pr2[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(po[0], po[1]); ctx.quadraticCurveTo(po2[0] - 6, po2[1] + 8, po2[0] + 3, po2[1] + 3); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#3a2618'; poly([pr2[0] - 3, pr2[1] + 2, pr2[0] + 9, pr2[1] - 1, pr2[0] + 2, pr2[1] - 6]);
    ctx.fillStyle = '#d8b040'; disque(pr2[0] + 2, pr2[1] - 2, 1.2);
    if (!voile) return;
    // Le mât et la grande voile carrée, rayée de rouge et de blanc.
    const m0 = Pi(0, 0, 0.5), m1 = Pi(0, 0, 4.4);
    ctx.strokeStyle = '#4a321e'; ctx.lineWidth = 2.4; ligne(m0[0], m0[1], m1[0], m1[1]);
    const a = Pi(-0.05, -1.25, 4.2), b = Pi(0.05, 1.25, 4.2), c = Pi(0.15, 1.15, 1.6), d = Pi(-0.15, -1.15, 1.6);
    for (let k = 0; k < 6; k++) {
      const u0 = k / 6, u1 = (k + 1) / 6, l = (p0, p1, u) => [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u];
      ctx.fillStyle = k % 2 ? '#e8dcc0' : '#a82a1e';
      poly([...l(a, b, u0), ...l(a, b, u1), ...l(d, c, u1), ...l(d, c, u0)]);
    }
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 1.6; ligne(a[0], a[1], b[0], b[1]);
  }
  // Un pan du rempart de la Cité : de gros moellons, un chemin de ronde crénelé. La face qui regarde le chemin est éclairée.
  function dRempart(tour) {
    const H = tour ? 5.2 : 3.6, l = tour ? 0.95 : 0.5;
    bloc(-0.5, 0.5, -l, l, 0, H, '#5e5548', '#8e8470', '#a89e88');
    ctx.fillStyle = 'rgba(40,34,26,.55)';
    for (let r = 0; r < H * 3; r++) for (let k = 0; k < 3; k++) { const u = -0.5 + (k + (r % 2) * 0.5) / 3; if (u > 0.5) continue; const q = Pi(u, l, r / 3 + 0.33); ctx.fillRect(q[0] - 0.5, q[1] - 0.5, 1, 10); }
    for (let r = 1; r < H * 3; r++) { const a = Pi(-0.5, l, r / 3), b = Pi(0.5, l, r / 3); ctx.strokeStyle = 'rgba(40,34,26,.35)'; ctx.lineWidth = 1; ligne(a[0], a[1], b[0], b[1]); }
    // Les merlons.
    for (const u of tour ? [-0.5, -0.05, 0.4] : [-0.5, 0.1]) bloc(u, u + 0.3, l - 0.25, l, H, H + 0.4, '#5e5548', '#9a907a', '#b4aa94');
    if (tour) {
      // Une meurtrière et le toit pointu de la tour.
      ctx.fillStyle = '#1a1410'; { const q = Pi(0, l, 3.2); ctx.fillRect(q[0] - 1.2, q[1] - 12, 2.4, 12); }
    }
  }
  // L'église de l'abbaye, au fond : la nef, le clocher carré, les toits de tuiles.
  function dEglise() {
    bloc(-2.2, 1.2, -1, 1, 0, 2.4, '#7a7266', '#b0a690', null);
    toit(-2.2, 1.2, -1, 1, 2.35, 3.8, 0.15, '#6a3a2a', '#4a2a1e', '#8e8470');
    // Les fenêtres en plein cintre, éclairées de l'intérieur.
    for (const u of [-1.6, -0.8, 0, 0.8]) { const q = Pi(u, 1, 1.2); ctx.fillStyle = '#2a1c14'; ctx.fillRect(q[0] - 3, q[1] - 14, 6, 14); ctx.beginPath(); ctx.arc(q[0], q[1] - 14, 3, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#e8a040'; ctx.fillRect(q[0] - 1.8, q[1] - 12, 3.6, 11); }
    // Le clocher.
    bloc(1.2, 2.4, -0.6, 0.6, 0, 5.2, '#6e675c', '#a49a86', null);
    const s0 = Pi(1.2, -0.6, 5.2), s1 = Pi(1.2, 0.6, 5.2), s2 = Pi(2.4, 0.6, 5.2), sp = Pi(1.8, 0, 7.2);
    ctx.fillStyle = '#4a2a1e'; poly([...s0, ...s1, ...sp]); ctx.fillStyle = '#6a3a2a'; poly([...s1, ...s2, ...sp]);
    { const q = Pi(1.8, 0.6, 4.1); ctx.fillStyle = '#1a120e'; ctx.fillRect(q[0] - 4, q[1] - 10, 8, 10); ctx.beginPath(); ctx.arc(q[0], q[1] - 10, 4, Math.PI, 0); ctx.fill(); }
    ctx.strokeStyle = '#d8c890'; ctx.lineWidth = 1.6; ligne(sp[0], sp[1], sp[0], sp[1] - 10); ligne(sp[0] - 4, sp[1] - 7, sp[0] + 4, sp[1] - 7);
  }
  // Le cheval de Michel, attaché au départ : robe baie, crinière noire, la selle et la housse aux couleurs de Michel.
  function dCheval(coul) {
    ctx.fillStyle = '#2a1c12'; for (const [a, b] of [[-15, 0], [-9, 1], [9, 0], [14, 1]]) ctx.fillRect(a, b - 18, 3.4, 18);
    ctx.fillStyle = '#7a4a28'; ovale(0, -26, 19, 9.5);
    ctx.fillStyle = '#9a6034'; ovale(-2, -28.5, 14, 5.5);
    for (const [a, b] of [[-14, 0], [-8, 1], [8, 0], [13, 1]]) { ctx.fillStyle = '#6a3e22'; ctx.fillRect(a, b - 19, 3, 17); ctx.fillStyle = '#e8e0d0'; ctx.fillRect(a, b - 3, 3, 2.4); }
    // L'encolure, la tête, la crinière.
    ctx.fillStyle = '#7a4a28'; poly([13, -30, 19, -44, 25, -46, 22, -30]);
    ctx.fillStyle = '#7a4a28'; poly([19, -46, 29, -40, 30, -37, 26, -36, 20, -40]);
    ctx.fillStyle = '#1e1410'; poly([12, -31, 17, -46, 21, -48, 19, -42, 15, -30]); disque(26.5, -41, 0.9);
    ctx.fillStyle = '#1e1410'; poly([-18, -28, -23, -18, -21, -16, -17, -24]);
    // La housse et la selle.
    ctx.fillStyle = coul; poly([-8, -34, 8, -34, 9, -20, -9, -20]);
    ctx.fillStyle = '#e8c860'; ctx.fillRect(-9, -21.5, 18, 1.5);
    ctx.fillStyle = '#4a2e1a'; ovale(0, -35, 7.5, 3);
  }

  // ---------- Les armes ----------
  function dArme(type, hx, hy, th, c) {
    // Dessinées d'après la planche des armes de Tanguy (graphisme/references/armes.webp) :
    // les ligatures de cuir clair, les pierres taillées à facettes, le bronze des gardes et les poignées gainées de rouge.
    const dx = Math.cos(th), dy = Math.sin(th), nx = -dy, ny = dx;
    const P = (a, b = 0) => [hx + dx * a + nx * b, hy + dy * a + ny * b];
    const forme = (pts) => poly(pts.flatMap(([a, b]) => P(a, b)));
    const seg = (a0, a1, w, coul) => { ctx.strokeStyle = coul; ctx.lineWidth = w; const p0 = P(a0), p1 = P(a1); ligne(p0[0], p0[1], p1[0], p1[1]); };
    const LIEN = '#e2cc94', BRONZE = '#c9a24a';
    // Une ligature : des tours de lanière serrés autour du manche, entre a0 et a1.
    const lier = (a0, a1, w, coul = LIEN) => { for (let a = a0; a <= a1 + 0.01; a += 1.5) { const q0 = P(a, -w), q1 = P(a + 0.6, w); ctx.strokeStyle = coul; ctx.lineWidth = 0.9; ligne(q0[0], q0[1], q1[0], q1[1]); } };
    // Un manche de bois, avec son côté éclairé.
    const manche = (a0, a1, w) => { seg(a0, a1, w, c('arme')); ctx.strokeStyle = c('arme', 0.22); ctx.lineWidth = Math.max(0.7, w * 0.28); const q0 = P(a0 + 1, -w * 0.22), q1 = P(a1 - 1, -w * 0.22); ligne(q0[0], q0[1], q1[0], q1[1]); };
    // Une pierre taillée en feuille, avec une facette claire et une facette sombre.
    // Le silex est plus sombre que le métal : un gris de pierre, tiré de la couleur de pointe du combattant.
    const sx = (f) => { const b = c('pointe'); return b === '#ffffff' ? b : nuance(nuance(b, -0.34), f); };
    const pierre = (a0, a1, w) => {
      ctx.fillStyle = sx(-0.12); forme([[a1, 0], [a0 + (a1 - a0) * 0.42, -w], [a0, -w * 0.45], [a0, w * 0.45], [a0 + (a1 - a0) * 0.42, w]]);
      ctx.fillStyle = sx(0.18); forme([[a1, 0], [a0 + (a1 - a0) * 0.42, -w], [a0 + (a1 - a0) * 0.3, -w * 0.2], [a0 + (a1 - a0) * 0.6, 0]]);
      ctx.fillStyle = sx(-0.32); for (const [a, b] of [[0.55, 0.45], [0.3, 0.6], [0.75, -0.15]]) { const q = P(a0 + (a1 - a0) * a, w * b); ctx.fillRect(q[0] - 0.5, q[1] - 0.5, 1, 1); }
    };
    ctx.lineCap = 'round';
    if (type === 'massue') {
      // La massue : un manche gainé de lanières, une tête de bois noueuse et bosselée.
      manche(-3, 11, 3.6);
      ctx.fillStyle = c('arme'); forme([[9, -2.2], [14, -3.6], [20, -4.6], [24, -3.4], [25.5, 0], [24, 3.6], [19, 4.8], [14, 3.4], [9, 2.2]]);
      ctx.fillStyle = c('arme', 0.2); forme([[12, -2.6], [19, -3.8], [23, -2.6], [21, -0.6], [15, -0.8]]);
      ctx.fillStyle = c('arme', -0.28); for (const [a, b, r] of [[17, 2.4, 1.3], [21.5, 1.2, 1.1], [14.5, 1.2, 0.9]]) { const q = P(a, b); disque(q[0], q[1], r); }
      lier(-1.5, 3, 1.9);
    } else if (type === 'gourdin') {
      ctx.strokeStyle = c('arme'); ctx.lineWidth = 3.5; ligne(hx - dx * 3, hy - dy * 3, hx + dx * 13, hy + dy * 13);
      ctx.lineWidth = 6; ligne(hx + dx * 13, hy + dy * 13, hx + dx * 22, hy + dy * 22);
      ctx.fillStyle = c('arme'); disque(hx + dx * 24 - dy * 3, hy + dy * 24 + dx * 3, 3.2); disque(hx + dx * 24 + dy * 3, hy + dy * 24 - dx * 3, 3.2);
    } else if (type === 'lance' || type === 'sagaie') {
      // La sagaie : une hampe, une pointe de silex en feuille, ligaturée en croix.
      const lon = type === 'lance' ? 34 : 26;
      manche(-14, lon + 1, type === 'lance' ? 2.8 : 2.3);
      pierre(lon - 0.5, lon + 11, 3.6);
      lier(lon - 3.5, lon + 0.5, 1.8);
      ctx.strokeStyle = LIEN; ctx.lineWidth = 0.9; for (const s of [-1, 1]) { const q0 = P(lon - 1, -2 * s), q1 = P(lon + 2.5, 2.2 * s); ligne(q0[0], q0[1], q1[0], q1[1]); }
    } else if (type === 'hache') {
      // La hache de pierre : une lourde pierre à deux lobes, fixée au manche par une ligature en croix.
      manche(-4, 24, 3.4);
      ctx.fillStyle = sx(-0.12); forme([[15, -1.5], [14, -8], [17, -10], [22, -9.5], [24, -6], [23, -1.5], [23, 1.5], [24, 6], [22, 9.5], [17, 10], [14, 8], [15, 1.5]]);
      ctx.fillStyle = sx(0.18); forme([[16, -2], [15.5, -7.6], [18, -9.2], [21, -8], [19.5, -3]]);
      ctx.fillStyle = sx(-0.3); for (const [a, b] of [[20, 6.5], [17.5, 7.8], [22, -6.5], [18, 4]]) { const q = P(a, b); ctx.fillRect(q[0] - 0.6, q[1] - 0.6, 1.2, 1.2); }
      ctx.strokeStyle = LIEN; ctx.lineWidth = 1.1; for (const s of [-1, 1]) { const q0 = P(15.5, -3 * s), q1 = P(22.5, 3 * s); ligne(q0[0], q0[1], q1[0], q1[1]); }
      lier(9, 13, 2); lier(-1.5, 2, 2);
    } else if (type === 'corne') {
      // La corne d'aurochs du sonneur : large au pavillon, recourbée, cerclée de bronze.
      ctx.fillStyle = c('arme', -0.1); forme([[-2, -1], [6, -2.4], [13, -4.5], [17, -8], [19, -6], [15, -1], [7, 2.2], [-2, 1]]);
      ctx.fillStyle = c('arme', 0.2); forme([[0, -0.6], [7, -1.8], [13, -3.6], [16, -6.8], [14, -2.8], [7, 0.2]]);
      ctx.fillStyle = c('pointe'); for (const a of [2, 9]) { const q0 = P(a, -2.2), q1 = P(a, 2); ctx.strokeStyle = c('pointe'); ctx.lineWidth = 1.2; ligne(q0[0], q0[1], q1[0], q1[1]); }
      ctx.fillStyle = '#2a1c14'; { const q = P(18, -7); disque(q[0], q[1], 1.3); }
    } else if (type === 'massueOs') {
      // La massue du Briseur : un gros tronc ligaturé, hérissé de bouts d'os.
      manche(-4, 12, 4.2); lier(-3, 2, 2.2);
      ctx.fillStyle = c('arme'); forme([[10, -3], [16, -5], [27, -5.6], [30, -3], [30, 3], [27, 5.6], [16, 5], [10, 3]]);
      ctx.fillStyle = c('arme', 0.2); forme([[12, -3], [27, -4.6], [29, -2.4], [15, -1.6]]);
      lier(14, 19, 5, LIEN); lier(24, 27, 5.4, LIEN);
      ctx.fillStyle = c('pointe'); for (const [a, b] of [[17, 5.6], [22, -6.2], [26, 6], [29.5, -4], [21, 4.8], [30.5, 1.5]]) { const q = P(a, b); disque(q[0], q[1], 1.5); }
    } else if (type === 'propulseur') {
      // Le propulseur : une baguette de bois à crochet au bout, et une prise ligaturée.
      manche(-3, 17, 2.4); lier(-2.5, 2.5, 1.6);
      ctx.fillStyle = c('arme', -0.1); forme([[15, -1.3], [19, -1.6], [19.5, -4.4], [17.6, -4.2], [17, -1.6]]);
      ctx.fillStyle = c('arme', 0.2); { const q = P(19, -3.6); ctx.fillRect(q[0] - 0.5, q[1] - 0.5, 1, 1); }
    } else if (type === 'femur') {
      ctx.strokeStyle = c('arme'); ctx.lineWidth = 5; ligne(hx - dx * 5, hy - dy * 5, hx + dx * 27, hy + dy * 27);
      ctx.fillStyle = c('arme'); disque(hx + dx * 29 - dy * 4.5, hy + dy * 29 + dx * 4.5, 5.2); disque(hx + dx * 29 + dy * 4.5, hy + dy * 29 - dx * 4.5, 5.2);
      disque(hx - dx * 6, hy - dy * 6, 3.4);
    } else if (type === 'silex') {
      // Le couteau de silex : un court manche ligaturé, une longue lame taillée en feuille.
      manche(-3, 6, 3.6); lier(-2, 5, 1.9);
      pierre(5, 20, 3.8);
    } else if (type === 'epieu') {
      // L'épieu d'os : une longue hampe d'os, une pointe à barbelures, des ligatures de lanière.
      ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 3.4; ligne(hx - dx * 14, hy - dy * 14, hx + dx * 34, hy + dy * 34);
      ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 0.9; { const q0 = P(-12, -0.9), q1 = P(32, -0.9); ligne(q0[0], q0[1], q1[0], q1[1]); }
      ctx.fillStyle = '#ece0c2'; forme([[47, 0], [40, -2.6], [38, -5.2], [35.5, -2.2], [33, -2], [33, 2], [35.5, 2.2], [38, 5.2], [40, 2.6]]);
      ctx.fillStyle = '#fffaf0'; forme([[47, 0], [40, -2.6], [36, -1.4], [40, -0.4]]);
      lier(29, 33, 1.9); lier(-2, 4, 2);
    } else if (type === 'falcata') {
      // L'épée courbe des Ibères : la lame s'élargit et se recourbe vers la pointe.
      // La poignée se termine en tête d'oiseau recourbée, en bronze.
      seg(-4, 2, 3, c('arme')); lier(-3, 1, 1.5, '#8a3a24');
      ctx.strokeStyle = BRONZE; ctx.lineWidth = 1.6; { const a = P(-4, 0), b = P(-6.5, 1.5), d = P(-5.5, 4); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], d[0], d[1]); ctx.stroke(); }
      ctx.fillStyle = BRONZE; { const q = P(2.2, 0); disque(q[0], q[1], 2); const r = P(2.4, 3); disque(r[0], r[1], 1.2); }
      ctx.fillStyle = c('pointe', -0.1);
      forme([[3, -1.3], [10, -1.8], [16, -1], [21.5, 1.6], [19, 4], [14, 4.4], [8, 2.6], [3, 1.3]]);
      ctx.fillStyle = c('pointe', 0.25); forme([[4, -1], [10, -1.4], [16, -0.6], [20, 1.4], [15, 1.2], [9, 0.2]]);
    } else if (type === 'baton') {
      // Le bâton du druide : long, tordu et noueux, recourbé en crosse au sommet ; une touffe de gui aux baies blanches pend sous la crosse.
      // Le bâton se tient crosse en haut : si l'arme pointe vers le sol, on le retourne dans la main.
      // Au repos (bâton pointé vers le sol), il le plante presque droit, comme un appui.
      const repos = dy > 0.2, rn = Math.hypot(dx * 0.25, 1), vx = repos ? -dx * 0.25 / rn : dx, vy = repos ? -1 / rn : dy;
      { const dx = vx, dy = vy;
      const px = -dy, py = dx, ond = (u) => Math.sin(u * 0.45) * 0.9;
      const pts = []; for (let u = -22; u <= 26; u += 4) pts.push([hx + dx * u + px * ond(u), hy + dy * u + py * ond(u)]);
      const tracer = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]); ctx.stroke(); };
      ctx.lineJoin = 'round';
      ctx.strokeStyle = c('arme', -0.25); ctx.lineWidth = 3.4; tracer();
      ctx.strokeStyle = c('arme'); ctx.lineWidth = 2.2; tracer();
      ctx.strokeStyle = c('arme', 0.25); ctx.lineWidth = 0.8; ligne(hx - dx * 20 + px * 0.6, hy - dy * 20 + py * 0.6, hx + dx * 20 + px * 0.6, hy + dy * 20 + py * 0.6);
      ctx.fillStyle = c('arme', -0.3); for (const u of [-12, 4, 16]) disque(hx + dx * u + px * (ond(u) - 1.2), hy + dy * u + py * (ond(u) - 1.2), 1.4); // les nœuds
      // La crosse : le bois s'enroule vers l'avant.
      const T = [hx + dx * 26 + px * ond(26), hy + dy * 26 + py * ond(26)], sg = 1;
      ctx.strokeStyle = c('arme', -0.25); ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(T[0], T[1]); ctx.bezierCurveTo(T[0] + dx * 6, T[1] + dy * 6, T[0] + dx * 6 + px * 6 * sg, T[1] + dy * 6 + py * 6 * sg, T[0] + dx * 1 + px * 5 * sg, T[1] + dy * 1 + py * 5 * sg); ctx.stroke();
      ctx.strokeStyle = c('arme', 0.05); ctx.lineWidth = 1.8; ctx.stroke();
      // Le gui qui pend de la crosse : des feuilles vert tendre et des baies blanches.
      const G = [T[0] + px * 5 * sg - dx * 1, T[1] + py * 5 * sg - dy * 1 + 4];
      ctx.strokeStyle = '#6b5a2c'; ctx.lineWidth = 0.7; ligne(T[0] + px * 4.6 * sg + dx, T[1] + py * 4.6 * sg + dy, G[0], G[1] - 2);
      for (const [a, b, r] of [[-2.4, 0, 0.5], [2.2, -0.6, -0.5], [-1, 2.4, 0.3], [1.4, 2.6, -0.3]]) { ctx.fillStyle = r > 0 ? '#5f8a3a' : '#7aa24a'; ctx.beginPath(); ctx.ellipse(G[0] + a, G[1] + b, 2.4, 1.1, r, 0, 6.2832); ctx.fill(); }
      ctx.fillStyle = c('pointe'); for (const [a, b] of [[-0.6, 0.6], [0.9, 1.4], [0, 3], [-1.6, 2.2], [1.8, 0]]) disque(G[0] + a, G[1] + b, 0.95);
      }
    } else if (type === 'encensoir') {
      // L'encensoir de bronze de l'Eubage : pendu à sa chaîne sous la main, quoi qu'il fasse, plein de braises qui rougeoient.
      const bx = hx + 1, by = hy + 11, lu = 0.6 + Math.sin(performance.now() / 110) * 0.25;
      ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 0.9; ligne(hx, hy, bx - 3.5, by - 2); ligne(hx, hy, bx + 3.5, by - 2);
      ctx.fillStyle = '#7a5a22'; ovale(bx, by + 1, 5, 3.4);
      ctx.fillStyle = '#c9a24a'; ovale(bx, by - 0.4, 5, 2.4); ctx.fillStyle = '#e8c870'; ctx.fillRect(bx - 3.5, by + 0.2, 2, 1);
      ctx.fillStyle = '#e2561e'; ovale(bx, by - 1.2, 3.8, 1.5);
      ctx.fillStyle = 'rgba(255,210,106,' + lu.toFixed(2) + ')'; disque(bx - 1, by - 1.6, 1.2); disque(bx + 1.4, by - 1.3, 0.9);
    } else if (type === 'tison') {
      ctx.strokeStyle = c('arme'); ctx.lineWidth = 3; ligne(hx - dx * 4, hy - dy * 4, hx + dx * 17, hy + dy * 17);
      ctx.fillStyle = '#e2561e'; disque(hx + dx * 20, hy + dy * 20, 5.5);
      ctx.fillStyle = '#ffd36a'; disque(hx + dx * 20, hy + dy * 20 - 1, 2.8);
    } else if (type === 'glaive' || type === 'epee' || type === 'grandeEpee') {
      // Une épée : pommeau et garde de bronze, lame droite. Courte pour le glaive, longue pour les épées gauloises.
      const lon = type === 'glaive' ? 18 : type === 'epee' ? 26 : 33, w = type === 'glaive' ? 2.7 : type === 'epee' ? 2.1 : 2.8;
      // Une poignée gainée de rouge, un pommeau en boule et une garde en barre de bronze ; la lame a un côté clair et un côté sombre.
      const lw = type === 'glaive' ? w + 0.5 : w;
      seg(-4, 2, 3.2, '#7a2a1e'); lier(-3.5, 1.5, 1.6, '#b03a2a');
      ctx.fillStyle = BRONZE; { const q = P(-5.4); disque(q[0], q[1], 2.4); } ctx.fillStyle = nuance(BRONZE, 0.35); { const q = P(-5.8, -0.8); disque(q[0], q[1], 0.9); }
      ctx.fillStyle = BRONZE; forme([[1.8, -4.6], [3.6, -4.6], [3.6, 4.6], [1.8, 4.6]]);
      ctx.fillStyle = c('pointe', -0.12); forme([[3.5, -lw], [lon - 5, -lw], [lon, 0], [lon - 5, lw], [3.5, lw]]);
      ctx.fillStyle = c('pointe', 0.22); forme([[3.5, -lw], [lon - 5, -lw], [lon, 0], [3.5, 0]]);
    } else if (type === 'batarde') {
      // L'épée bâtarde : une longue fusée de cuir noir, un pommeau en disque, une garde droite d'acier, une lame longue et effilée.
      seg(-7, 2, 3, '#2a2420'); lier(-6.5, 1.5, 1.5, '#4a4038');
      ctx.fillStyle = '#9aa2a8'; { const q = P(-8.4); disque(q[0], q[1], 2.6); } ctx.fillStyle = '#dfe4e8'; { const q = P(-8.8, -0.8); disque(q[0], q[1], 0.9); }
      ctx.fillStyle = '#9aa2a8'; forme([[1.6, -6], [3.4, -6], [3.4, 6], [1.6, 6]]);
      ctx.fillStyle = c('pointe', -0.12); forme([[3.3, -2.2], [27, -1.6], [34, 0], [27, 1.6], [3.3, 2.2]]);
      ctx.fillStyle = c('pointe', 0.25); forme([[3.3, -2.2], [27, -1.6], [34, 0], [3.3, 0]]);
      ctx.strokeStyle = c('pointe', -0.3); ctx.lineWidth = 0.7; { const q0 = P(5), q1 = P(22); ligne(q0[0], q0[1], q1[0], q1[1]); }
    } else if (type === 'rapiere') {
      // La rapière : une fusée filigranée, une garde à branches dorées qui enveloppe la main, une lame longue et fine.
      seg(-6, 1, 2.6, '#3a2a1e'); lier(-5.5, 0.5, 1.4, '#c9a24a');
      ctx.fillStyle = '#c9a24a'; { const q = P(-7.2); disque(q[0], q[1], 2.2); }
      ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 1.2;
      { const q0 = P(1, -4.5), q1 = P(-4, -5.5), q2 = P(-6, -1); ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.quadraticCurveTo(q1[0], q1[1], q2[0], q2[1]); ctx.stroke(); }
      { const q0 = P(1.5, 4), q1 = P(-3, 5.5), q2 = P(-6, 1); ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.quadraticCurveTo(q1[0], q1[1], q2[0], q2[1]); ctx.stroke(); }
      seg(1.4, 1.4, 0, '#c9a24a'); { const a0 = P(1.4, -5.5), a1 = P(1.4, 5.5); ctx.lineWidth = 1.6; ligne(a0[0], a0[1], a1[0], a1[1]); }
      ctx.fillStyle = c('pointe', -0.1); forme([[2.4, -1], [36, -0.5], [39, 0], [36, 0.5], [2.4, 1]]);
      ctx.fillStyle = c('pointe', 0.3); forme([[2.4, -1], [36, -0.5], [39, 0], [2.4, 0]]);
    } else if (type === 'thompson' || type === 'bren') {
      // La Thompson : crosse de bois, chargeur camembert sous le canon, canon court à ailettes. Le Bren : long canon, chargeur courbe dessus.
      const bren = type === 'bren';
      ctx.fillStyle = c('arme', -0.05); forme([[-12, -1.4], [-2, -2], [-2, 2.4], [-12, 4.4]]);
      seg(-2, 6, 3.4, '#3a3c40'); seg(6, bren ? 26 : 17, bren ? 1.8 : 2.2, '#2e3034'); seg(-2, bren ? 24 : 15, 0.6, '#7a7e84');
      if (bren) { const q = P(5, -3); ctx.fillStyle = '#3a3c40'; ctx.beginPath(); ctx.ellipse(q[0], q[1] - 3, 3, 6, -0.3, Math.PI, 2 * Math.PI); ctx.fill(); }
      else { const q = P(5, 3.2); ctx.fillStyle = '#2a2c30'; disque(q[0], q[1] + 2.5, 4.4); ctx.fillStyle = '#4a4c50'; disque(q[0] - 1, q[1] + 1.5, 1.8); }
      ctx.fillStyle = c('arme', 0.1); { const q = P(11, 2.4); ctx.fillRect(q[0] - 1.5, q[1], 3, 4); }
    } else if (type === 'blaster') {
      // Le pistolet laser de la Patrouille : une crosse courte, un corps blanc arrondi, une bande bleue, la bouche qui luit.
      seg(-4, 1, 3.2, '#2a3442'); ctx.fillStyle = '#e8ecf0'; forme([[-2, -2.8], [10, -2.4], [11.5, 0], [10, 2.4], [-2, 2.8]]);
      ctx.fillStyle = '#b8c0ca'; forme([[-2, 0.6], [10, 0.6], [11.5, 0], [10, 2.4], [-2, 2.8]]);
      seg(1, 9, 0.9, '#5ad8ff'); seg(10, 15, 1.4, '#5a6068');
      { const q = P(15.5); ctx.fillStyle = 'rgba(120,230,255,.55)'; disque(q[0], q[1], 2.6); ctx.fillStyle = '#e8fbff'; disque(q[0], q[1], 1.1); }
    } else if (type === 'fusilLaser') {
      // Le fusil des androïdes : une crosse blanche évidée, un long corps, la ligne lumineuse le long du canon.
      ctx.fillStyle = c('arme', -0.12); forme([[-13, -1.4], [-2, -2.2], [-2, 2.6], [-13, 4]]);
      seg(-2, 14, 3.6, c('arme')); seg(-2, 14, 1.2, c('arme', -0.25)); seg(14, 24, 1.6, '#4a5058');
      seg(0, 12, 0.8, c('pointe')); { const q = P(24.5); ctx.fillStyle = c('pointe'); disque(q[0], q[1], 1.5); }
    } else if (type === 'plasma') {
      // Le fusil à plasma : un corps trapu, une chambre ronde où tourne une lumière violette, un canon court et épais.
      ctx.fillStyle = '#2a3442'; forme([[-12, -1.4], [-2, -2.4], [-2, 2.8], [-12, 4]]);
      seg(-2, 15, 5, '#3a4a5c'); seg(-2, 15, 1.6, '#5a6e84'); seg(15, 23, 2.8, '#22282e');
      { const q = P(5, -0.5); ctx.fillStyle = 'rgba(190,130,255,.5)'; disque(q[0], q[1], 4.6); ctx.fillStyle = '#c89aff'; disque(q[0], q[1], 3); ctx.fillStyle = '#f4ecff'; disque(q[0] - 0.8, q[1] - 0.8, 1.2); }
      { const q = P(23.5); ctx.fillStyle = 'rgba(190,130,255,.6)'; disque(q[0], q[1], 2.2); }
    } else if (type === 'spatule') {
      // La spatule à plasma du Grille-Pain 3000 : un manche noir, une large palette chauffée à l'orange.
      seg(-6, 10, 2.4, '#22262c'); seg(-6, -2, 3, '#3a4048');
      ctx.fillStyle = 'rgba(255,150,60,.4)'; forme([[9, -7], [24, -7.5], [26, 0], [24, 7.5], [9, 7]]);
      ctx.fillStyle = '#ff8a2a'; forme([[10, -5.5], [23, -6], [24.5, 0], [23, 6], [10, 5.5]]);
      ctx.fillStyle = '#ffd890'; forme([[10, -5.5], [23, -6], [24.5, 0], [10, 0]]);
      ctx.strokeStyle = '#c8501a'; ctx.lineWidth = 0.8; for (const b of [-3, 0, 3]) { const a0 = P(12, b), a1 = P(21, b); ligne(a0[0], a0[1], a1[0], a1[1]); }
    } else if (type === 'chalumeau') {
      // Le chalumeau du robot soudeur : une bouteille jaune, une buse, la flamme bleue.
      seg(-4, 8, 3.4, '#e0b020'); seg(8, 13, 1.6, '#5a6068');
      const fl = 5 + Math.sin(Date.now() / 40) * 1.5;
      ctx.fillStyle = 'rgba(90,170,255,.55)'; forme([[13, -2.4], [13 + fl * 1.6, 0], [13, 2.4]]);
      ctx.fillStyle = '#e8f6ff'; forme([[13, -1], [13 + fl, 0], [13, 1]]);
    } else if (type === 'antenne') {
      // L'antenne-relais : une perche, des barreaux, une lampe qui clignote au bout.
      seg(-4, 26, 1.4, '#8a929c'); for (const a of [10, 16, 22]) { const q0 = P(a, -3), q1 = P(a, 3); ctx.strokeStyle = '#b8c0ca'; ctx.lineWidth = 1; ligne(q0[0], q0[1], q1[0], q1[1]); }
      { const q = P(27); ctx.fillStyle = Math.floor(Date.now() / 300) % 2 ? '#ffd03a' : '#7a5a1a'; disque(q[0], q[1], 2.2); }
    } else if (type === 'poignard') {
      // Le poignard de commando : une lame fine à deux tranchants, la garde en croix, la poignée quadrillée.
      seg(-5, 0, 2.2, '#3a3028'); ctx.strokeStyle = '#8a8a84'; ctx.lineWidth = 1.4; { const a = P(0, -3), b = P(0, 3); ligne(a[0], a[1], b[0], b[1]); }
      ctx.fillStyle = '#c8ccd0'; forme([[0, -1.3], [15, -0.4], [17.5, 0], [15, 0.4], [0, 1.3]]);
      ctx.fillStyle = '#f2f5f7'; forme([[0, -1.3], [15, -0.4], [17.5, 0], [0, 0]]);
    } else if (type === 'rateau') {
      // Le râteau de croupier : un long manche fin, une petite lame plate en travers au bout.
      manche(-6, 26, 1.3);
      { const a = P(26, -4), b = P(26, 4); ctx.strokeStyle = '#d8c89a'; ctx.lineWidth = 2.6; ligne(a[0], a[1], b[0], b[1]); }
    } else if (type === 'canne') {
      // La canne d'officier : bois verni, pommeau d'argent.
      manche(-3, 17, 1.6); { const q = P(-3, 0); ctx.fillStyle = '#d8dce0'; disque(q[0], q[1], 2.2); }
    } else if (type === 'pelle') {
      // La pelle-bêche : un manche court de bois, le fer plat, affûté sur le côté.
      manche(-4, 14, 2.3);
      const a = P(13, -4.5), b = P(22, -4), cc = P(24, 0), d = P(22, 4), f = P(13, 4.5);
      ctx.fillStyle = '#6a6c66'; poly([a[0], a[1], b[0], b[1], cc[0], cc[1], d[0], d[1], f[0], f[1]]);
      ctx.fillStyle = '#9a9c96'; poly([a[0], a[1], b[0], b[1], cc[0], cc[1]]);
    } else if (type === 'chauchat') {
      // Le fusil-mitrailleur : une crosse droite, un manchon de refroidissement, le chargeur en demi-lune dessous.
      ctx.fillStyle = c('arme', -0.1); forme([[-12, -1.4], [-3, -2], [-3, 2.4], [-12, 4.4]]);
      seg(-3, 20, 3.4, '#4a4c50'); seg(-3, 20, 1.2, '#7a7e84'); seg(20, 25, 1.4, '#2e3034');
      const q = P(4, 3); ctx.fillStyle = '#3a3c40'; ctx.beginPath(); ctx.ellipse(q[0], q[1] + 3, 4.5, 6, 0, 0, Math.PI); ctx.fill();
    } else if (type === 'lanceFlammes') {
      // Le lance-flammes : un tube, une petite flamme bleue qui veille au bout.
      seg(-6, 18, 2.6, '#4a4a40'); seg(-6, 18, 1, '#7a7a6a');
      const q = P(19, 0); ctx.fillStyle = 'rgba(255,170,60,.8)'; disque(q[0], q[1], 2.6); ctx.fillStyle = '#9ad0ff'; disque(q[0], q[1], 1.2);
    } else if (type === 'fusil' || type === 'carabine' || type === 'lebel') {
      // Le fusil : la crosse de noyer, le long canon d'acier, les capucines de cuivre, la platine à silex, et la baïonnette au bout.
      const fin = type === 'carabine' ? 23 : 28, lebel = type === 'lebel';
      if (lebel) type = 'fusil';
      ctx.fillStyle = c('arme', -0.1); forme([[-13, -1.4], [-3, -2.2], [-3, 2.4], [-13, 4.8]]);
      ctx.fillStyle = c('arme', 0.2); forme([[-13, -1.4], [-3, -2.2], [-3, -0.4], [-13, 1]]);
      seg(-3, fin - 4, 2.2, c('arme', -0.05)); seg(-3, fin, 1.3, '#5a5e66'); seg(-2, fin - 1, 0.5, '#9aa0a8');
      for (const x of [6, 14]) { const q = P(x, 0); ctx.fillStyle = '#c9a24a'; disque(q[0], q[1], 1.5); }
      { const q = P(-2.5, -1.8); ctx.fillStyle = '#3a3c42'; ctx.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); }
      const lb = type === 'carabine' ? 7 : lebel ? 16 : 11;
      seg(fin, fin + lb, 0.9, '#dfe4e8');
      ctx.fillStyle = '#f2f5f7'; { const q = P(fin + lb, 0); disque(q[0], q[1], 0.6); }
    } else if (type === 'sabre' || type === 'sabrePistolet') {
      // Le sabre de hussard : une lame courbe, la garde de cuivre.
      ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 1.6; { const a = P(-1, -3), b = P(-1, 3); ligne(a[0], a[1], b[0], b[1]); }
      seg(-5, 0, 2.2, '#3a2a1e');
      const A = P(0, 0), M = P(12, 2.6), B = P(24, 4.5);
      ctx.strokeStyle = '#c8ccd0'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(M[0], M[1], B[0], B[1]); ctx.stroke();
      ctx.strokeStyle = '#f2f5f7'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(M[0], M[1] - 0.8, B[0], B[1]); ctx.stroke();
    } else if (type === 'arquebuse' || type === 'pistolets' || type === 'mousquet' || type === 'mousqueton' || type === 'espingole') {
      if (type === 'espingole') {
        // L'espingole : un canon court qui s'évase en trompette au bout.
        ctx.fillStyle = c('arme', -0.1); forme([[-12, -1.2], [-3, -2.2], [-3, 2.4], [-12, 4.6]]);
        seg(-3, 14, 2.6, '#8a6a3a'); const q = P(14, 0), q2 = P(18, 0);
        ctx.fillStyle = '#a07a3a'; poly([q[0], q[1] - 2.6, q2[0], q2[1] - 5, q2[0], q2[1] + 5, q[0], q[1] + 2.6]);
        ctx.fillStyle = '#2a2420'; ovale(q2[0], q2[1], 1.6, 4.2);
        ctx.lineCap = 'butt'; return;
      }
      const court = type === 'mousqueton';
      if (type === 'mousquet' || court) type = 'arquebuse';
      // L'arquebuse : une crosse de noyer, un long canon d'acier bruni, le serpentin qui tient la mèche allumée.
      // Le pistolet à rouet : une crosse courbe à pommeau en boule, un canon court, la roue d'acier sur le côté.
      const pis = type === 'pistolets', fin = pis ? 13 : court ? 19 : 27;
      ctx.fillStyle = c('arme', -0.1); forme(pis ? [[-6, 1], [-1.5, -1.6], [1.5, -1.4], [1, 2], [-4, 4.5]] : [[-13, -1.2], [-3, -2.2], [-3, 2.4], [-13, 4.6]]);
      ctx.fillStyle = c('arme', 0.2); forme(pis ? [[-6, 1], [-1.5, -1.6], [0, -1.5], [-4.5, 1.6]] : [[-13, -1.2], [-3, -2.2], [-3, -0.4], [-13, 1]]);
      if (pis) { ctx.fillStyle = '#c9a24a'; const q = P(-6.4, 1.6); disque(q[0], q[1], 2); }
      seg(-3, fin, pis ? 2.2 : 2.4, '#3a3c42'); seg(-2, fin - 1, 0.8, '#7a7e86');
      ctx.fillStyle = '#2a2c30'; { const q = P(fin, 0); disque(q[0], q[1], pis ? 1.4 : 1.6); }
      if (pis) { ctx.fillStyle = '#9aa0a6'; const q = P(0.5, 1.8); disque(q[0], q[1], 2); ctx.fillStyle = '#5a5e64'; disque(q[0], q[1], 0.8); }
      else {
        // Le serpentin et le bout de mèche qui rougeoie.
        const q0 = P(-1, 2), q1 = P(-4, 5.5); ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 1.2; ligne(q0[0], q0[1], q1[0], q1[1]);
        ctx.fillStyle = '#ff7a2a'; disque(q1[0], q1[1], 1.2); ctx.fillStyle = 'rgba(255,160,60,.35)'; disque(q1[0], q1[1], 2.6);
        seg(5, 18, 0.9, '#c9a24a');
      }
    } else if (type === 'arbalete') {
      // L'arbalète : un fût de bois, un arc d'acier en travers, la corde tendue et le carreau posé dessus.
      manche(-8, 14, 2.6);
      const B0 = P(13, -10), B1 = P(17, 0), B2 = P(13, 10), C = P(4, 0);
      ctx.strokeStyle = '#8a9298'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(B0[0], B0[1]); ctx.quadraticCurveTo(B1[0], B1[1], B2[0], B2[1]); ctx.stroke();
      ctx.strokeStyle = '#e6dcc0'; ctx.lineWidth = 0.7; ligne(B0[0], B0[1], C[0], C[1]); ligne(C[0], C[1], B2[0], B2[1]);
      seg(4, 18, 1, '#6a4a2c'); ctx.fillStyle = '#c9cdd0'; forme([[18, -1.2], [21, 0], [18, 1.2]]);
    } else if (type === 'pique') {
      // La pique suisse : une hampe de frêne très longue, une petite pointe de fer en feuille.
      manche(-26, 46, 2.3);
      ctx.fillStyle = c('pointe', -0.1); forme([[45, -1.6], [52, 0], [45, 1.6], [44, 0]]);
      ctx.fillStyle = c('pointe', 0.3); forme([[45, -1.6], [52, 0], [45, 0]]);
    } else if (type === 'tambour') {
      // Le tambour suisse : une caisse haute, rayée de rouge et de blanc, et sa baguette.
      seg(-2, 10, 1.6, '#e8dcb8'); { const q = P(10); ctx.fillStyle = '#e8dcb8'; disque(q[0], q[1], 1.6); }
      const t0 = P(-2, 9);
      ctx.fillStyle = '#b8241e'; ctx.fillRect(t0[0] - 8, t0[1] - 6, 16, 14);
      ctx.fillStyle = '#f2ede0'; for (let k = 0; k < 4; k++) poly([t0[0] - 8 + k * 4, t0[1] - 6, t0[0] - 6 + k * 4, t0[1] - 6, t0[0] - 4 + k * 4, t0[1] + 8, t0[0] - 6 + k * 4, t0[1] + 8]);
      ctx.fillStyle = '#e8dcb8'; ovale(t0[0], t0[1] - 6, 8, 3); ctx.fillStyle = '#c9b890'; ovale(t0[0], t0[1] - 6, 6, 2);
    } else if (type === 'crosse') {
      // La crosse du Cardinal : un bâton d'or, un nœud ciselé, et la volute en haut.
      seg(-16, 30, 2.4, '#c9a24a'); seg(-15, 29, 0.8, '#f0d890');
      ctx.fillStyle = '#e0b84a'; { const q = P(20); ovale(q[0], q[1], 3, 3); }
      ctx.strokeStyle = '#e0b84a'; ctx.lineWidth = 2.4; { const q = P(34, 2.5); ctx.beginPath(); ctx.arc(q[0], q[1], 4.2, 0, 5.2); ctx.stroke(); }
    } else if (type === 'hallebarde') {
      // La hallebarde : une longue hampe, une lame de hache d'un côté, un crochet de l'autre, une pique au bout.
      manche(-14, 33, 2.6); lier(-2, 3, 1.5);
      ctx.fillStyle = c('pointe', -0.15); forme([[25, 1.2], [31, 1.2], [33, 7.5], [29, 9], [24, 6]]);
      ctx.fillStyle = c('pointe', 0.2); forme([[25, 1.2], [31, 1.2], [32, 4.5], [26, 3.5]]);
      ctx.fillStyle = c('pointe', -0.2); forme([[27, -1.2], [30, -1.2], [28, -6], [26.5, -5]]);
      ctx.fillStyle = c('pointe'); forme([[31, -1.3], [41, 0], [31, 1.3]]);
      ctx.fillStyle = c('pointe', 0.3); forme([[31, -1.3], [41, 0], [31, 0]]);
    } else if (type === 'masse') {
      // La masse d'armes : un manche d'acier, une tête à ailettes en étoile, une pointe au sommet.
      seg(-4, 16, 2.6, '#6e767c'); lier(-3.5, 3, 1.4, '#3a2a1e');
      ctx.fillStyle = '#5e666c'; forme([[14, -2], [22, -2], [22, 2], [14, 2]]);
      for (const k of [-1, 1]) {
        ctx.fillStyle = c('pointe', -0.15); forme([[14, k * 2], [16, k * 6.2], [21, k * 6.2], [23, k * 2]]);
        ctx.fillStyle = c('pointe', 0.25); forme([[15, k * 2], [16.5, k * 4.8], [20, k * 4.8], [21.5, k * 2]]);
      }
      ctx.fillStyle = c('pointe'); forme([[22, -1.6], [26, 0], [22, 1.6]]);
    } else if (type === 'pilum') {
      // Le pilum : une hampe de bois, un renfort, puis une longue tige de fer à pointe courte.
      // La prise est gainée de rouge, la douille de bronze, la pointe petite et barbelée.
      manche(-15, 16, 2.8); lier(-3, 4, 1.7, '#b03a2a');
      ctx.fillStyle = BRONZE; forme([[13, -2.4], [18, -1.6], [18, 1.6], [13, 2.4]]);
      ctx.strokeStyle = c('pointe', -0.1); ctx.lineWidth = 1.5; { const q0 = P(18), q1 = P(37); ligne(q0[0], q0[1], q1[0], q1[1]); }
      ctx.fillStyle = c('pointe'); forme([[44, 0], [38, -2.6], [36.5, -1], [36.5, 1], [38, 2.6]]);
      ctx.fillStyle = c('pointe', 0.3); forme([[44, 0], [38, -2.6], [37.5, 0]]);
    } else if (type === 'hacheFer' || type === 'francisque' || type === 'hacheDanoise') {
      // Les haches de fer : la hache barbue des Danois, la francisque au fer recourbé, la grande hache danoise à long manche.
      const L = type === 'hacheDanoise' ? 34 : type === 'francisque' ? 19 : 22, a0 = type === 'hacheDanoise' ? -14 : -4;
      manche(a0, L, type === 'hacheDanoise' ? 2.8 : 3);
      const H = type === 'francisque' ? [[L - 5, -1.8], [L, -1.8], [L + 2, -4], [L + 5, -9], [L + 2.5, -10.5], [L - 2, -6], [L - 5, -2.5]]
        : type === 'hacheDanoise' ? [[L - 6, -1.8], [L, -1.8], [L + 1.6, -4], [L + 3, -13], [L - 1, -14.5], [L - 3.5, -9.5], [L - 6, -3]]
          : [[L - 6, -1.8], [L, -1.8], [L + 1.4, -3.5], [L + 2, -9], [L - 0.5, -10.5], [L - 3, -6.5], [L - 6, -2.5]];
      ctx.fillStyle = c('pointe', -0.18); forme(H);
      ctx.fillStyle = c('pointe', 0.25); forme([H[1], H[2], H[3], [H[3][0] - 1.2, H[3][1] + 0.6], [H[2][0] - 1.2, H[2][1]]]);
      ctx.fillStyle = c('pointe', -0.4); { const q = P(L - 1.5, -1.2); ctx.fillRect(q[0] - 0.8, q[1] - 0.8, 1.6, 1.6); }
    } else if (type === 'angon') {
      // L'angon : une hampe, une très longue tige de fer, une pointe à deux crochets.
      manche(-15, 14, 2.6); lier(-3, 3, 1.6);
      ctx.strokeStyle = c('pointe', -0.15); ctx.lineWidth = 1.5; { const q0 = P(13), q1 = P(37); ligne(q0[0], q0[1], q1[0], q1[1]); }
      ctx.fillStyle = c('pointe'); forme([[45, 0], [39, -1.6], [37, -4], [38, -1], [36.5, 0], [38, 1], [37, 4], [39, 1.6]]);
      ctx.fillStyle = c('pointe', 0.3); forme([[45, 0], [39, -1.6], [38.5, 0]]);
    } else if (type === 'arc') {
      // L'arc de l'archer danois, tenu à bout de bras ; la corde tendue quand il vise.
      const B0 = P(2, -14), B1 = P(7.5, 0), B2 = P(2, 14), C = P(-1, 0);
      ctx.strokeStyle = c('arme'); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(B0[0], B0[1]); ctx.quadraticCurveTo(B1[0], B1[1], B2[0], B2[1]); ctx.stroke();
      ctx.strokeStyle = c('arme', 0.25); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(B0[0], B0[1]); ctx.quadraticCurveTo(B1[0], B1[1], B2[0], B2[1]); ctx.stroke();
      ctx.strokeStyle = '#e6dcc0'; ctx.lineWidth = 0.7; ligne(B0[0], B0[1], C[0], C[1]); ligne(C[0], C[1], B2[0], B2[1]);
    } else if (type === 'torche') {
      // Une torche de poix : un manche, une tête enroulée de chiffons, une flamme qui danse.
      manche(-4, 13, 2.4);
      ctx.fillStyle = '#3a2618'; { const q = P(14); ovale(q[0], q[1], 2.8, 2.8); }
      const tt = performance.now() / 1000, q = P(16.5), fl = Math.sin(tt * 17) * 1.2;
      ctx.fillStyle = '#c8401a'; poly([q[0] - 3.2, q[1] + 1, q[0] + 3.2, q[1] + 1, q[0] + 0.6 + fl, q[1] - 10]);
      ctx.fillStyle = '#f0a030'; poly([q[0] - 2, q[1] + 0.5, q[0] + 2, q[1] + 0.5, q[0] + 0.3 - fl * 0.6, q[1] - 6.5]);
      ctx.fillStyle = '#ffe08a'; disque(q[0], q[1] - 1, 1.2);
    } else if (type === 'fronde') {
      ctx.strokeStyle = c('arme'); ctx.lineWidth = 1.3; ligne(hx, hy, hx + dx * 13 - dy * 2, hy + dy * 13 + dx * 2); ligne(hx, hy, hx + dx * 13 + dy * 2, hy + dy * 13 - dx * 2);
      ctx.fillStyle = c('arme'); disque(hx + dx * 14, hy + dy * 14, 2.8);
      ctx.fillStyle = c('pointe'); disque(hx + dx * 14, hy + dy * 14 - 0.6, 1.7);
    } else if (type === 'hache') {
      ctx.strokeStyle = c('arme'); ctx.lineWidth = 3.2; ligne(hx - dx * 4, hy - dy * 4, hx + dx * 22, hy + dy * 22);
      ctx.fillStyle = c('pointe');
      poly([hx + dx * 14 - dy * 2, hy + dy * 14 + dx * 2, hx + dx * 23 - dy * 2, hy + dy * 23 + dx * 2, hx + dx * 25 + dy * 11, hy + dy * 25 - dx * 11, hx + dx * 13 + dy * 10, hy + dy * 13 - dx * 10]);
    }
    ctx.lineCap = 'butt';
  }

  // ---------- Les personnages ----------
  // Éclaircit (f > 0) ou assombrit (f < 0) une couleur '#rrggbb' : les ombres et les lumières du pixel art.
  const nuances = new Map();
  function nuance(c, f) {
    if (!c || c[0] !== '#' || c.length !== 7) return c;
    const k = c + f;
    let r = nuances.get(k);
    if (r) return r;
    const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).map((x) => Math.round(f > 0 ? x + (255 - x) * f : x * (1 + f)));
    r = '#' + v.map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('');
    nuances.set(k, r);
    return r;
  }

  // Une masse de bête en volume : plusieurs ovales soudés en une seule forme au contour lisse, éclairée par le dessus,
  // l'ombre portée sous le ventre, et un poil en mèches courtes qui suit le corps (plus clair en haut, plus sombre en bas).
  // E : [[x, y, rx, ry], ...] ; o.plat : une seule couleur (flash, silhouettes au loin) ; o.poil : nombre de mèches ; o.sens : pente des mèches.
  const hasard = (i, g) => { const v = Math.sin(i * 12.9898 + g * 78.233) * 43758.5453; return v - Math.floor(v); };
  function masse(E, col, o = {}) {
    const chemin = () => { ctx.beginPath(); for (const [x, y, rx, ry] of E) { ctx.moveTo(x + rx, y); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); } };
    ctx.fillStyle = col; chemin(); ctx.fill();
    if (o.plat) return;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y, rx, ry] of E) { x0 = Math.min(x0, x - rx); x1 = Math.max(x1, x + rx); y0 = Math.min(y0, y - ry); y1 = Math.max(y1, y + ry); }
    const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2;
    ctx.save(); chemin(); ctx.clip();
    // L'ombre du dessous, puis une demi-teinte, puis la lumière du dessus et un reflet plus vif sur l'arête.
    ctx.fillStyle = nuance(col, -0.34); ctx.beginPath(); ctx.ellipse(cx, y1 + h * 0.18, w * 0.62, h * 0.5, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = nuance(col, -0.16); ctx.beginPath(); ctx.ellipse(cx, y1 + h * 0.05, w * 0.7, h * 0.5, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx - w * 0.04, y0 + h * 0.42, w * 0.5, h * 0.36, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = nuance(col, 0.14); ctx.beginPath(); ctx.ellipse(cx - w * 0.08, y0 + h * 0.12, w * 0.4, h * 0.2, 0, 0, 6.2832); ctx.fill();
    if (o.reflet !== false) { ctx.fillStyle = nuance(col, 0.26); ctx.beginPath(); ctx.ellipse(cx - w * 0.1, y0 + h * 0.02, w * 0.26, h * 0.08, 0, 0, 6.2832); ctx.fill(); }
    // Le poil : des mèches courtes et courbes, couchées vers l'arrière.
    const n = o.poil ?? Math.round(w * h / 30), sens = o.sens ?? 1, g = o.graine || 1;
    ctx.lineWidth = 1; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = x0 + hasard(i, g) * w, y = y0 + hasard(i + 99, g) * h, u = (y - y0) / h;
      ctx.strokeStyle = nuance(col, hasard(i + 7, g) < 0.35 ? 0.22 - u * 0.2 : -0.3 - u * 0.12);
      const l = 2.4 + hasard(i + 3, g) * 2.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - l * 0.5 * sens, y + l * 0.4, x - l * 0.7 * sens, y + l); ctx.stroke();
    }
    ctx.restore();
  }

  // Une spirale peinte (les tatouages du Gésate) : deux tours qui s'enroulent depuis le centre.
  function spirale(x, y, r, sens) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 4, rr = r * (0.15 + 0.85 * i / 24); const px = x + Math.cos(a) * rr * sens, py = y + Math.sin(a) * rr * 0.8; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke();
  }

  // La toison en mèches étagées, d'après les planches de l'ours et du mammouth : des rangs de mèches en écailles
  // posés les uns sur les autres, sombres dessous, clairs au bout. Tout reste à l'intérieur de la forme : le contour ne bouge pas.
  // E : les ovales de la forme ; o.pas : l'écart des mèches ; o.haut : où commencent les rangs (0 : tout en haut, 1 : tout en bas).
  function meches(E, col, o = {}) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y, rx, ry] of E) { x0 = Math.min(x0, x - rx); x1 = Math.max(x1, x + rx); y0 = Math.min(y0, y - ry); y1 = Math.max(y1, y + ry); }
    const pas = o.pas || 7, h = y1 - y0, g = o.graine || 1, sens = o.sens ?? 1;
    ctx.save();
    ctx.beginPath(); for (const [x, y, rx, ry] of E) { ctx.moveTo(x + rx, y); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); } ctx.clip();
    ctx.lineCap = 'round';
    // Des mèches éparses, pas en grille : chacune est une pointe qui retombe vers l'arrière, l'ombre dessous, la lumière sur le dos.
    const w = x1 - x0, n = Math.round(w * h / (pas * pas) * 1.1);
    for (let i = 0; i < n; i++) {
      const x = x0 + hasard(i, g) * w, u = (o.haut ?? 0.12) + hasard(i + 50, g) * (1 - (o.haut ?? 0.12)), y = y0 + u * h;
      const l = pas * (0.7 + hasard(i + 9, g) * 0.8), b = (hasard(i + 21, g) - 0.5) * l * 0.4;
      ctx.strokeStyle = nuance(col, -0.26 - u * 0.12); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - l * 0.35 * sens, y - l * 0.1); ctx.quadraticCurveTo(x - l * 0.1 * sens, y + l * 0.4, x - l * 0.45 * sens + b, y + l); ctx.stroke();
      ctx.strokeStyle = nuance(col, 0.16 - u * 0.2); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + l * 0.1 * sens, y - l * 0.3); ctx.quadraticCurveTo(x + l * 0.15 * sens, y + l * 0.15, x - l * 0.15 * sens + b, y + l * 0.55); ctx.stroke();
    }
    ctx.restore();
  }

  // Un combattant, vu comme une petite marionnette en volume : chaque articulation a une place en 3D (devant, côté, hauteur),
  // tournée selon la direction du regard (gx, gy), puis projetée en isométrie. Les morceaux se dessinent du plus loin au plus proche :
  // le torse et le pagne sont des boîtes dont on voit les faces tournées vers nous, le visage n'apparaît que s'il nous fait face.
  // Modèle : la planche de Dominique (graphisme/reference-dominique.webp). La lumière vient d'en haut à droite.
  // o : { pal, gx, gy, marche, pose, p, arme, flash, s, alpha, tps }
  // ---------- La grammaire d'animation, commune à tous les personnages ----------
  // Reprise des règles d'animation d'Eldmere : des poses nettes plutôt qu'un mouvement lissé, et les mêmes rythmes pour tous.
  // Repos : 4 poses de 220 ms. Marche : 6 poses par foulée, le corps descend de 2 px à l'appui. Blessé : boiterie, repos plus lent.
  // Coup reçu : éclair blanc (60 ms), grand recul (100 ms), retour. Coup donné : un temps d'élan, le coup, un temps de dépassement.
  // Chute : 6 poses (recul, genoux, à terre), aux durées 120, 120, 140, 160, 220, 400 ramenées à la durée de la chute.
  const ANIM = {
    repos: 0.22, reposBlesse: 0.28, poses: 6,
    chute: [120, 120, 140, 160, 220, 400].map((v, i, a) => a.slice(0, i + 1).reduce((x, y) => x + y, 0) / 1160),
    // [recul du buste, affaissement, bascule] à chacune des six poses de la chute
    chutePoses: [[-5, 0, 0], [-2, 5, 0], [1, 10, 0.08], [3, 14, 0.4], [0, 6, 1.2], [0, 0, 1.5]],
  };
  const pasNet = (ph) => (Math.floor(ph / (Math.PI / 3)) + 0.5) * (Math.PI / 3); // la foulée en 6 poses
  const cran = (p, n) => Math.min(1, Math.floor(p * n + 0.5) / n); // un geste en n poses
  const poseChute = (p) => { let i = 0; while (i < 5 && p > ANIM.chute[i]) i++; return ANIM.chutePoses[i]; };
  function dHumain(sx, sy, o) {
    const pal = o.pal;
    // Coup reçu : la première pose est une silhouette blanche.
    if (o.pose === 'touche' && o.p < 0.06) o = Object.assign({}, o, { flash: true });
    const c = (k, f) => { const v = pal[k] || pal.bord; return o.flash ? '#ffffff' : f ? nuance(v, f) : v; };
    const gx = o.gx, gy = o.gy, Rx = -gy, Ry = gx;
    const P3 = (a, b, h) => [a * gx + b * Rx, 0.5 * (a * gy + b * Ry) - h, a * gy + b * Ry];
    const vu = (na, nb) => na * gy + nb * Ry;
    const teinte = (na, nb) => (na * gx + nb * Rx) * 0.22 - (vu(na, nb) < 0.3 ? 0.1 : 0);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(o.s, o.s);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    let pench = 0, bas = 0;
    const marche = o.pose === 'marche' && o.bouge !== false, ph = pasNet(o.marche * 4.2);
    const immobile = o.pose === 'repos' || (o.pose === 'marche' && !marche);
    // Les poses d'après les planches de Tanguy : élan ramassé en arrière, fente en avant au coup, buste rejeté quand on est touché.
    if (o.pose === 'touche') { if (o.p < 0.16) { pench = -11; bas = 2; } else pench = -5; }
    else if (o.pose === 'prep') { pench = -4 - cran(Math.min(1, o.p * 3), 2) * 2; bas = 2; }
    else if (o.pose === 'frappe') { pench = 7; bas = 3; }
    else if (o.pose === 'recup') pench = o.p < 0.25 ? 7 : o.p < 0.6 ? 3 : 0; // le corps dépasse, puis revient
    else if (o.pose === 'garde') { pench = 1.5; bas = 2.5; }
    else if (immobile) bas = [0, 1, 1, 0][Math.floor(o.tps / (o.blesse ? ANIM.reposBlesse : ANIM.repos)) % 4];
    else if (marche) bas = Math.round(1 - Math.cos(2 * ph)) + (o.blesse && Math.sin(ph) > 0.3 ? 1.5 : 0);
    if (o.blesse && (immobile || marche)) { pench += 2.5; bas += 1.5; } // blessé : voûté
    if (o.pose === 'mort') { const k = poseChute(o.p); pench = k[0]; bas = k[1]; ctx.rotate((gx >= 0 ? -1 : 1) * k[2]); }
    else if (o.pose === 'etourdi') ctx.rotate([0.12, 0, -0.12, 0][Math.floor(o.tps / 0.11) % 4]);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const fente = { frappe: 1.8, prep: 1.2, garde: 0.8, touche: -0.6 }[o.pose] || 0; // l'écart des pieds, l'un devant l'autre
    const morceaux = [];
    const trait = (pts, w, coul) => { ctx.strokeStyle = coul; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
    const quad = (q, coul) => { ctx.fillStyle = coul; poly([q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1]]); };
    const mix = (A, B, u) => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
    // Un point sur une face (u : de gauche à droite, v : de haut en bas).
    const surFace = (q, u, v) => mix(mix(q[0], q[1], u), mix(q[3], q[2], u), v);
    // Une boîte : (devant/derrière, côté) aux deux hauteurs, plus large en haut ou en bas.
    function boite(D0, W0, h0, D1, W1, h1, dec) {
      const k = (sa, sb, haut) => (haut ? P3(sa * D1 + dec, sb * W1, h1) : P3(sa * D0 + dec * 0.3, sb * W0, h0));
      return [
        { n: [1, 0], q: [k(1, -1, 1), k(1, 1, 1), k(1, 1, 0), k(1, -1, 0)] },
        { n: [-1, 0], q: [k(-1, 1, 1), k(-1, -1, 1), k(-1, -1, 0), k(-1, 1, 0)] },
        { n: [0, 1], q: [k(1, 1, 1), k(-1, 1, 1), k(-1, 1, 0), k(1, 1, 0)] },
        { n: [0, -1], q: [k(-1, -1, 1), k(1, -1, 1), k(1, -1, 0), k(-1, -1, 0)] },
      ].filter((f) => vu(f.n[0], f.n[1]) > 0.02);
    }
    // Un tronc arrondi : une suite de facettes étroites autour du corps, chacune éclairée selon son orientation.
    // On ne garde que celles qui sont tournées vers nous. am : l'angle de la facette (0 = devant).
    function tube(D0, W0, h0, D1, W1, h1, dec, n = 14) {
      const fs = [];
      const pt = (a, haut) => (haut ? P3(Math.cos(a) * D1 + dec, Math.sin(a) * W1, h1) : P3(Math.cos(a) * D0 + dec * 0.3, Math.sin(a) * W0, h0));
      for (let k = 0; k < n; k++) {
        const a0 = (k / n) * 6.2832, a1 = ((k + 1) / n) * 6.2832, am = (a0 + a1) / 2, na = Math.cos(am), nb = Math.sin(am);
        if (vu(na, nb) <= -0.06) continue;
        fs.push({ n: [na, nb], q: [pt(a0, 1), pt(a1, 1), pt(a1, 0), pt(a0, 0)] });
      }
      return fs;
    }
    const facette = (q, coul) => { quad(q, coul); ctx.strokeStyle = coul; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.stroke(); };
    const style = pal.style || 'cro';
    // Une rangée de mèches de fourrure qui pendent sous un bord.
    function franges(A, B, n, long, coulA, coulB) {
      for (let k = 0; k < n; k++) {
        const u0 = k / n, u1 = (k + 1) / n, P0 = mix(A, B, u0), P1 = mix(A, B, u1), Pm = mix(A, B, (u0 + u1) / 2);
        ctx.fillStyle = k % 2 ? coulA : coulB;
        poly([P0[0], P0[1] - 1, P1[0], P1[1] - 1, Pm[0], Pm[1] + long * (k % 3 === 1 ? 1.4 : 1)]);
      }
    }

    // Une cotte de mailles : des rangées d'anneaux en quinconce, sombres et clairs, sur une facette.
    function maille(q, f, haut) {
      const rangs = Math.max(2, Math.round(haut / 1.7));
      for (let i = 0; i < rangs; i++) {
        const v = (i + 0.5) / rangs;
        for (const u of i % 2 ? [0.0, 0.5] : [0.25, 0.75]) {
          const p = surFace(q, u + 0.12, v);
          ctx.fillStyle = c('fourrure', f - 0.34); ctx.fillRect(p[0] - 0.5, p[1], 1, 0.9);
          ctx.fillStyle = c('fourrure', f + 0.22); ctx.fillRect(p[0] - 0.5, p[1] - 0.9, 1, 0.8);
        }
      }
    }
    // ---- Les jambes : cuisse et genou, botte de fourrure lacée à revers crème (ou sandale lacée).
    for (const cote of [-1, 1]) {
      const dec = cote > 0 ? Math.PI : 0;
      const boite0 = o.blesse && cote > 0 ? 0.45 : 1; // blessé : une jambe traîne
      const sw = marche ? Math.sin(ph + dec) * boite0 : 0, lev = marche ? Math.max(0, Math.cos(ph + dec)) * 3 * boite0 : 0;
      const fa = sw * 8.5 + fente * cote * 5;
      const hanche = P3(0, cote * 3.9, 22 - bas), genou = P3(fa * 0.5 + 2.2, cote * 4.4, 12.5 + lev * 0.6 - bas * 0.6), pied = P3(fa, cote * 4.6, lev + 1);
      const f = teinte(0, cote) - (vu(0, cote) < 0 ? 0.14 : 0);
      morceaux.push({ d: -100 + genou[2], f: () => {
        trait([hanche, genou, pied], 7, c('jambe', f));
        trait([mix(hanche, genou, 0.2).map((v, i) => v + (i ? -0.6 : 1.3)), mix(genou, pied, 0.3).map((v, i) => v + (i ? -0.4 : 1.3))], 1.2, c('jambe', f + 0.2));
        if (pal.carreaux) {
          // Les braies à carreaux : une trame de petits carrés clairs sur la cuisse et le mollet.
          ctx.fillStyle = c('carreaux', f);
          for (const u of [0.15, 0.4, 0.65, 0.9]) { const q = mix(hanche, genou, u); ctx.fillRect(q[0] - 2.6, q[1] - 0.5, 1.4, 1.2); ctx.fillRect(q[0] + 0.6, q[1] - 0.5, 1.4, 1.2); }
          for (const u of [0.2, 0.5]) { const q = mix(genou, pied, u); ctx.fillRect(q[0] - 2.2, q[1] - 0.5, 1.3, 1.1); ctx.fillRect(q[0] + 0.6, q[1] - 0.5, 1.3, 1.1); }
        }
        if (pal.coutures) { ctx.fillStyle = c('bord', f - 0.1); for (const u of [0.2, 0.45, 0.7]) { const q = mix(hanche, genou, u); ctx.fillRect(q[0] - 1, q[1] - 0.4, 2, 0.8); } for (const u of [0.25, 0.55]) { const q = mix(genou, pied, u); ctx.fillRect(q[0] - 1, q[1] - 0.4, 2, 0.8); } }
        const hb = pal.sandale ? 6 : 8.5;
        const b0 = P3(fa + 0.6, cote * 4.6, lev + 1.5), b1 = P3(fa * 0.85 + 0.9, cote * 4.5, lev + hb);
        if (pal.sandale && pal.maille) {
          // La sandale cloutée (caliga) : un pied nu sur une semelle, des lanières fines jusqu'à la cheville.
          trait([b0, b1], 5.6, c('jambe', f));
          trait([P3(fa - 2.2, cote * 4.6, lev + 1.6), P3(fa + 4.4, cote * 4.6, lev + 1.6)], 3.8, c('jambe', f));
          trait([P3(fa - 2.4, cote * 4.6, lev + 0.4), P3(fa + 4.6, cote * 4.6, lev + 0.4)], 1.6, c('botte', f - 0.25));
        } else {
          trait([b0, b1], pal.sandale ? 6.4 : 7.4, c('botte', f));
          trait([P3(fa - 2.2, cote * 4.6, lev + 1.2), P3(fa + 4.4, cote * 4.6, lev + 1.2)], pal.sandale ? 4.4 : 5.2, c('botte', f - 0.18));
        }
        ctx.strokeStyle = c('botte', f - 0.4); ctx.lineWidth = 0.9;
        for (const hh of pal.sandale ? [3, 5] : [3.5, 5.5, 7.5]) { const q0 = P3(fa + 0.8, cote * 4.6 - 2.4, lev + hh), q1 = P3(fa + 0.8, cote * 4.6 + 2.4, lev + hh + 1.2); ligne(q0[0], q0[1], q1[0], q1[1]); }
        if (pal.sandale) return;
        const rv = P3(fa * 0.85 + 1, cote * 4.5, lev + 9.6); ctx.fillStyle = c('bord', f - 0.12); ovale(rv[0], rv[1] + 0.6, 4.8, 2.4);
        ctx.fillStyle = c('bord', f + 0.08); ovale(rv[0] + 0.6, rv[1] - 0.2, 3.7, 1.7);
      } });
    }

    // ---- Le corps : des volumes arrondis. Pagne de fourrure, tunique ou braies ; torse nu sous un gilet, tunique, ou cotte de mailles.
    const H1 = 46 - bas;
    morceaux.push({ d: 0, f: () => {
      const bas0 = pal.pagne ? 'pagne' : style === 'rome' ? 'tunique' : style === 'celte' ? 'braies' : 'fourrure';
      // Une longue robe qui tombe jusqu'aux chevilles, évasée, et ondule au pas.
      if (pal.robe) for (const fc of tube(8 + (marche ? Math.sin(ph) * 0.8 : 0), 10.6, 1.5, 5.4, 7.6, 25 - bas, pench * 0.25, 18)) {
        const f = teinte(fc.n[0], fc.n[1]); facette(fc.q, c('robe', f));
        ctx.strokeStyle = c('robe', f - 0.18); ctx.lineWidth = 0.8; const m0 = surFace(fc.q, 0.5, 0.15), m1 = surFace(fc.q, 0.5, 0.95); ligne(m0[0], m0[1], m1[0], m1[1]);
      }
      if (pal.maille) {
        // La tunique rouge plissée qui dépasse sous la cotte de mailles.
        for (const fc of tube(6.6, 9.2, 15.5 - bas, 5.7, 8, 21 - bas, pench * 0.25, 16)) {
          const f = teinte(fc.n[0], fc.n[1]);
          facette(fc.q, c('tunique', f));
          ctx.strokeStyle = c('tunique', f - 0.25); ctx.lineWidth = 0.8; const m0 = surFace(fc.q, 0.5, 0.2), m1 = surFace(fc.q, 0.5, 1); ligne(m0[0], m0[1], m1[0], m1[1]);
          ctx.strokeStyle = c('tunique', f - 0.32); ctx.lineWidth = 0.9; const n0 = surFace(fc.q, 0, 0.97), n1 = surFace(fc.q, 1, 0.97); ligne(n0[0], n0[1], n1[0], n1[1]);
        }
      }
      for (const fc of tube(pal.maille ? 5.9 : 6, pal.maille ? 8.4 : 8.6, (pal.maille ? 20 : 16.5) - bas, 5.2, 7.4, 26 - bas, pench * 0.25)) {
        const f = teinte(fc.n[0], fc.n[1]), q = fc.q;
        if (pal.maille) {
          facette(q, c('fourrure', f)); maille(q, f, 6);
          ctx.strokeStyle = c('fourrure', f - 0.4); ctx.lineWidth = 0.9; const n0 = surFace(q, 0, 0.98), n1 = surFace(q, 1, 0.98); ligne(n0[0], n0[1], n1[0], n1[1]);
          continue;
        }
        facette(q, c(bas0, f));
        if (style === 'cro') {
          ctx.strokeStyle = c('fourrure', f - 0.3); ctx.lineWidth = 1;
          const m0 = surFace(q, 0.55, 0.25), m1 = surFace(q, 0.4, 0.75); ligne(m0[0], m0[1], m1[0], m1[1]);
          franges(q[3], q[2], 2, 3.4, c('bord', f - 0.05), c('fourrure', f - 0.12));
        } else if (style === 'rome') {
          franges(q[3], q[2], 2, 3, c('cuir', f), c('tunique', f - 0.22));
          if (pal.ourlet) { const n0 = surFace(q, 0, 0.93), n1 = surFace(q, 1, 0.93); ctx.strokeStyle = c('ourlet', f); ctx.lineWidth = 1.4; ligne(n0[0], n0[1], n1[0], n1[1]); }
        }
        else { ctx.strokeStyle = c('braies', f - 0.3); ctx.lineWidth = 1; const m0 = surFace(q, 0, 0.55), m1 = surFace(q, 1, 0.55); ligne(m0[0], m0[1], m1[0], m1[1]); }
      }
      // Le torse : étroit à la taille, large aux épaules.
      const TD0 = 5.6, TW0 = 7.4, TD1 = 6.8, TW1 = 10.6;
      for (const fc of tube(TD0, TW0, 25 - bas, TD1, TW1, H1, pench)) {
        const f = teinte(fc.n[0], fc.n[1]), q = fc.q;
        const k = pal.torseNu && (pal.gilet === false || fc.n[0] > 0.5) ? 'peau' : 'fourrure';
        facette(q, c(k, f));
        if (k === 'fourrure' && style === 'cro') { ctx.strokeStyle = c('fourrure', f - 0.3); ctx.lineWidth = 1; for (const v of [0.25, 0.6]) { const m0 = surFace(q, 0.55, v), m1 = surFace(q, 0.4, v + 0.16); ligne(m0[0], m0[1], m1[0], m1[1]); } }
        else if (pal.maille) maille(q, f, H1 - 25 + bas);
        else if (style === 'rome' && !pal.musclee) { ctx.strokeStyle = c('fourrure', f - 0.24); ctx.lineWidth = 0.8; for (const v of [0.2, 0.4, 0.6, 0.8]) { const m0 = surFace(q, 0, v), m1 = surFace(q, 1, v); ligne(m0[0], m0[1], m1[0], m1[1]); } }
      }
      // Le dessus des épaules.
      const dessus = [];
      for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832, q = P3(Math.cos(a) * TD1 + pench, Math.sin(a) * TW1, H1); dessus.push(q[0], q[1]); }
      ctx.fillStyle = c(pal.torseNu ? 'peau' : 'fourrure', 0.1); poly(dessus);
      // La ceinture de cuir.
      for (const fc of tube(TD0 + 0.3, TW0 + 0.3, 24.4 - bas, TD0 + 0.4, TW0 + 0.5, 27.4 - bas, pench * 0.3)) {
        const f = teinte(fc.n[0], fc.n[1]);
        facette(fc.q, c('cuir', f));
        if (pal.maille) { const p = surFace(fc.q, 0.5, 0.5); ctx.fillStyle = c('bronze', f + 0.1); ctx.fillRect(p[0] - 0.8, p[1] - 0.8, 1.6, 1.6); } // les plaques de bronze du ceinturon
      }
      if (pal.maille && vu(1, 0) > -0.2) {
        // Les lanières de cuir cloutées de bronze qui pendent devant le ventre.
        for (let k = -2; k <= 2; k++) {
          const b = k * 1.75, t0 = P3(TD0 + 0.8 + pench * 0.3, b, 24.6 - bas), t1 = P3(TD0 + 1.4 + pench * 0.2, b * 1.08, 16.8 - bas);
          ctx.strokeStyle = c('cuir', teinte(1, k * 0.15) - 0.05); ctx.lineWidth = 1.5; ligne(t0[0], t0[1], t1[0], t1[1]);
          ctx.fillStyle = c('bronze', 0.15);
          for (const u of [0.35, 0.7, 0.97]) { const p = mix(t0, t1, u); ctx.fillRect(p[0] - 0.6, p[1] - 0.6, 1.2, 1.2); }
        }
      }
      // Les détails du devant, quand on le voit : muscles, peinture, plaque de bronze, boucle.
      const devant = boite(TD0, TW0 * 0.66, 25 - bas, TD1, TW1 * 0.66, H1, pench).find((fc) => fc.n[0] === 1);
      if (devant) {
        const q = devant.q, f = teinte(1, 0);
        if (pal.torseNu) {
          ctx.fillStyle = c('peau', f - 0.2);
          const pc = surFace(q, 0.5, 0.36); ctx.fillRect(pc[0] - 0.5, pc[1] - 5, 1, 6);
          for (const u of [0.24, 0.76]) { const pq = surFace(q, u, 0.4); ctx.fillRect(pq[0] - 3, pq[1], 6, 1); }
          for (const v of [0.58, 0.72]) { const a0 = surFace(q, 0.32, v), a1 = surFace(q, 0.68, v); ctx.fillRect(a0[0], a0[1], a1[0] - a0[0], 0.9); }
          ctx.fillStyle = c('peau', f + 0.2); const lu = surFace(q, 0.78, 0.2); ctx.fillRect(lu[0] - 2, lu[1], 3, 1.2);
          if (pal.spirales) { ctx.strokeStyle = c('peinture'); ctx.lineWidth = 1.1; for (const u of [0.27, 0.73]) { const pq = surFace(q, u, 0.28); spirale(pq[0], pq[1], 3.4, u < 0.5 ? 1 : -1); } }
          else if (pal.peinture) { ctx.strokeStyle = c('peinture'); ctx.lineWidth = 2; for (const dv of pal.col || pal.rayures ? [-0.14, 0, 0.14] : [0]) { const p0 = surFace(q, 0.08, 0.18 + dv), p1 = surFace(q, 0.92, 0.5 + dv); ligne(p0[0], p0[1], p1[0], p1[1]); } }
        } else if (pal.croixRouge || pal.croix) {
          // La croix rouge de saint Georges, cousue sur le tabard blanc des Anglais ; la croix blanche des Suisses ; la croix d'or du Cardinal.
          const cc = pal.croix || '#b8241e', court = !!pal.croix;
          const h0 = surFace(q, 0.5, court ? 0.2 : 0.12), h1 = surFace(q, 0.5, court ? 0.68 : 0.86), g0 = surFace(q, court ? 0.26 : 0.12, 0.38), g1 = surFace(q, court ? 0.74 : 0.88, 0.38);
          ctx.strokeStyle = cc; ctx.lineWidth = court ? 2.2 : 2.6; ligne(h0[0], h0[1], h1[0], h1[1]); ligne(g0[0], g0[1], g1[0], g1[1]);
        } else if (pal.musclee) {
          // La cuirasse sculptée : pectoraux, ligne du ventre et abdominaux en relief, un reflet sur l'épaule.
          ctx.fillStyle = c('fourrure', f - 0.28);
          const pc = surFace(q, 0.5, 0.3); ctx.fillRect(pc[0] - 0.5, pc[1] - 4, 1, 9);
          for (const u of [0.26, 0.74]) { const pq = surFace(q, u, 0.42); ctx.fillRect(pq[0] - 3.2, pq[1], 6.4, 1); }
          for (const v of [0.6, 0.74, 0.88]) { const a0 = surFace(q, 0.32, v), a1 = surFace(q, 0.68, v); ctx.fillRect(a0[0], a0[1], a1[0] - a0[0], 0.8); }
          ctx.fillStyle = c('bronze', f + 0.15);
          for (const u of [0.24, 0.7]) { const pq = surFace(q, u, 0.2); ctx.fillRect(pq[0] - 1.6, pq[1], 3, 1.6); }
          const ab = surFace(q, 0.42, 0.66); ctx.fillRect(ab[0] - 1, ab[1], 2, 1.2);
        } else if (style === 'rome' && !pal.maille) {
          // La plaque de bronze qui protège le cœur.
          quad([surFace(q, 0.22, 0.14), surFace(q, 0.78, 0.14), surFace(q, 0.78, 0.5), surFace(q, 0.22, 0.5)], c('bronze', -0.2));
          quad([surFace(q, 0.3, 0.18), surFace(q, 0.74, 0.18), surFace(q, 0.74, 0.44), surFace(q, 0.3, 0.44)], c('bronze', 0.1));
        } else if (pal.peinture) { const p0 = surFace(q, 0.1, 0.1), p1 = surFace(q, 0.9, 0.55); ctx.strokeStyle = c('peinture'); ctx.lineWidth = 2.2; ligne(p0[0], p0[1], p1[0], p1[1]); }
        if (pal.gui) {
          // La touffe de gui pendue à la ceinture : feuilles vert tendre, baies blanches.
          const b = P3(TD0 + 0.6 + pench * 0.3, 4.5, 21 - bas);
          ctx.fillStyle = '#6f8a3a'; for (const [dx, dy] of [[-2, 1], [1.6, 1.4], [0, 3]]) ovale(b[0] + dx, b[1] + dy, 1.6, 2.4);
          ctx.fillStyle = '#9fb85a'; ovale(b[0] - 1.6, b[1] + 0.6, 0.8, 1.4);
          ctx.fillStyle = '#f2efe2'; for (const [dx, dy] of [[-0.6, 1.2], [0.9, 0.6], [0.2, 2.2]]) disque(b[0] + dx, b[1] + dy, 0.9);
        }
        if (pal.sacoche) {
          // La sacoche de cuir pleine de pierres, pendue à la hanche.
          const b = P3(TD0 + 0.6 + pench * 0.3, 5, 21.5 - bas);
          ctx.fillStyle = c('cuir', f + 0.12); ovale(b[0], b[1], 3.4, 3.2);
          ctx.fillStyle = '#c9c4ba'; disque(b[0] - 1, b[1] - 1.8, 1.1); disque(b[0] + 1, b[1] - 2, 1);
        }
        if (pal.bourse) {
          // La bourse de braises, pendue à la ceinture : du cuir, et des braises qui rougeoient par l'ouverture.
          const b = P3(TD0 + 0.8 + pench * 0.3, 4.2, 22.5 - bas);
          ctx.fillStyle = c('cuir', f + 0.1); ovale(b[0], b[1], 3.2, 2.8);
          ctx.fillStyle = o.flash ? '#ffffff' : Math.sin(o.tps * 9) > 0 ? '#ff8a2a' : '#e2561e'; ovale(b[0], b[1] - 1.2, 2, 0.9);
        }
        if (pal.baudrier) { const p0 = surFace(q, 0.9, 0.02), p1 = surFace(q, 0.12, 0.92); ctx.strokeStyle = c('cuir', f); ctx.lineWidth = 1.8; ligne(p0[0], p0[1], p1[0], p1[1]); }
        const bk = surFace(q, 0.5, 0.0), by2 = P3(TD0 + 0.6 + pench * 0.3, 0, 25.9 - bas); void bk;
        ctx.fillStyle = c('boucle', 0) || '#efe6d0';
        ctx.fillRect(by2[0] - 3, by2[1] - 0.8, 6, 1.8); ctx.fillRect(by2[0] - 4, by2[1] - 1.8, 2, 3.6); ctx.fillRect(by2[0] + 2, by2[1] - 1.8, 2, 3.6);
      }
      const cou = P3(pench, 0, H1);
      if (!pal.sansCol) {
        // Le col de fourrure, épais et dentelé, posé sur les épaules.
        const col = (k) => { const a = (k / 12) * 6.283; return P3(Math.cos(a) * 6.2 + pench, Math.sin(a) * 10, H1 + 1); };
        ctx.fillStyle = c(pal.col ? 'col' : 'bord', -0.1); ovale(cou[0], cou[1] + 1, 11.4, 5);
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * 6.283, n = vu(Math.cos(a), Math.sin(a)), q = col(k);
          if (n < -0.5) continue;
          ctx.fillStyle = c(pal.col ? 'col' : 'bord', teinte(Math.cos(a), Math.sin(a)) + 0.06);
          poly([q[0] - 3, q[1] - 1.5, q[0] + 3, q[1] - 1.8, q[0] + 1, q[1] + 3.8, q[0] - 1.2, q[1] + 2.4]);
        }
      } else if (style === 'rome') { ctx.fillStyle = c('tunique', -0.1); ovale(cou[0], cou[1] - 0.5, 6, 3); } // le foulard noué au cou
      if (pal.torque) {
        ctx.strokeStyle = c('torque', -0.2); ctx.lineWidth = pal.grosTorque ? 3.2 : 1.8; ctx.beginPath(); ctx.ellipse(cou[0], cou[1] - 1, 5.6, 2.8, 0, 0, 6.2832); ctx.stroke();
        if (pal.grosTorque) {
          ctx.strokeStyle = c('torque', 0.15); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cou[0], cou[1] - 1.6, 5.6, 2.6, 0, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
          ctx.fillStyle = c('torque'); for (const sd of [-1, 1]) { const b = P3(pench + 4.5, sd * 2.6, H1 + 1); disque(b[0], b[1], 1.9); } // les deux boules d'or sur la gorge
        }
      }
      if (pal.broche && vu(1, -0.6) > 0.05) {
        // La fibule d'or ronde qui ferme le manteau, gravée d'un triskèle.
        const q = P3(pench + 5.2, -6.5, H1 - 4);
        ctx.fillStyle = c('broche', -0.3); disque(q[0], q[1] + 0.4, 2.7); ctx.fillStyle = c('broche'); disque(q[0], q[1], 2.4);
        ctx.strokeStyle = c('broche', -0.45); ctx.lineWidth = 0.7;
        for (let k = 0; k < 3; k++) { const a = k * 2.094; ctx.beginPath(); ctx.arc(q[0] + Math.cos(a) * 0.9, q[1] + Math.sin(a) * 0.9, 0.9, a, a + 3.6); ctx.stroke(); }
        ctx.fillStyle = c('broche', 0.4); ctx.fillRect(q[0] - 1.4, q[1] - 1.6, 1, 0.8);
      }
      if (pal.serpe && vu(1, 0.5) > -0.1) {
        // La serpe d'or pendue à la ceinture, en croissant.
        const q = P3(pench * 0.3 + 5.4, 6, 24 - bas);
        ctx.strokeStyle = c('cuir', -0.15); ctx.lineWidth = 1.4; ligne(q[0], q[1] - 3.5, q[0], q[1] + 1.5); // le manche
        ctx.strokeStyle = c('serpe'); ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(q[0] + 2.6, q[1] + 1.5, 3.4, 1.9, 4.4); ctx.stroke();
        ctx.strokeStyle = c('serpe', 0.4); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(q[0] + 2.6, q[1] + 1.5, 2.6, 2.2, 3.8); ctx.stroke();
      }
      if (pal.collier && vu(1, 0) > 0) {
        // Le collier de dents.
        ctx.fillStyle = c('collier');
        for (let k = -2; k <= 2; k++) { const q = P3(5 + pench, k * 2.2, H1 - 3 - (2 - Math.abs(k)) * 0.8); poly([q[0] - 1, q[1], q[0] + 1, q[1], q[0], q[1] + 3]); }
      }
    } });

    // ---- Au dos : la cape de fourrure qui tombe des épaules, ou le carquois de sagaies en bandoulière.
    // De dos, elle passe devant le torse ; sinon, derrière tout le corps, jambes comprises.
    const dosVu = vu(-1, 0) > 0.15;
    if (pal.cape) morceaux.push({ d: dosVu ? 0.4 : -101, f: () => {
      const f = teinte(-1, 0), ond = marche ? Math.sin(ph * 2) * 0.8 : 0, H = 46 - bas, L = typeof pal.cape === 'number' ? pal.cape : pal.cape === 'large' ? 1.25 : 1;
      const pts = [P3(pench - 5, -11.5 * L, H + 1), P3(pench - 6.6, 0, H + 2), P3(pench - 5, 11.5 * L, H + 1)];
      for (let k = 8; k >= 0; k--) { const b = (-12.5 + k * (25 / 8)) * L, h = (k % 2 ? 15 : 12) - bas + (k % 2 ? 0 : ond); pts.push(P3(pench * 0.3 - 9, b, h)); }
      const ck = pal.manteau ? 'manteau' : 'fourrure';
      ctx.fillStyle = c(ck, f - 0.08); poly(pts.flatMap((q) => [q[0], q[1]]));
      ctx.strokeStyle = c(ck, f + 0.18); ctx.lineWidth = 1;
      for (let k = 0; k < 7; k++) { const b = (-10 + k * 3.3) * L, q0 = P3(pench - 6, b, H - 3 - (k % 2) * 4), q1 = P3(pench * 0.4 - 8, b + 0.8, H - 13 - (k % 3) * 3); ligne(q0[0], q0[1], q1[0], q1[1]); }
      ctx.strokeStyle = c(ck, f - 0.3);
      for (let k = 0; k < 6; k++) { const b = (-8.5 + k * 3.4) * L, q0 = P3(pench - 7, b, H - 10 - (k % 2) * 3), q1 = P3(pench * 0.3 - 8.6, b - 0.6, 17 - bas + (k % 2) * 3); ligne(q0[0], q0[1], q1[0], q1[1]); }
      if (pal.frange) {
        // La frange de laine au bas du manteau.
        ctx.strokeStyle = c('fourrure', f - 0.2); ctx.lineWidth = 0.9;
        for (let k = 0; k <= 16; k++) { const b = (-12.5 + k * (25 / 16)) * L, h = (Math.floor(k / 2) % 2 ? 15 : 12) - bas + 0.5, q0 = P3(pench * 0.3 - 9, b, h), q1 = P3(pench * 0.3 - 9, b, h - 2.6); ligne(q0[0], q0[1], q1[0], q1[1]); }
      }
    } });
    if (pal.cheveuxLongs) morceaux.push({ d: dosVu ? 0.6 : -100.5, f: () => {
      // Les longs cheveux blancs, ondulés, qui tombent dans le dos.
      const pts = [P3(pench - 5, -6.5, 57 - bas), P3(pench - 5, 6.5, 57 - bas)];
      for (let k = 6; k >= 0; k--) pts.push(P3(pench - 7.5, -7.5 + k * 2.5, 33 - bas + (k % 2) * 3));
      ctx.fillStyle = c('cheveux', -0.08); poly(pts.flatMap((q) => [q[0], q[1]]));
      ctx.lineWidth = 0.9;
      for (let k = 0; k < 6; k++) {
        const b = -6 + k * 2.4, q0 = P3(pench - 5.6, b, 55 - bas), q1 = P3(pench - 7, b + Math.sin(k * 2) * 1.2, 46 - bas), q2 = P3(pench - 7.4, b, 36 - bas + (k % 2) * 3);
        ctx.strokeStyle = c('cheveux', k % 2 ? -0.28 : 0.12); ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.quadraticCurveTo(q1[0], q1[1], q2[0], q2[1]); ctx.stroke();
      }
    } });
    if (pal.corbeau && o.pose !== 'mort') {
      // Le corbeau perché sur l'épaule, tourné dans le même sens que son maître.
      const q = P3(pench - 0.5, 10, 47.5 - bas), qa = P3(pench + 4, 10, 47.5 - bas);
      morceaux.push({ d: q[2] * 0.6 + 0.3, f: () => {
        const sx = qa[0] - q[0] < -0.5 ? -1 : 1, x = q[0], y = q[1], n = o.flash ? '#ffffff' : '#1c1b24', n2 = o.flash ? '#ffffff' : '#3c3d52';
        const bat = Math.sin((o.tps || 0) * 2.3) > 0.93 ? 1.4 : 0; // de temps en temps, il gonfle les ailes
        ctx.fillStyle = n; poly([x - sx * 3, y - 2, x - sx * 7.5, y + 1.2, x - sx * 6.6, y + 2.2, x - sx * 2, y + 0.4]); // la queue
        ovale(x, y - 2.6, 4 + bat * 0.5, 2.6 + bat * 0.4);
        ctx.fillStyle = n2; poly([x - sx * 3, y - 3.6 - bat, x + sx * 1.6, y - 3.8 - bat, x + sx * 0.4, y - 1.4, x - sx * 4.4, y - 1]); // l'aile
        ctx.fillStyle = n; disque(x + sx * 3, y - 5.4, 2);
        ctx.fillStyle = o.flash ? '#ffffff' : '#4a4a52'; poly([x + sx * 4.4, y - 6.2, x + sx * 7.6, y - 4.9, x + sx * 4.4, y - 4.4]); // le bec
        ctx.fillStyle = o.flash ? '#ffffff' : '#c8ccd4'; ctx.fillRect(x + sx * 3.4 - 0.5, y - 6.2, 1, 1);
        ctx.strokeStyle = n; ctx.lineWidth = 0.8; ligne(x - 0.6, y - 0.6, x - 0.6, y + 1); ligne(x + 0.8, y - 0.6, x + 0.8, y + 1); // les pattes
      } });
    }
    if (pal.javelots) morceaux.push({ d: dosVu ? 0.4 : -101, f: () => {
      // Le faisceau de javelots de réserve, porté droit contre l'épaule.
      for (const db of [-1.4, 0, 1.4]) {
        const t0 = P3(pench - 6, -9 + db, 18 - bas), t1 = P3(pench - 6, -9.5 + db, 64 - bas);
        ctx.strokeStyle = c('arme'); ctx.lineWidth = 1.2; ligne(t0[0], t0[1], t1[0], t1[1]);
        ctx.fillStyle = c('pointe'); poly([t1[0], t1[1] - 4, t1[0] - 1.3, t1[1] + 0.5, t1[0] + 1.3, t1[1] + 0.5]);
      }
    } });
    if (pal.carquois) morceaux.push({ d: dosVu ? 0.4 : -101, f: () => {
      const f = teinte(-1, 0.3), a0 = P3(pench - 8, 7, 28 - bas), a1 = P3(pench - 8, -8.5, 51 - bas);
      for (const [db, dh] of [[-1.6, 3], [0, 5], [1.6, 2.5]]) {
        // Trois sagaies dépassent, empennées de plumes claires.
        const t0 = P3(pench - 8, -8.5 + db, 49 - bas), t1 = P3(pench - 8, -11 + db, 56 + dh - bas);
        ctx.strokeStyle = c('arme', 0.1); ctx.lineWidth = 1; ligne(t0[0], t0[1], t1[0], t1[1]);
        ctx.fillStyle = '#efe8d8'; poly([t1[0], t1[1], t1[0] - 1.6, t1[1] + 3, t1[0] + 1.6, t1[1] + 3]);
      }
      trait([a0, a1], 5.4, c('cuir', f + 0.12));
      trait([mix(a0, a1, 0.05), mix(a0, a1, 0.95)], 1.4, c('cuir', f + 0.3));
      for (const u of [0.2, 0.8]) { const q = mix(a0, a1, u); ctx.fillStyle = c('cuir', f - 0.25); disque(q[0], q[1], 2.9); }
    } });

    // ---- Les bras : musclés, bracelet de cuir, gros poing.
    // Au repos et en marche, l'arme pend dans la main, pointe vers l'avant et le bas, et se balance au pas.
    const estoc = !!pal.bouclier && !pal.taille; // le légionnaire frappe d'estoc, de derrière son bouclier ; Michel frappe de taille
    let th = 1.05 + (marche ? Math.sin(ph) * 0.45 : 0);
    switch (o.pose) {
      case 'prep': th = estoc ? 0.05 : -2.3 - 0.35 * cran(o.p, 3); break;
      case 'frappe': th = estoc ? 0.1 : -2.2 + 2.45 * cran(o.p, 3); break; // le coup finit bras tendu, à l'horizontale
      case 'recup': th = o.p < 0.25 ? 0.25 : 0.25 + 0.8 * cran(o.p, 4); break;
      case 'garde': th = -1.5; break;
      case 'saut': th = -2.7; break;
      case 'mort': case 'touche': th = estoc ? 1.2 : 0.5; break;
    }
    const epD = P3(pench, 11.4, 43 - bas);
    let coude, main;
    if (o.pose === 'viser') { coude = P3(pench - 3, 10.2, 47 - bas); main = P3(pench - 2, 8.2, 52 - bas); th = -0.08; }
    else if (estoc && o.pose === 'prep') { coude = P3(pench - 6, 12.8, 37 - bas); main = P3(pench - 1.5, 12.2, 32 - bas); } // le glaive ramené à la hanche
    else {
      const ta = o.pose === 'garde' ? -0.5 : th * 0.8;
      coude = P3(pench + Math.cos(ta + 0.5) * 7, 12.6, 43.5 - bas - Math.sin(ta + 0.5) * 7);
      main = P3(pench + Math.cos(ta + 0.5) * 7 + Math.cos(ta - 0.2) * 7.5, 12.4, 43.5 - bas - Math.sin(ta + 0.5) * 7 - Math.sin(ta - 0.2) * 7.5);
    }
    const vx = Math.cos(th) * gx, vy = 0.5 * Math.cos(th) * gy + Math.sin(th);
    const bras = (ep, cd, mn, f) => {
      trait([ep, cd], 7.2, c('peau', f)); trait([cd, mn], 6.2, c('peau', f));
      trait([[ep[0] + 1.2, ep[1] - 1.4], [cd[0] + 1, cd[1] - 1.4]], 1.6, c('peau', f + 0.22));
      trait([[ep[0] - 1.6, ep[1] + 1.6], [cd[0] - 1.4, cd[1] + 1.6]], 1.4, c('peau', f - 0.22));
      if (pal.manches) {
        // La manche courte de la tunique rouge, qui dépasse sous la maille de l'épaule.
        const m1 = mix(ep, cd, 0.5); trait([ep, m1], 8.6, c('tunique', f)); trait([mix(ep, cd, 0.42), m1], 8.8, pal.ourlet ? c('ourlet', f) : c('tunique', f - 0.18));
      }
      const br0 = mix(cd, mn, 0.55), br1 = mix(cd, mn, 0.8); trait([br0, br1], 6.8, c('cuir', f));
    };
    const fD = teinte(0, 1);
    morceaux.push({ d: main[2] + 0.5, f: () => {
      bras(epD, coude, main, fD);
      if (o.arme) {
        if (vx < 0) { ctx.save(); ctx.scale(-1, 1); dArme(o.arme, -main[0], main[1], Math.atan2(vy, -vx), c); ctx.restore(); }
        else dArme(o.arme, main[0], main[1], Math.atan2(vy, vx), c);
      }
      ctx.fillStyle = c('peau', fD - 0.1); disque(main[0], main[1], 3.1);
      ctx.fillStyle = c('peau', fD + 0.12); disque(main[0] + 0.8, main[1] - 0.8, 1.6);
    } });
    const epG = P3(pench, -11.4, 43 - bas), pasG = marche ? Math.sin(ph) : 0;
    let coudeG = o.pose === 'garde' ? P3(pench + 4, -8, 38 - bas) : P3(-pasG * 2.6 + pench * 0.4, -12.8, 35 - bas);
    let mainG = o.pose === 'garde' ? P3(pench + 8, -2.5, 41 - bas) : P3(-pasG * 5 + pench * 0.5, -12.4, 27.5 - bas);
    if (o.pose === 'touche' && !pal.bouclier) { coudeG = P3(pench - 2, -15, 41 - bas); mainG = P3(pench - 3, -19.5, 46 - bas); } // le bras jeté en arrière
    else if (o.pose === 'frappe' && !pal.bouclier) { coudeG = P3(pench - 4, -13, 37 - bas); mainG = P3(pench - 8, -13.5, 32 - bas); } // l'autre bras équilibre le coup
    const fG = teinte(0, -1);
    morceaux.push({ d: coudeG[2], f: () => {
      bras(epG, coudeG, mainG, fG);
      ctx.fillStyle = c('peau', fG - 0.1); disque(mainG[0], mainG[1], 3);
    } });
    if (pal.bouclier) {
      // Le bouclier ovale : porté sur le côté gauche, ramené devant soi en garde. On en voit la face ou le dos selon l'angle.
      const B = pal.bouclier, g = o.pose === 'garde', cc = (v, f) => (o.flash ? '#ffffff' : f ? nuance(v, f) : v);
      const ctr = g ? P3(pench + 9.5, -3, 34 - bas) : P3(pench + 2.5, -14.6, 32 - bas), na = g ? 1 : 0.3, nb = g ? 0 : -0.954;
      const face = vu(na, nb) > 0, rx = Math.max(2.6, B.w * Math.abs(-nb * gx + na * Rx)), ry = B.h;
      morceaux.push({ d: ctr[2] + (face ? 3 : -3), f: () => {
        ctx.fillStyle = cc(B.bord, -0.25); ovale(ctr[0], ctr[1], rx + 1.2, ry + 1.2);
        ctx.fillStyle = cc(face ? B.c : B.dos, face ? -0.15 : 0); ovale(ctr[0], ctr[1], rx, ry);
        const U = B.umbo || B.bord;
        if (!face) {
          // Le dos du bouclier : des planches de bois, deux traverses et la poignée.
          ctx.fillStyle = cc(B.dos, -0.25); for (const dx of [-0.45, 0.45]) ctx.fillRect(ctr[0] + rx * dx - 0.4, ctr[1] - ry * 0.85, 0.8, ry * 1.7);
          ctx.fillStyle = cc(B.dos, 0.18); for (const dy of [-0.42, 0.42]) ctx.fillRect(ctr[0] - rx * 0.9, ctr[1] + ry * dy - 1, rx * 1.8, 2);
          ctx.fillStyle = cc(B.dos, -0.35); ctx.fillRect(ctr[0] - 0.8, ctr[1] - ry * 0.25, 1.6, ry * 0.5);
          return;
        }
        ctx.fillStyle = cc(B.c, 0.12); ovale(ctr[0] + rx * 0.18, ctr[1] - ry * 0.12, rx * 0.72, ry * 0.8);
        if (B.peint && rx > 3) {
          // Le bouclier rond peint en quartiers, comme ceux des navires danois.
          ctx.fillStyle = cc(B.peint, -0.05);
          for (const a of [Math.PI, 0]) { ctx.beginPath(); ctx.moveTo(ctr[0], ctr[1]); ctx.ellipse(ctr[0], ctr[1], rx, ry, 0, a, a + Math.PI / 2); ctx.closePath(); ctx.fill(); }
        }
        if (B.spirales && rx > 4) {
          // Deux spirales d'or, en haut et en bas, comme sur les boucliers celtes.
          ctx.strokeStyle = cc(B.spirales); ctx.lineWidth = 1;
          for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(ctr[0], ctr[1] + sg * ry * 0.55, rx * 0.32, sg > 0 ? 0 : Math.PI, sg > 0 ? 4.4 : 7.5); ctx.stroke(); }
        }
        ctx.fillStyle = cc(U, -0.1); ctx.fillRect(ctr[0] - 0.5, ctr[1] - ry * 0.85, 1, ry * 1.7);
        ctx.fillStyle = cc(U, -0.25); ovale(ctr[0], ctr[1], Math.min(rx * 0.55, 3.4), 3.8);
        ctx.fillStyle = cc(U); ovale(ctr[0] + 0.4, ctr[1] - 0.4, Math.min(rx * 0.45, 2.7), 3);
        ctx.fillStyle = cc(U, 0.45); ctx.fillRect(ctr[0] + 0.4, ctr[1] - 2, 1.2, 1.4);
      } });
    }
    // Les épaules : de grosses boules de muscle sous le col.
    for (const sd of [-1, 1]) {
      const e = P3(pench, sd * 10.8, 43.6 - bas), f = teinte(0, sd);
      morceaux.push({ d: e[2] * 0.6 + (sd > 0 ? 0.1 : -0.1), f: () => {
        ctx.fillStyle = c(style === 'cro' || pal.torseNu ? 'peau' : 'fourrure', f); disque(e[0], e[1], 4.8);
        ctx.fillStyle = c(style === 'cro' || pal.torseNu ? 'peau' : 'fourrure', f + 0.2); disque(e[0] + 1, e[1] - 1.2, 2.2);
        if (pal.maille) { ctx.fillStyle = c('fourrure', f - 0.34); for (const [dx, dy] of [[-2.5, 0], [0, 1.5], [2.5, 0], [-1.2, -1.5], [1.4, 2.8], [-1.4, 2.8]]) ctx.fillRect(e[0] + dx - 0.5, e[1] + dy, 1, 0.9); }
        if (pal.spirales) { ctx.strokeStyle = c('peinture'); ctx.lineWidth = 1; spirale(e[0], e[1] + 0.5, 3, sd); }
        else if (pal.peinture && (pal.col || pal.rayures)) { ctx.fillStyle = c('peinture'); ctx.fillRect(e[0] - 3.6, e[1] + 1, 7.2, 1.3); ctx.fillRect(e[0] - 3.6, e[1] + 3, 7.2, 1.1); }
        if (!pal.sansCol) { ctx.fillStyle = c(pal.col ? 'col' : 'bord', f); poly([e[0] - 5, e[1] - 3, e[0] + 5, e[1] - 3.5, e[0] + 3.2, e[1] + 0.5, e[0] - 3.2, e[1] + 1]); }
      } });
    }

    // ---- La tête : crinière noire en mèches, visage tourné dans le sens du regard, bandeau noué derrière.
    const T0 = [pench * 1.25, 55.5 - bas], tete = P3(T0[0], 0, T0[1]);
    const surTete = (a, b, h) => P3(T0[0] + a, b, T0[1] + h);
    // La crinière qui tombe dans le dos, large et dentelée.
    if (!pal.casque && !pal.courts) morceaux.push({ tete: true, d: -5 * gy, f: () => {
      const pts = [surTete(-4.5, -7, 1), surTete(-5, 7, 1)];
      for (let k = 0; k <= 6; k++) { const b = 7.5 - k * 2.5; pts.push(surTete(-6.5, b, -14 - (k % 2) * 3.5)); }
      ctx.fillStyle = c('cheveux'); poly(pts.flatMap((v) => [v[0], v[1]]));
      ctx.strokeStyle = c('cheveux', 0.2); ctx.lineWidth = 1;
      for (const b of [-4, 0, 4]) { const m0 = surTete(-6, b, -1), m1 = surTete(-6.4, b + 0.6, -11); ligne(m0[0], m0[1], m1[0], m1[1]); }
    } });
    morceaux.push({ tete: true, d: 0.2, f: () => {
      const hx = tete[0], hy = tete[1];
      ctx.fillStyle = c('peau', -0.18); ctx.fillRect(hx - 3, hy + 4, 6, 5);
      ctx.fillStyle = c('peau', -0.26); disque(hx, hy, 7.4);
      ctx.fillStyle = c('peau'); disque(hx + 0.9, hy - 0.9, 6.6);
      // La crinière : une masse en pointes, décalée vers l'arrière du crâne.
      const bx = hx - gx * 2.6, by = hy - 0.5 * gy * 2.6 - 2;
      ctx.fillStyle = pal.casque || pal.shako === 'robot' ? 'rgba(0,0,0,0)' : c('cheveux');
      const pic = [];
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283, r = k % 2 ? 7.6 : 10.2; pic.push(bx + Math.cos(a) * r, by + Math.sin(a) * r * 0.85); }
      if (pal.capuche) {
        // Le capuchon de laine : une coque ronde, plus large que la tête, qui encadre le visage ; le creux d'ombre autour de la face.
        ctx.fillStyle = c('cheveux', -0.12); ovale(bx + gx * 0.8, by + 3, 9.4, 9.6);
        ctx.fillStyle = c('cheveux'); ovale(bx + gx * 0.5, by + 2, 8.6, 8.8);
        ctx.fillStyle = c('cheveux', 0.14); ovale(bx - 1, by - 4, 5, 3);
        if (gy > -0.4) { ctx.fillStyle = c('cheveux', -0.45); ovale(hx + gx * 2.7, hy + 0.5 * gy * 2.7 + 1.2, 6.2 - Math.abs(gx) * 1.4, 7.2); }
      } else poly(pic);
      ctx.fillStyle = pal.casque || pal.capuche || pal.shako === 'robot' ? 'rgba(0,0,0,0)' : c('cheveux', 0.22);
      for (const [dx, dy] of [[-3, -6], [1, -7.5], [4, -5]]) poly([bx + dx, by + dy, bx + dx + 3, by + dy - 2, bx + dx + 1.5, by + dy + 1.5]);
      const face = gy > -0.4;
      if (face) {
        const fx = hx + gx * 2.7, fy = hy + 0.5 * gy * 2.7 + 1.4, rx = Math.max(2.6, 5 - Math.abs(gx) * 1.3 + Math.max(0, gy) * 0.6);
        if (pal.masque && !pal.demiMasque) {
          ctx.fillStyle = c('masque'); ovale(fx, fy, rx + 0.4, 5.6);
          ctx.fillStyle = c('masque', -0.24); ovale(fx - gx * 1.6 - 1, fy + 1, Math.max(1.5, rx * 0.6), 4.4);
          ctx.fillStyle = c('masque'); ovale(fx + 0.6, fy - 0.4, Math.max(2, rx - 0.6), 5);
        } else {
          ctx.fillStyle = c('peau'); ovale(fx, fy, rx, 5.4);
          ctx.fillStyle = c('peau', -0.22); ovale(fx - 1.2 + gx, fy + 1.6, Math.max(1.5, rx * 0.62), 3.6);
          ctx.fillStyle = c('peau'); ovale(fx + 0.5, fy - 0.4, Math.max(2, rx - 1), 4.4);
          ctx.fillStyle = c('peau', 0.18); ctx.fillRect(fx + 1, fy - 3.6, 2, 1.2);
          // Le demi-masque d'os : un bandeau blanc sur les yeux, le bas du visage à nu.
          if (pal.demiMasque) { ctx.fillStyle = c('masque', -0.2); ovale(fx, fy - 1.2, rx + 0.9, 3.1); ctx.fillStyle = c('masque'); ovale(fx + 0.4, fy - 1.6, rx + 0.4, 2.6); }
        }
        for (const sd of [-1, 1]) {
          if (vu(0.85, sd * 0.5) < -0.05) continue;
          const e = surTete(6.2, sd * 2.7, -0.4), ex = Math.round(e[0]), ey = Math.round(e[1]);
          if (pal.masque) { ctx.fillStyle = '#1a1412'; ctx.fillRect(ex - 1.3, ey - 1.2, 2.8, 3); continue; }
          if (pal.borgne && sd > 0) { ctx.fillStyle = '#1a1412'; ctx.fillRect(ex - 1.8, ey - 1.6, 3.6, 3.2); const q0 = surTete(5, sd * 7.4, 1.6); ctx.fillRect(Math.min(ex, q0[0]), ey - 2.2, Math.abs(q0[0] - ex) + 1, 0.9); continue; }
          ctx.fillStyle = c('cheveux'); ctx.fillRect(ex - 1.6, ey - 2.8, 3.4, 1.3); // le sourcil épais, froncé
          ctx.fillStyle = '#f2ece0'; ctx.fillRect(ex - 1, ey - 1, 2.4, 1.8);
          ctx.fillStyle = '#20314a'; ctx.fillRect(ex - 1 + (gx > 0.2 ? 1.2 : gx < -0.2 ? 0 : 0.6), ey - 1, 1.2, 1.8);
          if (pal.peinture) { ctx.fillStyle = c('peinture'); ctx.fillRect(ex - 1.8, ey + 1.6, 3.6, 1.3); }
        }
        const nz = surTete(7.2, 0, -2.4), bo = surTete(6.6, 0, -5);
        if (pal.loup) {
          // Le museau du crâne de loup (ou d'aurochs), qui avance au-dessus de la bouche, crocs en bas.
          const m0 = surTete(6, 0, -1.5), m1 = surTete(11.5, 0, -3.6);
          ctx.strokeStyle = c('masque', -0.18); ctx.lineWidth = 5.4; ligne(m0[0], m0[1] + 0.6, m1[0], m1[1] + 0.6);
          ctx.strokeStyle = c('masque'); ctx.lineWidth = 4.2; ligne(m0[0], m0[1], m1[0], m1[1]);
          ctx.fillStyle = '#1a1412'; disque(m1[0], m1[1] - 0.6, 1.2);
          ctx.fillStyle = c('masque', 0.15); for (const u of [0.35, 0.6, 0.85]) { const q = mix(m0, m1, u); poly([q[0] - 1.3, q[1] + 1.6, q[0] + 0.3, q[1] + 1.6, q[0] - 0.5, q[1] + 3.6]); }
        } else if (pal.masque && !pal.demiMasque) { ctx.fillStyle = '#1a1412'; ctx.fillRect(bo[0] - 2.5, bo[1], 5, 1); ctx.fillStyle = c('masque', 0.15); for (let k = 0; k < 3; k++) ctx.fillRect(bo[0] - 2 + k * 1.6, bo[1] - 0.9, 0.9, 1.1); }
        else {
          ctx.fillStyle = c('peau', -0.32); ctx.fillRect(nz[0] + (gx > 0 ? 0 : -1), nz[1], 1.3, 2.2);
          ctx.fillStyle = c('peau', -0.48); ctx.fillRect(bo[0] - 1.5, bo[1], 3, 0.9);
          if (pal.moustache) { ctx.fillStyle = c('cheveux', -0.1); ctx.fillRect(bo[0] - 3, bo[1] - 1.3, 6, 1.4); ctx.fillRect(bo[0] - 3.6, bo[1] - 0.4, 1.4, 2.6); ctx.fillRect(bo[0] + 2.2, bo[1] - 0.4, 1.4, 2.6); }
          if (pal.barbe) {
            // Une longue barbe qui descend en pointe sur la poitrine.
            const b0 = surTete(6, -4.4, -3.6), b1 = surTete(6, 4.4, -3.6), b2 = surTete(5.5, 0, -15);
            ctx.fillStyle = c('barbe', -0.12); poly([b0[0], b0[1], b1[0], b1[1], b2[0], b2[1]]);
            ctx.fillStyle = c('barbe', 0.05); poly([b0[0] + 1, b0[1] - 1.2, b1[0] - 1, b1[1] - 1.2, b2[0], b2[1] - 2.5]);
            ctx.fillRect(bo[0] - 3.2, bo[1] - 1.4, 6.4, 1.5);
          }
        }
      }
      if (pal.casque && pal.bassinet) {
        // Le bassinet de 1429 : une calotte d'acier en ogive qui descend sur la nuque, un camail de mailles sur le cou,
        // et, pour les chevaliers, une visière à fente.
        ctx.fillStyle = c('casque', -0.45); ctx.fillRect(hx - 7.6, hy - 1, 15.2, 6.5);
        ctx.fillStyle = c('casque', -0.25); for (let k = -6; k <= 6; k += 2) ctx.fillRect(hx + k - 0.5, hy + 0.5 + (k & 2 ? 1 : 0), 1, 1);
        ctx.fillStyle = c('casque', -0.3); poly([hx - 8.6, hy + 1.2, hx - 8, hy - 5.5, hx - 3, hy - 11.8, hx + 1.2, hy - 13.6, hx + 4, hy - 11.6, hx + 8.4, hy - 5.5, hx + 9, hy + 1.2]);
        ctx.fillStyle = c('casque'); poly([hx - 7, hy + 0.2, hx - 6.4, hy - 5.2, hx - 2.2, hy - 10.8, hx + 1.2, hy - 12.4, hx + 3.4, hy - 10.6, hx + 7, hy - 5.2, hx + 7.4, hy + 0.2]);
        ctx.fillStyle = c('casque', 0.45); poly([hx + 1.2, hy - 11.8, hx + 3, hy - 10.2, hx + 5.2, hy - 5.8, hx + 3, hy - 6.6]);
        if (pal.visiere && vu(1, 0) > 0.1) {
          const v0 = surTete(7.6, -4, -4.6), v1 = surTete(7.6, 4, -4.6), m = surTete(10, 0, -3.6);
          ctx.fillStyle = c('casque', 0.1); poly([v0[0], v0[1] - 3, v1[0], v1[1] - 3, m[0], m[1] + 4, v0[0], v0[1] + 4]);
          ctx.fillStyle = '#141414'; ctx.fillRect(Math.min(v0[0], v1[0]), (v0[1] + v1[1]) / 2 - 0.6, Math.abs(v1[0] - v0[0]) + 1, 1.4);
        }
      } else if (pal.casque && pal.conique) {
        // Le casque conique des Francs et des Danois : une calotte de fer en pointe, un bandeau au bord, le nasal sur le nez.
        ctx.fillStyle = c('casque', -0.28); poly([hx - 8.4, hy + 0.2, hx - 7.2, hy - 5.5, hx - 2, hy - 11.5, hx + 0.6, hy - 13, hx + 3, hy - 11.5, hx + 8, hy - 5.5, hx + 8.8, hy + 0.2]);
        ctx.fillStyle = c('casque'); poly([hx - 6.8, hy - 0.6, hx - 5.6, hy - 5.4, hx - 1.4, hy - 10.6, hx + 0.6, hy - 12, hx + 2.6, hy - 10.6, hx + 6.6, hy - 5.4, hx + 7.4, hy - 0.6]);
        ctx.fillStyle = c('casque', 0.38); poly([hx + 0.6, hy - 11.4, hx + 2.4, hy - 10, hx + 4.6, hy - 6, hx + 2.6, hy - 6.6]);
        ctx.fillStyle = c('casque', -0.36); ctx.fillRect(hx - 8.6, hy - 1.4, 17.4, 2);
        ctx.fillStyle = c('boucle'); for (const k of [-6, -2, 2, 6]) ctx.fillRect(hx + k - 0.4, hy - 1.1, 1, 1);
        if (vu(1, 0) > 0.15) { const n0 = surTete(7.4, 0, 0), n1 = surTete(7.8, 0, -5.5); ctx.strokeStyle = c('casque', -0.15); ctx.lineWidth = 2; ligne(n0[0], n0[1], n1[0], n1[1]); }
      } else if (pal.casque) {
        // Le casque de bronze : calotte ronde, couvre-joues, cimier de crin dans l'axe de la tête.
        ctx.fillStyle = c('casque', -0.25); ctx.beginPath(); ctx.arc(hx, hy - 0.4, 8.1, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c('casque'); ctx.beginPath(); ctx.arc(hx + 0.8, hy - 1, 7.2, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c('casque', 0.35); ctx.fillRect(hx + 1.6, hy - 6.6, 3, 1.3);
        ctx.fillStyle = c('casque', -0.32); ctx.fillRect(hx - 8.5, hy - 1.3, 17, 1.8);
        for (const sd of [-1, 1]) {
          if (vu(0.35, sd) < 0) continue;
          const q = surTete(2.6, sd * 6.4, -3.4);
          ctx.fillStyle = c('casque', -0.12); poly([q[0] - 1.9, q[1] - 3, q[0] + 1.9, q[1] - 3, q[0] + 1.2, q[1] + 3.4, q[0] - 1.2, q[1] + 3.4]);
        }
        const cim = [];
        for (let k = 0; k <= 6; k++) cim.push(surTete(-6.5 + k * 2.1, 0, 7));
        // Le cimier : un haut éventail de crin rouge, en mèches.
        for (let k = 6; k >= 0; k--) cim.push(surTete(-9 + k * 2.9, 0, 16 - Math.abs(k - 3) * 0.9));
        ctx.fillStyle = c(pal.crete ? 'crete' : 'tunique', -0.05); poly(cim.flatMap((v) => [v[0], v[1]]));
        ctx.strokeStyle = c(pal.crete ? 'crete' : 'tunique', -0.05); ctx.lineWidth = 2.6; const c0 = surTete(-2, 0, 7), c1 = surTete(-2.4, 0, 15.5); ligne(c0[0], c0[1], c1[0], c1[1]);
        for (let k = 0; k <= 6; k++) {
          const b0 = surTete(-6.2 + k * 2.05, 0, 7.6), b1 = surTete(-8.4 + k * 2.75, 0, 15.4 - Math.abs(k - 3) * 0.9);
          ctx.strokeStyle = c(pal.crete ? 'crete' : 'tunique', k % 2 ? -0.28 : 0.2); ctx.lineWidth = 0.9; ligne(b0[0], b0[1], b1[0], b1[1]);
        }
      }
      // Les mèches qui encadrent le visage.
      ctx.fillStyle = c('cheveux');
      if (!pal.casque) for (const sd of [-1, 1]) { if (vu(0, sd) < -0.45) continue; const q0 = surTete(-0.5, sd * 7, 4), q1 = surTete(2, sd * 7.2, -7); poly([q0[0] - 2, q0[1], q0[0] + 2, q0[1], q1[0] + 1, q1[1], q1[0] - 1, q1[1]]); }
      if (pal.couronne) {
        // La couronne de feuilles de chêne.
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * 6.283;
          if (vu(Math.cos(a), Math.sin(a)) < -0.1) continue;
          const q = surTete(Math.cos(a) * 7.6, Math.sin(a) * 7.6, 4);
          ctx.fillStyle = c('couronne', k % 2 ? 0.15 : -0.1); ovale(q[0], q[1], 2.6, 1.7);
        }
      }
      if (pal.beret) {
        // La toque de la Renaissance : un disque de velours posé de travers, et sa plume qui retombe en arrière.
        // Le chapeau du Cardinal (galero) : plus large, à bords plats, avec ses cordons.
        // Le feutre du Grand Siècle : des bords très larges, relevés d'un côté, une calotte haute.
        const L0 = pal.feutre ? 14 : pal.galero ? 12.5 : 10, b0 = surTete(0.5, 1.2, pal.galero ? 7.2 : 6.6);
        ctx.fillStyle = c('beret', -0.3); ovale(b0[0], b0[1] + 1, L0, L0 * 0.42);
        ctx.fillStyle = c('beret'); ovale(b0[0], b0[1], L0 * 0.94, L0 * 0.36);
        if (pal.feutre) {
          ctx.fillStyle = c('beret', -0.12); poly([b0[0] - 6.5, b0[1], b0[0] - 5.5, b0[1] - 9, b0[0] + 5.5, b0[1] - 9.5, b0[0] + 6.5, b0[1]]);
          ctx.fillStyle = c('beret', 0.12); ovale(b0[0], b0[1] - 9.2, 5.6, 2.2);
          ctx.fillStyle = c('plume', -0.1); ctx.fillRect(b0[0] - 6.4, b0[1] - 2.4, 12.8, 1.8);
        } else { ctx.fillStyle = c('beret', 0.18); ovale(b0[0] - 1, b0[1] - 2.4, L0 * 0.55, L0 * 0.3); }
        if (pal.galero) { ctx.strokeStyle = c('beret', -0.1); ctx.lineWidth = 1.1; ligne(b0[0] - 6, b0[1] + 2, b0[0] - 7, b0[1] + 16); ligne(b0[0] + 6, b0[1] + 2, b0[0] + 7, b0[1] + 16); }
        if (pal.plume) {
          // La plume : elle part du bord de la toque, monte, puis retombe en arrière en s'effilant.
          const gp = pal.grandePlume ? 1.5 : 1, a = surTete(-1, -5, 8), m = surTete(-6 * gp, -6, 15 + 4 * gp), z = surTete(-13 * gp, -5, 7 + 2 * gp);
          for (const [w, f] of [[4.6 * gp, -0.22], [3 * gp, 0.12], [1.2, 0.35]]) { ctx.strokeStyle = c('plume', f); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], z[0], z[1]); ctx.stroke(); }
          if (pal.grandePlume) { const m2 = surTete(-4, 2, 20), z2 = surTete(-12, 4, 10); for (const [w, f] of [[3.4, -0.1], [1.6, 0.3]]) { ctx.strokeStyle = c('bord', f); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m2[0], m2[1], z2[0], z2[1]); ctx.stroke(); } }
        }
      }
      if (pal.shako) {
        // Le shako de l'Empire : un haut cylindre de feutre noir, la visière, la plaque de cuivre et le plumet droit.
        // La mitre des grenadiers russes : un haut bonnet pointu, plaque de cuivre devant. Le bicorne : un croissant posé en travers.
        const b0 = surTete(0, 0, 4.6), k = pal.shako;
        if (k === 'adrian' || k === 'stahl' || k === 'pickel') {
          // Le casque Adrian (le cimier, la bombe ronde, le bord), le casque d'acier allemand (la nuque qui descend), le casque à pointe.
          const cb = c('coiffe', -0.25), cm = c('coiffe'), cc = c('coiffe', 0.18);
          if (k === 'stahl') { ctx.fillStyle = cb; poly([b0[0] - 9, b0[1] + 3, b0[0] - 8, b0[1] - 5, b0[0] + 8, b0[1] - 5, b0[0] + 10, b0[1] + 4, b0[0] + 5, b0[1] + 2, b0[0] - 5, b0[1] + 2]); }
          else { ctx.fillStyle = cb; ovale(b0[0], b0[1] + 0.5, k === 'adrian' ? 10.5 : 8.5, 3.2); }
          ctx.fillStyle = cm; ctx.beginPath(); ctx.ellipse(b0[0], b0[1] - 1, 7.4, 7, 0, Math.PI, 2 * Math.PI); ctx.fill();
          ctx.fillStyle = cc; ctx.beginPath(); ctx.ellipse(b0[0] - 2, b0[1] - 3, 3.4, 3, 0, Math.PI, 2 * Math.PI); ctx.fill();
          if (k === 'adrian') { ctx.fillStyle = cb; poly([b0[0] - 1, b0[1] - 7.5, b0[0] + 1, b0[1] - 7.5, b0[0] + 4, b0[1] - 2, b0[0] - 4, b0[1] - 2]); }
          if (k === 'pickel') { ctx.fillStyle = '#c9a24a'; poly([b0[0] - 1.4, b0[1] - 7, b0[0], b0[1] - 14, b0[0] + 1.4, b0[1] - 7]); ctx.fillStyle = '#e0b84a'; ctx.fillRect(b0[0] - 2.5, b0[1] - 4, 5, 3); }
        } else if (k === 'robot') {
          // La tête d'un robot : un casque lisse et sans visage, la visière qui brille ; l'antenne sur le relais.
          const h0 = surTete(0, 0, -1.2);
          ctx.fillStyle = c('coiffe', -0.32); ctx.beginPath(); ctx.ellipse(h0[0], h0[1] - 0.5, 9.2, 9.8, 0, 0, 6.2832); ctx.fill();
          ctx.fillStyle = c('coiffe'); ctx.beginPath(); ctx.ellipse(h0[0] + 0.5, h0[1] - 1.4, 8.2, 8.8, 0, 0, 6.2832); ctx.fill();
          ctx.fillStyle = c('coiffe', 0.32); ctx.beginPath(); ctx.ellipse(h0[0] - 2.4, h0[1] - 5.4, 3.2, 2.2, -0.4, 0, 6.2832); ctx.fill();
          if (vu(1, 0) > -0.35) {
            const v0 = surTete(7.8, -5, -2.2), v1 = surTete(7.8, 5, -2.2);
            ctx.fillStyle = '#14181e'; poly([v0[0], v0[1] - 2.6, v1[0], v1[1] - 2.6, v1[0], v1[1] + 2.2, v0[0], v0[1] + 2.2]);
            ctx.fillStyle = pal.oeil || '#ff3a3a'; poly([v0[0], v0[1] - 1, v1[0], v1[1] - 1, v1[0], v1[1] + 0.8, v0[0], v0[1] + 0.8]);
            ctx.fillStyle = 'rgba(255,255,255,.6)'; { const m = surTete(8, 1.5, -2.2); ctx.fillRect(m[0] - 1, m[1] - 0.6, 2, 1); }
          }
          if (pal.antenne) { const a0 = surTete(-1, 0, 7), a1 = surTete(-2, 0, 17); ctx.strokeStyle = '#8a929c'; ctx.lineWidth = 1.2; ligne(a0[0], a0[1], a1[0], a1[1]); ctx.fillStyle = '#ffd03a'; disque(a1[0], a1[1], 1.8); }
        } else if (k === 'casquette') {
          // La casquette d'officier : la visière noire, le bandeau sombre, le plateau haut relevé devant, l'aigle d'argent.
          ctx.fillStyle = '#141414'; ovale(b0[0] + 3, b0[1] + 1.5, 7.5, 2.4);
          ctx.fillStyle = c('coiffe', -0.35); ctx.fillRect(b0[0] - 7.5, b0[1] - 3, 15, 4);
          ctx.fillStyle = c('coiffe'); poly([b0[0] - 8.5, b0[1] - 3, b0[0] - 9, b0[1] - 9, b0[0] + 9.5, b0[1] - 11, b0[0] + 8.5, b0[1] - 3]);
          ctx.fillStyle = c('coiffe', 0.15); ovale(b0[0], b0[1] - 9.5, 9.4, 3);
          ctx.fillStyle = '#d8dce0'; ctx.fillRect(b0[0] - 2.5, b0[1] - 7.5, 5, 1.6); disque(b0[0], b0[1] - 1.2, 1.3);
        } else if (k === 'bicorne') {
          ctx.fillStyle = c('coiffe', -0.2); poly([b0[0] - 15, b0[1] + 1, b0[0] - 6, b0[1] - 9, b0[0] + 6, b0[1] - 9, b0[0] + 15, b0[1] + 1, b0[0], b0[1] - 2]);
          ctx.fillStyle = c('coiffe'); poly([b0[0] - 13, b0[1], b0[0] - 5, b0[1] - 8, b0[0] + 5, b0[1] - 8, b0[0] + 13, b0[1], b0[0], b0[1] - 3]);
          ctx.fillStyle = '#e0b84a'; ctx.fillRect(b0[0] - 12, b0[1] - 1.5, 24, 1.2);
          if (pal.plumet) { ctx.fillStyle = pal.plumet; ovale(b0[0] + 3, b0[1] - 9, 5, 2.4); }
        } else if (k === 'mitre') {
          ctx.fillStyle = c('coiffe', -0.2); poly([b0[0] - 7, b0[1] + 1, b0[0] - 4, b0[1] - 17, b0[0] + 1, b0[1] - 21, b0[0] + 7, b0[1] + 1]);
          ctx.fillStyle = '#c9963a'; poly([b0[0] - 6, b0[1] + 0.5, b0[0] - 3.4, b0[1] - 15, b0[0] + 1, b0[1] - 19, b0[0] + 3, b0[1] + 0.5]);
          ctx.fillStyle = '#f0c870'; poly([b0[0] - 5, b0[1], b0[0] - 3, b0[1] - 13, b0[0] - 1, b0[1] - 15, b0[0] - 1, b0[1]]);
        } else {
          ctx.fillStyle = c('coiffe', -0.15); poly([b0[0] - 7, b0[1] + 1, b0[0] - 7.5, b0[1] - 12, b0[0] + 7.5, b0[1] - 12, b0[0] + 7, b0[1] + 1]);
          ctx.fillStyle = c('coiffe', 0.12); ovale(b0[0], b0[1] - 12, 7.5, 2.6);
          ctx.fillStyle = c('coiffe', -0.35); ovale(b0[0] + 2, b0[1] + 1.2, 7.5, 2.2);
          ctx.fillStyle = '#c9a24a'; poly([b0[0] - 2.4, b0[1] - 2, b0[0], b0[1] - 7, b0[0] + 2.4, b0[1] - 2]);
          if (pal.plumet) { ctx.fillStyle = pal.plumet; ovale(b0[0] - 1, b0[1] - 17, 2.2, 5.5); ctx.fillStyle = 'rgba(255,255,255,.25)'; ovale(b0[0] - 1.6, b0[1] - 18, 0.9, 3); }
        }
      }
      if (pal.bonnet) {
        // Le bonnet de laine, enfoncé jusqu'aux sourcils.
        const b0 = surTete(0, 0, 4.2); ctx.fillStyle = c('bonnet', -0.15); ovale(b0[0], b0[1], 8.4, 5.6);
        ctx.fillStyle = c('bonnet'); ovale(b0[0] + 0.6, b0[1] - 1, 7.4, 4.6);
        ctx.fillStyle = c('bonnet', -0.25); const r = surTete(0, 0, 1.6); ctx.fillRect(r[0] - 7.6, r[1] - 0.6, 15.2, 1.3);
      }
      if (pal.bandeau) {
        ctx.strokeStyle = c('bandeau'); ctx.lineWidth = 2.6;
        for (let k = 0; k < 16; k++) {
          const a0 = (k / 16) * 6.283, a1 = ((k + 1) / 16) * 6.283, am = (a0 + a1) / 2;
          if (vu(Math.cos(am), Math.sin(am)) < 0) continue;
          const q0 = surTete(Math.cos(a0) * 7.6, Math.sin(a0) * 7.6, 3.4), q1 = surTete(Math.cos(a1) * 7.6, Math.sin(a1) * 7.6, 3.4);
          ligne(q0[0], q0[1], q1[0], q1[1]);
        }
        ctx.strokeStyle = c('bandeau', 0.25); ctx.lineWidth = 0.9;
        for (let k = 0; k < 16; k++) {
          const a0 = (k / 16) * 6.283, a1 = ((k + 1) / 16) * 6.283, am = (a0 + a1) / 2;
          if (vu(Math.cos(am), Math.sin(am)) < 0.3) continue;
          const q0 = surTete(Math.cos(a0) * 7.7, Math.sin(a0) * 7.7, 4.2), q1 = surTete(Math.cos(a1) * 7.7, Math.sin(a1) * 7.7, 4.2);
          ligne(q0[0], q0[1], q1[0], q1[1]);
        }
      }
      if (pal.loup && !pal.cornes) {
        // Les oreilles dressées du crâne de loup, visibles de tous les côtés.
        for (const sd of [-1, 1]) {
          const q0 = surTete(1.5, sd * 2.6, 6.5), q1 = surTete(-1.5, sd * 7, 6), q2 = surTete(0, sd * 5.4, 13);
          ctx.fillStyle = c('masque', teinte(0.3, sd) - 0.05); poly([q0[0], q0[1], q1[0], q1[1], q2[0], q2[1]]);
          ctx.fillStyle = '#5a4438'; const r = mix(mix(q0, q1, 0.5), q2, 0.35); disque(r[0], r[1], 1);
        }
      }
      if (pal.cornes) {
        ctx.strokeStyle = c('cornes'); ctx.lineWidth = pal.loup ? 4.2 : 3.2;
        for (const sd of [-1, 1]) {
          // Le crâne d'aurochs : des cornes qui partent à l'horizontale puis se relèvent ; sinon, des cornes dressées.
          const q0 = surTete(0, sd * 5.5, 5), q1 = pal.loup ? surTete(0, sd * 15, 5) : surTete(0, sd * 12, 9), q2 = pal.loup ? surTete(0.5, sd * 12, 13) : surTete(0, sd * 9.5, 20);
          ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.quadraticCurveTo(q1[0], q1[1], q2[0], q2[1]); ctx.stroke();
        }
      }
    } });
    if (pal.bandeau) {
      // Le nœud du bandeau et ses deux pans, à l'arrière de la tête : visibles de dos et de profil.
      morceaux.push({ tete: true, d: -7 * gy + 0.3, f: () => {
        const n = surTete(-7.4, 0, 3.4), flot = Math.sin(o.tps * 6) * 1.2 + (marche ? 1.5 : 0);
        ctx.fillStyle = c('bandeau'); disque(n[0], n[1], 2.2);
        for (const sd of [-1, 1]) { const q = surTete(-10 - flot, sd * 3.5, -1 - Math.abs(flot) * 0.5); poly([n[0], n[1] - 1.2, n[0], n[1] + 1.2, q[0], q[1] + 1.4, q[0] + sd, q[1] - 1]); }
        ctx.fillStyle = c('bandeau', -0.25); disque(n[0] - 0.6, n[1] + 0.6, 1.1);
      } });
    }

    morceaux.sort((u, v) => u.d - v.d);
    for (const m of morceaux) {
      if (!m.tete) { m.f(); continue; }
      // La tête est un peu plus grosse que nature, comme sur la planche : on l'agrandit autour de son centre.
      ctx.save(); ctx.translate(tete[0], tete[1] + 4); ctx.scale(1.18, 1.18); ctx.translate(-tete[0], -tete[1] - 4); m.f(); ctx.restore();
    }
    if (o.pose === 'etourdi') {
      ctx.fillStyle = '#fff3b0';
      for (let i = 0; i < 3; i++) { const a = o.tps * 5 + i * 2.1; disque(tete[0] + Math.cos(a) * 11, tete[1] - 14 + Math.sin(a) * 3.5, 1.8); }
    }
    ctx.lineJoin = 'miter';
    ctx.restore();
  }

  // La direction du regard à l'écran (non écrasée), qui tourne en douceur d'une image à l'autre.
  function regard(e, fx, fy) {
    let gx = fx + fy, gy = fy - fx;
    const m = Math.hypot(gx, gy);
    if (m < 0.01) { gx = 1; gy = 0; } else { gx /= m; gy /= m; }
    const cible = Math.atan2(gy, gx);
    if (e._ang === undefined) e._ang = cible;
    let d = cible - e._ang; d = Math.atan2(Math.sin(d), Math.cos(d));
    e._ang += Math.abs(d) < 0.05 ? d : d * 0.35;
    return { gx: Math.cos(e._ang), gy: Math.sin(e._ang) };
  }

  function dLoup(sx, sy, o) {
    const PL = o.pal || PAL_LOUP;
    const c = (k, f) => (o.flash ? '#ffffff' : f ? nuance(PL[k], f) : PL[k]);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale((o.miroir ? -1 : 1) * o.s, o.s);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    if (o.pose === 'mort') ctx.rotate(-1.45 * poseChute(o.p)[2] / 1.5 - (o.p < ANIM.chute[1] ? 0.25 : 0));
    else if (o.pose === 'touche') ctx.rotate(-0.25);
    const bas = o.pose === 'prep' ? 4 : 0, et = o.pose === 'frappe' ? 1.2 : 1;
    const pas = o.pose === 'marche' ? Math.sin(pasNet(o.marche * 7)) : o.pose === 'frappe' ? 1 : 0;
    const gueule = o.pose === 'prep' || o.pose === 'frappe';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // Les pattes du fond, plus sombres, puis celles de devant.
    ctx.strokeStyle = c('patte', -0.3); ctx.lineWidth = 3.4;
    ligne(-9, -10 + bas, -11 - pas * 5, -1); ligne(8, -10 + bas, 7 + pas * 5, -1);
    // La queue en panache.
    ctx.fillStyle = c('corps', -0.15);
    poly([-12 * et, -17 + bas, -25 * et, -23 + bas - pas * 2, -28 * et, -19 + bas - pas * 2, -22 * et, -14 + bas]);
    ctx.fillStyle = c('clair'); poly([-25 * et, -23 + bas - pas * 2, -28 * et, -19 + bas - pas * 2, -26 * et, -20 + bas]);
    // Le corps : dos sombre, ventre clair.
    masse([[0, -14 + bas, 15 * et, 7.5], [7 * et, -16 + bas, 7, 6.5]], c('corps'), { plat: !!o.flash, poil: 30, graine: 13 });
    ctx.fillStyle = c('corps', -0.3); poly([-13 * et, -17 + bas, -4, -21.5 + bas, 9 * et, -20 + bas, 4, -18 + bas, -8, -17 + bas]);
    ctx.fillStyle = c('clair', -0.05); poly([-9 * et, -10 + bas, 10 * et, -11 + bas, 6 * et, -7.5 + bas, -6 * et, -7.5 + bas]);
    ctx.fillStyle = c('clair'); ovale(9 * et, -15 + bas, 6.5, 6.5); // le poitrail
    ctx.strokeStyle = c('corps', -0.4); ctx.lineWidth = 0.9;
    for (const x of [-8, -3, 2]) ligne(x * et, -19 + bas, x * et - 1.5, -16 + bas);
    ctx.strokeStyle = c('patte'); ctx.lineWidth = 3.6;
    ligne(-5, -10 + bas, -4 + pas * 5, -1); ligne(11, -10 + bas, 13 - pas * 5, -1);
    // La tête : oreilles dressées, museau, œil jaune, crocs quand il attaque.
    const tx = 16 * et, ty = -20 + bas;
    masse([[tx, ty, 6.2, 6]], c('corps'), { plat: !!o.flash, poil: 8, graine: 14 });
    ctx.fillStyle = c('corps', -0.25); poly([tx - 3, ty - 4, tx - 1.5, ty - 12, tx + 1.5, ty - 5]);
    ctx.fillStyle = c('corps'); poly([tx, ty - 4.5, tx + 2, ty - 12.5, tx + 4.5, ty - 4]);
    ctx.fillStyle = c('clair', -0.2); poly([tx + 1.4, ty - 5, tx + 2.2, ty - 10, tx + 3.4, ty - 5]);
    ctx.fillStyle = c('clair'); poly([tx + 3, ty - 3, tx + 12.5, ty + 1 - (gueule ? 1.5 : 0), tx + 12, ty + 2.5, tx + 3, ty + 4.5]);
    ctx.fillStyle = '#1a1412'; ctx.fillRect(tx + 11, ty - 0.2 - (gueule ? 1.5 : 0), 2, 1.6);
    if (gueule) {
      ctx.fillStyle = '#5a1a14'; poly([tx + 4, ty + 3, tx + 12, ty + 2.5, tx + 10, ty + 7, tx + 4, ty + 5.5]);
      ctx.fillStyle = '#f4efe2'; ctx.fillRect(tx + 9.5, ty + 2.5, 1, 2); ctx.fillRect(tx + 6, ty + 2.8, 1, 1.8);
    }
    if (PL.collier) {
      // Le collier de cuir clouté du chien de guerre.
      ctx.strokeStyle = o.flash ? '#ffffff' : '#3a2418'; ctx.lineWidth = 2.6; ligne(tx - 5, ty - 1, tx - 1, ty + 5.5);
      ctx.fillStyle = o.flash ? '#ffffff' : '#e6dcc4'; for (const u of [0, 0.5, 1]) { const x = tx - 5 + u * 4, y = ty - 1 + u * 6.5; poly([x - 1.5, y - 1, x - 3.8, y - 0.2, x - 1.4, y + 1]); }
    } else {
      // La collerette de longs poils du loup, au cou.
      ctx.fillStyle = c('corps', -0.12); for (const [x, y] of [[-6, -1], [-4, 3], [-2, 6]]) poly([tx + x, ty + y - 2, tx + x - 4, ty + y + 1, tx + x + 1, ty + y + 2]);
    }
    ctx.fillStyle = '#f5c542'; ctx.fillRect(tx + 2.5, ty - 2.6, 2.2, 1.6);
    ctx.fillStyle = '#1a1412'; ctx.fillRect(tx + 3.6, ty - 2.6, 1, 1.6);
    if (o.pose === 'etourdi') { ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 3; i++) { const a = o.tps * 5 + i * 2.1; disque(16 + Math.cos(a) * 9, -33 + Math.sin(a) * 3, 1.6); } }
    ctx.lineJoin = 'miter';
    ctx.restore();
  }

  function dOurs(sx, sy, o) {
    const plat = !!o.flash;
    const c = (k, f) => (o.flash ? '#ffffff' : f ? nuance(PAL_OURS[k], f) : PAL_OURS[k]);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(o.miroir ? -1.18 : 1.18, 1.18); // l'ours des cavernes : un tiers plus gros qu'un ours brun
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    if (o.pose === 'mort') ctx.rotate(-1.35 * Math.min(1, o.p * 1.6));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const pas = o.pose === 'marche' ? Math.sin(pasNet(o.marche * 2.6)) : 0;
    // Une patte : la jambe épaisse qui s'amincit, le pied large, trois griffes sombres et recourbées.
    const patte = (xa, ya, xb, yb, l, f = 0) => {
      // La patte en volume : la cuisse épaisse et poilue, l'avant-bras qui s'amincit, éclairés par le dessus.
      const mx = (xa + xb) / 2, my = (ya + yb) / 2, hh = (yb - ya) / 2;
      masse([[xa + (xb - xa) * 0.25, ya + hh * 0.5, l * 0.6, hh * 0.75], [mx + (xb - mx) * 0.4, my + hh * 0.35, l * 0.46, hh * 0.72]], c('patte', f), { plat, poil: 10, graine: Math.round(xa * 7), reflet: false });
      if (!plat) meches([[xa + (xb - xa) * 0.25, ya + hh * 0.5, l * 0.6, hh * 0.75]], c('patte', f), { pas: 5, haut: 0.1, graine: Math.round(xa) });
      ctx.fillStyle = c('patte', f - 0.12); ovale(xb + 1.5, yb - 2.2, l * 0.6, 3);
      // Les griffes, longues et recourbées, claires au bout pour qu'on les voie sur le sol sombre.
      for (let i = 0; i < 3; i++) {
        const gx = xb + i * 2.7 - 0.8;
        ctx.fillStyle = c('griffe'); poly([gx, yb - 2.8, gx + 4.4, yb - 0.4, gx + 0.6, yb - 0.8]);
        if (!plat) { ctx.fillStyle = '#cdbfa6'; poly([gx + 2.4, yb - 1.4, gx + 4.4, yb - 0.4, gx + 2.6, yb - 0.6]); }
      }
    };
    // Les griffes levées d'une patte avant dressée.
    const main = (x, y) => {
      ctx.fillStyle = c('patte', -0.05); ovale(x, y, 5.5, 4.8);
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = c('griffe'); poly([x + i * 3 - 1.2, y - 3, x + i * 3.6 + 0.8, y - 11, x + i * 3 + 1.4, y - 3]);
        if (!plat) { ctx.fillStyle = '#cdbfa6'; poly([x + i * 3.4 + 0.2, y - 7, x + i * 3.6 + 0.8, y - 11, x + i * 3.4 + 1, y - 7]); }
      }
    };
    // La tête de profil : le crâne large, le front, le museau clair qui s'avance, la truffe, les petites oreilles rondes.
    const tete = (hx, hy, gueule) => {
      for (const [ex, ey] of [[-6, -10], [3, -12]]) { masse([[hx + ex, hy + ey, 4.4, 4.2]], c('corps', ex < 0 ? -0.12 : 0), { plat, poil: 0 }); if (!plat) { ctx.fillStyle = c('sombre'); disque(hx + ex + 0.6, hy + ey + 0.6, 2); } }
      masse([[hx, hy, 12.5, 11], [hx + 6, hy - 3, 8, 7.5]], c('corps'), { plat, poil: 26, graine: 3 });
      masse([[hx + 11, hy + 4.5, 8, 5.6]], c('museau'), { plat, poil: 4, graine: 5, reflet: false });
      ctx.fillStyle = c('sombre'); ovale(hx + 18, hy + 2.6, 2.8, 2.2);
      if (plat) return;
      ctx.fillStyle = '#5a4436'; ctx.fillRect(hx + 17, hy + 1.4, 1.2, 0.8); // le reflet de la truffe
      ctx.strokeStyle = c('sombre'); ctx.lineWidth = 0.9; ligne(hx + 18, hy + 5, hx + 9, hy + 8.5); // la babine
      ctx.fillStyle = c('corps', -0.38); poly([hx + 1, hy - 5.5, hx + 9, hy - 4.6, hx + 8, hy - 3]); // l'arcade
      ctx.fillStyle = c('sombre'); disque(hx + 6, hy - 2.2, 1.6);
      ctx.fillStyle = '#e8a63a'; ctx.fillRect(hx + 6.2, hy - 3, 1, 1);
      ctx.strokeStyle = c('cicatrice'); ctx.lineWidth = 0.9; ligne(hx + 2, hy - 7, hx + 9, hy + 1); ligne(hx + 4.5, hy - 8, hx + 11, hy - 0.5);
      if (gueule) {
        ctx.fillStyle = '#5c1712'; poly([hx + 7, hy + 7.5, hx + 18, hy + 7, hx + 15, hy + 15, hx + 9, hy + 13]);
        ctx.fillStyle = '#a8443a'; ovale(hx + 12, hy + 11.5, 3, 1.6);
        ctx.fillStyle = '#f4efe2'; poly([hx + 15, hy + 7, hx + 16, hy + 11, hx + 17, hy + 7]); poly([hx + 9.5, hy + 7.5, hx + 10.5, hy + 11, hx + 11.5, hy + 7.5]);
        poly([hx + 14, hy + 15, hx + 14.8, hy + 12, hx + 15.6, hy + 14.6]);
      } else { ctx.fillStyle = '#f4efe2'; poly([hx + 14, hy + 7.5, hx + 15, hy + 11, hx + 16, hy + 7.5]); } // le croc qui dépasse
    };
    if (o.debout) {
      // Dressé : deux jambes, le torse haut, le poitrail clair en pointe, les bras levés, la gueule ouverte.
      const lv = -8 * o.p;
      patte(-9, -28, -11, -1, 13, -0.14);
      masse([[-15, -66, 7, 9]], c('patte', -0.1), { plat, poil: 6 }); // l'épaule du fond
      ctx.strokeStyle = c('patte', -0.14); ctx.lineWidth = 13; ligne(-14, -70, -30, -96 + lv); ctx.lineWidth = 16; ligne(-14, -70, -21, -82 + lv / 2); main(-31, -98 + lv);
      const TORSE = [[0, -50, 21, 28], [2, -74, 17, 14], [0, -32, 16, 12]];
      masse(TORSE, c('corps'), { plat, poil: 30, graine: 2 });
      if (!plat) {
        meches(TORSE, c('corps'), { pas: 7.5, haut: 0.06, graine: 5 });
        ctx.save(); ctx.globalAlpha *= 0.85;
        masse([[5, -58, 9.5, 18], [4, -40, 6, 8]], c('clair'), { poil: 16, graine: 8, reflet: false });
        ctx.restore();
      }
      patte(9, -28, 11, -1, 14);
      ctx.strokeStyle = c('patte'); ctx.lineWidth = 14; ligne(14, -70, 33, -92 + lv);
      ctx.lineWidth = 17; ligne(14, -70, 23, -81 + lv / 2);
      if (!plat) { ctx.strokeStyle = c('patte', 0.16); ctx.lineWidth = 2; ligne(17, -76, 30, -92 + lv); }
      masse([[13, -68, 8, 9]], c('corps', 0.04), { plat, poil: 8, graine: 4 }); // l'épaule
      main(34, -94 + lv);
      tete(4, -93, true);
    } else {
      const tt = o.pose === 'charge' || o.pose === 'prepCharge' ? 6 : 0, r = o.pose === 'prepCharge' ? -5 : 0;
      // Les pattes du fond, plus sombres.
      patte(-12 + r, -24, -9 + pas * 7 + r, -1, 12, -0.18);
      patte(16 + r, -24, 14 + pas * 7 + r, -1, 12, -0.18);
      // Le corps : la croupe, le ventre, et la grosse bosse sur les épaules qu'ont les ours.
      const CORPS = [[-15 + r, -31, 21, 19], [3 + r, -32, 28, 20], [13 + r, -42, 16, 14]];
      masse(CORPS, c('corps'), { plat, poil: 40, graine: 1 });
      if (!plat) {
        meches(CORPS, c('corps'), { pas: 7.5, haut: 0.08, graine: 3 });
        // Quelques mèches qui pendent sous le ventre, courtes.
        ctx.strokeStyle = c('corps', -0.42); ctx.lineWidth = 1.4;
        for (let i = 0; i < 7; i++) { const x = -24 + i * 6 + r, y = -13.5 + Math.abs(i - 3) * 0.7; ligne(x, y - 2, x - 1.2, y + 2.4); }
      }
      // Les pattes de devant (de notre côté).
      patte(-22 + r, -26, -24 - pas * 7 + r, -1, 13.5);
      patte(25 + r, -28, 28 - pas * 7 + r, -1, 13.5);
      masse([[24 + r, -33, 8.5, 9]], c('corps', 0.03), { plat, poil: 8, graine: 6 }); // l'épaule
      masse([[-20 + r, -32, 8, 8]], c('corps', -0.02), { plat, poil: 7, graine: 7 }); // la cuisse
      tete(39 + r, -37 + tt, o.gueule);
      if (o.pose === 'frappe') {
        const fx = 44 + 14 * o.p, fy = -44 + 34 * o.p;
        ctx.strokeStyle = c('patte'); ctx.lineWidth = 11; ligne(24, -30, fx, fy); main(fx + 2, fy);
      }
    }
    if (o.pose === 'etourdi') { ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 4; i++) { const a = o.tps * 5 + i * 1.57; disque(38 + Math.cos(a) * 16, -58 + Math.sin(a) * 5, 2.4); } }
    ctx.restore();
  }

  // L'ours en volume, sur le modèle de la marionnette des humains : chaque morceau (croupe, ventre, bosse, tête, pattes)
  // a une place en 3D (a : vers l'avant, b : sur le côté, h : hauteur), tournée selon le regard (gx, gy) puis projetée.
  // Les morceaux se dessinent du plus loin au plus proche : il tourne vraiment, de profil, de face, de dos, de trois quarts.
  // La silhouette de profil reste celle de l'ancien ours (croupe, gros ventre, bosse des épaules, tête basse).
  function dOursVolume(sx, sy, o) {
    const plat = !!o.flash;
    const c = (k, f) => (plat ? '#ffffff' : f ? nuance(PAL_OURS[k], f) : PAL_OURS[k]);
    const gx = o.gx, gy = o.gy, Rx = -gy, Ry = gx;
    const P3 = (a, b, h) => [a * gx + b * Rx, 0.5 * (a * gy + b * Ry) - h];
    const prof = (a, b) => a * gy + b * Ry; // plus c'est grand, plus c'est près de nous
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1.18, 1.18);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    if (o.pose === 'mort') ctx.rotate((gx >= 0 ? -1 : 1) * 1.35 * Math.min(1, o.p * 1.6));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const pas = o.pose === 'marche' || o.pose === 'charge' ? Math.sin(pasNet(o.marche * (o.pose === 'charge' ? 3.4 : 2.6))) : 0;
    const morceaux = [];
    const boule = (a, b, h, r) => { const q = P3(a, b, h); return [q[0], q[1], r, r * 0.93]; };
    // Une patte : la cuisse épaisse, l'avant-bras plus fin, le pied large, trois griffes claires au bout tournées vers l'avant.
    const patte = (a0, b, h0, a1, h1, f) => {
      const ma = (a0 + a1) / 2, mh = (h0 + h1) / 2;
      const E = [boule(a0 + (a1 - a0) * 0.2, b, h0 - (h0 - h1) * 0.25, 8.4), boule(ma + (a1 - ma) * 0.4, b, mh - (mh - h1) * 0.3, 6.6), boule(a1, b, h1 + 4, 6.2)];
      masse(E, c('patte', f), { plat, poil: 10, graine: Math.round(a0 * 7 + b), reflet: false });
      if (!plat) meches(E.slice(0, 1), c('patte', f), { pas: 5, haut: 0.1, graine: Math.round(a0 + b) });
      const pied = P3(a1 + 1.5, b, h1);
      ctx.fillStyle = c('patte', f - 0.12); ovale(pied[0], pied[1] - 1.6, 6.6, 3);
      for (let i = -1; i <= 1; i++) {
        const g0 = P3(a1 + 4, b + i * 2.6, h1 + 0.6), g1 = P3(a1 + 8.5, b + i * 3, h1);
        ctx.fillStyle = c('griffe'); poly([g0[0] - 1.1, g0[1] - 1.2, g0[0] + 1.1, g0[1] - 1.2, g1[0], g1[1]]);
        if (!plat) { ctx.fillStyle = '#cdbfa6'; disque(g1[0], g1[1] - 0.4, 0.8); }
      }
    };
    // Une patte avant dressée, griffes en l'air.
    const bras = (a0, b, h0, a1, b1, h1, f) => {
      const q1 = P3(a1, b1, h1), mi = (u, r) => boule(a0 + (a1 - a0) * u, b + (b1 - b) * u, h0 + (h1 - h0) * u, r);
      // Le bras en volume : une suite de boules de fourrure qui s'amincit vers la patte.
      masse([mi(0, 9), mi(0.3, 8), mi(0.55, 7), mi(0.8, 6.2)], c('patte', f), { plat, poil: 12, graine: Math.round(a0 * 3 + b), reflet: false });
      ctx.fillStyle = c('patte', f - 0.05); ovale(q1[0], q1[1], 5.8, 5);
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = c('griffe'); poly([q1[0] + i * 3 - 1.2, q1[1] - 3, q1[0] + i * 3.6 + 0.8, q1[1] - 11, q1[0] + i * 3 + 1.4, q1[1] - 3]);
        if (!plat) { ctx.fillStyle = '#cdbfa6'; poly([q1[0] + i * 3.4 + 0.2, q1[1] - 7, q1[0] + i * 3.6 + 0.8, q1[1] - 11, q1[0] + i * 3.4 + 1, q1[1] - 7]); }
      }
    };
    // La tête : crâne large, oreilles rondes, museau clair qui s'avance, truffe, yeux et cicatrices sur la face tournée vers nous.
    const tete = (ta, th, gueule) => {
      for (const sd of [-1, 1]) {
        const q = P3(ta - 3, sd * 7, th + 10);
        masse([[q[0], q[1], 4.4, 4.2]], c('corps', prof(0, sd) < 0 ? -0.14 : 0), { plat, poil: 0 });
        if (!plat) { ctx.fillStyle = c('sombre'); disque(q[0], q[1] + 0.6, 2); }
      }
      const crane = boule(ta, 0, th, 12);
      masse([crane, boule(ta - 4, 0, th + 3, 10)], c('corps'), { plat, poil: 24, graine: 3 });
      const nez = [ta + 10, th - 3];
      masse([boule(nez[0], 0, nez[1], 6.8)], c('museau'), { plat, poil: 4, graine: 5, reflet: false });
      if (plat) return;
      const vers = gy > -0.55; // on voit la face
      if (vers || Math.abs(gx) > 0.5) { const t = P3(ta + 16, 0, th - 2.5); ctx.fillStyle = c('sombre'); ovale(t[0], t[1], 3, 2.2); ctx.fillStyle = '#5a4436'; ctx.fillRect(t[0] - 1, t[1] - 1.2, 1.2, 0.8); }
      for (const sd of [-1, 1]) {
        if (prof(0.6, sd * 0.8) < 0.05) continue; // l'œil caché derrière le crâne
        const e = P3(ta + 7, sd * 5, th + 3.5);
        ctx.fillStyle = c('corps', -0.38); poly([e[0] - 3.5, e[1] - 2.8, e[0] + 3.5, e[1] - 2.4, e[0] + 2.5, e[1] - 1]); // l'arcade
        ctx.fillStyle = c('sombre'); disque(e[0], e[1], 1.6);
        ctx.fillStyle = '#e8a63a'; ctx.fillRect(e[0] + 0.2, e[1] - 0.8, 1, 1);
        if (sd > 0) { ctx.strokeStyle = c('cicatrice', -0.2); ctx.lineWidth = 0.8; ligne(e[0] - 3, e[1] - 4.5, e[0] + 2.5, e[1] + 2.5); ligne(e[0] - 0.5, e[1] - 5, e[0] + 4, e[1] + 1); } // les griffures sur l'œil droit
      }
      if (vers) {
        const m = P3(ta + 12, 0, th - 8);
        if (gueule) {
          ctx.fillStyle = '#5c1712'; ovale(m[0], m[1], 6, 4.5);
          ctx.fillStyle = '#a8443a'; ovale(m[0], m[1] + 1, 3, 1.6);
          ctx.fillStyle = '#f4efe2'; for (const dx of [-3.5, 3.5]) { poly([m[0] + dx - 1, m[1] - 4, m[0] + dx, m[1] - 0.5, m[0] + dx + 1, m[1] - 4]); poly([m[0] + dx - 1, m[1] + 4, m[0] + dx, m[1] + 1, m[0] + dx + 1, m[1] + 4]); }
        } else { ctx.fillStyle = '#f4efe2'; for (const sd of [-1, 1]) { const k = P3(ta + 13, sd * 3, th - 6); poly([k[0] - 1, k[1], k[0], k[1] + 3.5, k[0] + 1, k[1]]); } } // les crocs qui dépassent
      }
    };
    if (o.debout) {
      // Dressé sur ses pattes arrière : le torse haut, le poitrail clair, les bras levés, la gueule ouverte.
      const lv = -8 * o.p;
      for (const sd of [-1, 1]) {
        morceaux.push({ d: prof(-2, sd * 9), f: () => patte(-2, sd * 9, 26, 2, 0, prof(0, sd) < 0 ? -0.16 : 0) });
        morceaux.push({ d: prof(4, sd * 15) + 0.5, f: () => bras(1, sd * 12, 74, 8, sd * 20, 98 + lv, prof(0, sd) < 0 ? -0.16 : 0) });
      }
      morceaux.push({ d: 0, f: () => {
        const T = [boule(-3, 0, 30, 17), boule(-1, 0, 50, 19), boule(1, 0, 70, 16)];
        masse(T, c('corps'), { plat, poil: 30, graine: 2 });
        if (!plat) meches(T, c('corps'), { pas: 7.5, haut: 0.06, graine: 5 });
        if (!plat && gy > -0.3) { const q = P3(9, 0, 58); ctx.save(); ctx.globalAlpha *= 0.85; masse([[q[0], q[1], 9 * (0.5 + 0.5 * gy), 16]], c('clair'), { poil: 12, graine: 8, reflet: false }); ctx.restore(); }
      } });
      morceaux.push({ d: prof(6, 0) + 0.1, f: () => tete(6, 90, true) });
    } else {
      const charge = o.pose === 'charge' || o.pose === 'prepCharge', r = o.pose === 'prepCharge' ? -5 : 0, tb = charge ? -6 : 0;
      for (const [a, sd, ph] of [[-17, -1, 1], [-17, 1, -1], [17, -1, -1], [17, 1, 1]]) {
        const sw = pas * 7 * ph, lev = Math.max(0, pas * ph) * 3;
        const frappeIci = o.pose === 'frappe' && a > 0 && prof(0, sd) > 0;
        if (frappeIci) morceaux.push({ d: prof(a, sd * 9) + 1, f: () => bras(17 + r, sd * 9, 30, 40 + 14 * o.p + r, sd * 10, 44 - 34 * o.p, 0) });
        else morceaux.push({ d: prof(a, sd * 9), f: () => patte(a + r, sd * 9, 27, a + r + sw, lev, prof(0, sd) < 0 ? -0.18 : 0) });
      }
      morceaux.push({ d: 0, f: () => {
        const C = [boule(-17 + r, 0, 31, 18), boule(0 + r, 0, 31, 20), boule(14 + r, 0, 37, 17.5), boule(24 + r, 0, 37 + tb * 0.5, 12)];
        masse(C, c('corps'), { plat, poil: 40, graine: 1 });
        if (!plat) {
          meches(C, c('corps'), { pas: 7.5, haut: 0.08, graine: 3 });
          // Quelques mèches qui pendent sous le ventre.
          ctx.strokeStyle = c('corps', -0.42); ctx.lineWidth = 1.4;
          for (let i = 0; i < 6; i++) { const q = P3(-14 + i * 6 + r, 0, 14 - Math.abs(i - 2.5) * 0.6); ligne(q[0], q[1], q[0] - gx * 1.2, q[1] + 3); }
        }
      } });
      morceaux.push({ d: prof(34, 0) * 1.05, f: () => tete(36 + r, 37 + tb, o.gueule) });
    }
    morceaux.sort((u, v) => u.d - v.d);
    for (const m of morceaux) m.f();
    if (o.pose === 'etourdi') { ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 4; i++) { const a = o.tps * 5 + i * 1.57, q = P3(34, 0, 58); disque(q[0] + Math.cos(a) * 16, q[1] + Math.sin(a) * 5, 2.4); } }
    ctx.restore();
  }

  // o : { miroir, marche, pose, p, flash, alpha, tps, s, teinte }. teinte : une seule couleur, pour les silhouettes au loin.
  function dMammouth(sx, sy, o) {
    const PAL = o.elephant ? PAL_ELEPHANT : PAL_MAMMOUTH;
    const c = (k, f) => o.teinte || (o.flash ? '#ffffff' : f ? nuance(PAL[k] || PAL.corps, f) : PAL[k] || PAL.corps);
    // La toison : des masses en volume au contour lisse, avec le poil dessiné dedans.
    const toison = (E, k, f = 0, n = 60, g = 1) => masse(E, c(k, f), { plat: !!(o.teinte || o.flash), poil: n, graine: g });
    const s = o.s || 1;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale((o.miroir ? -1 : 1) * s, s);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    if (o.pose === 'mort') ctx.rotate(-1.3 * Math.min(1, o.p * 1.3));
    else if (o.pose === 'cabre') { ctx.translate(-34, 0); ctx.rotate(-0.3 * Math.min(1, o.p * 1.6)); ctx.translate(34, 0); }
    ctx.lineCap = 'round';
    const pas = o.pose === 'marche' ? Math.sin(pasNet(o.marche * 2.2)) : o.pose === 'charge' ? Math.sin(pasNet(o.marche * 3)) : 0;
    const rec = o.pose === 'prepCharge' ? -8 : 0;
    let tete = 0;
    if (o.pose === 'prepCharge') tete = 9;
    else if (o.pose === 'charge') tete = 7;
    else if (o.pose === 'prepDef') tete = -9 * o.p;
    else if (o.pose === 'frappeDef') tete = -9 + 22 * o.p;
    const levee = o.pose === 'barrit' || o.pose === 'roc' || o.pose === 'cabre';
    // Une patte de mammouth : une colonne de poil, plus large en haut, le pied rond aux ongles clairs.
    const colonne = (xa, xb, k, f) => {
      masse([[(xa + xb) / 2 + rec, -26, 8.5, 15], [xb + rec, -11, 8, 8]], c(k, f), { plat: !!o.flash, poil: 14, graine: Math.round(xa) + 50, reflet: false });
      if (!o.flash) meches([[(xa + xb) / 2 + rec, -26, 8.5, 15], [xb + rec, -11, 8, 8]], c(k, f), { pas: 6, haut: 0.05, graine: Math.round(xa) + 3 });
      ctx.fillStyle = c(k, f - 0.25); ovale(xb + rec, -3.5, 7.5, 2.6);
      if (!o.flash) { ctx.fillStyle = c('ongle'); for (let i = 0; i < 3; i++) disque(xb + rec - 4 + i * 4, -2.6, 1.5); }
    };
    const fourrure = !o.elephant && !o.teinte;
    // La patte d'éléphant : une colonne de peau grise, des rides en travers, les ongles clairs.
    const pilier = (xa, xb, f) => {
      // Une colonne de peau en volume, un peu plus large au genou et au pied, avec deux ou trois plis courbes au genou.
      const mx = (xa + xb) / 2 + rec;
      ctx.fillStyle = c('corps', f); poly([xa + rec - 8, -44, xa + rec + 8, -44, xb + rec + 8, -6, xb + rec - 8, -6]);
      if (!o.flash) { ctx.fillStyle = c('corps', f + 0.1); poly([xa + rec - 8, -44, xa + rec - 3, -44, xb + rec - 3, -6, xb + rec - 8, -6]); ctx.fillStyle = c('corps', f - 0.16); poly([xa + rec + 4, -44, xa + rec + 8, -44, xb + rec + 8, -6, xb + rec + 4, -6]); }
      ctx.fillStyle = c('corps', f - 0.16); ovale(xb + rec, -4, 8.2, 3.2);
      if (o.flash) return;
      ctx.strokeStyle = c('corps', f - 0.28); ctx.lineWidth = 1;
      for (const [y, l] of [[-22, 5], [-19, 4]]) { ctx.beginPath(); ctx.moveTo(mx - l, y); ctx.quadraticCurveTo(mx, y + 2, mx + l, y); ctx.stroke(); }
      ctx.fillStyle = PAL.ivoire2 || '#cfc0a0'; for (let i = 0; i < 3; i++) ovale(xb + rec - 4.5 + i * 4.5, -2.6, 1.8, 1.3);
    };
    if (o.elephant && !o.teinte) { pilier(-30, -33 + pas * 7, -0.28); pilier(26, 29 - pas * 7, -0.28); }
    else if (fourrure) { colonne(-30, -33 + pas * 7, 'corps', -0.3); colonne(26, 29 - pas * 7, 'corps', -0.3); }
    else { ctx.strokeStyle = c('sombre'); ctx.lineWidth = 16; ligne(-30 + rec, -40, -33 + pas * 7 + rec, -4); ligne(26 + rec, -40, 29 - pas * 7 + rec, -4); }
    ctx.strokeStyle = c('sombre'); ctx.lineWidth = o.elephant ? 3 : 4; ligne(-50 + rec, -70, -57 + rec + (o.elephant ? pas * 2 : 0), -48); // la queue
    if (o.elephant) { ctx.strokeStyle = c('sombre', -0.3); ctx.lineWidth = 1; for (let k = -1; k <= 1; k++) ligne(-57 + rec + pas * 2, -49, -57 + k * 1.8 + rec + pas * 2, -43); }
    if (o.elephant) {
      // L'éléphant : peau gris-brun en volume, ridée ; la housse pourpre tombe sur les flancs, frangée d'or, tenue par le harnais.
      const plat = !!(o.flash || o.teinte);
      masse([[-6 + rec, -62, 47, 30]], c('corps'), { plat, poil: 70, graine: 17 }); // la peau, grenue et plissée
      if (!plat) {
        // Les rides : des plis courbes sur la cuisse, l'épaule et le bas du ventre.
        ctx.strokeStyle = c('corps', -0.24); ctx.lineWidth = 1;
        for (const [x, y, r] of [[-38, -58, 9], [-38, -50, 7], [28, -56, 8], [28, -48, 6]]) { ctx.beginPath(); ctx.arc(x + rec, y, r, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
        for (const x of [-26, -14, -2, 10]) { ctx.beginPath(); ctx.moveTo(x + rec, -37); ctx.quadraticCurveTo(x + 4 + rec, -35, x + 8 + rec, -37.5); ctx.stroke(); }
        ctx.strokeStyle = c('corps', 0.12); ctx.lineWidth = 0.8;
        for (const [x, y] of [[-42, -66], [24, -64], [-30, -44], [14, -44]]) ligne(x + rec, y, x + 5 + rec, y + 1);
      }
      // La croupière et le poitrail : sangles de cuir qui tiennent la housse, anneaux de bronze.
      const sangle = (pts, ann) => {
        if (o.teinte) return;
        ctx.strokeStyle = o.flash ? '#ffffff' : PAL.harnais; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(pts[0] + rec, pts[1]); ctx.quadraticCurveTo(pts[2] + rec, pts[3], pts[4] + rec, pts[5]); ctx.stroke();
        if (o.flash) return;
        ctx.strokeStyle = nuance(PAL.harnais, 0.25); ctx.lineWidth = 0.8; ctx.stroke();
        ctx.strokeStyle = PAL.anneau; ctx.lineWidth = 1.6; for (const [x, y] of ann) { ctx.beginPath(); ctx.arc(x + rec, y, 2.6, 0, 6.2832); ctx.stroke(); }
      };
      sangle([-34, -66, -46, -62, -51, -70], [[-46, -64]]);
      sangle([20, -66, 30, -56, 40, -62], [[31, -59]]);
      // La housse : elle épouse le dos, puis pend droite sur le flanc.
      const H = o.flash ? '#ffffff' : o.teinte || PAL.housse, OR = o.flash ? '#ffffff' : o.teinte || PAL.or;
      const dos = []; for (let k = 0; k <= 12; k++) { const x = -32 + k * 4.5, u = (x + 6) / 47; dos.push(x + rec, -62 - 30 * Math.sqrt(Math.max(0, 1 - u * u)) - 1.5); }
      ctx.fillStyle = H; poly([...dos, 22 + rec, -50, -6 + rec, -48, -32 + rec, -50]);
      if (!plat) {
        ctx.fillStyle = nuance(PAL.housse, 0.12); poly([...dos.slice(4, 20), 12 + rec, -80, -18 + rec, -80]); // le dessus, dans la lumière
        ctx.strokeStyle = nuance(PAL.housse, -0.25); ctx.lineWidth = 1; for (const x of [-22, -6, 10]) ligne(x + rec, -78, x + 1 + rec, -54); // les plis
        // La bordure d'or et les palmettes.
        ctx.fillStyle = OR; poly([-32 + rec, -54, -6 + rec, -52, 22 + rec, -54, 22 + rec, -50, -6 + rec, -48, -32 + rec, -50]);
        for (let i = 0; i < 4; i++) {
          const x = -24 + i * 14 + rec, y = -60;
          ctx.fillStyle = OR; poly([x, y + 3, x - 3.2, y - 2.5, x - 1.2, y - 3.5, x, y - 6, x + 1.2, y - 3.5, x + 3.2, y - 2.5]);
          ctx.fillStyle = nuance(PAL.or, -0.3); ctx.fillRect(x - 0.4, y - 3, 0.8, 6);
        }
        // La frange d'or qui pend et bouge au pas.
        ctx.strokeStyle = OR; ctx.lineWidth = 1;
        for (let k = 0; k <= 26; k++) { const x = -32 + k * 2.08 + rec, y0 = -50 + Math.abs(x - rec + 6) * 0.07 - 2 * Math.cos((x - rec + 6) / 30), b = pas * 1.2; ligne(x, y0, x + b, y0 + 4.5); }
      } else { ctx.fillStyle = OR; poly([-32 + rec, -52, 22 + rec, -52, 22 + rec, -48, -32 + rec, -48]); }
    } else {
    toison([[-6 + rec, -62, 48, 31], [12 + rec, -80, 27, 26]], 'corps', 0, 120, 1);
    if (!o.teinte && !o.flash) meches([[-6 + rec, -62, 48, 31], [12 + rec, -80, 27, 26]], c('corps'), { pas: 9, haut: 0.04, graine: 7 });
    // La frange de longs poils qui pend sous le ventre, jusqu'aux genoux.
    // Des mèches effilées, en deux rangs : celles du fond plus sombres, celles de devant plus longues et plus claires.
    const meche = (x, y0, y1, l, k, f, b) => { ctx.fillStyle = c(k, f); poly([x - l, y0, x + l, y0, x + b + 0.6, y1 - 2, x + b, y1]); };
    for (let rang = 0; rang < 2; rang++) for (let i = 0; i < 17; i++) {
      const x = -48 + i * 5.6 + rang * 2.8 + rec, bas = -24 - hasard(i + rang * 40, 4) * 9 + (rang ? 0 : -4), b = -1.5 + (i % 3 === 1 ? pas * 1.5 : 0);
      if (o.teinte) { if (rang) meche(x, -50, bas, 3, 'sombre', 0, b); continue; }
      meche(x, -50, bas, 3.2, 'corps', rang ? -0.16 - hasard(i, 9) * 0.14 : -0.4, b);
      if (rang) { ctx.strokeStyle = c('corps', 0.05); ctx.lineWidth = 0.9; ligne(x - 1, -46, x + b - 0.4, bas - 3); }
    }
    }
    if (o.elephant && !o.teinte) { pilier(-18, -16 - pas * 7, -0.08); pilier(38, 40 + pas * 7, -0.04); }
    else if (fourrure) { colonne(-18, -16 - pas * 7, 'corps', -0.12); colonne(38, 40 + pas * 7, 'corps', -0.08); }
    else { ctx.strokeStyle = c('patte'); ctx.lineWidth = 17; ligne(-18 + rec, -38, -16 - pas * 7 + rec, -4); ligne(38 + rec, -38, 40 + pas * 7 + rec, -4); }
    const hx = 48 + rec, hy = -76 + tete;
    if (o.elephant) masse([[hx, hy, 21, 21], [hx - 3, hy - 17, 11, 10]], c('corps'), { plat: !!(o.flash || o.teinte), poil: 0 });
    else {
      toison([[hx, hy, 21, 21], [hx - 3, hy - 19, 13, 12]], 'corps', 0.02, 40, 2); // le crâne en dôme
      if (!o.teinte && !o.flash) meches([[hx - 3, hy - 4, 19, 19], [hx - 3, hy - 19, 13, 12]], c('corps', 0.02), { pas: 7, haut: 0.02, graine: 9 });
    }
    if (o.elephant) {
      // La grande oreille qui bat.
      const bat = Math.sin(o.tps * 3) * 3;
      // La grande oreille d'éléphant d'Afrique : un éventail arrondi, plus clair dedans, veiné, le bord ourlé.
      const ore = (E) => masse(E, c('corps', -0.06), { plat: !!(o.flash || o.teinte), poil: 0, reflet: false });
      ore([[hx - 18 - bat * 0.6, hy - 2, 14 + bat * 0.3, 19], [hx - 16 - bat * 0.4, hy + 14, 9, 9]]);
      if (!o.flash && !o.teinte) {
        ctx.fillStyle = c('clair', -0.05); ovale(hx - 17 - bat * 0.6, hy, 10 + bat * 0.3, 15);
        ctx.strokeStyle = c('corps', -0.2); ctx.lineWidth = 0.9;
        for (const a of [-0.9, -0.3, 0.3, 0.9]) ligne(hx - 9, hy - 2, hx - 17 - bat * 0.6 - Math.cos(a) * 8, hy + Math.sin(a) * 13);
        ctx.strokeStyle = c('corps', -0.3); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(hx - 18 - bat * 0.6, hy - 2, 14 + bat * 0.3, 19, 0, Math.PI * 0.6, Math.PI * 1.45); ctx.stroke();
      }
    } else if (o.teinte) { ctx.fillStyle = c('sombre'); ovale(hx - 13, hy + 1, 7, 12); }
    else masse([[hx - 13, hy + 2, 6.5, 10]], c('corps', -0.2), { plat: !!o.flash, poil: 10, graine: 13, reflet: false }); // la petite oreille velue
    ctx.strokeStyle = c('ivoire2'); ctx.lineWidth = 6;
    if (!o.elephant) { ctx.beginPath(); ctx.moveTo(hx + 9, hy + 14); ctx.quadraticCurveTo(hx + 24, hy + 62, hx + 58, hy + 36); ctx.stroke(); }
    // La trompe : gris-brun chez le mammouth, ridée d'anneaux.
    const tk = o.elephant ? 'corps' : 'trompe';
    const t0 = [hx + 16, hy + 4], tc = levee ? [hx + 42, hy - 8] : [hx + 30, hy + 22], t1 = levee ? [hx + 30, hy - 44 - Math.sin(o.tps * 9) * 3] : [hx + 20 + pas * 3, hy + 56];
    ctx.strokeStyle = c(tk); ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.quadraticCurveTo(tc[0], tc[1], t1[0], t1[1]); ctx.stroke();
    if (!o.teinte && !o.flash) {
      ctx.strokeStyle = c(tk, -0.3); ctx.lineWidth = 1;
      for (let i = 1; i < 9; i++) {
        const u = i / 9, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u;
        const x = a * t0[0] + b * tc[0] + d * t1[0], y = a * t0[1] + b * tc[1] + d * t1[1];
        const dx = 2 * (1 - u) * (tc[0] - t0[0]) + 2 * u * (t1[0] - tc[0]), dy = 2 * (1 - u) * (tc[1] - t0[1]) + 2 * u * (t1[1] - tc[1]), m = Math.hypot(dx, dy) || 1;
        ligne(x - dy / m * 4.5, y + dx / m * 4.5, x + dy / m * 4.5, y - dx / m * 4.5);
      }
    }
    ctx.strokeStyle = c('ivoire'); ctx.lineWidth = o.elephant ? 5 : 7;
    ctx.beginPath(); ctx.moveTo(hx + 4, hy + 15);
    if (o.elephant) ctx.quadraticCurveTo(hx + 14, hy + 36, hx + 32, hy + 30); else ctx.quadraticCurveTo(hx + 16, hy + 68, hx + 52, hy + 44);
    ctx.stroke();
    if (!o.teinte) {
      ctx.fillStyle = '#17100c'; disque(hx + 8, hy - 5, 2.3);
      ctx.fillStyle = '#f0e2b4'; ctx.fillRect(hx + 8.4, hy - 6.4, 1, 1);
      ctx.strokeStyle = c('corps', -0.35); ctx.lineWidth = 1; ligne(hx + 4, hy - 9, hx + 11, hy - 8.5); // le sourcil froncé
      // La lumière sur la défense.
      ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(hx + 7, hy + 22);
      if (o.elephant) ctx.quadraticCurveTo(hx + 14, hy + 34, hx + 28, hy + 29); else ctx.quadraticCurveTo(hx + 16, hy + 60, hx + 46, hy + 42);
      ctx.stroke();
    }
    if (o.pose === 'etourdi') { ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 5; i++) { const a = o.tps * 5 + i * 1.257; disque(hx + Math.cos(a) * 22, hy - 36 + Math.sin(a) * 6, 2.8); } }
    ctx.restore();
  }

  // Le mammouth et l'éléphant en volume, comme l'ours : le corps, la tête, les quatre pattes, les oreilles, la trompe et les défenses
  // sont placés en 3D (a : vers l'avant, b : sur le côté, h : hauteur), tournés selon le regard, et dessinés du plus loin au plus proche.
  // De profil, la silhouette reste celle d'avant. Les silhouettes au loin (troupeau du décor) gardent l'ancien dessin à plat.
  // o.cavalier(x, y) : dessine le cavalier assis sur le dos (Hannibal), au bon moment dans l'ordre des morceaux.
  function dMammouthVolume(sx, sy, o) {
    const EL = !!o.elephant, PAL = EL ? PAL_ELEPHANT : PAL_MAMMOUTH, plat = !!o.flash;
    const c = (k, f) => (plat ? '#ffffff' : f ? nuance(PAL[k] || PAL.corps, f) : PAL[k] || PAL.corps);
    const gx = o.gx, gy = o.gy, Rx = -gy, Ry = gx;
    const P3 = (a, b, h) => [a * gx + b * Rx, 0.5 * (a * gy + b * Ry) - h];
    const prof = (a, b) => a * gy + b * Ry;
    const boule = (a, b, h, r) => { const q = P3(a, b, h); return [q[0], q[1], r, r * 0.93]; };
    ctx.save();
    ctx.translate(sx, sy);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    const cote = gx >= 0 ? -1 : 1;
    if (o.pose === 'mort') ctx.rotate(cote * 1.3 * Math.min(1, o.p * 1.3));
    else if (o.pose === 'cabre') { const q = P3(-30, 0, 0); ctx.translate(q[0], q[1]); ctx.rotate(cote * 0.3 * Math.min(1, o.p * 1.6)); ctx.translate(-q[0], -q[1]); }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const pas = o.pose === 'marche' ? Math.sin(pasNet(o.marche * 2.2)) : o.pose === 'charge' ? Math.sin(pasNet(o.marche * 3)) : 0;
    const rec = o.pose === 'prepCharge' ? -8 : 0;
    let tete = 0;
    if (o.pose === 'prepCharge') tete = 9; else if (o.pose === 'charge') tete = 7;
    else if (o.pose === 'prepDef') tete = -9 * o.p; else if (o.pose === 'frappeDef') tete = -9 + 22 * o.p;
    const levee = o.pose === 'barrit' || o.pose === 'roc' || o.pose === 'cabre';
    const M = [];
    // Les pattes : colonnes de poil (mammouth) ou de peau grise (éléphant), le pied rond, les ongles clairs tournés vers l'avant.
    for (const [a, sd, ph] of [[-28, -1, 1], [-28, 1, -1], [30, -1, -1], [30, 1, 1]]) {
      const sw = pas * 7 * ph, b = sd * 13, f = prof(0, sd) < 0 ? -0.26 : -0.06;
      M.push({ d: prof(a, b), f: () => {
        const a0 = a + rec, a1 = a + rec + sw;
        const E = [boule(a0, b, 38, 9.5), boule((a0 + a1) / 2, b, 24, 8.6), boule(a1, b, 11, 8.4)];
        masse(E, c('corps', f), { plat, poil: EL ? 0 : 14, graine: Math.round(a + sd * 7) + 50, reflet: false });
        if (!plat && !EL) meches(E, c('corps', f), { pas: 6, haut: 0.05, graine: Math.round(a + sd) + 3 });
        if (!plat && EL) { ctx.strokeStyle = c('corps', f - 0.26); ctx.lineWidth = 1; for (const h of [26, 22]) { const q = P3((a0 + a1) / 2, b, h); ctx.beginPath(); ctx.moveTo(q[0] - 5, q[1]); ctx.quadraticCurveTo(q[0], q[1] + 2, q[0] + 5, q[1]); ctx.stroke(); } }
        const pi = P3(a1, b, 0); ctx.fillStyle = c('corps', f - 0.2); ovale(pi[0], pi[1] - 3, 8.2, 3.2);
        if (!plat) { ctx.fillStyle = EL ? PAL.ivoire2 : c('ongle'); for (let i = -1; i <= 1; i++) { const q = P3(a1 + 6.5, b + i * 3.6, 1.6); ovale(q[0], q[1], 1.7, 1.2); } }
      } });
    }
    // La queue.
    M.push({ d: prof(-50, 0), f: () => {
      const q0 = P3(-48 + rec, 0, 70), q1 = P3(-55 + rec, 0, 46 + (EL ? pas * 2 : 0));
      ctx.strokeStyle = c('sombre'); ctx.lineWidth = EL ? 3 : 4; ligne(q0[0], q0[1], q1[0], q1[1]);
      if (EL && !plat) { ctx.lineWidth = 1; for (let k = -1; k <= 1; k++) ligne(q1[0], q1[1], q1[0] + k * 1.8, q1[1] + 6); }
    } });
    // Le corps.
    const CORPS = EL ? [[-24, 60, 29], [-2, 62, 31], [18, 66, 28]] : [[-24, 58, 29], [-2, 61, 32], [16, 72, 28], [10, 86, 18]];
    M.push({ d: 0, f: () => {
      const E = CORPS.map(([a, h, r]) => boule(a + rec, 0, h, r));
      masse(E, c('corps'), { plat, poil: EL ? 50 : 110, graine: EL ? 17 : 1 });
      if (plat) return;
      if (!EL) {
        meches(E, c('corps'), { pas: 9, haut: 0.04, graine: 7 });
        // La frange de longs poils qui pend sous le ventre, du côté qui nous fait face.
        for (let i = 0; i < 26; i++) {
          const t = (i / 26) * 6.2832, ca = Math.cos(t), sb = Math.sin(t), vis = prof(ca * 0.6, sb);
          if (vis < -0.15) continue;
          const a = -6 + ca * 32 + rec, b = sb * 22, q0 = P3(a, b, 40), bas = 22 + hasard(i, 4) * 8, q1 = P3(a, b, bas), bb = (i % 3 === 1 ? pas * 1.5 : 0) - 1;
          ctx.fillStyle = c('corps', vis > 0.4 ? -0.1 - hasard(i, 9) * 0.14 : -0.36);
          poly([q0[0] - 3.2, q0[1], q0[0] + 3.2, q0[1], q1[0] + bb + 0.6, q1[1] - 2, q1[0] + bb, q1[1]]);
        }
      } else {
        // Les rides du flanc, du côté qui nous fait face.
        ctx.strokeStyle = c('corps', -0.24); ctx.lineWidth = 1;
        const sd = Ry >= 0 ? 1 : -1;
        for (const [a, h, r] of [[-34, 62, 8], [-34, 54, 6], [22, 60, 7], [22, 52, 5]]) { const q = P3(a + rec, sd * 24, h); ctx.beginPath(); ctx.arc(q[0], q[1], r, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
      }
    } });
    if (EL) {
      // La housse pourpre : posée sur le dos, elle tombe sur les deux flancs ; bordure d'or, palmettes, frange qui bouge au pas.
      const H = plat ? '#ffffff' : PAL.housse, OR = plat ? '#ffffff' : PAL.or, haut = (b) => 52 + 40 * Math.sqrt(Math.max(0, 1 - (b / 30) * (b / 30)));
      for (const sd of [-1, 1]) {
        M.push({ d: prof(0, sd * 20) * 0.5 + 0.2, f: () => {
          const pts = [], A = [-30, 22];
          for (let k = 0; k <= 6; k++) { const b = sd * k * 5; pts.push(P3(A[0] + rec, b, haut(b) + 1)); }
          for (let k = 6; k >= 0; k--) { const b = sd * k * 5; pts.push(P3(A[1] + rec, b, haut(b) + 1)); }
          pts.push(P3(A[1] + rec, sd * 30, 48), P3(A[0] + rec, sd * 30, 48));
          // Le dessus et le pan du flanc, sans le recoupement : on trace le contour du pan entier.
          const pan = [P3(A[0] + rec, 0, 93), P3(A[1] + rec, 0, 93), P3(A[1] + rec, sd * 30, 50), P3(A[1] + rec, sd * 30, 46), P3(A[0] + rec, sd * 30, 46), P3(A[0] + rec, sd * 30, 50)];
          const bord = [];
          for (let k = 0; k <= 6; k++) { const b = sd * k * 5; bord.push(P3(A[1] + rec, b, haut(b) + 1)); }
          const vu = prof(0, sd) > -0.05;
          ctx.fillStyle = vu ? H : nuance(PAL.housse, -0.25);
          ctx.beginPath();
          for (let k = 0; k <= 6; k++) { const q = P3(A[0] + rec, sd * k * 5, haut(sd * k * 5) + 1); if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
          { const q = P3(A[0] + rec, sd * 30, 46); ctx.lineTo(q[0], q[1]); }
          { const q = P3(A[1] + rec, sd * 30, 46); ctx.lineTo(q[0], q[1]); }
          for (let k = 6; k >= 0; k--) { const q = P3(A[1] + rec, sd * k * 5, haut(sd * k * 5) + 1); ctx.lineTo(q[0], q[1]); }
          ctx.closePath(); ctx.fill();
          if (plat || !vu) return;
          // Le dessus dans la lumière.
          ctx.fillStyle = nuance(PAL.housse, 0.12);
          ctx.beginPath();
          for (let k = 0; k <= 3; k++) { const q = P3(A[0] + rec, sd * k * 5, haut(sd * k * 5) + 1); if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
          for (let k = 3; k >= 0; k--) { const q = P3(A[1] + rec, sd * k * 5, haut(sd * k * 5) + 1); ctx.lineTo(q[0], q[1]); }
          ctx.closePath(); ctx.fill();
          // La bordure d'or, les palmettes, la frange.
          const g0 = P3(A[0] + rec, sd * 30, 50), g1 = P3(A[1] + rec, sd * 30, 50);
          ctx.strokeStyle = OR; ctx.lineWidth = 3; ligne(g0[0], g0[1], g1[0], g1[1]);
          for (let i = 0; i < 4; i++) {
            const q = P3(A[0] + rec + 7 + i * 13, sd * 29, 60);
            ctx.fillStyle = OR; poly([q[0], q[1] + 3, q[0] - 3.2, q[1] - 2.5, q[0] - 1.2, q[1] - 3.5, q[0], q[1] - 6, q[0] + 1.2, q[1] - 3.5, q[0] + 3.2, q[1] - 2.5]);
          }
          ctx.strokeStyle = OR; ctx.lineWidth = 1;
          for (let k = 0; k <= 24; k++) { const q = P3(A[0] + rec + k * 2.17, sd * 30, 48); ligne(q[0], q[1], q[0] + pas * 1.2, q[1] + 4.5); }
        } });
      }
      if (o.cavalier) M.push({ d: prof(-4, 0) + 0.4, f: () => { const q = P3(-4 + rec, 0, 92); o.cavalier(q[0], q[1]); } });
    }
    // Les oreilles : petites et velues chez le mammouth ; chez l'éléphant, un grand éventail plat de chaque côté de la tête.
    const ha = 46 + rec, hh = 78 - tete;
    for (const sd of [-1, 1]) {
      M.push({ d: prof(ha - 10, sd * 17), f: () => {
        const q = P3(ha - 10, sd * 17, hh + 1), lar = Math.hypot(gx, 0.5 * gy);
        if (!EL) { masse([[q[0], q[1], 4 + 3 * lar, 10]], c('corps', -0.2), { plat, poil: 8, graine: 13, reflet: false }); return; }
        const bat = Math.sin((o.tps || 0) * 3) * 3, rx = 4 + 13 * lar + bat * 0.3;
        masse([[q[0], q[1], rx, 19], [q[0], q[1] + 15, rx * 0.65, 9]], c('corps', -0.06), { plat, poil: 0, reflet: false });
        if (!plat && prof(0, sd) > -0.3) {
          ctx.fillStyle = c('clair', -0.05); ovale(q[0], q[1] + 1, rx * 0.72, 15);
          ctx.strokeStyle = c('corps', -0.2); ctx.lineWidth = 0.9; for (const k of [-0.9, -0.3, 0.3, 0.9]) ligne(q[0], q[1] - 2, q[0] + Math.sin(k) * rx * 0.7, q[1] + Math.cos(k) * 13);
        }
      } });
    }
    // La tête, la trompe, les défenses, les yeux.
    M.push({ d: prof(ha, 0) + 0.3, f: () => {
      const avant = prof(1, 0) >= -0.2;
      const trompe = () => {
        const t0 = P3(ha + 16, 0, hh - 4), tc = levee ? P3(ha + 42, 0, hh + 8) : P3(ha + 30, 0, hh - 22), t1 = levee ? P3(ha + 30, 0, hh + 44 + Math.sin((o.tps || 0) * 9) * 3) : P3(ha + 20 + pas * 3, 0, hh - 56);
        ctx.strokeStyle = c(EL ? 'corps' : 'trompe'); ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.quadraticCurveTo(tc[0], tc[1], t1[0], t1[1]); ctx.stroke();
        if (plat) return;
        ctx.strokeStyle = c(EL ? 'corps' : 'trompe', -0.3); ctx.lineWidth = 1;
        for (let i = 1; i < 9; i++) {
          const u = i / 9, A = (1 - u) * (1 - u), B = 2 * u * (1 - u), D = u * u;
          const x = A * t0[0] + B * tc[0] + D * t1[0], y = A * t0[1] + B * tc[1] + D * t1[1];
          const dx = 2 * (1 - u) * (tc[0] - t0[0]) + 2 * u * (t1[0] - tc[0]), dy = 2 * (1 - u) * (tc[1] - t0[1]) + 2 * u * (t1[1] - tc[1]), m = Math.hypot(dx, dy) || 1;
          ligne(x - dy / m * 4.5, y + dx / m * 4.5, x + dy / m * 4.5, y - dx / m * 4.5);
        }
      };
      const defenses = (devant) => {
        for (const sd of [-1, 1]) {
          if ((prof(0, sd) > 0) !== devant) continue;
          const d0 = P3(ha + 8, sd * 7, hh - 14), dc = EL ? P3(ha + 18, sd * 9, hh - 36) : P3(ha + 22, sd * 12, hh - 68), d1 = EL ? P3(ha + 36, sd * 11, hh - 30) : P3(ha + 56, sd * 16, hh - 44);
          ctx.strokeStyle = c('ivoire'); ctx.lineWidth = EL ? 5 : 7;
          ctx.beginPath(); ctx.moveTo(d0[0], d0[1]); ctx.quadraticCurveTo(dc[0], dc[1], d1[0], d1[1]); ctx.stroke();
          if (!plat) { ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(d0[0], d0[1] - 1.5); ctx.quadraticCurveTo(dc[0], dc[1] - 1.5, d1[0], d1[1] - 1.5); ctx.stroke(); }
        }
      };
      const crane = () => {
        const E = [boule(ha, 0, hh, 21), boule(ha - 3, 0, hh + 17, EL ? 11 : 13)];
        masse(E, c('corps', EL ? 0 : 0.02), { plat, poil: EL ? 0 : 40, graine: 2 });
        if (!plat && !EL) meches([boule(ha - 3, 0, hh + 4, 19), E[1]], c('corps', 0.02), { pas: 7, haut: 0.02, graine: 9 });
        if (plat) return;
        for (const sd of [-1, 1]) {
          if (prof(0.55, sd * 0.85) < 0.05) continue;
          const e = P3(ha + 9, sd * 11, hh + 5);
          ctx.fillStyle = '#17100c'; disque(e[0], e[1], 2.2); ctx.fillStyle = '#f0e2b4'; ctx.fillRect(e[0] + 0.4, e[1] - 1.2, 1, 1);
          ctx.strokeStyle = c('corps', -0.35); ctx.lineWidth = 1; ligne(e[0] - 4, e[1] - 4, e[0] + 3, e[1] - 3.5); // le sourcil froncé
        }
      };
      if (avant) { defenses(false); crane(); trompe(); defenses(true); }
      else { defenses(false); defenses(true); trompe(); crane(); }
    } });
    M.sort((u, v) => u.d - v.d);
    for (const m of M) m.f();
    if (o.pose === 'etourdi') { ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 5; i++) { const a = (o.tps || 0) * 5 + i * 1.257, q = P3(ha, 0, hh + 36); disque(q[0] + Math.cos(a) * 22, q[1] + Math.sin(a) * 6, 2.8); } }
    ctx.restore();
  }

  // Le loup, le molosse et le sanglier en volume, comme l'ours : chaque morceau a sa place en 3D, tournée selon le regard.
  // Les petites bêtes gardent leurs silhouettes de profil (dos sombre, ventre clair, queue en panache ; corps trapu et crinière du sanglier).
  function bete3D(o) {
    const gx = o.gx, gy = o.gy, Rx = -gy, Ry = gx;
    const P3 = (a, b, h) => [a * gx + b * Rx, 0.5 * (a * gy + b * Ry) - h];
    const prof = (a, b) => a * gy + b * Ry;
    const boule = (a, b, h, r) => { const q = P3(a, b, h); return [q[0], q[1], r, r * 0.93]; };
    return { P3, prof, boule };
  }
  function dLoupVolume(sx, sy, o) {
    const PL = o.pal || PAL_LOUP, plat = !!o.flash;
    const c = (k, f) => (plat ? '#ffffff' : f ? nuance(PL[k], f) : PL[k]);
    const { P3, prof, boule } = bete3D(o), gx = o.gx, gy = o.gy;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(o.s, o.s);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    const cote = gx >= 0 ? 1 : -1;
    if (o.pose === 'mort') ctx.rotate(-cote * (1.45 * poseChute(o.p)[2] / 1.5 + (o.p < ANIM.chute[1] ? 0.25 : 0)));
    else if (o.pose === 'touche') ctx.rotate(-cote * 0.25);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const bas = o.pose === 'prep' ? 4 : 0, et = o.pose === 'frappe' ? 1.2 : 1;
    const pas = o.pose === 'marche' ? Math.sin(pasNet(o.marche * 7)) : o.pose === 'frappe' ? 1 : 0;
    const gueule = o.pose === 'prep' || o.pose === 'frappe';
    const M = [];
    // Les pattes : fines, les deux du fond plus sombres.
    for (const [a, sd, ph] of [[-8, -1, 1], [-8, 1, -1], [9, -1, -1], [9, 1, 1]]) {
      M.push({ d: prof(a, sd * 4), f: () => {
        const q0 = P3(a * et, sd * 4, 11 - bas), q1 = P3(a * et + pas * 5 * ph, sd * 4, 0);
        ctx.strokeStyle = c('patte', prof(0, sd) < 0 ? -0.3 : 0); ctx.lineWidth = 3.5; ligne(q0[0], q0[1], q1[0], q1[1]);
      } });
    }
    // La queue en panache.
    M.push({ d: prof(-14, 0), f: () => {
      const q0 = P3(-12 * et, 0, 17 - bas), q1 = P3(-25 * et, 0, 22 - bas + pas * 2), q2 = P3(-28 * et, 0, 18 - bas + pas * 2);
      ctx.fillStyle = c('corps', -0.15); poly([q0[0], q0[1] - 2.5, q1[0], q1[1] - 1.5, q2[0], q2[1], q0[0], q0[1] + 2.5]);
      ctx.fillStyle = c('clair'); disque((q1[0] + q2[0]) / 2, (q1[1] + q2[1]) / 2, 1.8);
    } });
    if (o.cavalier) M.push({ d: -0.6, f: () => {
      // Assis : tout ce qui descend sous le dos du loup est caché (de face ou de dos, ses jambes ne pendent pas sous la bête).
      const q = P3(-2, 0, 21 - bas);
      ctx.save(); ctx.beginPath(); ctx.rect(-300, -600, 600, 600 + q[1] + 3); ctx.clip();
      o.cavalier(q[0], q[1]);
      ctx.restore();
    } });
    // Le corps : dos sombre, ventre et poitrail clairs.
    M.push({ d: 0, f: () => {
      const E = [boule(-8 * et, 0, 14 - bas, 7), boule(0, 0, 14 - bas, 7.4), boule(8 * et, 0, 16 - bas, 7.2)];
      masse(E, c('corps'), { plat, poil: 26, graine: 13 });
      if (plat) return;
      // La selle sombre du dos.
      ctx.save(); ctx.globalAlpha *= 0.7; masse([boule(-2 * et, 0, 19 - bas, 5.5), boule(5 * et, 0, 20 - bas, 5)], c('corps', -0.3), { poil: 6, graine: 4, reflet: false }); ctx.restore();
      // Le ventre clair, vu de côté.
      const v0 = P3(-8 * et, 0, 9 - bas), v1 = P3(10 * et, 0, 9 - bas);
      ctx.strokeStyle = c('clair', -0.05); ctx.lineWidth = 3; ligne(v0[0], v0[1], v1[0], v1[1]);
      if (prof(1, 0) > -0.4) masse([boule(11 * et, 0, 15 - bas, 5.4)], c('clair'), { poil: 4, graine: 6, reflet: false }); // le poitrail
    } });
    // La tête : oreilles dressées, museau clair, yeux jaunes, crocs quand il attaque ; collier clouté du molosse.
    M.push({ d: prof(16, 0) + 0.2, f: () => {
      const ta = 16 * et, th = 20 - bas, avant = prof(1, 0) > -0.2;
      const oreilles = () => { for (const sd of [-1, 1]) { const b0 = P3(ta - 1, sd * 3.6, th + 3), b1 = P3(ta + 1, sd * 3.8, th + 11); ctx.fillStyle = c('corps', prof(0, sd) < 0 ? -0.4 : -0.25); poly([b0[0] - 2.8, b0[1], b1[0], b1[1], b0[0] + 2.8, b0[1]]); if (!plat) { ctx.fillStyle = c('clair', -0.2); poly([b0[0] - 1, b0[1] - 0.5, b1[0], b1[1] + 2.5, b0[0] + 1, b0[1] - 0.5]); } } };
      const museau = () => {
        const m0 = P3(ta + 3, 0, th - 1), m1 = P3(ta + 12, 0, th - 2.5 - (gueule ? 1.5 : 0));
        ctx.strokeStyle = c('clair'); ctx.lineWidth = 5.5; ligne(m0[0], m0[1], m1[0], m1[1]);
        ctx.fillStyle = '#1a1412'; disque(m1[0], m1[1] - 0.6, 1.4);
        if (gueule && avant && !plat) { const g = P3(ta + 8, 0, th - 6); ctx.fillStyle = '#5a1a14'; ovale(g[0], g[1], 3.4, 2); ctx.fillStyle = '#f4efe2'; ctx.fillRect(g[0] - 2, g[1] - 2, 1, 2); ctx.fillRect(g[0] + 1, g[1] - 2, 1, 2); }
      };
      if (!avant) { museau(); }
      masse([boule(ta, 0, th, 6.2)], c('corps'), { plat, poil: 8, graine: 14 });
      oreilles();
      if (avant) museau();
      if (!plat) for (const sd of [-1, 1]) { if (prof(0.6, sd * 0.8) < 0.05) continue; const e = P3(ta + 3.5, sd * 3, th + 1.5); ctx.fillStyle = '#f5c542'; ctx.fillRect(e[0] - 1.1, e[1] - 0.8, 2.2, 1.6); ctx.fillStyle = '#1a1412'; ctx.fillRect(e[0], e[1] - 0.8, 1, 1.6); }
      if (PL.collier) {
        const q = P3(ta - 4, 0, th - 3);
        ctx.strokeStyle = plat ? '#ffffff' : '#3a2418'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(q[0], q[1], 0.6 + 4 * Math.abs(gy), 4.5, 0, 0.1, 3.04); ctx.stroke(); // le collier : on n'en voit que la moitié de devant
        if (!plat) { ctx.fillStyle = '#e6dcc4'; for (const k of [-1, 0, 1]) disque(q[0] + k * 2.4 * Math.abs(gy), q[1] + 4.2 - Math.abs(k) * 1.2, 0.9); }
      }
    } });
    M.sort((u, v) => u.d - v.d);
    for (const m of M) m.f();
    if (o.pose === 'etourdi') { ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 3; i++) { const a = o.tps * 5 + i * 2.1, q = P3(16, 0, 33); disque(q[0] + Math.cos(a) * 9, q[1] + Math.sin(a) * 3, 1.6); } }
    ctx.restore();
  }
  function dSanglierVolume(sx, sy, o) {
    const plat = !!o.flash;
    const c = (k, f) => (plat ? '#ffffff' : f ? nuance(PAL_SANGLIER[k], f) : PAL_SANGLIER[k]);
    const { P3, prof, boule } = bete3D(o), gx = o.gx;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(1.2, 1.2);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    const cote = gx >= 0 ? 1 : -1;
    if (o.pose === 'mort') ctx.rotate(-cote * 1.4 * Math.min(1, o.p * 1.6));
    else if (o.pose === 'touche') ctx.rotate(-cote * 0.2);
    ctx.lineCap = 'round';
    const pas = o.pose === 'marche' ? Math.sin(pasNet(o.marche * 6)) : o.pose === 'frappe' ? 1 : 0;
    const bas = o.pose === 'prep' ? 3 : 0, av = o.pose === 'frappe' ? 3 : o.pose === 'prep' ? -2 : 0;
    const M = [];
    for (const [a, sd, ph] of [[-7, -1, 1], [-7, 1, -1], [9, -1, -1], [9, 1, 1]]) {
      M.push({ d: prof(a, sd * 5), f: () => { const q0 = P3(a + av * 0.5, sd * 5, 8), q1 = P3(a + pas * 3 * ph, sd * 5, 0); ctx.strokeStyle = c('patte', prof(0, sd) < 0 ? -0.3 : 0); ctx.lineWidth = 4.2; ligne(q0[0], q0[1], q1[0], q1[1]); } });
    }
    M.push({ d: prof(-16, 0), f: () => { const q0 = P3(-15 + av, 0, 15 - bas), q1 = P3(-19 + av, 0, 12 - bas); ctx.strokeStyle = c('sombre'); ctx.lineWidth = 1.2; ligne(q0[0], q0[1], q1[0], q1[1]); } });
    // Le corps trapu, le garrot haut, la crinière sombre le long de l'échine, le ventre plus clair.
    M.push({ d: 0, f: () => {
      const E = [boule(-5 + av, 0, 13 - bas, 9), boule(4 + av, 0, 14 - bas, 9.5), boule(8 + av, 0, 17 - bas, 7)];
      masse(E, c('corps'), { plat, poil: 34, graine: 11 });
      if (plat) return;
      ctx.fillStyle = c('sombre');
      for (let k = 0; k < 7; k++) { const a = -11 + k * 3.6 + av, q = P3(a, 0, 21 - bas + (k > 2 ? 1 : 0)), t = P3(a + 1.4, 0, 26 - bas + (k > 2 && k < 6 ? 1.5 : 0)); poly([q[0] - 1.6, q[1] + 1, t[0], t[1], q[0] + 1.6, q[1] + 1]); }
      const v0 = P3(-8 + av, 0, 7 - bas), v1 = P3(10 + av, 0, 7 - bas); ctx.strokeStyle = c('clair', -0.1); ctx.lineWidth = 3; ligne(v0[0], v0[1], v1[0], v1[1]);
    } });
    // La tête basse en coin, les oreilles, le groin rose, les défenses recourbées, l'œil.
    M.push({ d: prof(15, 0) + 0.2, f: () => {
      const ta = 15 + av, th = 12 - bas + (o.pose === 'frappe' ? -2 : 0), avant = prof(1, 0) > -0.2;
      const groin = () => {
        const g = P3(ta + 9, 0, th - 2), g0 = P3(ta + 2, 0, th);
        ctx.strokeStyle = c('corps', -0.1); ctx.lineWidth = 6; ligne(g0[0], g0[1], g[0], g[1]);
        ctx.fillStyle = c('groin'); ovale(g[0], g[1], 2.2, 2.6);
        if (!plat) { ctx.fillStyle = '#2a1c14'; ctx.fillRect(g[0] - 0.8, g[1] - 0.6, 0.9, 1); ctx.fillRect(g[0] + 0.4, g[1] - 0.6, 0.9, 1); }
        for (const sd of [-1, 1]) { const d0 = P3(ta + 6, sd * 2.4, th - 4), d1 = P3(ta + 8, sd * 3.4, th + 1); ctx.strokeStyle = c('defense'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(d0[0], d0[1]); ctx.quadraticCurveTo(d1[0] + 1, d0[1], d1[0], d1[1]); ctx.stroke(); }
      };
      if (!avant) groin();
      masse([boule(ta, 0, th, 6)], c('corps', -0.1), { plat, poil: 6, graine: 12 });
      for (const sd of [-1, 1]) { const b0 = P3(ta - 2, sd * 3.4, th + 4), b1 = P3(ta - 3, sd * 3.8, th + 10); ctx.fillStyle = c('sombre'); poly([b0[0] - 2, b0[1], b1[0], b1[1], b0[0] + 2, b0[1]]); }
      if (avant) groin();
      if (!plat) for (const sd of [-1, 1]) { if (prof(0.6, sd * 0.8) < 0.05) continue; const e = P3(ta + 3, sd * 3, th + 2); ctx.fillStyle = '#2a1c14'; ctx.fillRect(e[0] - 0.8, e[1] - 0.7, 1.6, 1.4); }
    } });
    M.sort((u, v) => u.d - v.d);
    for (const m of M) m.f();
    if (o.pose === 'etourdi') { ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 3; i++) { const a = o.tps * 5 + i * 2.1, q = P3(14, 0, 30); disque(q[0] + Math.cos(a) * 8, q[1] + Math.sin(a) * 3, 1.6); } }
    ctx.restore();
  }

  // Le corbeau en volume : le corps fuselé, la queue en losange, la tête au gros bec et les deux ailes sont placés en 3D,
  // tournés selon le regard. Les ailes battent vraiment de haut en bas, les rémiges écartées en doigts au bout.
  function dCorbeauVolume(sx, sy, o) {
    const { P3, prof } = bete3D(o), fl = !!o.flash;
    const n = fl ? '#ffffff' : '#16151c', n2 = fl ? '#ffffff' : '#262535', lu = fl ? '#ffffff' : '#46506e', bec = fl ? '#ffffff' : '#55555c';
    ctx.save(); ctx.translate(sx, sy); ctx.scale(1.45, 1.45);
    if (o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    const mort = o.pose === 'mort', bat = mort ? 0.2 : Math.sin(o.tps * (o.pose === 'frappe' ? 30 : 16) + o.marche);
    const vol = mort ? Math.min(30, o.p * 40) : 0;
    ctx.translate(0, vol + (mort ? 0 : Math.sin(o.tps * 3 + o.marche) * 2));
    // Le tangage : il pique bec en avant pour frapper, se cabre pour prendre son élan, tombe en vrille quand il meurt.
    const tg = o.pose === 'frappe' ? 0.5 : o.pose === 'prep' ? -0.3 : mort ? 1.1 : 0;
    const Q = (a, b, h) => P3(a, b, 30 + h - a * tg);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const M = [];
    // Une aile : la forme dessinée à plat (s : le long de l'envergure, c : vers l'arrière), puis levée de l'angle du battement.
    for (const sd of [-1, 1]) {
      const ang = (sd > 0 ? 1 : 1) * (0.25 + bat * 0.85), L = 15.5, W = 6.5;
      const A = (s0, c) => Q(1 - c, sd * (1.6 + s0 * Math.cos(ang)), s0 * Math.sin(ang));
      M.push({ d: prof(-1, sd * 7) + 0.1, f: () => {
        const pts = [A(0, -1.2), A(L * 0.5, -2), A(L * 0.86, -1.2)];
        for (let k = 0; k < 5; k++) { pts.push(A(L - k * 1.1, k * 1.5)); pts.push(A(L - k * 1.1 - 2.4, k * 1.5 + 0.7)); }
        for (let m = 0; m <= 4; m++) pts.push(A(L * 0.62 - m * L * 0.15, W - (m % 2) * 1.1));
        pts.push(A(0, W * 0.75));
        const devant = prof(0, sd) > 0;
        ctx.fillStyle = devant ? n : n2; poly(pts.flat());
        if (fl) return;
        // Les couvertures bleutées sur le dessus de l'aile, et les traits des rémiges.
        const dessus = Math.sin(ang) * 1 + 0.2 > 0;
        ctx.fillStyle = devant && dessus ? lu : n; poly([...A(0, -1), ...A(L * 0.48, -1.6), ...A(L * 0.44, W * 0.5), ...A(0, W * 0.55)]);
        ctx.strokeStyle = devant ? n2 : n; ctx.lineWidth = 0.6;
        for (let k = 0; k < 5; k++) { const a = A(L - k * 1.1 - 0.4, k * 1.5 + 0.2), b = A(L * 0.55 - k * 0.6, k * 0.9 + 1.4); ligne(a[0], a[1], b[0], b[1]); }
      } });
    }
    // La queue en losange, en éventail.
    M.push({ d: prof(-12, 0), f: () => {
      ctx.fillStyle = n; poly([...Q(-7, -2, 0), ...Q(-14, -4, 0.4), ...Q(-18.5, 0, 0), ...Q(-14, 4, 0.4), ...Q(-7, 2, 0)]);
      if (!fl) { ctx.strokeStyle = n2; ctx.lineWidth = 0.6; for (const b of [-2.4, 0, 2.4]) { const a = Q(-8, b * 0.4, 0.2), c = Q(-17, b, 0.2); ligne(a[0], a[1], c[0], c[1]); } }
    } });
    // Le corps fuselé : une suite de boules, le reflet bleuté sur le dos, le ventre plus sombre ; les pattes repliées ou les serres en avant.
    M.push({ d: 0, f: () => {
      const E = [[-5, 3.4], [-1.5, 4.2], [2.5, 4.4], [5.5, 3.8]].map(([a, r]) => { const q = Q(a, 0, 0); return [q[0], q[1], r * (0.55 + 0.45 * Math.hypot(o.gx, 0.5 * o.gy) + 0.25 * Math.abs(o.gy)), r]; });
      masse(E, n, { plat: fl, poil: 0, reflet: false });
      if (!fl) { ctx.strokeStyle = lu; ctx.lineWidth = 1.6; const a = Q(-4, 0, 3.2), b = Q(3, 0, 3.6); ligne(a[0], a[1], b[0], b[1]); }
      ctx.strokeStyle = fl ? '#ffffff' : '#2a2a30'; ctx.lineWidth = 0.9;
      for (const sd of [-1, 1]) {
        const h0 = Q(0.5, sd * 1.2, -3.4);
        if (o.pose === 'frappe') { const h1 = Q(6, sd * 1.6, -7.5); ligne(h0[0], h0[1], h1[0], h1[1]); const g1 = Q(7.6, sd * 1.6, -8), g2 = Q(6.6, sd * 2.6, -8.6); ligne(h1[0], h1[1], g1[0], g1[1]); ligne(h1[0], h1[1], g2[0], g2[1]); }
        else { const h1 = Q(-4, sd * 1.4, -4.8); ligne(h0[0], h0[1], h1[0], h1[1]); }
      }
    } });
    // La tête, la gorge hérissée, le gros bec gris, les yeux.
    M.push({ d: prof(9, 0) + 0.2, f: () => {
      const avant = prof(1, 0) > -0.2;
      const lebec = () => {
        const b0 = Q(10.5, 0, 3), b1 = Q(17.5, 0, 1 - (o.pose === 'frappe' ? 0.6 : 0));
        ctx.strokeStyle = bec; ctx.lineWidth = 3; ligne(b0[0], b0[1], (b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2);
        ctx.lineWidth = 1.6; ligne((b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, b1[0], b1[1]);
        if (!fl) { const r = Q(12, 0, 4); ctx.fillStyle = '#8a8a92'; ctx.fillRect(r[0] - 1, r[1] - 0.4, 2, 0.7); }
      };
      if (!avant) lebec();
      const t = Q(8.4, 0, 2.6); ctx.fillStyle = n; disque(t[0], t[1], 3.7);
      const g = Q(9, 0, -0.6); ctx.fillStyle = n; poly([g[0] - 2.2, g[1] - 1.5, g[0] - 1, g[1] + 2.4, g[0], g[1] + 0.6, g[0] + 1, g[1] + 2.2, g[0] + 2.2, g[1] - 1.5]); // les plumes de la gorge
      if (!fl) { const r = Q(7.6, 0, 4.6); ctx.fillStyle = lu; ovale(r[0], r[1], 2, 0.8); }
      if (avant) lebec();
      if (!fl) for (const sd of [-1, 1]) { if (prof(0.5, sd * 0.86) < 0.05) continue; const e = Q(9.6, sd * 2.2, 3.4); ctx.fillStyle = '#0a0a0c'; disque(e[0], e[1], 0.95); ctx.fillStyle = '#d8dce6'; ctx.fillRect(e[0], e[1] - 0.5, 0.7, 0.7); }
    } });
    M.sort((u, v) => u.d - v.d);
    for (const m of M) m.f();
    ctx.restore();
  }

  const orient = (fx, fy, e) => {
    const dsx = fx + fy, dsy = (fy - fx) * 0.5;
    if (dsx < -0.08) e._m = true; else if (dsx > 0.08) e._m = false;
    return { miroir: !!e._m, dos: dsy < -0.05 };
  };

  // Le Mastodonte du colonel Bretzel : une caisse d'acier sur chenilles, le canon devant, la croix noire sur le flanc,
  // la trappe ouverte où dépasse le colonel. Dessiné en volume, tourné selon son cap.
  // Le camion de la Voie sacrée (1916) : capot et cabine ouverte devant, plateau bâché derrière, roues pleines à rayons.
  // Il tremble un peu quand il roule ; il rougit quand on le frappe.
  // Les convois des autres âges (audit Mistral, 21 déc.) : la mule aux vivres de la Trébie, le canon du roi à Marignan.
  function dBete(M, tps, o) {
    const cx = M.fx || 1, cy = M.fy || 0, nx = -cy, ny = cx;
    const pt = (a, b, z) => proj(M.x + cx * a + nx * b, M.y + cy * a + ny * b, z);
    const face = (pts, col) => { ctx.fillStyle = col; poly(pts.flatMap((q) => pt(q[0], q[1], q[2]))); };
    const vu = (ux, uy) => uy - ux > 0;
    const boite = (a0, a1, b0, b1, z0, z1, cH, cC, cB) => {
      const fc = [[[[a0, b1, z0], [a1, b1, z0], [a1, b1, z1], [a0, b1, z1]], nx, ny, cC], [[[a0, b0, z0], [a1, b0, z0], [a1, b0, z1], [a0, b0, z1]], -nx, -ny, cC],
        [[[a1, b0, z0], [a1, b1, z0], [a1, b1, z1], [a1, b0, z1]], cx, cy, cB], [[[a0, b0, z0], [a0, b1, z0], [a0, b1, z1], [a0, b0, z1]], -cx, -cy, cB]];
      for (const [pts, ux, uy, col] of fc) if (vu(ux, uy)) face(pts, col);
      if (cH) face([[a0, b0, z1], [a1, b0, z1], [a1, b1, z1], [a0, b1, z1]], cH);
    };
    const r = M.touche > 0 ? 60 : 0, c = (a, b, d) => 'rgb(' + Math.min(255, a + r) + ',' + b + ',' + d + ')';
    const pas = M.arret ? 0 : Math.sin((M.marche || 0) * 5);
    return { pt, face, boite, c, pas, vu, cx, cy, nx, ny };
  }
  // Une bête de trait vue en volume : quatre pattes qui marchent, le corps, le cou, la tête, les oreilles, la queue.
  function dAnimal(B, a0, col, ech) {
    const { boite, c, pas } = B, [h, cC, cB] = col, k = ech;
    for (const [a, b, s] of [[0.35, -0.13, 1], [0.35, 0.13, -1], [-0.4, -0.13, -1], [-0.4, 0.13, 1]]) {
      const d = pas * s * 0.08 * k;
      boite(a0 + (a + d) * k - 0.05 * k, a0 + (a + d) * k + 0.05 * k, b * k - 0.05 * k, b * k + 0.05 * k, 0, 0.55 * k, c(...cB), c(...cB), c(...cB));
    }
    boite(a0 - 0.55 * k, a0 + 0.5 * k, -0.2 * k, 0.2 * k, 0.5 * k, 0.92 * k, c(...h), c(...cC), c(...cB));
    boite(a0 + 0.42 * k, a0 + 0.68 * k, -0.11 * k, 0.11 * k, 0.78 * k, 1.18 * k, c(...h), c(...cC), c(...cB));
    boite(a0 + 0.6 * k, a0 + 0.95 * k, -0.1 * k, 0.1 * k, 0.95 * k, 1.18 * k, c(...h), c(...cC), c(...cB));
    boite(a0 + 0.55 * k, a0 + 0.62 * k, -0.09 * k, -0.04 * k, 1.18 * k, 1.42 * k, c(...cC), c(...cC), c(...cB));
    boite(a0 + 0.55 * k, a0 + 0.62 * k, 0.04 * k, 0.09 * k, 1.18 * k, 1.42 * k, c(...cC), c(...cC), c(...cB));
    boite(a0 - 0.62 * k, a0 - 0.55 * k, -0.03 * k, 0.03 * k, 0.45 * k, 0.85 * k, '#2a1e14', '#2a1e14', '#2a1e14');
  }
  function dMule(M, tps) {
    const B = dBete(M, tps), { pt, boite, c } = B;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.28)'; poly([pt(-0.8, -0.4, 0), pt(1.0, -0.4, 0), pt(1.0, 0.4, 0), pt(-0.8, 0.4, 0)].flat());
    dAnimal(B, 0, [[128, 100, 76], [104, 80, 60], [86, 66, 50]], 1);
    // Le bât : deux sacs de toile de part et d'autre, des pains ronds sur le dessus.
    for (const sb of [-1, 1]) boite(-0.42, 0.22, sb > 0 ? 0.2 : -0.42, sb > 0 ? 0.42 : -0.2, 0.52, 0.92, c(206, 190, 150), c(180, 164, 126), c(164, 148, 112));
    boite(-0.45, 0.25, -0.24, 0.24, 0.92, 0.98, c(120, 78, 44), c(96, 62, 34), c(96, 62, 34));
    for (const a of [-0.3, 0.0]) { const q = pt(a, 0, 1.06); ctx.fillStyle = M.touche > 0 ? '#e09a6a' : '#c8894a'; ovale(q[0], q[1], 5, 3.2); ctx.fillStyle = '#e8b878'; ovale(q[0] - 1, q[1] - 1, 3, 1.6); }
    ctx.restore();
  }
  function dCanonRoi(M, tps) {
    const B = dBete(M, tps), { pt, boite, c, vu, nx, ny } = B;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.28)'; poly([pt(-1.3, -0.55, 0), pt(2.2, -0.55, 0), pt(2.2, 0.55, 0), pt(-1.3, 0.55, 0)].flat());
    const roue = (a, b) => { const q = pt(a, b, 0.42); ctx.fillStyle = '#3a2618'; disque(q[0], q[1], 11); ctx.fillStyle = '#6a4a2c'; disque(q[0], q[1], 8.5); ctx.strokeStyle = '#3a2618'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) { const t = i * 1.047 + (M.marche || 0) * 2; ligne(q[0], q[1], q[0] + Math.cos(t) * 8, q[1] + Math.sin(t) * 8); } ctx.fillStyle = '#2a1c12'; disque(q[0], q[1], 2.4); };
    const loin = vu(nx, ny) ? -1 : 1;
    roue(-0.35, loin * 0.5);
    // L'affût de bois, la flèche qui traîne au sol, le fût de bronze.
    boite(-1.25, 0.15, -0.3, 0.3, 0.3, 0.55, c(120, 84, 52), c(98, 68, 42), c(84, 58, 36));
    boite(-0.75, 0.8, -0.13, 0.13, 0.62, 0.88, c(200, 152, 76), c(170, 124, 58), c(150, 108, 50));
    boite(0.8, 0.95, -0.16, 0.16, 0.6, 0.9, c(180, 136, 66), c(150, 112, 52), c(130, 96, 44));
    { const q = pt(0.96, 0, 0.75); ctx.fillStyle = '#1a1410'; disque(q[0], q[1], 3); }
    roue(-0.35, -loin * 0.5);
    // Le cheval de trait qui le tire, attelé par deux brancards.
    for (const sb of [-0.2, 0.2]) boite(0.15, 1.3, sb - 0.03, sb + 0.03, 0.62, 0.68, '#4a3220', '#4a3220', '#4a3220');
    dAnimal(B, 1.75, [[92, 76, 64], [72, 58, 48], [58, 46, 38]], 1.12);
    ctx.restore();
  }
  function dCamion(M, tps) {
    if (M.def && M.def.vehicule === 'mule') return dMule(M, tps);
    if (M.def && M.def.vehicule === 'canon') return dCanonRoi(M, tps);
    const cx = M.fx || 1, cy = M.fy || 0, nx = -cy, ny = cx;
    const sec = M.arret ? 0 : Math.sin(tps * 30) * 0.015;
    const pt = (a, b, z) => proj(M.x + cx * a + nx * b, M.y + cy * a + ny * b, z + sec);
    const face = (pts, col) => { ctx.fillStyle = col; poly(pts.flatMap((q) => pt(q[0], q[1], q[2]))); };
    const vu = (ux, uy) => uy - ux > 0;
    const boite = (a0, a1, b0, b1, z0, z1, cH, cC, cB) => {
      const fc = [[[[a0, b1, z0], [a1, b1, z0], [a1, b1, z1], [a0, b1, z1]], nx, ny, cC], [[[a0, b0, z0], [a1, b0, z0], [a1, b0, z1], [a0, b0, z1]], -nx, -ny, cC],
        [[[a1, b0, z0], [a1, b1, z0], [a1, b1, z1], [a1, b0, z1]], cx, cy, cB], [[[a0, b0, z0], [a0, b1, z0], [a0, b1, z1], [a0, b0, z1]], -cx, -cy, cB]];
      for (const [pts, ux, uy, col] of fc) if (vu(ux, uy)) face(pts, col);
      if (cH) face([[a0, b0, z1], [a1, b0, z1], [a1, b1, z1], [a0, b1, z1]], cH);
    };
    const r = M.touche > 0 ? 50 : 0, c = (a, b, d) => 'rgb(' + Math.min(255, a + r) + ',' + b + ',' + d + ')';
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; poly([pt(-1.5, -0.75, 0), pt(1.4, -0.75, 0), pt(1.4, 0.75, 0), pt(-1.5, 0.75, 0)].flat());
    const roue = (a, b) => { const q = pt(a, b, 0.32); ctx.fillStyle = '#1e1c1a'; disque(q[0], q[1], 7.5); ctx.fillStyle = '#5a564c'; disque(q[0], q[1], 4); ctx.fillStyle = '#2a2824'; disque(q[0], q[1], 1.6); };
    const loin = vu(nx, ny) ? -1 : 1;
    roue(-0.9, loin * 0.62); roue(0.85, loin * 0.6);
    // Le châssis, le plateau, la bâche arrondie (trois bandes), la cabine et le capot.
    boite(-1.45, 1.3, -0.55, 0.55, 0.32, 0.48, c(60, 62, 58), c(46, 48, 44), c(52, 54, 50));
    boite(-1.45, 0.25, -0.68, 0.68, 0.48, 0.78, c(112, 104, 82), c(96, 90, 70), c(88, 82, 64));
    boite(-1.4, 0.2, -0.64, 0.64, 0.78, 1.45, c(168, 160, 134), c(150, 142, 118), c(136, 128, 106));
    for (const a of [-1.0, -0.45, 0.1]) { const p1 = pt(a, -0.65, 1.46), p2 = pt(a, 0.65, 1.46); ctx.strokeStyle = 'rgba(80,74,60,.6)'; ctx.lineWidth = 1.2; ligne(p1[0], p1[1], p2[0], p2[1]); }
    boite(0.25, 0.8, -0.6, 0.6, 0.48, 1.25, c(96, 108, 120), c(78, 90, 102), c(70, 80, 92));
    boite(0.8, 1.35, -0.45, 0.45, 0.48, 0.92, c(104, 116, 128), c(86, 98, 110), c(64, 72, 82));
    // Le pare-brise sombre et la calandre.
    face([[0.81, -0.5, 0.95], [0.81, 0.5, 0.95], [0.81, 0.5, 1.2], [0.81, -0.5, 1.2]], 'rgba(30,36,42,.85)');
    { const q = pt(1.36, 0, 0.7); ctx.fillStyle = '#2a2a26'; ctx.fillRect(q[0] - 4, q[1] - 4, 8, 8); }
    roue(-0.9, -loin * 0.62); roue(0.85, -loin * 0.6);
    // La fumée qui sort derrière quand il roule.
    if (!M.arret) for (let i = 0; i < 3; i++) { const f = (tps * 1.2 + i / 3) % 1, q = pt(-1.55 - f * 0.6, 0.3, 0.35 + f * 0.8); ctx.fillStyle = 'rgba(70,68,64,' + (0.45 * (1 - f)).toFixed(2) + ')'; disque(q[0], q[1], 3 + f * 5); }
    ctx.restore();
  }

  function dChar(e, tps, flash, alpha) {
    const cx = Math.cos(e.cap || 0), cy = Math.sin(e.cap || 0), nx = -cy, ny = cx;
    const pt = (a, b, z) => proj(e.x + cx * a + nx * b, e.y + cy * a + ny * b, z);
    const face = (pts, col) => { ctx.fillStyle = col; poly(pts.flatMap((q) => pt(q[0], q[1], q[2]))); };
    const vu = (ux, uy) => uy - ux > 0; // une face est visible si sa normale regarde vers le bas de l'écran
    const boite = (a0, a1, b0, b1, z0, z1, cHaut, cCote, cBout) => {
      const fc = [[[a0, b1, z0], [a1, b1, z0], [a1, b1, z1], [a0, b1, z1], nx, ny], [[a0, b0, z0], [a1, b0, z0], [a1, b0, z1], [a0, b0, z1], -nx, -ny],
        [[a1, b0, z0], [a1, b1, z0], [a1, b1, z1], [a1, b0, z1], cx, cy], [[a0, b0, z0], [a0, b1, z0], [a0, b1, z1], [a0, b0, z1], -cx, -cy]];
      fc.forEach((f, i) => { if (vu(f[4], f[5])) face(f.slice(0, 4), i < 2 ? cCote : cBout); });
      face([[a0, b0, z1], [a1, b0, z1], [a1, b1, z1], [a0, b1, z1]], cHaut);
    };
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; poly([pt(-1.6, -1.1, 0), pt(1.6, -1.1, 0), pt(1.6, 1.1, 0), pt(-1.6, 1.1, 0)].flat());
    const k = flash ? 40 : 0, gris = (r, g, b) => 'rgb(' + (r + k) + ',' + (g + k) + ',' + (b + k) + ')';
    // Les chenilles, de chaque côté, et leurs galets qui défilent.
    for (const sb of [-1, 1]) boite(-1.5, 1.5, sb > 0 ? 0.62 : -1.02, sb > 0 ? 1.02 : -0.62, 0, 0.55, gris(52, 50, 44), gris(40, 38, 34), gris(46, 44, 40));
    const tr = (e.marche || 0) * 3;
    for (let i = 0; i < 7; i++) { const a = -1.4 + ((i * 0.45 + tr) % 3.0); const q = pt(a, 1.03, 0.28); ctx.fillStyle = '#2a2824'; disque(q[0], q[1], 3.2); ctx.fillStyle = '#5a5850'; disque(q[0], q[1], 1.2); }
    // La caisse.
    boite(-1.35, 1.25, -0.78, 0.78, 0.45, 1.45, gris(118, 116, 94), gris(92, 92, 74), gris(80, 80, 64));
    // Les rivets et la croix sur le flanc visible.
    const sb = vu(nx, ny) ? 0.79 : -0.79;
    ctx.fillStyle = '#3a3a30'; for (let i = 0; i < 9; i++) { const q = pt(-1.2 + i * 0.3, sb, 1.35); disque(q[0], q[1], 0.9); }
    { const q = pt(0, sb, 0.95); ctx.fillStyle = '#f2ede0'; ctx.fillRect(q[0] - 7, q[1] - 2.5, 14, 5); ctx.fillRect(q[0] - 2.5, q[1] - 7, 5, 14); ctx.fillStyle = '#141414'; ctx.fillRect(q[0] - 6, q[1] - 1.5, 12, 3); ctx.fillRect(q[0] - 1.5, q[1] - 6, 3, 12); }
    // Le canon, devant.
    { const a = pt(1.25, 0, 0.95), b = pt(2.15, 0, 0.95); ctx.strokeStyle = '#2e2e28'; ctx.lineWidth = 6; ligne(a[0], a[1], b[0], b[1]); ctx.strokeStyle = '#5a5a4c'; ctx.lineWidth = 2; ligne(a[0], a[1] - 1, b[0], b[1] - 1); ctx.fillStyle = '#111'; disque(b[0], b[1], 2.4); }
    // La tourelle de commandement, et le colonel qui dépasse de la trappe.
    boite(-0.55, 0.25, -0.4, 0.4, 1.45, 1.85, gris(128, 126, 104), gris(100, 100, 80), gris(88, 88, 70));
    const t = pt(-0.15, 0, 1.85);
    ctx.fillStyle = '#e2b494'; ovale(t[0], t[1] - 8, 6, 6.5);
    ctx.fillStyle = '#6a4424'; ctx.fillRect(t[0] - 6, t[1] - 6, 12, 2.2); ctx.fillRect(t[0] - 8, t[1] - 5, 4, 1.6); ctx.fillRect(t[0] + 4, t[1] - 5, 4, 1.6);
    ctx.fillStyle = '#5a5a4a'; ctx.beginPath(); ctx.ellipse(t[0], t[1] - 12, 7, 6, 0, Math.PI, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = '#c9a24a'; poly([t[0] - 1.3, t[1] - 17, t[0], t[1] - 24, t[0] + 1.3, t[1] - 17]);
    // La fumée du moteur, à l'arrière.
    for (let i = 0; i < 3; i++) { const f = (tps * 0.8 + i / 3) % 1, q = pt(-1.45, 0.3, 1.5 + f * 1.6); ctx.fillStyle = 'rgba(60,58,54,' + (0.5 * (1 - f)).toFixed(2) + ')'; disque(q[0] - f * 8, q[1], 4 + f * 8); }
    ctx.restore();
  }

  // Le Goliath : une petite chenillette basse, deux chenilles, une caisse en losange ; son fil traîne derrière ; il bipe avant de sauter.
  function dGoliath(e, tps, flash, alpha) {
    const cx = e.fx || 1, cy = e.fy || 0, nx = -cy, ny = cx;
    const pt = (a, b, z) => proj(e.x + cx * a + nx * b, e.y + cy * a + ny * b, z);
    const face = (pts, col) => { ctx.fillStyle = col; poly(pts.flatMap((q) => pt(q[0], q[1], q[2]))); };
    ctx.save(); ctx.globalAlpha = alpha;
    if (e.etat === 'bip') {
      const k = Math.min(1, e.t / OA.jeu.CHOUCROUTE.bip);
      ctx.fillStyle = 'rgba(240,90,40,' + (0.12 + k * 0.25).toFixed(2) + ')'; ctx.strokeStyle = 'rgba(255,150,80,.9)'; ctx.lineWidth = 1.5;
      cercleSol(e.x, e.y, OA.jeu.CHOUCROUTE.rayonGoliath); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,235,200,.85)'; ctx.lineWidth = 2; cercleSol(e.x, e.y, OA.jeu.CHOUCROUTE.rayonGoliath * k); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,.25)'; poly([pt(-0.6, -0.45, 0), pt(0.6, -0.45, 0), pt(0.6, 0.45, 0), pt(-0.6, 0.45, 0)].flat());
    // Le fil qui le relie au général.
    { const a = pt(-0.6, 0, 0.1), b = pt(-1.8, 0.3 * Math.sin(tps * 2), 0.02); ctx.strokeStyle = 'rgba(30,26,22,.7)'; ctx.lineWidth = 1; ligne(a[0], a[1], b[0], b[1]); }
    const f = flash ? 50 : 0, g = (r, v, b) => 'rgb(' + (r + f) + ',' + (v + f) + ',' + (b + f) + ')';
    const vu = (ux, uy) => uy - ux > 0;
    // Une boîte : on ne peint que les faces tournées vers nous, puis le dessus.
    const boite = (a0, a1, b0, b1, z0, z1, cH, cC, cB) => {
      const fc = [[[[a0, b1, z0], [a1, b1, z0], [a1, b1, z1], [a0, b1, z1]], nx, ny, cC], [[[a0, b0, z0], [a1, b0, z0], [a1, b0, z1], [a0, b0, z1]], -nx, -ny, cC],
        [[[a1, b0, z0], [a1, b1, z0], [a1, b1, z1], [a1, b0, z1]], cx, cy, cB], [[[a0, b0, z0], [a0, b1, z0], [a0, b1, z1], [a0, b0, z1]], -cx, -cy, cB]];
      for (const [pts, ux, uy, col] of fc) if (vu(ux, uy)) face(pts, col);
      face([[a0, b0, z1], [a1, b0, z1], [a1, b1, z1], [a0, b1, z1]], cH);
    };
    // Les deux chenilles, celle du fond d'abord, puis la caisse basse en coin, plus étroite devant.
    const loin = vu(nx, ny) ? -1 : 1;
    for (const sb of [loin, -loin]) boite(-0.62, 0.62, sb > 0 ? 0.26 : -0.48, sb > 0 ? 0.48 : -0.26, 0, 0.3, g(58, 56, 50), g(34, 32, 30), g(44, 42, 38));
    boite(-0.52, 0.5, -0.27, 0.27, 0.1, 0.36, g(112, 108, 80), g(86, 84, 62), g(96, 94, 70));
    face([[0.5, -0.27, 0.36], [0.68, -0.2, 0.2], [0.68, 0.2, 0.2], [0.5, 0.27, 0.36]], g(124, 120, 90));
    const tr = (e.marche || 0) * 4;
    for (let i = 0; i < 4; i++) { const a = -0.5 + ((i * 0.33 + tr) % 1.0); const q = pt(a, -loin * 0.49, 0.15); ctx.fillStyle = '#2a2824'; disque(q[0], q[1], 1.6); }
    { const q = pt(0, 0, 0.42); ctx.fillStyle = e.etat === 'bip' && Math.floor(tps * 10) % 2 ? '#ff4a2a' : '#6a2a1e'; disque(q[0], q[1] - 1, 2); }
    ctx.restore();
  }

  // ---------- Acte X : la navette, les drones, la tourelle, le Grille-Pain 3000, Madame Cloud ----------
  const hauteurNavette = (n, tps) => (n.etat === 'epave' ? 0 : 0.36 + Math.sin(tps * 3 + n.x) * 0.05);
  // La navette : une coque blanche en goutte, une bande de couleur, deux canons sur les flancs, les réacteurs qui soufflent derrière.
  // couche 'dos' : l'ombre, la coque et le poste ; couche 'face' : le bord avant de la coque et le pare-brise, par-dessus la pilote.
  function dNavette(n, tps, o) {
    const cx = n.fx || 1, cy = n.fy || 0, nx = -cy, ny = cx, ep = n.etat === 'epave';
    const z0 = hauteurNavette(n, tps), H = 0.34, coul = !o.coul || o.coul === OA.PEINTURES.ocre.couleur ? '#2e6a9a' : o.coul;
    const pt = (a, b, z) => proj(n.x + cx * a + nx * b, n.y + cy * a + ny * b, z);
    const N0 = 22, forme = (t) => { const c = Math.cos(t), s0 = Math.sin(t); return [c * (c > 0 ? 1.15 : 0.75), s0 * 0.5 * (c > 0 ? 1 - c * 0.45 : 1)]; };
    // Ce qui est tourné vers nous : l'écran descend quand y - x grandit.
    const devant = (a, b) => (-(cx * a + nx * b) + (cy * a + ny * b)) > -0.05;
    const anneau = (z, k, filtre) => { const r = []; for (let i = 0; i <= N0; i++) { const [a, b] = forme((i / N0) * 6.2832); if (!filtre || devant(a, b)) r.push(pt(a * k, b * k, z)); } return r; };
    const remplir = (pts, col) => { if (pts.length < 3) return; ctx.fillStyle = col; poly(pts.flat()); };
    ctx.save(); ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    const nuanc = (c0, f) => (ep ? nuance('#4a4440', f) : nuance(c0, f));
    const couches = 5;
    if (o.couche !== 'face') {
      const sol = proj(n.x, n.y, 0);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ovale(sol[0], sol[1], 34, 14);
      if (!ep) { ctx.fillStyle = 'rgba(110,220,255,' + (0.18 + Math.sin(tps * 9) * 0.05).toFixed(2) + ')'; ovale(sol[0], sol[1], 26, 10); }
      for (let i = 0; i <= couches; i++) remplir(anneau(z0 + (H * i) / couches, 1 - (i === couches ? 0.04 : 0)), nuanc(i === couches ? '#e8ecf0' : '#9aa4b0', -0.3 + (i / couches) * 0.35));
      // La bande de couleur, le poste creusé au milieu.
      // Les ailerons, en flèche vers l'arrière.
      for (const sb of [-1, 1]) {
        const a = pt(-0.05, sb * 0.42, z0 + H * 0.7), b = pt(-0.62, sb * 0.95, z0 + H * 0.55), c0 = pt(-0.8, sb * 0.9, z0 + H * 0.55), d = pt(-0.6, sb * 0.38, z0 + H * 0.7);
        ctx.fillStyle = nuanc('#9aa4b0', -0.15); poly([...a, ...b, ...c0, ...d]);
        ctx.fillStyle = ep ? '#2a2420' : coul; poly([...b, ...c0, ...pt(-0.72, sb * 0.7, z0 + H * 0.6)]);
      }
      remplir(anneau(z0 + H + 0.001, 0.86), nuanc('#e8ecf0', 0));
      remplir(anneau(z0 + H + 0.002, 0.74), ep ? '#2a2420' : coul);
      remplir(anneau(z0 + H + 0.003, 0.62), nuanc('#e8ecf0', 0.05));
      remplir(anneau(z0 + H + 0.004, 0.44), nuanc('#1e2630', 0));
      // Les deux canons laser, sur les flancs.
      for (const sb of [-1, 1]) {
        const a = pt(0.05, sb * 0.52, z0 + H * 0.6), b = pt(0.85, sb * 0.5, z0 + H * 0.6);
        ctx.strokeStyle = nuanc('#3a4048', 0); ctx.lineWidth = 3.4; ligne(a[0], a[1], b[0], b[1]);
        ctx.strokeStyle = nuanc('#8a929c', 0); ctx.lineWidth = 1.2; ligne(a[0], a[1] - 1, b[0], b[1] - 1);
        if (!ep) { ctx.fillStyle = '#8af0ff'; disque(b[0], b[1], 1.6); }
      }
      // Les réacteurs, à l'arrière.
      for (const sb of [-1, 1]) {
        const q = pt(-0.72, sb * 0.24, z0 + H * 0.5);
        ctx.fillStyle = nuanc('#3a4048', 0); disque(q[0], q[1], 5);
        if (!ep) { ctx.fillStyle = 'rgba(255,170,80,.55)'; disque(q[0], q[1], 4.2 + Math.sin(tps * 30 + sb) * 0.8); ctx.fillStyle = '#fff0c0'; disque(q[0], q[1], 2); }
      }
      if (ep) {
        // L'épave fume en attendant d'être réparée.
        for (let k = 0; k < 4; k++) { const ph = (tps * 0.6 + k / 4) % 1, q = pt(0, 0, z0 + H + ph * 1.6); ctx.fillStyle = 'rgba(60,56,52,' + (0.5 * (1 - ph)).toFixed(2) + ')'; disque(q[0] + Math.sin(tps + k) * 4, q[1], 5 + ph * 8); }
        const q = pt(0, 0, z0 + H + 1.9), k = 1 - n.t / OA.jeu.NAVETTE.epave;
        ctx.fillStyle = 'rgba(15,12,10,.75)'; ctx.fillRect(q[0] - 15, q[1] - 1, 30, 5);
        ctx.fillStyle = '#8ad8ff'; ctx.fillRect(q[0] - 14, q[1], 28 * k, 3);
      }
    }
    if (o.couche !== 'dos') {
      // L'avant de la coque, qui cache les jambes de la pilote.
      for (let i = 0; i <= couches; i++) remplir(anneau(z0 + (H * i) / couches, 1 - (i === couches ? 0.04 : 0), true), nuanc(i === couches ? '#e8ecf0' : '#9aa4b0', -0.3 + (i / couches) * 0.35));
      remplir(anneau(z0 + H + 0.001, 0.86, true), nuanc('#e8ecf0', 0));
      remplir(anneau(z0 + H + 0.002, 0.74, true), ep ? '#2a2420' : coul);
      remplir(anneau(z0 + H + 0.003, 0.62, true), nuanc('#e8ecf0', 0.05));
    }
    // Le pare-brise, du côté où regarde la navette : devant la pilote si elle vient vers nous, derrière sinon.
    const pbDevant = devant(1, 0);
    if (!ep && ((o.couche === 'face') === pbDevant || o.couche === 'tout')) {
      const a = pt(0.35, -0.3, z0 + H), b = pt(0.35, 0.3, z0 + H), c0 = pt(0.2, 0.24, z0 + H + 0.5), d = pt(0.2, -0.24, z0 + H + 0.5);
      ctx.fillStyle = 'rgba(150,220,255,.35)'; poly([...a, ...b, ...c0, ...d]);
      ctx.strokeStyle = 'rgba(230,250,255,.7)'; ctx.lineWidth = 1; ligne(d[0], d[1], c0[0], c0[1]);
    }
    ctx.restore();
  }
  // Les drones : un disque qui flotte, quatre hélices ; le kamikaze est hérissé de pointes et clignote en rouge.
  function dDrone(e, tps, flash, alpha) {
    const kami = e.type === 'droneK', z = (e.etat === 'mort' ? Math.max(0, 1.1 - e.t * 3) : 1.1) + Math.sin(tps * 4 + e.x) * 0.08;
    const sol = proj(e.x, e.y, 0), q = proj(e.x, e.y, z);
    ctx.save(); ctx.globalAlpha = alpha;
    if (kami && e.etat === 'bip') {
      const k = Math.min(1, e.t / OA.jeu.CHOUCROUTE.bip);
      ctx.fillStyle = 'rgba(240,90,40,' + (0.12 + k * 0.25).toFixed(2) + ')'; ctx.strokeStyle = 'rgba(255,150,80,.9)'; ctx.lineWidth = 1.5;
      cercleSol(e.x, e.y, OA.jeu.CHOUCROUTE.rayonGoliath); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(sol[0], sol[1], 14, 6);
    const f = flash ? 0.4 : 0, corps = kami ? '#5a5e66' : '#e2e6ec';
    // Les bras et les hélices.
    for (let k = 0; k < 4; k++) {
      const a = k * 1.5708 + 0.785, rx = Math.cos(a) * 15, ry = Math.sin(a) * 7;
      ctx.strokeStyle = nuance('#3a3e46', f); ctx.lineWidth = 2; ligne(q[0], q[1], q[0] + rx, q[1] + ry);
      ctx.fillStyle = 'rgba(200,210,220,.4)'; ovale(q[0] + rx, q[1] + ry - 2, 7 + Math.sin(tps * 40 + k) * 1.5, 2);
    }
    ctx.fillStyle = nuance(corps, -0.3 + f); ovale(q[0], q[1] + 2, 11, 6);
    ctx.fillStyle = nuance(corps, f); ovale(q[0], q[1], 10, 5.5);
    ctx.fillStyle = nuance(corps, 0.3 + f); ovale(q[0] - 2, q[1] - 2, 5, 2.2);
    if (kami) {
      ctx.fillStyle = '#e8b040'; for (const sx of [-1, 1]) poly([q[0] + sx * 9, q[1] - 1, q[0] + sx * 15, q[1] + 1, q[0] + sx * 9, q[1] + 3]);
      ctx.fillStyle = (e.etat === 'bip' ? Math.floor(tps * 12) : Math.floor(tps * 3)) % 2 ? '#ff3a2a' : '#6a1a14'; disque(q[0], q[1] - 3, 2.6);
    } else {
      // La soute du bombardier, et sa bombe accrochée dessous tant qu'elle n'est pas lâchée.
      ctx.fillStyle = '#3a3e46'; ctx.fillRect(q[0] - 4, q[1] + 3, 8, 4);
      if (e.etat !== 'frappe' && e.etat !== 'recup') { ctx.fillStyle = '#2a2a2e'; disque(q[0], q[1] + 9, 3.4); ctx.fillStyle = '#ff5a3a'; disque(q[0], q[1] + 9, 1.2); }
      ctx.fillStyle = '#ff3a3a'; ovale(q[0] + (e.fx > 0 ? 4 : -4), q[1] - 1, 2.4, 1.4);
    }
    ctx.restore();
  }
  // Le robot-tourelle : trois pieds, un dôme blindé, deux canons qui suivent leur cible ; il rougit en surchauffe.
  function dTourelle(e, tps, flash, alpha) {
    const q = proj(e.x, e.y, 0), f = flash ? 0.4 : 0, a = Math.atan2(e.ay || e.fy || 0, e.ax || e.fx || 1);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ovale(q[0], q[1], 24, 10);
    ctx.strokeStyle = nuance('#3a3e46', f); ctx.lineWidth = 3.4;
    for (const k of [0, 2.094, 4.189]) { const p0 = proj(e.x + Math.cos(k) * 0.55, e.y + Math.sin(k) * 0.55, 0); ligne(q[0], q[1] - 22, p0[0], p0[1]); }
    const surch = e.etat === 'recup' && e.t < 1.2;
    ctx.fillStyle = nuance('#5a6068', f); ctx.fillRect(q[0] - 9, q[1] - 30, 18, 12);
    ctx.fillStyle = nuance(surch ? '#c85a3a' : '#c8ced6', f - 0.2); ovale(q[0], q[1] - 34, 17, 12);
    ctx.fillStyle = nuance(surch ? '#ff7a4a' : '#e2e6ec', f); ovale(q[0], q[1] - 37, 15, 10);
    ctx.fillStyle = nuance('#ffffff', f - 0.1); ovale(q[0] - 5, q[1] - 41, 5, 3);
    // Les canons, orientés vers la cible.
    for (const sb of [-1, 1]) {
      const b0 = proj(e.x + Math.cos(a + 1.57) * 0.16 * sb, e.y + Math.sin(a + 1.57) * 0.16 * sb, 1.15), b1 = proj(e.x + Math.cos(a) * 0.95 + Math.cos(a + 1.57) * 0.16 * sb, e.y + Math.sin(a) * 0.95 + Math.sin(a + 1.57) * 0.16 * sb, 1.15);
      ctx.strokeStyle = '#2a2e36'; ctx.lineWidth = 3.6; ligne(b0[0], b0[1], b1[0], b1[1]);
      ctx.fillStyle = e.etat === 'frappe' ? '#ffd0d0' : '#ff3a3a'; disque(b1[0], b1[1], 1.6);
    }
    ctx.fillStyle = '#ff3a3a'; ovale(q[0] + Math.cos(a) * 9, q[1] - 37 + Math.sin(a) * 3, 3, 1.8);
    if (surch) { ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,200,160,.9)'; for (let k = 0; k < 3; k++) { const ph = (tps * 0.9 + k / 3) % 1; ctx.fillStyle = 'rgba(200,200,200,' + (0.5 * (1 - ph)).toFixed(2) + ')'; disque(q[0] + Math.sin(k * 2 + tps) * 5, q[1] - 48 - ph * 24, 3 + ph * 5); } }
    ctx.restore();
  }
  // Le Grille-Pain 3000 : un grand grille-pain chromé monté sur deux jambes, deux bras, un visage d'écran ; les tartines dépassent des fentes.
  function dGrillePain(e, tps, flash, alpha) {
    const q = proj(e.x, e.y, e.z), sol = proj(e.x, e.y, 0), mir = (e.fx || 1) - (e.fy || 0) < 0 ? -1 : 1;
    const f = flash ? 0.45 : 0, mort = e.etat === 'mort';
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,' + (0.32 / (1 + e.z * 0.5)).toFixed(2) + ')'; ovale(sol[0], sol[1], 40 / (1 + e.z * 0.3), 15 / (1 + e.z * 0.3));
    ctx.translate(q[0], q[1]); ctx.scale(mir, 1);
    if (mort) ctx.rotate(Math.min(1, e.t * 1.5) * 1.3);
    const m = e.marche || 0, pas = Math.sin(m * 4) * 6;
    // Les jambes, articulées.
    for (const [sx, d] of [[-12, pas], [12, -pas]]) {
      ctx.strokeStyle = nuance('#4a5058', f); ctx.lineWidth = 6; ligne(sx, -44, sx + d * 0.5, -22); ligne(sx + d * 0.5, -22, sx + d, -3);
      ctx.fillStyle = nuance('#2a2e36', f); ctx.fillRect(sx + d - 7, -5, 14, 5);
    }
    const ch = e.etat === 'refroidit' ? '#a8c8e0' : e.etat === 'tartines' || e.etat === 'ordre' ? '#ffb070' : '#d8dde4';
    // Le corps : une boîte chromée aux coins arrondis, plus claire à gauche.
    ctx.fillStyle = nuance(ch, -0.35 + f); poly([-34, -40, -32, -104, -26, -110, 30, -110, 36, -104, 38, -40]);
    ctx.fillStyle = nuance(ch, f); poly([-34, -42, -32, -102, -26, -108, 26, -108, 30, -102, 32, -42]);
    ctx.fillStyle = nuance(ch, 0.35 + f); poly([-30, -46, -28, -100, -20, -104, -16, -46]);
    ctx.fillStyle = nuance('#2a2e36', f); ctx.fillRect(-34, -46, 66, 6);
    // Les deux fentes, et les tartines qui dépassent (sauf juste après les avoir lancées).
    const sorties = e.etat === 'tartines' ? 0.2 : 1;
    for (const sx of [-14, 8]) {
      ctx.fillStyle = '#1a1c20'; ctx.fillRect(sx - 7, -112, 16, 5);
      if (sorties > 0.5) { ctx.fillStyle = '#a8662a'; ctx.fillRect(sx - 6, -124, 14, 13); ctx.fillStyle = '#e0a860'; ctx.fillRect(sx - 4, -122, 10, 10); ctx.fillStyle = '#5a2e10'; ctx.fillRect(sx - 6, -124, 14, 2); }
    }
    // L'écran du visage : deux yeux et une bouche en pixels.
    ctx.fillStyle = '#14181e'; ctx.fillRect(-20, -94, 42, 30);
    const col = e.etat === 'refroidit' ? '#7ad8ff' : e.etat === 'prep' || e.etat === 'bond' || e.etat === 'tartines' ? '#ff5a3a' : '#ffd03a';
    ctx.fillStyle = col;
    const cl = Math.floor(tps * 0.7) % 5 === 0 && Math.sin(tps * 9) > 0.5;
    if (mort) { for (const sx of [-10, 8]) { ctx.fillRect(sx - 3, -88, 2, 2); ctx.fillRect(sx + 1, -84, 2, 2); ctx.fillRect(sx + 1, -88, 2, 2); ctx.fillRect(sx - 3, -84, 2, 2); } }
    else { ctx.fillRect(-12, cl ? -84 : -88, 6, cl ? 1.5 : 6); ctx.fillRect(6, cl ? -84 : -88, 6, cl ? 1.5 : 6); }
    if (e.etat === 'refroidit') ctx.fillRect(-6, -74, 14, 2); else { ctx.fillRect(-8, -76, 18, 2); ctx.fillRect(-10, -78, 2, 2); ctx.fillRect(10, -78, 2, 2); }
    // La molette du thermostat, sur le flanc ; le levier.
    ctx.fillStyle = nuance('#2a2e36', f); disque(26, -60, 4); ctx.fillStyle = '#ff5a3a'; ctx.fillRect(25.4, -64, 1.4, 4);
    ctx.fillStyle = '#1a1c20'; ctx.fillRect(30, -96, 4, 22); ctx.fillStyle = nuance('#3a3e46', f); ctx.fillRect(30, -86 + (e.etat === 'prep' ? 8 : 0), 10, 5);
    // Les bras ; la main droite tient la spatule.
    const lev = e.etat === 'prep' ? -0.9 * Math.min(1, e.t / (e.dur || 1)) : e.etat === 'frappe' ? 0.9 : 0.15;
    ctx.strokeStyle = nuance('#4a5058', f); ctx.lineWidth = 5; ligne(-32, -80, -44, -58);
    const hx = 34 + Math.cos(lev) * 18, hy = -78 + Math.sin(lev) * 18;
    ligne(32, -80, hx, hy);
    dArme('spatule', hx, hy, lev - 0.4, (k) => ({ arme: '#22262c', pointe: '#ff8a2a' })[k] || '#888');
    ctx.restore();
    if (e.etat === 'refroidit') { for (let k = 0; k < 3; k++) { const ph = (tps * 0.8 + k / 3) % 1; ctx.fillStyle = 'rgba(230,240,250,' + (0.5 * (1 - ph)).toFixed(2) + ')'; disque(q[0] + (k - 1) * 10, q[1] - 120 - ph * 30, 4 + ph * 6); } }
  }
  // Madame Cloud : un nuage qui flotte au-dessus du sol, un grand écran au milieu pour visage, des éclairs quand elle se décharge.
  function dCloud(e, tps, flash, alpha) {
    const z = 1.5 + Math.sin(tps * 1.6) * 0.15, q = proj(e.x, e.y, z), sol = proj(e.x, e.y, 0), f = flash ? 0.4 : 0, mort = e.etat === 'mort';
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(sol[0], sol[1], 44, 16);
    if (e.etat === 'prep' && e.att === 'decharge') {
      ctx.strokeStyle = 'rgba(190,232,255,.9)'; ctx.lineWidth = 2;
      for (let k = 0; k < 5; k++) { const a = tps * 7 + k * 1.26, r = 30 + (k % 2) * 10; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + Math.cos(a) * r * 0.5 + 4, q[1] + Math.sin(a) * r * 0.3); ctx.lineTo(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r * 0.5 + 20); ctx.stroke(); }
    }
    // Les rayons de données qui descendent vers le sol.
    ctx.strokeStyle = 'rgba(160,220,255,.25)'; ctx.lineWidth = 1;
    for (let k = -2; k <= 2; k++) { const ph = (tps * 1.5 + k * 0.37) % 1; ligne(q[0] + k * 14, q[1] + 18, q[0] + k * 16, q[1] + 18 + (sol[1] - q[1] - 18) * ph); }
    const bl = mort ? '#8a9098' : '#eef4fa';
    const boules = [[-36, 0, 22], [-14, -16, 28], [16, -18, 30], [38, -2, 22], [0, 6, 30], [-26, 10, 18], [26, 10, 18]];
    for (const [x, y, r] of boules) { ctx.fillStyle = nuance(bl, -0.25 + f); disque(q[0] + x + 2, q[1] + y + 3, r); }
    for (const [x, y, r] of boules) { ctx.fillStyle = nuance(bl, f); disque(q[0] + x, q[1] + y, r * 0.94); }
    for (const [x, y, r] of boules) { ctx.fillStyle = nuance(bl, 0.3 + f); disque(q[0] + x - r * 0.3, q[1] + y - r * 0.35, r * 0.35); }
    // L'écran-visage.
    ctx.fillStyle = '#18202c'; ctx.beginPath(); ctx.roundRect(q[0] - 26, q[1] - 16, 52, 30, 6); ctx.fill();
    ctx.strokeStyle = '#7ac8ff'; ctx.lineWidth = 1.2; ctx.stroke();
    const col = e.etat === 'prep' || e.etat === 'ordre' ? '#ff6a5a' : '#7ad8ff';
    ctx.fillStyle = col;
    if (mort) { ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.fillText('404', q[0], q[1] + 2); }
    else {
      const regard = Math.max(-4, Math.min(4, (e.fx || 0) * 4));
      ctx.fillRect(q[0] - 13 + regard, q[1] - 8, 7, 7); ctx.fillRect(q[0] + 6 + regard, q[1] - 8, 7, 7);
      ctx.fillStyle = '#18202c'; ctx.fillRect(q[0] - 11 + regard, q[1] - 6, 3, 3); ctx.fillRect(q[0] + 8 + regard, q[1] - 6, 3, 3);
      ctx.fillStyle = col; const sour = e.etat === 'ordre' ? 3 : 0; ctx.fillRect(q[0] - 9, q[1] + 4 + sour, 18, 2); ctx.fillRect(q[0] - 11, q[1] + 2, 2, 2); ctx.fillRect(q[0] + 9, q[1] + 2, 2, 2);
    }
    ctx.restore();
  }

  function barreVie(x, y, r, larg) {
    ctx.fillStyle = 'rgba(15,12,10,.75)'; ctx.fillRect(x - larg / 2 - 1, y - 1, larg + 2, 5);
    ctx.fillStyle = '#c8432f'; ctx.fillRect(x - larg / 2, y, larg * Math.max(0, r), 3);
  }

  function dessinerJoueur(P, tps) {
    const j = P.joueur, p = proj(j.x, j.y, j.z), o = orient(j.fx, j.fy, j);
    const arme = P.save.arme, cad = OA.ARMES[arme].cadence;
    let pose = j.bouge ? 'marche' : 'repos', pp = 0;
    const tir = !!OA.jeu.armeJ(P).tir;
    if (j.etat === 'attaque' && tir) { pose = 'viser'; pp = 1; }
    else if (j.tirant > 0 && j.etat === 'libre') { pose = 'viser'; pp = 1; }
    else if (j.etat === 'attaque') {
      const [tPrep, tAct, tFin] = OA.jeu.tempsCoup(OA.jeu.armeJ(P), j.combo);
      if (j.t < tPrep) { pose = 'prep'; pp = j.t / tPrep; }
      else if (j.t < tAct) { pose = 'frappe'; pp = (j.t - tPrep) / (tAct - tPrep); }
      else { pose = 'recup'; pp = Math.min(1, (j.t - tAct) / (tFin - tAct)); }
    } else if (j.etat === 'special') { if (j.t < OA.jeu.SPECIAL.saut) pose = 'saut'; else { pose = 'recup'; pp = 0.2; } }
    else if (j.etat === 'garde') pose = 'garde';
    else if (j.etat === 'touche') { pose = 'touche'; pp = 0.22 - j.t; }
    else if (j.etat === 'mort') { pose = 'mort'; pp = j.t / 1.0; }
    const coul = OA.PEINTURES[P.save.peinture].couleur;
    const pal = P.save.heros === 'rome' ? Object.assign({}, PAL_LEGION, { tunique: coul, bouclier: Object.assign({}, PAL_LEGION.bouclier, { c: coul }) })
      : P.save.heros === 'franc' ? Object.assign({}, PAL_FRANC, { manteau: coul, bouclier: Object.assign({}, PAL_FRANC.bouclier, { c: coul }) })
      : P.save.heros === 'moyen' ? Object.assign({}, PAL_MOYEN, { manteau: coul, fourrure: coul })
      : P.save.heros === 'renais' ? Object.assign({}, PAL_RENAIS, { fourrure: coul })
      : P.save.heros === 'pilote' ? Object.assign({}, PAL_PILOTE, P.save.peinture === 'ocre' ? {} : { fourrure: coul, jambe: coul, braies: coul })
      : P.save.heros === 'commando' ? Object.assign({}, PAL_COMMANDO, P.save.peinture === 'ocre' ? {} : { beret: coul })
      : P.save.heros === 'guerre' ? Object.assign({}, PAL_GUERRE, P.save.peinture === 'ocre' ? {} : { fourrure: coul, jambe: coul, braies: coul })
      : P.save.heros === 'empire' ? Object.assign({}, PAL_EMPIRE, { fourrure: P.save.peinture === 'ocre' ? PAL_EMPIRE.fourrure : coul })
      : P.save.heros === 'grand' ? Object.assign({}, PAL_GRAND, { fourrure: P.save.peinture === 'ocre' ? PAL_GRAND.fourrure : coul })
        : Object.assign({}, PAL_HEROS, { peinture: coul });
    if (j.effets.force > 0) pal.pointe = '#ffd27a';
    // La peau d'ours ramassée se voit : jetée sur les épaules tant qu'elle protège.
    if (j.effets.peau > 0) {
      if (pal.bouclier) pal.bouclier = Object.assign({}, pal.bouclier, { bord: '#e8e2d4', w: pal.bouclier.w * 1.12, h: pal.bouclier.h * 1.08 }); // le bouclier renforcé : plus grand, bordé de fer
      else { pal.col = '#4a3628'; pal.sansCol = false; }
    }
    const clignote = j.invul > 0 && j.etat !== 'mort' && j.etat !== 'special' && Math.floor(tps * 16) % 2 === 0;
    if (j.pilote && P.navette) {
      // Aux commandes de la navette : la coque d'abord, Gisèle debout dans le poste, puis l'avant de la coque et le pare-brise.
      const nv = P.navette, hz = hauteurNavette(nv, tps);
      dNavette(nv, tps, { couche: 'dos', coul, alpha: clignote ? 0.6 : 1 });
      const q = proj(j.x, j.y, hz + 0.05);
      dHumain(q[0], q[1], { pal, ...regard(j, j.fx, j.fy), marche: 0, pose: 'repos', p: 0, arme: null, flash: false, s: 1.0, alpha: 1, tps, blesse: false });
      dNavette(nv, tps, { couche: 'face', coul, alpha: clignote ? 0.6 : 1 });
      return;
    }
    dHumain(p[0], p[1], { pal, ...regard(j, j.fx, j.fy), marche: j.marche, pose, p: pp, arme: arme === 'sabrePistolet' ? (j.estoc && j.etat === 'attaque' ? 'sabre' : 'pistolets') : arme, flash: false, s: 1.0, alpha: clignote ? 0.45 : 1, tps, blesse: j.pv > 0 && j.pv < j.pvMax * 0.3 });
    if (OA.ARMES[arme].tir && OA.ARMES[arme].tir.rafale) {
      // La mitraillette : une petite jauge de chaleur qui passe du jaune au rouge ; elle clignote quand l'arme est bloquée.
      const k = j.chaleur || 0;
      if (k > 0.01 && j.etat !== 'mort') {
        const hx = p[0], hy = p[1] - 90, l = 26, cl = j.surchauffe && Math.floor(tps * 8) % 2 === 0;
        ctx.fillStyle = 'rgba(20,16,12,.7)'; ctx.fillRect(hx - l / 2 - 1, hy - 1, l + 2, 6);
        ctx.fillStyle = cl ? '#ffffff' : 'rgb(255,' + Math.round(220 - 170 * k) + ',' + Math.round(90 - 60 * k) + ')'; ctx.fillRect(hx - l / 2, hy, l * k, 4);
        if (j.surchauffe) { ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffb08a'; ctx.fillText('chaud !', hx, hy - 4); }
      }
    } else if (OA.ARMES[arme].tir && j.rechargeTir > 0 && j.etat !== 'mort') {
      // L'arme à feu se recharge : un petit arc qui se remplit au-dessus de la tête.
      const k = 1 - j.rechargeTir / OA.ARMES[arme].tir.recharge, hx = p[0], hy = p[1] - 88;
      ctx.strokeStyle = 'rgba(20,16,12,.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = '#f2d27a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(hx, hy, 6, -1.571, -1.571 + k * 6.283); ctx.stroke();
    }
    if (j.etat === 'garde') {
      const q = proj(j.x + j.fx * 0.55, j.y + j.fy * 0.55, 1);
      ctx.strokeStyle = j.tGarde <= OA.jeu.FENETRE_PARADE ? 'rgba(255,255,255,.95)' : 'rgba(200,215,225,.55)';
      ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(q[0], q[1], 8, 17, 0, 0, 6.2832); ctx.stroke();
    }
  }

  function dessinerEnnemi(P, e, tps) {
    const p = proj(e.x, e.y, e.z), o = orient(e.fx, e.fy, e), ia = e.d.ia || e.type;
    let pose = 'marche', pp = 0, alpha = 1;
    if (e.etat === 'mort') { pose = 'mort'; pp = e.t / 0.5; alpha = 1 - Math.max(0, (e.t - (e.boss ? 1.4 : 0.35)) / 0.45); }
    else if (e.etat === 'touche') { pose = 'touche'; pp = 0.3 - e.t; }
    else if (e.etat === 'etourdi' || e.etat === 'dort') pose = 'etourdi';
    else if (e.etat === 'prep') { pose = 'prep'; pp = e.t / (e.dur || 1); }
    else if (e.etat === 'frappe') { pose = 'frappe'; pp = Math.min(1, e.t / 0.22); }
    else if (e.etat === 'recup') { pose = 'recup'; pp = Math.min(1, e.t / e.d.recup); }
    const flash = e.flash > 0;
    // Un ennemi qui ne se déplace pas respire sur place au lieu de rester figé en pleine foulée.
    e._bouge = e._m0 === undefined || Math.abs(e.marche - e._m0) > 1e-4 ? (e._imm = 0, true) : ++e._imm < 6; e._m0 = e.marche;
    if (e.type === 'mammouth') {
      let po = pose;
      if (e.etat === 'rugit') po = 'barrit';
      else if (e.etat === 'prep') po = e.att === 'defenses' ? 'prepDef' : e.att === 'charge' ? 'prepCharge' : e.att === 'pietine' ? 'cabre' : 'roc';
      else if (e.etat === 'frappe') po = e.att === 'defenses' ? 'frappeDef' : 'repos';
      else if (e.etat === 'charge') po = 'charge';
      else if (e.etat === 'recup' || e.etat === 'touche') po = 'repos';
      dMammouthVolume(p[0], p[1], { ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, flash, alpha, tps });
    } else if (e.type === 'hannibal') {
      let po = pose;
      if (e.etat === 'rugit') po = 'barrit';
      else if (e.etat === 'prep') po = e.att === 'trompe' ? 'prepDef' : e.att === 'charge' ? 'prepCharge' : e.att === 'pietine' ? 'cabre' : 'repos';
      else if (e.etat === 'frappe') po = e.att === 'trompe' ? 'frappeDef' : 'repos';
      else if (e.etat === 'charge') po = 'charge';
      else if (e.etat === 'recup' || e.etat === 'touche') po = 'repos';
      // Hannibal d'abord, assis sur le dos : l'éléphant et sa housse cachent ses jambes.
      const s0 = 1, dxr = (o.miroir ? 6 : -6) * s0;
      let rp = 'repos', rpp = 0; // le bras levé reste réservé à l'annonce des javelots
      if (e.etat === 'prep' && e.att === 'javelots') { rp = 'prep'; rpp = pp; }
      else if (e.etat === 'frappe' && e.att === 'javelots') { rp = 'frappe'; rpp = pp; }
      else if (e.etat === 'mort') { rp = 'mort'; rpp = pp; }
      const rg = regard(e, e.fx, e.fy);
      // Hannibal est assis sur la housse : l'éléphant le dessine au bon moment, entre son dos et sa tête.
      const cavalier = e.etat !== 'mort' || pp < 0.3 ? (x, y) => dHumain(x, y + 14, { pal: PAL_HANNIBAL_CHEF, gx: rg.gx, gy: rg.gy, marche: 0, pose: rp, p: rpp, arme: e.etat === 'frappe' && e.att === 'javelots' ? null : 'falcata', bouge: false, flash, s: 1.0, alpha: 1, tps, assis: true }) : null;
      dMammouthVolume(p[0], p[1], { elephant: true, ...rg, marche: e.marche, pose: po, p: pp, flash, alpha, tps, cavalier });
    } else if (e.type === 'talbot') {
      // Talbot : la masse levée pour frapper, le bras tendu pour ordonner la volée ; assis pour le thé, la théière à la main.
      let po = pose;
      if (e.etat === 'rugit' || e.etat === 'ordre') { po = 'prep'; pp = 1; }
      else if (e.etat === 'the') { po = 'repos'; }
      const the = e.etat === 'the';
      dHumain(p[0], p[1] + (the ? 10 : 0), { pal: PAL_TALBOT, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: the ? null : 'masse', blesse: false, bouge: e._bouge && !the, flash, s: 1.45, alpha, tps });
      if (the) {
        // La théière fumante et la tasse.
        const tx = p[0] + (o.miroir ? -20 : 20), ty = p[1] - 44;
        ctx.save(); ctx.translate(tx, ty); ctx.scale(1.6, 1.6); ctx.translate(-tx, -ty);
        ctx.fillStyle = '#e8e2d4'; ctx.beginPath(); ctx.ellipse(tx, ty, 8, 6.5, 0, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#2f4a7a'; ctx.fillRect(tx - 8, ty - 1, 16, 2);
        ctx.fillStyle = '#c9a24a'; ctx.fillRect(tx - 2, ty - 9, 4, 3);
        ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 2.2; ligne(tx + 7, ty, tx + 13, ty - 5);
        ctx.strokeStyle = '#e8e2d4'; ctx.beginPath(); ctx.arc(tx - 8, ty, 3.5, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
        ctx.strokeStyle = 'rgba(240,240,240,.55)'; ctx.lineWidth = 1.5;
        for (let k = 0; k < 3; k++) { const ph = (tps * 1.4 + k / 3) % 1; ligne(tx + 13 + Math.sin(tps * 3 + k) * 2, ty - 6 - ph * 14, tx + 14 + Math.sin(tps * 3 + k + 1) * 2, ty - 9 - ph * 14); }
        ctx.restore();
        // Les points de vie qu'il regagne.
        if (Math.floor(tps * 3) % 2 === 0) { ctx.fillStyle = 'rgba(140,230,120,.85)'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('+', p[0] - 3, p[1] - 120 + Math.sin(tps * 4) * 3); }
      }
    } else if (e.type === 'hans') {
      // Hans : l'espadon levé à deux mains ; la toupie, lame tendue, dans un tourbillon ; le bras tendu pour poser ses pendules.
      let po = pose;
      if (e.etat === 'rugit' || e.etat === 'ordre') { po = 'prep'; pp = 1; }
      const toupie = e.etat === 'toupie' || (e.etat === 'prep' && e.att === 'toupie');
      if (e.etat === 'toupie') { po = 'frappe'; pp = 0.6; }
      if (e.etat === 'toupie') {
        // Le tourbillon de l'espadon : deux arcs clairs qui tournent autour de lui.
        const R0 = OA.jeu.HANS.rayonToupie;
        for (let k = 0; k < 2; k++) {
          const a0 = tps * 14 + k * Math.PI;
          ctx.strokeStyle = 'rgba(255,245,220,' + (0.75 - k * 0.2) + ')'; ctx.lineWidth = 3;
          ctx.beginPath();
          for (let i = 0; i <= 10; i++) { const a = a0 + i * 0.16, q = proj(e.x + Math.cos(a) * R0 * 0.9, e.y + Math.sin(a) * R0 * 0.9, 0.9); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
          ctx.stroke();
        }
      }
      dHumain(p[0], p[1], { pal: PAL_HANS, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: 'grandeEpee', blesse: false, bouge: e._bouge || toupie, flash, s: 1.45, alpha, tps });
      if (e.etat === 'etourdi') {
        // Le tournis : des petites pendules qui lui tournent autour de la tête.
        for (let k = 0; k < 3; k++) { const a = tps * 5 + k * 2.09, q = [p[0] + Math.cos(a) * 16, p[1] - 150 + Math.sin(a) * 5]; ctx.fillStyle = '#6a4a2c'; ctx.fillRect(q[0] - 3, q[1] - 4, 6, 8); ctx.fillStyle = '#f2ede0'; disque(q[0], q[1] - 1, 2); }
      }
    } else if (e.type === 'kartoffel') {
      // Terré : on ne voit que son casque à pointe et ses yeux au ras du trou ; le trou fume.
      let po = pose;
      if (e.etat === 'rugit' || e.etat === 'ordre') { po = 'prep'; pp = 1; }
      if (e.terre) {
        ctx.fillStyle = 'rgba(30,24,18,.85)'; cercleSol(e.x, e.y, 1.2); ctx.fill();
        ctx.strokeStyle = 'rgba(120,100,80,.9)'; ctx.lineWidth = 3; cercleSol(e.x, e.y, 1.25); ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.rect(p[0] - 60, p[1] - 200, 120, 178); ctx.clip();
        dHumain(p[0], p[1] + 105, { pal: PAL_KARTOFFEL, ...regard(e, e.fx, e.fy), marche: 0, pose: 'repos', p: 0, arme: null, blesse: false, bouge: true, flash, s: 1.4, alpha, tps });
        ctx.restore();
      } else dHumain(p[0], p[1], { pal: PAL_KARTOFFEL, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: 'masse', blesse: false, bouge: e._bouge, flash, s: 1.4, alpha, tps });
    } else if (e.type === 'bretzel') {
      dChar(e, tps, flash, alpha);
    } else if (e.type === 'droneK' || e.type === 'droneB') {
      dDrone(e, tps, flash, alpha);
    } else if (e.type === 'tourelle') {
      dTourelle(e, tps, flash, alpha);
    } else if (e.type === 'grillepain') {
      dGrillePain(e, tps, flash, alpha);
    } else if (e.type === 'cloud') {
      dCloud(e, tps, flash, alpha);
    } else if (e.type === 'goliath') {
      dGoliath(e, tps, flash, alpha);
    } else if (e.type === 'roulette' || e.type === 'choucroute') {
      // Le baron : la main levée pour lancer la bille ou les jetons, le râteau. Le général : le bras tendu, pistolet au poing, ou la canne.
      const ro = e.type === 'roulette';
      let po = pose;
      if (e.etat === 'rugit' || e.etat === 'ordre') { po = 'prep'; pp = 1; }
      if (e.etat === 'pistolet') { po = 'viser'; pp = 1; }
      dHumain(p[0], p[1], { pal: ro ? PAL_ROULETTE : PAL_CHOUCROUTE, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: ro ? 'rateau' : 'canne', blesse: false, bouge: e._bouge, flash, s: 1.4, alpha, tps });
      if (ro && e.etat === 'ordre' && e.dur > 1) {
        // La roulette qui tourne au-dessus de sa tête.
        const q = [p[0], p[1] - 172];
        ctx.fillStyle = '#5a3a22'; disque(q[0], q[1], 13); 
        for (let k = 0; k < 12; k++) { const a = tps * 9 + k * 0.5236; ctx.fillStyle = k % 2 ? '#c8302a' : '#1e1c1e'; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.arc(q[0], q[1], 11, a, a + 0.5236); ctx.fill(); }
        ctx.fillStyle = '#e0b84a'; disque(q[0], q[1], 3); ctx.fillStyle = '#ffffff'; disque(q[0] + Math.cos(-tps * 13) * 8, q[1] + Math.sin(-tps * 13) * 8, 1.6);
      }
    } else if (e.type === 'vodkarov' || e.type === 'strudel') {
      // L'hetman, couché sur l'encolure pendant sa charge, puis embourbé ; von Strudel au milieu de son carré.
      const vo = e.type === 'vodkarov';
      let po = pose;
      if (e.etat === 'rugit' || e.etat === 'ordre') { po = 'prep'; pp = 1; }
      if (e.etat === 'etourdi') { po = 'touche'; pp = 0.1; }
      if (!vo && e.carre) { ctx.strokeStyle = 'rgba(232,226,212,.45)'; ctx.lineWidth = 2; cercleSol(e.x, e.y, 1.9); ctx.stroke(); }
      dHumain(p[0], p[1], { pal: vo ? PAL_VODKAROV : PAL_STRUDEL, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: vo ? 'sabre' : 'epee', blesse: false, bouge: e._bouge, flash, s: 1.4, alpha, tps });
      if (vo && e.etat === 'etourdi') { ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.fillText('Hic !', p[0] + 20, p[1] - 150 - Math.sin(tps * 4) * 3); }
    } else if (e.type === 'bouquinquant' || e.type === 'guiton') {
      // Lord Bouquinquant donne ses ordres le bras levé, et se fend à la rapière. Jean Guiton saute, la dague en avant.
      const bq = e.type === 'bouquinquant';
      let po = pose;
      if (e.etat === 'rugit' || e.etat === 'ordre') { po = 'prep'; pp = 1; }
      if (e.etat === 'etourdi' && bq) { po = 'touche'; pp = 0.1; }
      dHumain(p[0], p[1], { pal: bq ? PAL_BOUQ : PAL_GUITON, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: bq ? 'rapiere' : 'glaive', blesse: false, bouge: e._bouge, flash, s: 1.4, alpha, tps });
      if (bq && e.etat === 'etourdi') { ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#dff4ff'; ctx.fillText('Mes ferrets…', p[0], p[1] - 158); }
    } else if (e.type === 'cardinal') {
      // Le Cardinal : la crosse levée pour frapper ; les bras au ciel pour prêcher ; le halo d'or quand il s'est béni.
      let po = pose;
      if (e.etat === 'rugit' || e.etat === 'ordre' || e.etat === 'preche') { po = 'prep'; pp = e.etat === 'preche' ? 0.8 + Math.sin(tps * 6) * 0.2 : 1; }
      if (e.halo > 0) { lueur(p[0], p[1] - 70, 90, 0.35); }
      dHumain(p[0], p[1], { pal: PAL_CARDINAL, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: e.att === 'fondue' && e.etat === 'prep' ? null : 'crosse', blesse: false, bouge: e._bouge, flash, s: 1.4, alpha, tps });
      if (e.att === 'fondue' && e.etat === 'prep') {
        // Le caquelon de fondue, brandi au-dessus de sa tête.
        const q = [p[0], p[1] - 150];
        ctx.fillStyle = '#7a2a1c'; ctx.beginPath(); ctx.ellipse(q[0], q[1], 9, 6, 0, 0, Math.PI); ctx.fill(); ctx.fillRect(q[0] - 9, q[1] - 3, 18, 3);
        ctx.fillStyle = '#f2d36a'; ovale(q[0], q[1] - 3, 8, 2.6); ctx.fillStyle = '#ffe9a0'; ovale(q[0] - 2, q[1] - 3.5, 3, 1);
      }
      if (e.etat === 'preche' && Math.floor(tps * 2) % 2 === 0) { ctx.fillStyle = 'rgba(255,240,200,.9)'; ctx.font = 'bold 12px serif'; ctx.fillText('Amen !', p[0] + 18, p[1] - 140); }
      if (e.halo > 0) {
        ctx.strokeStyle = 'rgba(255,225,120,' + (0.7 + Math.sin(tps * 8) * 0.2).toFixed(2) + ')'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(p[0], p[1] - 158, 14, 4.5, 0, 0, 6.283); ctx.stroke();
      }
    } else if (e.type === 'rollon') {
      // Rollon : la francisque levée pour balayer, à deux mains au-dessus de la tête pour l'abattre, épaule baissée pour foncer.
      let po = pose;
      if (e.etat === 'rugit') { po = 'prep'; pp = 1; }
      else if (e.etat === 'charge') { po = 'frappe'; pp = 0.2; }
      else if (e.etat === 'prep' && e.att === 'epaule') { po = 'garde'; }
      dHumain(p[0], p[1], { pal: PAL_ROLLON, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: 'francisque', blesse: false, bouge: e._bouge || e.etat === 'charge', flash, s: 1.5, alpha, tps });
    } else if (e.type === 'glacidas') {
      // Glacidas : l'épée bâtarde levée pour l'enchaînement, le pot de poix brandi, le bras tendu vers le fort pour la bombarde.
      let po = pose, arme = 'batarde';
      if (e.etat === 'rugit' || e.etat === 'ordre') { po = 'prep'; pp = 1; }
      if (e.att === 'poix' && (e.etat === 'prep' || e.etat === 'frappe')) arme = 'torche';
      dHumain(p[0], p[1], { pal: PAL_GLACIDAS, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme, blesse: false, bouge: e._bouge, flash, s: 1.32, alpha, tps });
    } else if (e.type === 'sigfred') {
      // Sigfred : la grande hache ; le bouclier ramené devant lui pour le mur ; le bras en arrière pour les haches de jet.
      let po = pose;
      if (e.etat === 'rugit') { po = 'prep'; pp = 1; }
      else if (e.etat === 'garde') po = 'garde';
      else if (e.etat === 'prep' && e.att === 'bond') { po = 'saut'; }
      const sansArme = e.att === 'haches' && (e.etat === 'frappe');
      dHumain(p[0], p[1], { pal: PAL_SIGFRED, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: sansArme ? null : 'hacheDanoise', blesse: false, bouge: e._bouge, flash, s: 1.32, alpha, tps });
      if (e.etat === 'garde') { const q = proj(e.x + e.fx * 0.7, e.y + e.fy * 0.7, 1.4); ctx.fillStyle = 'rgba(220,230,240,' + (0.18 + Math.sin(tps * 10) * 0.06).toFixed(2) + ')'; disque(q[0], q[1], 16); }
    } else if (PAL_VIKINGS[e.type]) {
      // Les Danois : chacun à sa façon de se battre (voir donnees.js), chacun son arme.
      const [pal, arme, s0] = PAL_VIKINGS[e.type];
      if (ia === 'lanceur' && e.etat === 'prep') pose = 'viser';
      if ((ia === 'abri' || ia === 'nid') && (e.etat === 'prep' || e.etat === 'frappe')) pose = 'viser';
      if (ia === 'briseur' && e.etat === 'recup') pp = Math.max(0, (e.t / e.d.recup - 0.65) / 0.35);
      let a = arme;
      if (ia === 'braise') {
        // Il lève sa torche, puis lance son pot de poix : il a les mains vides jusqu'à ce qu'il en rallume un.
        const lance = (e.etat === 'prep' && pp > 0.35) || e.etat === 'frappe' || e.etat === 'recup';
        if (e.etat === 'prep') { pose = pp > 0.35 ? 'frappe' : 'prep'; pp = pp > 0.35 ? 1 : pp / 0.35; }
        if (lance) a = null;
      }
      dHumain(p[0], p[1], { pal, ...regard(e, e.fx, e.fy), marche: e.marche, pose, p: pp, arme: a, blesse: e.pv > 0 && e.pv < e.pvMax * 0.3, bouge: e._bouge, flash, s: s0, alpha, tps });
    } else if (ia === 'briseur') {
      // Après son coup, l'arme reste plantée : c'est le moment de frapper.
      if (e.etat === 'recup') pp = Math.max(0, (e.t / e.d.recup - 0.65) / 0.35);
      const g = e.type === 'gesate';
      dHumain(p[0], p[1], { pal: g ? PAL_GESATE : PAL_BRISEUR, ...regard(e, e.fx, e.fy), marche: e.marche, pose, p: pp, arme: g ? 'grandeEpee' : 'massueOs', blesse: e.pv > 0 && e.pv < e.pvMax * 0.3, bouge: e._bouge, flash, s: 1.22, alpha, tps });
    } else if (PAL_HANNIBAL[e.type]) {
      // L'armée d'Hannibal : le Numide jette ses javelots et en reprend un, le Libyen pique de sa lance.
      const [pal, arme] = PAL_HANNIBAL[e.type];
      if (ia === 'lanceur' && e.etat === 'prep') pose = 'viser';
      const sansArme = e.type === 'numide' && (e.etat === 'frappe' || e.etat === 'recup');
      dHumain(p[0], p[1], { pal, ...regard(e, e.fx, e.fy), marche: e.marche, pose, p: pp, arme: sansArme ? null : arme,
        blesse: e.pv > 0 && e.pv < e.pvMax * 0.3, bouge: e._bouge, flash, s: e.type === 'libyen' ? 1.0 : 0.92, alpha, tps });
    } else if (e.type === 'druide') {
      if (e.etat === 'cache') return;
      // Il lève le bâton pour la foudre, le pointe pour les corbeaux, le brandit pour le souffle.
      let po = pose;
      if (e.etat === 'rugit') { po = 'prep'; pp = 1; }
      else if (e.etat === 'recup' && e.epuise) { po = 'touche'; pp = 0.25; }
      const lueurBaton = e.etat === 'prep' && e.att === 'foudre';
      if (lueurBaton) { ctx.fillStyle = 'rgba(190,230,255,' + (0.25 + Math.sin(tps * 25) * 0.15).toFixed(2) + ')'; disque(p[0], p[1] - 140, 21); }
      dHumain(p[0], p[1], { pal: PAL_DRUIDE, ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, arme: 'baton', blesse: false, bouge: e._bouge, flash, s: 1.4, alpha, tps });
    } else if (e.type === 'corbeau') {
      dCorbeauVolume(p[0], p[1], { ...regard(e, e.fx, e.fy), marche: e.marche, pose, p: pp, flash, alpha, tps });
    } else if (ia === 'braise') {
      // Il lève son tison, puis le lance : ensuite il a les mains vides jusqu'à ce qu'il en rallume un.
      const lance = (e.etat === 'prep' && pp > 0.35) || e.etat === 'frappe' || e.etat === 'recup';
      if (e.etat === 'prep') { pose = pp > 0.35 ? 'frappe' : 'prep'; pp = pp > 0.35 ? 1 : pp / 0.35; }
      dHumain(p[0], p[1], { pal: e.type === 'eubage' ? PAL_EUBAGE : PAL_BRAISE, ...regard(e, e.fx, e.fy), marche: e.marche, pose, p: pp, arme: e.type === 'eubage' ? 'encensoir' : lance ? null : 'tison', blesse: e.pv > 0 && e.pv < e.pvMax * 0.3, bouge: e._bouge, flash, s: 0.92, alpha, tps });
    } else if (e.type === 'cavalier') {
      // Le cavalier d'abord, assis : le loup, dessiné ensuite, cache ses jambes. Abattu, le loup tombe seul (le cavalier se relève à pied).
      const rg = regard(e, e.fx, e.fy), rp = e.etat === 'prep' ? 'prep' : e.etat === 'frappe' ? 'frappe' : 'repos';
      // Le cavalier se dessine au bon rang : après les pattes du fond, avant le corps du loup qui cache ses jambes.
      const cavalier = e.etat !== 'mort' ? (x, y) => dHumain(x, y + 7, { pal: PAL_CHASSEUR, gx: rg.gx, gy: rg.gy, marche: 0, pose: rp, p: pp, arme: 'femur', bouge: false, flash, s: 0.78 / 1.25, alpha: 1, tps }) : null;
      dLoupVolume(p[0], p[1], { pal: PAL_LOUP, ...rg, marche: e.marche, pose, p: pp, flash, s: 1.25, alpha, tps, cavalier });
    } else if (e.type === 'sanglier') dSanglierVolume(p[0], p[1], { ...regard(e, e.fx, e.fy), marche: e.marche, pose, p: pp, flash, alpha, tps });
    else if (ia === 'sonneur') {
      // Il porte la corne à la bouche pour appeler, et la garde à la main le reste du temps.
      dHumain(p[0], p[1], { pal: PAL_SONNEUR, ...regard(e, e.fx, e.fy), marche: e.marche, pose: e.etat === 'prep' || e.etat === 'frappe' ? 'viser' : pose, p: pp, arme: 'corne',
        blesse: e.pv > 0 && e.pv < e.pvMax * 0.3, bouge: e._bouge, flash, s: 0.95, alpha, tps });
      if (e.etat === 'prep' || e.etat === 'frappe') { ctx.strokeStyle = 'rgba(255,236,170,' + (0.5 + Math.sin(tps * 20) * 0.3).toFixed(2) + ')'; ctx.lineWidth = 2; for (const r of [10, 16]) { ctx.beginPath(); ctx.arc(p[0] + (o.miroir ? -14 : 14), p[1] - 58, r + (tps * 30) % 6, -0.7, 0.7); ctx.stroke(); } }
    } else if (ia === 'loup') dLoupVolume(p[0], p[1], { pal: e.type === 'molosse' ? PAL_MOLOSSE : e.type === 'dogue' ? PAL_DOGUE : e.type === 'rat' ? PAL_RAT : e.type === 'berger' ? PAL_BERGER : e.type === 'chat' ? PAL_CHAT : PAL_LOUP, ...regard(e, e.fx, e.fy), marche: e.marche, pose, p: pp, flash, s: e.type === 'molosse' ? 1.05 : e.type === 'chat' ? 0.7 : e.type === 'rat' ? 0.5 : 1, alpha, tps });
    else if (e.type === 'ours') {
      let po = pose, debout = false, gueule = e.etat === 'rugit';
      if (e.etat === 'rugit') { po = 'repos'; debout = true; pp = 1; }
      else if (e.etat === 'prep' && e.att === 'ecrase') debout = true;
      else if (e.etat === 'prep' && e.att === 'charge') { po = 'prepCharge'; gueule = true; }
      else if (e.etat === 'prep') po = 'repos';
      else if (e.etat === 'charge') po = 'charge';
      else if (e.etat === 'recup' || e.etat === 'touche') po = 'repos';
      dOursVolume(p[0], p[1], { ...regard(e, e.fx, e.fy), marche: e.marche, pose: po, p: pp, flash, alpha, debout, gueule, tps });
    } else {
      const lanceur = ia === 'lanceur', fr = e.type === 'frondeur', gau = e.type === 'gaulois';
      if (lanceur && e.etat === 'prep') pose = 'viser';
      const sansArme = lanceur && !fr && (e.etat === 'frappe' || e.etat === 'recup');
      dHumain(p[0], p[1], { pal: fr ? PAL_FRONDEUR : gau ? PAL_GAULOIS : lanceur ? PAL_LANCEUR : PAL_CHASSEUR, ...regard(e, e.fx, e.fy), marche: e.marche, pose, p: pp,
        arme: sansArme ? (lanceur && !fr && !gau ? 'propulseur' : null) : fr ? 'fronde' : gau ? 'epee' : lanceur ? (e.etat === 'prep' ? 'sagaie' : 'propulseur') : 'femur', blesse: e.pv > 0 && e.pv < e.pvMax * 0.3, bouge: e._bouge, flash, s: 0.92, alpha, tps });
    }
    if (e.etat !== 'mort') {
      const haut = HAUTEUR[e.type] || 70;
      if (!e.boss && e.pv < e.pvMax) barreVie(p[0], p[1] - haut, e.pv / e.pvMax, ia === 'briseur' ? 40 : 30);
      if (e.etat === 'prep') {
        ctx.fillStyle = '#ff4a3a'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('!', p[0], p[1] - haut - 6);
      }
    }
  }

  // La crue de la Seine pendant le combat contre Sigfred : une eau boueuse qui mange la rive et les deux bouts de l'arène.
  function crue(P, tps) {
    const c = P.crue;
    if (!c) return;
    const W = P.N.largeur, X0 = c.zx0 - 0.5, X1 = Math.min(P.N.longueur, c.zx1 + 0.6);
    const x0 = Math.max(X0, c.x0), x1 = Math.min(X1, c.x1), y1 = Math.min(W + 1.5, c.y1), bas = W + 1.5;
    const forme = () => solPoly([X0, -0.5, x0, -0.5, x0, y1, x1, y1, x1, -0.5, X1, -0.5, X1, bas, X0, bas], 0);
    forme();
    ctx.fillStyle = 'rgba(38,56,64,.93)'; ctx.fill();
    ctx.save(); forme(); ctx.clip();
    // Au bord, l'eau est basse et boueuse : une bande plus claire, qui laisse deviner le sol.
    const m = 0.7;
    solPoly([X0, -0.5, x0 + m, -0.5, x0 + m, y1 + m, x1 - m, y1 + m, x1 - m, -0.5, X1, -0.5, X1, y1 + m * 2.2, X0, y1 + m * 2.2], 0);
    ctx.fillStyle = 'rgba(96,98,72,.5)'; ctx.fill();
    // Des rides qui filent avec le courant.
    ctx.lineWidth = 1;
    for (let i = 0; i < 180; i++) {
      const gx = X0 + ((i * 7.31 + tps * (0.6 + (i % 3) * 0.3)) % (X1 - X0)), gy = -0.5 + ((i * 3.77) % (bas + 0.5));
      const a = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(tps * 2 + i));
      ctx.strokeStyle = 'rgba(170,196,204,' + a.toFixed(2) + ')';
      const p1 = proj(gx, gy, 0), p2 = proj(gx + 0.5 + (i % 4) * 0.2, gy, 0);
      ligne(p1[0], p1[1], p2[0], p2[1]);
    }
    ctx.restore();
    // L'écume au bord de l'eau, qui bat doucement.
    ctx.strokeStyle = 'rgba(225,225,205,' + (0.55 + Math.sin(tps * 4) * 0.2).toFixed(2) + ')'; ctx.lineWidth = 2;
    const bord = [[x0, -0.5], [x0, y1], [x1, y1], [x1, -0.5]];
    ctx.beginPath();
    bord.forEach(([x, y], i) => { const p = proj(x, y, 0); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.stroke();
  }

  // Les coups qui tombent sans attaquant à côté (voir majDangers dans jeu.js) : les cercles des flèches de Talbot,
  // la bande du boulet de la bombarde, et le feu de poix qui brûle sur le pont.
  function dangers(P, tps) {
    // Les ferrets de diamants de la reine, semés par Lord Bouquinquant : ils scintillent par terre.
    for (const f of P.ferrets || []) {
      const q = proj(f.x, f.y, 0.25 + Math.sin(tps * 4 + f.x) * 0.06);
      ctx.fillStyle = 'rgba(200,240,255,.35)'; disque(q[0], q[1], 9);
      ctx.fillStyle = '#c9a24a'; ctx.fillRect(q[0] - 0.8, q[1] - 10, 1.6, 6);
      ctx.fillStyle = '#eaf8ff'; poly([q[0], q[1] - 5, q[0] + 4, q[1], q[0], q[1] + 6, q[0] - 4, q[1]]);
      ctx.fillStyle = '#9ad4f0'; poly([q[0], q[1] - 5, q[0] + 4, q[1], q[0], q[1] + 6]);
      if (Math.sin(tps * 7 + f.y * 3) > 0.7) { ctx.fillStyle = '#ffffff'; ctx.fillRect(q[0] - 6, q[1] - 1, 12, 1); ctx.fillRect(q[0] - 0.5, q[1] - 7, 1, 12); }
    }
    for (const g of P.dangers || []) {
      if (!g.tombe) {
        const k = Math.min(1, g.t / g.dur);
        ctx.fillStyle = 'rgba(240,140,30,' + (0.14 + k * 0.3).toFixed(2) + ')';
        ctx.strokeStyle = 'rgba(255,190,80,' + (0.4 + k * 0.5).toFixed(2) + ')'; ctx.lineWidth = 1.5;
        if (g.k === 'rang') {
          // Le feu de rang : une bande en travers de l'arène, la mèche qui court d'un bout à l'autre.
          solPoly([g.x0, g.y - g.larg / 2, g.x1, g.y - g.larg / 2, g.x1, g.y + g.larg / 2, g.x0, g.y + g.larg / 2], 0); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,225,170,.35)'; const xm = g.x0 + (g.x1 - g.x0) * k;
          solPoly([g.x0, g.y - g.larg / 2, xm, g.y - g.larg / 2, xm, g.y + g.larg / 2, g.x0, g.y + g.larg / 2], 0); ctx.fill();
        } else if (g.k === 'bande') {
          const zd = P.zone ? P.zone.def : { x0: g.x - 8, x1: g.x + 8 }, a = g.x - g.larg / 2, b = g.x + g.larg / 2, pts = [];
          for (let y = -3; y <= P.N.largeur + 3; y += 1) pts.push(a, y);
          for (let y = P.N.largeur + 3; y >= -3; y -= 1) pts.push(b, y);
          solPoly(pts, 0); ctx.fill(); ctx.stroke();
          // Une flèche de lumière qui remplit la bande dans le sens du tir.
          ctx.fillStyle = 'rgba(255,225,170,.35)';
          solPoly([a, -3, b, -3, b, -3 + (P.N.largeur + 6) * k, a, -3 + (P.N.largeur + 6) * k], 0); ctx.fill();
        } else {
          if (g.effet === 'roulette') {
            // Une case de la roulette : un disque rouge ou noir, cerclé d'or ; elle clignote juste avant de sauter.
            const cl = k > 0.8 && Math.floor(tps * 14) % 2 === 0;
            ctx.fillStyle = g.coul === 'rouge' ? 'rgba(200,40,34,' + (0.45 + k * 0.3).toFixed(2) + ')' : 'rgba(20,18,20,' + (0.5 + k * 0.3).toFixed(2) + ')';
            if (cl) ctx.fillStyle = 'rgba(255,220,140,.7)';
            ctx.strokeStyle = 'rgba(224,184,74,.95)'; ctx.lineWidth = 2;
          }
          cercleSol(g.x, g.y, g.r); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,235,200,.85)'; ctx.lineWidth = 2; cercleSol(g.x, g.y, g.r * k); ctx.stroke();
          // L'obus qui siffle en tombant : il descend du ciel au-dessus de son cercle.
          if (g.effet === 'obus' && k > 0.55) { const q = proj(g.x, g.y, (1 - k) * 14); ctx.fillStyle = '#3a3c36'; ovale(q[0], q[1] - 4, 2.6, 6); ctx.fillStyle = '#6a6c62'; ovale(q[0] - 0.8, q[1] - 6, 1, 3); }
          // La pendule à coucou posée au sol : sa petite maison de bois, le cadran, l'aiguille qui tourne de plus en plus vite.
          if (g.effet === 'pendule') {
            const q0 = proj(g.x, g.y, 0), tremble = k > 0.75 ? Math.sin(tps * 60) * 1.2 : 0;
            ctx.save(); ctx.translate(q0[0], q0[1]); ctx.scale(1.7, 1.7); ctx.translate(-q0[0], -q0[1]);
            const q = q0, x0 = q[0] + tremble;
            ctx.fillStyle = '#5a3a22'; poly([x0 - 7, q[1], x0 + 7, q[1], x0 + 7, q[1] - 14, x0, q[1] - 21, x0 - 7, q[1] - 14]);
            ctx.fillStyle = '#7a5232'; poly([x0 - 9, q[1] - 13, x0, q[1] - 22, x0 + 9, q[1] - 13, x0 + 8, q[1] - 12, x0, q[1] - 19, x0 - 8, q[1] - 12]);
            ctx.fillStyle = '#f2ede0'; disque(x0, q[1] - 8, 4.2);
            const an = tps * (4 + k * 30);
            ctx.strokeStyle = '#2a1e16'; ctx.lineWidth = 1; ligne(x0, q[1] - 8, x0 + Math.cos(an) * 3.4, q[1] - 8 + Math.sin(an) * 3.4);
            ctx.fillStyle = '#2a1e16'; ctx.fillRect(x0 - 1.5, q[1] - 17, 3, 3);
            ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 0.8; ligne(x0 - 2, q[1], x0 - 2, q[1] + 5); ligne(x0 + 2, q[1], x0 + 2, q[1] + 7);
            if (k > 0.85) { ctx.fillStyle = '#f2d36a'; poly([x0 - 1.5, q[1] - 16, x0 + 5, q[1] - 15, x0 - 1.5, q[1] - 14]); }
            ctx.restore();
          }
          // Les flèches en l'air, juste avant de tomber.
          if (g.effet === 'fleche' && k > 0.6) {
            const z = (1 - k) * 8, q = proj(g.x, g.y, z);
            ctx.strokeStyle = '#4a321e'; ctx.lineWidth = 1.3;
            for (const [ox, oy] of [[-4, 0], [3, -3], [1, 4]]) { ligne(q[0] + ox, q[1] + oy - 10, q[0] + ox + 2, q[1] + oy); }
          }
        }
      } else if (g.effet === 'gaz') {
        // Le nuage de gaz : des volutes jaune-vert qui roulent sur le sol et dérivent.
        const vie = 1 - (g.t - g.dur) / g.reste, a = Math.min(1, vie * 3);
        for (let i = 0; i < 9; i++) {
          const an = i * 0.7 + tps * 0.5, rr = g.r * (0.25 + 0.6 * ((i * 0.37) % 1)), q = proj(g.x + Math.cos(an) * rr, g.y + Math.sin(an) * rr, 0.3 + (i % 3) * 0.25);
          ctx.fillStyle = 'rgba(' + (170 + (i % 3) * 15) + ',200,90,' + (0.22 * a).toFixed(2) + ')'; disque(q[0], q[1], 14 + (i % 4) * 4);
        }
        ctx.strokeStyle = 'rgba(200,230,110,' + (0.5 * a).toFixed(2) + ')'; ctx.lineWidth = 1.5; cercleSol(g.x, g.y, g.r); ctx.stroke();
      } else if (g.effet === 'glace') {
        // La glace brisée : un trou d'eau noire et glacée, des plaques de glace qui flottent, des fissures autour.
        const vie = 1 - (g.t - g.dur) / g.reste, a = Math.min(1, vie * 4);
        ctx.strokeStyle = 'rgba(230,244,255,' + (0.7 * a).toFixed(2) + ')'; ctx.lineWidth = 1.2;
        for (let i = 0; i < 7; i++) { const an = i * 0.9 + g.x, q0 = proj(g.x + Math.cos(an) * g.r, g.y + Math.sin(an) * g.r, 0), q1 = proj(g.x + Math.cos(an + 0.2) * g.r * 1.45, g.y + Math.sin(an + 0.2) * g.r * 1.45, 0); ligne(q0[0], q0[1], q1[0], q1[1]); }
        cercleSol(g.x, g.y, g.r); ctx.fillStyle = 'rgba(20,40,60,' + (0.85 * a).toFixed(2) + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(240,250,255,' + (0.9 * a).toFixed(2) + ')'; ctx.lineWidth = 2; ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const an = i * 1.7 + g.y + Math.sin(tps * 0.6 + i) * 0.2, rr = g.r * 0.5, q = proj(g.x + Math.cos(an) * rr, g.y + Math.sin(an) * rr, 0);
          ctx.fillStyle = 'rgba(220,238,248,' + (0.85 * a).toFixed(2) + ')'; poly([q[0] - 5, q[1], q[0] - 1, q[1] - 2.5, q[0] + 5, q[1] - 1, q[0] + 2, q[1] + 2.5]);
        }
      } else if (g.effet === 'fromage') {
        // La fondue renversée : une flaque jaune qui fume et fait des bulles, puis refroidit.
        const vie = 1 - (g.t - g.dur) / g.reste, a = Math.min(1, vie * 4);
        cercleSol(g.x, g.y, g.r); ctx.fillStyle = 'rgba(232,196,80,' + (0.82 * a).toFixed(2) + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(180,130,40,' + (0.8 * a).toFixed(2) + ')'; ctx.lineWidth = 2; ctx.stroke();
        cercleSol(g.x - 0.2, g.y - 0.15, g.r * 0.6); ctx.fillStyle = 'rgba(255,236,150,' + (0.55 * a).toFixed(2) + ')'; ctx.fill();
        for (let i = 0; i < 6; i++) {
          const an = i * 2.4 + g.y, rr = g.r * (0.2 + 0.7 * ((i * 0.41) % 1)), q = proj(g.x + Math.cos(an) * rr, g.y + Math.sin(an) * rr, 0);
          const f = (tps * 0.9 + i * 0.17) % 1;
          ctx.strokeStyle = 'rgba(255,246,200,' + (0.8 * a * (1 - f)).toFixed(2) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(q[0], q[1], 1 + f * 3, 0, 6.283); ctx.stroke();
          ctx.strokeStyle = 'rgba(240,240,230,' + (0.35 * a * (1 - f)).toFixed(2) + ')'; ligne(q[0], q[1] - 4 - f * 14, q[0] + Math.sin(tps * 3 + i) * 3, q[1] - 10 - f * 14);
        }
      } else if (g.effet === 'poix') {
        // Le feu de poix : une flaque noire qui brûle, puis s'éteint.
        const vie = 1 - (g.t - g.dur) / g.reste, a = Math.min(1, vie * 4);
        cercleSol(g.x, g.y, g.r); ctx.fillStyle = 'rgba(28,16,10,' + (0.75 * a).toFixed(2) + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,120,30,' + (0.6 * a).toFixed(2) + ')'; ctx.lineWidth = 2; ctx.stroke();
        for (let i = 0; i < 9; i++) {
          const an = i * 2.4 + g.x, rr = g.r * (0.2 + 0.75 * ((i * 0.37) % 1)), q = proj(g.x + Math.cos(an) * rr, g.y + Math.sin(an) * rr, 0);
          const f = 0.5 + 0.5 * Math.sin(tps * 10 + i * 1.9), h = (9 + 12 * f) * a;
          ctx.fillStyle = 'rgba(255,110,30,' + (0.8 * a).toFixed(2) + ')'; poly([q[0] - 4, q[1], q[0], q[1] - h, q[0] + 4, q[1]]);
          ctx.fillStyle = 'rgba(255,220,120,' + (0.85 * a).toFixed(2) + ')'; poly([q[0] - 2, q[1], q[0] + 0.5, q[1] - h * 0.6, q[0] + 2, q[1]]);
        }
        const c0 = proj(g.x, g.y, 0); lueur(c0[0], c0[1], 70, 0.25 * a);
      }
    }
  }

  // Les zones rouges qui annoncent un coup.
  function annonces(P) {
    for (const e of P.ennemis) {
      if (e.etat !== 'prep' || !e.forme) continue;
      const f = e.forme, k = Math.min(1, e.t / e.dur), ang = Math.atan2(e.ay, e.ax);
      ctx.fillStyle = 'rgba(214,52,38,' + (0.14 + k * 0.3).toFixed(2) + ')';
      ctx.strokeStyle = 'rgba(255,90,70,' + (0.35 + k * 0.5).toFixed(2) + ')';
      ctx.lineWidth = 1.5;
      if (f.imparable) {
        // Un coup qu'on ne pare pas : l'annonce est orange, pour qu'on sache qu'il faut s'écarter.
        ctx.fillStyle = 'rgba(240,140,30,' + (0.16 + k * 0.32).toFixed(2) + ')';
        ctx.strokeStyle = 'rgba(255,190,80,' + (0.4 + k * 0.5).toFixed(2) + ')';
      }
      if (f.k === 'eventail') {
        for (let i = 0; i < f.n; i++) {
          const a = ang + (i - (f.n - 1) / 2) * f.arc;
          couloirSol(e.x, e.y, Math.cos(a), Math.sin(a), f.lon, 0.75); ctx.fill(); ctx.stroke();
        }
      } else if (f.k === 'secteur') { secteurSol(e.x, e.y, ang, f.arc, f.r + 0.35, 0); ctx.fill(); ctx.stroke(); }
      else if (f.k === 'couloir') { couloirSol(e.x, e.y, e.ax, e.ay, f.lon, f.larg); ctx.fill(); ctx.stroke(); }
      else {
        const cx = f.x === undefined ? e.x : f.x, cy = f.y === undefined ? e.y : f.y;
        cercleSol(cx, cy, f.r + 0.3); ctx.fill(); ctx.stroke();
        // Un second cercle se remplit : quand il touche le bord, le coup tombe.
        ctx.strokeStyle = 'rgba(255,225,205,.85)'; ctx.lineWidth = 2;
        cercleSol(cx, cy, (f.r + 0.3) * k); ctx.stroke();
      }
    }
  }

  // Ce qui vole avant de retomber : le rocher que le mammouth lance avec sa trompe, le tison du Porte-braise.
  function rochers(P) {
    for (const e of P.ennemis) {
      if (e.etat !== 'prep' || (e.att !== 'roc' && e.att !== 'tison')) continue;
      const f = e.forme, k = Math.min(1, e.t / e.dur), v = Math.max(0, (k - 0.35) / 0.65);
      if (e.att === 'tison') {
        if (v <= 0) continue;
        for (let i = 3; i >= 0; i--) {
          const w = Math.max(0, v - i * 0.045), p = proj(e.x + (f.x - e.x) * w, e.y + (f.y - e.y) * w, 1.7 * (1 - w) + Math.sin(w * Math.PI) * 2.6);
          ctx.fillStyle = i ? 'rgba(255,150,50,' + (0.5 - i * 0.12).toFixed(2) + ')' : '#e2561e'; disque(p[0], p[1], 7 - i * 1.2);
          if (!i) { ctx.fillStyle = '#ffe07a'; disque(p[0], p[1] - 1, 3.2); }
        }
        continue;
      }
      const x = e.x + (f.x - e.x) * v, y = e.y + (f.y - e.y) * v, z = 3.6 * (1 - v) + Math.sin(v * Math.PI) * 3.2;
      const p = proj(x, y, z);
      ctx.fillStyle = '#5d564b'; disque(p[0], p[1], 12);
      ctx.fillStyle = '#8a8172'; disque(p[0] - 3, p[1] - 4, 6.5);
    }
  }

  function dButin(b, tps) {
    const p = proj(b.x, b.y, b.z), fl = Math.sin(tps * 4 + b.x * 3) * 2.5 - 6;
    const x = p[0], y = p[1] + (b.z > 0 ? 0 : fl);
    const EP = OA.epoque();
    if (b.k === 'or') {
      if (EP.piece === 'coquillage') {
        ctx.fillStyle = '#c8b494'; poly([x - 5, y + 1, x - 3, y - 5, x + 3, y - 5, x + 5, y + 1, x, y + 3]);
        ctx.fillStyle = '#f0e2c4'; poly([x - 3, y, x - 2, y - 4, x + 2, y - 4, x + 3, y]);
        ctx.strokeStyle = '#a08868'; ctx.lineWidth = 0.7; ligne(x, y + 2, x - 2, y - 4); ligne(x, y + 2, x + 2, y - 4);
      } else if (EP.piece === 'credit') {
        // Un crédit : une petite puce hexagonale qui luit.
        ctx.fillStyle = '#1e5a7a'; poly([x - 5, y - 1, x - 2.5, y - 5, x + 2.5, y - 5, x + 5, y - 1, x + 2.5, y + 3, x - 2.5, y + 3]);
        ctx.fillStyle = '#6ae0ff'; poly([x - 3.5, y - 1, x - 1.8, y - 3.8, x + 1.8, y - 3.8, x + 3.5, y - 1, x + 1.8, y + 1.8, x - 1.8, y + 1.8]);
        ctx.fillStyle = '#e8fbff'; ctx.fillRect(x - 1, y - 2, 2, 2);
      } else if (EP.piece === 'billet') {
        ctx.fillStyle = '#5a7a5a'; poly([x - 7, y - 2, x + 1, y - 6, x + 7, y - 2, x - 1, y + 2]);
        ctx.fillStyle = '#b8d0a8'; poly([x - 5, y - 2, x + 1, y - 5, x + 5, y - 2, x - 1, y + 1]);
        ctx.fillStyle = '#5a7a5a'; disque(x, y - 2, 1.4);
      } else {
        const [c1, c2] = EP.piece === 'bronze' ? ['#8a5a26', '#d09a5a'] : EP.piece === 'argent' ? ['#8a8a92', '#e4e4ea'] : ['#b8861d', '#ffd95a'];
        ctx.fillStyle = c1; ovale(x, y - 1, 5, 3.6); ctx.fillRect(x - 5, y - 1, 10, 1.6); ovale(x, y + 0.6, 5, 3.6);
        ctx.fillStyle = c2; ovale(x, y - 1.4, 4, 2.7); ctx.fillStyle = c1; ovale(x + 0.4, y - 1.4, 1.8, 1.2);
      }
    } else if (b.k === 'grenade') {
      ctx.fillStyle = 'rgba(220,220,180,.25)'; disque(x, y - 4, 10);
      ctx.fillStyle = '#3e4434'; disque(x, y - 4, 5); ctx.fillStyle = '#5e6650'; disque(x - 1.5, y - 5.5, 2.2);
      ctx.strokeStyle = '#2a2e22'; ctx.lineWidth = 0.8; ligne(x - 5, y - 4, x + 5, y - 4); ligne(x, y - 9, x, y + 1);
      ctx.fillStyle = '#9a9a8a'; ctx.fillRect(x - 1.2, y - 11, 2.4, 3);
    } else if (b.k === 'potion') {
      const pt = EP.potion;
      if (pt === 'injecteur') {
        // Un injecteur de nano-soins : un stylo blanc, une fenêtre où brille le liquide vert.
        ctx.save(); ctx.translate(x, y - 6); ctx.rotate(-0.5);
        ctx.fillStyle = '#9aa4b0'; ctx.fillRect(-10, -2.6, 20, 5.2); ctx.fillStyle = '#e8ecf0'; ctx.fillRect(-10, -2.6, 20, 2.6);
        ctx.fillStyle = '#5aff9a'; ctx.fillRect(-3, -1.6, 8, 3.2); ctx.fillStyle = '#2a3442'; ctx.fillRect(-12, -1.6, 2.4, 3.2); ctx.fillStyle = '#c8d0d8'; ctx.fillRect(10, -0.6, 4, 1.2);
        ctx.restore();
      } else if (pt === 'trousse') {
        // Une trousse de secours : boîte blanche, croix rouge.
        ctx.fillStyle = '#a8a494'; poly([x - 7, y - 3, x - 7, y - 12, x + 7, y - 12, x + 7, y - 3, x, y + 1]);
        ctx.fillStyle = '#ece8dc'; ctx.fillRect(x - 7, y - 14, 14, 10);
        ctx.fillStyle = '#c8322a'; ctx.fillRect(x - 1.5, y - 12.5, 3, 7); ctx.fillRect(x - 3.5, y - 10.5, 7, 3);
      } else if (pt === 'fiole' || pt === 'flacon') {
        // Une fiole de verre (ronde) ou un flacon (carré), le bouchon de liège, le remède rouge dedans.
        ctx.fillStyle = 'rgba(200,230,240,.55)'; if (pt === 'fiole') ovale(x, y - 5, 6.5, 6.5); else ctx.fillRect(x - 5.5, y - 13, 11, 13);
        ctx.fillRect(x - 2, y - 17, 4, 6);
        ctx.fillStyle = pt === 'fiole' ? '#b02a5a' : '#c8402a'; if (pt === 'fiole') ovale(x, y - 3.5, 5, 4.6); else ctx.fillRect(x - 4.5, y - 8, 9, 7.5);
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - 3.5, y - 10, 1.4, 4);
        ctx.fillStyle = '#a07a4a'; ctx.fillRect(x - 2.4, y - 19.5, 4.8, 3);
      } else if (pt === 'corne') {
        // Une corne à boire, cerclée de bronze.
        ctx.fillStyle = '#d8c8a0'; poly([x - 8, y - 14, x - 3, y - 15, x + 6, y - 2, x + 8, y + 1, x + 4, y + 1]);
        ctx.fillStyle = '#a88a5a'; poly([x - 3, y - 15, x + 6, y - 2, x + 8, y + 1, x + 7, y - 4]);
        ctx.fillStyle = '#c9a24a'; poly([x - 8.5, y - 15, x - 2.5, y - 16, x - 2, y - 13.5, x - 8, y - 12.5]);
      } else if (pt === 'pot') {
        // Un pot de baume en terre cuite, fermé d'un linge.
        ctx.fillStyle = '#8a4a2a'; ovale(x, y - 5, 7, 6.5); ctx.fillStyle = '#b5633a'; ovale(x - 1, y - 6, 5.5, 5);
        ctx.fillStyle = '#e8e0cc'; ovale(x, y - 11, 6, 2.6); ctx.fillStyle = '#c8322a'; ctx.fillRect(x - 6, y - 10.5, 12, 1.4);
      } else {
        ctx.fillStyle = '#7a4a2e'; ovale(x, y - 4, 7.5, 8.5); ctx.fillRect(x - 2.5, y - 17, 5, 6);
        ctx.fillStyle = '#d6452f'; ovale(x, y - 3, 4.6, 5); ctx.fillStyle = '#e9e3d2'; ctx.fillRect(x - 3.5, y - 18.5, 7, 2.5);
      }
    } else if (b.k === 'soin' && EP.soin === 'pain') {
      // Une miche de pain et de quoi l'accompagner, sur un linge.
      ctx.fillStyle = '#d8ccb0'; poly([x - 11, y - 2, x + 2, y - 7, x + 12, y - 2, x - 1, y + 3]);
      ctx.fillStyle = '#8a5a26'; ovale(x - 2, y - 6, 7.5, 5.5); ctx.fillStyle = '#c0843c'; ovale(x - 3, y - 7.5, 5.5, 3.5);
      ctx.fillStyle = '#b84a3a'; ovale(x + 6, y - 3, 4, 2.6); ctx.fillStyle = '#e8b0a0'; ovale(x + 6, y - 3.6, 2.4, 1.4);
      lumiere(x, y - 4, 50, 0.35, 0.5);
    } else if (b.k === 'soin' && EP.soin === 'tube') {
      // Une purée en tube : un tube d'aluminium, l'étiquette orange.
      ctx.save(); ctx.translate(x, y - 4); ctx.rotate(0.3);
      ctx.fillStyle = '#a8b0b8'; poly([-11, -3, 8, -4.5, 8, 4.5, -11, 3]); ctx.fillStyle = '#d8dde2'; poly([-11, -3, 8, -4.5, 8, 0, -11, 0]);
      ctx.fillStyle = '#e8803a'; ctx.fillRect(-5, -3.6, 8, 7.2); ctx.fillStyle = '#2a3442'; ctx.fillRect(8, -2, 4, 4);
      ctx.restore();
      lumiere(x, y - 4, 50, 0.35, 0.5);
    } else if (b.k === 'soin' && EP.soin === 'boite') {
      // Une boîte de conserve ouverte, et un biscuit.
      ctx.fillStyle = '#6a6a5a'; ctx.fillRect(x - 6, y - 10, 12, 10); ovale(x, y, 6, 2.4);
      ctx.fillStyle = '#9a9a88'; ovale(x, y - 10, 6, 2.4); ctx.fillStyle = '#a0583a'; ovale(x, y - 10, 4.6, 1.6);
      ctx.fillStyle = '#5a7a4a'; ctx.fillRect(x - 6, y - 7, 12, 3);
      ctx.fillStyle = '#d8b47a'; ctx.fillRect(x + 6, y - 4, 7, 5); ctx.fillStyle = '#a8844a'; for (const k of [0, 3]) disque(x + 8 + k, y - 1.5, 0.7);
      lumiere(x, y - 4, 50, 0.35, 0.5);
    } else if (b.k === 'soin') {
      // Un gigot rôti, os blanc et viande dorée.
      ctx.fillStyle = '#efe7d2'; ctx.fillRect(x + 3, y - 6, 8, 3); ctx.fillRect(x + 10, y - 8, 3, 3); ctx.fillRect(x + 10, y - 3, 3, 3);
      ctx.fillStyle = '#7a3418'; ovale(x - 3, y - 5, 8, 6);
      ctx.fillStyle = '#b45a26'; ovale(x - 4, y - 6.5, 6, 4);
      ctx.fillStyle = '#e39a52'; ctx.fillRect(x - 7, y - 9, 4, 2);
      lumiere(x, y - 4, 50, 0.35, 0.5);
    } else if (b.k === 'objet') {
      ctx.fillStyle = 'rgba(255,220,130,.28)'; disque(x, y - 6, 15);
      if (b.id === 'viande') { ctx.fillStyle = '#9b3b2a'; ovale(x - 1, y - 7, 9, 6.5); ctx.strokeStyle = '#ece5d3'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ligne(x + 5, y - 5, x + 12, y - 1); ctx.lineCap = 'butt'; }
      else if (b.id === 'peau') { ctx.fillStyle = '#5a4334'; poly([x - 11, y - 13, x - 3, y - 10, x + 5, y - 14, x + 11, y - 7, x + 7, y, x - 7, y + 1, x - 12, y - 6]); ctx.fillStyle = '#8a6c55'; ovale(x, y - 6, 5, 3.5); }
      else if (b.id === 'herbe') { ctx.strokeStyle = '#6fbf5a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ligne(x, y, x - 6, y - 14); ligne(x, y, x, y - 17); ligne(x, y, x + 6, y - 13); ctx.lineCap = 'butt'; }
      else if (b.id === 'bouclier') {
        // Un scutum posé debout : rouge, bombé, bordé de fer, l'umbo de bronze au centre.
        ctx.fillStyle = '#5a3d26'; poly([x - 7, y - 21, x + 9, y - 19, x + 9, y + 1, x - 7, y - 1]);
        ctx.fillStyle = '#e8e2d4'; poly([x - 8, y - 22, x + 7, y - 20, x + 7, y + 1, x - 8, y - 1]);
        ctx.fillStyle = '#a52a1f'; poly([x - 6.5, y - 20.5, x + 5.5, y - 18.8, x + 5.5, y - 0.4, x - 6.5, y - 2]);
        ctx.fillStyle = '#c9493a'; poly([x - 6.5, y - 20.5, x - 2.5, y - 20, x - 2.5, y - 1.5, x - 6.5, y - 2]);
        ctx.fillStyle = '#c9a24a'; ctx.fillRect(x - 6.5, y - 11.5, 12, 1.6); disque(x - 0.5, y - 10.2, 3.2);
        ctx.fillStyle = '#f0d68a'; disque(x - 1.3, y - 11, 1.2);
      } else if (b.id === 'pizza') {
        ctx.fillStyle = '#c8803a'; poly([x - 8, y - 2, x + 8, y - 2, x, y - 16]); ctx.fillStyle = '#e8c050'; poly([x - 6, y - 3.5, x + 6, y - 3.5, x, y - 14]);
        ctx.fillStyle = '#c8302a'; disque(x - 2, y - 6, 1.6); disque(x + 2, y - 9, 1.6);
      } else if (b.id === 'combi') {
        ctx.fillStyle = '#2e6a9a'; poly([x - 8, y - 16, x + 8, y - 16, x + 6, y - 2, x - 6, y - 2]); ctx.fillStyle = '#e8ecf0'; ctx.fillRect(x - 8, y - 16, 16, 3);
        ctx.fillStyle = '#8ae0ff'; for (const k of [-4, 0, 4]) ctx.fillRect(x + k - 1, y - 11, 2, 6);
      } else if (b.id === 'soda') {
        ctx.fillStyle = '#d83a6a'; ctx.fillRect(x - 4, y - 16, 8, 14); ctx.fillStyle = '#c8ced6'; ovale(x, y - 16, 4, 1.6);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2.5, y - 12, 1.5, 8); ctx.fillStyle = 'rgba(200,230,255,.7)'; disque(x + 6, y - 20, 2); disque(x + 3, y - 25, 1.5);
      } else if (b.id === 'ration') {
        // Une miche de pain de blé et un morceau de lard, sur un linge.
        ctx.fillStyle = '#d8ccb0'; poly([x - 11, y - 2, x + 2, y - 7, x + 12, y - 2, x - 1, y + 3]);
        ctx.fillStyle = '#8a5a26'; ovale(x - 2, y - 6, 7.5, 5.5); ctx.fillStyle = '#c0843c'; ovale(x - 3, y - 7.5, 5.5, 3.5);
        ctx.strokeStyle = '#6e4519'; ctx.lineWidth = 1; ligne(x - 6, y - 7, x + 2, y - 5); ligne(x - 6, y - 4, x + 2, y - 8);
        ctx.fillStyle = '#e9d6c4'; poly([x + 4, y - 6, x + 10, y - 5, x + 9, y - 1, x + 4, y - 2]); ctx.fillStyle = '#b7614a'; ctx.fillRect(x + 4, y - 4, 6, 1.4);
      } else if (b.id === 'galette') {
        // Une galette de seigle et une tranche de lard.
        ctx.fillStyle = '#5a3a1e'; ovale(x, y - 6, 9, 5.5); ctx.fillStyle = '#8a5a2e'; ovale(x - 1, y - 7.5, 7, 3.6);
        ctx.fillStyle = '#6a4424'; for (const [a, c] of [[-3, -8], [1, -7], [3, -9]]) ctx.fillRect(x + a, y + c, 1.4, 1);
        ctx.fillStyle = '#e8c8b8'; poly([x + 4, y - 12, x + 12, y - 10, x + 11, y - 6, x + 3, y - 8]); ctx.fillStyle = '#b8584a'; poly([x + 4, y - 10, x + 11.5, y - 8.4, x + 11, y - 6, x + 3, y - 8]);
      } else if (b.id === 'broigne') {
        // Une tunique de cuir couverte d'anneaux de fer.
        ctx.fillStyle = '#4a3020'; poly([x - 11, y - 16, x - 5, y - 18, x + 5, y - 18, x + 11, y - 16, x + 9, y - 10, x + 7, y - 11, x + 7, y, x - 7, y, x - 7, y - 11, x - 9, y - 10]);
        ctx.fillStyle = '#8a9096'; for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) disque(x - 5.5 + k * 2.8 + (r % 2) * 1.4, y - 14 + r * 3, 1.1);
        ctx.fillStyle = '#c9a24a'; ctx.fillRect(x - 7, y - 5, 14, 1.6);
      } else if (b.id === 'eperons') {
        // Deux éperons de fer, la molette en étoile.
        ctx.strokeStyle = '#8a9096'; ctx.lineWidth = 2;
        for (const d of [-5, 5]) { ctx.beginPath(); ctx.arc(x + d, y - 8, 4.5, 0.3, Math.PI - 0.3); ctx.stroke(); ligne(x + d, y - 3.5, x + d, y + 1); ctx.fillStyle = '#d0d6da'; for (let k = 0; k < 6; k++) { const a = k * 1.047; ctx.fillRect(x + d + Math.cos(a) * 2.2 - 0.6, y + 2 + Math.sin(a) * 2.2 - 0.6, 1.2, 1.2); } }
      } else if (b.id === 'posca') {
        // Une gourde de cuir à bouchon, avec sa lanière.
        ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y - 13, 7, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        ctx.fillStyle = '#6e4628'; ovale(x, y - 5, 7.5, 7); ctx.fillStyle = '#8f5f36'; ovale(x - 2, y - 7, 4, 3.5);
        ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 2, y - 15, 4, 4); ctx.fillStyle = '#c9a24a'; ctx.fillRect(x - 2.5, y - 12, 5, 1.5);
      }
    } else if (b.k === 'arme') {
      ctx.fillStyle = 'rgba(255,225,140,.35)'; disque(x, y - 14, 22);
      dArme(b.id, x - 8, y - 2, -0.95, (k) => PAL_HEROS[k]);
    } else if (b.k === 'fin' && b.id === 'anneau') {
      // L'anneau d'or d'Hannibal, tombé dans l'herbe : il tourne doucement sur lui-même.
      lueur(x, p[1], 110, 0.45 + Math.sin(tps * 4) * 0.1);
      const k = Math.abs(Math.cos(tps * 1.6)), yy = p[1] - 18 + Math.sin(tps * 2.4) * 2;
      ctx.strokeStyle = '#8a6a1e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, yy, Math.max(1.5, 10 * k), 10, 0, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = '#f0cc62'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(x, yy, Math.max(1.2, 10 * k), 10, 0, 0, 6.2832); ctx.stroke();
      ctx.fillStyle = '#b8243a'; disque(x + 10 * k * 0.1, yy - 10, 3.2); ctx.fillStyle = '#ff8a9a'; ctx.fillRect(x - 1, yy - 12, 1.5, 1.5);
    } else if (b.k === 'fin' && b.id === 'aigle') {
      lueur(x, p[1], 120, 0.42 + Math.sin(tps * 4) * 0.08);
      dAigle(x, p[1], tps);
    } else if (b.k === 'fin' && b.id === 'reliquaire') {
      // Le reliquaire de saint Germain, sauvé du pillage : une petite châsse d'or, toit en bâtière, pierres serties.
      lueur(x, p[1], 120, 0.45 + Math.sin(tps * 4) * 0.08);
      const yy = p[1] - 14 + Math.sin(tps * 2.4) * 2;
      ctx.fillStyle = '#8a6a1e'; ctx.fillRect(x - 12, yy - 8, 24, 13); ctx.fillStyle = '#e0bc5a'; ctx.fillRect(x - 11, yy - 7, 22, 11);
      ctx.fillStyle = '#8a6a1e'; poly([x - 13, yy - 8, x + 13, yy - 8, x + 9, yy - 17, x - 9, yy - 17]); ctx.fillStyle = '#f0d27a'; poly([x - 11, yy - 9, x + 11, yy - 9, x + 8, yy - 16, x - 8, yy - 16]);
      ctx.fillStyle = '#b8243a'; disque(x - 6, yy - 2, 2); ctx.fillStyle = '#2a5ab8'; disque(x, yy - 2, 2); ctx.fillStyle = '#2a8a4a'; disque(x + 6, yy - 2, 2);
      ctx.fillStyle = '#fff2c0'; ctx.fillRect(x - 0.8, yy - 24, 1.6, 7); ctx.fillRect(x - 3, yy - 22, 6, 1.6);
    } else if (b.k === 'fin' && b.id === 'etendard') {
      // L'étendard au corbeau de Sigfred, jeté à terre : le corbeau noir sur la soie blanche.
      lueur(x, p[1], 120, 0.42 + Math.sin(tps * 4) * 0.08);
      ctx.strokeStyle = '#4a321e'; ctx.lineWidth = 2.6; ligne(x - 14, p[1] - 2, x + 10, p[1] - 42);
      const on = Math.sin(tps * 3) * 2;
      ctx.fillStyle = '#d8d0bc'; poly([x + 8, p[1] - 38, x + 6, p[1] - 22, x + 26, p[1] - 18 + on, x + 34, p[1] - 30 + on]);
      ctx.fillStyle = '#efe8d6'; poly([x + 8, p[1] - 38, x + 7, p[1] - 30, x + 30, p[1] - 26 + on, x + 34, p[1] - 30 + on]);
      ctx.fillStyle = '#16141a'; poly([x + 13, p[1] - 27, x + 18, p[1] - 33, x + 22, p[1] - 30, x + 28, p[1] - 33, x + 25, p[1] - 26, x + 19, p[1] - 23]);
      for (let k = 0; k < 5; k++) { ctx.fillStyle = '#b0281e'; ctx.fillRect(x + 7 + k * 5.4, p[1] - 20 + on * k / 5 + k * 0.6, 2, 4); }
    } else if (b.k === 'fin' && (b.id === 'banniere' || b.id === 'lys')) {
      // La bannière de Talbot, jetée à terre (croix de saint Georges), ou l'étendard blanc de Jeanne, semé de lis, qui passe le pont.
      const lys = b.id === 'lys';
      lueur(x, p[1], 120, 0.42 + Math.sin(tps * 4) * 0.08);
      ctx.strokeStyle = '#4a321e'; ctx.lineWidth = 2.6; ligne(x - 14, p[1] - 2, x + 10, p[1] - 42);
      const on = Math.sin(tps * 3) * 2;
      ctx.fillStyle = '#cfc8b8'; poly([x + 8, p[1] - 38, x + 6, p[1] - 20, x + 32, p[1] - 16 + on, x + 36, p[1] - 32 + on]);
      ctx.fillStyle = '#f2ede2'; poly([x + 8, p[1] - 38, x + 7, p[1] - 30, x + 33, p[1] - 27 + on, x + 36, p[1] - 32 + on]);
      if (lys) { ctx.fillStyle = '#d8a83a'; for (const [a, c0] of [[13, -31], [21, -29], [29, -27], [16, -24], [25, -22]]) poly([x + a, p[1] + c0 - 2.4 + on * a / 36, x + a + 1.5, p[1] + c0 + on * a / 36, x + a, p[1] + c0 + 1.8 + on * a / 36, x + a - 1.5, p[1] + c0 + on * a / 36]); }
      else { ctx.fillStyle = '#b8241e'; poly([x + 18, p[1] - 36 + on * 0.5, x + 22, p[1] - 35 + on * 0.6, x + 21, p[1] - 19 + on * 0.6, x + 17, p[1] - 20 + on * 0.5]); poly([x + 7.5, p[1] - 29, x + 34, p[1] - 25 + on, x + 34, p[1] - 21 + on, x + 7, p[1] - 25]); }
    } else if (b.k === 'fin' && b.id === 'feu') {
      lueur(x, p[1], 120, 0.5);
      dFeu(x, p[1], true, tps, true);
    } else if (b.k === 'fin' && (b.id === 'entree' || b.id === 'passage')) {
      // Des chevrons au sol, qui avancent vers la sortie.
      lueur(x, p[1], 120, 0.32 + Math.sin(tps * 4) * 0.08);
      ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        const u = (i + (tps * 1.2) % 1) / 3, cx = b.x - 1.3 + u * 2.2;
        const q1 = proj(cx - 0.3, b.y - 0.55, 0), q2 = proj(cx, b.y, 0), q3 = proj(cx - 0.3, b.y + 0.55, 0);
        ctx.strokeStyle = 'rgba(255,238,200,' + (Math.sin(u * Math.PI) * 0.9).toFixed(2) + ')';
        ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.stroke();
      }
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    } else if (b.k === 'fin') {
      lueur(x, p[1], 110, 0.4 + Math.sin(tps * 4) * 0.08);
      ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 20, p[1] + 2); ctx.quadraticCurveTo(x - 4, p[1] - 60, x + 26, p[1] - 44); ctx.stroke();
      ctx.strokeStyle = '#cfc4a6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 17, p[1] + 3); ctx.quadraticCurveTo(x - 2, p[1] - 50, x + 22, p[1] - 41); ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }

  // Dessine un personnage dans sa petite image, rend ses bords nets (un pixel est plein ou vide),
  // puis le pose sur la scène avec un contour sombre d'un pixel : la marque du pixel art.
  function enPixels(dessiner, x, y, z) {
    const m = ctxBas.getTransform(), p = proj(x, y, z);
    const ax = Math.round(m.a * p[0] + m.e), ay = Math.round(m.d * p[1] + m.f);
    const cx = SPR / 2, cy = SPR - 70;
    ctxSpr.setTransform(1, 0, 0, 1, 0, 0); ctxSpr.clearRect(0, 0, SPR, SPR);
    ctxSpr.setTransform(m.a, 0, 0, m.d, m.e - ax + cx, m.f - ay + cy);
    ctx = ctxSpr;
    try { dessiner(); } finally { ctx = ctxBas; }
    const im = ctxSpr.getImageData(0, 0, SPR, SPR);
    const bd = pixeliser(im.data, SPR, SPR, true, 2);
    ctxSpr.putImageData(im, 0, 0);
    // On note où sont les personnages : la lumière les traitera à part, pour qu'ils ressortent du décor.
    if (bd) {
      const w = bas.width, h = bas.height, ox = ax - cx, oy = ay - cy, dd = im.data;
      if (!persos || persos.length !== w * h) persos = new Uint8Array(w * h);
      for (let y = bd[1]; y <= bd[3]; y++) {
        const Y = y + oy; if (Y < 0 || Y >= h) continue;
        for (let x = bd[0]; x <= bd[2]; x++) { const X = x + ox; if (X >= 0 && X < w && dd[(y * SPR + x) * 4 + 3]) persos[Y * w + X] = 1; }
      }
    }
    ctxBas.save();
    ctxBas.setTransform(1, 0, 0, 1, 0, 0);
    ctxBas.drawImage(spr, ax - cx, ay - cy);
    ctxBas.restore();
  }

  // La lumière, appliquée à toute l'image : ambiance, sources chaudes, bords plus sombres ; en paliers tramés, comme sur les vieilles consoles.
  let lum = null, chaud = null, persos = null;
  function eclairer(tx, ty, danger, tps) {
    const w = bas.width, h = bas.height, n = w * h;
    if (!lum || lum.length !== n) { lum = new Float32Array(n); chaud = new Float32Array(n); }
    lum.fill(T.amb); chaud.fill(0);
    const A = AMBIANCE[N.decor];
    if (A && (A.nuage || A.feuilles) && !globalThis.OA_SANS_AMBIANCE) {
      // Les nuages glissent lentement vers la droite ; les feuilles frémissent sur place.
      texturesOmbre();
      const kn = A.nuage || 0, kf = A.feuilles || 0, nu0 = tps * 5, fl = Math.sin(tps * 0.9) * 1.2 + Math.sin(tps * 2.3) * 0.5;
      // 128 est une puissance de deux : « & 127 » fait le tour du motif, même pour les nombres négatifs.
      const amb = T.amb, dn = -tx * 0.125 - nu0, df = -tx * 0.25 + fl;
      for (let y = 0; y < h; y++) {
        const wy = y - ty, o = y * w, vn0 = (Math.floor(wy * 0.25 + tps * 1.5) & 127) << 7, vf0 = (Math.floor(wy * 0.5) & 127) << 7;
        if (kn && kf) for (let x = 0; x < w; x++) lum[o + x] = amb * (1 - kn * TEX_NUAGE[vn0 + (Math.floor(x * 0.125 + dn) & 127)] - kf * TEX_FEUILLES[vf0 + (Math.floor(x * 0.25 + df) & 127)]);
        else if (kn) for (let x = 0; x < w; x++) lum[o + x] = amb * (1 - kn * TEX_NUAGE[vn0 + (Math.floor(x * 0.125 + dn) & 127)]);
        else for (let x = 0; x < w; x++) lum[o + x] = amb * (1 - kf * TEX_FEUILLES[vf0 + (Math.floor(x * 0.25 + df) & 127)]);
      }
    }
    for (let i = 0; i < lumieres.length; i += 5) {
      const lx = lumieres[i] + tx, ly = lumieres[i + 1] + ty, r = lumieres[i + 2] * (T.amb < 1 ? 1 : 0.6), a = lumieres[i + 3] * (T.amb < 1 ? 1 : 0.28), c = lumieres[i + 4];
      const x0 = Math.max(0, Math.floor(lx - r)), x1 = Math.min(w - 1, Math.ceil(lx + r)), y0 = Math.max(0, Math.floor(ly - r * 0.6)), y1 = Math.min(h - 1, Math.ceil(ly + r * 0.6));
      const ir = 1 / r;
      for (let y = y0; y <= y1; y++) {
        const dy = (y - ly) * 1.7, o = y * w;
        for (let x = x0; x <= x1; x++) {
          const dx = x - lx, dd = (dx * dx + dy * dy) * ir * ir;
          if (dd >= 1) continue;
          const f = a * (1 - dd);
          lum[o + x] += f; chaud[o + x] += f * c;
        }
      }
    }
    const im = ctxBas.getImageData(0, 0, w, h), d = im.data, G = T.grade, vig = T.vig, pm = persos && persos.length === n ? persos : null;
    const cx = w / 2, cy = h / 2, iv = 1 / (cx * cx + cy * cy);
    for (let y = 0; y < h; y++) {
      const dy = y - cy, o = y * w, bl = (y & 3) * 4;
      for (let x = 0; x < w; x++) {
        const i = o + x, q = i * 4, dx = x - cx, by = BAYER[bl + (x & 3)];
        const e = (dx * dx + dy * dy) * iv;
        let l = Math.min(1.45, lum[i]) * (1 - vig * e * e * 1.6);
        const pe = pm && pm[i];
        // Un personnage n'est jamais plus sombre que la lumière du lieu : ni l'ombre d'un nuage, ni le bord de l'écran ne l'éteignent.
        if (pe) l = Math.max(l, T.amb * 0.97 + 0.03);
        l = Math.floor(l * 7 + by) / 7;
        const c = Math.floor(Math.min(1, chaud[i]) * 4 + by) / 4;
        let r = d[q] * l * G[0] * (1 + c * 0.5) + G[3], g = d[q + 1] * l * G[1] * (1 + c * 0.16) + G[4], b = d[q + 2] * l * G[2] * (1 - c * 0.3) + G[5];
        if (pe) { const mo = (r + g + b) / 3; r = mo + (r - mo) * 1.18; g = mo + (g - mo) * 1.18; b = mo + (b - mo) * 1.18; } // des couleurs un peu plus vives
        if (danger > 0 && e > 0.25 && by < danger * (e - 0.25) * 3) { r = r * 0.6 + 90; g *= 0.4; b *= 0.4; }
        d[q] = r; d[q + 1] = g; d[q + 2] = b;
      }
    }
    ctxBas.putImageData(im, 0, 0);
  }

  // ---------- Une image ----------
  function rendre(P, dt, tps) {
    if (!N) return;
    const j = P.joueur, W = N.largeur;
    const k = Math.abs(j.x + 1.6 - cam.x) > 9 ? 1 : 1 - Math.exp(-dt * 5); // après une reprise, la caméra saute au lieu de glisser
    cam.x += (j.x + 1.6 - cam.x) * k;
    cam.y += (W / 2 + (j.y - W / 2) * 0.7 - cam.y) * k;
    const cs = proj(cam.x, cam.y, 0);
    const sx = (Math.random() - 0.5) * P.secousse, sy = (Math.random() - 0.5) * P.secousse;
    // Tout se dessine dans la petite image ; les déplacements tombent sur des pixels entiers, pour que rien ne tremble.
    ctx = ctxBas;
    const ox = lw / 2 / zoom, oy = lh * 0.56 / zoom;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = T.fond;
    ctx.fillRect(0, 0, bas.width, bas.height);
    const tx = Math.round(ox - (cs[0] + Math.round(sx))), ty = Math.round(oy - (cs[1] + Math.round(sy)));
    ctx.setTransform(1, 0, 0, 1, tx, ty);
    lumieres.length = 0;
    if (persos) persos.fill(0);
    const vue = { x0: -tx, x1: -tx + bas.width, y0: -ty, y1: -ty + bas.height };
    vue.aMin = vue.x0 / TW; vue.aMax = vue.x1 / TW; vue.bMin = vue.y0 / TH; vue.bMax = vue.y1 / TH;

    dessinerSol(vue, tps);
    vue.aMin0 = vue.x0 / TW; vue.aMax0 = vue.x1 / TW; vue.bMin0 = vue.y0 / TH - 3; vue.bMax0 = vue.y1 / TH + 4;

    // Les pieux qui ferment l'arène pendant un combat.
    if (P.zone) {
      const zd = P.zone.def, a = 0.55 + Math.sin(tps * 5) * 0.2;
      ctx.strokeStyle = 'rgba(190,50,36,' + a.toFixed(2) + ')'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 7]);
      for (const bx of [zd.x0 - 0.45, zd.x1 + 0.45]) {
        if (bx > N.longueur - 0.5) continue;
        const p1 = proj(bx, OA.decalage(N, bx), 0), p2 = proj(bx, OA.decalage(N, bx) + W, 0);
        ligne(p1[0], p1[1], p2[0], p2[1]);
      }
      ctx.setLineDash([]);
    }
    for (const f of P.feux) if (f.allume) { const p = proj(f.x, f.y, 0); lumiere(p[0], p[1] - 14, 260, 0.95 + Math.sin(tps * 8) * 0.06 + Math.sin(tps * 15) * 0.04, 1); }
    // Le héros porte sa propre lueur dans le noir.
    if (T.amb < 1) {
      const p = proj(j.x, j.y, 1); lumiere(p[0], p[1], 330, 0.8, 0.35);
      // Les ennemis restent visibles dans le noir : un peu de lumière sur chacun, davantage sur le boss.
      for (const e of P.ennemis) { if (e.etat === 'mort' || e.etat === 'cache') continue; const q = proj(e.x, e.y, 1); lumiere(q[0], q[1], e.boss ? 240 : 110, e.boss ? 0.55 : 0.35, 0.2); }
    }
    crue(P, tps);
    dangers(P, tps);
    annonces(P);
    // Un bonus en cours se voit : un cercle de couleur tourne aux pieds du héros (brun : protection, rouge : force, vert : vitesse).
    {
      const AUR = { peau: '205,160,110', force: '255,110,80', vif: '140,225,120' };
      let na = 0;
      for (const k in AUR) if (j.effets[k] > 0 && j.etat !== 'mort') {
        const fin = j.effets[k] < 4 && Math.floor(tps * 6) % 2 === 0; // il clignote quand il va s'éteindre
        ctx.strokeStyle = 'rgba(' + AUR[k] + ',' + (fin ? 0.25 : 0.85) + ')'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -tps * 14;
        cercleSol(j.x, j.y, 0.66 + na * 0.17); ctx.stroke(); na++;
      }
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }

    // Les reflets sur l'eau : de petits éclats qui s'allument et s'éteignent.
    if (T.eau !== 'glace') {
      for (const g of reflets) {
        const a = Math.sin(tps * g.v + g.ph);
        if (a < 0.55) continue;
        const p = proj(g.x, g.y, g.z);
        if (p[0] < vue.x0 || p[0] > vue.x1 || p[1] < vue.y0 || p[1] > vue.y1) continue;
        ctx.fillStyle = 'rgba(235,245,250,' + ((a - 0.55) * 2 * (T.amb < 1 ? 0.45 : 0.85)).toFixed(2) + ')';
        ctx.fillRect(Math.round(p[0]) - g.l, Math.round(p[1]), g.l * 2, 1);
      }
    }
    // Les ombres portées des arbres, des rochers et des pierres levées, vers le bas à droite (le soleil est en haut à gauche).
    if (T.amb >= 0.8 && !globalThis.OA_SANS_AMBIANCE) {
      ctx.fillStyle = 'rgba(10,14,8,.3)';
      for (const pr of props) {
        const r = OMBRE_PROP[pr.k];
        if (!r || pr.b < vue.bMin0 || pr.b > vue.bMax0) continue;
        const a = pr.x + pr.y;
        if (a < vue.aMin0 - 3 || a > vue.aMax0 + 3) continue;
        const p = proj(pr.x + 0.15, pr.y + 0.5 * r * (pr.s || 1), pr.z);
        ovale(p[0], p[1], r * 30 * (pr.s || 1), r * 12 * (pr.s || 1));
      }
    }
    // Ombres.
    ctx.fillStyle = 'rgba(14,12,14,.34)';
    const ombre = (x, y, r) => { const p = proj(x, y, 0); ovale(p[0], p[1], r * 30, r * 15); };
    if (j.etat !== 'mort' || j.t < 1) ombre(j.x, j.y, 0.44);
    for (const e of P.ennemis) if (e.etat !== 'mort' && e.etat !== 'cache' && e.z > -0.3 && e.x < N.longueur) { const p = proj(e.x, e.y, e.type === 'corbeau' ? 0 : e.z > 0.9 ? 1 : 0); ovale(p[0], p[1], e.rayon * (e.boss ? 38 : 33), e.rayon * (e.boss ? 19 : 16.5)); }
    for (const b of P.butin) if (b.k !== 'fin') ombre(b.x, b.y, 0.22);
    for (const pr of P.projectiles) ombre(pr.x, pr.y, 0.16);

    // Tout ce qui est debout, trié de l'arrière vers l'avant.
    const liste = [], ech = (k, f) => { ctx.save(); ctx.scale(k, k); f(); ctx.restore(); };
    const styleCoffre = (OA.EPOQUE[N.heros] || OA.EPOQUE.cro).coffre;
    const bMin = vue.bMin - 3, bMax = vue.bMax + 19; // les éléments hauts dépassent vers le haut de l'écran
    for (const p of props) {
      if (p.b < bMin || p.b > bMax) continue;
      const a = p.x + p.y;
      if (a < vue.aMin - 4 || a > vue.aMax + 4) continue;
      liste.push(p);
    }
    for (const c of P.coffres) liste.push({ k: 'coffre', ref: c, b: c.y - c.x });
    for (const f of P.feux) liste.push({ k: 'feu', ref: f, b: f.y - f.x });
    for (const b of P.butin) liste.push({ k: 'butin', ref: b, b: b.y - b.x + 0.01 });
    for (const e of P.ennemis) liste.push({ k: 'ennemi', ref: e, b: e.y - e.x });
    for (const pr of P.projectiles) liste.push({ k: 'proj', ref: pr, b: pr.y - pr.x });
    liste.push({ k: 'joueur', b: j.y - j.x + 0.005 });
    if (P.navette && !j.pilote) liste.push({ k: 'navette', b: P.navette.y - P.navette.x });
    if (P.mission && P.mission.def.type === 'convoi') liste.push({ k: 'camion', b: P.mission.y - P.mission.x });
    liste.sort((u, v) => u.b - v.b);
    for (const it of liste) {
      switch (it.k) {
        case 'pin': { const s0 = it.s; poserDecor('pin' + Math.round(s0 * 12), it.x, it.y, it.z, () => { dPin(0, 0, s0 * 2); }, true); break; }
        case 'masque': {
          // La roche qui avance cache ce qui se tient juste derrière elle : on repeint ce morceau de sol par-dessus.
          const q = [proj(it.c, it.hd, 0), proj(it.c, it.hg, 0), proj(it.c, it.hg, 1), proj(it.c, it.hd, 1)];
          const xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
          ctx.save();
          ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.clip();
          for (let cy = Math.floor(Math.min(...ys) / CH); cy <= Math.floor(Math.max(...ys) / CH); cy++)
            for (let cx = Math.floor(Math.min(...xs) / CH); cx <= Math.floor(Math.max(...xs) / CH); cx++) { const m = morceau(cx, cy); cuire(m, CH); ctx.drawImage(m.c, m.x0, m.y0); }
          ctx.restore();
          break;
        }
        case 'roc': { const s0 = it.s; poserDecor('roc' + Math.round(s0 * 12), it.x, it.y, it.z, () => { dRoc(0, 0, s0 * 1.25); }, true); break; }
        case 'roseaux': { const s0 = it.s; poserDecor('roseaux' + Math.round(s0 * 12), it.x, it.y, it.z, () => { const it = { s: s0 }; dRoseaux(0, 0, it.s); }, false); break; }
        case 'tente': { const s0 = it.s; poserDecor('tente' + Math.round(s0 * 12), it.x, it.y, it.z, () => { ech(1.5, () => dTente(0, 0, s0)); }, true); break; }
        case 'totem': { const s0 = it.s; poserDecor('totem' + Math.round(s0 * 12), it.x, it.y, it.z, () => { ech(1.3, () => dTotem(0, 0)); }, true); break; }
        case 'squelette': { const s0 = it.s; poserDecor('squelette' + Math.round(s0 * 12), it.x, it.y, it.z, () => { ech(1.35, () => dSquelette(0, 0)); }, true); break; }
        case 'arbre': { const s0 = it.s; poserDecor('arbre' + Math.round(s0 * 12), it.x, it.y, it.z, () => { dArbre(0, 0, s0 * 1.9); }, true); break; }
        case 'touffe': { const s0 = it.s; poserDecor('touffe' + Math.round(s0 * 12), it.x, it.y, it.z, () => { const it = { s: s0 }; dTouffe(0, 0, it.s); }, false); break; }
        case 'hutte': { const s0 = it.s; poserDecor('hutte' + Math.round(s0 * 12), it.x, it.y, it.z, () => { ech(1.45, () => dHutte(0, 0)); }, true); break; }
        case 'portique': { const s0 = it.s; poserDecor('portique' + Math.round(s0 * 12), it.x, it.y, it.z, () => { ech(1.3, () => dPortique(0, 0)); }, true); break; }
        case 'troupeau': { const p = proj(it.x, it.y, it.z); dMammouth(p[0], p[1], { miroir: h2(it.x, 3) > 0.5, marche: tps * 0.25 + it.x, pose: 'marche', p: 0, alpha: 1, tps, s: it.s, teinte: '#6f6648' }); break; }
        case 'pierre': { const s0 = it.s; poserDecor('pierre' + Math.round(s0 * 12), it.x, it.y, it.z, () => { ech(1.3, () => dPierre(0, 0)); }, true); break; }
        case 'stalag': { const s0 = it.s; poserDecor('stalag' + Math.round(s0 * 12), it.x, it.y, it.z, () => { dStalag(0, 0, s0 * 1.4); }, true); break; }
        case 'torche': { const p = proj(it.x, it.y, it.z); dTorche(p[0], p[1], tps); break; }
        case 'fresque': { const s0 = it.s; poserDecor('fresque' + Math.round(s0 * 12), it.x, it.y, it.z, () => { const it = { s: s0 }; dFresque(0, 0); }, false); break; }
        case 'glacon': { const s0 = it.s; poserDecor('glacon' + Math.round(s0 * 12), it.x, it.y, it.z, () => dGlacon(0, 0, s0), true, Math.round(Math.sin(tps * 0.9 + it.x) * 1.5)); break; }
        case 'chene': { const s0 = it.s, v0 = it.v || 0; poserDecor('chene' + v0 + Math.round(s0 * 12), it.x, it.y, it.z, () => dChene(0, 0, s0 * 1.5, v0), true); break; }
        case 'fougere': { const s0 = it.s; poserDecor('fougere' + Math.round(s0 * 12), it.x, it.y, it.z, () => dBuisson(0, 0, s0 * 1.1), true); break; }
        case 'enseigne': poserDecor('enseigne', it.x, it.y, it.z, () => dEnseigne(0, 0), true); break;
        case 'chaumiere': {
          poserDecor('chaumiere' + it.v, it.x, it.y, it.z, () => dChaumiere(it.v === 1), true);
          // Une chaumière brûlée rougeoie encore.
          if (it.v === 1) { const q = proj(it.x, it.y, it.z + 1.8); lueur(q[0], q[1], 60, 0.3 + Math.sin(tps * 5 + it.x) * 0.08); }
          break;
        }
        case 'croix': poserDecor('croix', it.x, it.y, it.z, () => dCroix(false), true); break;
        case 'croixPierre': poserDecor('croixPierre', it.x, it.y, it.z, () => dCroix(true), true); break;
        case 'tombe': poserDecor('tombe', it.x, it.y, it.z, () => dTombe(), true); break;
        case 'oriflamme': poserDecor('oriflamme', it.x, it.y, it.z, () => dOriflamme(), true); break;
        case 'banniere': poserDecor('banniere' + it.v, it.x, it.y, it.z, () => dBanniere(it.v === 1), true); break;
        case 'pavillon': poserDecor('pavillon' + it.v, it.x, it.y, it.z, () => dPavillon(it.v === 1), true); break;
        case 'pieu': { const s0 = it.s; poserDecor('pieu' + Math.round(s0 * 12), it.x, it.y, it.z, () => dPieu(s0), true); break; }
        case 'drakkar': poserDecor('drakkar' + it.v, it.x, it.y, it.z, () => dDrakkar(it.v === 1), true, Math.sin(tps * 1.3 + it.x) * 1.5); break;
        case 'rempart': poserDecor('rempart' + it.v, it.x, it.y, it.z, () => dRempart(it.v === 1), false); break;
        case 'eglise': poserDecor('eglise', it.x, it.y, it.z, () => dEglise(), true); break;
        case 'cheval': poserDecor('cheval' + OA.PEINTURES[P.save.peinture].couleur, it.x, it.y, it.z, () => dCheval(OA.PEINTURES[P.save.peinture].couleur), true); break;
        case 'cypres': { const s0 = it.s; poserDecor('cypres' + Math.round(s0 * 12), it.x, it.y, it.z, () => dCypres(s0 * 1.4), true); break; }
        case 'souche': { const s0 = it.s; poserDecor('souche' + Math.round(s0 * 10), it.x, it.y, it.z, () => dSouche(s0), true); break; }
        case 'barbele': poserDecor('barbele', it.x, it.y, it.z, () => dBarbele(), true); break;
        case 'herisson': poserDecor('herisson', it.x, it.y, it.z, () => dHerisson(), true); break;
        case 'lampadaire': poserDecor('lampadaire' + (it.v || 0), it.x, it.y, it.z, () => dLampadaire(it.v || 0), true); break;
        case 'borne': poserDecor('borne' + (it.v || 0), it.x, it.y, it.z, () => dBorne(it.v || 0), true); break;
        case 'tour': { const s0 = it.s; poserDecor('tour' + Math.round(s0 * 10) + (it.v || 0), it.x, it.y, it.z, () => dTour(s0, it.v || 0), false); break; }
        case 'fusee': poserDecor('fusee', it.x, it.y, it.z, () => dFusee(), true); break;
        case 'parabole': poserDecor('parabole', it.x, it.y, it.z, () => dParabole(), true); break;
        case 'blockhaus': poserDecor('blockhaus', it.x, it.y, it.z, () => dBlockhaus(), true); break;
        case 'moulin': poserDecor('moulin', it.x, it.y, it.z, () => dMoulin(), true); break;
        case 'lieu': poserDecor('lieu-' + it.v, it.x, it.y, it.z, () => ech(LIEU_HAUT.has(it.v) ? 0.56 : 0.78, () => LIEUX[it.v]()), true); break;
        case 'tasSel': { const s0 = it.s; poserDecor('tasSel' + Math.round(s0 * 12), it.x, it.y, it.z, () => dMeule(s0 * 1.1, true), true); break; }
        case 'meule': { const s0 = it.s; poserDecor('meule' + Math.round(s0 * 12), it.x, it.y, it.z, () => dMeule(s0 * 1.3), true); break; }
        case 'olivier': { const s0 = it.s; poserDecor('olivier' + Math.round(s0 * 12), it.x, it.y, it.z, () => dOlivier(0, 0, s0 * 1.5), true); break; }
        case 'menhir': { const s0 = it.s; poserDecor('menhir' + Math.round(s0 * 12), it.x, it.y, it.z, () => dMenhir(0, 0, s0 * 1.3), true); break; }
        case 'colonne': dColonne(it, tps); break;
        case 'coffre': { const p = proj(it.ref.x, it.ref.y, 0); dCoffre(p[0], p[1], it.ref.ouvert, tps, styleCoffre); break; }
        case 'feu': { const p = proj(it.ref.x, it.ref.y, 0); dFeu(p[0], p[1], it.ref.allume, tps, false); break; }
        case 'butin': dButin(it.ref, tps); break;
        case 'ennemi': enPixels(() => dessinerEnnemi(P, it.ref, tps), it.ref.x, it.ref.y, it.ref.z); break;
        case 'proj': {
          const pr = it.ref, m = Math.hypot(pr.vx, pr.vy) || 1, ux = pr.vx / m, uy = pr.vy / m;
          // D'après la planche des effets : des traits de vitesse derrière, la pierre à facettes, le javelot lié de corde.
          const vit = (q, l) => {
            const t0 = proj(pr.x - ux * l, pr.y - uy * l, pr.z), sx = q[0] - t0[0], sy = q[1] - t0[1], n = Math.hypot(sx, sy) || 1;
            ctx.lineWidth = 1;
            for (const [d, a, k] of [[-2.2, 0.35, 0.7], [0, 0.55, 1], [2.2, 0.35, 0.8]]) { ctx.strokeStyle = 'rgba(236,226,200,' + a + ')'; ligne(q[0] - sx * k - sy / n * d, q[1] - sy * k + sx / n * d, q[0] - sx * 0.25 - sy / n * d, q[1] - sy * 0.25 + sx / n * d); }
          };
          if (pr.fleche) {
            // Une flèche : un trait fin, l'empennage clair, la pointe de fer.
            const f1 = proj(pr.x - ux * 0.55, pr.y - uy * 0.55, pr.z), f2 = proj(pr.x + ux * 0.3, pr.y + uy * 0.3, pr.z); vit(f1, 0.5);
            // Les flèches de la volée de Talbot ne se parent pas : un halo orange, comme les haches de Rollon.
            if (pr.lourde && !pr.ami) { const q = proj(pr.x, pr.y, pr.z); ctx.fillStyle = 'rgba(255,150,40,.3)'; disque(q[0], q[1], 9); }
            ctx.strokeStyle = pr.ami ? '#ffe9b0' : '#6a4a2c'; ctx.lineWidth = 1.3; ligne(f1[0], f1[1], f2[0], f2[1]);
            const ex = f2[0] - f1[0], ey = f2[1] - f1[1], l = Math.hypot(ex, ey) || 1, vx = ex / l, vy = ey / l;
            ctx.fillStyle = '#e6dcc0'; poly([f1[0], f1[1], f1[0] - vx * 3 - vy * 2.2, f1[1] - vy * 3 + vx * 2.2, f1[0] + vx * 2, f1[1] + vy * 2]); poly([f1[0], f1[1], f1[0] - vx * 3 + vy * 2.2, f1[1] - vy * 3 - vx * 2.2, f1[0] + vx * 2, f1[1] + vy * 2]);
            ctx.fillStyle = '#c9cdd0'; poly([f2[0] + vx * 4, f2[1] + vy * 4, f2[0] - vy * 1.6, f2[1] + vx * 1.6, f2[0] + vy * 1.6, f2[1] - vx * 1.6]);
            break;
          }
          if (pr.hache) {
            // Une hache de jet qui tournoie ; celles de Rollon, plus lourdes, laissent un sillage orange : on ne les pare pas.
            const q = proj(pr.x, pr.y, pr.z), a = pr.t * 22; vit(q, 0.8);
            if (pr.lourde && !pr.ami) { ctx.fillStyle = 'rgba(255,150,40,.28)'; disque(q[0], q[1], 11); ctx.fillStyle = 'rgba(255,200,110,.35)'; disque(q[0], q[1], 6.5); }
            ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(a);
            if (pr.lourde) ctx.scale(1.35, 1.35);
            ctx.strokeStyle = pr.ami ? '#ffe9b0' : '#5a3a22'; ctx.lineWidth = 2.4; ligne(-7, 0, 6, 0);
            ctx.fillStyle = pr.ami ? '#ffffff' : '#c9cdd0'; poly([3, -1.4, 7, -1.4, 8.5, -6, 5.5, -7, 3, -3]);
            ctx.restore();
            break;
          }
          if (pr.jeton) {
            // Un jeton de casino qui tournoie : rouge ou noir, le liseré blanc.
            const q = proj(pr.x, pr.y, pr.z), a = pr.t * 18; vit(q, 0.6);
            ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(1, 0.55 + Math.abs(Math.sin(a)) * 0.45);
            ctx.fillStyle = pr.ami ? '#ffe9b0' : pr.jeton === 'rouge' ? '#c8302a' : '#1e1c1e'; disque(0, 0, 5);
            ctx.strokeStyle = '#f2ede0'; ctx.lineWidth = 1.2; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
            ctx.restore();
            break;
          }
          if (pr.grenade) {
            // La grenade : une boule de fonte quadrillée qui tourne en l'air ; son ombre au sol dit où elle tombe.
            const o = proj(pr.x, pr.y, 0), q = proj(pr.x, pr.y, pr.z);
            ctx.fillStyle = 'rgba(0,0,0,.25)'; ovale(o[0], o[1], 5, 2);
            ctx.strokeStyle = 'rgba(255,190,90,.5)'; ctx.lineWidth = 1.2; cercleSol(pr.tx, pr.ty, OA.jeu.GRENADE.rayon); ctx.stroke();
            ctx.fillStyle = '#3e4434'; disque(q[0], q[1], 4.2); ctx.fillStyle = '#5e6650'; disque(q[0] - 1.2, q[1] - 1.2, 2);
            ctx.fillStyle = '#8a8a7a'; ctx.fillRect(q[0] - 1, q[1] - 6.5, 2, 2.5);
            break;
          }
          if (pr.baril) {
            // Un baril de poudre qui roule, la mèche qui crépite dessus ; un cercle orange au sol dit où il va sauter.
            const q = proj(pr.x, pr.y, 0.32), a = pr.t * 6;
            ctx.strokeStyle = 'rgba(255,170,60,.55)'; ctx.lineWidth = 1.4; cercleSol(pr.x, pr.y, 2.0); ctx.stroke();
            ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(1.6, 1.6);
            ctx.fillStyle = '#6a4424'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#3a3a3e'; ctx.lineWidth = 1.6;
            for (const k of [-1, 1]) { const y = Math.sin(a + k) * 6; ctx.beginPath(); ctx.ellipse(0, y, 9 * Math.cos(Math.asin(Math.max(-1, Math.min(1, y / 11)))), 1.6, 0, 0, Math.PI * 2); ctx.stroke(); }
            ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.ellipse(-3, -3, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
            const m = [Math.cos(a) * 6, -9 + Math.sin(a) * 2];
            ctx.fillStyle = '#ffd27a'; disque(m[0], m[1], 2 + Math.sin(pr.t * 40)); ctx.fillStyle = 'rgba(255,160,60,.5)'; disque(m[0], m[1], 4.5);
            ctx.restore();
            break;
          }
          if (pr.tartine) {
            // Une tartine brûlante qui tournoie.
            const q = proj(pr.x, pr.y, pr.z); ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(pr.t * 12);
            ctx.fillStyle = 'rgba(255,140,60,.35)'; disque(0, 0, 9);
            ctx.fillStyle = '#6a3410'; ctx.fillRect(-6, -6, 12, 12); ctx.fillStyle = '#d89048'; ctx.fillRect(-4.5, -4.5, 9, 9); ctx.fillStyle = '#3a1a08'; ctx.fillRect(-2, -1, 4, 2);
            ctx.restore();
            break;
          }
          if (pr.laser) {
            // Un trait de lumière : bleu pour Gisèle, violet pour le plasma, rouge pour les robots.
            const q = proj(pr.x, pr.y, pr.z), t0 = proj(pr.x - ux * (pr.plasma ? 0.5 : 1.3), pr.y - uy * (pr.plasma ? 0.5 : 1.3), pr.z);
            const rgb = pr.plasma ? '200,130,255' : pr.ami ? '110,225,255' : '255,70,60';
            ctx.lineCap = 'round';
            ctx.strokeStyle = 'rgba(' + rgb + ',.35)'; ctx.lineWidth = pr.plasma ? 9 : 5; ligne(t0[0], t0[1], q[0], q[1]);
            ctx.strokeStyle = 'rgba(' + rgb + ',.9)'; ctx.lineWidth = pr.plasma ? 4 : 2.2; ligne(t0[0], t0[1], q[0], q[1]);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ligne((t0[0] + q[0]) / 2, (t0[1] + q[1]) / 2, q[0], q[1]);
            ctx.lineCap = 'butt';
            if (pr.plasma) { ctx.fillStyle = 'rgba(' + rgb + ',.5)'; disque(q[0], q[1], 6); ctx.fillStyle = '#f6eeff'; disque(q[0], q[1], 2.6); }
            break;
          }
          if (pr.balle) {
            // Une balle de plomb : un point brûlant et sa traînée de fumée claire.
            const q = proj(pr.x, pr.y, pr.z), t0 = proj(pr.x - ux * 1.4, pr.y - uy * 1.4, pr.z);
            ctx.strokeStyle = pr.ami ? 'rgba(255,230,160,.55)' : 'rgba(255,170,120,.55)'; ctx.lineWidth = 2.4; ligne(t0[0], t0[1], q[0], q[1]);
            ctx.strokeStyle = 'rgba(255,255,240,.9)'; ctx.lineWidth = 1; ligne((t0[0] + q[0] * 2) / 3, (t0[1] + q[1] * 2) / 3, q[0], q[1]);
            ctx.fillStyle = '#fff6d8'; disque(q[0], q[1], 2.1); ctx.fillStyle = pr.ami ? 'rgba(255,220,120,.45)' : 'rgba(255,120,80,.45)'; disque(q[0], q[1], 4.5);
            break;
          }
          if (pr.pierre) {
            const q = proj(pr.x, pr.y, pr.z); vit(q, 0.9);
            ctx.fillStyle = pr.ami ? '#c8a860' : '#4a443c'; poly([q[0] - 3.8, q[1] + 0.5, q[0] - 2.4, q[1] - 3, q[0] + 1.6, q[1] - 3.6, q[0] + 4, q[1] - 0.4, q[0] + 2.4, q[1] + 3, q[0] - 1.6, q[1] + 3.2]);
            ctx.fillStyle = pr.ami ? '#ffe9b0' : '#8e877a'; poly([q[0] - 2.4, q[1] - 0.2, q[0] - 1.4, q[1] - 2.6, q[0] + 1.6, q[1] - 2.8, q[0] + 2.6, q[1] - 0.4, q[0] + 0.4, q[1] + 0.8]);
            ctx.fillStyle = pr.ami ? '#ffffff' : '#c4beb0'; ctx.fillRect(q[0] - 0.8, q[1] - 2.4, 1.6, 1);
            break;
          }
          const p1 = proj(pr.x - ux * 0.7, pr.y - uy * 0.7, pr.z), p2 = proj(pr.x + ux * 0.5, pr.y + uy * 0.5, pr.z);
          vit(p1, 0.6);
          ctx.lineCap = 'round';
          ctx.strokeStyle = pr.ami ? '#c8a060' : '#5e4026'; ctx.lineWidth = 2.6; ligne(p1[0], p1[1], p2[0], p2[1]);
          ctx.strokeStyle = pr.ami ? '#ffe9b0' : '#9a6e44'; ctx.lineWidth = 1; ligne(p1[0], p1[1] - 0.6, p2[0], p2[1] - 0.6);
          ctx.lineCap = 'butt';
          const dxp = p2[0] - p1[0], dyp = p2[1] - p1[1], lp = Math.hypot(dxp, dyp) || 1, ex = dxp / lp, ey = dyp / lp;
          ctx.strokeStyle = '#e2cc94'; ctx.lineWidth = 1.1; for (const u of [0.8, 0.86]) { const cx = p1[0] + dxp * u, cy = p1[1] + dyp * u; ligne(cx - ey * 2, cy + ex * 2, cx + ey * 2, cy - ex * 2); }
          ctx.fillStyle = '#8a8478'; poly([p2[0] + ex * 6, p2[1] + ey * 6, p2[0] - ey * 2.4, p2[1] + ex * 2.4, p2[0] - ex * 1.5, p2[1] - ey * 1.5, p2[0] + ey * 2.4, p2[1] - ex * 2.4]);
          ctx.fillStyle = '#e8e4d8'; poly([p2[0] + ex * 6, p2[1] + ey * 6, p2[0] + ey * 2.4, p2[1] - ex * 2.4, p2[0] - ex * 1, p2[1] - ey * 1]);
          break;
        }
        case 'joueur': enPixels(() => dessinerJoueur(P, tps), j.x, j.y, j.z); break;
        case 'navette': enPixels(() => dNavette(P.navette, tps, { couche: 'tout', coul: OA.PEINTURES[P.save.peinture].couleur }), P.navette.x, P.navette.y, 0); break;
        case 'camion': enPixels(() => dCamion(P.mission, tps), P.mission.x, P.mission.y, 0); break;
      }
    }

    rochers(P);
    for (const e of P.ennemis) if (e.etat === 'prep' && e.att === 'tison') { const p = proj(e.x, e.y, 1.5); lumiere(p[0], p[1], 120, 0.6, 1); }

    if (T.plafond) {
      // Les stalactites du plafond, au premier plan, défilent plus vite que le sol.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#060508';
      const pasX = 120, dec = ((cs[0] * 1.25) % pasX + pasX) % pasX, i0 = Math.floor(cs[0] * 1.25 / pasX);
      for (let i = -1; i < bas.width / pasX + 2; i++) {
        const r = h2(i + i0, 41), x = Math.round(i * pasX - dec + r * 40), hh = 28 + r * 70, wd = 16 + h2(i + i0, 7) * 22;
        poly([x - wd, 0, x + wd, 0, x + wd * 0.2, hh]);
        poly([x + wd * 1.4, 0, x + wd * 2.6, 0, x + wd * 2.1, hh * 0.45]);
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    eclairer(tx, ty, j.pv / j.pvMax < 0.3 && j.etat !== 'mort' ? 0.5 + Math.sin(tps * 6) * 0.25 : 0, tps);
    // Les rayons de soleil, obliques, qui passent entre les arbres ou percent la brume : des bandes claires qui respirent.
    const AR = AMBIANCE[N.decor];
    if (AR && AR.rayons && !globalThis.OA_SANS_AMBIANCE) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      const Wb = bas.width, Hb = bas.height, [rc, ra] = AR.rayons;
      for (let i = 0; i < 5; i++) {
        const base = ((i * 173 + tx * 0.35) % (Wb + 300) + Wb + 300) % (Wb + 300) - 150, lg = 26 + (i % 3) * 18;
        const a = ra * (0.6 + 0.4 * Math.sin(tps * 0.45 + i * 1.7));
        // Trois bandes emboîtées : le cœur du rayon est plus clair, ses bords se fondent.
        for (const [m, k] of [[0, 0.4], [lg * 0.2, 0.35], [lg * 0.38, 0.35]]) {
          const g = ctx.createLinearGradient(0, 0, 0, Hb), ak = a * k;
          g.addColorStop(0, 'rgba(' + rc + ',' + ak.toFixed(3) + ')'); g.addColorStop(0.75, 'rgba(' + rc + ',' + (ak * 0.35).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + rc + ',0)');
          ctx.fillStyle = g;
          poly([base + m, 0, base + lg - m, 0, base + lg - m - Hb * 0.55, Hb, base + m - Hb * 0.55, Hb]);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.setTransform(1, 0, 0, 1, tx, ty);
    }
    ctx.setTransform(1, 0, 0, 1, tx, ty);

    // Effets par-dessus.
    for (const f of P.effets) {
      const r = f.t / f.vie;
      if (f.type === 'part' && f.doux) {
        // Un petit nuage de poussière : trois boules, claires dessus, ombrées dessous ; il gonfle puis s'efface.
        const p = proj(f.x, f.y, f.z), t = f.taille * (0.8 + r * 1.1);
        const c = f.c === '#e4e9ec' && clarte(T.rocHaut) < 0.82 ? '#b9a27e' : f.c;
        ctx.globalAlpha = Math.max(0, 1 - r * r) * 0.8;
        ctx.fillStyle = nuance(c, -0.25); disque(p[0] - t * 0.5, p[1] + t * 0.25, t * 0.75); disque(p[0] + t * 0.55, p[1] + t * 0.2, t * 0.7); disque(p[0], p[1] + t * 0.1, t * 0.85);
        ctx.fillStyle = c; disque(p[0] - t * 0.55, p[1], t * 0.6); disque(p[0] + t * 0.5, p[1] - t * 0.05, t * 0.55); disque(p[0], p[1] - t * 0.2, t * 0.72);
        ctx.fillStyle = nuance(c, 0.25); disque(p[0] - t * 0.25, p[1] - t * 0.5, t * 0.3);
        ctx.globalAlpha = 1;
      } else if (f.type === 'part') {
        // Une étincelle : une traînée fine dans le sens de sa course, le bout clair.
        const p = proj(f.x, f.y, f.z), p0 = proj(f.x - f.vx * 0.035, f.y - f.vy * 0.035, f.z - f.vz * 0.035), w = f.taille * (1 - r * 0.6);
        ctx.globalAlpha = Math.max(0, 1 - r);
        ctx.lineCap = 'round'; ctx.strokeStyle = f.c; ctx.lineWidth = w * 0.8; ligne(p0[0], p0[1], p[0], p[1]);
        ctx.strokeStyle = nuance(f.c, 0.45); ctx.lineWidth = Math.max(1, w * 0.35); ligne((p0[0] + p[0]) / 2, (p0[1] + p[1]) / 2, p[0], p[1]);
        ctx.lineCap = 'butt';
        ctx.globalAlpha = 1;
      } else if (f.type === 'tir') {
        // Le coup de feu : un éclair jaune au bout du canon, puis un nuage de fumée blanche qui monte et s'étale.
        const q = proj(f.x, f.y, f.z), ux = Math.cos(f.ang), uy = Math.sin(f.ang) * 0.5;
        if (r < 0.22) {
          const k = 1 - r / 0.22, L0 = (f.gros ? 18 : 12) * k;
          ctx.fillStyle = 'rgba(255,220,120,' + k.toFixed(2) + ')'; poly([q[0] - uy * 4, q[1] + ux * 4, q[0] + ux * L0, q[1] + uy * L0, q[0] + uy * 4, q[1] - ux * 4]);
          ctx.fillStyle = 'rgba(255,255,230,' + k.toFixed(2) + ')'; disque(q[0], q[1], 3.5 * k + 1);
          lueur(q[0], q[1], 40, 0.4 * k);
        }
        for (let i = 0; i < (f.gros ? 5 : 3); i++) {
          const k = 1 - r, d = r * (10 + i * 5), rr = (4 + i * 1.6) * (0.6 + r * 1.6);
          ctx.fillStyle = 'rgba(230,226,215,' + (0.55 * k).toFixed(2) + ')'; disque(q[0] + ux * d + Math.sin(i * 2.1) * 4, q[1] + uy * d - r * 14 - i * 2, rr);
        }
      } else if (f.type === 'impact') {
        // L'éclat du coup : une étoile à huit branches, longues et courtes, qui s'ouvre et s'éteint aussitôt.
        const p = proj(f.x, f.y, f.z), k = Math.sin(Math.min(1, r * 1.6) * Math.PI), R0 = (f.gros ? 24 : 17) * (0.6 + r * 0.7);
        ctx.globalAlpha = k;
        ctx.fillStyle = f.c === '#ffffff' ? '#ffd27a' : f.c;
        for (let i = 0; i < 8; i++) { const a = i * 0.785 + f.x * 3, l = R0 * (i % 2 ? 0.55 : 1), ca = Math.cos(a), sa = Math.sin(a) * 0.8; poly([p[0] + ca * l, p[1] + sa * l, p[0] - sa * 2.6, p[1] + ca * 2.6, p[0] + sa * 2.6, p[1] - ca * 2.6]); }
        ctx.fillStyle = '#fff8e0'; disque(p[0], p[1], R0 * 0.28);
        ctx.globalAlpha = 1;
      } else if (f.type === 'arc' && (f.arme === 'lance' || f.arme === 'epieu' || f.arme === 'pilum')) {
        // Un coup d'estoc : une traînée droite et longue.
        const ux = Math.cos(f.ang), uy = Math.sin(f.ang), k = 1 - r;
        ctx.fillStyle = 'rgba(255,245,220,' + (0.3 * k).toFixed(2) + ')';
        couloirSol(f.x + ux * 0.4, f.y + uy * 0.4, ux, uy, f.r, f.fort ? 0.9 : 0.55); ctx.fill();
        const p1 = proj(f.x + ux * 0.6, f.y + uy * 0.6, 0.75), p2 = proj(f.x + ux * (f.r + 0.2 * k), f.y + uy * (f.r + 0.2 * k), 0.75);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.95 * k).toFixed(2) + ')'; ctx.lineWidth = f.fort ? 4 : 2.5; ligne(p1[0], p1[1], p2[0], p2[1]);
      } else if (f.type === 'arc' && f.arme === 'silex') {
        // Deux entailles fines et rapides, en croix.
        const k = 1 - r;
        ctx.strokeStyle = 'rgba(255,240,230,' + (0.95 * k).toFixed(2) + ')'; ctx.lineWidth = 1.6;
        for (const dec of [-0.5, 0.5]) {
          const a0 = f.ang - f.demi * 0.8 + dec * 0.3, a1 = f.ang + f.demi * 0.8 + dec * 0.3, rr = f.r * (0.75 + dec * 0.15);
          const q0 = proj(f.x + Math.cos(a0) * rr, f.y + Math.sin(a0) * rr, 0.6 + dec * 0.5), q1 = proj(f.x + Math.cos(a1) * rr, f.y + Math.sin(a1) * rr, 0.9 - dec * 0.5);
          ligne(q0[0], q0[1], q1[0], q1[1]);
        }
      } else if (f.type === 'arc') {
        if (f.arme === 'hache') { ctx.fillStyle = 'rgba(255,190,110,' + (0.4 * (1 - r)).toFixed(2) + ')'; secteurSol(f.x, f.y, f.ang, f.demi, f.r + 0.2, 0.6); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,245,220,' + (0.34 * (1 - r)).toFixed(2) + ')';
        secteurSol(f.x, f.y, f.ang, f.demi, f.r, 0.7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * (1 - r)).toFixed(2) + ')'; ctx.lineWidth = (f.fort ? 5 : 3) * (f.arme === 'hache' ? 1.8 : 1);
        ctx.beginPath();
        for (let i = 0; i <= 12; i++) { const a = f.ang - f.demi + (i / 12) * f.demi * 2, p = proj(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r, 0.7); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
        ctx.stroke();
      } else if (f.type === 'eclair') {
        // La foudre du druide : un éclair bleu, brisé et ramifié, qui tombe du ciel et gicle en étincelles au sol.
        const k = 1 - r, b0 = proj(f.x, f.y, 0), fl = Math.floor(f.t * 30) % 2 ? 0.7 : 1; // il vacille
        ctx.fillStyle = 'rgba(90,160,255,' + (0.3 * k).toFixed(2) + ')'; cercleSol(f.x, f.y, 1.2 * (0.6 + r)); ctx.fill();
        const tronc = [[b0[0], b0[1]]];
        for (let i = 1; i <= 7; i++) tronc.push([b0[0] + Math.sin(f.x * 7 + i * 2.3) * (i < 7 ? 12 : 0), b0[1] - i * 34]);
        const branches = [tronc];
        for (const i of [2, 4, 5]) { const [bx, by] = tronc[i], sd = Math.sin(f.y * 5 + i) > 0 ? 1 : -1; branches.push([[bx, by], [bx + sd * 12, by + 10], [bx + sd * 18, by + 24]]); }
        for (const [w, c] of [[8, 'rgba(60,130,255,' + (0.45 * k * fl).toFixed(2) + ')'], [3.6, 'rgba(140,200,255,' + (0.9 * k * fl).toFixed(2) + ')'], [1.4, 'rgba(255,255,255,' + (k * fl).toFixed(2) + ')']]) {
          ctx.strokeStyle = c; ctx.lineJoin = 'round';
          branches.forEach((B, bi) => { ctx.lineWidth = bi ? w * 0.55 : w; ctx.beginPath(); B.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); });
        }
        ctx.lineJoin = 'miter';
        // Les éclats bleus au point d'impact.
        ctx.strokeStyle = 'rgba(170,220,255,' + k.toFixed(2) + ')'; ctx.lineWidth = 1.4;
        for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI, l = 8 + (i % 2) * 7 + r * 8; ligne(b0[0] + Math.cos(a) * 3, b0[1] + Math.sin(a) * 1.5, b0[0] + Math.cos(a) * l, b0[1] + Math.sin(a) * l * 0.5); }
      } else if (f.type === 'onde') {
        // L'onde de choc : un anneau lumineux qui s'élargit, des pointes de terre soulevées, puis un cercle de poussière.
        const rr = f.r0 + (f.r1 - f.r0) * r;
        ctx.strokeStyle = 'rgba(' + f.c + ',' + (0.9 * (1 - r)).toFixed(2) + ')'; ctx.lineWidth = 5 * (1 - r) + 1;
        cercleSol(f.x, f.y, rr); ctx.stroke();
        const terre = clarte(T.rocHaut) > 0.82 ? '#dfe6ea' : '#a89070';
        ctx.globalAlpha = Math.max(0, 1 - r);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * 6.2832 + f.x, q = proj(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr, 0);
          if (r < 0.45) { const hh = (6 + (i % 3) * 3) * (1 - r * 2); ctx.fillStyle = terre; poly([q[0] - 2.5, q[1], q[0] + Math.cos(a) * 2, q[1] - hh, q[0] + 2.5, q[1]]); }
          const t = 3 + r * 5 + (i % 2) * 1.5; ctx.fillStyle = nuance(terre, -0.18); disque(q[0], q[1] + 1, t); ctx.fillStyle = terre; disque(q[0] - 0.5, q[1] - t * 0.3, t * 0.7);
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.textAlign = 'center';
    for (const t of P.textes) {
      const r = t.t / t.vie, p = proj(t.x, t.y, t.z + r * 0.9);
      ctx.globalAlpha = Math.max(0, 1 - r * r);
      ctx.font = (t.gros ? 'bold 16px' : 'bold 13px') + ' ui-monospace, Menlo, monospace';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,14,10,.85)'; ctx.strokeText(t.txt, p[0], p[1]);
      ctx.fillStyle = t.c; ctx.fillText(t.txt, p[0], p[1]);
      ctx.globalAlpha = 1;
    }

    // Le brouillard du lac : un voile pâle, et de grands bancs de brume qui dérivent lentement devant tout.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (T.brouillard) {
      const Wb = bas.width, Hb = bas.height;
      ctx.fillStyle = 'rgba(214,220,214,.14)'; ctx.fillRect(0, 0, Wb, Hb);
      for (let i = 0; i < 7; i++) {
        const u = ((i * 0.37 + tps * (0.012 + i * 0.002)) % 1.4) - 0.2, yy = (0.15 + ((i * 0.53) % 1) * 0.8) * Hb, rx = Wb * (0.22 + (i % 3) * 0.06);
        const g = ctx.createRadialGradient(u * Wb, yy, 0, u * Wb, yy, rx);
        g.addColorStop(0, 'rgba(226,230,224,.32)'); g.addColorStop(1, 'rgba(226,230,224,0)');
        ctx.fillStyle = g; ctx.save(); ctx.translate(u * Wb, yy); ctx.scale(1, 0.35); ctx.translate(-u * Wb, -yy);
        ctx.beginPath(); ctx.arc(u * Wb, yy, rx, 0, 6.2832); ctx.fill(); ctx.restore();
      }
    }
    // Neige ou braises qui volent, par-dessus tout.
    ctx.fillStyle = T.flocon;
    for (let i = 0; i < T.flocons; i++) {
      const f = flocons[i];
      f.y += f.v * dt * 3; f.x += Math.sin(tps * 0.7 + f.d) * 0.0006 - 0.0004;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      if (f.x < -0.02) f.x = 1.02;
      const t = f.r > 1.7 ? 2 : 1;
      ctx.fillRect(Math.round(f.x * bas.width), Math.round(f.y * bas.height), t, t);
    }

    // La petite image est agrandie sur l'écran, sans lissage : de gros pixels nets.
    ctx0.setTransform(1, 0, 0, 1, 0, 0);
    ctx0.imageSmoothingEnabled = false;
    ctx0.drawImage(bas, 0, 0, bas.width * PIX, bas.height * PIX);
  }

  // Pour les essais : tous les éléments du décor côte à côte, cuits comme dans le jeu, sur un canvas donné.
  function vitrine(cv, l = ['pin', 'chene0', 'chene1', 'chene2', 'olivier', 'arbre', 'buisson', 'roseaux', 'touffe', 'roc', 'menhir', 'pierre', 'stalag', 'fresque']) {
    const g = cv.getContext('2d'), F = { pin: () => dPin(0, 0, 2.6), chene0: () => dChene(0, 0, 1.9, 0), chene1: () => dChene(0, 0, 1.9, 1), chene2: () => dChene(0, 0, 1.9, 2), olivier: () => dOlivier(0, 0, 1.9),
      arbre: () => dArbre(0, 0, 2.2), buisson: () => dBuisson(0, 0, 1.6), roseaux: () => dRoseaux(0, 0, 2), touffe: () => dTouffe(0, 0, 1.5), roc: () => dRoc(0, 0, 1.6), menhir: () => dMenhir(0, 0, 1.7),
      pierre: () => { ctx.save(); ctx.scale(1.3, 1.3); dPierre(0, 0); ctx.restore(); }, stalag: () => dStalag(0, 0, 1.8), fresque: () => dFresque(0, 0),
      tente: () => dTente(0, 0, 1.5), hutte: () => dHutte(0, 0), totem: () => { ctx.save(); ctx.scale(1.3, 1.3); dTotem(0, 0); ctx.restore(); }, enseigne: () => dEnseigne(0, 0),
      feu: () => dFeu(0, 0, true, 1.3, false), torche: () => dTorche(0, 0, 1.3), coffre: () => dCoffre(0, 0, false, 1, 'amphore'),
      chaumiere: () => dChaumiere(false), chaumiere1: () => dChaumiere(true), croix: () => dCroix(false), croixPierre: () => dCroix(true), tombe: () => dTombe(), oriflamme: () => dOriflamme(),
      drakkar: () => dDrakkar(true), rempart: () => dRempart(false), tour: () => dRempart(true), eglise: () => dEglise(), cheval: () => dCheval('#2f4a7a'), coffreFranc: () => dCoffre(0, 0, false, 1, 'coffre') };
    l.forEach((k, i) => g.drawImage(decorCuit('vitrine' + k + Math.random(), F[k], k !== 'fresque'), (i % 7) * 170 - 60, Math.floor(i / 7) * 300 - 20));
  }
  OA.dessin = { init, preparer, rendre, taille, vitrine };
})(globalThis.OA);
