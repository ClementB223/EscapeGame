const $ = id => document.getElementById(id);
const DUREE = 30 * 60 * 1000;
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const euros = n => n.toLocaleString('fr-FR') + ' €';
const attendre = ms => new Promise(ok => setTimeout(ok, calme ? Math.min(ms, 120) : ms));
const creer = (balise, classe, parent) => {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (balise === 'button') e.type = 'button';
  parent?.append(e);
  return e;
};

const jeu = { niveau: 0, erreurs: 0, fin: 0, actif: false, objetPris: false, fouilles: new Set(), ecran: '' };
let horloge, partie = 0;

/* ---------- Décor plein écran : le regard suit la souris ---------- */

const regard = { x: .5, y: .5, cx: .5, cy: .5, baseX: .5, baseY: .5, ampleur: 1 };
let image = 0;

function cadrer() {
  const l = Math.max(innerWidth, innerHeight * 1.5) * 1.05, h = l / 1.5;
  $('monde').style.width = l + 'px';
  $('monde').style.height = h + 'px';
  regard.dx = l - innerWidth;
  regard.dy = h - innerHeight;
  bouger();
}
function bouger() {
  if (!image) image = requestAnimationFrame(pas);
}
function pas() {
  image = 0;
  const k = calme ? 1 : .07;
  regard.x += (regard.cx - regard.x) * k;
  regard.y += (regard.cy - regard.y) * k;
  $('monde').style.transform = `translate3d(${-regard.x * regard.dx}px,${-regard.y * regard.dy}px,0)`;
  if (Math.abs(regard.cx - regard.x) + Math.abs(regard.cy - regard.y) > .0005) bouger();
}
const borner = v => Math.max(0, Math.min(1, v));
function viser(x, y) {
  regard.cx = borner(regard.baseX + (x - .5) * regard.ampleur);
  regard.cy = borner(regard.baseY + (y - .5) * regard.ampleur);
  bouger();
}
addEventListener('resize', cadrer);
addEventListener('pointermove', e => {
  $('noir').style.setProperty('--mx', e.clientX + 'px');
  $('noir').style.setProperty('--my', e.clientY + 'px');
  if (e.pointerType === 'mouse') viser(e.clientX / innerWidth, e.clientY / innerHeight);
});
// Au doigt, on fait glisser la pièce.
let doigt;
$('vue').addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') doigt = { x: e.clientX, y: e.clientY, cx: regard.cx, cy: regard.cy };
});
addEventListener('pointermove', e => {
  if (!doigt) return;
  if (regard.dx > 1) regard.cx = borner(doigt.cx - (e.clientX - doigt.x) / regard.dx);
  if (regard.dy > 1) regard.cy = borner(doigt.cy - (e.clientY - doigt.y) / regard.dy);
  bouger();
});
for (const fin of ['pointerup', 'pointercancel']) addEventListener(fin, () => doigt = null);

function placer(e, [x, y, l, h]) {
  Object.assign(e.style, { left: x / 15.36 + '%', top: y / 10.24 + '%', width: l / 15.36 + '%', height: h / 10.24 + '%' });
  return e;
}
// Morceau d'image découpé à l'emplacement exact qu'il occupe dans le décor.
function morceau(fichier, zone, classe, parent = $('monde')) {
  const [x, y, l, h] = zone, e = placer(creer('i', 'morceau ' + classe, parent), zone);
  e.style.backgroundImage = `url(img/${fichier}.webp)`;
  e.style.backgroundSize = `${153600 / l}% ${102400 / h}%`;
  e.style.backgroundPosition = `${x / (1536 - l) * 100}% ${y / (1024 - h) * 100}%`;
  return e;
}

async function changer(ecran, decor, construire, options = {}) {
  const numero = ++partie;
  document.body.classList.add('coupure');
  ambiance.play('cran');
  await attendre(340);
  if (numero !== partie) return false;
  jeu.ecran = document.body.dataset.ecran = ecran;
  $('monde').innerHTML = $('jeu').innerHTML = $('actions').innerHTML = $('notice').textContent = '';
  $('monde').style.backgroundImage = `url(img/${decor}.webp)`;
  $('flip').hidden = $('retour').hidden = true;
  document.body.classList.remove('refuse');
  $('jeu').className = '';
  Object.assign(regard, { baseX: .5, baseY: .5, ampleur: 1 }, options);
  regard.cx = regard.x = regard.baseX;
  regard.cy = regard.y = regard.baseY;
  cadrer();
  construire();
  document.body.classList.remove('coupure');
  return true;
}

