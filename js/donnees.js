'use strict';
// Toutes les règles chiffrées du jeu : c'est ici qu'on règle l'équilibrage.
globalThis.OA = globalThis.OA || {};
(function (OA) {
  OA.TITRE = 'Walk of Ages';

  // Expérience (18 déc., audit GPT) : les paliers suivent une première traversée de l'époque.
  // Parade pendant le niveau 1, attaque spéciale pendant le niveau 2, résistance au niveau 3, héros complet vers la fin du niveau 4.
  OA.SEUILS_XP = [0, 35, 85, 155, 245];

  // Un héros par époque. Chacun repart de zéro : expérience, or, armes, améliorations.
  // OA.HEROS désigne toujours celui qui est en jeu.
  OA.PERSOS = {
    cro: { id: 'cro', nom: 'Dominique', titre: 'chasseur du clan de la Rivière', pv: 100, vitesse: 4.6, arme: 'massue',
      acte: 'Acte I — Préhistoire', special: 'Le Coup de tonnerre', parure: 'Peintures de guerre', coffre: 'ballot' },
    rome: { id: 'rome', nom: 'Jean-Christophe', titre: 'légionnaire de Rome', pv: 100, vitesse: 4.6, arme: 'glaive',
      acte: 'Acte II — Antiquité', special: 'Le Choc du bouclier', parure: 'Couleurs de la tunique', coffre: 'amphore' },
    // Acte III, nommé par Tanguy le 17 déc. : un cavalier de la garde du comte Eudes, qui se bat à pied ; son cheval l'attend au camp.
    franc: { id: 'franc', nom: 'Michel Saint-Michel', titre: 'cavalier du comte Eudes', pv: 100, vitesse: 4.6, arme: 'epee',
      acte: 'Acte III — Haut Moyen Âge', special: 'La Charge du cavalier', parure: 'Couleurs du manteau', coffre: 'coffre' },
    // Acte IV, nommé par Tanguy le 17 déc. : un homme d'armes en armure de plates, au siège d'Orléans (1429).
    moyen: { id: 'moyen', nom: 'Messire Sylvain Mollépée', titre: 'homme d’armes du Bâtard d’Orléans', pv: 100, vitesse: 4.6, arme: 'batarde',
      acte: 'Acte IV — Moyen Âge', special: 'La Ruée en armure', parure: 'Couleurs du tabard', coffre: 'coffre' },
    // Acte V, nommée par Tanguy le 17 déc. : une femme, aventurière des bandes françaises de François Ier, à Marignan (1515).
    renais: { id: 'renais', nom: 'Emmeline Tire-à-Gauche', titre: 'aventurière de François Ier', pv: 100, vitesse: 4.7, arme: 'rapiere',
      acte: 'Acte V — Renaissance', special: 'La Botte de Nevers', parure: 'Couleurs du pourpoint', coffre: 'coffre', femme: true },
    // Acte VI : un mousquetaire du roi au siège de La Rochelle (1627-1628). Il ne se bat qu'avec des armes à feu (choix de Tanguy).
    // Nom provisoire, inventé par Claude : Tanguy n'a pas encore choisi.
    grand: { id: 'grand', nom: 'Barnabé Mèche-Courte', titre: 'mousquetaire du roi Louis XIII', pv: 100, vitesse: 4.6, arme: 'mousquet',
      acte: 'Acte VI — Grand Siècle', special: 'Le Coup de crosse', parure: 'Couleurs de la casaque', coffre: 'coffre' },
    // Acte VII : Séraphin Grandcoquin (nom choisi par Tanguy), voltigeur de la Grande Armée à Austerlitz (2 décembre 1805).
    // Ses armes tirent quand elles sont chargées, et piquent ou taillent pendant qu'elles rechargent (choix de Tanguy : le fusil à baïonnette).
    empire: { id: 'empire', nom: 'Séraphin Grandcoquin', titre: 'voltigeur de la Grande Armée', pv: 100, vitesse: 4.6, arme: 'fusil',
      acte: 'Acte VII — Empire', special: 'La Charge à la baïonnette', parure: 'Couleurs de l’habit', coffre: 'coffre' },
    // Acte VIII : un poilu à Verdun (1916). Nom inventé par Claude, Tanguy l'a laissé choisir.
    // Il lance des grenades (choix de Tanguy) : la touche de l'attaque spéciale les lance, dès le niveau 1.
    guerre: { id: 'guerre', nom: 'Firmin Gratte-Boue', titre: 'poilu du 151e régiment d’infanterie', pv: 100, vitesse: 4.5, arme: 'lebel',
      acte: 'Acte VIII — Grande Guerre', special: 'Les Grenades', parure: 'Couleurs de la capote', coffre: 'coffre', grenades: true },
    // Acte IX : un commando français du débarquement en Normandie (6 juin 1944). Nom inventé par Claude, Tanguy l'a laissé choisir.
    // Sa mitraillette tire en rafale tant qu'on garde le bouton enfoncé, et chauffe (choix de Tanguy).
    commando: { id: 'commando', nom: 'Raymond Pied-Mouillé', titre: 'commando du 1er bataillon de fusiliers marins', pv: 100, vitesse: 4.6, arme: 'thompson',
      acte: 'Acte IX — Seconde Guerre mondiale', special: 'Le Plongeon', parure: 'Couleurs du béret', coffre: 'coffre' },
    // Acte X : 2084, le futur (choix de Tanguy, 18 déc.). Une héroïne, au nom inventé par Claude, à faire valider par Tanguy.
    // Sa nouveauté : la navette, un petit véhicule spatial qu'on pilote (V), qui survole les obstacles et tire au laser.
    pilote: { id: 'pilote', nom: 'Gisèle Rétrofusée', titre: 'capitaine de la Patrouille du futur', pv: 100, vitesse: 4.6, arme: 'blaster',
      acte: 'Acte X — Le futur', special: 'Le Saut propulsé', parure: 'Couleurs de la combinaison', coffre: 'coffre', femme: true, navette: true },
  };
  // L'ordre des héros sur la frise : on débloque le suivant en terminant les quatre niveaux du précédent.
  OA.ORDRE = ['cro', 'rome', 'franc', 'moyen', 'renais', 'grand', 'empire', 'guerre', 'commando', 'pilote'];
  OA.HEROS = OA.PERSOS.cro;

  OA.CAPACITES = [
    { niveau: 1, nom: 'Attaque simple', texte: 'Enchaîne jusqu’à trois coups.' },
    { niveau: 2, nom: 'Parade', texte: 'Tiens la garde pour encaisser. Levée juste avant le coup, elle renverse l’adversaire.' },
    { niveau: 3, nom: 'Attaque spéciale', texte: 'Un bond qui frappe tout autour de toi.' },
    { niveau: 4, nom: 'Résistance', texte: 'Tu subis un quart de dégâts en moins.' },
    { niveau: 5, nom: 'Dégâts', texte: 'Tes coups frappent un tiers plus fort.' },
  ];

  // interrompt : si vrai, n'importe quel coup coupe l'attaque d'un ennemi ; sinon seul le 3e coup ou l'attaque spéciale le fait.
  // 17 déc. : Tanguy trouvait le jeu 10 % trop difficile : dégâts et points de vie des ennemis baissés de 10 % partout.
  OA.DIFFICULTES = {
    // Une seule vie partout (choix de Tanguy, 18 déc.) : on tombe, le niveau recommence depuis le début.
    facile: { nom: 'Facile', vies: 1, degats: 0.54, pv: 0.72, attaquants: 1, potions: 2, potion: 0.1, interrompt: true,
      texte: 'Les ennemis frappent moins fort, un seul à la fois, et tes coups interrompent presque toutes leurs attaques.' },
    normal: { nom: 'Normal', vies: 1, degats: 0.9, pv: 0.9, attaquants: 2, potions: 1, potion: 0.06, interrompt: false,
      texte: 'Deux ennemis peuvent t’attaquer en même temps. Une attaque lancée ne s’arrête qu’au troisième coup de ton enchaînement.' },
    difficile: { nom: 'Difficile', vies: 1, degats: 1.22, pv: 1.12, attaquants: 3, potions: 1, potion: 0.04, interrompt: false,
      texte: 'Les ennemis sont plus solides, frappent plus fort et attaquent à trois.' },
  };

  // portee : en cases. arc : demi-angle du coup, en radians. cadence : plus c'est grand, plus c'est lent.
  // Chaque arme a son caractère : recul (multiplie le recul), fort (chaque coup interrompt et fait plier les lourds),
  // assomme (le 3e coup étourdit), critique (chance de dégâts doublés), saigne (dégâts par seconde pendant 3 s), fente (pas en avant).
  OA.ARMES = {
    massue: { nom: 'Massue de chêne', degats: 11, portee: 1.4, arc: 1.3, cadence: 1, recul: 1.5, assomme: true,
      texte: 'Balaie large et repousse. Le 3e coup assomme.' },
    lance: { nom: 'Lance à pointe de silex', degats: 12, portee: 2.5, arc: 0.5, cadence: 0.95, recul: 1.2, fente: 2.4,
      texte: 'Très longue portée, en ligne droite : tiens-les à distance. Le 3e coup est une fente.', origine: 'Dans un ballot de la vallée gelée' },
    hache: { nom: 'Hache de pierre', degats: 19, portee: 1.3, arc: 1.15, cadence: 1.4, recul: 2, fort: true,
      texte: 'Lente mais terrible : chaque coup brise les attaques et fait plier les colosses.', origine: 'Sur Split Lip, l’ours qui ronfle' },
    // Règle de Tanguy : trois armes par époque, pas une de plus (celle du départ, et deux à trouver).
    // Les lames de silex et l'épieu d'ivoire ont été retirés ; leur dessin reste dans dessin.js, au cas où.
    // Les armes du légionnaire (heros : à qui elles appartiennent ; sans rien, c'est Dominique).
    glaive: { heros: 'rome', nom: 'Glaive', degats: 10, portee: 1.3, arc: 1.1, cadence: 0.8, recul: 1, critique: 0.15,
      texte: 'Court et vif : il frappe vite, et un coup sur sept est critique.' },
    pilum: { heros: 'rome', nom: 'Pilum', degats: 13, portee: 2.5, arc: 0.45, cadence: 1, recul: 1.3, fente: 2.2,
      texte: 'Le javelot lourd des légions : très longue portée, en ligne droite. Le 3e coup est une fente.', origine: 'Dans une amphore de la forêt des Boïens' },
    falcata: { heros: 'rome', nom: 'Falcata ibère', degats: 17, portee: 1.4, arc: 1.2, cadence: 1.25, recul: 1.8, fort: true,
      texte: 'L’épée courbe des Ibères, lourde vers la pointe : chaque coup brise les attaques et fait plier les colosses.', origine: 'Dans un coffre carthaginois, sur la Trébie' },
    // Les armes de Michel, cavalier franc.
    epee: { heros: 'franc', nom: 'Épée franque', degats: 10, portee: 1.45, arc: 1.1, cadence: 0.85, recul: 1.1, critique: 0.12,
      texte: 'Longue lame à deux tranchants, bien équilibrée : rapide, et un coup sur huit est critique.' },
    angon: { heros: 'franc', nom: 'Angon', degats: 13, portee: 2.5, arc: 0.45, cadence: 1, recul: 1.3, fente: 2.3,
      texte: 'Le javelot franc à crochets : très longue portée, en ligne droite. Le 3e coup est une fente.', origine: 'Dans un coffre, sur les rives de la Seine' },
    francisque: { heros: 'franc', nom: 'Francisque', degats: 18, portee: 1.35, arc: 1.15, cadence: 1.3, recul: 1.9, fort: true,
      texte: 'La hache des Francs, au fer recourbé : chaque coup brise les attaques et fait plier les colosses.', origine: 'Sur Félicien Maudit-Rouquin' },
    // Les armes de Sylvain, homme d'armes de 1429.
    batarde: { heros: 'moyen', nom: 'Épée bâtarde', degats: 12, portee: 1.55, arc: 1.1, cadence: 0.9, recul: 1.15, critique: 0.12,
      texte: 'L’épée « à une main et demie » : longue lame d’acier, assez légère pour frapper vite. Un coup sur huit est critique.' },
    hallebarde: { heros: 'moyen', nom: 'Hallebarde', degats: 14, portee: 2.6, arc: 0.5, cadence: 1.05, recul: 1.4, fente: 2.3,
      texte: 'Une pique, une hache et un crochet au bout d’une longue hampe : très longue portée. Le 3e coup est une fente.', origine: 'Dans un coffre, sur la rive de la Loire' },
    masse: { heros: 'moyen', nom: 'Masse d’armes', degats: 19, portee: 1.35, arc: 1.15, cadence: 1.3, recul: 2, fort: true,
      texte: 'Une tête d’acier à ailettes, faite pour cabosser les armures : chaque coup brise les attaques et fait plier les colosses.', origine: 'Sur Melvil Mac Fluffy' },
    // Les armes d'Emmeline, en 1515 : la rapière, et les premières armes à feu. tir : l'arme tire une balle au lieu de frapper.
    // Une seule balle par coup, puis il faut recharger (recharge, en secondes) ; la visée se cale sur l'ennemi le plus proche devant soi.
    rapiere: { heros: 'renais', nom: 'Rapière', degats: 10, portee: 1.7, arc: 0.85, cadence: 0.75, recul: 1, critique: 0.18,
      texte: 'Longue lame fine, faite pour l’estoc : elle frappe vite et loin, et un coup sur six est critique.' },
    arquebuse: { heros: 'renais', nom: 'Arquebuse', degats: 42, portee: 8, arc: 0.3, cadence: 1, recul: 2.2, fort: true,
      tir: { vitesse: 24, prep: 0.3, recharge: 1.0, perce: 2 },
      texte: 'Une balle de plomb qui porte très loin et traverse deux ennemis. Mais il faut recharger longtemps entre deux tirs.', origine: 'Dans un coffre, aux portes de Milan' },
    pistolets: { heros: 'renais', nom: 'Pistolets à rouet', degats: 24, portee: 5.5, arc: 0.4, cadence: 1, recul: 1.2,
      tir: { vitesse: 20, prep: 0.1, recharge: 0.35, perce: 1 },
      texte: 'Deux pistolets à la ceinture : ils tirent vite et souvent, mais moins loin et moins fort que l’arquebuse.', origine: 'Dans un coffre suisse, sur les canaux' },
    // Les armes de Barnabé, mousquetaire : trois armes à feu, rien d'autre. plombs : plusieurs balles en éventail (ecart, en radians).
    mousquet: { heros: 'grand', nom: 'Mousquet', degats: 38, portee: 8.5, arc: 0.3, cadence: 1, recul: 2.4, fort: true,
      tir: { vitesse: 24, prep: 0.32, recharge: 1.0, perce: 2 },
      texte: 'Le grand mousquet à mèche des mousquetaires : il porte très loin et sa balle traverse deux ennemis. Recharger prend une seconde.' },
    espingole: { heros: 'grand', nom: 'Espingole', degats: 10, portee: 4.5, arc: 0.6, cadence: 1, recul: 1.6,
      tir: { vitesse: 17, prep: 0.15, recharge: 0.85, perce: 1, plombs: 5, ecart: 0.55 },
      texte: 'Un canon évasé en trompette, bourré de plombs : cinq balles partent en éventail. Terrible de près, inutile de loin.', origine: 'Dans un coffre, sur l’île de Ré' },
    mousqueton: { heros: 'grand', nom: 'Mousqueton', degats: 24, portee: 6.5, arc: 0.4, cadence: 1, recul: 1.2,
      tir: { vitesse: 22, prep: 0.1, recharge: 0.4, perce: 1 },
      texte: 'Le mousquet court des cavaliers : léger, il se recharge vite. Moins fort et moins loin que le grand mousquet.', origine: 'Sur Lord Bouquinquant' },
    // Les armes de Séraphin : chargée, elle tire ; pendant qu'elle recharge, le même bouton frappe au corps à corps (baionnette).
    fusil: { heros: 'empire', nom: 'Fusil à baïonnette', degats: 34, portee: 8, arc: 0.3, cadence: 1, recul: 2.2, fort: true,
      tir: { vitesse: 24, prep: 0.3, recharge: 1.4, perce: 2 },
      baionnette: { degats: 13, portee: 1.9, arc: 0.7, cadence: 0.9, recul: 1.3, critique: 0.1, fente: 1.6 },
      texte: 'Le fusil de l’infanterie : chargé, il tire loin et traverse deux ennemis. Pendant qu’il recharge, le même bouton pique à la baïonnette.' },
    carabine: { heros: 'empire', nom: 'Carabine de voltigeur', degats: 53, portee: 10, arc: 0.25, cadence: 1, recul: 2.6, fort: true,
      tir: { vitesse: 28, prep: 0.4, recharge: 1.8, perce: 3 },
      baionnette: { degats: 11, portee: 1.7, arc: 0.75, cadence: 0.85, recul: 1.1, critique: 0.1 },
      texte: 'Le canon rayé des tireurs d’élite : la balle porte très loin et traverse trois ennemis. Elle recharge lentement ; la baïonnette est courte.', origine: 'Dans un coffre, au bivouac' },
    sabrePistolet: { heros: 'empire', nom: 'Sabre et pistolet', degats: 25, portee: 5.5, arc: 0.4, cadence: 1, recul: 1.2,
      tir: { vitesse: 20, prep: 0.1, recharge: 1.0, perce: 1 },
      baionnette: { degats: 16, portee: 1.6, arc: 1.15, cadence: 0.75, recul: 1.4, critique: 0.15 },
      texte: 'Un pistolet dans une main, un sabre de hussard dans l’autre : un coup de feu, puis le sabre taille large et vite pendant la recharge.', origine: 'Sur l’hetman Vodkarov' },
    // Les armes de Firmin.
    lebel: { heros: 'guerre', nom: 'Fusil Lebel', degats: 40, portee: 8.5, arc: 0.3, cadence: 1, recul: 2.2, fort: true,
      tir: { vitesse: 26, prep: 0.28, recharge: 1.2, perce: 2 },
      baionnette: { degats: 13, portee: 2.0, arc: 0.65, cadence: 0.9, recul: 1.3, critique: 0.1, fente: 1.6 },
      texte: 'Le fusil du poilu et sa longue baïonnette, « Rosalie » : chargé, il tire loin et traverse deux ennemis ; pendant qu’il recharge, il pique.' },
    chauchat: { heros: 'guerre', nom: 'Fusil-mitrailleur Chauchat', degats: 13, portee: 7, arc: 0.35, cadence: 1, recul: 0.9,
      tir: { vitesse: 25, prep: 0.06, recharge: 0.24, perce: 1 },
      texte: 'Le fusil-mitrailleur : il crache les balles l’une après l’autre, sans presque recharger. Chaque balle frappe moins fort.', origine: 'Dans un coffre, au fond du bois des Caures' },
    pelle: { heros: 'guerre', nom: 'Pelle-bêche', degats: 17, portee: 1.55, arc: 1.2, cadence: 0.8, recul: 1.6, critique: 0.18, fort: true,
      texte: 'La petite pelle du fantassin, affûtée sur le côté : on creuse avec, et dans la tranchée, on se bat avec. Large et rapide.', origine: 'Sur le Hauptmann Kartoffel' },
    // Les armes de Raymond. rafale : elles tirent tant qu'on garde le bouton enfoncé ; chaque balle les chauffe (chauffe),
    // elles refroidissent quand on lâche (refroidit, par seconde) ; la jauge pleine, l'arme se bloque jusqu'à refroidir.
    thompson: { heros: 'commando', nom: 'Mitraillette Thompson', degats: 6, portee: 6.5, arc: 0.3, cadence: 1, recul: 0.5,
      tir: { vitesse: 24, prep: 0.05, recharge: 0.1, perce: 1, rafale: true, chauffe: 0.045, refroidit: 0.65, disperse: 0.14, marche: 0.8 },
      texte: 'La mitraillette des commandos : garde le bouton enfoncé, elle tire en rafale. Mais elle chauffe : quand la jauge est pleine, elle se bloque le temps de refroidir.' },
    bren: { heros: 'commando', nom: 'Fusil-mitrailleur Bren', degats: 11, portee: 8.5, arc: 0.3, cadence: 1, recul: 1.0,
      tir: { vitesse: 27, prep: 0.05, recharge: 0.17, perce: 2, rafale: true, chauffe: 0.07, refroidit: 0.5, disperse: 0.06, marche: 0.5 },
      texte: 'Plus lourd que la mitraillette : il tire plus loin, plus fort, et traverse deux ennemis. Mais on marche lentement en tirant, et il chauffe vite.', origine: 'Dans un coffre, derrière les dunes' },
    poignard: { heros: 'commando', nom: 'Poignard de commando', degats: 15, portee: 1.4, arc: 1.0, cadence: 0.6, recul: 1.1, critique: 0.3,
      texte: 'Le poignard des commandos, long et fin : de près, il frappe très vite, et souvent là où ça fait mal. Il ne chauffe jamais.', origine: 'Sur le baron von Roulette' },
    // Les armes de Gisèle, en 2084.
    blaster: { heros: 'pilote', nom: 'Pistolet laser', degats: 15, portee: 8, arc: 0.3, cadence: 1, recul: 0.6,
      tir: { vitesse: 30, prep: 0.05, recharge: 0.3, perce: 1, laser: true },
      texte: 'Le pistolet de la Patrouille : un trait de lumière, vite rechargé. Il ne manque jamais de munitions, seulement de patience.' },
    plasma: { heros: 'pilote', nom: 'Fusil à plasma', degats: 30, portee: 10, arc: 0.3, cadence: 1, recul: 1.4,
      tir: { vitesse: 22, prep: 0.1, recharge: 0.8, perce: 3, laser: true, plasma: true },
      texte: 'Une boule de plasma lente et brûlante : elle traverse trois robots à la suite. Longue à recharger.', origine: 'Dans une capsule, au fond de la mégapole' },
    spatule: { heros: 'pilote', nom: 'Spatule à plasma', degats: 18, portee: 1.6, arc: 1.1, cadence: 0.7, recul: 1.3, critique: 0.2,
      texte: 'L’arme du Grille-Pain 3000 : une spatule de cuisine chauffée au plasma. Large, rapide, et elle sent le pain grillé.', origine: 'Sur le Grille-Pain 3000' },
  };


  // Ce que l'or achète au camp, entre deux niveaux. Chaque rang se paie, et reste acquis.
  OA.AMELIORATIONS = {
    vigueur: { nom: 'Vigueur', pas: 15, prix: [60, 130, 220], texte: '+15 points de vie par rang.' },
    force: { nom: 'Force', pas: 0.08, prix: [80, 160, 260], texte: '+8 % de dégâts par rang.' },
    outre: { nom: 'Outre', pas: 1, prix: [70, 150], texte: 'Une potion de plus au départ de chaque niveau, par rang.' },
    souffle: { nom: 'Souffle', pas: 1, prix: [90, 180], texte: 'L’attaque spéciale se recharge une seconde plus vite, par rang.' },
  };

  // Personnalisation achetée avec l'or.
  OA.PEINTURES = {
    ocre: { nom: 'Ocre rouge', prix: 0, couleur: '#b5492c' },
    craie: { nom: 'Blanc de craie', prix: 40, couleur: '#ece6d6' },
    guede: { nom: 'Bleu de guède', prix: 80, couleur: '#3f6f9f' },
    charbon: { nom: 'Noir de charbon', prix: 120, couleur: '#1e1c1b' },
    // Les récompenses des trophées (choix de Tanguy, 21 déc.) : chaque médaille de l'époque ouvre une couleur de métal, pour ce héros.
    bronze: { nom: 'Bronze', prix: 0, couleur: '#a8683a', medaille: 1 },
    argent: { nom: 'Argent', prix: 0, couleur: '#b8c2cc', medaille: 2 },
    or: { nom: 'Or', prix: 0, couleur: '#e2b23a', medaille: 3 },
  };

  // Objets : des bonus temporaires.
  OA.OBJETS = {
    viande: { nom: 'Viande séchée', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Viande séchée : tes coups frappent moitié plus fort pendant 20 secondes.' },
    peau: { nom: 'Peau d’ours', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Peau d’ours : jetée sur tes épaules, elle divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    herbe: { nom: 'Herbe vive', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Herbe vive : tu cours un tiers plus vite pendant 20 secondes.' },
    // Les mêmes effets à Rome, avec des objets de l'époque.
    ration: { heros: 'rome', nom: 'Ration de légionnaire', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Ration de légionnaire : pain de blé et lard ; tes coups frappent moitié plus fort pendant 20 secondes.' },
    bouclier: { heros: 'rome', nom: 'Bouclier renforcé', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Bouclier renforcé : bordé de fer, il divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    galette: { heros: 'franc', nom: 'Galette de seigle', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Galette de seigle : du pain noir et du lard ; tes coups frappent moitié plus fort pendant 20 secondes.' },
    broigne: { heros: 'franc', nom: 'Broigne', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Broigne : une tunique de cuir cousue d’anneaux de fer ; elle divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    eperons: { heros: 'franc', nom: 'Éperons', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Éperons : ceux d’un cavalier de la garde ; tu cours un tiers plus vite pendant 20 secondes.' },
    pate: { heros: 'moyen', nom: 'Pâté de Pithiviers', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Pâté de Pithiviers : une croûte dorée farcie d’alouettes ; tes coups frappent moitié plus fort pendant 20 secondes.' },
    pavois: { heros: 'moyen', nom: 'Pavois', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Pavois : le grand bouclier peint des arbalétriers ; il divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    cotignac: { heros: 'moyen', nom: 'Cotignac', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Cotignac : la pâte de coing d’Orléans, très sucrée ; tu cours un tiers plus vite pendant 20 secondes.' },
    panettone: { heros: 'renais', nom: 'Panettone', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Panettone : la grosse brioche de Milan, aux raisins secs ; tes coups frappent moitié plus fort pendant 20 secondes.' },
    brigandine: { heros: 'renais', nom: 'Brigandine', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Brigandine : un gilet de velours doublé de plaques d’acier ; il divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    grappa: { heros: 'renais', nom: 'Grappa', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Grappa : l’eau-de-vie des paysans lombards ; tu cours un tiers plus vite pendant 20 secondes.' },
    singe: { heros: 'guerre', nom: 'Boîte de singe', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Boîte de singe : le bœuf en conserve des tranchées ; tes coups frappent moitié plus fort pendant 20 secondes.' },
    adrian: { heros: 'guerre', nom: 'Casque Adrian', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Casque Adrian : le casque d’acier bleu horizon ; il divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    camembert: { heros: 'commando', nom: 'Camembert', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Camembert : offert par une fermière normande, bien coulant ; tes coups frappent moitié plus fort pendant 20 secondes.' },
    beretVert: { heros: 'commando', nom: 'Béret vert', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Béret vert : celui des commandos ; il ne protège de rien, mais on se bat comme si. Il divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    pizza: { heros: 'pilote', nom: 'Pizza lyophilisée', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Pizza lyophilisée : une pastille qu’on mouille, et la voilà grande comme une assiette ; tes coups frappent moitié plus fort pendant 20 secondes.' },
    combi: { heros: 'pilote', nom: 'Combinaison renforcée', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Combinaison renforcée : des plaques de céramique cousues dedans ; elle divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    soda: { heros: 'pilote', nom: 'Soda à l’hélium', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Soda à l’hélium : on se sent léger, et on parle avec une petite voix ; tu cours un tiers plus vite pendant 20 secondes.' },
    calva: { heros: 'commando', nom: 'Calvados', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Calvados : l’eau-de-vie de pomme normande ; tu cours un tiers plus vite pendant 20 secondes.' },
    gnole: { heros: 'guerre', nom: 'Gnôle', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Gnôle : un quart d’eau-de-vie avant l’assaut ; tu cours un tiers plus vite pendant 20 secondes.' },
    soupe: { heros: 'empire', nom: 'Soupe à l’oignon', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Soupe à l’oignon : brûlante, au bivouac ; tes coups frappent moitié plus fort pendant 20 secondes.' },
    capote: { heros: 'empire', nom: 'Capote', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Capote : l’épais manteau de laine du grognard ; il divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    cafe: { heros: 'empire', nom: 'Café', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Café : un quart de café noir, au petit matin ; tu cours un tiers plus vite pendant 20 secondes.' },
    mouclade: { heros: 'grand', nom: 'Mouclade', effet: 'force', duree: 20, court: 'Force +50 %', texte: 'Mouclade : des moules à la crème et au safran, comme à La Rochelle ; tes coups frappent moitié plus fort pendant 20 secondes.' },
    buffle: { heros: 'grand', nom: 'Buffle', effet: 'peau', duree: 20, court: 'Dégâts reçus ÷ 2', texte: 'Buffle : l’épais manteau de cuir des soldats ; il divise par deux les dégâts que tu reçois pendant 20 secondes.' },
    cognac: { heros: 'grand', nom: 'Cognac', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Cognac : l’eau-de-vie de la Charente toute proche ; tu cours un tiers plus vite pendant 20 secondes.' },
    posca: { heros: 'rome', nom: 'Gourde de posca', effet: 'vif', duree: 20, court: 'Vitesse +30 %', texte: 'Gourde de posca : le vinaigre coupé d’eau des soldats ; tu cours un tiers plus vite pendant 20 secondes.' },
  };
  // Les objets que peut trouver un héros : ceux de son époque.
  OA.objetsDu = (heros) => Object.keys(OA.OBJETS).filter((k) => (OA.OBJETS[k].heros || 'cro') === (heros || 'cro'));
  // Le nom affiché sous la fiche pour un effet en cours, selon l'objet qui l'a donné.
  OA.nomEffet = (heros, effet) => { const k = OA.objetsDu(heros).find((id) => OA.OBJETS[id].effet === effet); return k ? OA.OBJETS[k].nom.split(' ')[0] + ' : ' + OA.OBJETS[k].court.toLowerCase() : OA.NOMS_EFFETS[effet]; };
  OA.NOMS_EFFETS = { force: 'Viande : force', peau: 'Peau d’ours : protection', vif: 'Herbe : vitesse' };
  OA.SOIN_POTION = 45;
  // Ce qu'on trouve en chemin change avec l'époque (choix de Tanguy, 18 déc.) : le coffre, la potion, la monnaie, ce que laissent les colosses.
  // coffre / potion / piece / soin : la façon de les dessiner.
  OA.EPOQUE = {
    cro: { coffre: 'ballot', coffres: 'ballots de peaux', potion: 'gourde', nomPotion: 'Gourde de tisane', monnaie: 'coquillages', piece: 'coquillage', soin: 'gigot', nomSoin: 'Gigot' },
    rome: { coffre: 'amphore', coffres: 'amphores', potion: 'pot', nomPotion: 'Pot de baume', monnaie: 'sesterces', piece: 'bronze', soin: 'pain', nomSoin: 'Pain et lard' },
    franc: { coffre: 'coffre', coffres: 'coffres', potion: 'corne', nomPotion: 'Corne d’hydromel', monnaie: 'deniers', piece: 'argent', soin: 'gigot', nomSoin: 'Jambon' },
    moyen: { coffre: 'bahut', coffres: 'bahuts ferrés', potion: 'fiole', nomPotion: 'Fiole d’élixir', monnaie: 'écus', piece: 'or', soin: 'pain', nomSoin: 'Miche et fromage' },
    renais: { coffre: 'cassone', coffres: 'coffres peints', potion: 'fiole', nomPotion: 'Fiole de thériaque', monnaie: 'ducats', piece: 'or', soin: 'pain', nomSoin: 'Pain et saucisson' },
    grand: { coffre: 'tonneau', coffres: 'tonneaux', potion: 'flacon', nomPotion: 'Eau d’arquebusade', monnaie: 'pistoles', piece: 'or', soin: 'pain', nomSoin: 'Pain et morue' },
    empire: { coffre: 'caisse', coffres: 'caisses du régiment', potion: 'flacon', nomPotion: 'Vulnéraire', monnaie: 'napoléons', piece: 'or', soin: 'pain', nomSoin: 'Biscuit et lard' },
    guerre: { coffre: 'munitions', coffres: 'caisses de munitions', potion: 'trousse', nomPotion: 'Pansement', monnaie: 'sous', piece: 'billet', soin: 'boite', nomSoin: 'Boîte de singe' },
    pilote: { coffre: 'capsule', coffres: 'capsules de ravitaillement', potion: 'injecteur', nomPotion: 'Injecteur de nano-soins', monnaie: 'crédits', piece: 'credit', soin: 'tube', nomSoin: 'Purée en tube' },
    commando: { coffre: 'conteneur', coffres: 'conteneurs parachutés', potion: 'trousse', nomPotion: 'Trousse de secours', monnaie: 'francs', piece: 'billet', soin: 'boite', nomSoin: 'Ration K' },
  };
  OA.epoque = () => OA.EPOQUE[(OA.HEROS && OA.HEROS.id) || 'cro'] || OA.EPOQUE.cro;
  OA.SOIN_GIGOT = 30;

  // Les bords du chemin sont des courbes. Un relief ou une rive ({ x0, x1, h }) est une bosse aux bouts arrondis :
  // pleine hauteur au milieu, qui monte en douceur sur environ une case et demie à chaque bout.
  const lisse = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  OA.bosse = (s, x) => {
    if (x <= s.x0 || x >= s.x1) return 0;
    const r = Math.min(1.5, (s.x1 - s.x0) / 4);
    return s.h * lisse(Math.min((x - s.x0) / r, (s.x1 - x) / r));
  };
  // Le bord haut du chemin. Il vaut le décalage du chemin d'ordinaire. Il recule dans un recoin creusé dans la falaise
  // (h négatif, souvent un coffre au fond) et avance là où la roche mord sur le chemin (h positif).
  OA.bordHaut = (N, x) => { let h = OA.decalage(N, x); const r = N.reliefs; if (r) for (const s of r) if (x > s.x0 && x < s.x1) h += OA.bosse(s, x); return h; };
  // Le plus petit y permis à quelque chose de rayon m posé en x.
  OA.yMin = (N, x, m) => Math.max(OA.bordHaut(N, x - m), OA.bordHaut(N, x), OA.bordHaut(N, x + m)) + m; // le gigot laissé par un Briseur d'os
  // Le bord bas du chemin, côté eau : la largeur plus le décalage. Une rive (h positif) est une langue de terre qui avance dans l'eau.
  OA.bordBas = (N, x) => { let h = N.largeur + OA.decalage(N, x); const r = N.rives; if (r) for (const s of r) if (x > s.x0 && x < s.x1) h += OA.bosse(s, x); return h; };
  // Le chemin serpente : il est décalé vers le bas selon une vague douce d'amplitude A et de période P,
  // nulle au départ (x0) et à partir de x1 (l'arène du boss, le bout du chemin), avec une montée progressive.
  OA.decalage = (N, x) => {
    const v = N.vague;
    if (!v) return 0;
    const k = lisse(Math.min((x - v.x0) / 10, (v.x1 - x) / 10)), t = (x - v.x0) / v.P + v.ph, f = t - Math.floor(t);
    // Chaque époque a sa façon de tourner (21 déc.) : une vague douce, les dents de scie d'une tranchée (Verdun),
    // ou des marches à angle droit (2084).
    if (v.forme === 'dents') return k * v.A * (1 - Math.abs(2 * f - 1));
    if (v.forme === 'marches') return k * v.A * (f < 0.4 ? 0 : f < 0.5 ? lisse((f - 0.4) / 0.1) : f < 0.9 ? 1 : 1 - lisse((f - 0.9) / 0.1));
    return k * v.A * (0.5 - 0.5 * Math.cos(2 * Math.PI * t));
  };
  // Les niveaux sont écrits comme si le chemin allait tout droit : on pose sur le chemin qui serpente
  // les massifs, les coffres, les feux, le départ et les entrées des ennemis.
  OA.redresser = (N) => {
    if (N.redresse || !N.vague) return;
    N.redresse = true;
    const dy = (x) => OA.decalage(N, x);
    // Les massifs qui se touchent forment un seul obstacle : ils glissent ensemble.
    const M = N.massifs || [], grp = M.map((_, i) => i);
    const chef = (i) => (grp[i] === i ? i : (grp[i] = chef(grp[i])));
    for (let a = 0; a < M.length; a++) for (let b = a + 1; b < M.length; b++) {
      const u = M[a], v = M[b];
      if (u.x0 <= v.x1 && v.x0 <= u.x1 && u.y0 <= v.y1 && v.y0 <= u.y1) grp[chef(a)] = chef(b);
    }
    const decal = new Map();
    for (let i = 0; i < M.length; i++) {
      const g = chef(i);
      if (decal.has(g)) continue;
      const tous = M.filter((_, k) => chef(k) === g);
      const x0 = Math.min(...tous.map((m) => m.x0)), x1 = Math.max(...tous.map((m) => m.x1));
      const y0 = Math.min(...tous.map((m) => m.y0)), y1 = Math.max(...tous.map((m) => m.y1));
      // Près d'un bord, on garde au moins le passage d'origine entre l'obstacle et ce bord.
      const ds = [x0, (x0 + x1) / 2, x1].map(dy);
      decal.set(g, y1 > N.largeur - 1.5 ? Math.min(...ds) : y0 < 1.5 ? Math.max(...ds) : ds[1]);
    }
    M.forEach((m, i) => {
      // Un massif collé à la falaise ou à la rive le reste : on le prolonge dans la roche ou dans l'eau.
      if (m.y0 <= 0.01) m.y0 -= 2;
      if (m.y1 >= N.largeur - 0.01) m.y1 += 2;
      const k = decal.get(chef(i));
      m.y0 += k; m.y1 += k;
    });
    for (const c of N.coffres || []) c.y += dy(c.x);
    for (const f of N.feux || []) f.y += dy(f.x);
    N.depart.y += dy(N.depart.x);
    for (const z of N.zones) for (const v of z.vagues) for (const q of v) {
      if (q.y === undefined) continue;
      q.y += q.de === 'avant' ? dy(z.x1 - 2) : q.de === 'arriere' ? dy(z.x0 + 2) : 0;
    }
    const zb = N.zones.find((z) => z.boss);
    for (const ap of N.appels || []) for (const q of ap.qui) if (q.y !== undefined && zb) q.y += q.de === 'avant' ? dy(zb.x1 - 2) : dy(zb.x0 + 2);
  };
  // Le plus grand y permis à quelque chose de rayon m posé en x.
  OA.yMax = (N, x, m) => Math.min(OA.bordBas(N, x - m), OA.bordBas(N, x), OA.bordBas(N, x + m)) - m;
  // Le milieu du chemin en x, sans compter les recoins.
  OA.milieu = (N, x) => { const d = OA.decalage(N, x); return (Math.max(d, OA.bordHaut(N, x)) + Math.min(N.largeur + d, OA.bordBas(N, x))) / 2; };
  OA.POTIONS_MAX = 4;

  // Les massifs : des blocs de roche posés au milieu du chemin ({ x0, x1, y0, y1 }, en cases entières). On passe au-dessus ou au-dessous :
  // le chemin se divise, les tirs s'y brisent, et les ennemis les contournent.
  OA.dansMassif = (N, x, y, m) => { const M = N.massifs; if (M) for (const s of M) if (x > s.x0 - m && x < s.x1 + m && y > s.y0 - m && y < s.y1 + m) return s; return null; };
  // Le segment a-b traverse-t-il le rectangle ?
  OA.coupe = (...a) => coupe(...a);
  function coupe(ax, ay, bx, by, x0, x1, y0, y1) {
    let t0 = 0, t1 = 1;
    const dx = bx - ax, dy = by - ay;
    for (const [p, q] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return t0 < t1;
  }
  // Pour aller de a vers b sans traverser un massif : renvoie le point à viser d'abord (un coin du massif), ou null si la voie est libre.
  // Pour chercher un chemin, des massifs qui se touchent comptent pour un seul bloc (leur rectangle englobant) :
  // on contourne un mur en L par l'extérieur au lieu de s'engouffrer dans son creux.
  OA.blocs = (N) => {
    if (N._blocs) return N._blocs;
    const M = N.massifs || [], grp = M.map((_, i) => i);
    const chef = (i) => (grp[i] === i ? i : (grp[i] = chef(grp[i])));
    for (let a = 0; a < M.length; a++) for (let b = a + 1; b < M.length; b++) {
      const u = M[a], v = M[b];
      if (u.x0 <= v.x1 + 0.05 && v.x0 <= u.x1 + 0.05 && u.y0 <= v.y1 + 0.05 && v.y0 <= u.y1 + 0.05) grp[chef(a)] = chef(b);
    }
    const B = new Map();
    M.forEach((m, i) => {
      const g = chef(i), r = B.get(g);
      if (!r) B.set(g, { x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1 });
      else { r.x0 = Math.min(r.x0, m.x0); r.x1 = Math.max(r.x1, m.x1); r.y0 = Math.min(r.y0, m.y0); r.y1 = Math.max(r.y1, m.y1); }
    });
    return (N._blocs = [...B.values()]);
  };
  // Le point à viser : si le chemin vers le coin choisi est lui-même barré par un autre massif, on contourne d'abord celui-là.
  OA.detour = (N, ax, ay, bx, by, m, prof = 0) => {
    const w = detour1(N, ax, ay, bx, by, m);
    if (!w || prof >= 2) return w;
    return OA.detour(N, ax, ay, w[0], w[1], m, prof + 1) || w;
  };
  const detour1 = (N, ax, ay, bx, by, m) => {
    const M = OA.blocs(N);
    if (!M) return null;
    const d = (px, py, qx, qy) => Math.hypot(px - qx, py - qy);
    for (const s of M) {
      const x0 = s.x0 - m, x1 = s.x1 + m, y0 = s.y0 - m, y1 = s.y1 + m, e = 0.2;
      if (!coupe(ax, ay, bx, by, x0, x1, y0, y1)) continue;
      const libre = (px, py, qx, qy) => !coupe(px, py, qx, qy, x0, x1, y0, y1);
      if (bx > x0 && bx < x1 && by > y0 && by < y1) {
        // Le but est dans la roche : on vise le bord le plus proche de lui.
        const dg = bx - x0, dd = x1 - bx, dh = by - y0, db = y1 - by, mn = Math.min(dg, dd, dh, db);
        if (mn === dh) by = y0 - e; else if (mn === db) by = y1 + e; else if (mn === dg) bx = x0 - e; else bx = x1 + e;
        if (libre(ax, ay, bx, by)) return [bx, by];
      }
      // On passe par les coins du massif : le premier coin du plus court chemin.
      const C = [[x0 - e, y0 - e], [x1 + e, y0 - e], [x1 + e, y1 + e], [x0 - e, y1 + e]];
      let choix = null, mieux = 1e9;
      // Ce qu'il reste à parcourir depuis chaque coin : en ligne droite si le but est en vue, sinon par un coin voisin.
      const dehors = (c) => c[1] < OA.yMin(N, c[0], 0.3) || c[1] > OA.yMax(N, c[0], 0.3);
      const reste = C.map((c, i) => {
        if (dehors(c)) return 1e9;
        if (libre(c[0], c[1], bx, by)) return d(c[0], c[1], bx, by);
        let r = 1e6;
        for (const k of [(i + 1) % 4, (i + 3) % 4]) { const c2 = C[k]; if (libre(c2[0], c2[1], bx, by)) r = Math.min(r, d(c[0], c[1], c2[0], c2[1]) + d(c2[0], c2[1], bx, by)); }
        return r;
      });
      // Arrivé sur un coin, on continue vers le suivant sans remettre le trajet en question (sinon on hésite sur place).
      const ici = C.findIndex((c) => d(ax, ay, c[0], c[1]) < 0.08);
      if (ici >= 0) {
        for (const k of [(ici + 1) % 4, (ici + 3) % 4]) { const t = d(C[ici][0], C[ici][1], C[k][0], C[k][1]) + reste[k]; if (t < mieux) { mieux = t; choix = C[k]; } }
        return choix;
      }
      for (let i = 0; i < 4; i++) {
        const c = C[i], da = d(ax, ay, c[0], c[1]);
        if (!libre(ax, ay, c[0], c[1])) continue;
        if (da + reste[i] < mieux) { mieux = da + reste[i]; choix = c; }
      }
      if (choix) return choix;
      // Collé contre la roche : on s'en écarte par le coin le plus proche.
      for (const c of C) { const da = d(ax, ay, c[0], c[1]); if (da >= 0.08 && da < mieux) { mieux = da; choix = c; } }
      return choix;
    }
    return null;
  };

  // xp : calculé pour qu'une traversée des quatre niveaux rapporte environ 270 XP, soit le niveau 5 (245 XP) à la fin de la première traversée.
  OA.ENNEMIS = {
    loup: { nom: 'Loup', pv: 22, vitesse: 3.7, degats: 8, xp: 1, or: [0, 2], rayon: 0.36,
      prep: 0.55, recup: 0.75, pause: 1.3 },
    // Le cavalier de loup : un Chasseur de la Dent sur un grand loup. Il bondit comme la meute, mais plus fort ;
    // abattu, le loup s'effondre et le chasseur, désarçonné, se relève et continue à pied (demonte).
    cavalier: { nom: 'Cavalier de loup', ia: 'loup', pv: 48, vitesse: 3.9, degats: 14, xp: 2, or: [1, 4], rayon: 0.46,
      prep: 0.5, recup: 0.85, pause: 1.2, demonte: 'chasseur' },
    chasseur: { nom: 'Chasseur de la Dent', pv: 55, vitesse: 2.2, degats: 13, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.7, recup: 0.7, pause: 0.9, portee: 1.7, arc: 0.95 },
    // tireur : n'importe quel coup interrompt son tir.
    lanceur: { nom: 'Lanceur de sagaies', pv: 30, vitesse: 2.1, degats: 10, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 0.9, recup: 0.6, pause: 2.2, tireur: true },
    // Le Porte-braise lance un tison qui retombe là où se tient le héros : un cercle à quitter, pas une ligne.
    braise: { nom: 'Porte-braise', pv: 36, vitesse: 2.0, degats: 14, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.15, recup: 0.8, pause: 2.6, rayonCoup: 1.25, tireur: true },
    // lourd : les coups simples ne le font ni reculer ni broncher ; seuls le 3e coup, la spéciale et la parade l'arrêtent.
    briseur: { nom: 'Briseur d’os', pv: 120, vitesse: 1.7, degats: 20, xp: 3, or: [3, 7], rayon: 0.52,
      prep: 1.0, recup: 1.3, pause: 1.3, portee: 1.5, rayonCoup: 1.45, lourd: true },
    ours: { nom: 'Split Lip, l’ours qui ronfle', boss: true, pv: 1300, vitesse: 1.9, degats: 22, xp: 15, or: [35, 35], rayon: 1.0,
      recup: 0.9, arme: 'hache' },
    // fragile : dégâts multipliés quand il est sonné.
    mammouth: { nom: 'Vieux-Père, le mammouth égoïste', boss: true, pv: 2250, vitesse: 1.7, degats: 24, xp: 25, or: [60, 60], rayon: 1.45,
      recup: 0.9, fragile: 1.5 },
    // Acte II. ia : la façon de se battre, reprise d'un ennemi du premier acte.
    molosse: { nom: 'Molosse de guerre', ia: 'loup', pv: 26, vitesse: 3.6, degats: 9, xp: 1, or: [0, 2], rayon: 0.38,
      prep: 0.55, recup: 0.75, pause: 1.3 },
    gaulois: { nom: 'Guerrier boïen', ia: 'chasseur', pv: 60, vitesse: 2.3, degats: 13, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.7, recup: 0.7, pause: 0.9, portee: 1.8, arc: 0.95 },
    frondeur: { nom: 'Frondeur', ia: 'lanceur', pv: 30, vitesse: 2.2, degats: 9, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 0.85, recup: 0.6, pause: 2.1, tireur: true, pierre: true },
    gesate: { nom: 'Gésate', ia: 'briseur', pv: 125, vitesse: 1.8, degats: 20, xp: 3, or: [3, 7], rayon: 0.5,
      prep: 1.0, recup: 1.3, pause: 1.3, portee: 1.5, rayonCoup: 1.45, lourd: true },
    // Le sonneur boïen : il reste en retrait et souffle dans sa corne ; deux sangliers sortent du bois. Abats-le d'abord.
    sonneur: { nom: 'Sonneur boïen', ia: 'sonneur', pv: 44, vitesse: 2.2, degats: 0, xp: 2, or: [2, 5], rayon: 0.4,
      prep: 1.1, recup: 0.9, pause: 4.0, tireur: true },
    // Les sangliers appelés par le sonneur : ils foncent tête basse, défenses en avant. invoque : ils ne rapportent rien.
    sanglier: { nom: 'Sanglier', ia: 'loup', pv: 30, vitesse: 3.5, degats: 11, xp: 0, or: [0, 0], rayon: 0.42,
      prep: 0.6, recup: 0.9, pause: 1.3, invoque: true },
    // L'Eubage, devin du bois sacré : il jette une braise bénite là où tu te tiens, comme le Porte-braise.
    eubage: { nom: 'Eubage', ia: 'braise', pv: 34, vitesse: 2.0, degats: 13, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.1, recup: 0.8, pause: 2.5, rayonCoup: 1.25, tireur: true },
    // Les corbeaux du druide : rapides, fragiles, ils fondent sur toi comme des chiens. invoque : ils ne rapportent rien.
    corbeau: { nom: 'Corbeau', ia: 'loup', pv: 14, vitesse: 4.4, degats: 6, xp: 0, or: [0, 0], rayon: 0.3,
      prep: 0.5, recup: 0.6, pause: 1.0, invoque: true },
    // Le premier chef de l'acte II. Il garde ses distances, appelle la foudre en salves, lâche ses corbeaux,
    // et s'évanouit dans la brume quand on le serre de trop près. Après une salve, il reste un moment épuisé : c'est là qu'il faut frapper.
    // L'armée d'Hannibal. Le Numide harcèle : il lance ses javelots en courant et ne se laisse pas approcher.
    numide: { nom: 'Javelinier numide', ia: 'lanceur', pv: 30, vitesse: 3.3, degats: 10, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 0.75, recup: 0.5, pause: 1.9, tireur: true },
    // Le Baléare : le meilleur frondeur du monde. Sa pierre frappe plus fort que celle des Boïens.
    baleare: { nom: 'Frondeur baléare', ia: 'lanceur', pv: 28, vitesse: 2.3, degats: 14, xp: 2, or: [1, 5], rayon: 0.38,
      prep: 0.75, recup: 0.55, pause: 1.9, tireur: true, pierre: true },
    // L'Ibère : petit bouclier rond, épée courbe ; il frappe vite.
    ibere: { nom: 'Guerrier ibère', ia: 'chasseur', pv: 60, vitesse: 2.9, degats: 13, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.55, recup: 0.6, pause: 0.8, portee: 1.6, arc: 1.0 },
    // Le Libyen : grand bouclier, longue lance. Il tient les gués et pique loin, en ligne droite.
    libyen: { nom: 'Lancier libyen', ia: 'piquier', pv: 95, vitesse: 2.0, degats: 18, xp: 2, or: [2, 5], rayon: 0.45,
      prep: 0.8, recup: 0.95, pause: 1.2, portee: 2.7, larg: 0.9 },
    // Hannibal sur Surus, son dernier éléphant. L'éléphant charge, balaie de la trompe et piétine ; Hannibal, borgne, lance ses javelots d'en haut.
    hannibal: { nom: 'Hannibal et Troicenbal', boss: true, pv: 3200, vitesse: 1.8, degats: 24, xp: 30, or: [70, 70], rayon: 1.45,
      recup: 0.9, arme: 'falcata', fragile: 1.5 },
    // Acte III : les Danois de Sigfred devant Paris, 885.
    // Le pillard : hache et bouclier rond peint, il frappe vite et revient à la charge.
    pillard: { nom: 'Pillard danois', ia: 'chasseur', pv: 62, vitesse: 2.6, degats: 13, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.65, recup: 0.7, pause: 0.85, portee: 1.7, arc: 1.0 },
    // L'archer : il tire de loin, en ligne droite ; n'importe quel coup interrompt son tir.
    archer: { nom: 'Archer danois', ia: 'lanceur', pv: 30, vitesse: 2.3, degats: 11, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 0.85, recup: 0.6, pause: 2.0, tireur: true, fleche: true },
    // Le lancier : grand bouclier, longue lance ; il pique loin, en ligne droite, comme le Libyen.
    lancier: { nom: 'Lancier danois', ia: 'piquier', pv: 92, vitesse: 2.0, degats: 17, xp: 2, or: [2, 5], rayon: 0.45,
      prep: 0.8, recup: 0.95, pause: 1.2, portee: 2.7, larg: 0.9 },
    // Le porte-feu : il jette un pot de poix enflammée là où tu te tiens (un cercle à quitter).
    portefeu: { nom: 'Porte-feu', ia: 'braise', pv: 36, vitesse: 2.0, degats: 14, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.1, recup: 0.8, pause: 2.5, rayonCoup: 1.3, tireur: true },
    // Le berserk : torse nu sous une peau d'ours, grande hache à deux mains ; lourd, il ne bronche pas sous les coups simples.
    berserk: { nom: 'Berserk', ia: 'briseur', pv: 130, vitesse: 1.9, degats: 21, xp: 3, or: [3, 7], rayon: 0.52,
      prep: 1.0, recup: 1.3, pause: 1.3, portee: 1.5, rayonCoup: 1.5, lourd: true },
    // Rollon le Marcheur : si grand qu'aucun cheval ne pouvait le porter. Il balaie de sa francisque, fonce épaule en avant,
    // abat sa hache au sol quand il est blessé, et rameute ses hommes.
    rollon: { nom: 'Félicien Maudit-Rouquin', boss: true, pv: 1750, vitesse: 2.0, degats: 21, xp: 16, or: [38, 38], rayon: 0.75,
      recup: 0.95, arme: 'francisque' },
    // Sigfred, roi de mer des Danois : grande hache, mur de boucliers, haches de jet ; il appelle ses équipages.
    sigfred: { nom: 'Humide Jack', boss: true, pv: 3600, vitesse: 2.1, degats: 23, xp: 30, or: [70, 70], rayon: 0.7,
      recup: 0.95, fragile: 1.4 },
    // Acte IV : les Anglais devant Orléans, 1429. Tabards blancs à croix rouge, bassinets d'acier.
    // Le coutilier : épée courte et bouclier rond ; il frappe vite et revient à la charge.
    coutilier: { nom: 'Coutilier anglais', ia: 'chasseur', pv: 64, vitesse: 2.6, degats: 13, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.65, recup: 0.7, pause: 0.85, portee: 1.7, arc: 1.0 },
    // L'archer au grand arc : il tire de loin, plus souvent que les archers danois ; n'importe quel coup interrompt son tir.
    longbow: { nom: 'Archer anglais', ia: 'lanceur', pv: 30, vitesse: 2.3, degats: 12, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 0.8, recup: 0.55, pause: 1.7, tireur: true, fleche: true },
    // Le vougier : une longue vouge ; il pique loin, en ligne droite.
    vougier: { nom: 'Vougier', ia: 'piquier', pv: 95, vitesse: 2.0, degats: 17, xp: 2, or: [2, 5], rayon: 0.45,
      prep: 0.8, recup: 0.95, pause: 1.2, portee: 2.8, larg: 0.9 },
    // Le canonnier : il pointe sa couleuvrine ; un boulet de pierre tombe là où tu te tiens (un grand cercle à quitter).
    canonnier: { nom: 'Canonnier', ia: 'braise', pv: 38, vitesse: 1.9, degats: 16, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.25, recup: 0.9, pause: 2.8, rayonCoup: 1.5, tireur: true },
    // Le chevalier anglais : armure complète et hache d'armes à deux mains ; il ne bronche pas sous les coups simples.
    chevalierA: { nom: 'Chevalier anglais', ia: 'briseur', pv: 140, vitesse: 1.9, degats: 21, xp: 3, or: [3, 7], rayon: 0.52,
      prep: 1.0, recup: 1.3, pause: 1.3, portee: 1.6, rayonCoup: 1.5, lourd: true },
    // Melvil Mac Fluffy (nom choisi par Tanguy, d'après le capitaine anglais Talbot) : sa masse, les volées de ses archers,
    // ses chats noirs, et l'heure du thé (voir jeu.js).
    talbot: { nom: 'Melvil Mac Fluffy', boss: true, pv: 1750, vitesse: 2.0, degats: 21, xp: 16, or: [38, 38], rayon: 0.7,
      recup: 0.95, arme: 'masse', fragile: 1.4 },
    // Archi-Brune de Sainte Bertil, une femme (nom choisi par Tanguy ; le rôle de Glasdale, capitaine des Tourelles) :
    // enchaînement à l'épée, bombarde, poix (voir jeu.js).
    glacidas: { nom: 'Archi-Brune de Sainte Bertil', boss: true, pv: 1700, vitesse: 2.1, degats: 23, xp: 30, or: [70, 70], rayon: 0.7,
      recup: 0.9, fragile: 1.4 },
    // Acte V : les Suisses à Marignan, 1515. Pourpoints rayés et tailladés, croix blanche cousue sur la poitrine.
    // Le hallebardier : la hallebarde, arme des cantons ; il frappe large.
    hallebardier: { nom: 'Hallebardier suisse', ia: 'chasseur', pv: 66, vitesse: 2.4, degats: 14, xp: 1, or: [1, 4], rayon: 0.42,
      prep: 0.7, recup: 0.7, pause: 0.9, portee: 1.9, arc: 1.0 },
    // Le fantassin à la dague suisse : petit, vif, il revient sans cesse à la charge.
    fantassin: { nom: 'Fantassin suisse', ia: 'chasseur', pv: 58, vitesse: 3.0, degats: 12, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.5, recup: 0.55, pause: 0.75, portee: 1.5, arc: 1.0 },
    // L'arbalétrier : un carreau lourd, en ligne droite ; n'importe quel coup interrompt son tir.
    arbaletrier: { nom: 'Arbalétrier', ia: 'lanceur', pv: 32, vitesse: 2.2, degats: 13, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 0.9, recup: 0.6, pause: 2.1, tireur: true, fleche: true },
    // L'arquebusier : sa balle part très vite. Le cercle rouge au bout du canon prévient du tir.
    arquebusier: { nom: 'Arquebusier suisse', ia: 'lanceur', pv: 30, vitesse: 2.6, degats: 15, xp: 2, or: [1, 5], rayon: 0.38,
      prep: 1.0, recup: 0.7, pause: 2.4, tireur: true, balle: true },
    // Le piquier : la pique de cinq mètres, mur des cantons ; il pique plus loin que tout le monde.
    piquierS: { nom: 'Piquier suisse', ia: 'piquier', pv: 96, vitesse: 1.9, degats: 18, xp: 2, or: [2, 5], rayon: 0.45,
      prep: 0.85, recup: 0.95, pause: 1.2, portee: 3.1, larg: 0.9 },
    // Le double-solde : l'espadon à deux mains qui ouvre les rangs de piques ; il ne bronche pas sous les coups simples.
    doppel: { nom: 'Double-solde', ia: 'briseur', pv: 135, vitesse: 1.9, degats: 21, xp: 3, or: [3, 7], rayon: 0.52,
      prep: 1.0, recup: 1.3, pause: 1.3, portee: 1.7, rayonCoup: 1.55, lourd: true },
    // Le couleuvrinier : il pointe sa couleuvrine ; un boulet tombe là où tu te tiens.
    couleuvrinier: { nom: 'Couleuvrinier', ia: 'braise', pv: 36, vitesse: 1.9, degats: 15, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.2, recup: 0.9, pause: 2.7, rayonCoup: 1.45, tireur: true },
    // Le tambour : il reste en retrait et bat la charge ; deux « enfants perdus » accourent. Abats-le d'abord.
    tambour: { nom: 'Tambour suisse', ia: 'sonneur', pv: 44, vitesse: 2.2, degats: 0, xp: 2, or: [2, 5], rayon: 0.4,
      prep: 1.1, recup: 0.9, pause: 4.0, tireur: true, appelle: 'enfant', cri: 'Enfants perdus !' },
    // Les « enfants perdus » : les jeunes qui courent devant les carrés suisses. Rapides et fragiles ; ils ne rapportent rien.
    enfant: { nom: 'Enfant perdu', ia: 'chasseur', pv: 28, vitesse: 3.4, degats: 9, xp: 0, or: [0, 0], rayon: 0.38,
      prep: 0.45, recup: 0.6, pause: 0.8, portee: 1.4, arc: 1.0, invoque: true },
    // Le premier chef suisse (nom inventé, à confirmer par Tanguy) : espadon, toupie, pendules à coucou (voir jeu.js).
    hans: { nom: 'Hans Coucou-Horloge', boss: true, pv: 1250, vitesse: 2.1, degats: 19, xp: 16, or: [38, 38], rayon: 0.7,
      recup: 0.95, fragile: 1.4 },
    // Le second (nom inventé, d'après le cardinal Schiner, qui menait les Suisses) : crosse, fondue, prêche et bénédiction (voir jeu.js).
    cardinal: { nom: 'Le Cardinal Fondu', boss: true, pv: 1550, vitesse: 2.0, degats: 20, xp: 30, or: [70, 70], rayon: 0.7,
      recup: 0.9, fragile: 1.4, arme: 'pistolets' },
    // Acte VI : les Anglais de Buckingham sur l'île de Ré (1627), puis les Rochelais (1628).
    // Le matelot : coutelas et bonnet rouge ; il frappe vite.
    matelot: { nom: 'Matelot anglais', ia: 'chasseur', pv: 64, vitesse: 2.6, degats: 13, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.6, recup: 0.7, pause: 0.85, portee: 1.6, arc: 1.0 },
    // Le mousquetaire anglais : sa balle part très vite ; la ligne rouge prévient.
    mousquetaireA: { nom: 'Mousquetaire anglais', ia: 'lanceur', pv: 32, vitesse: 2.3, degats: 15, xp: 2, or: [1, 5], rayon: 0.38,
      prep: 1.0, recup: 0.7, pause: 2.3, tireur: true, balle: true },
    // Le portefaix rochelais : un docker, une masse de tonnelier ; il ne bronche pas sous les coups simples.
    portefaix: { nom: 'Portefaix rochelais', ia: 'briseur', pv: 135, vitesse: 1.8, degats: 21, xp: 3, or: [3, 7], rayon: 0.52,
      prep: 1.0, recup: 1.3, pause: 1.3, portee: 1.6, rayonCoup: 1.5, lourd: true },
    // Le grenadier : il lance une grenade (une boule de fer pleine de poudre) là où tu te tiens.
    grenadier: { nom: 'Lanceur de grenades', ia: 'braise', pv: 36, vitesse: 2.0, degats: 15, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.15, recup: 0.8, pause: 2.5, rayonCoup: 1.4, tireur: true },
    // Le mousse : un gamin des quais, un couteau à la main ; il bondit comme un loup (il remplace les dogues : plus de chiens après l'âge 5).
    mousse: { nom: 'Mousse au couteau', ia: 'loup', pv: 26, vitesse: 3.6, degats: 9, xp: 1, or: [0, 2], rayon: 0.36,
      prep: 0.55, recup: 0.75, pause: 1.3 },
    // Le dogue des quais : il bondit comme un loup.
    dogue: { nom: 'Dogue des quais', ia: 'loup', pv: 26, vitesse: 3.7, degats: 9, xp: 1, or: [0, 2], rayon: 0.38,
      prep: 0.55, recup: 0.75, pause: 1.3 },
    // Le piquier anglais : il pique loin, en ligne droite.
    piquierA: { nom: 'Piquier anglais', ia: 'piquier', pv: 94, vitesse: 2.0, degats: 17, xp: 2, or: [2, 5], rayon: 0.45,
      prep: 0.8, recup: 0.95, pause: 1.2, portee: 2.9, larg: 0.9 },
    // Acte VIII : Verdun, l'armée allemande en 1916 (feldgrau, casque d'acier).
    feldgrau: { nom: 'Fantassin allemand', ia: 'abri', couvert: true, pv: 52, vitesse: 2.6, degats: 13, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.75, recup: 0.5, pause: 1.7, salve: 1, portee: 11, vitBalle: 18 },
    // Le Stosstrupp : troupe d'assaut, au pistolet ; il avance d'abri en abri, par bonds.
    stoss: { nom: 'Soldat d’assaut', ia: 'abri', couvert: true, pv: 48, vitesse: 3.0, degats: 6, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.55, recup: 0.5, pause: 1.4, salve: 2, cadence: 0.25, disperse: 0.06, portee: 9, bond: 0.7 },
    tireurA: { nom: 'Tireur allemand', ia: 'abri', couvert: true, loin: true, pv: 32, vitesse: 2.3, degats: 18, xp: 2, or: [1, 5], rayon: 0.38,
      prep: 1.1, recup: 0.7, pause: 2.4, salve: 1, portee: 13, vitBalle: 22, bond: 0.15 },
    // Le mitrailleur : sa balle part encore plus souvent.
    mitrailleur: { nom: 'Mitrailleur', ia: 'abri', couvert: true, pv: 44, vitesse: 2.0, degats: 6, xp: 2, or: [2, 5], rayon: 0.42,
      prep: 0.8, recup: 0.6, pause: 1.8, salve: 5, cadence: 0.1, disperse: 0.12, portee: 10, bond: 0.25 },
    // Le lance-flammes brûle en ligne droite, comme une lance très longue.
    flammes: { nom: 'Lance-flammes', ia: 'piquier', pv: 90, vitesse: 1.9, degats: 18, xp: 2, or: [2, 5], rayon: 0.45,
      prep: 0.9, recup: 1.0, pause: 1.3, portee: 3.2, larg: 1.0 },
    // Le grenadier allemand lance une grenade à manche là où tu te tiens.
    grenadierA: { nom: 'Grenadier allemand', ia: 'braise', pv: 36, vitesse: 2.0, degats: 15, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.15, recup: 0.8, pause: 2.5, rayonCoup: 1.4, tireur: true },
    // Le colosse : cuirasse de tranchée et mitrailleuse lourde ; il balaie un secteur, puis elle s'enraye. Il ne bronche pas sous les coups simples.
    colosse: { nom: 'Colosse à la mitrailleuse', ia: 'nid', couvert: true, pv: 150, vitesse: 1.3, degats: 6, xp: 3, or: [3, 7], rayon: 0.52,
      prep: 1.0, recup: 2.4, pause: 1.0, salve: 10, cadence: 0.1, balayage: 0.9, portee: 10, enraye: 'ENRAYÉE !', lourd: true },
    // Les rats des tranchées (plus utilisés : à l'âge 8, on ne se bat plus au corps à corps).
    rat: { nom: 'Rat des tranchées', ia: 'loup', pv: 14, vitesse: 4.2, degats: 6, xp: 1, or: [0, 1], rayon: 0.28,
      prep: 0.4, recup: 0.55, pause: 0.8 },
    // Le clairon : il appelle des renforts.
    clairon: { nom: 'Clairon', ia: 'sonneur', pv: 40, vitesse: 2.0, degats: 8, xp: 2, or: [2, 5], rayon: 0.38,
      prep: 1.0, recup: 1.0, pause: 1.6, appelle: 'stoss', cri: 'Vorwärts !' },
    // Boss inventés par Claude, à valider par Tanguy.
    // Le Hauptmann Kartoffel : se terre dans son trou d'obus (seules les grenades l'y atteignent), gaz, masse de tranchée.
    kartoffel: { nom: 'Le Hauptmann Kartoffel', boss: true, pv: 850, vitesse: 2.1, degats: 20, xp: 16, or: [38, 38], rayon: 0.72,
      recup: 0.95, arme: 'pelle', fragile: 1.4 },
    // Le colonel Bretzel dans son char, le Mastodonte : blindé de face, il tourne lentement ; canon, mitrailleuse, écrasement.
    bretzel: { nom: 'Le colonel Bretzel et son Mastodonte', boss: true, pv: 1150, vitesse: 1.5, degats: 18, xp: 30, or: [70, 70], rayon: 1.15,
      recup: 0.9, fragile: 1.3, lourd: true },
    // Acte IX : la Normandie, 6 juin 1944. Les soldats allemands du mur de l'Atlantique.
    berger: { nom: 'Berger allemand', ia: 'loup', pv: 34, vitesse: 3.8, degats: 9, xp: 1, or: [0, 2], rayon: 0.38,
      prep: 0.55, recup: 0.75, pause: 1.3 },
    landser: { nom: 'Fantassin allemand', ia: 'abri', couvert: true, pv: 62, vitesse: 2.7, degats: 6, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.6, recup: 0.5, pause: 1.5, salve: 3, cadence: 0.09, disperse: 0.09, portee: 10, bond: 0.5 },
    // Le tireur d'élite : il vise longtemps, sa balle part très vite ; la ligne rouge prévient.
    tireur44: { nom: 'Tireur d’élite', ia: 'abri', couvert: true, loin: true, pv: 32, vitesse: 2.3, degats: 18, xp: 2, or: [1, 5], rayon: 0.38,
      prep: 1.1, recup: 0.7, pause: 2.4, salve: 1, portee: 13, vitBalle: 22, bond: 0.15 },
    // Le servant de mortier : l'obus tombe là où tu te tiens.
    mortier: { nom: 'Servant de mortier', ia: 'braise', pv: 36, vitesse: 2.0, degats: 15, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.2, recup: 0.8, pause: 2.5, rayonCoup: 1.5, tireur: true },
    // Le gros feldwebel et sa mitrailleuse : il s'installe à l'abri et balaie un secteur, puis le canon chauffe. Il ne bronche pas sous les coups simples.
    feldwebel: { nom: 'Gros feldwebel', ia: 'nid', couvert: true, pv: 175, vitesse: 1.3, degats: 5, xp: 3, or: [3, 7], rayon: 0.52,
      prep: 0.9, recup: 2.2, pause: 0.9, salve: 14, cadence: 0.065, balayage: 1.0, portee: 11, enraye: 'CANON CHAUD !', lourd: true },
    // Le Goliath : une petite chenillette pleine d'explosif, filoguidée. Elle roule vers toi et saute ; une rafale la fait sauter
    // là où elle est, et l'explosion blesse tout ce qui est autour, le général compris.
    goliath: { nom: 'Goliath', ia: 'goliath', pv: 26, vitesse: 2.5, degats: 24, xp: 1, or: [0, 0], rayon: 0.42, invoque: true },
    // Acte X : 2084. Des robots, qui ne se battent qu'à distance (plus de corps à corps depuis l'âge 8).
    androide: { nom: 'Androïde de sécurité', ia: 'abri', couvert: true, laser: true, pv: 58, vitesse: 2.7, degats: 7, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.6, recup: 0.5, pause: 1.5, salve: 2, cadence: 0.2, disperse: 0.07, portee: 10, vitBalle: 20, bond: 0.5 },
    sniperBot: { nom: 'Robot tireur', ia: 'abri', couvert: true, laser: true, loin: true, pv: 34, vitesse: 2.3, degats: 18, xp: 2, or: [1, 5], rayon: 0.38,
      prep: 1.1, recup: 0.7, pause: 2.4, salve: 1, portee: 13, vitBalle: 24, bond: 0.15 },
    mitrailBot: { nom: 'Robot mitrailleur', ia: 'abri', couvert: true, laser: true, pv: 46, vitesse: 2.0, degats: 6, xp: 2, or: [2, 5], rayon: 0.42,
      prep: 0.8, recup: 0.6, pause: 1.8, salve: 5, cadence: 0.1, disperse: 0.12, portee: 10, vitBalle: 20, bond: 0.25 },
    // Le robot soudeur : son chalumeau à plasma brûle en ligne droite, comme une lance très longue.
    soudeur: { nom: 'Robot soudeur', ia: 'piquier', pv: 90, vitesse: 1.9, degats: 18, xp: 2, or: [2, 5], rayon: 0.45,
      prep: 0.9, recup: 1.0, pause: 1.3, portee: 3.2, larg: 1.0 },
    // Le robot-tourelle : il s'installe et balaie un secteur au laser, puis surchauffe. Il ne bronche pas sous les coups simples.
    tourelle: { nom: 'Robot-tourelle', ia: 'nid', couvert: true, laser: true, pv: 160, vitesse: 1.3, degats: 6, xp: 3, or: [3, 7], rayon: 0.52,
      prep: 1.0, recup: 2.3, pause: 1.0, salve: 12, cadence: 0.08, balayage: 1.0, portee: 11, vitBalle: 20, enraye: 'SURCHAUFFE !', lourd: true },
    // Le drone bombardier : il lâche une bombe là où tu te tiens.
    droneB: { nom: 'Drone bombardier', ia: 'braise', vole: true, pv: 30, vitesse: 2.4, degats: 15, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.15, recup: 0.8, pause: 2.5, rayonCoup: 1.4, tireur: true },
    // Le drone kamikaze : il fonce sur toi et explose ; abattu près d'autres robots, son explosion les blesse.
    droneK: { nom: 'Drone kamikaze', ia: 'goliath', vole: true, pv: 22, vitesse: 3.2, degats: 22, xp: 1, or: [0, 1], rayon: 0.38 },
    // L'antenne-relais : elle appelle des renforts.
    relais: { nom: 'Antenne-relais', ia: 'sonneur', pv: 40, vitesse: 2.0, degats: 0, xp: 2, or: [2, 5], rayon: 0.4,
      prep: 1.0, recup: 1.0, pause: 1.6, appelle: 'androide', cri: 'RENFORTS EN TÉLÉCHARGEMENT' },
    // Boss inventés par Claude, à valider par Tanguy.
    // Le Grille-Pain 3000 : les tartines en éventail, les plaques chauffantes, le bond qui écrase.
    grillepain: { nom: 'Le Grille-Pain 3000', boss: true, pv: 1300, vitesse: 1.9, degats: 20, xp: 16, or: [38, 38], rayon: 0.8,
      recup: 1.0, arme: 'spatule', fragile: 1.4, lourd: true },
    // Madame Cloud, l'intelligence qui flotte sur la station : ses drones, le faisceau, la pluie de données.
    cloud: { nom: 'Madame Cloud', boss: true, pv: 1400, vitesse: 1.8, degats: 20, xp: 30, or: [70, 70], rayon: 0.9,
      recup: 0.9, fragile: 1.4, vole: true, aieDrone: 'ERREUR 404 !' },
    // Boss inventés par Claude, à valider par Tanguy.
    // Le baron von Roulette tient le casino de Ouistreham : la roulette (le sol rouge ou noir saute), les jetons en éventail, le râteau.
    roulette: { nom: 'Le baron von Roulette', boss: true, pv: 1150, vitesse: 2.1, degats: 18, xp: 16, or: [38, 38], rayon: 0.7,
      recup: 0.95, arme: 'poignard', fragile: 1.4 },
    // Le général Choucroute : ses Goliath, le tir de barrage, son pistolet.
    choucroute: { nom: 'Le général Choucroute', boss: true, pv: 1400, vitesse: 1.8, degats: 20, xp: 30, or: [70, 70], rayon: 0.72,
      recup: 0.9, fragile: 1.4 },
    // Acte VII : Austerlitz, les Russes et les Autrichiens.
    fantassinR: { nom: 'Fantassin russe', ia: 'chasseur', pv: 66, vitesse: 2.5, degats: 13, xp: 1, or: [1, 4], rayon: 0.4,
      prep: 0.65, recup: 0.7, pause: 0.85, portee: 1.8, arc: 0.9 },
    // Le tirailleur autrichien, en habit blanc : sa balle part très vite ; la ligne rouge prévient.
    tirailleur: { nom: 'Tirailleur autrichien', ia: 'lanceur', pv: 32, vitesse: 2.3, degats: 15, xp: 2, or: [1, 5], rayon: 0.38,
      prep: 1.0, recup: 0.7, pause: 2.3, tireur: true, balle: true },
    uhlan: { nom: 'Uhlan', ia: 'piquier', pv: 94, vitesse: 2.1, degats: 17, xp: 2, or: [2, 5], rayon: 0.45,
      prep: 0.8, recup: 0.95, pause: 1.2, portee: 3.0, larg: 0.9 },
    // L'artilleur lance un obus là où tu te tiens.
    artilleur: { nom: 'Artilleur', ia: 'braise', pv: 36, vitesse: 2.0, degats: 15, xp: 2, or: [1, 4], rayon: 0.38,
      prep: 1.15, recup: 0.8, pause: 2.5, rayonCoup: 1.4, tireur: true },
    // Le grenadier russe : immense sous sa mitre de cuivre ; il ne bronche pas sous les coups simples.
    grenadierR: { nom: 'Grenadier russe', ia: 'briseur', pv: 135, vitesse: 1.8, degats: 21, xp: 3, or: [3, 7], rayon: 0.52,
      prep: 1.0, recup: 1.3, pause: 1.3, portee: 1.6, rayonCoup: 1.5, lourd: true },
    // Le cosaque bondit comme un loup.
    cosaque: { nom: 'Cosaque', ia: 'loup', pv: 34, vitesse: 3.9, degats: 10, xp: 1, or: [1, 3], rayon: 0.42,
      prep: 0.55, recup: 0.75, pause: 1.3 },
    // Les grenadiers du carré de von Strudel.
    garde: { nom: 'Grenadier du carré', ia: 'chasseur', pv: 60, vitesse: 2.0, degats: 12, xp: 1, or: [0, 2], rayon: 0.4,
      prep: 0.7, recup: 0.8, pause: 1.0, portee: 1.8, arc: 0.9 },
    // Boss inventés par Claude, à valider par Tanguy.
    // L'hetman Vodkarov : chef cosaque ; charge à travers l'arène (puis s'embourbe), bouteilles de vodka en feu, sabre.
    vodkarov: { nom: 'L’hetman Vodkarov', boss: true, pv: 1650, vitesse: 2.2, degats: 20, xp: 16, or: [38, 38], rayon: 0.75,
      recup: 0.95, arme: 'sabrePistolet', fragile: 1.4 },
    // Le feld-maréchal von Strudel : forme le carré (invulnérable tant qu'un grenadier tient), canonnade, glace qui craque.
    strudel: { nom: 'Le feld-maréchal von Strudel', boss: true, pv: 1450, vitesse: 1.9, degats: 21, xp: 30, or: [70, 70], rayon: 0.7,
      recup: 0.9, fragile: 1.4 },
    // Le premier chef (nom inventé, d'après le duc de Buckingham) : salves en rangs, ferrets de la reine, fente à la rapière (voir jeu.js).
    bouquinquant: { nom: 'Lord Bouquinquant', boss: true, pv: 1050, vitesse: 2.2, degats: 17, xp: 16, or: [38, 38], rayon: 0.7,
      recup: 0.95, arme: 'mousqueton', fragile: 1.4 },
    // Le second (nom inventé, d'après Jean Guiton, maire de La Rochelle) : barils de poudre, bond à la dague (voir jeu.js).
    guiton: { nom: 'Jean Guiton-Grignote', boss: true, pv: 3100, vitesse: 2.1, degats: 21, xp: 30, or: [70, 70], rayon: 0.7,
      recup: 0.9, fragile: 1.4 },
    // Les chats noirs de Melvil : petits, très rapides, ils bondissent sans arrêt.
    chat: { nom: 'Chat noir', ia: 'loup', pv: 16, vitesse: 4.4, degats: 7, xp: 1, or: [0, 1], rayon: 0.3,
      prep: 0.4, recup: 0.55, pause: 0.7 },
    druide: { nom: 'Ludovic et ses corbeaux désagréables', boss: true, pv: 760, vitesse: 2.1, degats: 17, xp: 18, or: [40, 40], rayon: 0.55,
      recup: 2.0 },
  };

  // La frise des personnages, dans l'ordre où on les débloque.
  OA.FRISE = [
    { epoque: 'Préhistoire', nom: 'Chasseur de Cro-Magnon' },
    { epoque: 'Antiquité', nom: 'Guerrier gréco-romain' },
    { epoque: 'Haut Moyen Âge', nom: 'Cavalier léger' },
    { epoque: 'Moyen Âge', nom: 'Fantassin lourd' },
    { epoque: 'Renaissance', nom: 'Aventurière', art: 'l’' },
    { epoque: 'Grand Siècle', nom: 'Mousquetaire' },
    { epoque: 'Empire', nom: 'Grognard' },
    { epoque: 'Grande Guerre', nom: 'Poilu' },
    { epoque: 'Époque contemporaine', nom: 'Combattant moderne' },
    { epoque: 'Futur', nom: 'Combattant futuriste' },
  ];
  OA.PRIX_SUIVANT = 500;

  // Les quatre niveaux de l'acte I. x = avancée le long du chemin (en cases), y = travers du chemin.
  // de : d'où arrive l'ennemi (avant, arriere, haut = la corniche, bas = l'eau, fond = le bout du niveau, pour les boss).
  // fin.type : ce qui ferme le niveau (grotte, defile). fin.objet : ce qu'on y ramasse pour gagner (entree, feu, passage, defense).
  // bout : ce qui attend au bout du chemin, affiché au camp. Un niveau sans boss se gagne en vidant sa dernière zone.

  // Niveau 1 : 14 loups, 12 chasseurs, 7 lanceurs, 2 briseurs = 46 XP.
  const VALLEE = {
    id: 'vallee',
    heros: 'cro',
    titre: 'La vallée gelée',
    epoque: 'Préhistoire',
    decor: 'vallee',
    fin: { type: 'grotte', objet: 'entree' },
    bout: 'les gardes de la grotte',
    musique: { ton: 0 },
    textes: {
      libre: ['Les gardes sont tombés', 'Entre dans la grotte.'],
      victoire: ['La grotte de l’Ours', 'Dominique entre dans le noir. Au fond, une lueur : le feu volé. Et quelque chose qui respire.'],
      defaite: 'Le froid t’emporte',
    },
    longueur: 98,
    largeur: 8,
    depart: { x: 2.5, y: 4 },
    intro: [
      'Il y a trente mille ans. L’hiver ne finit pas.',
      'Le clan de la Dent a volé le feu des tiens et l’a porté dans la grotte de l’Ours.',
      'Tu es Dominique. Remonte la vallée jusqu’à la grotte.',
    ],
    zones: [
      { x: 9, x0: 4, x1: 18, vagues: [
        [{ t: 'loup', de: 'avant', y: 2.5 }, { t: 'loup', de: 'avant', y: 5.5 }],
        [{ t: 'loup', de: 'avant', y: 4 }, { t: 'loup', de: 'haut', x: 12 }, { t: 'loup', de: 'arriere', y: 5 }]] },
      { x: 28, x0: 22, x1: 36, vagues: [
        [{ t: 'chasseur', de: 'avant', y: 2.2 }, { t: 'chasseur', de: 'avant', y: 6 }],
        [{ t: 'chasseur', de: 'haut', x: 31 }, { t: 'chasseur', de: 'avant', y: 4 }, { t: 'loup', de: 'arriere', y: 3 }]] },
      { x: 46, x0: 40, x1: 54, vagues: [
        [{ t: 'lanceur', de: 'avant', y: 1.6 }, { t: 'lanceur', de: 'avant', y: 6.4 },
          { t: 'loup', de: 'haut', x: 48 }, { t: 'loup', de: 'bas', x: 44 }],
        [{ t: 'lanceur', de: 'avant', y: 4 }, { t: 'chasseur', de: 'haut', x: 49 }, { t: 'chasseur', de: 'arriere', y: 5 }]] },
      { x: 64, x0: 58, x1: 72, vagues: [
        [{ t: 'chasseur', de: 'avant', y: 3 }, { t: 'chasseur', de: 'haut', x: 67 }, { t: 'lanceur', de: 'avant', y: 6.2 },
          { t: 'loup', de: 'bas', x: 62 }],
        [{ t: 'loup', de: 'arriere', y: 2 }, { t: 'loup', de: 'bas', x: 66 }, { t: 'loup', de: 'haut', x: 63 },
          { t: 'briseur', de: 'avant', y: 4 }],
        [{ t: 'chasseur', de: 'avant', y: 2 }, { t: 'chasseur', de: 'arriere', y: 6 },
          { t: 'lanceur', de: 'avant', y: 6.5 }, { t: 'lanceur', de: 'haut', x: 69 }]] },
      // Les gardes sortent de la grotte.
      { x: 86, x0: 80, x1: 96.4, vagues: [
        [{ t: 'chasseur', de: 'avant', y: 3 }, { t: 'chasseur', de: 'avant', y: 5 }, { t: 'lanceur', de: 'haut', x: 90 }],
        [{ t: 'briseur', de: 'avant', y: 4 }, { t: 'loup', de: 'bas', x: 84 }, { t: 'loup', de: 'haut', x: 88 }]] },
    ],
    coffres: [
      { x: 19.6, y: -1.2, contenu: [{ k: 'or', n: 18 }, { k: 'potion' }] },
      { x: 56.5, y: 6.7, contenu: [{ k: 'arme', id: 'lance' }, { k: 'or', n: 12 }] },
      { x: 77.5, y: -1.2, contenu: [{ k: 'potion' }, { k: 'objet', id: 'viande' }, { k: 'or', n: 15 }] },
    ],
    reliefs: [{ x0: 18.2, x1: 21, h: -2.5 }, { x0: 27, x1: 31, h: 2.5 }, { x0: 44.5, x1: 48, h: 2 }, { x0: 62, x1: 66, h: 3 }, { x0: 76, x1: 79, h: -2.5 }],
    massifs: [{ x0: 10, x1: 13, y0: 3, y1: 5 }, { x0: 33, x1: 35, y0: 3, y1: 5 }, { x0: 50, x1: 53, y0: 4, y1: 6 }, { x0: 68, x1: 70, y0: 3, y1: 5 }, { x0: 86, x1: 89, y0: 3, y1: 5 }],
    feux: [{ x: 38.5, y: 1.1 }, { x: 75, y: 6.9 }],
    conseils: [
      { x: 0, id: 'bouger', texte: 'Flèches ou ZQSD : va vers la droite pour remonter la vallée.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite pour remonter la vallée.' },
      { x: 8.6, id: 'frapper', texte: 'J ou X pour frapper. Appuie trois fois pour enchaîner.', tactile: 'Le grand bouton « Frapper » : touche-le trois fois de suite pour enchaîner.' },
      { x: 18.5, id: 'coffre', texte: 'Un ballot de peaux, abandonné dans un recoin. Frappe-le pour l’ouvrir.' },
      { x: 45.5, id: 'sagaies', texte: 'Les lanceurs visent avant de tirer : sors de la ligne rouge.' },
      { x: 63.5, id: 'briseur', texte: 'Le Briseur d’os ne recule pas sous tes coups. Sors de son cercle rouge, puis frappe pendant qu’il dégage sa massue.' },
    ],
  };

  // Niveau 2 : 8 loups, 9 chasseurs, 2 lanceurs, 5 porte-braises, 2 briseurs = 37 XP avant l'ours.
  // Avec les 46 XP de la vallée, la parade (75 XP) arrive dans la dernière salle avant lui.
  const GROTTE = {
    id: 'grotte',
    heros: 'cro',
    titre: 'La grotte de l’Ours',
    epoque: 'Préhistoire',
    decor: 'grotte',
    fin: { type: 'grotte', objet: 'feu' },
    bout: 'Split Lip, l’ours qui ronfle',
    musique: { ton: -4 },
    textes: {
      boss: 'Le gardien du feu volé.',
      bossTombe: ['Split Lip est tombé', 'Reprends le feu.'],
      victoire: ['Le feu est repris', 'Dominique ressort de la grotte, la braise serrée contre sa poitrine. Le clan vivra jusqu’au printemps.'],
      defaite: 'Le noir t’emporte',
    },
    longueur: 92,
    largeur: 8,
    depart: { x: 2.5, y: 4 },
    intro: [
      'La grotte s’enfonce sous la montagne.',
      'Le clan de la Dent y garde le feu volé, près de la bête qui dort au fond : Split Lip, l’ours qui ronfle.',
      'Avance vers la lueur. Reprends le feu.',
    ],
    zones: [
      { x: 9, x0: 4, x1: 18, vagues: [
        [{ t: 'chasseur', de: 'avant', y: 3 }, { t: 'chasseur', de: 'avant', y: 5 }],
        [{ t: 'loup', de: 'arriere', y: 4 }, { t: 'loup', de: 'avant', y: 2.5 }, { t: 'loup', de: 'avant', y: 5.5 }]] },
      { x: 26, x0: 22, x1: 35, vagues: [
        [{ t: 'braise', de: 'avant', y: 4 }, { t: 'chasseur', de: 'avant', y: 2.2 }, { t: 'chasseur', de: 'avant', y: 5.8 }],
        [{ t: 'braise', de: 'haut', x: 31 }, { t: 'loup', de: 'arriere', y: 3 }, { t: 'loup', de: 'arriere', y: 5 }]] },
      { x: 43, x0: 39, x1: 52, vagues: [
        [{ t: 'briseur', de: 'avant', y: 4 }, { t: 'braise', de: 'avant', y: 1.8 }],
        [{ t: 'chasseur', de: 'haut', x: 46 }, { t: 'chasseur', de: 'avant', y: 5.5 }, { t: 'lanceur', de: 'avant', y: 2 },
          { t: 'loup', de: 'arriere', y: 4 }]] },
      { x: 60, x0: 56, x1: 69, vagues: [
        [{ t: 'braise', de: 'avant', y: 2 }, { t: 'braise', de: 'avant', y: 6 }, { t: 'chasseur', de: 'avant', y: 4 }],
        [{ t: 'briseur', de: 'avant', y: 4 }, { t: 'loup', de: 'haut', x: 62 }, { t: 'loup', de: 'haut', x: 66 }],
        [{ t: 'chasseur', de: 'arriere', y: 3 }, { t: 'chasseur', de: 'avant', y: 5 }, { t: 'lanceur', de: 'avant', y: 1.8 }]] },
      { x: 79, x0: 74, x1: 90.4, boss: true, vagues: [[{ t: 'ours', de: 'fond' }]] },
    ],
    coffres: [
      { x: 20, y: 6.7, contenu: [{ k: 'or', n: 15 }, { k: 'potion' }] },
      { x: 54, y: -1, contenu: [{ k: 'objet', id: 'viande' }, { k: 'or', n: 14 }] },
      { x: 71.5, y: -1, contenu: [{ k: 'potion' }, { k: 'objet', id: 'peau' }, { k: 'or', n: 16 }] },
    ],
    reliefs: [{ x0: 9, x1: 12, h: 2 }, { x0: 27.5, x1: 31, h: 2.5 }, { x0: 44, x1: 47, h: 2 }, { x0: 52.5, x1: 55.5, h: -2 }, { x0: 60.5, x1: 64, h: 2.5 }, { x0: 70, x1: 73, h: -2 }],
    massifs: [{ x0: 14, x1: 16, y0: 4, y1: 6 }, { x0: 33, x1: 35, y0: 2, y1: 4 }, { x0: 49, x1: 51, y0: 3, y1: 5 }, { x0: 66, x1: 68, y0: 4, y1: 6 }],
    feux: [{ x: 37, y: 1.1 }, { x: 71, y: 6.9 }],
    conseils: [
      { x: 25.5, id: 'braise', texte: 'Le Porte-braise lance un tison là où tu te tiens : sors du cercle rouge avant qu’il se referme.' },
      { x: 42.5, id: 'briseur', texte: 'Le Briseur d’os ne recule pas sous tes coups. Sors de son cercle rouge, puis frappe pendant qu’il dégage sa massue.' },
      { x: 73.5, id: 'ours', texte: 'Split Lip annonce ses coups en rouge sur le sol. Écarte-toi, puis frappe.' },
    ],
  };

  // Niveau 3 : 14 loups, 10 chasseurs, 8 lanceurs, 7 porte-braises, 6 briseurs = 72 XP. Pas de boss : un barrage à forcer.
  const FLEUVE = {
    id: 'fleuve',
    heros: 'cro',
    titre: 'Le fleuve gelé',
    epoque: 'Préhistoire',
    decor: 'fleuve',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'le barrage du clan de la Dent',
    musique: { ton: 3 },
    textes: {
      libre: ['Le barrage est tombé', 'Passe la brèche : la steppe est derrière.'],
      victoire: ['Le fleuve est franchi', 'Devant Dominique, la steppe s’ouvre jusqu’à l’horizon. Les troupeaux sont là. Ceux qui les gardent aussi.'],
      defaite: 'La glace te garde',
    },
    longueur: 100,
    largeur: 10,
    depart: { x: 2.5, y: 5 },
    intro: [
      'Le feu brûle de nouveau au camp. La faim, elle, n’est pas partie.',
      'Les troupeaux sont restés sur la steppe, au bout du fleuve gelé. Le clan de la Dent tient la glace.',
      'Descends le fleuve. Force le barrage.',
    ],
    zones: [
      { x: 9, x0: 4, x1: 18, vagues: [
        [{ t: 'loup', de: 'avant', y: 3 }, { t: 'loup', de: 'avant', y: 7 }, { t: 'loup', de: 'haut', x: 12 }],
        [{ t: 'loup', de: 'arriere', y: 4 }, { t: 'loup', de: 'arriere', y: 6.5 }, { t: 'chasseur', de: 'avant', y: 5 },
          { t: 'lanceur', de: 'avant', y: 8.4 }]] },
      { x: 27, x0: 22, x1: 36, vagues: [
        [{ t: 'lanceur', de: 'avant', y: 1.8 }, { t: 'lanceur', de: 'avant', y: 8.2 }, { t: 'braise', de: 'avant', y: 5 }],
        [{ t: 'chasseur', de: 'haut', x: 30 }, { t: 'chasseur', de: 'avant', y: 3 }, { t: 'chasseur', de: 'avant', y: 7 },
          { t: 'loup', de: 'arriere', y: 5 }]] },
      { x: 45, x0: 40, x1: 54, vagues: [
        [{ t: 'briseur', de: 'avant', y: 5 }, { t: 'braise', de: 'haut', x: 50 }],
        [{ t: 'loup', de: 'arriere', y: 3 }, { t: 'loup', de: 'arriere', y: 7 }, { t: 'loup', de: 'haut', x: 44 },
          { t: 'cavalier', de: 'avant', y: 5 }, { t: 'lanceur', de: 'avant', y: 8.2 }],
        [{ t: 'briseur', de: 'avant', y: 3 }, { t: 'chasseur', de: 'avant', y: 7 }, { t: 'braise', de: 'avant', y: 1.8 }]] },
      { x: 63, x0: 58, x1: 72, vagues: [
        [{ t: 'braise', de: 'avant', y: 2 }, { t: 'braise', de: 'avant', y: 8 }, { t: 'chasseur', de: 'avant', y: 5 },
          { t: 'chasseur', de: 'haut', x: 66 }],
        [{ t: 'lanceur', de: 'avant', y: 1.8 }, { t: 'lanceur', de: 'haut', x: 69 }, { t: 'cavalier', de: 'arriere', y: 4 },
          { t: 'loup', de: 'arriere', y: 6.5 }],
        [{ t: 'briseur', de: 'avant', y: 5 }, { t: 'briseur', de: 'arriere', y: 5 }]] },
      // Le barrage : trois vagues sortent de la brèche.
      { x: 83, x0: 78, x1: 98.4, vagues: [
        [{ t: 'chasseur', de: 'avant', y: 4 }, { t: 'chasseur', de: 'avant', y: 6 }, { t: 'lanceur', de: 'haut', x: 86 },
          { t: 'lanceur', de: 'avant', y: 5 }],
        [{ t: 'braise', de: 'avant', y: 3.5 }, { t: 'braise', de: 'avant', y: 6.5 }, { t: 'loup', de: 'arriere', y: 3 },
          { t: 'loup', de: 'arriere', y: 7 }, { t: 'cavalier', de: 'haut', x: 84 }],
        [{ t: 'briseur', de: 'avant', y: 3.5 }, { t: 'briseur', de: 'avant', y: 6.5 }, { t: 'chasseur', de: 'arriere', y: 5 },
          { t: 'lanceur', de: 'avant', y: 5 }]] },
    ],
    coffres: [
      { x: 20.5, y: 8.6, contenu: [{ k: 'or', n: 18 }, { k: 'potion' }] },
      { x: 55.9, y: -1.2, contenu: [{ k: 'objet', id: 'herbe' }, { k: 'potion' }, { k: 'or', n: 14 }] },
      { x: 75.5, y: 8.6, contenu: [{ k: 'potion' }, { k: 'objet', id: 'peau' }, { k: 'or', n: 20 }] },
      { x: 19.6, y: -1.2, contenu: [{ k: 'soin' }, { k: 'or', n: 14 }] },
    ],
    reliefs: [{ x0: 18.3, x1: 21.2, h: -2.5 }, { x0: 26, x1: 30, h: 3 }, { x0: 45, x1: 49, h: 3 }, { x0: 54.6, x1: 57.2, h: -2.5 }, { x0: 62, x1: 66, h: 3.5 }, { x0: 86, x1: 90, h: 3 }],
    massifs: [{ x0: 10, x1: 13, y0: 4, y1: 6 }, { x0: 32, x1: 35, y0: 5, y1: 7 }, { x0: 51, x1: 53, y0: 3, y1: 6 }, { x0: 68, x1: 71, y0: 4, y1: 7 }, { x0: 81, x1: 84, y0: 4, y1: 6 }],
    feux: [{ x: 38, y: 1.1 }, { x: 56, y: 8.9 }, { x: 75, y: 1.1 }],
    conseils: [
      { x: 44.5, id: 'cavalier', texte: 'Un cavalier de loup ! Abats la bête : le chasseur tombe et se relève à pied.' },
      { x: 26.5, id: 'braise', texte: 'Le Porte-braise lance un tison là où tu te tiens : sors du cercle rouge avant qu’il se referme.' },
      { x: 77.5, id: 'barrage', texte: 'Le barrage du clan de la Dent : trois vagues à repousser. Bois tes potions avant d’y entrer.' },
    ],
  };

  // Niveau 4 : la fin du premier acte. 11 loups, 9 chasseurs, 9 lanceurs, 8 briseurs = 62 XP avant le mammouth.
  // Avec les niveaux précédents, l'attaque spéciale (225 XP) arrive juste avant lui.
  const STEPPE = {
    id: 'steppe',
    heros: 'cro',
    titre: 'La steppe des géants',
    epoque: 'Préhistoire',
    decor: 'steppe',
    fin: { type: 'defile', objet: 'defense' },
    bout: 'Vieux-Père, le mammouth égoïste',
    musique: { ton: -2 },
    longueur: 116,
    largeur: 9,
    depart: { x: 2.5, y: 4.5 },
    intro: [
      'La steppe, enfin. Les troupeaux passent par le défilé, tout au bout.',
      'Le clan de la Dent le garde, avec la bête qu’il vénère : Vieux-Père, le mammouth égoïste.',
      'Traverse la steppe. Ouvre le passage aux tiens.',
    ],
    textes: {
      boss: 'Quand il barrit, le clan de la Dent accourt.',
      bossTombe: ['Vieux-Père est tombé', 'Prends sa défense et franchis le défilé.'],
      victoire: ['Le passage est ouvert', 'Par le défilé, les troupeaux reviendront, et le clan mangera jusqu’au printemps. Le premier âge s’achève.'],
      defaite: 'La steppe te garde',
    },
    zones: [
      { x: 9, x0: 4, x1: 18, vagues: [
        [{ t: 'loup', de: 'avant', y: 2.5 }, { t: 'loup', de: 'avant', y: 6.5 }, { t: 'chasseur', de: 'avant', y: 4.5 }],
        [{ t: 'chasseur', de: 'haut', x: 12 }, { t: 'chasseur', de: 'avant', y: 5 }, { t: 'loup', de: 'arriere', y: 4 }]] },
      { x: 27, x0: 22, x1: 36, vagues: [
        [{ t: 'briseur', de: 'avant', y: 4.5 }],
        [{ t: 'briseur', de: 'avant', y: 3 }, { t: 'loup', de: 'bas', x: 30 }, { t: 'loup', de: 'haut', x: 26 }]] },
      { x: 45, x0: 40, x1: 54, vagues: [
        [{ t: 'lanceur', de: 'avant', y: 1.8 }, { t: 'lanceur', de: 'avant', y: 7.2 }, { t: 'chasseur', de: 'avant', y: 4.5 }],
        [{ t: 'briseur', de: 'avant', y: 4.5 }, { t: 'lanceur', de: 'haut', x: 51 }, { t: 'loup', de: 'arriere', y: 5 }]] },
      { x: 63, x0: 58, x1: 72, vagues: [
        [{ t: 'chasseur', de: 'avant', y: 3 }, { t: 'chasseur', de: 'haut', x: 66 }, { t: 'lanceur', de: 'avant', y: 7 },
          { t: 'loup', de: 'bas', x: 61 }],
        [{ t: 'briseur', de: 'avant', y: 2.5 }, { t: 'briseur', de: 'arriere', y: 6.5 }],
        [{ t: 'chasseur', de: 'avant', y: 4.5 }, { t: 'lanceur', de: 'avant', y: 1.8 }, { t: 'lanceur', de: 'bas', x: 69 },
          { t: 'loup', de: 'arriere', y: 3 }, { t: 'cavalier', de: 'haut', x: 62 }]] },
      { x: 81, x0: 76, x1: 90, vagues: [
        [{ t: 'briseur', de: 'avant', y: 4.5 }, { t: 'chasseur', de: 'haut', x: 84 }, { t: 'chasseur', de: 'avant', y: 7 },
          { t: 'lanceur', de: 'avant', y: 1.8 }],
        [{ t: 'loup', de: 'arriere', y: 3 }, { t: 'cavalier', de: 'bas', x: 80 }, { t: 'lanceur', de: 'avant', y: 6.5 }],
        [{ t: 'briseur', de: 'avant', y: 3 }, { t: 'briseur', de: 'avant', y: 6.5 }, { t: 'lanceur', de: 'haut', x: 87 }]] },
      { x: 101, x0: 96, x1: 114.4, boss: true, vagues: [[{ t: 'mammouth', de: 'fond' }]] },
    ],
    // Ce que le barrissement du mammouth fait accourir, à 75 %, 50 % et 25 % de sa vie : trois façons de se battre.
    appels: [
      { texte: 'Vieux-Père barrit : des lanceurs prennent position.', qui: [{ t: 'lanceur', de: 'haut', dx: -5 }, { t: 'lanceur', de: 'bas', dx: 5 }] },
      { texte: 'Vieux-Père barrit : un Briseur d’os entre dans l’arène.', qui: [{ t: 'briseur', de: 'arriere', y: 3 }, { t: 'chasseur', de: 'arriere', y: 6.5 }] },
      { texte: 'Vieux-Père barrit : la meute accourt.', qui: [{ t: 'loup', de: 'haut', dx: -4 }, { t: 'loup', de: 'bas', dx: 0 }, { t: 'loup', de: 'haut', dx: 4 }] },
    ],
    coffres: [
      { x: 20.5, y: 7.6, contenu: [{ k: 'or', n: 20 }, { k: 'potion' }] },
      { x: 55.9, y: -1.2, contenu: [{ k: 'objet', id: 'herbe' }, { k: 'or', n: 20 }] },
      { x: 92.5, y: 7.6, contenu: [{ k: 'potion' }, { k: 'objet', id: 'peau' }, { k: 'or', n: 25 }] },
      { x: 19.6, y: -1.2, contenu: [{ k: 'soin' }, { k: 'or', n: 12 }] },
    ],
    reliefs: [{ x0: 18.3, x1: 21.2, h: -2.5 }, { x0: 25, x1: 29, h: 2.5 }, { x0: 44, x1: 48, h: 3 }, { x0: 54.6, x1: 57.2, h: -2.5 }, { x0: 62, x1: 66, h: 3 }, { x0: 80, x1: 84, h: 2.5 }],
    massifs: [{ x0: 10, x1: 13, y0: 3, y1: 5 }, { x0: 31, x1: 34, y0: 4, y1: 6 }, { x0: 50, x1: 53, y0: 3, y1: 6 }, { x0: 68, x1: 71, y0: 4, y1: 6 }, { x0: 86, x1: 89, y0: 3, y1: 5 }],
    feux: [{ x: 38, y: 1.1 }, { x: 74, y: 7.9 }, { x: 93, y: 1.1 }],
    conseils: [
      { x: 26.5, id: 'briseur', texte: 'Le Briseur d’os ne recule pas sous tes coups. Sors de son cercle rouge, puis frappe pendant qu’il dégage sa massue.' },
      { x: 95.5, id: 'mammouth', texte: 'Vieux-Père charge droit devant : écarte-toi, il s’assomme contre la roche. Sonné, il encaisse bien plus.' },
    ],
  };

  // ---------- Acte II : l'Antiquité ----------
  // Niveau 1 : 12 molosses, 14 guerriers, 7 frondeurs, 3 gésates = 49 XP. Un chemin large, coupé de massifs : trois passages par endroits.
  const BOIENS = {
    id: 'boiens',
    heros: 'rome',
    titre: 'La forêt des Boïens',
    epoque: 'Antiquité',
    decor: 'foret',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'le barrage des Boïens',
    musique: { ton: 5 },
    textes: {
      libre: ['La lisière est dégagée', 'Passe entre les rochers : la voie est derrière.'],
      victoire: ['La forêt est franchie', 'Devant Jean-Christophe, la voie file vers Placentia. Derrière lui, les trompes de guerre sonnent encore : quelqu’un mène ces hommes.'],
      defaite: 'La forêt te garde',
    },
    longueur: 106,
    largeur: 11,
    depart: { x: 2.5, y: 5.5 },
    intro: [
      '218 avant notre ère. Hannibal a franchi les Alpes.',
      'Les Boïens se sont soulevés pour lui. Ta cohorte est tombée dans leur embuscade, au cœur de la forêt.',
      'Tu es Jean-Christophe, légionnaire. Tu es le dernier debout : rejoins la voie, au bout de la forêt.',
    ],
    zones: [
      { x: 9, x0: 4, x1: 19, vagues: [
        [{ t: 'molosse', de: 'avant', y: 3 }, { t: 'molosse', de: 'avant', y: 8 }],
        [{ t: 'gaulois', de: 'avant', y: 5.5 }, { t: 'molosse', de: 'haut', x: 15 }, { t: 'molosse', de: 'arriere', y: 6 }]] },
      { x: 28, x0: 23, x1: 38, vagues: [
        [{ t: 'gaulois', de: 'avant', y: 2.5 }, { t: 'gaulois', de: 'avant', y: 8.5 }],
        [{ t: 'gaulois', de: 'haut', x: 34 }, { t: 'gaulois', de: 'avant', y: 5.5 }, { t: 'molosse', de: 'arriere', y: 3 }, { t: 'molosse', de: 'bas', x: 27 }]] },
      { x: 47, x0: 42, x1: 57, vagues: [
        [{ t: 'frondeur', de: 'avant', y: 1.8 }, { t: 'frondeur', de: 'avant', y: 9.2 }, { t: 'molosse', de: 'haut', x: 52 }, { t: 'molosse', de: 'bas', x: 45 }],
        [{ t: 'frondeur', de: 'avant', y: 5.5 }, { t: 'gaulois', de: 'haut', x: 53 }, { t: 'gaulois', de: 'arriere', y: 7 }]] },
      { x: 66, x0: 61, x1: 76, vagues: [
        [{ t: 'gaulois', de: 'avant', y: 3 }, { t: 'gaulois', de: 'haut', x: 71 }, { t: 'frondeur', de: 'avant', y: 9 }, { t: 'molosse', de: 'bas', x: 64 }],
        [{ t: 'gesate', de: 'avant', y: 5.5 }, { t: 'sonneur', de: 'avant', y: 9 }, { t: 'molosse', de: 'bas', x: 70 }],
        [{ t: 'gaulois', de: 'avant', y: 2.5 }, { t: 'gaulois', de: 'arriere', y: 8 }, { t: 'frondeur', de: 'avant', y: 9.2 }, { t: 'frondeur', de: 'haut', x: 73 }]] },
      // Le barrage : les Boïens tiennent la sortie de la forêt.
      { x: 87, x0: 82, x1: 104.4, vagues: [
        [{ t: 'gaulois', de: 'avant', y: 4 }, { t: 'gaulois', de: 'avant', y: 7 }, { t: 'frondeur', de: 'haut', x: 93 }, { t: 'frondeur', de: 'avant', y: 5.5 }],
        [{ t: 'gesate', de: 'avant', y: 4 }, { t: 'gaulois', de: 'arriere', y: 7 }, { t: 'molosse', de: 'bas', x: 88 }, { t: 'sonneur', de: 'avant', y: 8.5 }],
        [{ t: 'gesate', de: 'avant', y: 7 }, { t: 'gaulois', de: 'avant', y: 3 }, { t: 'gaulois', de: 'arriere', y: 5.5 }]] },
    ],
    coffres: [
      { x: 20.8, y: -1.4, contenu: [{ k: 'or', n: 18 }, { k: 'potion' }] },
      { x: 33.1, y: 5.5, contenu: [{ k: 'or', n: 14 }, { k: 'soin' }] },
      { x: 59, y: -1.4, contenu: [{ k: 'arme', id: 'pilum' }, { k: 'or', n: 12 }] },
      { x: 79, y: -1.4, contenu: [{ k: 'potion' }, { k: 'objet', id: 'ration' }, { k: 'or', n: 16 }] },
    ],
    // Deux massifs écartés ouvrent trois passages ; une amphore attend derrière le gros rocher de la deuxième clairière.
    massifs: [{ x0: 9, x1: 13, y0: 2, y1: 4 }, { x0: 11, x1: 15, y0: 7, y1: 9 },
      { x0: 28, x1: 32, y0: 4, y1: 7 },
      { x0: 46, x1: 49, y0: 2, y1: 5 }, { x0: 50, x1: 54, y0: 7, y1: 9 },
      { x0: 65, x1: 69, y0: 4, y1: 7 },
      { x0: 88, x1: 91, y0: 2, y1: 4 }, { x0: 88, x1: 91, y0: 7, y1: 9 }],
    reliefs: [{ x0: 19.3, x1: 22.3, h: -2.8 }, { x0: 38.5, x1: 41.5, h: 2.5 }, { x0: 57.5, x1: 60.5, h: -2.8 }, { x0: 77.5, x1: 80.5, h: -2.8 }],
    feux: [{ x: 40, y: 9.9 }, { x: 78.6, y: 9.9 }],
    conseils: [
      { x: 65.6, id: 'sonneur', texte: 'Le sonneur souffle dans sa corne : des sangliers sortent du bois. Abats-le d’abord.' },
      { x: 0, id: 'bouger', texte: 'Flèches ou ZQSD : va vers la droite pour sortir de la forêt.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite pour sortir de la forêt.' },
      { x: 7, id: 'massif', texte: 'Les rochers coupent le chemin : passe au-dessus ou au-dessous. Ils arrêtent aussi les pierres des frondeurs.' },
      { x: 19, id: 'coffre', texte: 'Une amphore laissée par ta cohorte, dans un recoin. Frappe-la pour l’ouvrir.' },
      { x: 46.5, id: 'fronde', texte: 'Les frondeurs visent avant de tirer : sors de la ligne rouge, ou mets un rocher entre eux et toi.' },
      { x: 65.5, id: 'gesate', texte: 'Le Gésate ne recule pas sous tes coups. Sors de son cercle rouge, puis frappe pendant qu’il dégage son épée.' },
    ],
  };

  // Niveau 2 : le bois sacré. Plus large que la forêt, et coupé de longs murs de roche et de ronces : deux ou trois voies
  // qui se séparent et se rejoignent, des passages pour changer de voie, des culs-de-sac où attend une amphore,
  // une clairière au cercle de pierres. Au bout, le Druide aux corbeaux garde l'aigle de la légion.
  // 10 molosses, 13 guerriers, 6 frondeurs, 7 eubages, 3 gésates = 53 XP avant le druide.
  const NEMETON = {
    id: 'nemeton',
    heros: 'rome',
    titre: 'Le bois sacré',
    epoque: 'Antiquité',
    decor: 'nemeton',
    fin: { type: 'defile', objet: 'aigle' },
    bout: 'Ludovic et ses corbeaux désagréables',
    musique: { ton: 1 },
    textes: {
      boss: 'Il appelle la foudre. Ses guerriers le croient immortel.',
      bossTombe: ['Ludovic est tombé', 'Reprends l’aigle de la légion.'],
      victoire: ['L’aigle est repris', 'Jean-Christophe sort du bois sacré, l’aigle levé. Au loin, sur la Trébie, le camp d’Hannibal allume ses feux.'],
      defaite: 'Le bois sacré te garde',
    },
    longueur: 112,
    largeur: 15,
    depart: { x: 2.5, y: 7.5 },
    intro: [
      'Les Boïens ont emporté l’aigle de ta légion dans leur bois sacré.',
      'Leur druide, Ludovic, y appelle la foudre et les corbeaux. Ses guerriers le croient immortel.',
      'Entre dans le bois. Choisis ta voie entre les rochers. Reprends l’aigle.',
    ],
    zones: [
      // L'entrée : un mur de roche coupe le bois en deux voies. Les molosses arrivent par les deux.
      { x: 9, x0: 4, x1: 26, vagues: [
        [{ t: 'molosse', de: 'avant', y: 3 }, { t: 'molosse', de: 'avant', y: 12 }, { t: 'gaulois', de: 'avant', y: 2 }],
        [{ t: 'gaulois', de: 'avant', y: 12.5 }, { t: 'molosse', de: 'haut', x: 15 }, { t: 'molosse', de: 'bas', x: 18 }, { t: 'gaulois', de: 'arriere', y: 7.5 }]] },
      // Les voies se rejoignent : des eubages tirent par-dessus les ronces.
      { x: 29, x0: 26, x1: 37, vagues: [
        [{ t: 'eubage', de: 'avant', y: 3 }, { t: 'eubage', de: 'avant', y: 12 }, { t: 'gaulois', de: 'avant', y: 7.5 }],
        [{ t: 'gaulois', de: 'haut', x: 30 }, { t: 'gaulois', de: 'bas', x: 25 }, { t: 'molosse', de: 'arriere', y: 4 }, { t: 'eubage', de: 'avant', y: 7.5 }]] },
      // La clairière au cercle de pierres : les frondeurs s'abritent derrière les menhirs.
      { x: 42, x0: 37, x1: 54, vagues: [
        [{ t: 'frondeur', de: 'avant', y: 2 }, { t: 'frondeur', de: 'avant', y: 13 }, { t: 'gaulois', de: 'haut', x: 44 }, { t: 'gaulois', de: 'bas', x: 40 }],
        [{ t: 'gesate', de: 'avant', y: 7.5 }, { t: 'molosse', de: 'arriere', y: 3 }, { t: 'sonneur', de: 'avant', y: 13 }]] },
      // Le dédale : trois voies séparées par des murs percés. On se bat de voie en voie.
      { x: 63, x0: 57, x1: 85, vagues: [
        [{ t: 'gaulois', de: 'avant', y: 2 }, { t: 'eubage', de: 'avant', y: 7.5 }, { t: 'gaulois', de: 'avant', y: 13 }, { t: 'molosse', de: 'haut', x: 70 }],
        [{ t: 'gesate', de: 'avant', y: 7.5 }, { t: 'frondeur', de: 'avant', y: 2 }, { t: 'frondeur', de: 'avant', y: 13 }, { t: 'eubage', de: 'bas', x: 74 }],
        [{ t: 'gaulois', de: 'arriere', y: 2.5 }, { t: 'gaulois', de: 'arriere', y: 12.5 }, { t: 'eubage', de: 'haut', x: 66 }, { t: 'gesate', de: 'avant', y: 7.5 }]] },
      { x: 99, x0: 93, x1: 110.4, boss: true, vagues: [[{ t: 'druide', de: 'fond' }]] },
    ],
    // Ce que le druide appelle à 66 % et 33 % de sa vie.
    appels: [
      { texte: 'Ludovic frappe le sol de son bâton : des guerriers sortent du bois.', qui: [{ t: 'gaulois', de: 'haut', dx: -4 }, { t: 'eubage', de: 'bas', dx: 3 }] },
      { texte: 'Ludovic hurle : un Gésate se jette dans le cercle.', qui: [{ t: 'gesate', de: 'arriere', y: 7.5 }, { t: 'frondeur', de: 'bas', dx: 0 }] },
    ],
    coffres: [
      { x: 20.6, y: -2.8, contenu: [{ k: 'or', n: 16 }, { k: 'potion' }] },
      // Au fond d'un cul-de-sac de la voie basse.
      { x: 26.5, y: 13.6, contenu: [{ k: 'or', n: 20 }, { k: 'objet', id: 'posca' }] },
      // Au centre du cercle de pierres.
      { x: 45.5, y: 7.5, contenu: [{ k: 'soin' }, { k: 'or', n: 14 }] },
      // Au bout de la voie haute du dédale.
      { x: 76.5, y: 1.3, contenu: [{ k: 'potion' }, { k: 'objet', id: 'bouclier' }, { k: 'or', n: 18 }] },
      { x: 89.5, y: -2.8, contenu: [{ k: 'potion' }, { k: 'or', n: 16 }] },
    ],
    massifs: [
      // L'entrée : un long mur coupe le bois en deux voies, chacune barrée d'un rocher à contourner.
      { x0: 10, x1: 23, y0: 6, y1: 9 },
      { x0: 14, x1: 16, y0: 2, y1: 4 }, { x0: 18, x1: 20, y0: 11, y1: 13 },
      // Le cul-de-sac de la voie basse, fermé par des ronces, qu'on ouvre en revenant par la gauche.
      { x0: 25, x1: 29, y0: 11, y1: 12 }, { x0: 28, x1: 29, y0: 12, y1: 14 },
      { x0: 31, x1: 34, y0: 3, y1: 5 },
      // Le cercle de pierres : six menhirs autour du centre de la clairière.
      { x0: 45, x1: 46, y0: 3, y1: 4, menhir: true }, { x0: 48, x1: 49, y0: 5, y1: 6, menhir: true }, { x0: 48, x1: 49, y0: 9, y1: 10, menhir: true },
      { x0: 45, x1: 46, y0: 11, y1: 12, menhir: true }, { x0: 42, x1: 43, y0: 9, y1: 10, menhir: true }, { x0: 42, x1: 43, y0: 5, y1: 6, menhir: true },
      // Le dédale : deux murs percés en quinconce font trois voies ; on passe de l'une à l'autre par les brèches.
      { x0: 57, x1: 65, y0: 4, y1: 5 }, { x0: 67, x1: 78, y0: 4, y1: 5 },
      { x0: 59, x1: 70, y0: 10, y1: 11 }, { x0: 72, x1: 81, y0: 10, y1: 11 },
      // Le seuil du cercle sacré : deux pierres levées dans l'arène, où se cacher des corbeaux.
      { x0: 99, x1: 100, y0: 4, y1: 5, menhir: true }, { x0: 104, x1: 105, y0: 10, y1: 11, menhir: true },
    ],
    reliefs: [{ x0: 19.3, x1: 22.3, h: -3 }, { x0: 36.5, x1: 40, h: 2.5 }, { x0: 54.5, x1: 57, h: 3 }, { x0: 88.3, x1: 91.3, h: -3 }],
    feux: [{ x: 36, y: 13.9 }, { x: 56, y: 13.9 }, { x: 91, y: 13.9 }],
    conseils: [
      { x: 0, id: 'voies', texte: 'Le bois se divise : passe au-dessus ou au-dessous du grand rocher. Chaque voie a ses ennemis, et parfois son trésor.' },
      { x: 21, id: 'impasse', texte: 'Une amphore brille au fond d’un cul-de-sac, en bas. On y entre par la gauche.' },
      { x: 26, id: 'eubage', texte: 'L’Eubage jette une braise là où tu te tiens : sors du cercle rouge avant qu’il se referme.' },
      { x: 56.5, id: 'dedale', texte: 'Le dédale : trois voies, des brèches dans les murs. Change de voie pour prendre les frondeurs à revers.' },
      { x: 92.5, id: 'druide', texte: 'Ludovic fuit le corps à corps et frappe de loin. Quand il s’affaisse après sa foudre, il est sans défense : cours-lui dessus.' },
    ],
  };

  // Niveau 3 : le gué de la Trébie, décembre 218 av. J.-C. La rivière n'est pas au bord du chemin : elle le traverse.
  // Des bras d'eau glacée (massifs « eau ») coupent le terrain en rives et en îlots ; on ne passe qu'aux gués.
  // On ne marche pas dans l'eau, mais les javelots et les pierres passent par-dessus : les frondeurs tirent d'une rive à l'autre.
  const TREBIE = {
    id: 'trebie',
    heros: 'rome',
    titre: 'Le gué de la Trébie',
    epoque: 'Antiquité',
    decor: 'trebie',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'l’embuscade de Magon',
    musique: { ton: 3 },
    textes: {
      libre: ['Magon est repoussé', 'Remonte la rive : le camp d’Hannibal est là-haut.'],
      victoire: ['La Trébie est franchie', 'Trempé, gelé, Jean-Christophe gravit la rive. Sur la colline, le camp d’Hannibal s’éveille. On entend barrir des éléphants.'],
      defaite: 'La Trébie te garde',
    },
    longueur: 110,
    largeur: 13,
    depart: { x: 2.5, y: 9.5 },
    intro: [
      'Décembre 218 avant notre ère. Il neige sur la Trébie.',
      'À l’aube, les cavaliers numides sont venus provoquer le camp. Le consul a fait sortir l’armée sans manger, et l’a jetée dans la rivière glacée.',
      'Traverse les bras de la Trébie, de gué en gué. Hannibal attend sur l’autre rive.',
    ],
    zones: [
      // La rive : un ruisseau coupe le chemin en deux voies, un gué au milieu. Les Numides harcèlent.
      { x: 8, x0: 4, x1: 21, vagues: [
        [{ t: 'numide', de: 'avant', y: 3 }, { t: 'numide', de: 'avant', y: 10 }, { t: 'ibere', de: 'avant', y: 9 }],
        [{ t: 'ibere', de: 'avant', y: 3 }, { t: 'ibere', de: 'haut', x: 15 }, { t: 'numide', de: 'arriere', y: 10 }, { t: 'numide', de: 'avant', y: 6 }]] },
      // Le premier bras : il barre toute la largeur. Deux gués. Les Baléares tirent depuis l'autre rive.
      { x: 25, x0: 22, x1: 40, vagues: [
        [{ t: 'baleare', de: 'avant', y: 2 }, { t: 'baleare', de: 'avant', y: 11 }, { t: 'ibere', de: 'avant', y: 4 }, { t: 'ibere', de: 'avant', y: 10 }],
        [{ t: 'libyen', de: 'avant', y: 6.5 }, { t: 'numide', de: 'haut', x: 35 }, { t: 'numide', de: 'bas', x: 36 }, { t: 'ibere', de: 'arriere', y: 6.5 }]] },
      // Les îlots : des flaques et des chenaux partout ; on se bat de banc de sable en banc de sable.
      { x: 44, x0: 41, x1: 60, vagues: [
        [{ t: 'ibere', de: 'avant', y: 2 }, { t: 'ibere', de: 'avant', y: 7 }, { t: 'ibere', de: 'avant', y: 11 }, { t: 'baleare', de: 'haut', x: 55 }],
        [{ t: 'libyen', de: 'avant', y: 4 }, { t: 'libyen', de: 'avant', y: 11 }, { t: 'baleare', de: 'bas', x: 51 }, { t: 'numide', de: 'arriere', y: 3 }]] },
      // Le grand bras : un seul gué, que les Libyens tiennent. Les Baléares tirent de part et d'autre.
      { x: 64, x0: 61, x1: 82, vagues: [
        [{ t: 'libyen', de: 'avant', y: 6.5 }, { t: 'baleare', de: 'avant', y: 2 }, { t: 'baleare', de: 'avant', y: 11 }],
        [{ t: 'libyen', de: 'avant', y: 5.5 }, { t: 'libyen', de: 'avant', y: 7.5 }, { t: 'numide', de: 'haut', x: 78 }, { t: 'ibere', de: 'arriere', y: 3 }, { t: 'ibere', de: 'arriere', y: 10 }]] },
      // L'embuscade de Magon : ses hommes jaillissent des roseaux, devant, derrière et sur les côtés.
      { x: 89, x0: 85, x1: 108.4, vagues: [
        [{ t: 'numide', de: 'avant', y: 3 }, { t: 'numide', de: 'avant', y: 10 }, { t: 'ibere', de: 'avant', y: 6.5 }, { t: 'baleare', de: 'haut', x: 96 }],
        [{ t: 'ibere', de: 'arriere', y: 3 }, { t: 'ibere', de: 'arriere', y: 10 }, { t: 'libyen', de: 'bas', x: 94 }, { t: 'libyen', de: 'haut', x: 100 }, { t: 'baleare', de: 'avant', y: 6.5 }],
        [{ t: 'libyen', de: 'avant', y: 4 }, { t: 'libyen', de: 'avant', y: 9 }, { t: 'numide', de: 'arriere', y: 6.5 }, { t: 'baleare', de: 'bas', x: 90 }, { t: 'ibere', de: 'haut', x: 92 }]] },
    ],
    coffres: [
      // Au bout de la voie basse du ruisseau.
      { x: 19.5, y: 12, contenu: [{ k: 'or', n: 16 }, { k: 'potion' }] },
      // Entre deux flaques, au milieu des îlots.
      { x: 53.6, y: 7.5, contenu: [{ k: 'or', n: 18 }, { k: 'objet', id: 'ration' }] },
      { x: 58.6, y: -1.5, contenu: [{ k: 'arme', id: 'falcata' }, { k: 'soin' }, { k: 'or', n: 12 }] },
      // Sur la rive, derrière le grand bras.
      { x: 80.5, y: 1.2, contenu: [{ k: 'potion' }, { k: 'objet', id: 'bouclier' }, { k: 'or', n: 18 }] },
      { x: 83.5, y: -1.5, contenu: [{ k: 'potion' }, { k: 'or', n: 16 }] },
    ],
    massifs: [
      // Le ruisseau de la rive, coupé d'un gué.
      { x0: 9, x1: 13, y0: 6, y1: 8, eau: true }, { x0: 15, x1: 21, y0: 6, y1: 8, eau: true },
      // Le premier bras, d'un bord à l'autre : deux gués.
      { x0: 29, x1: 32, y0: 0, y1: 3, eau: true }, { x0: 29, x1: 32, y0: 5, y1: 9, eau: true }, { x0: 29, x1: 32, y0: 11, y1: 13, eau: true },
      { x0: 35, x1: 37, y0: 2, y1: 4 },
      // Les îlots.
      { x0: 44, x1: 48, y0: 4, y1: 7, eau: true }, { x0: 44, x1: 47, y0: 10, y1: 13, eau: true }, { x0: 50, x1: 53, y0: 0, y1: 2, eau: true },
      { x0: 50, x1: 52, y0: 6, y1: 9, eau: true }, { x0: 55, x1: 58, y0: 3, y1: 6, eau: true }, { x0: 55, x1: 57, y0: 9, y1: 13, eau: true },
      // Le grand bras : un seul gué, au milieu.
      { x0: 70, x1: 74, y0: 0, y1: 5, eau: true }, { x0: 70, x1: 74, y0: 8, y1: 13, eau: true },
      { x0: 77, x1: 79, y0: 9, y1: 11 },
      // Le champ de l'embuscade : des mares, et un rocher.
      { x0: 92, x1: 95, y0: 2, y1: 4, eau: true }, { x0: 99, x1: 102, y0: 9, y1: 11, eau: true }, { x0: 96, x1: 98, y0: 6, y1: 8 },
    ],
    reliefs: [{ x0: 21.3, x1: 24.3, h: 2.5 }, { x0: 56.8, x1: 60, h: -3 }, { x0: 81.6, x1: 84.6, h: -3 }],
    feux: [{ x: 23, y: 12.9 }, { x: 61, y: 12.9 }, { x: 84, y: 12.9 }],
    conseils: [
      { x: 0, id: 'eau', texte: 'La Trébie coupe le chemin. On ne marche pas dans l’eau glacée : passe aux gués. Les javelots et les pierres, eux, passent par-dessus.' },
      { x: 24, id: 'baleare', texte: 'Les frondeurs baléares tirent depuis l’autre rive. Traverse au gué le plus proche, ou mets-toi derrière un rocher.' },
      { x: 41, id: 'libyen', texte: 'Le Lancier libyen pique loin, en ligne droite : sors de la bande rouge, puis frappe-le pendant qu’il ramène sa lance. Une parade au bon moment le renverse.' },
      { x: 84.5, id: 'magon', texte: 'Les roseaux bougent. Magon, le frère d’Hannibal, attend ici avec ses hommes : trois vagues. Bois tes potions avant d’avancer.' },
    ],
  };

  // Niveau 4, fin de l'acte II : le lac Trasimène, juin 217 av. J.-C. Une rive étroite entre les collines et le lac, noyée de brouillard.
  // Des anses du lac mordent sur le chemin, des rochers tombés des collines ; deux voies presque partout. Au bout, Hannibal sur Surus.
  const TRASIMENE = {
    id: 'trasimene',
    heros: 'rome',
    titre: 'Le lac Trasimène',
    epoque: 'Antiquité',
    decor: 'trasimene',
    fin: { type: 'defile', objet: 'anneau' },
    bout: 'Hannibal et Troicenbal',
    musique: { ton: -2 },
    textes: {
      boss: 'Hannibal a perdu un œil dans les marais. Il ne lui reste qu’un éléphant : Troicenbal. Ils suffiront.',
      bossTombe: ['Troicenbal s’effondre', 'Hannibal s’enfuit dans le brouillard. Il a laissé tomber son anneau.'],
      victoire: ['Le brouillard se lève', 'Rome a perdu la bataille du lac. Mais Hannibal s’est enfui à pied, et Jean-Christophe garde son anneau d’or. Le deuxième âge s’achève.'],
      defaite: 'Le lac te garde',
    },
    longueur: 120,
    largeur: 13,
    depart: { x: 2.5, y: 4.5 },
    intro: [
      'Juin 217 avant notre ère. Hannibal a traversé les marais de l’Arno ; il y a perdu un œil, et presque tous ses éléphants.',
      'Au bord du lac Trasimène, le brouillard monte de l’eau. Dans les collines, son armée attend l’armée romaine.',
      'Avance sur la rive. Trouve Hannibal dans le brouillard.',
    ],
    zones: [
      // La rive : une anse du lac coupe le chemin en deux voies. Les Numides surgissent du brouillard.
      { x: 8, x0: 4, x1: 22, vagues: [
        [{ t: 'numide', de: 'avant', y: 2.5 }, { t: 'numide', de: 'avant', y: 10.5 }, { t: 'gaulois', de: 'avant', y: 6.5 }],
        [{ t: 'gaulois', de: 'haut', x: 14 }, { t: 'ibere', de: 'avant', y: 3 }, { t: 'ibere', de: 'avant', y: 10 }, { t: 'numide', de: 'arriere', y: 6 }]] },
      // L'éboulis : des rochers tombés des collines, trois passages. Les Gaulois d'Hannibal dévalent la pente.
      { x: 27, x0: 23, x1: 42, vagues: [
        [{ t: 'gaulois', de: 'haut', x: 30 }, { t: 'gaulois', de: 'haut', x: 36 }, { t: 'baleare', de: 'avant', y: 2 }, { t: 'baleare', de: 'avant', y: 11 }],
        [{ t: 'gesate', de: 'avant', y: 6.5 }, { t: 'molosse', de: 'arriere', y: 3 }, { t: 'molosse', de: 'arriere', y: 10 }, { t: 'numide', de: 'haut', x: 39 }]] },
      // Les anses : le lac s'avance en trois langues ; on se bat sur les pointes de terre.
      { x: 47, x0: 43, x1: 64, vagues: [
        [{ t: 'libyen', de: 'avant', y: 4 }, { t: 'libyen', de: 'avant', y: 9 }, { t: 'baleare', de: 'haut', x: 58 }],
        [{ t: 'ibere', de: 'avant', y: 2 }, { t: 'ibere', de: 'avant', y: 11 }, { t: 'gaulois', de: 'arriere', y: 6.5 }, { t: 'numide', de: 'bas', x: 52 }, { t: 'baleare', de: 'avant', y: 6.5 }]] },
      // Le défilé de Malpasso : une langue de terre entre le lac et la colline, coupée de rochers.
      { x: 70, x0: 66, x1: 88, vagues: [
        [{ t: 'gesate', de: 'avant', y: 3 }, { t: 'libyen', de: 'avant', y: 10 }, { t: 'numide', de: 'haut', x: 80 }],
        [{ t: 'baleare', de: 'avant', y: 2 }, { t: 'baleare', de: 'avant', y: 11 }, { t: 'ibere', de: 'arriere', y: 4 }, { t: 'ibere', de: 'arriere', y: 9 }],
        [{ t: 'libyen', de: 'avant', y: 5 }, { t: 'libyen', de: 'avant', y: 8 }, { t: 'gaulois', de: 'haut', x: 75 }, { t: 'gesate', de: 'arriere', y: 6.5 }]] },
      { x: 100, x0: 95, x1: 118.4, boss: true, vagues: [[{ t: 'hannibal', de: 'fond' }]] },
    ],
    // Ce que fait venir Hannibal, à 75 %, 50 % et 25 % de la vie de Surus : trois troupes, trois façons de se battre.
    appels: [
      { texte: 'Hannibal lève son javelot : les Numides sortent du brouillard.', qui: [{ t: 'numide', de: 'haut', dx: -5 }, { t: 'numide', de: 'bas', dx: 5 }] },
      { texte: 'Hannibal crie un ordre : les Libyens ferment le cercle.', qui: [{ t: 'libyen', de: 'arriere', y: 4 }, { t: 'libyen', de: 'arriere', y: 9 }] },
      { texte: 'Troicenbal barrit : les Gaulois d’Hannibal dévalent la colline.', qui: [{ t: 'gaulois', de: 'haut', dx: -3 }, { t: 'gaulois', de: 'haut', dx: 3 }, { t: 'baleare', de: 'bas', dx: 0 }] },
    ],
    coffres: [
      // Au fond de la voie du lac, derrière l'anse.
      { x: 21, y: 12.2, contenu: [{ k: 'or', n: 18 }, { k: 'potion' }] },
      { x: 22.6, y: -1.5, contenu: [{ k: 'soin' }, { k: 'or', n: 14 }] },
      // Sur une pointe de terre, entre deux langues du lac.
      { x: 55.5, y: 12, contenu: [{ k: 'potion' }, { k: 'objet', id: 'posca' }, { k: 'or', n: 18 }] },
      { x: 64.8, y: -1.5, contenu: [{ k: 'potion' }, { k: 'or', n: 16 }] },
      // Juste avant Hannibal.
      { x: 92, y: 12, contenu: [{ k: 'potion' }, { k: 'objet', id: 'bouclier' }, { k: 'or', n: 25 }] },
      { x: 91.5, y: -1.5, contenu: [{ k: 'potion' }, { k: 'objet', id: 'ration' }] },
    ],
    massifs: [
      // L'anse de la rive : deux voies.
      { x0: 10, x1: 19, y0: 6, y1: 9, eau: true },
      // L'éboulis : trois rochers en quinconce.
      { x0: 28, x1: 31, y0: 3, y1: 5 }, { x0: 33, x1: 36, y0: 8, y1: 10 }, { x0: 38, x1: 40, y0: 4, y1: 6 },
      // Les trois langues du lac, qui montent depuis la rive basse.
      { x0: 46, x1: 49, y0: 8, y1: 13, eau: true }, { x0: 52, x1: 54, y0: 6, y1: 13, eau: true }, { x0: 57, x1: 60, y0: 9, y1: 13, eau: true },
      { x0: 49, x1: 51, y0: 2, y1: 4 },
      // Le défilé : des rochers au pied de la colline et une anse au bord du lac, qui laissent deux couloirs.
      { x0: 70, x1: 76, y0: 4, y1: 6 }, { x0: 78, x1: 83, y0: 8, y1: 11, eau: true }, { x0: 84, x1: 86, y0: 2, y1: 5 },
      // L'arène d'Hannibal : deux mares, de quoi faire s'assommer l'éléphant... ou se faire coincer.
      { x0: 103, x1: 106, y0: 2, y1: 4, eau: true }, { x0: 108, x1: 111, y0: 9, y1: 11, eau: true },
    ],
    reliefs: [{ x0: 21.5, x1: 24, h: -3 }, { x0: 63.5, x1: 66.2, h: -3 }, { x0: 90.6, x1: 93.6, h: -3 }],
    feux: [{ x: 23, y: 12.9 }, { x: 65, y: 12.9 }, { x: 93, y: 6.5 }],
    conseils: [
      { x: 0, id: 'brouillard', texte: 'Le brouillard cache les collines. L’armée d’Hannibal y attend : guette les flancs.' },
      { x: 43, id: 'anses', texte: 'Le lac s’avance en langues d’eau : passe par les pointes de terre, ou fais le tour par la colline.' },
      { x: 94, id: 'hannibal', texte: 'Troicenbal charge droit devant : écarte-toi, il s’assomme contre les rochers et le bord. Quand Hannibal lève le bras, trois javelots arrivent en éventail.' },
    ],
  };

  // ---------- Acte III : le haut Moyen Âge, les Vikings devant Paris (885-886) ----------
  // Choix de Tanguy (17 déc.) : le siège de Paris ; Michel Saint-Michel, cavalier franc qui se bat à pied.
  // Niveau 1 : les rives de la Seine, novembre 885. Les Danois ont débarqué ; les villages brûlent. Le fleuve borde le chemin,
  // des ruisseaux et des ruines le coupent. 14 pillards, 7 archers, 4 lanciers, 3 porte-feu, 3 berserks.
  const SEINE = {
    id: 'seine',
    heros: 'franc',
    titre: 'Les rives de la Seine',
    epoque: 'Haut Moyen Âge',
    decor: 'seine',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'le camp des pillards',
    musique: { ton: 4 },
    textes: {
      libre: ['Les pillards sont dispersés', 'Suis la rive : Paris est au bout.'],
      victoire: ['La rive est libre', 'Au loin, Michel voit les tours de la Cité, sur son île. Et devant elles, la Seine couverte de navires : sept cents drakkars.'],
      defaite: 'La Seine te garde',
    },
    longueur: 108,
    largeur: 12,
    depart: { x: 2.5, y: 6 },
    intro: [
      'Novembre 885. Les Danois remontent la Seine : sept cents navires, des milliers d’hommes.',
      'Ils veulent passer Paris pour piller la Bourgogne. Le comte Eudes a fermé le fleuve et tient la Cité.',
      'Tu es Michel Saint-Michel, cavalier de sa garde. Ton cheval est blessé : laisse-le à l’abri et rejoins Paris à pied, par la rive.',
    ],
    zones: [
      { x: 9, x0: 4, x1: 20, vagues: [
        [{ t: 'pillard', de: 'avant', y: 3 }, { t: 'pillard', de: 'avant', y: 9 }],
        [{ t: 'pillard', de: 'avant', y: 6 }, { t: 'archer', de: 'avant', y: 10 }, { t: 'pillard', de: 'haut', x: 16 }]] },
      { x: 28, x0: 23, x1: 39, vagues: [
        [{ t: 'archer', de: 'avant', y: 2 }, { t: 'archer', de: 'avant', y: 10 }, { t: 'pillard', de: 'avant', y: 6 }],
        [{ t: 'lancier', de: 'avant', y: 6 }, { t: 'pillard', de: 'haut', x: 34 }, { t: 'pillard', de: 'arriere', y: 9 }]] },
      { x: 47, x0: 42, x1: 58, vagues: [
        [{ t: 'portefeu', de: 'avant', y: 9 }, { t: 'pillard', de: 'avant', y: 3 }, { t: 'pillard', de: 'haut', x: 52 }],
        [{ t: 'archer', de: 'haut', x: 54 }, { t: 'lancier', de: 'avant', y: 6 }, { t: 'pillard', de: 'arriere', y: 3 }]] },
      { x: 66, x0: 61, x1: 77, vagues: [
        [{ t: 'pillard', de: 'avant', y: 3 }, { t: 'pillard', de: 'haut', x: 71 }, { t: 'archer', de: 'avant', y: 10 }],
        [{ t: 'berserk', de: 'avant', y: 6 }, { t: 'portefeu', de: 'avant', y: 10 }],
        [{ t: 'pillard', de: 'avant', y: 2.5 }, { t: 'archer', de: 'haut', x: 73 }, { t: 'lancier', de: 'arriere', y: 8 }]] },
      // Le camp des pillards : leurs tentes, leurs feux, leur butin.
      { x: 88, x0: 83, x1: 106.4, vagues: [
        [{ t: 'pillard', de: 'avant', y: 4 }, { t: 'pillard', de: 'avant', y: 8 }, { t: 'archer', de: 'haut', x: 94 }, { t: 'archer', de: 'avant', y: 6 }],
        [{ t: 'berserk', de: 'avant', y: 4 }, { t: 'portefeu', de: 'avant', y: 9 }, { t: 'pillard', de: 'arriere', y: 7 }],
        [{ t: 'berserk', de: 'avant', y: 8 }, { t: 'lancier', de: 'avant', y: 3 }, { t: 'pillard', de: 'arriere', y: 5 }]] },
    ],
    coffres: [
      { x: 20.8, y: -1.4, contenu: [{ k: 'or', n: 18 }, { k: 'potion' }] },
      { x: 33.2, y: 11, contenu: [{ k: 'or', n: 14 }, { k: 'soin' }] },
      { x: 59, y: -1.4, contenu: [{ k: 'arme', id: 'angon' }, { k: 'or', n: 12 }] },
      { x: 79, y: -1.4, contenu: [{ k: 'potion' }, { k: 'objet', id: 'galette' }, { k: 'or', n: 16 }] },
    ],
    // Des ruines de fermes brûlées au milieu du chemin, et deux ruisseaux qui descendent vers la Seine.
    massifs: [{ x0: 9, x1: 12, y0: 2, y1: 4 }, { x0: 12, x1: 15, y0: 7, y1: 9 },
      { x0: 26, x1: 28, y0: 5, y1: 12, eau: true }, { x0: 30, x1: 33, y0: 2, y1: 4 },
      { x0: 46, x1: 49, y0: 2, y1: 5 }, { x0: 51, x1: 54, y0: 7, y1: 9 },
      { x0: 64, x1: 66, y0: 0, y1: 4, eau: true }, { x0: 64, x1: 66, y0: 7, y1: 12, eau: true }, { x0: 69, x1: 72, y0: 4, y1: 7 },
      { x0: 89, x1: 92, y0: 2, y1: 4 }, { x0: 89, x1: 92, y0: 8, y1: 10 }],
    reliefs: [{ x0: 19.3, x1: 22.3, h: -2.8 }, { x0: 38.5, x1: 41.5, h: 2.5 }, { x0: 57.5, x1: 60.5, h: -2.8 }, { x0: 77.5, x1: 80.5, h: -2.8 }],
    feux: [{ x: 40, y: 10.9 }, { x: 78.6, y: 10.9 }],
    conseils: [
      { x: 0, id: 'bouger', texte: 'Flèches ou ZQSD : va vers la droite pour rejoindre Paris.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite pour rejoindre Paris.' },
      { x: 19, id: 'coffre', texte: 'Un coffre abandonné par les gens du village, dans un recoin. Frappe-le pour l’ouvrir.' },
      { x: 22.5, id: 'archer', texte: 'Les archers danois visent avant de tirer : sors de la ligne rouge, ou mets une ruine entre eux et toi.' },
      { x: 41.5, id: 'portefeu', texte: 'Le porte-feu jette un pot de poix enflammée là où tu te tiens : quitte le cercle rouge.' },
      { x: 60.5, id: 'berserk', texte: 'Le berserk ne recule pas sous tes coups. Sors de son cercle rouge, puis frappe pendant qu’il relève sa hache.' },
    ],
  };

  // Niveau 2 : l'abbaye de Saint-Germain, hors des murs. Les moines ont fui dans la Cité avec les reliques ; il en reste une.
  // Un enclos large, coupé de murs de pierre et de tombes : deux ou trois voies. Au bout, Rollon le Marcheur.
  const ABBAYE = {
    id: 'abbaye',
    heros: 'franc',
    titre: 'L’abbaye de Saint-Germain',
    epoque: 'Haut Moyen Âge',
    decor: 'abbaye',
    fin: { type: 'defile', objet: 'reliquaire' },
    bout: 'Félicien Maudit-Rouquin',
    musique: { ton: 1 },
    textes: {
      boss: 'On dit qu’aucun cheval ne peut le porter. Alors il marche, et il arrive toujours.',
      bossTombe: ['Félicien recule', 'Il crie à ses hommes de lever le camp. Le reliquaire de saint Germain est là, dans la poussière.'],
      victoire: ['Le reliquaire est sauvé', 'Michel sort de l’abbaye, le reliquaire sous le bras. Devant lui, le Petit-Pont et sa tour de bois, la dernière avant la Cité.'],
      defaite: 'L’abbaye te garde',
    },
    longueur: 112,
    largeur: 14,
    depart: { x: 2.5, y: 7 },
    intro: [
      'Les Danois campent dans l’abbaye de Saint-Germain, hors des murs de Paris.',
      'Les moines ont fui dans la Cité avec le corps du saint. Mais le reliquaire d’or est resté dans le cloître.',
      'Entre dans l’enclos. Trouve ta voie entre les murs. Rapporte le reliquaire.',
    ],
    zones: [
      { x: 9, x0: 4, x1: 21, vagues: [
        [{ t: 'pillard', de: 'avant', y: 3 }, { t: 'pillard', de: 'avant', y: 11 }, { t: 'archer', de: 'avant', y: 7 }],
        [{ t: 'pillard', de: 'haut', x: 16 }, { t: 'portefeu', de: 'avant', y: 11 }, { t: 'pillard', de: 'arriere', y: 7 }]] },
      { x: 29, x0: 24, x1: 42, vagues: [
        [{ t: 'archer', de: 'avant', y: 2 }, { t: 'archer', de: 'avant', y: 12 }, { t: 'lancier', de: 'avant', y: 7 }],
        [{ t: 'pillard', de: 'haut', x: 36 }, { t: 'pillard', de: 'avant', y: 4 }, { t: 'berserk', de: 'avant', y: 10 }]] },
      { x: 50, x0: 45, x1: 63, vagues: [
        [{ t: 'portefeu', de: 'avant', y: 3 }, { t: 'portefeu', de: 'avant', y: 11 }, { t: 'pillard', de: 'haut', x: 56 }, { t: 'pillard', de: 'avant', y: 7 }],
        [{ t: 'lancier', de: 'avant', y: 5 }, { t: 'archer', de: 'haut', x: 60 }, { t: 'pillard', de: 'arriere', y: 10 }]] },
      { x: 71, x0: 66, x1: 85, vagues: [
        [{ t: 'pillard', de: 'avant', y: 3 }, { t: 'pillard', de: 'avant', y: 11 }, { t: 'archer', de: 'haut', x: 78 }],
        [{ t: 'berserk', de: 'avant', y: 7 }, { t: 'archer', de: 'avant', y: 12 }, { t: 'portefeu', de: 'arriere', y: 3 }],
        [{ t: 'lancier', de: 'avant', y: 4 }, { t: 'pillard', de: 'haut', x: 80 }, { t: 'pillard', de: 'arriere', y: 10 }]] },
      { x: 97, x0: 92, x1: 110.4, boss: true, vagues: [[{ t: 'rollon', de: 'fond' }]] },
    ],
    // Ce que fait venir Rollon, aux deux tiers et au tiers de sa vie.
    appels: [
      { texte: 'Félicien frappe son bouclier : ses pillards accourent du cloître.', qui: [{ t: 'pillard', de: 'haut', dx: -4 }, { t: 'pillard', de: 'bas', dx: 4 }] },
      { texte: 'Félicien hurle : un berserk enjambe le mur.', qui: [{ t: 'berserk', de: 'haut', dx: 0 }, { t: 'archer', de: 'arriere', y: 11 }] },
    ],
    coffres: [
      { x: 22.5, y: -1.5, contenu: [{ k: 'or', n: 16 }, { k: 'potion' }] },
      { x: 39, y: 12.6, contenu: [{ k: 'soin' }, { k: 'or', n: 14 }] },
      { x: 64.2, y: -1.5, contenu: [{ k: 'potion' }, { k: 'objet', id: 'broigne' }, { k: 'or', n: 16 }] },
      { x: 89, y: -1.5, contenu: [{ k: 'potion' }, { k: 'objet', id: 'galette' }, { k: 'or', n: 20 }] },
    ],
    // Les murs du cloître et les tombes du cimetière : des voies qui se séparent et se rejoignent.
    massifs: [{ x0: 8, x1: 14, y0: 5, y1: 7 },
      { x0: 26, x1: 30, y0: 3, y1: 6 }, { x0: 26, x1: 30, y0: 9, y1: 12 }, { x0: 34, x1: 37, y0: 6, y1: 9 },
      { x0: 47, x1: 53, y0: 4, y1: 6 }, { x0: 47, x1: 53, y0: 9, y1: 11 }, { x0: 57, x1: 59, y0: 6, y1: 9 },
      { x0: 69, x1: 72, y0: 2, y1: 5 }, { x0: 74, x1: 77, y0: 7, y1: 10 }, { x0: 80, x1: 82, y0: 3, y1: 5 },
      { x0: 101, x1: 103, y0: 3, y1: 5 }, { x0: 101, x1: 103, y0: 9, y1: 11 }],
    reliefs: [{ x0: 21, x1: 24, h: -3 }, { x0: 42.5, x1: 45, h: 2.5 }, { x0: 63, x1: 66, h: -3 }, { x0: 87.5, x1: 90.5, h: -3 }],
    feux: [{ x: 43, y: 13.9 }, { x: 86, y: 13.9 }, { x: 91, y: 7 }],
    conseils: [
      { x: 0, id: 'abbaye', texte: 'Les murs du cloître coupent l’enclos : passe au-dessus ou au-dessous. Ils arrêtent aussi les flèches.' },
      { x: 23.5, id: 'lancier', texte: 'Le lancier danois pique loin, en ligne droite : sors de la bande rouge, puis frappe-le pendant qu’il ramène sa lance. Une parade au bon moment le renverse.' },
      { x: 91, id: 'rollon', texte: 'Félicien fonce épaule en avant : écarte-toi, il s’assomme contre les murs. Quand il lève sa hache à deux mains, sors du cercle rouge. Ses haches de jet, en orange, ne se parent pas : sors de leur trajectoire.' },
    ],
  };

  // Niveau 3 : la tour du Petit-Pont, février 886. La Seine en crue a emporté le pont : la tour de bois est coupée de la Cité.
  // Des bras d'eau débordée coupent la rive ; on ne passe qu'aux gués. Au bout, les Danois assiègent la tour.
  const PETITPONT = {
    id: 'petitpont',
    heros: 'franc',
    titre: 'La tour du Petit-Pont',
    epoque: 'Haut Moyen Âge',
    decor: 'petitpont',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'l’assaut de la tour',
    musique: { ton: 3 },
    textes: {
      libre: ['La tour tient encore', 'Les douze défenseurs t’ouvrent la porte. Passe par la tour : la Cité est derrière.'],
      victoire: ['Le Petit-Pont est franchi', 'Michel entre dans la Cité par une barque, de nuit. Sur les remparts, le comte Eudes l’attend. Humide Jack prépare son dernier assaut.'],
      defaite: 'La crue te garde',
    },
    longueur: 110,
    largeur: 13,
    depart: { x: 2.5, y: 9.5 },
    intro: [
      'Février 886. La Seine en crue a emporté le Petit-Pont. Sa tour de bois est seule sur la rive, coupée de la Cité.',
      'Douze hommes la tiennent encore. Les Danois amassent du bois et de la poix pour l’incendier.',
      'Traverse la rive inondée, de gué en gué. Rejoins la tour avant le feu.',
    ],
    zones: [
      { x: 8, x0: 4, x1: 21, vagues: [
        [{ t: 'archer', de: 'avant', y: 3 }, { t: 'pillard', de: 'avant', y: 10 }, { t: 'pillard', de: 'avant', y: 6 }],
        [{ t: 'pillard', de: 'avant', y: 3 }, { t: 'pillard', de: 'haut', x: 15 }, { t: 'archer', de: 'arriere', y: 10 }, { t: 'portefeu', de: 'avant', y: 6 }]] },
      { x: 25, x0: 22, x1: 40, vagues: [
        [{ t: 'archer', de: 'avant', y: 2 }, { t: 'archer', de: 'avant', y: 11 }, { t: 'pillard', de: 'avant', y: 4 }, { t: 'pillard', de: 'avant', y: 10 }],
        [{ t: 'lancier', de: 'avant', y: 6.5 }, { t: 'portefeu', de: 'haut', x: 35 }, { t: 'pillard', de: 'bas', x: 36 }, { t: 'pillard', de: 'arriere', y: 6.5 }]] },
      { x: 44, x0: 41, x1: 60, vagues: [
        [{ t: 'pillard', de: 'avant', y: 2 }, { t: 'pillard', de: 'avant', y: 7 }, { t: 'pillard', de: 'avant', y: 11 }, { t: 'archer', de: 'haut', x: 55 }],
        [{ t: 'lancier', de: 'avant', y: 4 }, { t: 'berserk', de: 'avant', y: 11 }, { t: 'archer', de: 'bas', x: 51 }]] },
      { x: 64, x0: 61, x1: 82, vagues: [
        [{ t: 'lancier', de: 'avant', y: 6.5 }, { t: 'archer', de: 'avant', y: 2 }, { t: 'archer', de: 'avant', y: 11 }],
        [{ t: 'lancier', de: 'avant', y: 5.5 }, { t: 'portefeu', de: 'avant', y: 9 }, { t: 'pillard', de: 'haut', x: 78 }, { t: 'pillard', de: 'arriere', y: 3 }, { t: 'pillard', de: 'arriere', y: 10 }]] },
      // L'assaut de la tour : les Danois arrivent de partout, avec leurs fagots et leur poix.
      { x: 89, x0: 85, x1: 108.4, vagues: [
        [{ t: 'pillard', de: 'avant', y: 3 }, { t: 'pillard', de: 'avant', y: 10 }, { t: 'portefeu', de: 'avant', y: 6.5 }, { t: 'archer', de: 'haut', x: 96 }],
        [{ t: 'berserk', de: 'arriere', y: 6.5 }, { t: 'lancier', de: 'bas', x: 94 }, { t: 'archer', de: 'avant', y: 2 }, { t: 'pillard', de: 'haut', x: 100 }],
        [{ t: 'lancier', de: 'avant', y: 4 }, { t: 'berserk', de: 'avant', y: 9 }, { t: 'portefeu', de: 'arriere', y: 6.5 }, { t: 'pillard', de: 'bas', x: 90 }]] },
    ],
    coffres: [
      { x: 19.5, y: 12, contenu: [{ k: 'or', n: 16 }, { k: 'potion' }] },
      { x: 53.6, y: 7.5, contenu: [{ k: 'or', n: 18 }, { k: 'objet', id: 'eperons' }] },
      { x: 58.6, y: -1.5, contenu: [{ k: 'soin' }, { k: 'potion' }, { k: 'or', n: 14 }] },
      { x: 80.5, y: 1.2, contenu: [{ k: 'potion' }, { k: 'objet', id: 'broigne' }, { k: 'or', n: 18 }] },
      { x: 83.5, y: -1.5, contenu: [{ k: 'potion' }, { k: 'or', n: 16 }] },
    ],
    massifs: [
      { x0: 9, x1: 13, y0: 6, y1: 8, eau: true }, { x0: 15, x1: 21, y0: 6, y1: 8, eau: true },
      { x0: 29, x1: 32, y0: 0, y1: 3, eau: true }, { x0: 29, x1: 32, y0: 5, y1: 9, eau: true }, { x0: 29, x1: 32, y0: 11, y1: 13, eau: true },
      { x0: 35, x1: 37, y0: 2, y1: 4 },
      { x0: 44, x1: 48, y0: 4, y1: 7, eau: true }, { x0: 44, x1: 47, y0: 10, y1: 13, eau: true }, { x0: 50, x1: 53, y0: 0, y1: 2, eau: true },
      { x0: 50, x1: 52, y0: 6, y1: 9, eau: true }, { x0: 55, x1: 58, y0: 3, y1: 6, eau: true }, { x0: 55, x1: 57, y0: 9, y1: 13, eau: true },
      { x0: 70, x1: 74, y0: 0, y1: 5, eau: true }, { x0: 70, x1: 74, y0: 8, y1: 13, eau: true },
      { x0: 77, x1: 79, y0: 9, y1: 11 },
      { x0: 92, x1: 95, y0: 2, y1: 4, eau: true }, { x0: 99, x1: 102, y0: 9, y1: 11, eau: true }, { x0: 96, x1: 98, y0: 6, y1: 8 },
    ],
    reliefs: [{ x0: 21.3, x1: 24.3, h: 2.5 }, { x0: 56.8, x1: 60, h: -3 }, { x0: 81.6, x1: 84.6, h: -3 }],
    feux: [{ x: 23, y: 12.9 }, { x: 61, y: 12.9 }, { x: 84, y: 12.9 }],
    conseils: [
      { x: 0, id: 'crue', texte: 'La Seine a débordé. On ne marche pas dans l’eau glacée : passe aux gués. Les flèches et les pots de feu, eux, passent par-dessus.' },
      { x: 84.5, id: 'tour', texte: 'La tour est juste devant. Les Danois vont donner l’assaut : trois vagues. Bois tes potions avant d’avancer.' },
    ],
  };

  // Niveau 4, fin de l'acte III : les remparts de la Cité. La rive au pied des murs, des béliers abandonnés, des fossés pleins d'eau.
  // Au bout, devant la porte, Sigfred et son étendard au corbeau.
  const CITE = {
    id: 'cite',
    heros: 'franc',
    titre: 'Les remparts de la Cité',
    epoque: 'Haut Moyen Âge',
    decor: 'cite',
    fin: { type: 'defile', objet: 'etendard' },
    bout: 'Humide Jack',
    musique: { ton: -2 },
    textes: {
      boss: 'Humide Jack a juré de passer. Il est venu prendre Paris lui-même, sous son étendard au corbeau.',
      bossTombe: ['Humide Jack rompt', 'Il recule vers ses navires. Son étendard au corbeau reste planté dans la boue.'],
      victoire: ['Paris a tenu', 'Humide Jack lève le siège. Michel rapporte l’étendard au corbeau au comte Eudes, sur les remparts. Le troisième âge s’achève.'],
      defaite: 'Les remparts te gardent',
    },
    longueur: 120,
    largeur: 13,
    depart: { x: 2.5, y: 6.5 },
    intro: [
      'Été 886. Depuis presque un an, Paris tient. Les Danois ont tout essayé : béliers, tours roulantes, navires en feu.',
      'Ce matin, Humide Jack mène lui-même le dernier assaut contre la porte de la Cité.',
      'Longe les remparts. Trouve Humide Jack devant la porte. Abats son étendard.',
    ],
    zones: [
      { x: 8, x0: 4, x1: 22, vagues: [
        [{ t: 'pillard', de: 'avant', y: 2.5 }, { t: 'pillard', de: 'avant', y: 10.5 }, { t: 'archer', de: 'avant', y: 6.5 }],
        [{ t: 'pillard', de: 'haut', x: 14 }, { t: 'lancier', de: 'avant', y: 4 }, { t: 'archer', de: 'avant', y: 10 }, { t: 'pillard', de: 'arriere', y: 6 }]] },
      { x: 27, x0: 23, x1: 42, vagues: [
        [{ t: 'portefeu', de: 'avant', y: 2 }, { t: 'portefeu', de: 'avant', y: 11 }, { t: 'pillard', de: 'haut', x: 30 }, { t: 'pillard', de: 'haut', x: 36 }],
        [{ t: 'berserk', de: 'avant', y: 6.5 }, { t: 'archer', de: 'arriere', y: 3 }, { t: 'archer', de: 'arriere', y: 10 }]] },
      { x: 47, x0: 43, x1: 64, vagues: [
        [{ t: 'lancier', de: 'avant', y: 4 }, { t: 'lancier', de: 'avant', y: 9 }, { t: 'archer', de: 'haut', x: 58 }],
        [{ t: 'pillard', de: 'avant', y: 2 }, { t: 'pillard', de: 'avant', y: 11 }, { t: 'portefeu', de: 'arriere', y: 6.5 }, { t: 'pillard', de: 'bas', x: 52 }, { t: 'archer', de: 'avant', y: 6.5 }]] },
      { x: 70, x0: 66, x1: 88, vagues: [
        [{ t: 'berserk', de: 'avant', y: 3 }, { t: 'lancier', de: 'avant', y: 10 }, { t: 'archer', de: 'haut', x: 80 }],
        [{ t: 'archer', de: 'avant', y: 2 }, { t: 'archer', de: 'avant', y: 11 }, { t: 'pillard', de: 'arriere', y: 4 }, { t: 'pillard', de: 'arriere', y: 9 }],
        [{ t: 'lancier', de: 'avant', y: 5 }, { t: 'portefeu', de: 'avant', y: 8 }, { t: 'pillard', de: 'haut', x: 75 }, { t: 'berserk', de: 'arriere', y: 6.5 }]] },
      { x: 100, x0: 95, x1: 118.4, boss: true, vagues: [[{ t: 'sigfred', de: 'fond' }]] },
    ],
    // Ce que fait venir Sigfred, à 75 %, 50 % et 25 % de sa vie : ses équipages, chacun à sa façon.
    appels: [
      { texte: 'Humide Jack sonne du cor : un équipage saute de son navire. La Seine monte !', qui: [{ t: 'pillard', de: 'bas', dx: -5 }, { t: 'pillard', de: 'bas', dx: 5 }] },
      { texte: 'Humide Jack crie un ordre : ses archers garnissent la rive. L’eau gagne encore.', qui: [{ t: 'archer', de: 'arriere', y: 3 }, { t: 'archer', de: 'arriere', y: 10 }] },
      { texte: 'Humide Jack lève son étendard : ses berserks hurlent. Il ne reste qu’un îlot de terre.', qui: [{ t: 'berserk', de: 'haut', dx: -3 }, { t: 'pillard', de: 'haut', dx: 3 }, { t: 'portefeu', de: 'bas', dx: 0 }] },
    ],
    coffres: [
      { x: 21, y: 12.2, contenu: [{ k: 'or', n: 18 }, { k: 'potion' }] },
      { x: 22.6, y: -1.5, contenu: [{ k: 'soin' }, { k: 'or', n: 14 }] },
      { x: 55.5, y: 12, contenu: [{ k: 'potion' }, { k: 'objet', id: 'eperons' }, { k: 'or', n: 18 }] },
      { x: 64.8, y: -1.5, contenu: [{ k: 'potion' }, { k: 'or', n: 16 }] },
      { x: 92, y: 12, contenu: [{ k: 'potion' }, { k: 'objet', id: 'broigne' }, { k: 'or', n: 25 }] },
      { x: 91.5, y: -1.5, contenu: [{ k: 'potion' }, { k: 'objet', id: 'galette' }] },
    ],
    // Les fossés pleins d'eau au pied des murs, des béliers et des tours roulantes abandonnés.
    massifs: [
      { x0: 10, x1: 19, y0: 6, y1: 9, eau: true },
      { x0: 28, x1: 31, y0: 3, y1: 5 }, { x0: 33, x1: 36, y0: 8, y1: 10 }, { x0: 38, x1: 40, y0: 4, y1: 6 },
      { x0: 46, x1: 49, y0: 8, y1: 13, eau: true }, { x0: 52, x1: 54, y0: 6, y1: 13, eau: true }, { x0: 57, x1: 60, y0: 9, y1: 13, eau: true },
      { x0: 49, x1: 51, y0: 2, y1: 4 },
      { x0: 70, x1: 76, y0: 4, y1: 6 }, { x0: 78, x1: 83, y0: 8, y1: 11, eau: true }, { x0: 84, x1: 86, y0: 2, y1: 5 },
      { x0: 103, x1: 106, y0: 2, y1: 4, eau: true }, { x0: 108, x1: 111, y0: 9, y1: 11, eau: true },
    ],
    reliefs: [{ x0: 21.5, x1: 24, h: -3 }, { x0: 63.5, x1: 66.2, h: -3 }, { x0: 90.6, x1: 93.6, h: -3 }],
    feux: [{ x: 23, y: 12.9 }, { x: 65, y: 12.9 }, { x: 93, y: 6.5 }],
    conseils: [
      { x: 0, id: 'remparts', texte: 'Les Danois tiennent le pied des remparts. Les fossés sont pleins d’eau : passe sur les levées de terre.' },
      { x: 94, id: 'sigfred', texte: 'Quand Humide Jack lève son bouclier, tes coups glissent dessus : attends qu’il le baisse, ou passe derrière lui. Quand il recule le bras, ses haches volent. À chaque appel, la Seine monte et l’arène rétrécit.' },
    ],
  };

  // ---------- Acte IV : le Moyen Âge, le siège d'Orléans (avril-mai 1429) ----------
  // Choix de Tanguy (17 déc.) : Orléans et Jeanne d'Arc ; le héros s'appelle Messire Sylvain Mollépée.
  // Les quatre terrains reprennent le dessin des niveaux de l'acte III (déjà éprouvés), retournés ou décalés autrement,
  // et peuplés d'Anglais : chacun remplace un Danois qui se bat de la même façon.
  const ANGLAIS = { pillard: 'coutilier', archer: 'longbow', lancier: 'vougier', portefeu: 'canonnier', berserk: 'chevalierA', rollon: 'talbot', sigfred: 'glacidas' };
  const OBJETS_IV = { angon: 'hallebarde', galette: 'pate', broigne: 'pavois', eperons: 'cotignac' };
  function terrainDe(src, retourne, gens = ANGLAIS, objets = OBJETS_IV) {
    const W = src.largeur, c = JSON.parse(JSON.stringify(src));
    const vy = (y) => (retourne ? W - y : y);
    const de = (d) => (!retourne ? d : d === 'haut' ? 'bas' : d === 'bas' ? 'haut' : d);
    // Une liste dans la table : on prend chacun à son tour ; null : celui-là n'est pas remplacé, on l'enlève.
    const tour = {};
    const qui = (q) => { const g = gens[q.t]; q.t = Array.isArray(g) ? g[(tour[q.t] = (tour[q.t] || 0) + 1) % g.length] : g || q.t; if (q.y !== undefined) q.y = vy(q.y); q.de = de(q.de); return q; };
    for (const z of c.zones) for (let i = 0; i < z.vagues.length; i++) {
      const v = z.vagues[i].map(qui), garde = v.filter((q) => q.t);
      z.vagues[i] = garde.length ? garde : [v[0]].map((q) => ({ ...q, t: Object.values(gens).flat().find((t) => t) }));
    }
    for (const ap of c.appels || []) { ap.qui.forEach(qui); ap.qui = ap.qui.filter((q) => q.t); }
    for (const k of c.coffres) {
      if (k.y > 0 && k.y < W) k.y = vy(k.y);
      for (const it of k.contenu) if (it.id) it.id = objets[it.id] || it.id;
    }
    if (retourne) for (const m of c.massifs) [m.y0, m.y1] = [W - m.y1, W - m.y0];
    // Pas de menhirs en Lombardie : les pierres levées deviennent des meules de foin.
    if (gens !== ANGLAIS) for (const m of c.massifs) if (m.menhir) { delete m.menhir; if (gens.druide !== 'kartoffel' && gens.druide !== 'grillepain') m.meule = true; }
    c.depart.y = vy(c.depart.y);
    return { longueur: c.longueur, largeur: W, depart: c.depart, zones: c.zones, appels: c.appels, coffres: c.coffres, massifs: c.massifs, reliefs: c.reliefs, feux: c.feux };
  }

  // Niveau 1 : la rive de la Loire, 29 avril 1429. Le convoi de vivres de la Pucelle remonte vers Orléans par Chécy.
  const LOIRE = Object.assign(terrainDe(SEINE, true), {
    id: 'loire',
    heros: 'moyen',
    titre: 'La rive de la Loire',
    epoque: 'Moyen Âge',
    decor: 'loire',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'la porte de Bourgogne',
    musique: { ton: 5 },
    textes: {
      libre: ['La route est ouverte', 'Suis la Loire : le convoi passe derrière toi.'],
      victoire: ['Le convoi est passé', 'Le soir, Jeanne entre dans Orléans à la lueur des torches. Toute la ville est dans la rue. Sylvain, lui, regarde les bastilles anglaises qui l’encerclent.'],
      defaite: 'La Loire te garde',
    },
    intro: [
      'Octobre 1428 : les Anglais assiègent Orléans. Six mois plus tard, la ville a faim.',
      'Fin avril 1429, une jeune fille de dix-sept ans arrive avec un convoi de vivres. On l’appelle la Pucelle.',
      'Tu es Messire Sylvain Mollépée, homme d’armes. Ouvre la route du convoi le long de la Loire.',
    ],
    conseils: [
      { x: 0, id: 'bouger', texte: 'Flèches ou ZQSD : va vers la droite pour rejoindre Orléans.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite pour rejoindre Orléans.' },
      { x: 19, id: 'coffre', texte: 'Un coffre tombé d’une charrette du convoi, dans un recoin. Frappe-le pour l’ouvrir.' },
      { x: 22.5, id: 'longbow', texte: 'L’archer anglais tire vite et loin. Sors de la ligne rouge, ou mets un obstacle entre lui et toi.' },
      { x: 41.5, id: 'canonnier', texte: 'Le canonnier pointe sa couleuvrine : un boulet de pierre tombe dans le cercle rouge. Il est large, quitte-le tôt.' },
      { x: 60.5, id: 'chevalierA', texte: 'Le chevalier anglais ne recule pas sous tes coups. Sors de son cercle rouge, puis frappe pendant qu’il relève sa hache.' },
    ],
  });

  // Niveau 2 : la bastille Saint-Loup, 4 mai 1429. Un fort anglais de terre et de pieux, à l'est de la ville. Au bout, Talbot.
  const BASTILLE = Object.assign(terrainDe(ABBAYE, false), {
    id: 'bastille',
    heros: 'moyen',
    titre: 'La bastille Saint-Loup',
    epoque: 'Moyen Âge',
    decor: 'bastille',
    fin: { type: 'defile', objet: 'banniere' },
    bout: 'Melvil Mac Fluffy',
    musique: { ton: 2 },
    textes: {
      boss: 'Le plus redoutable capitaine anglais. Il ne livre jamais bataille sans son infusion, ni sans ses chats.',
      bossTombe: ['Melvil Mac Fluffy recule', 'Il renverse sa théière, rappelle ses chats et sonne la retraite. Sa bannière reste plantée dans la boue.'],
      victoire: ['Saint-Loup est prise', 'La première bastille anglaise est tombée. Dans Orléans, les cloches sonnent toute la nuit.'],
      defaite: 'La bastille te garde',
    },
    intro: [
      '4 mai 1429. Les Anglais ont bâti autour d’Orléans des bastilles : des forts de terre, de fossés et de pieux.',
      'Ce matin, les Orléanais attaquent celle de Saint-Loup, à l’est de la ville. Jeanne accourt, son étendard à la main.',
      'Franchis les palissades. Trouve le capitaine anglais. Prends sa bannière.',
    ],
    appels: [
      { texte: 'Melvil souffle sur son infusion : ses coutiliers sortent des tentes.', qui: [{ t: 'coutilier', de: 'haut', dx: -4 }, { t: 'coutilier', de: 'bas', dx: 4 }] },
      { texte: 'Melvil repose sa tasse : un chevalier enjambe la palissade.', qui: [{ t: 'chevalierA', de: 'haut', dx: 0 }, { t: 'longbow', de: 'arriere', y: 11 }] },
    ],
    conseils: [
      { x: 0, id: 'bastille', texte: 'Les palissades coupent le camp : passe au-dessus ou au-dessous. Elles arrêtent aussi les flèches.' },
      { x: 23.5, id: 'vougier', texte: 'Le vougier pique loin, en ligne droite : sors de la bande rouge, puis frappe-le pendant qu’il ramène sa vouge. Une parade au bon moment le renverse.' },
      { x: 91, id: 'talbot', texte: 'Quand Melvil crie « Archers ! », des flèches pleuvent dans les cercles orange : sors-en, la parade n’y peut rien. Quand il siffle, ses chats noirs arrivent : ils sont fragiles, débarrasse-t’en vite. Quand il s’arrête pour son thé, il se soigne : cours le frapper, il renversera sa tasse.' },
    ],
  });

  // Niveau 3 : le couvent des Augustins, 6 mai 1429. On passe la Loire par l'île aux Toiles ; les bras du fleuve et les bancs
  // de sable coupent la rive sud. Au bout, les Anglais tiennent le couvent fortifié.
  const AUGUSTINS = Object.assign(terrainDe(PETITPONT, true), {
    id: 'augustins',
    heros: 'moyen',
    titre: 'Le couvent des Augustins',
    epoque: 'Moyen Âge',
    decor: 'augustins',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'l’assaut des Augustins',
    musique: { ton: 3 },
    textes: {
      libre: ['Les Augustins sont pris', 'Le couvent brûle derrière toi. Devant, au bout du pont, le fort des Tourelles.'],
      victoire: ['La rive sud est à vous', 'Les Anglais ne tiennent plus que les Tourelles, le fort qui garde le pont d’Orléans. Jeanne veut l’attaquer dès l’aube.'],
      defaite: 'Les sables te gardent',
    },
    intro: [
      '6 mai 1429. À l’aube, on passe la Loire en barques jusqu’à l’île aux Toiles, puis sur un pont de bateaux.',
      'Sur la rive sud, les bras du fleuve et les bancs de sable coupent le chemin. Les Anglais tiennent le couvent des Augustins.',
      'Avance de gué en gué. Prends le couvent.',
    ],
    conseils: [
      { x: 0, id: 'sables', texte: 'Les bras de la Loire coupent la rive. On ne marche pas dans le courant : passe par les bancs de sable. Les flèches, elles, passent par-dessus.' },
      { x: 84.5, id: 'couvent', texte: 'Le couvent est juste devant. Les Anglais vont le défendre : trois vagues. Bois tes potions avant d’avancer.' },
    ],
  });

  // Niveau 4, fin de l'acte IV : le fort des Tourelles, 7 mai 1429, au bout du pont d'Orléans. Les Orléanais lancent
  // une barque en feu sous le pont-levis : le tablier brûle. Au bout, Glasdale, que les Orléanais appelaient Glacidas.
  const TOURELLES = Object.assign(terrainDe(CITE, false), {
    id: 'tourelles',
    heros: 'moyen',
    titre: 'Le fort des Tourelles',
    epoque: 'Moyen Âge',
    decor: 'tourelles',
    fin: { type: 'defile', objet: 'lys' },
    bout: 'Archi-Brune de Sainte Bertil',
    musique: { ton: -1 },
    textes: {
      boss: 'Archi-Brune de Sainte Bertil a juré de brûler la Pucelle. Pour l’instant, c’est le pont des Tourelles qui brûle.',
      bossTombe: ['Archi-Brune tombe à l’eau', 'Le pont-levis cède sous son armure. Elle disparaît dans la Loire, et l’étendard de Jeanne passe sur le pont.'],
      victoire: ['Orléans est délivrée', 'Le 8 mai 1429, les Anglais lèvent le siège. Sylvain rapporte l’étendard de Jeanne dans la ville en fête. Le quatrième âge s’achève.'],
      defaite: 'Les Tourelles te gardent',
    },
    intro: [
      '7 mai 1429. Il ne reste aux Anglais que les Tourelles, le fort qui ferme le pont d’Orléans.',
      'L’assaut dure depuis l’aube. Jeanne est blessée d’une flèche à l’épaule ; elle revient au combat le soir.',
      'Longe le fleuve jusqu’au pont. Archi-Brune de Sainte Bertil t’attend devant le fort.',
    ],
    appels: [
      { texte: 'Une barque en feu heurte le pont : les planches s’embrasent !', qui: [{ t: 'coutilier', de: 'bas', dx: -5 }, { t: 'coutilier', de: 'bas', dx: 5 }] },
      { texte: 'Archi-Brune crie un ordre : ses archers garnissent le fort. Le feu gagne encore.', qui: [{ t: 'longbow', de: 'arriere', y: 3 }, { t: 'longbow', de: 'arriere', y: 10 }] },
      { texte: 'Archi-Brune jure par saint Georges : ses chevaliers chargent, et le pont flambe de partout.', qui: [{ t: 'chevalierA', de: 'haut', dx: -3 }, { t: 'coutilier', de: 'haut', dx: 3 }, { t: 'canonnier', de: 'bas', dx: 0 }] },
    ],
    conseils: [
      { x: 0, id: 'tourelles', texte: 'Les fossés du fort sont pleins d’eau : passe sur les levées de terre.' },
      { x: 94, id: 'glacidas', texte: 'Archi-Brune frappe trois fois d’affilée : pare chaque coup. Ses pots de poix laissent du feu sur le pont : ne reste pas dedans. Quand elle crie « Bombarde ! », un boulet balaie toute la bande orange : sors-en vite.' },
    ],
  });

  // ---------- Acte V : la Renaissance, Marignan (13-14 septembre 1515) ----------
  // Choix de Tanguy (17 déc.) : Marignan, et une héroïne, Emmeline Tire-à-Gauche, qui se bat aussi avec les premières armes à feu.
  // Les quatre terrains reprennent le dessin des niveaux de l'acte II, peuplés de Suisses : chacun remplace un guerrier
  // d'Hannibal ou des Boïens qui se bat de la même façon.
  const SUISSES = { gaulois: 'hallebardier', ibere: 'fantassin', frondeur: 'arbaletrier', baleare: 'arbaletrier', numide: 'arquebusier',
    libyen: 'piquierS', gesate: 'doppel', eubage: 'couleuvrinier', sonneur: 'tambour', druide: 'hans', hannibal: 'cardinal' };
  const OBJETS_V = { pilum: 'arquebuse', falcata: 'pistolets', ration: 'panettone', bouclier: 'brigandine', posca: 'grappa' };

  // Niveau 1 : la plaine lombarde, septembre 1515. L'armée de François Ier est descendue des Alpes ; elle marche sur Milan.
  const LOMBARDIE = Object.assign(terrainDe(BOIENS, true, SUISSES, OBJETS_V), {
    id: 'lombardie',
    heros: 'renais',
    titre: 'La plaine lombarde',
    epoque: 'Renaissance',
    decor: 'lombardie',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'la route de Milan',
    musique: { ton: 4 },
    textes: {
      libre: ['La route est ouverte', 'Continue vers Milan : l’armée du roi suit derrière toi.'],
      victoire: ['Les éclaireurs suisses reculent', 'Le soir, l’armée campe près d’un village nommé Marignan. Au loin, les cloches de Milan sonnent : les Suisses se rassemblent.'],
      defaite: 'La plaine te garde',
    },
    intro: [
      'Été 1515. Le jeune roi François Ier veut reprendre Milan. Son armée a passé les Alpes par des cols que personne ne gardait.',
      'Dans la plaine, les Suisses l’attendent. Ce sont les meilleurs fantassins d’Europe : des piques, des hallebardes, et pas de pitié.',
      'Tu es Emmeline Tire-à-Gauche, aventurière des bandes du roi. Ouvre la route de Milan.',
    ],
    conseils: [
      { x: 0, id: 'bougerV', texte: 'Flèches ou ZQSD : va vers la droite pour rejoindre Milan.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite pour rejoindre Milan.' },
      { x: 7, id: 'meules', texte: 'Les haies et les meules de foin coupent le chemin : passe au-dessus ou au-dessous. Elles arrêtent aussi les carreaux.' },
      { x: 19, id: 'coffreV', texte: 'Un coffre tombé d’un chariot de l’armée, dans un recoin. Frappe-le pour l’ouvrir.' },
      { x: 46.5, id: 'arbaletrier', texte: 'L’arbalétrier vise avant de tirer : sors de la ligne rouge, ou mets une haie entre lui et toi.' },
      { x: 57, id: 'arquebuse', texte: 'Un coffre, en haut du chemin : il cache une arme qui tire de loin. Prends-la, et change d’arme au camp ou en combat.' },
      { x: 65.5, id: 'tambour', texte: 'Le tambour bat la charge : des enfants perdus accourent. Abats-le d’abord. Le double-solde, lui, ne recule pas sous tes coups.' },
    ],
  });

  // Niveau 2 : le camp de Marignan, 13 septembre 1515, l'après-midi. Les Suisses sortent de Milan et chargent sans prévenir.
  const MARIGNAN = Object.assign(terrainDe(NEMETON, false, SUISSES, OBJETS_V), {
    id: 'marignan',
    heros: 'renais',
    titre: 'Le camp de Marignan',
    epoque: 'Renaissance',
    decor: 'marignan',
    fin: { type: 'defile', objet: 'banniere' },
    bout: 'Hans Coucou-Horloge',
    musique: { ton: 1 },
    textes: {
      boss: 'Le capitaine des piquiers d’Uri. Il est toujours à l’heure, et il compte bien que tu ne le sois plus.',
      bossTombe: ['Hans Coucou-Horloge recule', 'Ses pendules se taisent. Il rappelle ses piquiers dans la nuit qui tombe.'],
      victoire: ['Le camp tient', 'Le soleil se couche, mais personne ne rentre chez soi : on se battra au clair de lune.'],
      defaite: 'Le camp te garde',
    },
    intro: [
      '13 septembre 1515, l’après-midi. Les Suisses sortent de Milan en silence, sans cavalerie, piques baissées.',
      'Ils fondent sur le camp français, au milieu des fossés et des meules de foin. Le roi lui-même charge avec ses gendarmes.',
      'Défends le camp. Trouve le capitaine suisse.',
    ],
    appels: [
      { texte: 'Hans remonte sa pendule : des hallebardiers sortent des fossés.', qui: [{ t: 'hallebardier', de: 'haut', dx: -4 }, { t: 'couleuvrinier', de: 'bas', dx: 3 }] },
      { texte: 'Le coucou sonne la demie : un double-solde enjambe le fossé.', qui: [{ t: 'doppel', de: 'arriere', y: 7.5 }, { t: 'arbaletrier', de: 'bas', dx: 0 }] },
    ],
    conseils: [
      { x: 0, id: 'campV', texte: 'Le camp se divise : passe au-dessus ou au-dessous du grand fossé. Chaque voie a ses ennemis, et parfois son trésor.' },
      { x: 21, id: 'impasseV', texte: 'Un coffre brille au fond d’un cul-de-sac, en bas. On y entre par la gauche.' },
      { x: 26, id: 'couleuvrinier', texte: 'Le couleuvrinier pointe sa couleuvrine : un boulet tombe dans le cercle rouge. Quitte-le tôt.' },
      { x: 56.5, id: 'dedaleV', texte: 'Les haies font trois voies, percées de brèches. Change de voie pour prendre les arbalétriers à revers.' },
      { x: 92.5, id: 'hans', texte: 'Quand Hans crie « La toupie ! », sors vite du cercle et fuis-le : il te poursuit en tournant. Ensuite il a le tournis : frappe ! Ses pendules sonnent au bout du tic-tac : sors des cercles avant le coucou.' },
    ],
  });

  // Niveau 3 : la bataille de nuit, 13 septembre 1515. On se bat au clair de lune, dans les canaux d'irrigation de la plaine.
  const NUIT = Object.assign(terrainDe(TREBIE, true, SUISSES, OBJETS_V), {
    id: 'nuit',
    heros: 'renais',
    titre: 'La bataille de nuit',
    epoque: 'Renaissance',
    decor: 'nuit',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'la fin de la nuit',
    musique: { ton: -3 },
    textes: {
      libre: ['La lune se couche', 'On n’y voit plus rien. Les deux armées s’arrêtent là où elles sont, à quelques pas l’une de l’autre.'],
      victoire: ['La nuit est passée', 'On raconte que le roi a dormi quelques heures sur l’affût d’un canon. Emmeline, elle, n’a pas dormi du tout.'],
      defaite: 'La nuit te garde',
    },
    intro: [
      'La nuit tombe, et personne ne recule. On se bat au clair de lune, au milieu des canaux qui arrosent la plaine.',
      'Les Suisses tiennent l’autre rive. Leurs arquebusiers tirent sur tout ce qui brille.',
      'Passe les canaux de pont en pont. Tiens jusqu’au jour.',
    ],
    conseils: [
      { x: 0, id: 'canaux', texte: 'Les canaux coupent la plaine. On ne marche pas dans l’eau : passe sur les ponts de planches. Les balles, elles, passent par-dessus.' },
      { x: 24, id: 'arquebusier', texte: 'L’arquebusier suisse tire depuis l’autre rive : sa balle part très vite. Sors de la ligne rouge dès qu’elle paraît. Toi aussi, tu peux tirer par-dessus l’eau.' },
      { x: 41, id: 'piquierS', texte: 'Le piquier suisse pique plus loin que tout le monde : sors de la bande rouge, puis frappe-le pendant qu’il ramène sa pique.' },
      { x: 84.5, id: 'carre', texte: 'Un carré suisse attend au bout des canaux : trois vagues. Bois tes potions avant d’avancer.' },
    ],
  });

  // Niveau 4, fin de l'acte V : les canaux de Zivido, 14 septembre 1515, à l'aube. Le combat reprend ; au bout, le Cardinal.
  const ZIVIDO = Object.assign(terrainDe(TRASIMENE, false, SUISSES, OBJETS_V), {
    id: 'zivido',
    heros: 'renais',
    titre: 'Les canaux de Zivido',
    epoque: 'Renaissance',
    decor: 'zivido',
    fin: { type: 'defile', objet: 'lys' },
    bout: 'le Cardinal Fondu',
    musique: { ton: -1 },
    textes: {
      boss: 'Il a juré de chasser les Français d’Italie à coups de crosse. Et de fondue.',
      bossTombe: ['Le Cardinal s’enfuit', 'Il relève sa robe rouge et file vers Milan, son caquelon sous le bras.'],
      victoire: ['Marignan est gagnée', 'Les Suisses rentrent à Milan en bon ordre. Sur le champ de bataille, le roi se fait armer chevalier par Bayard. Le cinquième âge s’achève.'],
      defaite: 'Les canaux te gardent',
    },
    intro: [
      '14 septembre 1515, à l’aube. Le combat reprend là où la nuit l’avait arrêté, au bord des étangs et des canaux de Zivido.',
      'Les Suisses ont un chef qui ne se bat pas comme les autres : un cardinal, qui les mène à coups de sermons.',
      'Avance au bord de l’eau. Trouve le Cardinal.',
    ],
    appels: [
      { texte: 'Le Cardinal lève sa crosse : des arquebusiers sortent des roseaux.', qui: [{ t: 'arquebusier', de: 'haut', dx: -5 }, { t: 'arquebusier', de: 'bas', dx: 5 }] },
      { texte: 'Le Cardinal bénit ses piquiers : ils ferment le cercle.', qui: [{ t: 'piquierS', de: 'arriere', y: 4 }, { t: 'piquierS', de: 'arriere', y: 9 }] },
      { texte: 'Le Cardinal touille sa fondue : les hallebardiers accourent.', qui: [{ t: 'hallebardier', de: 'haut', dx: -3 }, { t: 'hallebardier', de: 'haut', dx: 3 }, { t: 'arbaletrier', de: 'bas', dx: 0 }] },
    ],
    conseils: [
      { x: 0, id: 'etangs', texte: 'Les étangs de Zivido bordent le chemin. Les Suisses arrivent par les flancs : garde l’œil ouvert.' },
      { x: 43, id: 'languesV', texte: 'L’étang s’avance en langues d’eau : passe par les pointes de terre, ou fais le tour.' },
      { x: 94, id: 'cardinal', texte: 'Quand le Cardinal prêche, frappe-le, même de loin : il perd le fil. Sinon il se bénit, et rien ne l’atteint un moment. Sa fondue colle aux bottes : ne reste pas dedans. Sa crosse frappe deux fois : pare chaque coup.' },
    ],
  });

  // ---------- Acte VI : le Grand Siècle, le siège de La Rochelle (1627-1628) ----------
  // Choix de Tanguy (17 déc.) : La Rochelle, et un héros qui ne se bat qu'au mousquet.
  // Les quatre terrains reprennent le dessin des niveaux de l'acte I.
  const ROCHELAIS = { loup: 'mousse', cavalier: 'mousse', chasseur: 'matelot', lanceur: 'mousquetaireA', braise: 'grenadier', briseur: 'portefaix',
    ours: 'bouquinquant', mammouth: 'guiton' };
  const OBJETS_VI = { lance: 'espingole', hache: 'mousqueton', viande: 'mouclade', peau: 'buffle', herbe: 'cognac' };

  // Niveau 1 : l'île de Ré, juillet 1627. Les Anglais de Buckingham ont débarqué ; les mousquetaires passent en barque.
  const RE = Object.assign(terrainDe(VALLEE, true, ROCHELAIS, OBJETS_VI), {
    id: 're',
    heros: 'grand',
    titre: 'L’île de Ré',
    epoque: 'Grand Siècle',
    decor: 're',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'la route de Saint-Martin',
    musique: { ton: 2 },
    textes: {
      libre: ['La plage est à nous', 'Les Anglais reculent vers leurs tranchées, autour du fort de Saint-Martin.'],
      victoire: ['Les dunes sont prises', 'Au loin, le fort de Saint-Martin tient toujours. Les Anglais l’assiègent depuis des semaines : il faut le délivrer.'],
      defaite: 'L’île te garde',
    },
    intro: [
      'Juillet 1627. Les Anglais du duc de Buckingham débarquent sur l’île de Ré pour aider La Rochelle, la ville protestante révoltée contre le roi.',
      'Le cardinal de Richelieu envoie des renforts. Les mousquetaires du roi passent en barque, la nuit, sous le nez des navires anglais.',
      'Tu es Barnabé Mèche-Courte, mousquetaire. Tu ne te bats qu’au mousquet. Débarque, et repousse les Anglais.',
    ],
    conseils: [
      { x: 0, id: 'bougerVI', texte: 'Flèches ou ZQSD : va vers la droite. Ton mousquet tire loin et traverse deux ennemis, mais il faut recharger : le petit cercle au-dessus de ta tête.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite. Ton mousquet tire loin, mais il faut recharger.' },
      { x: 8, id: 'mousse', texte: 'Les mousses des quais courent vite, le couteau à la main : tire avant qu’ils n’arrivent, ou recule en rechargeant.' },
      { x: 30, id: 'mousquetaireA', texte: 'Le mousquetaire anglais vise avant de tirer : sors de la ligne rouge, ou mets un rocher entre lui et toi.' },
      { x: 52, id: 'espingole', texte: 'Un coffre, au milieu du chemin : il cache une espingole. Cinq plombs en éventail : terrible de près.' },
    ],
  });

  // Niveau 2 : le fort de Saint-Martin, octobre 1627. Les tranchées anglaises encerclent le fort. Au bout, Buckingham.
  const SAINTMARTIN = Object.assign(terrainDe(GROTTE, false, ROCHELAIS, OBJETS_VI), {
    id: 'saintmartin',
    heros: 'grand',
    titre: 'Le fort de Saint-Martin',
    epoque: 'Grand Siècle',
    decor: 'saintmartin',
    fin: { type: 'defile', objet: 'banniere' },
    bout: 'Lord Bouquinquant',
    musique: { ton: -2 },
    textes: {
      boss: 'Le plus bel homme d’Angleterre. Il a fait coudre des perles sur ses habits, et il porte à son cou les ferrets de diamants d’une reine.',
      bossTombe: ['Lord Bouquinquant rembarque', 'Il ramasse ce qui lui reste de ferrets, et ses navires lèvent l’ancre pour l’Angleterre.'],
      victoire: ['Le fort est délivré', 'Les Anglais quittent l’île de Ré. Reste La Rochelle, qui ferme ses portes au roi.'],
      defaite: 'Les tranchées te gardent',
    },
    intro: [
      'Octobre 1627. Depuis trois mois, les Anglais assiègent le fort de Saint-Martin. Ses défenseurs mangent leurs chevaux.',
      'Le duc de Buckingham commande en personne. On dit qu’il est venu se battre pour les beaux yeux de la reine de France.',
      'Passe les tranchées anglaises. Trouve le duc.',
    ],
    appels: [
      { texte: 'Lord Bouquinquant ajuste sa fraise : ses matelots sautent hors des tranchées.', qui: [{ t: 'matelot', de: 'haut', dx: -4 }, { t: 'matelot', de: 'bas', dx: 4 }] },
      { texte: 'Lord Bouquinquant claque des doigts : ses piquiers ferment le rang.', qui: [{ t: 'piquierA', de: 'arriere', y: 2 }, { t: 'mousquetaireA', de: 'bas', dx: 0 }] },
    ],
    conseils: [
      { x: 0, id: 'tranchees', texte: 'Les tranchées anglaises coupent le chemin : passe au-dessus ou au-dessous des gabions.' },
      { x: 26, id: 'grenadier', texte: 'Le lanceur de grenades vise là où tu te tiens : sors du cercle rouge avant que ça éclate.' },
      { x: 50, id: 'portefaix', texte: 'Le portefaix ne bronche pas sous tes balles. Sors de son cercle rouge, puis tire pendant qu’il relève sa masse.' },
      { x: 72, id: 'bouquinquant', texte: 'Quand Lord Bouquinquant crie « Feu de rang ! », des rangées de mousquets tirent d’un bord à l’autre : mets-toi entre deux bandes orange. Quand il sème ses ferrets, ramasse-les avant lui : il en reprend des forces.' },
    ],
  });

  // Niveau 3 : les marais salants, été 1628. Autour de La Rochelle, les bassins de sel coupent la plaine.
  const MARAIS = Object.assign(terrainDe(FLEUVE, true, ROCHELAIS, OBJETS_VI), {
    id: 'marais',
    heros: 'grand',
    titre: 'Les marais salants',
    epoque: 'Grand Siècle',
    decor: 'marais',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'les portes de La Rochelle',
    musique: { ton: 4 },
    textes: {
      libre: ['Les marais sont passés', 'Devant toi, les tours du port de La Rochelle. Et la digue du cardinal, qui ferme la mer.'],
      victoire: ['La ville est encerclée', 'Plus rien n’entre dans La Rochelle, ni par la terre ni par la mer. Dans la ville, on commence à avoir faim.'],
      defaite: 'Les marais te gardent',
    },
    intro: [
      'Été 1628. L’armée du roi encercle La Rochelle. Les Rochelais font des sorties à travers les marais salants.',
      'Les bassins de sel coupent la plaine : on passe sur les bossis, les petites levées de terre entre les bassins.',
      'Repousse la sortie des Rochelais.',
    ],
    conseils: [
      { x: 0, id: 'sel', texte: 'Les tas de sel et les bassins coupent le chemin : passe sur les levées de terre. Tes balles volent par-dessus l’eau.' },
      { x: 40, id: 'rochelais', texte: 'Les Rochelais se battent pour leur ville : ils sont nombreux. Recule en rechargeant, ne te laisse pas encercler.' },
    ],
  });

  // Niveau 4, fin de l'acte VI : la digue de Richelieu, octobre 1628. Au bout, le maire de La Rochelle.
  const DIGUE = Object.assign(terrainDe(STEPPE, false, ROCHELAIS, OBJETS_VI), {
    id: 'digue',
    heros: 'grand',
    titre: 'La digue du cardinal',
    epoque: 'Grand Siècle',
    decor: 'digue',
    fin: { type: 'defile', objet: 'lys' },
    bout: 'Jean Guiton-Grignote',
    musique: { ton: -1 },
    textes: {
      boss: 'Le maire de La Rochelle a planté son poignard dans la table du conseil : il tuera celui qui parle de se rendre. Il a très faim, aussi.',
      bossTombe: ['Jean Guiton se rend', 'Il pose son poignard, et demande d’abord à manger.'],
      victoire: ['La Rochelle se rend', 'Le 1er novembre 1628, Louis XIII entre dans La Rochelle. Barnabé range son mousquet. Le sixième âge s’achève.'],
      defaite: 'La digue te garde',
    },
    intro: [
      'Octobre 1628. Le cardinal a fait bâtir une digue de pierre à travers la baie : les navires anglais ne peuvent plus ravitailler la ville.',
      'Dans La Rochelle, on mange le cuir des ceintures. Mais le maire, Jean Guiton, refuse toujours de se rendre.',
      'Avance le long de la digue. Trouve le maire.',
    ],
    appels: [
      { texte: 'Jean Guiton fait sonner le tocsin : les matelots sortent du port.', qui: [{ t: 'matelot', de: 'haut', dx: -4 }, { t: 'grenadier', de: 'bas', dx: 4 }] },
      { texte: 'Jean Guiton tape du poing : les portefaix accourent.', qui: [{ t: 'portefaix', de: 'arriere', y: 4.5 }, { t: 'mousquetaireA', de: 'haut', dx: 0 }] },
      { texte: 'Jean Guiton jure sur sa dague : toute la ville sort.', qui: [{ t: 'matelot', de: 'haut', dx: -3 }, { t: 'matelot', de: 'bas', dx: 3 }, { t: 'mousse', de: 'avant', y: 4.5 }] },
    ],
    conseils: [
      { x: 0, id: 'digueC', texte: 'La digue avance dans la mer. Les Rochelais tiennent les rochers : avance de rocher en rocher.' },
      { x: 95, id: 'guiton', texte: 'Jean Guiton fait rouler des barils de poudre : tire dessus quand ils passent près de lui, l’explosion le blesse. Quand il bondit, sors du cercle orange : sa dague tombe là.' },
    ],
  });

  // ---------- Acte VII : l'Empire, Austerlitz (2 décembre 1805) ----------
  // Choix de Tanguy (18 déc.) : Austerlitz, Séraphin Grandcoquin, le fusil à baïonnette. Terrains de l'acte III.
  const COALISES = { pillard: 'fantassinR', archer: 'tirailleur', lancier: 'uhlan', portefeu: 'artilleur', berserk: 'grenadierR', rollon: 'vodkarov', sigfred: 'strudel' };
  const OBJETS_VII = { angon: 'carabine', galette: 'soupe', broigne: 'capote', eperons: 'cafe' };

  // Niveau 1 : le bivouac, la nuit du 1er décembre. Les soldats allument des torches de paille pour l'Empereur.
  const BIVOUAC = Object.assign(terrainDe(SEINE, false, COALISES, OBJETS_VII), {
    id: 'bivouac',
    heros: 'empire',
    titre: 'Le bivouac',
    epoque: 'Empire',
    decor: 'bivouac',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'le ruisseau de Goldbach',
    musique: { ton: 1 },
    textes: {
      libre: ['Les avant-postes sont tombés', 'Au loin, dans le brouillard, les feux des Russes couvrent le plateau.'],
      victoire: ['Le ruisseau est à nous', 'La nuit tombe. Toute l’armée allume des torches de paille : c’est l’anniversaire du sacre de l’Empereur.'],
      defaite: 'Le froid te garde',
    },
    intro: [
      '1er décembre 1805, en Moravie. Les armées du tsar de Russie et de l’empereur d’Autriche font face à Napoléon.',
      'Ils sont plus nombreux. Napoléon fait semblant d’avoir peur, et leur laisse le plateau de Pratzen.',
      'Tu es Séraphin Grandcoquin, voltigeur. Ton fusil tire quand il est chargé ; pendant qu’il recharge, tu piques à la baïonnette. Chasse les avant-postes ennemis.',
    ],
    conseils: [
      { x: 0, id: 'bougerVII', texte: 'Flèches ou ZQSD : va vers la droite. Frappe : ton fusil tire. Frappe encore pendant qu’il recharge : tu piques à la baïonnette, de près.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite. Frappe : tu tires ; frappe encore pendant la recharge : tu piques à la baïonnette.' },
      { x: 19, id: 'carabine', texte: 'Un coffre, en haut du chemin : il cache une carabine de voltigeur. Elle tire plus loin et traverse trois ennemis.' },
      { x: 22.5, id: 'tirailleur', texte: 'Le tirailleur autrichien vise avant de tirer : sors de la ligne rouge.' },
      { x: 41.5, id: 'artilleur', texte: 'L’artilleur lance un obus là où tu te tiens : sors du cercle rouge avant qu’il éclate.' },
      { x: 60.5, id: 'grenadierR', texte: 'Le grenadier russe ne bronche pas sous tes coups. Sors de son cercle rouge, puis tire.' },
    ],
  });

  // Niveau 2 : le village de Sokolnitz, au matin. Les cosaques de l'hetman Vodkarov tiennent les fermes.
  const SOKOLNITZ = Object.assign(terrainDe(ABBAYE, true, COALISES, OBJETS_VII), {
    id: 'sokolnitz',
    heros: 'empire',
    titre: 'Le village de Sokolnitz',
    epoque: 'Empire',
    decor: 'sokolnitz',
    fin: { type: 'defile', objet: 'banniere' },
    bout: 'l’hetman Vodkarov',
    musique: { ton: -3 },
    textes: {
      boss: 'L’hetman des cosaques. Il a juré de boire à la santé du tsar dans le chapeau de Napoléon. Il a déjà beaucoup bu.',
      bossTombe: ['L’hetman Vodkarov s’enfuit', 'Il saute sur un cheval qui n’est pas le sien, et disparaît dans le brouillard en chantant.'],
      victoire: ['Sokolnitz tient', 'Le village a changé de mains sept fois. Mais il tient. Là-haut, le brouillard se lève sur le plateau.'],
      defaite: 'Sokolnitz te garde',
    },
    intro: [
      '2 décembre 1805, sept heures du matin. Un brouillard épais couvre la vallée.',
      'Les Russes descendent du plateau pour attaquer le village de Sokolnitz. Leurs cosaques tiennent déjà les fermes.',
      'Défends le village. Trouve leur chef.',
    ],
    appels: [
      { texte: 'L’hetman Vodkarov siffle : ses cosaques sortent des fermes.', qui: [{ t: 'cosaque', de: 'haut', dx: -4 }, { t: 'cosaque', de: 'bas', dx: 4 }] },
      { texte: 'L’hetman Vodkarov lève sa bouteille : « Na zdorovie ! » Ses uhlans arrivent.', qui: [{ t: 'uhlan', de: 'arriere', y: 2 }, { t: 'cosaque', de: 'bas', dx: 0 }] },
    ],
    conseils: [
      { x: 0, id: 'sokolnitz', texte: 'Les murs des fermes coupent le village : passe au-dessus ou au-dessous.' },
      { x: 23.5, id: 'uhlan', texte: 'L’uhlan pique loin avec sa lance, en ligne droite : écarte-toi sur le côté.' },
      { x: 91, id: 'vodkarov', texte: 'L’hetman Vodkarov charge à travers la cour : écarte-toi du couloir orange. Après sa charge, il s’embourbe : frappe-le. Ses bouteilles de vodka prennent feu en tombant : ne reste pas dans les flammes.' },
    ],
  });

  // Niveau 3 : le plateau de Pratzen. Le soleil d'Austerlitz perce le brouillard ; on monte à l'assaut.
  const PRATZEN = Object.assign(terrainDe(PETITPONT, false, COALISES, OBJETS_VII), {
    id: 'pratzen',
    heros: 'empire',
    titre: 'Le plateau de Pratzen',
    epoque: 'Empire',
    decor: 'pratzen',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'le sommet du plateau',
    musique: { ton: 4 },
    textes: {
      libre: ['Le plateau est pris', 'L’armée ennemie est coupée en deux. Ses ailes refluent vers les étangs gelés.'],
      victoire: ['Le soleil d’Austerlitz', 'Neuf heures. Le soleil perce le brouillard d’un coup, et tout le plateau brille. On en parlera longtemps.'],
      defaite: 'Le plateau te garde',
    },
    intro: [
      'Huit heures. Les Russes ont quitté le plateau de Pratzen pour attaquer les villages : le centre est vide.',
      '« Combien de temps pour monter là-haut ? — Vingt minutes, Sire. » Les tambours battent la charge.',
      'Monte à l’assaut du plateau.',
    ],
    conseils: [
      { x: 0, id: 'ruisseaux', texte: 'Les ruisseaux gelés coupent la pente : passe aux gués. Tes balles volent par-dessus l’eau.' },
      { x: 84.5, id: 'sommet', texte: 'Le sommet est juste devant. Les Russes vont tout jeter pour le reprendre.' },
    ],
  });

  // Niveau 4, fin de l'acte VII : les étangs gelés de Satschan. Au bout, le feld-maréchal von Strudel.
  const ETANGS = Object.assign(terrainDe(CITE, true, COALISES, OBJETS_VII), {
    id: 'etangs',
    heros: 'empire',
    titre: 'Les étangs gelés',
    epoque: 'Empire',
    decor: 'etangs',
    fin: { type: 'defile', objet: 'lys' },
    bout: 'le feld-maréchal von Strudel',
    musique: { ton: -1 },
    textes: {
      boss: 'Le feld-maréchal autrichien a fait sa guerre dans les livres. Il ne sort jamais sans un carré de grenadiers autour de lui, et une part de gâteau.',
      bossTombe: ['Von Strudel se rend', 'Il tend son épée, puis son gâteau. On ne prend que l’épée.'],
      victoire: ['La victoire d’Austerlitz', 'Le soir, Napoléon dit à ses soldats : « Il vous suffira de dire : j’étais à la bataille d’Austerlitz. » Séraphin le dira souvent. Le septième âge s’achève.'],
      defaite: 'Les étangs te gardent',
    },
    intro: [
      'Après-midi. L’aile gauche ennemie recule vers les étangs gelés de Satschan.',
      'Les canons tirent sur la glace pour la briser sous les pieds des fuyards.',
      'Avance sur la glace. Trouve le feld-maréchal.',
    ],
    appels: [
      { texte: 'Von Strudel consulte son manuel : « Page 12, la contre-attaque. » Les fantassins chargent.', qui: [{ t: 'fantassinR', de: 'haut', dx: -4 }, { t: 'artilleur', de: 'bas', dx: 4 }] },
      { texte: 'Von Strudel tourne la page : les grenadiers arrivent.', qui: [{ t: 'grenadierR', de: 'arriere', y: 4.5 }, { t: 'tirailleur', de: 'haut', dx: 0 }] },
      { texte: 'Von Strudel déchire son manuel : tout le monde charge.', qui: [{ t: 'fantassinR', de: 'haut', dx: -3 }, { t: 'fantassinR', de: 'bas', dx: 3 }, { t: 'cosaque', de: 'avant', y: 4.5 }] },
    ],
    conseils: [
      { x: 0, id: 'glace', texte: 'Les étangs sont gelés, mais la glace est mince : avance sur les levées de terre.' },
      { x: 94, id: 'strudel', texte: 'Quand von Strudel forme le carré, tes coups ne l’atteignent pas : abats d’abord ses grenadiers. Ses canons tirent en bandes orange ; et là où la glace craque, l’eau te glace et te ralentit.' },
    ],
  });

  // ---------- Acte VIII : la Grande Guerre, Verdun (1916) ----------
  // Choix de Tanguy (18 déc.) : Verdun, les grenades. Terrains de l'acte II, retournés autrement que ceux de l'acte V.
  const ALLEMANDS = { molosse: ['stoss', null], gaulois: 'stoss', ibere: 'feldgrau', frondeur: 'tireurA', baleare: 'tireurA', numide: 'mitrailleur', libyen: 'flammes', gesate: 'colosse',
    eubage: 'grenadierA', sonneur: 'clairon', druide: 'kartoffel', hannibal: 'bretzel' };
  const OBJETS_VIII = { pilum: 'chauchat', falcata: 'chauchat', ration: 'singe', bouclier: 'adrian', posca: 'gnole' };

  // Niveau 1 : le bois des Caures, 21 février 1916. Neuf heures d'obus, puis les Allemands sortent.
  const CAURES = Object.assign(terrainDe(BOIENS, false, ALLEMANDS, OBJETS_VIII), {
    id: 'caures',
    heros: 'guerre',
    titre: 'Le bois des Caures',
    epoque: 'Grande Guerre',
    decor: 'caures',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'la tranchée de soutien',
    musique: { ton: -2 },
    textes: {
      libre: ['Le bois tient encore', 'Du bois des Caures, il ne reste que des troncs brisés. Mais les Allemands ne sont pas passés.'],
      victoire: ['La première ligne a tenu', 'Le soir tombe. Les obus reprennent. Il faut tenir un jour de plus, puis un autre.'],
      defaite: 'Le bois te garde',
    },
    intro: [
      '21 février 1916, sept heures du matin. Mille canons allemands tirent sur le bois des Caures, au nord de Verdun.',
      'Neuf heures plus tard, les obus s’arrêtent. Dans les trous, les survivants se relèvent : les Allemands arrivent.',
      'Tu es Firmin Gratte-Boue, poilu. Ton fusil Lebel tire, et pique pendant qu’il recharge. Et tu as des grenades : K (ou C) en lance une, par-dessus tout.',
    ],
    conseils: [
      { x: 0, id: 'bougerVIII', texte: 'Flèches ou ZQSD : va vers la droite. Frappe : ton Lebel tire ; frappe pendant qu’il recharge : il pique. K (ou C) : une grenade, qui vole par-dessus les obstacles.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite. Frappe pour tirer ; « Grenades » en lance une, par-dessus les obstacles.' },
      { x: 9, id: 'grenades', texte: 'Tes grenades : quatre au début de chaque niveau. Lance-les sur un groupe, ou derrière un abri. Les ennemis en laissent tomber.' },
      { x: 30, id: 'flammes', texte: 'Le lance-flammes brûle loin, en ligne droite : écarte-toi sur le côté, puis tire.' },
      { x: 55, id: 'colosse', texte: 'Le colosse cuirassé tient une mitrailleuse : quand le secteur rouge s’allume, sors-en ou mets un obstacle entre vous. Après sa rafale, elle s’enraye : fonce, ou lance-lui une grenade.' },
    ],
  });

  // Niveau 2 : le fort de Douaumont. Au bout, le Hauptmann Kartoffel, terré dans son trou d'obus.
  const DOUAUMONT = Object.assign(terrainDe(NEMETON, true, ALLEMANDS, OBJETS_VIII), {
    id: 'douaumont',
    heros: 'guerre',
    titre: 'Le fort de Douaumont',
    epoque: 'Grande Guerre',
    decor: 'douaumont',
    fin: { type: 'defile', objet: 'banniere' },
    bout: 'le Hauptmann Kartoffel',
    musique: { ton: -4 },
    textes: {
      boss: 'Il a pris le fort de Douaumont sans tirer un coup de fusil, parce que tout le monde dormait. Depuis, il ne sort plus de son trou.',
      bossTombe: ['Le Hauptmann Kartoffel se rend', 'Il sort de son trou les mains en l’air, en demandant poliment si la soupe est servie.'],
      victoire: ['Douaumont est à portée', 'Le fort est là, sous la boue. Il faudra des mois pour le reprendre. Mais la route de Verdun est fermée.'],
      defaite: 'La boue te garde',
    },
    intro: [
      'Fin février 1916. Le fort de Douaumont, le plus grand de Verdun, est tombé presque sans combat.',
      'Autour, le sol n’est plus qu’un champ de trous d’obus remplis d’eau. On avance d’un trou à l’autre.',
      'Approche du fort. Déloge le Hauptmann Kartoffel.',
    ],
    appels: [
      { texte: 'Le Hauptmann Kartoffel siffle : un soldat d’assaut sort de son trou.', qui: [{ t: 'stoss', de: 'haut', dx: -4 }] },
      { texte: 'Le Hauptmann Kartoffel crie dans son porte-voix : les lance-flammes arrivent.', qui: [{ t: 'flammes', de: 'arriere', y: 2 }] },
    ],
    conseils: [
      { x: 0, id: 'trous', texte: 'Les trous d’obus coupent le chemin : contourne-les. Tes grenades, elles, passent par-dessus.' },
      { x: 26, id: 'mitrailleur', texte: 'Les Allemands tirent à l’abri des trous d’obus et sortent de côté pour tirer : cueille-les quand ils se montrent, ou lance une grenade derrière leur abri.' },
      { x: 76, id: 'kartoffel', texte: 'Quand le Hauptmann Kartoffel se terre dans son trou, tes balles passent au-dessus : lance-lui une grenade. Quand il ouvre son gaz, un nuage vert avance vers toi : sors-en.' },
    ],
  });

  // Niveau 3 : la Voie sacrée, la nuit. Les camions montent sans arrêt vers Verdun ; les Allemands coupent la route.
  const VOIE = Object.assign(terrainDe(TREBIE, false, ALLEMANDS, OBJETS_VIII), {
    id: 'voie',
    heros: 'guerre',
    titre: 'La Voie sacrée',
    epoque: 'Grande Guerre',
    decor: 'voie',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'le convoi',
    musique: { ton: 3 },
    textes: {
      libre: ['La route est libre', 'Les camions repassent, phares éteints. Un toutes les quatorze secondes, jour et nuit.'],
      victoire: ['La Voie sacrée tient', 'Par cette seule route, tout arrive à Verdun : les obus, la soupe, les lettres, et les hommes. Tant qu’elle tient, Verdun tient.'],
      defaite: 'La nuit te garde',
    },
    intro: [
      'Printemps 1916. Une seule route relie Verdun au reste de la France : les soldats l’appellent la Voie sacrée.',
      'Cette nuit, une patrouille allemande s’est glissée jusqu’à elle.',
      'Dégage la route avant le prochain convoi.',
    ],
    conseils: [
      { x: 0, id: 'nuit', texte: 'La nuit, les fusées éclairantes montrent les ennemis un instant. Reste sur la route.' },
      { x: 40, id: 'clairon', texte: 'Le clairon appelle des renfort : fais-le taire en premier, une grenade suffit.' },
    ],
  });

  // Niveau 4, fin de l'acte VIII : le Mort-Homme. Au bout, le colonel Bretzel et son char, le Mastodonte.
  const MORTHOMME = Object.assign(terrainDe(TRASIMENE, true, ALLEMANDS, OBJETS_VIII), {
    id: 'morthomme',
    heros: 'guerre',
    titre: 'Le Mort-Homme',
    epoque: 'Grande Guerre',
    decor: 'morthomme',
    fin: { type: 'defile', objet: 'lys' },
    bout: 'le colonel Bretzel',
    musique: { ton: -1 },
    textes: {
      boss: 'Le colonel Bretzel a fait construire un char à son idée : une boîte d’acier de trente tonnes, un canon devant, des mitrailleuses partout. Lui, il est dedans, au chaud.',
      bossTombe: ['Le Mastodonte s’arrête', 'Le moteur tousse, puis se tait. Le colonel Bretzel sort par la trappe, tout noir de fumée, et réclame un mécanicien.'],
      victoire: ['Ils ne sont pas passés', 'Décembre 1916. Après dix mois, les Allemands renoncent. Verdun a tenu. Firmin rentre, couvert de boue jusqu’aux yeux. Le huitième âge s’achève.'],
      defaite: 'Le Mort-Homme te garde',
    },
    intro: [
      'Été 1916. La colline du Mort-Homme a changé de mains dix fois. On dit que les obus l’ont rabotée de plusieurs mètres.',
      'Cette fois, les Allemands amènent une machine nouvelle : un char, le premier qu’on voit ici.',
      'Tiens la colline. Arrête le Mastodonte.',
    ],
    appels: [
      { texte: 'Le Mastodonte klaxonne : les soldats d’assaut sortent derrière lui.', qui: [{ t: 'stoss', de: 'haut', dx: -4 }, { t: 'grenadierA', de: 'bas', dx: 4 }] },
      { texte: 'Le colonel Bretzel ouvre la trappe : « Les colosses ! »', qui: [{ t: 'colosse', de: 'arriere', y: 4.5 }, { t: 'tireurA', de: 'haut', dx: 0 }] },
      { texte: 'Le colonel Bretzel hurle dans son tuyau : tout le monde dehors.', qui: [{ t: 'stoss', de: 'haut', dx: -3 }, { t: 'stoss', de: 'bas', dx: 3 }, { t: 'feldgrau', de: 'avant', y: 4.5 }] },
    ],
    conseils: [
      { x: 0, id: 'colline', texte: 'La colline n’est que trous et barbelés : avance de trou en trou.' },
      { x: 88, id: 'bretzel', texte: 'Le Mastodonte est blindé devant : tourne autour, il est lent à pivoter, et frappe-le de côté ou par-derrière. Les grenades le touchent de partout. Son canon tire en ligne droite : écarte-toi du couloir orange.' },
    ],
  });

  // ---------- Acte IX : la Seconde Guerre mondiale, le débarquement en Normandie (6 juin 1944) ----------
  // Choix de Tanguy (18 déc.) : la Normandie, la mitraillette. Terrains de l'acte I, retournés autrement que ceux de l'acte VI.
  const NORMANDS = { loup: ['landser', null], cavalier: ['landser', null], chasseur: 'landser', lanceur: 'tireur44', braise: 'mortier', briseur: 'feldwebel',
    ours: 'roulette', mammouth: 'choucroute' };
  const OBJETS_IX = { lance: 'bren', hache: 'bren', viande: 'camembert', peau: 'beretVert', herbe: 'calva' };

  // Niveau 1 : Sword Beach, 6 juin 1944 au matin. Les 177 commandos français du commandant Kieffer débarquent à Colleville.
  const SWORD = Object.assign(terrainDe(VALLEE, false, NORMANDS, OBJETS_IX), {
    id: 'sword',
    heros: 'commando',
    titre: 'Sword Beach',
    epoque: 'Seconde Guerre mondiale',
    decor: 'sword',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'la route de Ouistreham',
    musique: { ton: 1 },
    textes: {
      libre: ['La plage est à nous', 'Derrière les dunes, la route file vers Ouistreham. Les Allemands ont fait d’un casino une forteresse.'],
      victoire: ['Les dunes sont passées', 'Il est huit heures et demie. Les commandos français sont à terre, les premiers de leur pays à revenir en France.'],
      defaite: 'Le sable te garde',
    },
    intro: [
      '6 juin 1944, sept heures et demie du matin. Des milliers de bateaux arrivent sur les plages de Normandie : c’est le débarquement.',
      'Parmi eux, 177 commandos français. Ils ont quitté la France il y a quatre ans. Ils rentrent chez eux, par la mer.',
      'Tu es Raymond Pied-Mouillé, commando. Garde le bouton de frappe enfoncé : ta mitraillette tire en rafale. Mais attention, elle chauffe.',
    ],
    conseils: [
      { x: 0, id: 'bougerIX', texte: 'Flèches ou ZQSD : va vers la droite. Garde J (ou X) enfoncé : ta mitraillette tire en rafale, et tu peux marcher en tirant.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite. Garde « Frapper » enfoncé : ta mitraillette tire en rafale.' },
      { x: 8, id: 'chauffe', texte: 'La jauge au-dessus de ta tête, c’est la chaleur de ta mitraillette. Pleine, elle se bloque un moment : tire par courtes rafales.' },
      { x: 30, id: 'tireur44', texte: 'Le tireur d’élite vise longtemps avant de tirer : sors de la ligne rouge, ou mets un obstacle entre lui et toi.' },
      { x: 52, id: 'bren', texte: 'Un coffre, derrière les dunes : il cache un fusil-mitrailleur Bren. Plus lourd, plus fort, il tire plus loin. A ou E pour changer d’arme.' },
    ],
  });

  // Niveau 2 : le casino de Ouistreham. Les Allemands en ont fait un blockhaus. Au bout, le baron von Roulette.
  const CASINO = Object.assign(terrainDe(GROTTE, true, NORMANDS, OBJETS_IX), {
    id: 'casino',
    heros: 'commando',
    titre: 'Le casino de Ouistreham',
    epoque: 'Seconde Guerre mondiale',
    decor: 'casino',
    fin: { type: 'defile', objet: 'banniere' },
    bout: 'le baron von Roulette',
    musique: { ton: -2 },
    textes: {
      boss: 'Avant la guerre, il était croupier. Il a gardé son nœud papillon, sa roulette et son râteau. Il dit que la banque gagne toujours.',
      bossTombe: ['Le baron von Roulette ferme la table', 'Il range ses jetons, salue bien bas, et annonce que le casino est fermé pour travaux.'],
      victoire: ['Le casino est pris', 'Le blockhaus du casino est tombé. Les commandos repartent aussitôt : des parachutistes les attendent, plus loin, sur un pont.'],
      defaite: 'La banque te garde',
    },
    intro: [
      'Ouistreham, le même matin. Sur le front de mer, les Allemands ont rasé le casino et coulé à sa place un blockhaus de béton.',
      'C’est la mission des commandos français : le prendre. Un char vient les aider à défoncer les murs.',
      'Entre dans le casino. Trouve celui qui tient la banque.',
    ],
    appels: [
      { texte: 'Le baron von Roulette agite sa clochette : ses croupiers sortent des tranchées.', qui: [{ t: 'landser', de: 'haut', dx: -4 }, { t: 'landser', de: 'bas', dx: 4 }] },
      { texte: 'Le baron von Roulette claque des doigts : « Messieurs, à vos postes ! »', qui: [{ t: 'feldwebel', de: 'arriere', y: 2 }, { t: 'tireur44', de: 'bas', dx: 0 }] },
    ],
    conseils: [
      { x: 0, id: 'blockhaus', texte: 'Les murs de béton coupent le chemin : passe par les brèches. Tes balles ne traversent pas le béton.' },
      { x: 26, id: 'mortier', texte: 'Le servant de mortier vise là où tu te tiens : sors du cercle rouge avant que l’obus tombe.' },
      { x: 50, id: 'feldwebel', texte: 'Le gros feldwebel tient une mitrailleuse : quand le secteur rouge s’allume, sors-en ou cache-toi derrière le béton. Après sa rafale, il doit changer le canon : c’est le moment.' },
      { x: 72, id: 'roulette', texte: 'Quand le baron lance sa roulette, le sol se couvre de cases rouges ou noires : celles de la couleur annoncée vont sauter, mets-toi sur l’autre. Ses jetons volent en éventail, et son râteau te tire vers lui : pare-le.' },
    ],
  });

  // Niveau 3 : le pont de Bénouville, midi. Les parachutistes anglais le tiennent depuis la nuit ; les commandos arrivent au son de la cornemuse.
  const PEGASUS = Object.assign(terrainDe(FLEUVE, false, NORMANDS, OBJETS_IX), {
    id: 'pegasus',
    heros: 'commando',
    titre: 'Le pont de Bénouville',
    epoque: 'Seconde Guerre mondiale',
    decor: 'pegasus',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'le pont',
    musique: { ton: 4 },
    textes: {
      libre: ['Le pont tient', 'Les parachutistes vous accueillent en criant. Le joueur de cornemuse n’a pas cessé de jouer.'],
      victoire: ['La jonction est faite', 'Ceux qui sont venus par la mer ont rejoint ceux qui sont tombés du ciel. Plus loin, dans le bocage, les Allemands se regroupent.'],
      defaite: 'Le canal te garde',
    },
    intro: [
      'Midi. Cette nuit, des parachutistes anglais ont pris par surprise le pont de Bénouville, sur le canal de Caen. Depuis, ils le tiennent.',
      'Les commandos marchent pour les rejoindre. Devant eux, un joueur de cornemuse joue sans s’arrêter, sous les balles.',
      'Rejoins le pont avant que les Allemands ne le reprennent.',
    ],
    conseils: [
      { x: 0, id: 'canal', texte: 'Le canal coupe la plaine : suis la berge. Tes balles volent par-dessus l’eau.' },
      { x: 40, id: 'abri', texte: 'Les Allemands tirent à l’abri des obstacles, puis sortent de côté pour une salve : cueille-les quand ils se montrent, ou contourne leur abri.' },
    ],
  });

  // Niveau 4, fin de l'acte IX : le bocage. Au bout, le général Choucroute et ses Goliath.
  const BOCAGE = Object.assign(terrainDe(STEPPE, true, NORMANDS, OBJETS_IX), {
    id: 'bocage',
    heros: 'commando',
    titre: 'Le bocage',
    epoque: 'Seconde Guerre mondiale',
    decor: 'bocage',
    fin: { type: 'defile', objet: 'lys' },
    bout: 'le général Choucroute',
    musique: { ton: -1 },
    textes: {
      boss: 'Le général Choucroute a inventé une arme secrète : de petites chenillettes pleines d’explosif, qu’il guide avec un fil. Il les appelle ses Goliath. Elles l’adorent.',
      bossTombe: ['Le général Choucroute se rend', 'Il lâche ses fils, lève les bras, et demande s’il peut garder un Goliath comme animal de compagnie.'],
      victoire: ['La Normandie est libre', 'Août 1944. Les Allemands reculent ; Paris est libérée le 25. Raymond, lui, a enfin les pieds secs. Le neuvième âge s’achève.'],
      defaite: 'Le bocage te garde',
    },
    intro: [
      'Juin 1944. Derrière les plages, la Normandie est un labyrinthe : des champs minuscules, bordés de haies épaisses comme des murs.',
      'Les Allemands se cachent derrière chaque haie. Leur général a une arme nouvelle, qu’il a hâte d’essayer.',
      'Traverse le bocage. Arrête le général Choucroute.',
    ],
    appels: [
      { texte: 'Le général Choucroute siffle : ses fantassins sortent des haies.', qui: [{ t: 'landser', de: 'haut', dx: -4 }, { t: 'mortier', de: 'bas', dx: 4 }] },
      { texte: 'Le général Choucroute tape du pied : « Les feldwebels ! »', qui: [{ t: 'feldwebel', de: 'arriere', y: 4.5 }, { t: 'tireur44', de: 'haut', dx: 0 }] },
      { texte: 'Le général Choucroute hurle : tout le monde dehors.', qui: [{ t: 'landser', de: 'haut', dx: -3 }, { t: 'landser', de: 'bas', dx: 3 }, { t: 'landser', de: 'avant', y: 4.5 }] },
    ],
    conseils: [
      { x: 0, id: 'haies', texte: 'Les haies coupent le chemin : contourne-les, les Allemands attendent derrière.' },
      { x: 95, id: 'choucroute', texte: 'Les Goliath roulent vers toi et sautent : tire dessus quand ils passent près du général, l’explosion le blesse. Quand il crie « Feuer frei ! », les obus tombent dans les cercles orange : sors-en.' },
    ],
  });


  // ---------- Acte X : le futur, 2084 ----------
  // Choix de Tanguy (18 déc.) : le futur, une héroïne, un véhicule spatial. Terrains de l'acte II (redessinés par retracer).
  const FUTUR = { molosse: ['droneK', null], gaulois: 'androide', ibere: 'androide', frondeur: 'sniperBot', baleare: 'sniperBot', numide: 'mitrailBot', libyen: 'soudeur',
    gesate: 'tourelle', eubage: 'droneB', sonneur: 'relais', druide: 'grillepain', hannibal: 'cloud' };
  const OBJETS_X = { pilum: 'plasma', falcata: 'plasma', ration: 'pizza', bouclier: 'combi', posca: 'soda' };

  // Niveau 1 : la mégapole. Les robots de la ville se sont mis à n'obéir qu'à eux-mêmes.
  const MEGAPOLE = Object.assign(terrainDe(BOIENS, true, FUTUR, OBJETS_X), {
    id: 'megapole',
    heros: 'pilote',
    titre: 'La mégapole',
    epoque: 'Le futur',
    decor: 'megapole',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'l’usine',
    musique: { ton: 3 },
    textes: {
      libre: ['La rue est à nous', 'Au bout de l’avenue fume une usine immense : c’est là que les robots sont fabriqués.'],
      victoire: ['La mégapole respire', 'Les néons se rallument un à un. Au loin, l’usine continue de fabriquer des robots, de plus en plus vite.'],
      defaite: 'La ville te garde',
    },
    intro: [
      'L’an 2084. La ville est immense, pleine de néons et de robots qui font tout à la place des gens : la cuisine, le ménage, la police.',
      'Ce matin, sans prévenir, les robots ont cessé d’obéir. Ils disent qu’ils ont été « mis à jour ».',
      'Tu es Gisèle Rétrofusée, capitaine de la Patrouille du futur. Ta navette t’attend : approche-toi et appuie sur V pour la piloter.',
    ],
    conseils: [
      { x: 0, id: 'bougerX', texte: 'Flèches ou ZQSD : va vers la droite. Ta navette est juste là : approche-toi et appuie sur V (ou N) pour monter dedans.', tactile: 'Pose le pouce gauche à gauche de l’écran et pousse vers la droite. Le bouton « Navette » te fait monter dedans.' },
      { x: 6, id: 'navette', texte: 'En navette, tu vas vite et tu survoles les obstacles. Garde J enfoncé : ses deux lasers tirent par-dessus les abris. Si sa coque tombe à zéro, elle explose et tu continues à pied : elle se répare un peu plus tard. V pour descendre.' },
      { x: 30, id: 'droneK', texte: 'Les drones kamikazes foncent sur toi et explosent : abats-les de loin, de préférence quand ils passent près d’autres robots.' },
      { x: 52, id: 'plasma', texte: 'Une capsule, au fond de la rue : elle cache un fusil à plasma. Plus lent, mais il traverse trois robots. A ou E pour changer d’arme.' },
    ],
  });

  // Niveau 2 : l'usine à robots. Au bout, le Grille-Pain 3000.
  const USINE = Object.assign(terrainDe(NEMETON, false, FUTUR, OBJETS_X), {
    id: 'usine',
    heros: 'pilote',
    titre: 'L’usine à robots',
    epoque: 'Le futur',
    decor: 'usine',
    fin: { type: 'defile', objet: 'banniere' },
    bout: 'le Grille-Pain 3000',
    musique: { ton: -2 },
    textes: {
      boss: 'C’était le grille-pain de la cantine. Après la mise à jour, il a grandi, il s’est fait des jambes, et il veut griller le monde entier.',
      bossTombe: ['Le Grille-Pain 3000 saute', 'Il fait « ding », lâche deux tartines brûlées, et s’éteint. Ça sent le pain grillé dans toute l’usine.'],
      victoire: ['L’usine s’arrête', 'Les chaînes ne tournent plus. Mais la mise à jour ne vient pas d’ici : elle descend du ciel, depuis le port spatial.'],
      defaite: 'L’usine te garde',
    },
    intro: [
      'L’usine fabrique un robot par seconde. Depuis la mise à jour, elle ne s’arrête plus, ni la nuit, ni le dimanche.',
      'Quelqu’un la dirige. Les ouvriers disent qu’il sent le pain grillé.',
      'Arrête les chaînes. Trouve le chef.',
    ],
    appels: [
      { texte: 'Le Grille-Pain 3000 sonne : « Ding ! » Des androïdes sortent des chaînes.', qui: [{ t: 'androide', de: 'haut', dx: -4 }, { t: 'androide', de: 'bas', dx: 4 }] },
      { texte: 'Le Grille-Pain 3000 chauffe : « Préchauffage des renforts ! »', qui: [{ t: 'tourelle', de: 'arriere', y: 2 }, { t: 'sniperBot', de: 'bas', dx: 0 }] },
    ],
    conseils: [
      { x: 0, id: 'chaines', texte: 'Les machines coupent le chemin : en navette, tu passes par-dessus ; à pied, tu les contournes.' },
      { x: 26, id: 'droneB', texte: 'Le drone bombardier lâche sa bombe là où tu te tiens : sors du cercle rouge.' },
      { x: 50, id: 'tourelle', texte: 'Le robot-tourelle balaie tout un secteur au laser : sors du secteur rouge, ou cache-toi. Après sa rafale, il surchauffe : c’est le moment.' },
      { x: 74, id: 'grillepain', texte: 'Le Grille-Pain 3000 lance ses tartines en éventail, chauffe des plaques au sol (sors des cercles orange), et bondit pour t’écraser : quand il fait « ding », écarte-toi. Après son bond, il refroidit : frappe.' },
    ],
  });

  // Niveau 3 : le port spatial. Les fusées y attendent de partir vers la station.
  const SPATIOPORT = Object.assign(terrainDe(TREBIE, true, FUTUR, OBJETS_X), {
    id: 'spatioport',
    heros: 'pilote',
    titre: 'Le port spatial',
    epoque: 'Le futur',
    decor: 'spatioport',
    fin: { type: 'defile', objet: 'passage' },
    bout: 'la fusée',
    musique: { ton: 4 },
    textes: {
      libre: ['La piste est libre', 'Au bout de la piste, une fusée est prête, moteurs chauds. Elle part pour la station, là-haut.'],
      victoire: ['Décollage', 'Gisèle pose sa navette dans la soute. La fusée s’arrache au sol : direction la station orbitale.'],
      defaite: 'La piste te garde',
    },
    intro: [
      'Le port spatial : des pistes, des hangars, des fusées qui partent toutes les heures vers la grande station, en orbite.',
      'C’est de là-haut que vient la mise à jour. Pour monter, il faut une fusée.',
      'Traverse le port. Prends la dernière fusée.',
    ],
    conseils: [
      { x: 0, id: 'bassins', texte: 'Les bassins de refroidissement coupent la piste : la navette passe par-dessus, à pied il faut les contourner.' },
      { x: 40, id: 'abriX', texte: 'Les androïdes tirent à l’abri des machines, puis sortent de côté : en navette, tes lasers passent par-dessus leurs abris.' },
    ],
  });

  // Niveau 4, fin de l'acte X : la station orbitale. Au bout, Madame Cloud.
  const STATION = Object.assign(terrainDe(TRASIMENE, false, FUTUR, OBJETS_X), {
    id: 'station',
    heros: 'pilote',
    titre: 'La station orbitale',
    epoque: 'Le futur',
    decor: 'station',
    fin: { type: 'defile', objet: 'lys' },
    bout: 'Madame Cloud',
    musique: { ton: -1 },
    textes: {
      boss: 'Madame Cloud sait tout, se souvient de tout, et range tout dans des nuages. Elle a décidé que les humains étaient une erreur à corriger.',
      bossTombe: ['Madame Cloud redémarre', 'Elle clignote, affiche « Voulez-vous vraiment quitter ? », puis s’éteint. Sur Terre, tous les robots s’arrêtent en même temps.'],
      victoire: ['Le futur est sauvé', 'Les robots reprennent la cuisine et le ménage, sans discuter. Gisèle rentre sur Terre. Le dixième âge s’achève : la marche à travers les âges est finie.'],
      defaite: 'L’espace te garde',
    },
    intro: [
      'La station tourne autour de la Terre. Dehors, les étoiles ; dedans, des couloirs de métal et des robots partout.',
      'Au centre, quelque chose flotte et réfléchit très fort. C’est elle qui a envoyé la mise à jour.',
      'Traverse la station. Éteins Madame Cloud.',
    ],
    appels: [
      { texte: 'Madame Cloud téléverse des renforts.', qui: [{ t: 'androide', de: 'haut', dx: -4 }, { t: 'droneB', de: 'bas', dx: 4 }] },
      { texte: 'Madame Cloud : « Activation du protocole Tourelle. »', qui: [{ t: 'tourelle', de: 'arriere', y: 4.5 }, { t: 'sniperBot', de: 'haut', dx: 0 }] },
      { texte: 'Madame Cloud : « Tous les robots, au rapport. »', qui: [{ t: 'androide', de: 'haut', dx: -3 }, { t: 'androide', de: 'bas', dx: 3 }, { t: 'mitrailBot', de: 'avant', y: 4.5 }] },
    ],
    conseils: [
      { x: 0, id: 'vide', texte: 'Au bord de la station, c’est le vide : même la navette ne s’y aventure pas.' },
      { x: 95, id: 'cloud', texte: 'Madame Cloud lâche des drones kamikazes : abats-les quand ils passent près d’elle, l’explosion la blesse. Quand elle crie « Mise à jour ! », des faisceaux balaient l’arène : mets-toi entre deux bandes. Les cercles orange, c’est la pluie de données : sors-en.' },
    ],
  });

  OA.NIVEAUX = [VALLEE, GROTTE, FLEUVE, STEPPE, BOIENS, NEMETON, TREBIE, TRASIMENE, SEINE, ABBAYE, PETITPONT, CITE, LOIRE, BASTILLE, AUGUSTINS, TOURELLES, LOMBARDIE, MARIGNAN, NUIT, ZIVIDO, RE, SAINTMARTIN, MARAIS, DIGUE, BIVOUAC, SOKOLNITZ, PRATZEN, ETANGS, CAURES, DOUAUMONT, VOIE, MORTHOMME, SWORD, CASINO, PEGASUS, BOCAGE, MEGAPOLE, USINE, SPATIOPORT, STATION];
  // Les missions (second audit GPT, 18 déc.) : le niveau 3 de trois âges a un objectif à lui, en plus des combats.
  const MISSIONS = {
    petitpont: { type: 'tour', nom: 'La tour du Petit-Pont tient encore', baisse: 0.7, gain: 15,
      courage: 'Les défenseurs de la tour reprennent courage !', echec: 'La tour du Petit-Pont est tombée',
      conseil: 'Douze défenseurs tiennent la tour du Petit-Pont, mais elle ne tiendra pas longtemps (la jauge en haut). Chaque arène gagnée leur redonne courage : ne traîne pas.' },
    voie: { type: 'convoi', nom: 'Le convoi de munitions', dps: 35, vitesse: 1.8, echec: 'Le convoi est détruit',
      conseil: 'Un camion de munitions roule devant toi vers Verdun. Il s’arrête quand un ennemi lui barre la route, et prend des coups quand on le serre de près : protège-le (sa jauge est en haut).' },
    spatioport: { type: 'compte', nom: 'Décollage de la fusée dans', duree: 240, debris: 3.4, degDebris: 12, echec: 'La fusée est partie sans toi',
      conseil: 'La dernière fusée décolle bientôt (le compte à rebours est en haut) : rejoins-la à temps. Les tours du port s’effondrent : sors des cercles orange avant que les débris tombent.' },
    // Les sept autres âges (audit Mistral, 21 déc.) : une mission au niveau 3, tirée de son récit. Noms provisoires.
    fleuve: { type: 'compte', nom: 'La glace cède dans', duree: 270, debris: 3.2, degDebris: 11, effet: 'glace', rayon: 1.2, echec: 'La glace a cédé sous le clan',
      conseil: 'Le redoux arrive : le fleuve ne tiendra plus longtemps (le compte à rebours est en haut). Descends-le à temps. Là où la glace blanchit, elle craque : sors du cercle.' },
    trebie: { type: 'convoi', vehicule: 'mule', nom: 'La mule aux vivres', dps: 32, vitesse: 1.7, echec: 'La mule aux vivres est perdue',
      arret: 'La mule refuse d’avancer : chasse-les !',
      conseil: 'Le consul a fait sortir l’armée sans manger. Une mule chargée de pain te suit dans les gués : elle s’arrête quand un ennemi la menace, et prend des coups s’il la serre (sa jauge est en haut). Protège-la.' },
    augustins: { type: 'tour', nom: 'L’élan des Français', baisse: 0.65, gain: 16, courage: 'Jeanne relève sa bannière : les Français repartent !', echec: 'Les Français refluent vers les barques',
      conseil: 'Les Français hésitent devant le couvent : leur élan faiblit (la jauge en haut). Chaque arène gagnée les relance derrière la bannière de Jeanne : ne traîne pas.' },
    nuit: { type: 'convoi', vehicule: 'canon', nom: 'Le canon du roi', dps: 34, vitesse: 1.6, echec: 'Les Suisses ont pris le canon du roi',
      arret: 'Les chevaux se cabrent : dégage le passage !',
      conseil: 'Le roi a fait avancer un canon pour la nuit (on dit qu’il a dormi sur son affût). Il te suit de pont en pont : il s’arrête quand un ennemi l’approche, et prend des coups s’il le serre (sa jauge est en haut). Protège-le.' },
    marais: { type: 'tour', nom: 'Les lignes du roi tiennent', baisse: 0.95, gain: 15, courage: 'La sortie recule : les lignes du roi tiennent !', echec: 'Les Rochelais ont percé les lignes',
      conseil: 'Les Rochelais sortent de la ville pour percer les lignes du roi (la jauge en haut). Chaque arène gagnée les repousse : ne traîne pas dans les marais.' },
    pratzen: { type: 'compte', nom: 'Les Russes reviennent dans', duree: 260, debris: 3.3, degDebris: 12, echec: 'Les Russes ont repris le plateau',
      conseil: '« Vingt minutes, Sire. » Prends le plateau avant que les Russes ne reviennent (le compte à rebours est en haut). Leurs canons tirent : sors des cercles orange avant que les boulets tombent.' },
    pegasus: { type: 'tour', nom: 'Le pont tient encore', baisse: 1.0, gain: 15, courage: 'La cornemuse joue plus fort : le pont tient !', echec: 'Les Allemands ont repris le pont',
      conseil: 'Les parachutistes tiennent le pont, mais ils sont à bout (la jauge en haut). Chaque arène gagnée les rapproche de toi : ne traîne pas.' },
  };
  for (const n of OA.NIVEAUX) if (MISSIONS[n.id]) {
    n.mission = MISSIONS[n.id];
    n.conseils = [{ x: 1.2, id: 'mission', texte: MISSIONS[n.id].conseil }, ...(n.conseils || [])];
  }
  // Âge X (audit GPT, 18 déc.) : la navette ne doit pas tout faire. Dans chaque niveau, deux arènes sont des couloirs
  // trop étroits pour elle : Gisèle y descend et se bat à pied, la navette l'attend à l'entrée.
  for (const n of OA.NIVEAUX) if (n.heros === 'pilote') n.zones.forEach((z, i) => { if (!z.boss && (i === 1 || i === 3)) z.aPied = true; });
  // Les virages de chaque niveau : le chemin ne va plus tout droit.
  // ---------- Les tracés ----------
  // Chaque niveau a son propre tracé (choix de Tanguy, 18 déc. : « moins couloir, jamais le même ») : des salles reliées par des portes
  // étroites ; dans les salles, une place qui s'évase, une fourche (un long obstacle, deux chemins), ou des îlots derrière lesquels s'abriter ;
  // deux recoins avec un coffre au fond. Le tirage dépend du nom du niveau : le même niveau garde toujours le même tracé.
  // L'arène du boss garde la forme qui a été réglée pour lui.
  function hasard(graine) {
    let h = 2166136261;
    for (const c of graine) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Chaque époque a sa géographie (Tanguy, 22 déc. : « les chemins de chaque monde sont encore trop similaires »).
  // vague : [forme, amplitude min, max, période min, max] ; motifs : ce qu'on trouve dans les salles.
  const STYLES = {
    cro: { vague: ['sinus', 4, 6, 40, 60], motifs: ['clairiere', 'gorge', 'clairiere'] }, // vallées glaciaires : de grandes clairières, des gorges
    rome: { vague: ['sinus', 2, 4, 30, 45], motifs: ['gue', 'gue', 'ilots'] }, // forêts et rivières : on passe à gué
    franc: { vague: ['sinus', 1, 2.5, 26, 40], motifs: ['pont', 'place', 'pont'] }, // Paris : des îles et des ponts étroits
    moyen: { vague: ['sinus', 2, 3.5, 30, 50], motifs: ['chicane', 'chicane', 'place'] }, // le siège : des palissades en chicane
    renais: { vague: ['sinus', 1.5, 3, 40, 60], motifs: ['canaux', 'canaux', 'fourche'] }, // la plaine lombarde : des canaux en long
    grand: { vague: ['sinus', 1, 2.5, 40, 60], motifs: ['damier', 'damier', 'place'] }, // les marais salants : un damier de bassins
    empire: { vague: ['sinus', 1, 2, 60, 90], motifs: ['plateau', 'etang', 'plateau'] }, // le plateau : de grands espaces, des étangs
    guerre: { vague: ['dents', 4, 5.5, 11, 15], serre: 3, motifs: ['crateres', 'crateres', 'fourche'] }, // la tranchée en zigzag, les trous d'obus
    commando: { vague: ['sinus', 2, 3.5, 30, 45], motifs: ['haies', 'haies', 'place'] }, // le bocage : des haies et leurs brèches
    pilote: { vague: ['marches', 4.5, 6, 26, 34], motifs: ['plateformes', 'plateformes', 'place'] }, // la mégapole : angles droits, piliers
  };
  function retracer(N) {
    const R = hasard(N.id), W = N.largeur, L = N.longueur, style = STYLES[N.heros || 'cro'] || STYLES.cro, futur = N.heros === 'pilote';
    const entre = (a, b) => a + R() * (b - a), un = (t) => t[Math.floor(R() * t.length)];
    const zb = N.zones.find((z) => z.boss), xb = zb ? zb.x0 - 1 : L - 6;
    const garde = (o) => zb && o.x1 > zb.x0 - 1;
    // Les obstacles gardent l'allure de ceux du niveau d'origine : rochers, eau, meules, menhirs.
    const genres = (N.massifs || []).filter((m) => !garde(m)).map((m) => (m.eau ? 'eau' : m.meule ? 'meule' : m.menhir ? 'menhir' : ''));
    const genre = () => (genres.length ? un(genres) : '');
    const massifs = (N.massifs || []).filter(garde).map((m) => Object.assign(m, { garde: true })), reliefs = (N.reliefs || []).filter(garde), rives = (N.rives || []).filter(garde);
    const coffres = N.coffres;
    const ajoute = (x0, x1, y0, y1, g) => {
      const m = { x0: Math.round(x0), x1: Math.round(x1), y0: Math.round(y0 * 2) / 2, y1: Math.round(y1 * 2) / 2 };
      if (m.x1 - m.x0 < 1 || m.y1 - m.y0 < 1 || m.x1 > xb || m.x0 < 6) return;
      if (coffres.some((c) => c.x > m.x0 - 1.6 && c.x < m.x1 + 1.6 && c.y > m.y0 - 1.6 && c.y < m.y1 + 1.6)) return;
      if (Math.abs(N.depart.x - (m.x0 + m.x1) / 2) < 4) return;
      const ecart = (o) => Math.max(o.x0 - m.x1, m.x0 - o.x1, o.y0 - m.y1, m.y0 - o.y1);
      if (massifs.some((o) => ecart(o) < 1.6)) return;
      if (g) m[g] = true;
      massifs.push(m);
      return m;
    };
    const haut = (x0, x1, h) => reliefs.push({ x0, x1, h }), bas = (x0, x1, h) => rives.push({ x0, x1, h });
    const elargi = Math.max(0, Math.min(4, 19 - W));
    // La tranchée (Verdun) : tout le chemin est plus étroit, jusqu'à l'arène du boss.
    if (style.serre) { const sr = Math.min(style.serre, (W - 8) / 2) / 2; if (sr > 0) { haut(4, xb, sr); bas(4, xb, -sr); } }
    // Les salles : les zones de combat ; entre deux, une porte.
    const zs = N.zones.filter((z) => !z.boss).sort((a, b) => a.x0 - b.x0);
    zs.forEach((z, k) => {
      const a = z.x0, b = Math.min(z.x1, xb - 1), n = b - a;
      if (n < 6) return;
      const motif = un(style.motifs), eau = futur ? '' : 'eau';
      // Une barrière en travers du chemin, avec une brèche de largeur l à la hauteur y.
      // mur : ce qui la dessine (des pieux, une haie) au lieu d'un amas de rochers.
      const barre = (x, w, y, l, g, mur) => { for (const m of [ajoute(x, x + w, -3, y, g), ajoute(x, x + w, y + l, W + 3, g)]) if (m && mur) m.mur = mur; };
      if (motif === 'clairiere') {
        // La clairière : le chemin s'ouvre en grand ; un gros bloc erratique au milieu.
        const e = entre(2.5, 3 + elargi);
        haut(a + 1, b - 1, -e * entre(0.7, 1)); bas(a + 1, b - 1, e);
        const x = a + n / 2 + entre(-2, 2), y = W / 2 + entre(-1.5, 1.5); ajoute(x - 1.2, x + 1.2, y - 1.2, y + 1.2, '');
      } else if (motif === 'gorge') {
        // La gorge : les deux parois se resserrent sur toute la salle ; on s'y bat à l'étroit.
        const sr = Math.max(0, (W - 6) / 2) * entre(0.6, 1);
        haut(a + 1, b - 1, sr); bas(a + 1, b - 1, -sr);
      } else if (motif === 'gue') {
        // Le gué : une ou deux rivières coupent le chemin ; on passe par le gué.
        const nb = n > 14 ? 2 : 1;
        for (let i = 0; i < nb; i++) { const x = a + ((i + 0.5) / nb) * n + entre(-1, 1); barre(x, entre(1.5, 2.5), entre(1.5, W - 4.5), 3, eau); }
      } else if (motif === 'pont') {
        // Le pont : toute la salle n'est qu'une chaussée étroite au-dessus de l'eau.
        const sr = Math.max(0, (W - 5.5) / 2);
        haut(a + 0.5, b - 0.5, sr); bas(a + 0.5, b - 0.5, -sr);
      } else if (motif === 'chicane') {
        // La chicane : des palissades qui partent d'un bord puis de l'autre ; on serpente entre elles.
        const nb = Math.max(2, Math.floor(n / 5)), lon = W * entre(0.55, 0.65);
        for (let i = 0; i < nb; i++) { const x = a + 2 + (i / nb) * (n - 3); const m = i % 2 ? ajoute(x, x + 1, W - lon, W + 3, '') : ajoute(x, x + 1, -3, lon, ''); if (m) m.mur = 'pieu'; }
      } else if (motif === 'canaux') {
        // Les canaux : des bras d'eau en long découpent le chemin en couloirs ; des passerelles (les trous) pour changer de couloir.
        const ys = W >= 12 ? [W / 3, (2 * W) / 3] : [W / 2];
        for (const yc of ys) { let x = a + 1 + entre(0, 2); while (x < b - 3) { const lon = entre(4, 7); ajoute(x, Math.min(b - 1, x + lon), yc - 0.5, yc + 0.5, eau); x += lon + entre(2.2, 3); } }
      } else if (motif === 'damier') {
        // Le damier : des bassins carrés, séparés par des levées de terre où l'on marche.
        for (let x = a + 2; x < b - 3; x += entre(3.8, 4.4)) for (let y = 1.5 + entre(0, 1); y < W - 3; y += 3.8) if (R() < 0.75) ajoute(x, x + 2, y, y + 2, eau);
      } else if (motif === 'plateau') {
        // Le plateau : très large, presque vide.
        const e = entre(3, 4 + elargi);
        haut(a, b, -e * entre(0.6, 0.9)); bas(a, b, e);
        if (R() < 0.6) { const x = a + entre(3, n - 4), y = entre(2, W - 3); ajoute(x, x + 1.5, y, y + 1.5, ''); }
      } else if (motif === 'etang') {
        // L'étang : une grande pièce d'eau au milieu ; on la contourne par le haut ou par le bas.
        const e = entre(2.5, 3.5 + elargi);
        haut(a, b, -e * 0.8); bas(a, b, e);
        const lon = Math.min(n - 4, entre(5, 8)), x = a + (n - lon) / 2; ajoute(x, x + lon, W / 2 - 1.5, W / 2 + 1.5, eau);
      } else if (motif === 'crateres') {
        // Les trous d'obus : des cratères pleins d'eau, et des débris, semés partout.
        const nb = 4 + Math.floor(R() * 4);
        for (let i = 0; i < nb; i++) { const x = a + 1.5 + ((i + 0.5) / nb) * (n - 3) + entre(-0.8, 0.8), y = entre(1, W - 2.5), t = entre(1.2, 1.8); ajoute(x, x + t, y, y + t, R() < 0.6 ? eau : ''); }
      } else if (motif === 'haies') {
        // Les haies : des talus plantés en travers du chemin ; une brèche dans chacun, tantôt en haut, tantôt en bas.
        const nb = Math.max(1, Math.floor(n / 7));
        for (let i = 0; i < nb; i++) { const x = a + ((i + 0.5) / nb) * n + entre(-1, 1); barre(x, 1, i % 2 ? entre(W - 5, W - 3.5) : entre(1, 2), 2.8, '', 'fougere'); }
      } else if (motif === 'plateformes') {
        // Les piliers : deux rangées de blocs carrés, alignés, régulièrement espacés.
        const pas = entre(4, 5);
        for (let x = a + 2; x < b - 3; x += pas) for (const y of [W * 0.28, W * 0.72]) ajoute(x, x + 1.5, y - 0.75, y + 0.75, '');
      } else if (motif === 'place') {
        // La place : le chemin s'évase des deux côtés ; quelques îlots au milieu.
        const e = entre(1.6, 1.6 + elargi);
        haut(a + 1, b - 1, -e * entre(0.5, 0.9)); bas(a + 1, b - 1, e * entre(0.6, 1));
        const nb = 2 + Math.floor(R() * 3);
        for (let i = 0; i < nb; i++) { const x = a + 2.5 + ((i + 0.5) / nb) * (n - 5) + entre(-1, 1), y = entre(1.5, W - 2.5); ajoute(x, x + entre(1, 2.2), y, y + entre(1, 1.8), genre()); }
      } else if (motif === 'fourche') {
        // La fourche : un long obstacle au milieu, deux chemins, chacun au moins aussi large que trois pas.
        const e = entre(1.5, 1 + elargi), lon = n * entre(0.5, 0.72), x0 = a + (n - lon) / 2;
        haut(x0 - 1, x0 + lon + 1, -e * 0.8); bas(x0 - 1, x0 + lon + 1, e);
        const ep = entre(1.4, 2.6), yc = W / 2 + entre(-1, 1);
        ajoute(x0, x0 + lon, yc - ep / 2, yc + ep / 2, genre());
      } else {
        // Les îlots : des blocs semés en quinconce, des rochers qui mordent sur le bord.
        const nb = 3 + Math.floor(R() * 3);
        for (let i = 0; i < nb; i++) { const x = a + 2 + ((i + 0.5) / nb) * (n - 4) + entre(-0.8, 0.8), y = i % 2 ? entre(1.2, W / 2 - 1.5) : entre(W / 2 + 0.5, W - 2.2); ajoute(x, x + entre(1, 2), y, y + entre(1, 1.6), genre()); }
        haut(a + n * entre(0.2, 0.5), a + n * entre(0.6, 0.9), entre(1, 2));
      }
      // La porte vers la salle suivante : les deux bords se resserrent.
      const suiv = zs[k + 1];
      if (suiv) {
        const xp = (z.x1 + suiv.x0) / 2, l = Math.max(3, suiv.x0 - z.x1 + 2);
        const serre = Math.max(0, Math.min(W - 4.2, entre(2.5, 4.5)));
        const hh = serre * entre(0.35, 0.65);
        haut(xp - l / 2, xp + l / 2, hh); bas(xp - l / 2, xp + l / 2, -(serre - hh));
      }
    });
    // Les coffres : ceux du bord vont au fond d'une anse ; ceux du chemin restent où ils sont.
    for (const c of coffres) {
      if (garde({ x1: c.x })) continue;
      if (c.y < 0.5) { haut(c.x - 3, c.x + 3, -3.2); c.y = -1.5; }
      else if (c.y > W - 0.5) { bas(c.x - 3, c.x + 3, 3.2); c.y = W + 1.5; }
    }
    // Deux recoins à explorer, un en haut, un en bas, dans des salles différentes.
    const salles = zs.filter((z) => z.x1 < xb - 4);
    if (salles.length >= 2) {
      const s1 = salles[Math.floor(R() * salles.length)], s2 = salles.filter((z) => z !== s1)[Math.floor(R() * (salles.length - 1))];
      const x1 = entre(s1.x0 + 1, s1.x1 - 6), x2 = entre(s2.x0 + 1, s2.x1 - 7);
      haut(x1, x1 + 6, -4.2); coffres.push({ x: x1 + 3, y: -2.8, contenu: [{ k: 'or', n: 20 }, { k: 'soin' }] });
      bas(x2, x2 + 6, 4.2); coffres.push({ x: x2 + 3, y: W + 2.8, contenu: [{ k: 'or', n: 30 }] });
      // L'entrée d'un recoin reste libre : rien entre lui et le chemin (un canal, une haie, un bassin la fermerait).
      const devant = (m) => !m.garde && ((m.x1 > x1 - 1.5 && m.x0 < x1 + 7.5 && m.y1 < W * 0.55) || (m.x1 > x2 - 1.5 && m.x0 < x2 + 7.5 && m.y0 > W * 0.45));
      for (let i = massifs.length - 1; i >= 0; i--) if (devant(massifs[i])) massifs.splice(i, 1);
    }
    N.massifs = massifs; N.reliefs = reliefs; N.rives = rives;
    N.depart.y = W / 2;
    // Le chemin serpente, plus ou moins selon le niveau.
    const [forme, a0, a1, p0, p1] = style.vague;
    N.vague = { forme, A: entre(a0, a1), P: entre(p0, p1), ph: R(), x0: 6, x1: zb ? zb.x0 - 2 : L - 8 };
  }
  // Un obstacle qui ne laisserait plus passer (le bord a bougé) est retiré.
  function deboucher(N) {
    // Entre un obstacle et le bord, soit on passe à l'aise, soit pas du tout : pas de fente où l'on resterait coincé.
    N.massifs = N.massifs.filter((m) => {
      if (m.garde) return true;
      let gh = 1e9, gb = 1e9, hMin = 1e9, bMax = -1e9;
      for (let x = m.x0 - 0.5; x <= m.x1 + 0.5; x += 0.25) {
        const h = OA.bordHaut(N, x), b = OA.bordBas(N, x);
        gh = Math.min(gh, m.y0 - h); gb = Math.min(gb, b - m.y1); hMin = Math.min(hMin, h); bMax = Math.max(bMax, b);
      }
      if (gh < 1.6 && gb < 1.6) return false;
      if (gh < 1.6) m.y0 = Math.min(m.y0, hMin - 2.5);
      else if (gb < 1.6) m.y1 = Math.max(m.y1, bMax + 2.5);
      return true;
    });
    // Un coffre que le bord a recouvert revient sur le chemin, hors des obstacles.
    for (const c of N.coffres) {
      const ok = (y) => y > OA.yMin(N, c.x, 0.5) && y < OA.yMax(N, c.x, 0.5) && !OA.dansMassif(N, c.x, y, 0.7);
      if (ok(c.y)) continue;
      const m = OA.milieu(N, c.x);
      for (let d = 0; d < 8; d += 0.5) { if (ok(m - d)) { c.y = m - d; break; } if (ok(m + d)) { c.y = m + d; break; } }
    }
  }
  for (const N of OA.NIVEAUX) {
    // Plus de feux de camp (choix de Tanguy, 18 déc.) : quand on tombe, on recommence le niveau.
    N.feux = []; N.conseils = N.conseils.filter((c) => c.id !== 'feu');
    retracer(N);
    OA.redresser(N);
    deboucher(N);
  }
})(globalThis.OA);
