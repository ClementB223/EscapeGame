// Tout le contenu du jeu : textes, solutions, positions dans les décors.
// Les positions sont en pixels dans les images d'origine (1536 × 1024) : [x, y, largeur, hauteur].

const SOMMES = [1000, 3000, 8000, 16000, 32000, 60000, 100000];

const TABLES = [
  {
    nom: 'La roulette', type: 'roue', decor: 'table-roulette', regard: .5,
    objet: 'les aimants', cherche: 'armoire',
    intro: 'Allô ? Ne te retourne pas. Je suis de l’autre côté du miroir. Le Patron m’a cousu dans les rouages. Aide-moi et je te fais gagner. D’abord, trouve les aimants qui tiennent les portes fermées.',
    usage: 'Fais-les glisser contre une case. Moi je retiens la bille de mon côté. Chez toi, elle suivra le fer. Choisis la prochaine case de la ronde.',
    indice: '11, puis 7, puis 18… Chaque nuit, la bille avance d’un cran de plus, toujours dans le sens des aiguilles d’une montre.',
    aide: 'Du 11 au 7, deux crans. Du 7 au 18, trois crans. Avance de quatre à partir du 18.',
    faces: ['11', '32', '7', '24', '3', '18', '29', '6'], solution: [1], action: 'Lancer la bille',
    gain: 'Le 32. La bille est restée collée au bois. Un des fils qui me retiennent vient de céder.'
  },
  {
    nom: 'Le bandit manchot', type: 'rouleaux', decor: 'bandit', regard: .2,
    objet: 'le balancier', cherche: 'pendule',
    intro: 'Le bandit a un vrai cœur, il faut que je l’arrête. Rapporte-moi ce qui bat les secondes dans le vestiaire.',
    usage: 'J’ai coincé son cœur avec le balancier. Tourne les trois rouleaux à la main et retrouve le ciel de ma dernière nuit.',
    indice: 'La lune se lève juste après le soleil. Une étoile ferme la marche. Les trois astres sont différents.',
    aide: 'De gauche à droite : le soleil, le croissant, l’étoile. Touche un rouleau pour le faire tourner.',
    faces: ['étoile', 'croissant', 'soleil', 'cœur'], solution: [2, 1, 0], action: 'Tirer le levier',
    fenetres: [[582, 344, 113, 95], [705, 344, 113, 95], [828, 344, 112, 95]],
    gain: 'Tu entends les pièces ? C’est le bruit que fait un cœur quand il s’arrête.'
  },
  {
    nom: 'Le blackjack', type: 'cartes', decor: 'table-blackjack', regard: .05,
    objet: 'l’éclat de miroir', cherche: 'miroir',
    intro: 'À cette table, les cartes restent sur le ventre. Pour les lire, il me faut un morceau de ce qui te renvoie ton visage.',
    usage: 'Passe l’éclat au-dessus des cartes, je te montre ce qu’elles cachent. Tu as un six, le croupier a vingt. Voles-en deux pour faire vingt et un.',
    indice: 'La carte griffée au dos est marquée. Si tu la prends, il te repère. Le valet vaut dix.',
    aide: 'Il te manque quinze. Laisse le neuf, c’est la carte marquée. Prends la figure et le cinq.',
    faces: ['9♠', '5♥', '6♣', '4♦', 'V♠'], solution: [1, 4], action: 'Retourner mon jeu',
    tapis: ['6♠', null, null], cache: true, marquee: 0,
    gain: 'Vingt et un. Dans l’éclat, tu vois ma main ? Je recommence à sentir mes doigts.'
  },
  {
    nom: 'La bataille', type: 'cartes', decor: 'table-bataille', regard: .05,
    objet: 'le battant', cherche: 'sonnette',
    intro: 'Le portier n’obéit qu’au son. Trouve ce qui frappe le métal quand un client appelle.',
    usage: 'Sans battant, il n’entend plus rien. Place tes trois cartes face aux siennes et gagne les trois duels.',
    indice: 'En face, un sept, un neuf, un cinq. Il faut battre chaque carte, l’égalité ne suffit pas. Le valet vaut onze.',
    aide: 'Garde le valet pour le neuf. Il te reste le huit pour le sept et le six pour le cinq.',
    faces: ['6♥', 'V♠', '4♦', '8♣'], solution: [3, 1, 0], ordre: true, action: 'Sonner les trois coups',
    tapis: [null, null, null], adversaire: ['7♠', '9♥', '5♣'],
    gain: 'Trois coups, trois plis. Le portier a lâché ses clés. Celle du salon du Patron est dans le tas.'
  },
  {
    nom: 'Le poker du Patron', type: 'cartes', decor: 'table-poker', regard: 0,
    objet: 'la page du registre', cherche: 'registre',
    intro: 'Il a écrit mon nom dans le registre. Arrache la page où l’encre bouge encore. Tant qu’il la garde, je suis à lui.',
    usage: 'Ne le regarde pas. Donne-moi deux cartes, j’y décalque des cœurs avec l’encre de la page. Il faut cinq cœurs qui se suivent.',
    indice: 'Tu tiens déjà le sept, le huit et le valet de cœur. Il faut cinq valeurs consécutives. Le valet suit le dix.',
    aide: 'La suite va de sept à valet. Choisis le neuf et le dix, je m’occupe des couleurs.',
    faces: ['6♣', '10♠', 'D♦', '9♣', '5♠'], solution: [1, 3], action: 'Abattre mon jeu',
    tapis: ['7♥', '8♥', null, null, 'V♥'],
    gain: 'Quinte flush. Soixante mille. Ça suffit pour ouvrir le caveau. Écoute-moi bien, celle-là ne paie qu’une fois.'
  }
];