/* ---------- Textes, boutons, état ---------- */

let frappe;
function dire(texte) {
  clearInterval(frappe);
  $('line').textContent = texte;
  window.speechSynthesis?.cancel();
  ambiance.play('radio');
  if (calme) return void ($('parole').textContent = texte);
  let n = 0;
  frappe = setInterval(() => {
    n += 2;
    $('parole').textContent = texte.slice(0, n);
    if (n >= texte.length) clearInterval(frappe);
  }, 45);
}
$('listen').onclick = () => {
  const voix = window.speechSynthesis;
  if (!voix) return;
  voix.cancel();
  const m = new SpeechSynthesisUtterance($('line').textContent);
  m.lang = 'fr-FR';
  m.pitch = .6;
  m.rate = .92;
  m.voice = voix.getVoices().find(v => v.lang.startsWith('fr')) || null;
  voix.speak(m);
};
function action(texte, clic, classe = 'etiquette') {
  const b = creer('button', classe, $('actions'));
  b.textContent = texte;
  b.onclick = clic;
  return b;
}
function ticket(t) {
  let dos = false;
  const peindre = () => $('flip').innerHTML = `<span>${dos ? t.aide : t.indice}</span><small>${dos ? 'Revenir au ticket' : 'Demander un indice'}</small>`;
  $('flip').hidden = false;
  $('flip').classList.remove('dos');
  $('flip').onclick = () => {
    dos = !dos;
    $('flip').classList.toggle('dos', dos);
    ambiance.play('papier');
    peindre();
  };
  peindre();
}
const OEIL = '<svg viewBox="0 0 60 36"><path class="blanc" d="M3 18Q30-9 57 18 30 45 3 18Z"/><circle class="iris" cx="30" cy="18" r="10"/><circle class="pupille" cx="30" cy="18" r="4.5"/><path class="paupiere" d="M3 18Q30 33 57 18M12 24l-4 6M23 27l-2 7M37 27l2 7M48 24l4 6"/></svg>';
$('soupcons').innerHTML = OEIL.repeat(3);

