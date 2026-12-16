// Les conduits : il fait noir, cinq conduits partent de la salle et un seul mène à la mer.
// Le poisson n'a que trois bulles d'air : chacune envoie une onde, et ce qui revient dit ce qu'il y a au bout.
// Un mur répond sec, une grille en morceaux, la vase avale tout, la mer renvoie une houle lente.
// La rouille perce le conduit du haut dans celui du milieu : une onde envoyée dans l'un sonde aussi l'autre.
// Bien s'y prendre suffit toujours ; s'engager dans un conduit bouché coûte une minute.
import * as THREE from 'three'
import { plan, zone } from './scene.js'
import { diorama } from './trois.js'
import { decor5, REGLAGES, BUSES, FISSURE, Z_BUSE } from './decor5.js'
import { relief } from './relief.js'
import { decoupe, ROND, X, Y } from './peint.js'
import { charger, creerHeros, indices, piste, HOMARD as H, VOUS as P } from './monde.js'
import { chaqueImage, plusTard, anime, pause, entree } from './temps.js'
import { penalite } from './chrono.js'
import { etat, sauver } from './etat.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

const X0 = 420, Y0 = 540, AIR = 3, VITESSE = 1500, PERTE = 60
// bouche : où l'on entre ; dir : vers où file le conduit ; peint : un des trois conduits du dessin (on en voit le fond).
const MODELE = {
  plafond: { nom: 'La buse du plafond', bouche: [BUSES.plafond.x, BUSES.plafond.y], dir: [0, -1], z: Z_BUSE, zone: [BUSES.plafond.x - 85, 0, 170, BUSES.plafond.y + 50] },
  haut: { nom: 'Le conduit du haut', bouche: [1050, 232], dir: [1, 0], peint: true, h: 236, zone: [990, 107, 620, 250] },
  milieu: { nom: 'Le conduit du milieu', bouche: [1120, 540], dir: [1, 0], peint: true, h: 224, zone: [1060, 415, 620, 250] },
  bas: { nom: 'Le conduit du bas', bouche: [1050, 868], dir: [1, 0], peint: true, h: 242, zone: [990, 743, 620, 250] },
  sol: { nom: 'Le regard du sol', bouche: [BUSES.sol.x, BUSES.sol.y], dir: [0, 1], z: Z_BUSE, zone: [BUSES.sol.x - 85, BUSES.sol.y - 50, 170, 200] }
}
const FUITE = { haut: 'milieu', milieu: 'haut' }
const NATURES = {
  mur: { dit: 'un mur', fin: 1500, couleur: '#E9705C' },
  grille: { dit: 'une grille', fin: 1535, couleur: '#E9705C' },
  vase: { dit: 'de la vase', fin: 1560, couleur: '#9A7A48' },
  mer: { dit: 'la mer', fin: 2200, couleur: '#8FE3F2' }
}
const melanger = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]] } return l }
const majuscule = (s) => s[0].toUpperCase() + s.slice(1)