const SCEAUX = ['Fer', 'Temps', 'Vision', 'Écho', 'Mémoire'];

const FINALE = {
  nom: 'La Dévoreuse', decor: 'devoreuse', regard: .42,
  usage: 'La voilà. Tes cinq victoires ont laissé cinq sceaux. Rends-lui ce qui lui manque, dans l’ordre. Chacun ajoute quinze chances sur cent. Si elle refuse, tu perds tout.',
  fenetres: [[534, 422, 147, 122], [696, 422, 148, 122], [860, 422, 146, 122]],
  alveoles: [571, 670, 769, 868, 966].map(x => [x - 37, 307, 74, 74]),
  ordre: [2, 4, 0, 3, 1],
  enigmes: ['Rends-lui la vue.', 'Rends-lui la mémoire des noms.', 'Donne-lui de quoi attirer le fer.', 'Fais résonner sa gorge.', 'Rends-lui le rythme des secondes.', 'Elle est entière. Je ne peux plus rien pour toi.']
};

// zone : partie cliquable. apres : partie du décor remplacée par la version « fouillée ».
const VESTIAIRE = [
  { id: 'armoire', nom: 'L’armoire', zone: [70, 180, 300, 590], apres: [30, 160, 353, 648], son: 'grince',
    avant: 'Les portes résistent. Quelque chose les retient de l’intérieur.', trouve: 'Les portes cèdent. Deux aimants pendent dans le noir.' },
  { id: 'pendule', nom: 'La pendule', zone: [652, 160, 198, 500], son: 'cran',
    avant: 'Elle ne donne pas l’heure. Elle donne ce qu’il vous reste.', trouve: 'Le balancier se décroche. Les aiguilles continuent sans lui.' },
  { id: 'miroir', nom: 'Le miroir', zone: [1250, 185, 222, 560], apres: [1250, 185, 222, 560], rond: true, son: 'verre',
    avant: 'La glace est trouble. Votre reflet a un temps de retard.', trouve: 'Le verre se fend. Derrière, quelqu’un pose sa main contre la vôtre.' },
  { id: 'sonnette', nom: 'La sonnette', zone: [1120, 752, 150, 132], apres: [1108, 750, 214, 142], son: 'sonnette',
    avant: 'Elle sonne dans une autre pièce. Personne ne vient.', trouve: 'Le dôme se dévisse. Le battant roule sur le comptoir.' },
  { id: 'registre', nom: 'Le registre', zone: [148, 748, 334, 140], apres: [130, 695, 392, 200], son: 'papier',
    avant: 'Des noms, des sommes, des noms rayés. Le vôtre est le dernier.', trouve: 'Une page se soulève toute seule. L’encre est encore humide.' },

  { id: 'manteaux', nom: 'Les manteaux', zone: [380, 295, 252, 365], apres: [464, 348, 90, 262], son: 'papier',
    avant: 'Trois manteaux, trois clients jamais ressortis. Vous clignez des yeux. Il en reste deux.' },
  { id: 'cles', nom: 'Les clés', zone: [886, 278, 158, 184], secousse: true, son: 'cran',
    avant: 'Six clés, aucune porte. Elles frémissent quand vous approchez.' },
  { id: 'bocal', nom: 'Le bocal', zone: [910, 470, 92, 128], apres: [908, 468, 96, 130], son: 'verre',
    avant: 'Des yeux de poupée. Ils regardaient ailleurs. Plus maintenant.' },
  { id: 'souris', nom: 'Le trou de souris', zone: [944, 676, 76, 100], apres: [942, 674, 80, 108], son: 'bois',
    avant: 'Quelque chose gratte. Ce n’est pas une souris.' },
  { id: 'manometre', nom: 'Le manomètre', zone: [1132, 208, 76, 76], secousse: true, son: 'cran',
    avant: 'La pression monte. On ne sait pas de quoi.' },
  { id: 'cornet', nom: 'Le cornet acoustique', zone: [1118, 400, 94, 220], secousse: true, son: 'radio',
    avant: 'On y entend quelqu’un compter à voix basse. Il recommence toujours à trente.' },
  { id: 'ampoule', nom: 'L’ampoule', zone: [738, 4, 68, 112], son: 'cran', eclipse: true,
    avant: 'Elle grésille. Pendant une seconde, la pièce n’est plus tout à fait la même.' }
];