function etat() {
  $('cash').textContent = euros(SOMMES[jeu.niveau]);
  $('soupcons').setAttribute('aria-label', `Soupçons : ${jeu.erreurs} sur 3`);
  [...$('soupcons').children].forEach((o, i) => o.classList.toggle('ouvert', i < jeu.erreurs));
}
function tic() {
  const reste = Math.max(0, jeu.fin - Date.now()), s = Math.ceil(reste / 1000), usure = 1 - reste / DUREE;
  $('timer').textContent = [Math.floor(s / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':');
  document.body.style.setProperty('--usure', usure.toFixed(3));
  document.body.style.setProperty('--minutes', -reste / DUREE * 360 + 'deg');
  document.body.style.setProperty('--secondes', -s * 6 + 'deg');
  ambiance.tension(usure * .6 + jeu.erreurs * .2);
  if (!reste && jeu.actif) finir(false, 'Les trente minutes sont passées.');
  return reste > 0;
}
const vivant = () => jeu.actif && tic();

$('rules').onclick = () => $('modal').showModal();
function son(valeur) {
  const actif = ambiance.toggle(valeur);
  $('sound').setAttribute('aria-pressed', actif);
  $('sound').textContent = actif ? 'Son' : 'Son coupé';
}
$('sound').onclick = () => son();

/* ---------- Accueil : signer la dette lance la partie ---------- */

function accueil() {
  jeu.actif = false;
  jeu.niveau = jeu.erreurs = 0;
  jeu.objetPris = false;
  jeu.fouilles.clear();
  for (const [nom, valeur] of [['--usure', 0], ['--minutes', '0deg'], ['--secondes', '0deg']]) document.body.style.setProperty(nom, valeur);
  return changer('accueil', 'vestiaire-a', () => {
    $('dette').className = '';
    plume.clearRect(0, 0, 640, 180);
    trace = 0;
    $('invite').hidden = false;
    piece();
  }, { baseY: .55, ampleur: .5 });
}

const plume = $('encre').getContext('2d');
let trace = 0, point;
const position = e => {
  const r = $('encre').getBoundingClientRect();
  return [(e.clientX - r.left) * 640 / r.width, (e.clientY - r.top) * 180 / r.height];
};
$('encre').onpointerdown = e => {
  $('encre').setPointerCapture(e.pointerId);
  point = position(e);
  $('invite').hidden = true;
};
$('encre').onpointermove = e => {
  if (!point) return;
  const p = position(e), d = Math.hypot(p[0] - point[0], p[1] - point[1]);
  plume.strokeStyle = '#1c1a26';
  plume.lineCap = 'round';
  plume.lineWidth = Math.max(1.6, 6.5 - d * .13);
  plume.beginPath();
  plume.moveTo(...point);
  plume.lineTo(...p);
  plume.stroke();
  trace += d;
  point = p;
};
$('encre').onpointerup = $('encre').onpointercancel = () => {
  point = null;
  if (trace > 170) signer();
};
$('start').onclick = () => {
  plume.strokeStyle = '#1c1a26';
  plume.lineCap = 'round';
  plume.lineWidth = 6;
  plume.beginPath();
  plume.moveTo(270, 40); plume.lineTo(370, 145);
  plume.moveTo(375, 35); plume.lineTo(262, 150);
  plume.stroke();
  $('invite').hidden = true;
  signer();
};
async function signer() {
  if (jeu.actif || $('dette').className) return;
  $('dette').className = 'signee';
  son(true);
  ambiance.play('papier');
  await attendre(700);
  ambiance.play('bois');
  jeu.actif = true;
  jeu.fin = Date.now() + DUREE;
  clearInterval(horloge);
  horloge = setInterval(tic, 250);
  tic();
  etat();
  await attendre(900);
  if (jeu.actif) vestiaire();
}

/* ---------- Le vestiaire ---------- */

function piece() {
  // La pendule : fond sans balancier, puis balancier et aiguilles animés par-dessus.
  morceau('vestiaire-b', [700, 374, 104, 292], 'fondu');
  if (!jeu.fouilles.has('pendule')) {
    const zone = [700, 374, 104, 292];
    morceau('vestiaire-a', zone, 'balancier').dataset.objet = 'pendule';
  }
  placer(creer('i', 'aiguille heures', $('monde')), [746, 214, 8, 61]);
  placer(creer('i', 'aiguille trotteuse', $('monde')), [748.5, 200, 3, 75]);

  for (const o of VESTIAIRE) {
    const fouille = jeu.fouilles.has(o.id), classe = 'fondu' + (o.rond ? ' rond' : '') + (o.id === 'armoire' ? ' armoire' : '');
    if (o.apres) morceau('vestiaire-b', o.apres, classe + ' apres' + (fouille ? ' visible' : '')).dataset.objet = o.id;
    if (o.secousse) morceau('vestiaire-a', o.zone, 'fondu secousse').dataset.objet = o.id;
    const b = placer(creer('button', 'zone', $('monde')), o.zone);
    b.dataset.objet = o.id;
    b.innerHTML = `<span>${o.nom}</span>`;
    b.disabled = fouille;
    b.onclick = () => fouiller(o, b);
    b.onfocus = () => {
      if (!b.matches(':focus-visible')) return;
      regard.cx = borner((o.zone[0] + o.zone[2] / 2) / 1536);
      regard.cy = borner((o.zone[1] + o.zone[3] / 2) / 1024);
      bouger();
    };
  }
  if (jeu.fouilles.has('armoire') && (jeu.niveau > 0 || jeu.objetPris)) vide();
}
// Une fois pris, les aimants ne pendent plus dans l'armoire.
const vide = () => placer(creer('i', 'vide', $('monde')), [134, 264, 160, 476]);

function vestiaire() {
  const t = TABLES[jeu.niveau];
  return changer('vestiaire', 'vestiaire-a', () => {
    piece();
    etat();
    if (jeu.objetPris) versTable(t);
    else $('notice').textContent = 'Fouillez le vestiaire.';
    dire(jeu.objetPris ? t.usage : t.intro);
  }, { baseY: .62 });
}
function versTable(t) {
  $('notice').textContent = `Dans votre poche : ${t.objet}.`;
  action('Aller à la table', () => vivant() && table());
}
async function fouiller(o, bouton) {
  if (!jeu.actif) {
    $('dette').classList.remove('rappel');
    void $('dette').offsetWidth;
    $('dette').classList.add('rappel');
    return ambiance.play(o.son);
  }
  if (!tic()) return;
  const t = TABLES[jeu.niveau], bon = !jeu.objetPris && t.cherche === o.id, principal = !!o.trouve;
  ambiance.play(o.son);
  $('notice').textContent = bon ? o.trouve : o.avant;
  const de = classe => $('monde').querySelector(`.${classe}[data-objet=${o.id}]`);
  if (o.eclipse) {
    document.body.classList.add('eclipse');
    setTimeout(() => document.body.classList.remove('eclipse'), 1300);
  }
  if (principal && !bon) {
    bouton.classList.remove('refus');
    void bouton.offsetWidth;
    bouton.classList.add('refus');
    return;
  }
  jeu.fouilles.add(o.id);
  bouton.disabled = true;
  de('secousse')?.classList.add('tremble');
  de('apres')?.classList.add('visible');
  if (!bon) return;

  jeu.objetPris = true;
  de('balancier')?.classList.add('tombe');
  const numero = partie;
  await attendre(1100);
  if (numero !== partie || !jeu.actif) return;
  const prise = creer('button', 'prise', $('jeu'));
  prise.innerHTML = `<img src="img/objet-${jeu.niveau}.webp" alt=""><span>Prendre ${t.objet}</span>`;
  prise.onclick = async () => {
    if (!vivant()) return;
    prise.disabled = true;
    prise.classList.add('empochee');
    if (o.id === 'armoire') vide();
    ambiance.play('bois');
    await attendre(520);
    if (numero !== partie) return;
    prise.remove();
    versTable(t);
  };
  prise.focus({ preventScroll: true });
}

/* ---------- Les tables ---------- */

function table() {
  const t = TABLES[jeu.niveau];
  return changer('table', t.decor, () => {
    $('jeu').className = t.type;
    $('retour').hidden = false;
    $('retour').textContent = 'Retour au vestiaire';
    $('retour').onclick = () => vivant() && vestiaire();
    etat();
    ticket(t);
    const titre = creer('h2', 'enseigne', $('jeu'));
    titre.textContent = t.nom;
    $('notice').textContent = `En jeu : ${euros(SOMMES[jeu.niveau + 1])}`;
    ({ roue, rouleaux, cartes })[t.type](t);
    dire(t.usage);
  }, { baseY: t.regard, ampleur: t.type === 'rouleaux' ? .5 : .1 });
}

async function juger(juste) {
  if (!vivant()) return;
  if (!juste) {
    jeu.erreurs++;
    etat();
    tic();
    ambiance.play('faute');
    document.body.classList.remove('refuse');
    void document.body.offsetWidth;
    document.body.classList.add('refuse');
    if (jeu.erreurs >= 3) return finir(false, 'Le troisième œil s’est ouvert. On vous a vu tricher.');
    $('notice').textContent = jeu.erreurs === 1 ? 'Un œil s’est ouvert. Encore deux.' : 'Deux yeux ouverts. Plus aucune erreur.';
    return;
  }
  const t = TABLES[jeu.niveau], n = jeu.niveau;
  jeu.niveau++;
  jeu.objetPris = false;
  etat();
  ambiance.play('gagne');
  $('flip').hidden = $('retour').hidden = true;
  $('jeu').inert = $('monde').inert = true;
  $('actions').innerHTML = '';
  const sceau = creer('figure', 'sceau', document.body);
  sceau.innerHTML = `<img src="img/sceau-${n}.webp" alt=""><figcaption>Sceau du ${SCEAUX[n]}</figcaption>`.replace('du Vision', 'de la Vision').replace('du Écho', 'de l’Écho').replace('du Mémoire', 'de la Mémoire');
  $('notice').textContent = `Gagné. Vous avez ${euros(SOMMES[jeu.niveau])}.`;
  dire(t.gain);
  const suite = action(TABLES[jeu.niveau] ? 'Retour au vestiaire' : 'Descendre au caveau', () => {
    if (!vivant()) return;
    $('jeu').inert = $('monde').inert = false;
    sceau.remove();
    TABLES[jeu.niveau] ? vestiaire() : caveau();
  });
  suite.focus({ preventScroll: true });
}

// Glisser-déposer au pointeur ; le clic simple reste toujours possible.
function glisser(e, deposer) {
  let depart, bouge = false;
  e.style.touchAction = 'none';
  e.addEventListener('pointerdown', ev => {
    if (e.disabled) return;
    depart = [ev.clientX, ev.clientY];
    bouge = false;
    e.setPointerCapture(ev.pointerId);
  });
  e.addEventListener('pointermove', ev => {
    if (!depart) return;
    const dx = ev.clientX - depart[0], dy = ev.clientY - depart[1];
    if (!bouge && Math.hypot(dx, dy) < 8) return;
    bouge = true;
    e.classList.add('tenu');
    e.style.translate = `${dx}px ${dy}px`;
  });
  const lacher = ev => {
    if (!depart) return;
    depart = null;
    e.classList.remove('tenu');
    e.style.translate = '';
    if (bouge && ev.type === 'pointerup') deposer(ev.clientX, ev.clientY);
  };
  e.addEventListener('pointerup', lacher);
  e.addEventListener('pointercancel', lacher);
  e.addEventListener('click', ev => {
    if (bouge) { ev.stopImmediatePropagation(); bouge = false; }
  }, true);
}

/* ---------- Roulette : rendu Blender, 36 images par tour ---------- */

const CAMERA = [[3.44444, 0, 0, 0], [0, 3.36223, 2.18103, 1.63011], [0, .57357, -.81916, 19.5878]];
function projeter(angle, rayon, hauteur) {
  const p = [rayon * Math.sin(angle), rayon * Math.cos(angle), hauteur, 1];
  const [x, y, w] = CAMERA.map(l => l.reduce((s, v, i) => s + v * p[i], 0));
  return [(x / w + 1) / 2, (1 - y / w) / 2];
}
let vues;
function chargerRoue() {
  return vues ??= Array.from({ length: 36 }, (_, i) => {
    const im = new Image();
    im.src = `img/roue/${String(i).padStart(2, '0')}.webp`;
    return im;
  });
}
const bille = new Image();
bille.src = 'img/bille.webp';

function roue(t) {
  const boite = creer('div', 'cuvette', $('jeu')), toile = creer('canvas', '', boite), c = toile.getContext('2d');
  toile.width = 1000;
  toile.height = 860;
  const images = chargerRoue();
  let choix = null, angle = 0, rayon = 3.81, hauteur = .62, vue = 0;
  const dessiner = () => {
    if (!images[vue].complete) return void images[vue].addEventListener('load', dessiner, { once: true });
    c.clearRect(0, 0, 1000, 860);
    c.drawImage(images[vue], 0, 0, 1000, 860);
    const [x, y] = projeter(angle, rayon, hauteur);
    c.fillStyle = '#0009';
    c.beginPath();
    c.ellipse(x * 1000 + 5, y * 860 + 12, 17, 9, 0, 0, 7);
    c.fill();
    if (bille.complete) c.drawImage(bille, x * 1000 - 22, y * 860 - 22, 44, 44);
  };
  dessiner();
  if (!bille.complete) bille.addEventListener('load', dessiner, { once: true });

  const aimants = creer('button', 'aimants', boite);
  aimants.innerHTML = '<img src="img/objet-0.webp" alt="Les aimants" draggable="false">';
  const cases = t.faces.map((f, i) => {
    const b = creer('button', 'case', boite), [x, y] = projeter(i * Math.PI / 4, 2.35, .52);
    b.style.left = x * 100 + '%';
    b.style.top = y * 100 + '%';
    b.setAttribute('aria-label', 'Case ' + f);
    b.onclick = () => choisir(i);
    return b;
  });
  function choisir(i) {
    choix = i;
    ambiance.play('cran');
    const [x, y] = projeter(i * Math.PI / 4, 4.1, .6);
    aimants.classList.add('poses');
    aimants.style.left = x * 100 + '%';
    aimants.style.top = y * 100 + '%';
    cases.forEach((b, n) => { b.classList.toggle('choisi', n === i); b.setAttribute('aria-pressed', n === i); });
    $('notice').textContent = `Les aimants tirent vers le ${t.faces[i]}.`;
  }
  glisser(aimants, (x, y) => {
    let proche = null, min = innerHeight * .2;
    cases.forEach((b, i) => {
      const r = b.getBoundingClientRect(), d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2);
      if (d < min) { min = d; proche = i; }
    });
    if (proche !== null) choisir(proche);
  });
  const lancer = action(t.action, () => {
    if (!vivant()) return;
    if (choix === null) return void ($('notice').textContent = 'Posez d’abord les aimants contre une case.');
    const numero = partie, cible = choix * Math.PI / 4, total = calme ? 1 : 42;
    let n = 0;
    lancer.disabled = aimants.disabled = true;
    cases.forEach(b => b.disabled = true);
    $('notice').textContent = 'Rien ne va plus.';
    const tour = setInterval(() => {
      if (numero !== partie) return clearInterval(tour);
      n++;
      const p = n / total, k = 1 - (1 - p) ** 2.4, chute = Math.max(0, Math.min(1, (p - .62) / .3));
      vue = Math.round(k * 36) % 36;
      angle = (Math.PI * 6 + cible) * k;
      rayon = 3.81 - 1.95 * chute;
      hauteur = .62 + Math.sin(chute * Math.PI * 2.5) ** 2 * .35 * (1 - chute);
      dessiner();
      if (n % 2 || chute > 0 && chute < 1) ambiance.play('cran');
      if (n < total) return;
      clearInterval(tour);
      lancer.disabled = aimants.disabled = false;
      cases.forEach(b => b.disabled = false);
      setTimeout(() => numero === partie && juger(choix === t.solution[0]), 500);
    }, 1000 / 12);
  });
}