export async function salle5(finir) {
  await charger(5)
  // Une copie neuve à chaque visite : rien de la salle précédente (objets 3D, lampes) ne reste accroché en mémoire.
  const CONDUITS = structuredClone(MODELE)
  // --- Décor : le dessin 2D des conduits, en volume, au cadrage de l'aquarium (decor5.js) ---
  const d = await diorama(5, REGLAGES)
  const { orig } = await decor5(d)
  const { hemi, lampe, chaude } = d.lumieres
  lampe.intensity = 0; chaude.intensity = 0
  const heros = creerHeros(3, 8, [330, 380, 620, 720], [X0, Y0])
  const touches = plan('touches', 0, 20)

  // Ce qu'il y a au bout de chaque conduit : tiré à chaque partie. Une mer, une vase, une grille, deux murs.
  const ids = Object.keys(CONDUITS)
  // Le tirage est sauvegardé avec la partie : recharger la page ne change pas la solution, ni ce qu'on a déjà sondé.
  const NATURES_TIREES = ['mer', 'vase', 'grille', 'mur', 'mur']
  const memo = etat.conduits, valide = memo && memo.natures && ids.every((id) => NATURES[memo.natures[id]]) &&
    [...ids.map((id) => memo.natures[id])].sort().join() === [...NATURES_TIREES].sort().join()
  if (valide) ids.forEach((id) => Object.assign(CONDUITS[id], { nature: memo.natures[id], connu: false }))
  else melanger(NATURES_TIREES).forEach((n, i) => Object.assign(CONDUITS[ids[i]], { nature: n, connu: false }))
  const garder = () => { etat.conduits = { natures: Object.fromEntries(ids.map((id) => [id, CONDUITS[id].nature])), connus: ids.filter((id) => CONDUITS[id].connu), bulles, erreurs }; sauver() }
  const idMer = ids.find((id) => CONDUITS[id].nature === 'mer')
  const finDe = (c) => c.peint ? NATURES[c.nature].fin : c.nature === 'mer' ? 700 : 330 // px : où l'onde s'arrête
  const boutDe = (c) => c.peint ? [finDe(c), c.bouche[1]] : [c.bouche[0] + c.dir[0] * finDe(c), c.bouche[1] + c.dir[1] * finDe(c)]

  // --- Ce qu'on découvre au fond des conduits peints : caché tant qu'aucune onde ne l'a touché ---
  for (const id of ids) {
    const c = CONDUITS[id]; if (!c.peint) continue
    const gr = new THREE.Group()
    if (c.nature === 'grille') { const r = relief(decoupe(orig, [1535, 118, 130, 228], ROND), 130, 228, { pas: 3, rayon: 6, haut: 6, epaisseur: 0.05, couches: 2, tranche: '#3E4C4A' }); r.position.x = X(1600); gr.add(r) }
    if (c.nature === 'mur') { const r = relief(decoupe(orig, [1500, 432, 420, 220]), 420, 220, { pas: 6, rayon: 10, haut: 8, epaisseur: 0.12, couches: 2, tranche: '#5A2A20' }); r.position.x = X(1710); gr.add(r) }
    if (c.nature === 'vase') {
      const boue = new THREE.MeshStandardMaterial({ color: '#4E3E24', roughness: 1, emissive: '#2A1E0E', emissiveIntensity: 0.5 })
      for (const [dx, dy, r] of [[0, 0.5, 0.75], [0.7, 0.6, 0.6], [1.5, 0.55, 0.7], [2.4, 0.6, 0.65], [0.4, -0.1, 0.5], [1.9, 0, 0.55]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), boue); b.scale.set(1.3, 0.75, 0.6); b.position.set(X(1580) + dx, -dy, 0); gr.add(b) }
    }
    // Caché par une échelle minuscule, pas par visible = false : il est ainsi préparé (compilé, envoyé à la carte
    // graphique) dès le chargement, et l'afficher plus tard ne fige pas le jeu.
    gr.position.set(0, Y(c.bouche[1]), -1.2); gr.userData.ech = c.h / 230; gr.scale.setScalar(0.0001)
    gr.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true })
    c.fond = d.ajouter(gr)
  }

  // --- Lumières : la lueur du poisson, et un souffle à la bouche de chaque conduit (sa couleur dit ce qu'on sait) ---
  const lueur = d.lueur('#D8EEEE', 26, 7)
  for (const id of ids) {
    const c = CONDUITS[id]; c.lampe = d.lueur('#4B9AA9', 0, 6)
    c.lampe.placer(c.bouche[0] + (c.peint ? 60 : 0), c.bouche[1] - (c.peint ? 0 : c.dir[1] * 40), c.peint ? -0.2 : -0.4)
  }
  // Les lampes du fond des conduits peints : prêtes dès le début, éteintes (même raison que les ondes, plus bas).
  for (const id of ids) { const c = CONDUITS[id]; if (!c.peint) continue; c.lampeFond = d.lueur('#E9705C', 0, c.nature === 'mer' ? 8 : 4); if (c.nature === 'mer') c.lampeFond.placer(1880, c.bouche[1], -0.6); else c.lampeFond.placer(1530, c.bouche[1], 0.2) }
  let occupe = false, parti = false, jour = 0, bulles = AIR, fuiteVue = false, plusDAir = false, erreurs = 0
  if (valide) { bulles = Math.max(0, Math.min(AIR, Number.isInteger(memo.bulles) ? memo.bulles : AIR)); erreurs = Number.isInteger(memo.erreurs) ? memo.erreurs : 0; plusDAir = !bulles }

  // --- Les bulles d'air : elles flottent au-dessus du poisson ; chaque onde en consomme une ---
  const verre = new THREE.MeshStandardMaterial({ color: '#DFF6F8', transparent: true, opacity: 0.5, roughness: 0.05, emissive: '#8FD3DC', emissiveIntensity: 0.6, depthWrite: false })
  const blanc = new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
  const reserve = Array.from({ length: AIR }, () => {
    const g = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), verre), r = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), blanc)
    r.position.set(-0.06, 0.07, 0.12); g.add(s, r); s.renderOrder = r.renderOrder = 15
    return d.ajouter(g)
  })
  const souffler = async () => {
    const g = reserve[bulles - 1]; bulles--; g.userData.partie = true; sons.bulle(1.3); majZones(); garder()
    const a = g.position.clone(), b = d.versMonde(heros.x + 70 * (heros.sens || 1), heros.y - 10, -0.5)
    await anime(0.35, (k) => { g.position.lerpVectors(a, b, k); g.scale.setScalar(1 + k * 1.4) })
    g.visible = false; sons.grosseBulle()
  }

  // --- Les ondes : des arcs de lumière qui suivent un chemin (une ligne brisée, en px) ---
  const ondes = [], nuage = []
  const COULEURS = { houle: '#4B9AA9', retour: '#E9705C', onde: '#EADFCB', vase: '#9A7A48' }
  // Fluidité : toutes les ondes (arcs et lampe) sont créées au chargement, puis prêtées et rendues.
  // Ajouter une lampe en cours de jeu force la carte graphique à tout recompiler : c'était le gel à chaque onde.
  const ARCS = [0.92, 0.68, 0.44].map((r) => new THREE.TorusGeometry(r, 0.05, 6, 24, 1.5))
  const reserveOndes = Array.from({ length: 10 }, (_, i) => {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: COULEURS.onde })
    ARCS.forEach((geo) => g.add(new THREE.Mesh(geo, mat)))
    // Quatre ondes seulement portent une lampe : chaque lampe se paie à chaque image, sur tout l'écran.
    g.lampe = i < 2 ? g.add(new THREE.PointLight(COULEURS.onde, 0, 5, 1.6)).children.at(-1) : null; g.mat = mat
    g.scale.setScalar(0.0001); g.libre = true
    return d.ajouter(g)
  })
  const dessinerOnde = (o) => {
    const g = reserveOndes.find((x) => x.libre); if (!g) return null
    const coul = o.genre === 'houle' ? COULEURS.houle : o.retour ? COULEURS.retour : COULEURS.onde, n = { hache: 1, houle: 3 }[o.genre] || 2, ep = { sec: 2.2, houle: 1.3 }[o.genre] || 1
    g.libre = false; g.mat.color.set(coul); if (g.lampe) { g.lampe.color.set(coul); g.lampe.intensity = 8 }
    g.children.forEach((m, j) => { if (m.isMesh) { m.visible = j < n; m.scale.set(1, 1, ep) } })
    g.scale.setScalar(1)
    return g
  }
  const rendreOnde = (g) => { if (!g) return; g.libre = true; if (g.lampe) g.lampe.intensity = 0; g.scale.setScalar(0.0001) }
  const flocons = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: '#9A7A48', roughness: 1, transparent: true, opacity: 0, depthWrite: false })); m.scale.setScalar(0.0001); return d.ajouter(m) })
  const longueur = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)
  // dedans : le chemin commence déjà dans un conduit (la fuite) ; sinon, le premier tronçon va du poisson à la bouche.
  const lancer = (pts, genre, { retour = false, retard = 0, vitesse = VITESSE, dedans = false, z = -0.8 } = {}) => new Promise((fin) => {
    const p = retour ? [...pts].reverse() : pts, L = longueur(p)
    ondes.push({ pts: p, L, t: -retard, duree: L / vitesse, genre, retour, dedans, z, fin })
  })
  const chemin = (c) => [[heros.x, heros.y], c.bouche, boutDe(c)]
  const cheminFuite = (de, vers) => [[FISSURE[0], CONDUITS[de].bouche[1]], [FISSURE[0], CONDUITS[vers].bouche[1]], boutDe(CONDUITS[vers])]

  chaqueImage((t, dt) => {
    for (let i = ondes.length - 1; i >= 0; i--) {
      const o = ondes[i]; o.t += dt
      if (o.t >= o.duree) { ondes.splice(i, 1); rendreOnde(o.g); o.fin(); continue }
      if (o.t < 0) continue
      // Où en est l'onde sur sa ligne brisée, et dans quel sens elle file.
      let s = o.t / o.duree * o.L, j = 0
      for (; j < o.pts.length - 2; j++) { const seg = Math.hypot(o.pts[j + 1][0] - o.pts[j][0], o.pts[j + 1][1] - o.pts[j][1]); if (s <= seg) break; s -= seg }
      const [ax, ay] = o.pts[j], [bx, by] = o.pts[j + 1], l = Math.hypot(bx - ax, by - ay) || 1, x = ax + (bx - ax) * s / l, y = ay + (by - ay) * s / l, a = Math.atan2(by - ay, bx - ax)
      // Dans la salle, l'onde passe du plan du poisson à celui des conduits ; dedans, elle reste à leur profondeur.
      const salle = !o.dedans && (o.retour ? j === o.pts.length - 2 : j === 0), kz = o.retour ? 1 - s / l : s / l
      if (o.g === undefined) o.g = dessinerOnde(o)
      if (!o.g) continue
      o.g.position.copy(d.versMonde(x - Math.cos(a) * 70, y - Math.sin(a) * 70, salle ? o.z * kz : o.z))
      o.g.rotation.z = -a - 0.75
    }
    // La vase : un nuage brun qui gonfle et retombe, au bout du conduit.
    for (let i = nuage.length - 1; i >= 0; i--) {
      const b = nuage[i]; b.t += dt; if (b.t < 0) continue
      const k = b.t / 1.8; if (k >= 1) { b.m.scale.setScalar(0.0001); b.m.material.opacity = 0; nuage.splice(i, 1); continue }
      b.m.scale.setScalar(0.3 + k * 1.4); b.m.material.opacity = 0.7 * (1 - k); b.m.position.y += dt * 0.15
    }
    lueur.placer(heros.x, heros.y, 1.6)
    reserve.forEach((g, i) => { if (!g.userData.partie) { g.visible = i < bulles; g.position.copy(d.versMonde(heros.x - 40 + i * 40, heros.y - 85 - Math.sin(t * 2.2 + i * 1.3) * 7, -0.5)) } })
    ids.forEach((id, i) => {
      const c = CONDUITS[id]
      if (!c.connu) { c.lampe.color.set('#4B9AA9'); c.lampe.intensity = 3 + 1.6 * Math.sin(t * 1.4 + i * 2.1) }
      else { c.lampe.color.set(NATURES[c.nature].couleur); c.lampe.intensity = c.nature === 'mer' ? 9 + 3 * Math.sin(t * 2.4) : 3.5 }
    })
    hemi.intensity = 0.05 + jour * 1.4
  })

  // --- Ce que renvoie le bout d'un conduit (l'onde vient d'y arriver par le chemin pts) ---
  async function repondre(id, pts, dedans) {
    const c = CONDUITS[id], o = { dedans }, qui = c.nom.toLowerCase()
    if (c.nature === 'mur') { sons.cran(); bruitage(`[${qui} : TOC, un écho net]`); await lancer(pts, 'sec', { ...o, retour: true, vitesse: VITESSE * 1.3 }) }
    else if (c.nature === 'grille') {
      for (let i = 0; i < 3; i++) plusTard(sons.tinte, i * 110)
      bruitage(`[${qui} : tac-tac-tac, un écho haché]`)
      await Promise.all([0, 0.17, 0.34].map((r) => lancer(pts, 'hache', { ...o, retour: true, retard: r })))
    } else if (c.nature === 'vase') {
      sons.bouchon(); bruitage(`[${qui} : floc… puis plus rien]`)
      const [bx, by] = pts.at(-1)
      flocons.forEach((m, i) => { m.position.copy(d.versMonde(bx + (Math.random() - 0.5) * 120, by + (Math.random() - 0.5) * 80, c.z ?? -0.8)); nuage.push({ m, t: -i * 0.08 }) })
      await pause(1.4)
    } else {
      await pause(0.6); bruitage(`[${qui} : pas d'écho… une houle lente revient]`)
      await Promise.all([0, 1, 2].map((i) => pause(i * 0.9).then(() => { sons.clapot(); return lancer(pts, 'houle', { ...o, retour: true, vitesse: 700 }) })))
    }
    reveler(id)
  }
  function reveler(id) {
    const c = CONDUITS[id]; if (c.connu) return
    c.connu = true; if (c.fond) c.fond.scale.set(1, c.fond.userData.ech, 1)
    if (c.lampeFond) { c.lampeFond.color.set(NATURES[c.nature].couleur); c.lampeFond.intensity = c.nature === 'mer' ? 6 : 2.5 }
    majZones(); garder()
  }

  // --- Sonder : une bulle, une onde (et la rouille en fait passer une partie dans le conduit voisin) ---
  async function sonder(id) {
    const c = CONDUITS[id]
    occupe = true; heros.vigueur = 1; heros.sens = c.bouche[0] >= heros.x ? 1 : -1
    await souffler()
    bruitage(bulles ? `[onde — encore ${bulles} bulle${bulles > 1 ? 's' : ''} d'air]` : "[onde — c'était la dernière bulle d'air]")
    const pts = chemin(c), taches = [lancer(pts, 'onde').then(() => repondre(id, pts, false))]
    const autre = FUITE[id]
    if (autre) {
      const jusque = longueur([pts[0], pts[1], [FISSURE[0], c.bouche[1]]]) / VITESSE, pf = cheminFuite(id, autre)
      taches.push(pause(jusque).then(() => lancer(pf, 'onde', { dedans: true })).then(() => repondre(autre, pf, true)))
    }
    await Promise.all(taches)
    heros.vigueur = 0; occupe = false
    if (autre && !fuiteVue) { fuiteVue = true; await parler([P, "Mon onde est passée par la rouille ! J'entends aussi le conduit d'à côté."], [P, 'Deux conduits pour une bulle. Voilà qui est économique.']) }
    if (CONDUITS[idMer].connu) return parler([P, `La houle ! Elle vient de ${CONDUITS[idMer].nom.toLowerCase()}.`])
    if (!bulles && !plusDAir) { plusDAir = true; await parler([P, "Plus d'air pour sonder. Maintenant, il faut réfléchir."], [H, "Et si tu te trompes de trou, c'est une minute de perdue. Le chef, lui, ne se trompe jamais de casserole."]) }
  }

  // --- S'engager : la mer, c'est gagné ; un conduit bouché, une bosse et une minute de perdue ---
  async function engager(id) {
    const c = CONDUITS[id], [mx, my] = c.bouche, [dx, dy] = c.dir
    occupe = true; Object.assign(heros, { fixe: true, sens: mx >= heros.x ? 1 : -1, vigueur: 1 })
    const { x, y } = heros
    await anime(0.7, (k) => { heros.x = x + (mx - x) * k; heros.y = y + (my - y) * k })
    heros.sens = 1; heros.rot = dy * 90 // il pique vers le haut ou vers le bas, ou file droit
    if (c.nature === 'mer') {
      parti = true
      anime(1.6, (k) => { jour = k * 0.8 })
      await anime(1.6, (k) => { heros.x = mx + dx * 1050 * k; heros.y = my + dy * 1050 * k }, entree)
      return finir()
    }
    const arret = c.peint ? finDe(c) - 130 - mx : 200
    await anime(0.5, (k) => { heros.x = mx + dx * arret * k; heros.y = my + dy * arret * k }, entree)
    sons.cran(); bruitage('[BONK]'); heros.vigueur = 0; heros.tremble = 1
    erreurs++; penalite(PERTE); reveler(id)
    const choc = { mur: 'Un mur. Mon nez confirme.', grille: 'Une grille. Je passe la tête, pas le reste.', vase: "De la vase jusqu'aux ouïes. Je ressors à reculons." }[c.nature]
    const moqueries = [[H, 'Une minute, gamin. Le chef, lui, ne perd pas une minute.'], [H, 'Tu sondes, ou tu te cognes ? Il faut choisir.'], [H, 'Encore une minute. À ce rythme, tu seras servi tiède.']]
    await pause(0.3); heros.tremble = 0
    await parler([P, choc], moqueries[Math.min(erreurs - 1, moqueries.length - 1)])
    await anime(0.8, (k) => { heros.x = mx + dx * arret * (1 - k) + (X0 - mx) * k; heros.y = my + dy * arret * (1 - k) + (Y0 - my) * k })
    heros.rot = 0; heros.fixe = false; heros.vx = heros.vy = 0; occupe = false
  }

  // --- Les zones : leur nom dit ce qu'on sait, et ce que coûtera le clic ---
  function choisir(id) {
    const c = CONDUITS[id]
    if (occupe || parti) return
    if (c.connu && c.nature !== 'mer') return parler([P, `${majuscule(NATURES[c.nature].dit)}. Je le sais déjà, merci.`])
    if (c.connu || !bulles) return engager(id)
    return sonder(id)
  }
  const zones = {}
  function majZones() {
    for (const id of ids) {
      const c = CONDUITS[id], z = zones[id]; if (!z) continue
      const nom = c.connu ? (c.nature === 'mer' ? `${c.nom} : la mer ! Y aller` : `${c.nom} : ${NATURES[c.nature].dit}`)
        : bulles ? `${c.nom} : envoyer une onde (${bulles} bulle${bulles > 1 ? 's' : ''})` : `${c.nom} : y aller sans savoir`
      z.dataset.nom = nom; z.setAttribute('aria-label', nom)
      z.classList.toggle('sortie', c.connu && c.nature === 'mer')
    }
  }
  for (const id of ids) {
    const c = CONDUITS[id]
    zones[id] = zone(touches, 'c' + id, c.nom, c.zone, () => choisir(id))
    zones[id].dataset.z = c.peint ? -0.8 : Z_BUSE
  }
  majZones()
  // Reprise de partie : ce qu'on avait déjà découvert est de nouveau visible.
  if (valide && Array.isArray(memo.connus)) for (const id of memo.connus) if (CONDUITS[id]) reveler(id)
  garder()
  piste(touches, 'rouille', 'Une plaque de rouille, entre deux conduits', [FISSURE[0] - 70, FISSURE[1] - 45, 140, 90], () => parler(
    [P, "La rouille a rongé le métal. Le conduit du haut et celui du milieu sont percés l'un dans l'autre."],
    [P, "Ce qui passe dans l'un passe un peu dans l'autre. Une onde, par exemple."]
  ), [P, 'La rouille. Un trou entre le haut et le milieu.'])
  document.querySelector('#z-rouille').dataset.z = -1.45

  const INDICES = [
    [[H, "Trois bulles d'air, gamin. Une onde par bulle, et cinq trous. Fais le compte avant de souffler."]],
    [[H, 'Un mur répond TOC. Une grille répond en morceaux. La vase avale tout et ne rend rien. La mer, elle, te renvoie une houle lente.']],
    [[H, "Regarde la rouille entre le conduit du haut et celui du milieu. Ils sont percés l'un dans l'autre : une onde pour deux."]],
    [[H, `La mer, c'est ${CONDUITS[idMer].nom.toLowerCase()}. Ne me remercie pas, ça me gêne.`]]
  ]
  return {
    aider: () => indices('s5', INDICES),
    debut: () => parler([P, 'Il fait noir. Complètement noir. Même mes écailles ont peur.'], [P, "Cinq trous. Et trois bulles d'air en réserve : une onde chacune. Il va falloir viser juste."])
  }
}