/* ---------- Machines : rouleaux posés dans le décor ---------- */

function monterRouleaux(fenetres, depart) {
  return fenetres.map((f, i) => {
    const e = placer(creer('button', 'rouleau', $('monde')), f), bande = creer('i', 'bande', e);
    // La bande répète les quatre plaques pour pouvoir toujours tourner dans le même sens.
    for (let n = 0; n < 24; n++) creer('img', '', bande).src = `img/symbole-${n % 4}.webp`;
    let cran = depart[i];
    const poser = anime => {
      bande.style.transition = anime && !calme ? '' : 'none';
      bande.style.transform = `translateY(${-cran / 24 * 100}%)`;
    };
    poser(false);
    return {
      e,
      get valeur() { return cran % 4; },
      avancer(n = 1) {
        if (cran + n > 22) { cran %= 4; poser(false); void bande.offsetHeight; }
        cran += n;
        poser(true);
      }
    };
  });
}
function rouleaux(t) {
  const coeur = morceau(t.decor, [696, 524, 140, 136], 'fondu coeur');
  const r = monterRouleaux(t.fenetres, [0, 0, 0]);
  const nommer = () => r.forEach((x, i) => x.e.setAttribute('aria-label', `Rouleau ${i + 1} : ${t.faces[x.valeur]}. Tourner`));
  nommer();
  r.forEach(x => x.e.onclick = () => { x.avancer(); ambiance.play('cran'); nommer(); });
  const tirer = async () => {
    if (!vivant() || bouton.disabled) return;
    const numero = partie;
    bouton.disabled = levier.disabled = true;
    ambiance.play('levier');
    $('monde').classList.add('cahot');
    await attendre(750);
    $('monde').classList.remove('cahot');
    if (numero !== partie) return;
    bouton.disabled = levier.disabled = false;
    const juste = t.solution.every((v, i) => r[i].valeur === v);
    if (juste) coeur.classList.add('arrete');
    juger(juste);
  };
  const bouton = action(t.action, tirer);
  const levier = placer(creer('button', 'zone levier', $('monde')), [1040, 280, 120, 340]);
  levier.innerHTML = '<span>Le levier</span>';
  levier.onclick = tirer;
}

/* ---------- Cartes ---------- */

const POINTS = { 4: [2, 0, 2], 5: [2, 1, 2], 6: [2, 2, 2], 7: [2, 1, 2, 0, 2], 8: [2, 1, 2, 1, 2], 9: [2, 2, 1, 2, 2], 10: [2, 1, 2, 2, 1, 2] };
const NOMS = { '♠': 'pique', '♥': 'cœur', '♦': 'carreau', '♣': 'trèfle', V: 'Valet', D: 'Dame' };
function peindre(e, face) {
  const signe = face.slice(-1), rang = face.slice(0, -1), lignes = POINTS[rang], glyphe = signe + '︎';
  const coin = `<b>${rang}<br>${glyphe}</b>`;
  e.classList.toggle('rouge', '♥♦'.includes(signe));
  e.setAttribute('aria-label', `${NOMS[rang] || rang} de ${NOMS[signe]}`);
  e.innerHTML = `<span class="face ${lignes ? '' : rang === 'V' ? 'valet' : 'dame'}">${coin}${lignes
    ? `<span class="points">${lignes.map((n, i) => `<span${i >= lignes.length / 2 ? ' class="bas"' : ''}>${`<i>${glyphe}</i>`.repeat(n)}</span>`).join('')}</span>` : ''}${coin}</span>`;
}
function cartes(t) {
  const n = t.solution.length, choix = Array(n).fill(null), tapis = creer('div', 'tapis', $('jeu')), main = creer('div', 'main', $('jeu'));
  const emplacements = [];
  t.tapis.forEach((face, i) => {
    const colonne = creer('div', 'colonne', tapis);
    if (t.adversaire) peindre(creer('div', 'carte', colonne), t.adversaire[i]);
    if (face) return peindre(creer('div', 'carte', colonne), face);
    emplacements.push(creer('div', 'emplacement', colonne));
  });
  const jeuMain = t.faces.map((face, i) => {
    const place = creer('div', 'emplacement libre', main), b = creer('button', 'carte', place);
    peindre(b, face);
    b.style.setProperty('--r', (i * 37 % 7 - 3) * .7 + 'deg');
    if (t.cache) {
      b.classList.add('cachee');
      creer('span', 'dos' + (i === t.marquee ? ' marquee' : ''), b);
      if (i === t.marquee) b.setAttribute('aria-label', b.getAttribute('aria-label') + ', dos griffé');
    }
    b.onclick = () => poser(i);
    glisser(b, (x, y) => {
      const cible = emplacements.findIndex(e => {
        const r = e.getBoundingClientRect();
        return x > r.left - 30 && x < r.right + 30 && y > r.top - 30 && y < r.bottom + 30;
      });
      if (cible >= 0) poser(i, cible);
      else if (choix.includes(i)) poser(i);
    });
    return { b, place };
  });
  function poser(i, cible) {
    const deja = choix.indexOf(i);
    if (deja >= 0) choix[deja] = null;
    if (deja < 0 || cible !== undefined) {
      cible ??= choix.includes(null) ? choix.indexOf(null) : n - 1;
      choix[cible] = i;
    }
    ambiance.play('carte');
    jeuMain.forEach(({ b, place }, k) => {
      const ou = choix.indexOf(k), parent = ou < 0 ? place : emplacements[ou];
      if (b.parentNode !== parent) parent.append(b);
      b.setAttribute('aria-pressed', ou >= 0);
    });
  }
  if (t.cache) {
    const eclat = creer('img', 'eclat', $('jeu'));
    eclat.src = 'img/objet-2.webp';
    eclat.alt = '';
    $('jeu').onpointermove = e => {
      eclat.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%) rotate(-14deg)`;
      eclat.classList.add('visible');
      jeuMain.forEach(({ b }) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--ex', e.clientX - r.left + 'px');
        b.style.setProperty('--ey', e.clientY - r.top + 'px');
      });
    };
    $('jeu').onpointerdown = $('jeu').onpointermove;
  }
  const valider = action(t.action, async () => {
    if (!vivant()) return;
    if (choix.includes(null)) return void ($('notice').textContent = `Il faut ${n === 2 ? 'deux' : 'trois'} cartes sur le tapis.`);
    const juste = t.ordre ? t.solution.every((v, i) => choix[i] === v) : t.solution.every(v => choix.includes(v));
    const numero = partie;
    valider.disabled = true;
    $('jeu').inert = true;
    if (t.cache) choix.forEach(i => jeuMain[i].b.classList.add('revelee'));
    if (t.adversaire) for (const e of emplacements) {
      ambiance.play('sonnette');
      e.classList.add('frappe');
      await attendre(430);
    }
    if (juste && jeu.niveau === 4) for (const i of choix) {
      const { b } = jeuMain[i];
      b.classList.add('encre');
      ambiance.play('papier');
      await attendre(380);
      peindre(b, t.faces[i].slice(0, -1) + '♥');
      await attendre(380);
    }
    await attendre(500);
    if (numero !== partie) return;
    valider.disabled = false;
    $('jeu').inert = false;
    emplacements.forEach(e => e.classList.remove('frappe'));
    if (!juste) jeuMain.forEach(({ b }) => b.classList.remove('revelee'));
    juger(juste);
  });
}

/* ---------- Le caveau ---------- */

let parier;
function caveau() {
  const f = FINALE;
  return changer('caveau', f.decor, () => {
    let pose = 0;
    $('jeu').className = 'final';
    creer('h2', 'enseigne', $('jeu')).textContent = f.nom;
    morceau(f.decor, [490, 738, 556, 84], 'machoire');
    const r = monterRouleaux(f.fenetres, [1, 0, 2]);
    r.forEach(x => { x.e.disabled = true; x.e.setAttribute('aria-hidden', 'true'); });
    const alveoles = f.alveoles.map(a => placer(creer('i', 'alveole', $('monde')), a));
    const chances = () => 15 * (1 + pose);
    const plateau = creer('div', 'plateau', $('jeu'));
    const enigme = creer('p', 'enigme', plateau);
    enigme.setAttribute('aria-live', 'polite');
    const rang = creer('div', 'sceaux', plateau);
    const dessiner = () => {
      enigme.textContent = f.enigmes[pose];
      $('notice').textContent = `${chances()} % de chances de gagner`;
    };
    for (const i of [3, 1, 2, 0, 4]) {
      const b = creer('button', '', rang);
      b.innerHTML = `<img src="img/sceau-${i}.webp" alt="" draggable="false"><span>${SCEAUX[i]}</span>`;
      const essayer = () => {
        if (!vivant()) return;
        if (i !== f.ordre[pose]) {
          ambiance.play('faute');
          b.classList.remove('refus');
          void b.offsetWidth;
          b.classList.add('refus');
          enigme.textContent = 'Pas celui-là. ' + f.enigmes[pose];
          return;
        }
        alveoles[pose].style.backgroundImage = `url(img/sceau-${i}.webp)`;
        alveoles[pose].classList.add('plein');
        b.disabled = true;
        pose++;
        ambiance.play('bois');
        dessiner();
      };
      b.onclick = essayer;
      glisser(b, (x, y) => {
        const a = alveoles[pose]?.getBoundingClientRect();
        if (a && Math.hypot(x - a.left - a.width / 2, y - a.top - a.height / 2) < innerHeight * .2) essayer();
      });
    }
    dessiner();
    const miser = action('Miser les 60 000 €', () => {
      if (!vivant()) return;
      $('warning').textContent = `${chances()} chances sur cent de repartir avec 100 000 €. ${100 - chances()} de perdre les 60 000 et le reste.`;
      $('wager').returnValue = '';
      $('wager').showModal();
    });
    parier = async () => {
      if (!vivant()) return;
      const numero = partie, gagne = Math.random() < chances() / 100;
      clearInterval(horloge);
      jeu.actif = false;
      miser.disabled = true;
      rang.inert = true;
      $('notice').textContent = '';
      ambiance.play('levier');
      $('monde').classList.add('mache');
      for (let tour = 0; tour < 12; tour++) {
        r.forEach((x, i) => { if (tour < 6 + i * 3) x.avancer(); });
        ambiance.play('cran');
        await attendre(170);
      }
      for (const [i, x] of r.entries()) {
        const voulu = i === 2 && !gagne ? 1 : 0;
        x.avancer((voulu - x.valeur + 4) % 4 || 4);
        ambiance.play('bois');
        await attendre(620);
      }
      $('monde').classList.remove('mache');
      await attendre(700);
      if (numero !== partie) return;
      if (gagne) { jeu.niveau++; etat(); }
      else $('cash').textContent = '0 €';
      finir(gagne, 'La dernière étoile n’est jamais venue. La Dévoreuse a tout gardé.');
    };
    dire(f.usage);
  }, { baseY: f.regard, ampleur: .4 });
}
$('wager').onclose = () => $('wager').returnValue === 'oui' && parier?.();

/* ---------- Fins ---------- */

function finir(gagne, raison) {
  jeu.actif = false;
  clearInterval(horloge);
  clearInterval(frappe);
  for (const d of ['modal', 'wager']) if ($(d).open) { $(d).returnValue = ''; $(d).close(); }
  document.querySelector('.sceau')?.remove();
  $('jeu').inert = $('monde').inert = false;
  ambiance.play(gagne ? 'gagne' : 'faute');
  ambiance.tension(gagne ? 0 : .4);
  return changer(gagne ? 'libre' : 'perdu', gagne ? 'fin-libre' : 'fin-perdue', () => {
    const p = creer('div', 'epilogue', $('jeu'));
    p.innerHTML = gagne
      ? '<h2>La dette est rayée</h2><p>Trois étoiles. Le Patron compte ses 100 000 €, deux fois, et ne dit rien. Le mur du vestiaire s’est ouvert. Quelqu’un est sorti avant vous. L’oreillette se tait.</p>'
      : `<h2>La maison garde tout</h2><p>${raison} Votre manteau est déjà sur le crochet. Vos chaussures sont dessous.</p>`;
    const b = creer('button', 'etiquette', p);
    b.textContent = 'Signer une nouvelle dette';
    b.onclick = accueil;
  }, { ampleur: .3 });
}

/* ---------- Démarrage ---------- */

etat();
accueil();
addEventListener('load', () => setTimeout(() => {
  chargerRoue();
  for (const f of ['vestiaire-b', ...TABLES.map(t => t.decor), FINALE.decor]) new Image().src = `img/${f}.webp`;
}, 600));
