// Les conduits : il fait noir, cinq conduits partent de la salle et un seul mène à la mer.
// Le poisson n'a qu'une bulle d'air (et une autre, cachée) : chacune envoie une onde, et ce qui revient dit ce qu'il y a au bout.
// Qui fouille en sait plus : chaque bouche porte la trace de ce qu'il y a derrière, le courant file vers la mer,
// trois bouts du plan de l'égoutier barrent des conduits, et une poche d'air cachée rend une bulle.
// Un mur répond sec, une grille en morceaux, la vase avale tout, la mer renvoie une houle lente.
// Une onde ne sonde que le conduit visé : pour en savoir plus, il faut observer et fouiller.
// Bien s'y prendre suffit toujours ; s'engager dans un conduit bouché coûte une minute.
import * as THREE from 'three'
import { plan, zone } from './scene.js'
import { diorama } from './trois.js'
import { decor5, REGLAGES, BUSES, FISSURE, Z_BUSE } from './decor5.js'
import { relief } from './relief.js'
import { decoupe, ROND, X, Y } from './peint.js'
import { charger, creerHeros, indices, dire, piste, HOMARD as H, VOUS as P } from './monde.js'
import { chaqueImage, plusTard, anime, pause, entree } from './temps.js'
import { penalite } from './chrono.js'
import { etat, sauver, marquer } from './etat.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

const X0 = 420, Y0 = 540, AIR = 1, VITESSE = 1500, PERTE = 60
// bouche : où l'on entre ; dir : vers où file le conduit ; peint : un des trois conduits du dessin (on en voit le fond).
const MODELE = {
  plafond: { nom: 'La buse du plafond', bouche: [BUSES.plafond.x, BUSES.plafond.y], dir: [0, -1], z: Z_BUSE, zone: [BUSES.plafond.x - 85, 0, 170, BUSES.plafond.y + 50] },
  haut: { nom: 'Le conduit du haut', bouche: [1050, 232], dir: [1, 0], peint: true, h: 236, zone: [990, 107, 620, 250] },
  milieu: { nom: 'Le conduit du milieu', bouche: [1120, 540], dir: [1, 0], peint: true, h: 224, zone: [1060, 415, 620, 250] },
  bas: { nom: 'Le conduit du bas', bouche: [1050, 868], dir: [1, 0], peint: true, h: 242, zone: [990, 743, 620, 250] },
  sol: { nom: 'Le regard du sol', bouche: [BUSES.sol.x, BUSES.sol.y], dir: [0, 1], z: Z_BUSE, zone: [BUSES.sol.x - 85, BUSES.sol.y - 50, 170, 200] }
}
const NATURES = {
  mur: { dit: 'un mur', fin: 1500, couleur: '#E9705C', trace: 'un bord propre, rien dessus', plan: '« muré »' },
  grille: { dit: 'une grille', fin: 1535, couleur: '#E9705C', trace: 'des taches de rouille en losanges', plan: '« grille »' },
  vase: { dit: 'de la vase', fin: 1560, couleur: '#9A7A48', trace: 'une coulure brune, qui sent la vase', plan: '« envasé »' },
  mer: { dit: 'la mer', fin: 2200, couleur: '#8FE3F2', trace: 'des petits coquillages collés, et du sel blanc' }
}
// Les trois bouts du plan de l'égoutier, cachés dans la salle (px), et la poche d'air derrière sa grille.
const BOUTS = [
  { id: 'gravats', nom: 'Sous les gravats', x: 250, y: 1040, z: -1.3, rot: 0.4 },
  { id: 'echelle', nom: "Coincé dans l'échelle", x: 395, y: 600, z: -2.05, rot: -0.25 },
  { id: 'pied', nom: 'Au pied du regard', x: 810, y: 985, z: -1.45, rot: 0.15 },
  // Fausse piste : un bout d'un autre plan (celui du restaurant), quadrillé, à l'encre bleue. Il barre la mer.
  { id: 'faux', nom: 'Coincé contre le pilier', x: 905, y: 700, z: -1.95, rot: -0.3, faux: true }
]
const SORTIE = [560, 455] // la flèche peinte « SORTIE » (px) : un vieux marquage d'égoutier, vers un conduit muré
const POCHE = { x: 790, y: 330, z: -2.45 }
// La flèche « SORTIE » peinte au pochoir, tournée de l'angle a (radians, à l'écran) vers sa cible.
function fleche(a) {
  const c = document.createElement('canvas'); c.width = 440; c.height = 280; const g = c.getContext('2d')
  g.globalAlpha = 0.85; g.fillStyle = '#E8D27A'; g.font = 'bold 54px Impact, "Londrina Solid", sans-serif'; g.textAlign = 'center'; g.fillText('SORTIE', 220, 70)
  g.translate(220, 170); g.rotate(a); g.fillRect(-90, -14, 130, 28); g.beginPath(); g.moveTo(40, -44); g.lineTo(100, 0); g.lineTo(40, 44); g.closePath(); g.fill()
  return c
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
  const memo = etat.conduits, valide = memo && memo.natures && ids.every((id) => typeof memo.natures[id] === 'string' && Object.hasOwn(NATURES, memo.natures[id])) &&
    [...ids.map((id) => memo.natures[id])].sort().join() === [...NATURES_TIREES].sort().join()
  if (valide) ids.forEach((id) => Object.assign(CONDUITS[id], { nature: memo.natures[id], connu: false }))
  else melanger(NATURES_TIREES).forEach((n, i) => Object.assign(CONDUITS[ids[i]], { nature: n, connu: false }))
  const garder = () => { etat.conduits = { natures: Object.fromEntries(ids.map((id) => [id, CONDUITS[id].nature])), connus: ids.filter((id) => CONDUITS[id].connu || id === enCours), bulles, erreurs, bouts: [...trouves], poche, plan: pieces.filter((p) => !p.place).map((p) => p.id) }; sauver() }
  const idMer = ids.find((id) => CONDUITS[id].nature === 'mer')
  const finDe = (c) => c.peint ? NATURES[c.nature].fin : c.nature === 'mer' ? 700 : 330 // px : où l'onde s'arrête
  const boutDe = (c) => c.peint ? [finDe(c), c.bouche[1]] : [c.bouche[0] + c.dir[0] * finDe(c), c.bouche[1] + c.dir[1] * finDe(c)]

  // Une pastille ovale qui bouche le fond d'un tube : quelques briques, ou de la vase avec sa ligne de surface.
  const pastille = (nature) => {
    const cv = document.createElement('canvas'); cv.width = 130; cv.height = 228; const g = cv.getContext('2d')
    g.beginPath(); g.ellipse(65, 114, 62, 111, 0, 0, Math.PI * 2); g.clip()
    if (nature === 'mur') {
      g.fillStyle = '#4A2620'; g.fillRect(0, 0, 130, 228); g.strokeStyle = '#2A1410'; g.lineWidth = 3
      for (let y = 0, r = 0; y < 228; y += 26, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(130, y); g.stroke(); for (let x = r % 2 ? 22 : 0; x < 130; x += 44) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 26); g.stroke() } }
    } else {
      g.fillStyle = '#1E2A28'; g.fillRect(0, 0, 130, 228); g.fillStyle = '#4A3A22'; g.beginPath(); g.moveTo(0, 90)
      for (let x = 0; x <= 130; x += 10) g.lineTo(x, 90 + Math.sin(x / 13) * 6)
      g.lineTo(130, 228); g.lineTo(0, 228); g.fill(); g.strokeStyle = '#7A6240'; g.lineWidth = 3; g.beginPath()
      for (let x = 0; x <= 130; x += 10) g[x ? 'lineTo' : 'moveTo'](x, 90 + Math.sin(x / 13) * 6)
      g.stroke()
    }
    g.lineWidth = 8; g.strokeStyle = '#00000066'; g.beginPath(); g.ellipse(65, 114, 62, 111, 0, 0, Math.PI * 2); g.stroke() // l'ombre du bord
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace
    return new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.28), new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.5, roughness: 1 }))
  }
  // --- Ce qu'on découvre au fond des conduits peints : caché tant qu'aucune onde ne l'a touché ---
  for (const id of ids) {
    const c = CONDUITS[id]; if (!c.peint) continue
    const gr = new THREE.Group()
    if (c.nature === 'grille') { const r = relief(decoupe(orig, [1535, 118, 130, 228], ROND), 130, 228, { pas: 3, rayon: 6, haut: 6, epaisseur: 0.05, couches: 2, tranche: '#3E4C4A' }); r.position.x = X(1600); gr.add(r) }
    // Le mur et la vase : une simple pastille au fond du tube, au gabarit de la grille (retour de test : plus sobre).
    if (c.nature === 'mur' || c.nature === 'vase') { const p = pastille(c.nature); p.position.x = X(NATURES[c.nature].fin + 65); gr.add(p) }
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
  let enCours = null // le conduit qu'une onde est en train de sonder : rechargé, il est révélé (la bulle est déjà payée)
  let occupe = false, parti = false, jour = 0, bulles = AIR, plusDAir = false, erreurs = 0, poche = false
  const trouves = new Set()
  if (valide) {
    poche = memo.poche === true
    if (Array.isArray(memo.bouts)) memo.bouts.forEach((b) => { if (BOUTS.some((x) => x.id === b)) trouves.add(b) })
    bulles = Math.max(0, Math.min(AIR + (poche ? 1 : 0), Number.isInteger(memo.bulles) ? memo.bulles : AIR)); erreurs = Number.isInteger(memo.erreurs) ? memo.erreurs : 0; plusDAir = !bulles
  }

  // --- Les traces sur les bouches : ce qu'il y a au bout laisse sa marque au bord (un mur, rien) ---
  // Où poser une trace : sur le bord de l'ovale peint (a : angle, à l'écran), ou sur la collerette d'une buse.
  const surBord = (c, a, r = 1) => c.peint
    ? d.versMonde(c.bouche[0] + 92 * r * Math.cos(a), c.bouche[1] + (c.h / 2 + 4) * r * Math.sin(a), -0.95)
    : new THREE.Vector3(X(c.bouche[0]) + Math.cos(a) * 0.7 * r, Y(c.bouche[1]), Z_BUSE + Math.sin(a) * 0.7 * r)
  const matTrace = (color, emissive, k = 0.35) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, emissive, emissiveIntensity: k, side: THREE.DoubleSide })
  const coquille = matTrace('#E8E0CC', '#8C877A', 0.45), sel = matTrace('#F6F6F0', '#B8BCB8', 0.5), boue = matTrace('#5A4222', '#2E2010', 0.5), rouille = matTrace('#A4522C', '#6A2C10', 0.55)
  const GEO = { coquille: new THREE.ConeGeometry(0.045, 0.07, 7), sel: new THREE.CircleGeometry(0.06, 9), coulure: new THREE.CapsuleGeometry(0.03, 1, 4, 8), losange: new THREE.PlaneGeometry(0.075, 0.075) }
  for (const id of ids) {
    const c = CONDUITS[id], gr = new THREE.Group(), n = c.nature
    // Sur l'ovale peint, l'arc bas-gauche (on le voit le mieux) ; sur une buse, l'avant de la collerette.
    const arc = (i, nb) => c.peint ? Math.PI * (0.55 + 0.6 * i / (nb - 1)) : Math.PI * (0.15 + 0.7 * i / (nb - 1))
    if (n === 'mer') {
      for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(GEO.coquille, coquille); m.position.copy(surBord(c, arc(i, 9) + Math.sin(i * 7) * 0.05, 1 + Math.sin(i * 3.1) * 0.05)); m.rotation.set(c.peint ? Math.PI / 2 : 0, 0, i); m.scale.setScalar(0.8 + (i % 3) * 0.25); gr.add(m) }
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(GEO.sel, sel); m.position.copy(surBord(c, arc(i, 6) + 0.12, 0.97)); m.position.z += 0.01; if (!c.peint) m.rotation.x = -Math.PI / 2; m.scale.set(1 + (i % 2), 0.6, 1); gr.add(m) }
    }
    if (n === 'vase') {
      for (let i = 0; i < 4; i++) {
        const l = 0.15 + (i % 3) * 0.12, m = new THREE.Mesh(GEO.coulure, boue), p = surBord(c, c.peint ? Math.PI * (0.62 + 0.1 * i) : Math.PI * (0.25 + 0.17 * i))
        m.scale.set(1, l, 0.5); m.position.set(p.x, p.y - l / 2 - 0.03, p.z + 0.02); gr.add(m)
      }
    }
    if (n === 'grille') {
      for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(GEO.losange, rouille); m.position.copy(surBord(c, arc(i, 7), 1 + (i % 2 ? 0.06 : -0.04))); m.position.z += 0.02; if (!c.peint) m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 4; gr.add(m) }
    }
    d.ajouter(gr)
  }

  // --- Le courant : quelques grains flottent devant chaque bouche ; seule celle de la mer les aspire ---
  const matGrain = new THREE.MeshStandardMaterial({ color: '#D8CFAE', roughness: 1, emissive: '#8A8470', emissiveIntensity: 0.6, transparent: true })
  const geoGrain = new THREE.SphereGeometry(0.032, 6, 5)
  const grains = []
  for (const id of ids) {
    const c = CONDUITS[id], [bx, by] = c.bouche
    for (let i = 0; i < 6; i++) {
      // Point de départ : dans la salle, devant la bouche ; point d'arrivée (la mer seulement) : dedans.
      const depart = c.peint ? [bx - 120 - Math.random() * 110, by + (Math.random() - 0.5) * 200, -0.5]
        : [bx + (Math.random() - 0.5) * 170, by - c.dir[1] * (70 + Math.random() * 110), Z_BUSE + 0.25 + Math.random() * 0.3]
      const arrivee = c.peint ? [bx + 40, by + (depart[1] - by) * 0.3, -1.15] : [bx + (depart[0] - bx) * 0.2, by + c.dir[1] * 60, Z_BUSE]
      const m = new THREE.Mesh(geoGrain, matGrain); m.scale.setScalar(0.7 + Math.random() * 0.8)
      grains.push({ m: d.ajouter(m), mer: c.nature === 'mer', depart, arrivee, k: i / 6, ph: Math.random() * 6 })
    }
  }
  const bougerGrains = (t, dt) => {
    for (const g of grains) {
      if (g.mer) {
        // Aspiré : il glisse de plus en plus vite vers la bouche, s'y efface, et un autre arrive.
        g.k = (g.k + dt * 0.22) % 1; const e = g.k * g.k
        g.m.position.copy(d.versMonde(g.depart[0] + (g.arrivee[0] - g.depart[0]) * e, g.depart[1] + (g.arrivee[1] - g.depart[1]) * e + Math.sin(t * 2 + g.ph) * 6 * (1 - e), g.depart[2] + (g.arrivee[2] - g.depart[2]) * e))
        g.m.visible = g.k > 0.04 && g.k < 0.94
      } else g.m.position.copy(d.versMonde(g.depart[0] + Math.sin(t * 0.5 + g.ph) * 14, g.depart[1] + Math.sin(t * 0.37 + g.ph * 2) * 18, g.depart[2]))
    }
  }

  // --- Le plan de l'égoutier, en trois morceaux : chacun barre un conduit bouché ---
  // Il reste toujours deux conduits possibles : la mer, et la vase. Une seule onde suffit alors à trancher.
  const garde = ids.find((id) => CONDUITS[id].nature === 'vase')
  const barrables = ids.filter((id) => id !== idMer && id !== garde)
  const papier = (() => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; const g = cv.getContext('2d')
    g.fillStyle = '#D9CCA6'; g.beginPath(); g.moveTo(4, 10); g.lineTo(60, 2); g.lineTo(124, 12); g.lineTo(118, 50); g.lineTo(126, 90); g.lineTo(50, 94); g.lineTo(2, 86); g.lineTo(10, 46); g.closePath(); g.fill()
    g.strokeStyle = '#B9A87E'; g.lineWidth = 2; g.beginPath(); g.moveTo(62, 6); g.lineTo(58, 92); g.stroke() // un pli, rien d'autre (retour de test : pas de dessin)
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx
  })()
  const matPapier = new THREE.MeshStandardMaterial({ map: papier, transparent: true, alphaTest: 0.5, roughness: 1, emissive: '#6E644C', emissiveIntensity: 0.35, side: THREE.DoubleSide })
  const quadrille = (() => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; const g = cv.getContext('2d')
    g.fillStyle = '#EEF0EA'; g.beginPath(); g.moveTo(6, 6); g.lineTo(122, 4); g.lineTo(116, 46); g.lineTo(124, 92); g.lineTo(8, 90); g.lineTo(2, 50); g.closePath(); g.fill()
    g.strokeStyle = '#9DB4CC'; g.lineWidth = 1; for (let i = 12; i < 128; i += 12) { g.beginPath(); g.moveTo(i, 4); g.lineTo(i, 92); g.stroke() } for (let j = 12; j < 96; j += 12) { g.beginPath(); g.moveTo(2, j); g.lineTo(124, j); g.stroke() }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx
  })()
  // Dans le noir, un bout de papier ne se voit pas : il faut que la lueur du poisson passe tout près.
  for (const b of BOUTS) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), b.faux ? new THREE.MeshStandardMaterial({ map: quadrille, transparent: true, alphaTest: 0.5, roughness: 1, emissive: '#5C6470', emissiveIntensity: 0, side: THREE.DoubleSide }) : matPapier.clone()) // chacun le sien : il s'efface seul
    m.material.emissiveIntensity = 0; m.material.color.setScalar(0.08)
    m.position.copy(d.versMonde(b.x, b.y, b.z)); m.rotation.set(b.id === 'gravats' ? -0.9 : 0, 0, b.rot)
    b.m = d.ajouter(m); b.vu = trouves.has(b.id); if (trouves.has(b.id)) m.visible = false
  }
  const eclairer = (t) => {
    for (const b of BOUTS) {
      if (trouves.has(b.id)) continue
      // Éclairé à pleine force à moins de 220 px du poisson, plus du tout au-delà de 420 px.
      const l = Math.max(0, Math.min(1, (420 - Math.hypot(b.x - heros.x, b.y - heros.y)) / 200)), scint = 0.75 + 0.25 * Math.sin(t * 5 + b.x)
      b.m.material.color.setScalar(0.08 + 0.92 * l); b.m.material.emissiveIntensity = 0.5 * l * scint
      if (!b.vu && l > 0.3) { b.vu = true; if (b.zone) b.zone.hidden = false; sons.tinte?.() }
    }
  }

  // --- Recoller le plan : chaque bout trouvé doit retrouver sa place sur le carton, où le dessin a déteint ---
  // Le carton garde la trace du dessin (les cinq conduits), pas les croix : c'est le bout bien placé qui dit lequel est barré.
  const S = 1 / 3, LP = 640, HP = 360, HB = 190 // plan à l'échelle 1/3 (px de la salle), et le bac à bouts en dessous
  const dessiner = (g, encre, ep) => {
    g.strokeStyle = encre; g.lineWidth = ep; g.lineCap = 'round'
    for (const id of ids) {
      const c = CONDUITS[id], x = c.bouche[0] * S, y = c.bouche[1] * S
      if (c.peint) {
        const ry = c.h / 2 * S, rx = 92 * S
        g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.stroke()
        g.beginPath(); g.moveTo(x, y - ry); g.lineTo(LP, y - ry); g.moveTo(x, y + ry); g.lineTo(LP, y + ry); g.stroke()
      } else {
        const r = 26, bout = c.dir[1] < 0 ? 0 : HP
        g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2); g.stroke()
        g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - r, bout); g.moveTo(x + r, y); g.lineTo(x + r, bout); g.stroke()
      }
    }
    // Deux repères : la petite grille du mur, et la plaque de rouille entre deux conduits.
    const px = POCHE.x * S, py = POCHE.y * S; g.strokeRect(px - 10, py - 10, 20, 20); g.beginPath(); g.moveTo(px - 3, py - 10); g.lineTo(px - 3, py + 10); g.moveTo(px + 3, py - 10); g.lineTo(px + 3, py + 10); g.stroke()
    const fx = FISSURE[0] * S, fy = FISSURE[1] * S; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(fx + i * 5 - 4, fy - 6); g.lineTo(fx + i * 5 + 4, fy + 6); g.stroke() }
  }
  const pieces = [] // { id (conduit barré), cv, w, h, x, y, tx, ty, place }
  const fabriquerPiece = (id) => {
    const c = CONDUITS[id], w = 200, h = 150
    const cx = c.bouche[0] * S + (c.peint ? 40 : 0), cy = c.bouche[1] * S + (c.peint ? 0 : -c.dir[1] * 20)
    const tx = Math.round(Math.max(0, Math.min(LP - w, cx - w / 2))), ty = Math.round(Math.max(0, Math.min(HP - h, cy - h / 2)))
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')
    // Un contour déchiré : des dents au hasard tout autour.
    g.beginPath(); const dents = 26
    for (let i = 0; i <= dents; i++) {
      const a = i / dents * Math.PI * 2, r = 0.92 + Math.random() * 0.08
      const x = w / 2 + Math.cos(a) * w / 2 * r, y = h / 2 + Math.sin(a) * h / 2 * r
      g[i ? 'lineTo' : 'moveTo'](Math.max(1, Math.min(w - 1, x * 1.18 - w * 0.09)), Math.max(1, Math.min(h - 1, y * 1.18 - h * 0.09)))
    }
    g.closePath(); g.fillStyle = '#E2D3A8'; g.fill(); g.save(); g.clip()
    g.translate(-tx, -ty); dessiner(g, '#2F3E52', 2.4)
    const x = c.bouche[0] * S, y = c.bouche[1] * S
    g.strokeStyle = '#A8382A'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 20, y - 20); g.lineTo(x + 20, y + 20); g.moveTo(x + 20, y - 20); g.lineTo(x - 20, y + 20); g.stroke()
    g.restore(); g.strokeStyle = '#8C7A50'; g.lineWidth = 1.5; g.stroke()
    return { id, cv, w, h, x: 0, y: 0, tx, ty, place: false }
  }
  // Recréé à chaque visite : pas d'écouteurs en double, rien de la visite précédente.
  document.querySelector('#plan-egout')?.remove()
  let dlg
  {
    dlg = document.createElement('dialog'); dlg.id = 'plan-egout'; dlg.setAttribute('aria-labelledby', 'plan-titre')
    dlg.innerHTML = '<h2 id="plan-titre">Le plan de l\'égoutier</h2><p id="plan-dit" role="status"></p><p class="plan-clavier" id="plan-clavier">Au clavier : Espace pour changer de bout, les flèches pour le déplacer, Entrée pour le poser.</p><canvas width="640" height="550" tabindex="0" role="application" aria-label="Le plan : recoller les bouts" aria-describedby="plan-clavier plan-dit" style="position:static;display:block;width:min(640px,86vw,100vh);touch-action:none;cursor:grab"></canvas><button class="bouton" type="button" id="plan-tard">Plus tard</button>'
    document.body.append(dlg)
  }
  dlg.addEventListener('cancel', (e) => e.preventDefault()) // il se ferme par son bouton, pas par Échap au milieu d'un geste
  const toile = dlg.querySelector('canvas'), gp = toile.getContext('2d'), dit = dlg.querySelector('#plan-dit')
  let prise = null, choisie = null, rates = 0
  const peindre = () => {
    gp.clearRect(0, 0, LP, HP + HB)
    gp.fillStyle = '#B9A77E'; gp.fillRect(0, 0, LP, HP) // le carton
    gp.globalAlpha = 0.33; gp.setLineDash([5, 5]); dessiner(gp, '#4A3C24', 2); gp.setLineDash([]); gp.globalAlpha = 1
    gp.fillStyle = '#16343C'; gp.fillRect(0, HP, LP, HB)
    gp.fillStyle = '#EADFCB'; gp.font = '600 15px sans-serif'; gp.fillText('Les bouts trouvés : glissez-les à leur place sur le carton.', 12, HP + 22)
    for (const p of pieces) {
      if (!p.place && rates >= 3) { gp.strokeStyle = '#F2C14E'; gp.lineWidth = 3; gp.setLineDash([8, 6]); gp.strokeRect(p.tx, p.ty, p.w, p.h); gp.setLineDash([]) }
      gp.drawImage(p.cv, p.x, p.y)
      if (p === choisie) { gp.strokeStyle = '#F2C14E'; gp.lineWidth = 3; gp.strokeRect(p.x, p.y, p.w, p.h) }
    }
  }
  const pointe = (e) => { const r = toile.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * LP, (e.clientY - r.top) / r.height * (HP + HB)] }
  const sous = (x, y) => [...pieces].reverse().find((p) => !p.place && x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h)
  let fini = null
  const poser = (p) => {
    if (Math.hypot(p.x - p.tx, p.y - p.ty) < 30) {
      Object.assign(p, { x: p.tx, y: p.ty, place: true }); sons.papier(); choisie = null
      dit.textContent = 'Il se raccorde ! La croix rouge tombe pile sur un conduit.'
      if (pieces.every((q) => q.place)) setTimeout(() => fini?.(), 900)
    } else if (p.y < HP - 20) { rates++; sons.cran(); dit.textContent = rates >= 3 ? "Ça ne colle pas. Le homard a entouré la bonne place en jaune : il soupire." : 'Le dessin ne se raccorde pas, ici.' }
  }
  toile.addEventListener('pointerdown', (e) => {
    const [x, y] = pointe(e), p = sous(x, y)
    if (p) { prise = { p, dx: x - p.x, dy: y - p.y, x0: x, y0: y }; pieces.splice(pieces.indexOf(p), 1); pieces.push(p); toile.setPointerCapture(e.pointerId) }
    else if (choisie && y < HP) { choisie.x = Math.round(x - choisie.w / 2); choisie.y = Math.round(y - choisie.h / 2); poser(choisie) } // toucher, puis toucher la place
    peindre()
  })
  toile.addEventListener('pointermove', (e) => { if (!prise) return; const [x, y] = pointe(e); prise.p.x = Math.max(-40, Math.min(LP - prise.p.w + 40, x - prise.dx)); prise.p.y = Math.max(-20, Math.min(HP + HB - prise.p.h + 20, y - prise.dy)); peindre() })
  toile.addEventListener('pointerup', (e) => {
    if (!prise) return; const [x, y] = pointe(e), { p, x0, y0 } = prise; prise = null
    // Glissé : on le pose là. Juste touché : il est choisi, et le prochain toucher sur le carton dit où le mettre.
    if (Math.hypot(x - x0, y - y0) > 6) { choisie = null; poser(p) } else choisie = choisie === p ? null : p
    peindre()
  })
  // Au clavier : Espace choisit un bout, les flèches le déplacent (Maj : plus vite), Entrée le pose.
  toile.addEventListener('keydown', (e) => {
    const libres = pieces.filter((p) => !p.place)
    if (e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault(); if (!libres.length) return
      choisie = libres[(libres.indexOf(choisie) + 1) % libres.length]
      if (choisie.y >= HP) { choisie.x = Math.round((LP - choisie.w) / 2); choisie.y = Math.round((HP - choisie.h) / 2) } // on l'amène sur le carton
      dit.textContent = `Bout ${libres.indexOf(choisie) + 1} sur ${libres.length} choisi. Déplacez-le avec les flèches.`; peindre(); return
    }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (d && choisie) {
      e.preventDefault(); const v = e.shiftKey ? 40 : 10
      choisie.x = Math.max(-40, Math.min(LP - choisie.w + 40, choisie.x + d[0] * v)); choisie.y = Math.max(-20, Math.min(HP - choisie.h + 20, choisie.y + d[1] * v))
      const pres = Math.hypot(choisie.x - choisie.tx, choisie.y - choisie.ty) < 30
      if (pres !== choisie.pres) { choisie.pres = pres; dit.textContent = pres ? 'Le dessin semble se raccorder ici. Entrée pour le poser.' : '' }
      peindre(); return
    }
    if (e.key === 'Enter' && choisie) { e.preventDefault(); poser(choisie); peindre() }
  })
  // Des bouts gardés sur soi, pas encore recollés : un bouton pour rouvrir le plan.
  let bPlan = document.querySelector('#b-plan')
  if (!bPlan) { bPlan = document.createElement('button'); bPlan.id = 'b-plan'; bPlan.type = 'button'; bPlan.className = 'icone'; bPlan.setAttribute('aria-label', 'Le plan de l\'égoutier : recoller les bouts'); bPlan.title = 'Le plan'; bPlan.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5Z"/><path d="M9 3.5v14.5M15 6v14.5"/></svg>'; document.querySelector('#b-memoire').after(bPlan) }
  const majPlan = () => { bPlan.hidden = parti || !pieces.some((p) => !p.place) }
  bPlan.onclick = () => { if (!occupe && !parti) recolles() }
  // Ouvre le plan avec les bouts pas encore placés ; rend la liste des conduits barrés qu'on vient de raccorder.
  const recoller = () => new Promise((rendre) => {
    const avant = new Set(pieces.filter((p) => p.place).map((p) => p.id))
    let i = 0; for (const p of pieces) if (!p.place) { p.x = 14 + (i++) * 210; p.y = HP + 32; p.x0 = p.x; p.y0 = p.y }
    rates = 0; choisie = null; dit.textContent = 'Déchiré. Mais le carton du plan a gardé la trace du dessin : chaque bout a sa place.'
    const fermer = () => { fini = null; dlg.close(); rendre(pieces.filter((p) => p.place && !avant.has(p.id)).map((p) => p.id)) }
    fini = fermer; dlg.querySelector('#plan-tard').onclick = fermer
    peindre(); dlg.showModal(); toile.focus()
  })

  async function ramasser(b, z) {
    if (occupe || parti || trouves.has(b.id)) return
    occupe = true; trouves.add(b.id); z.hidden = true; sons.papier()
    await anime(0.35, (k) => { b.m.scale.setScalar(1 + k * 0.6); b.m.material.opacity = 1 - k }, undefined, true)
    b.m.visible = false; b.m.scale.setScalar(1); occupe = false
    if (b.faux) {
      majZones(); garder()
      const vrais = BOUTS.some((x) => !x.faux && trouves.has(x.id))
      return parler([P, `Un bout de plan ! ${CONDUITS[idMer].nom} y est barré d'une grosse croix bleue.`], [P, vrais ? "Bizarre. Celui-là est sur du papier quadrillé, à l'encre bleue. Les autres bouts étaient jaunes, à l'encre rouge." : "Bizarre. Du papier quadrillé, à l'encre bleue. Ça ressemble plus à un plan de restaurant qu'à un plan d'égout."])
    }
    const id = barrables.find((x) => !CONDUITS[x].connu && !pieces.some((p) => p.id === x)), n = BOUTS.filter((x) => !x.faux && trouves.has(x.id)).length
    const quoi = n === 1 ? "Un bout de papier… le plan des égouts ! Déchiré, évidemment. Il y a une croix rouge dessus." : n === 2 ? 'Encore un bout du plan.' : 'Le dernier bout du plan.'
    if (!id) { garder(); return parler([P, quoi], [P, "Il barre un conduit que je connais déjà. Merci du renseignement."]) }
    pieces.push(fabriquerPiece(id)); garder()
    await parler([P, quoi], [P, 'Une croix, oui… mais sur quel conduit ? Il faut le remettre à sa place.'])
    await recolles()
  }
  // Recoller ce qu'on a : chaque bout bien placé barre son conduit.
  async function recolles() {
    occupe = true; bPlan.hidden = true
    const faits = await recoller()
    occupe = false; majPlan()
    for (const id of faits) {
      reveler(id)
      await parler([P, `${CONDUITS[id].nom} : barré à l'encre rouge, ${NATURES[CONDUITS[id].nature].plan}.`])
    }
    if (pieces.some((p) => !p.place)) return parler([P, "Je garde les bouts sur moi. Je les recollerai plus tard."])
    if (faits.length && pieces.length === BOUTS.filter((x) => !x.faux).length && !CONDUITS[idMer].connu) await parler([P, "Avec les trois bouts, il ne reste que deux conduits possibles. Une onde bien placée, et je saurai."])
  }

  // --- La poche d'air : une bulle coincée derrière une grille du mur ; on la récupère ---
  const grilleMur = new THREE.Group(), fer = matTrace('#6E8A8C', '#2A3A3C', 0.4)
  for (const [w, h, x, y] of [[0.62, 0.05, 0, 0.29], [0.62, 0.05, 0, -0.29], [0.05, 0.62, 0.29, 0], [0.05, 0.62, -0.29, 0], [0.035, 0.58, -0.1, 0], [0.035, 0.58, 0.1, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), fer); m.position.set(x, y, 0); grilleMur.add(m)
  }
  const trouNoir = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), new THREE.MeshBasicMaterial({ color: '#050A0C' })); trouNoir.position.z = -0.08; grilleMur.add(trouNoir)
  grilleMur.position.copy(d.versMonde(POCHE.x, POCHE.y, POCHE.z)); grilleMur.traverse((m) => { if (m.isMesh) m.castShadow = true })
  d.ajouter(grilleMur)
  const bullePoche = d.ajouter(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshStandardMaterial({ color: '#DFF6F8', transparent: true, opacity: 0.55, roughness: 0.05, emissive: '#8FD3DC', emissiveIntensity: 0.7, depthWrite: false })))
  bullePoche.visible = !poche
  async function prendrePoche(z) {
    if (occupe || parti || poche) return
    poche = true; z.hidden = true; occupe = true; sons.bulle(1)
    const a = bullePoche.position.clone(), b = d.versMonde(heros.x, heros.y - 85, -0.5)
    await anime(0.8, (k) => { bullePoche.position.lerpVectors(a, b, k) }, undefined, true)
    bullePoche.visible = false
    bulles++; const g = reserve[bulles - 1]; g.userData.partie = false; g.scale.setScalar(1)
    plusDAir = false; majZones(); garder(); occupe = false
    await parler([P, "Une poche d'air, coincée derrière la grille ! Une bulle de plus."])
  }

  // --- Les bulles d'air : elles flottent au-dessus du poisson ; chaque onde en consomme une ---
  const verre = new THREE.MeshStandardMaterial({ color: '#DFF6F8', transparent: true, opacity: 0.5, roughness: 0.05, emissive: '#8FD3DC', emissiveIntensity: 0.6, depthWrite: false })
  const blanc = new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
  const reserve = Array.from({ length: AIR + 1 }, () => { // une de plus : la poche d'air cachée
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
    eclairer(t)
    bougerGrains(t, dt)
    if (bullePoche.visible && !poche) bullePoche.position.copy(d.versMonde(POCHE.x + Math.sin(t * 1.7) * 6, POCHE.y + Math.sin(t * 2.3) * 5, POCHE.z - 0.12))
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

  // --- Sonder : une bulle, une onde, un seul conduit ---
  async function sonder(id) {
    const c = CONDUITS[id]
    occupe = true; enCours = id; heros.vigueur = 1; heros.sens = c.bouche[0] >= heros.x ? 1 : -1
    await souffler()
    bruitage(bulles ? `[onde — encore ${bulles} bulle${bulles > 1 ? 's' : ''} d'air]` : "[onde — c'était la dernière bulle d'air]")
    const pts = chemin(c)
    sons.goutte(); await lancer(pts, 'onde'); await repondre(id, pts, false) // le son de l'onde : seulement ici, dans les conduits
    enCours = null; garder()
    heros.vigueur = 0; occupe = false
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
      parti = true; bPlan.hidden = true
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
        : `${c.nom}, ${NATURES[c.nature].trace}${id === idMer && trouves.has('faux') ? ' (barré sur le papier quadrillé)' : ''} : ${bulles ? `envoyer une onde (${bulles} bulle${bulles > 1 ? 's' : ''})` : 'y aller sans savoir'}`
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
    [P, "Un trou dans la rouille, entre deux conduits ! Je pourrais passer de l'un à l'autre ?"],
    [P, "Un trou d'épingle. Même pas de quoi y glisser une nageoire. Ni une onde."]
  ), [P, "La rouille. Un trou d'épingle, rien ne passe."])
  document.querySelector('#z-rouille').dataset.z = -1.45
  for (const b of BOUTS) {
    const z = zone(touches, 'bout-' + b.id, `${b.nom} : un bout de papier`, [b.x - 50, b.y - 45, 100, 90], () => ramasser(b, z))
    z.dataset.z = b.z; z.hidden = trouves.has(b.id) || !b.vu; b.zone = z // caché tant que la lueur ne l'a pas trouvé
  }
  // Reprise de partie : les bouts ramassés mais pas encore recollés sont toujours sur le poisson.
  if (valide && Array.isArray(memo.plan)) { for (const id of memo.plan) if (barrables.includes(id) && !CONDUITS[id].connu && !pieces.some((p) => p.id === id)) pieces.push(fabriquerPiece(id)) }
  else if (valide) { // ancienne sauvegarde, sans la liste des bouts : on la reconstitue au mieux
    let reste = BOUTS.filter((b) => !b.faux && trouves.has(b.id)).length - barrables.filter((id) => CONDUITS[id].connu).length
    for (const id of barrables) if (reste > 0 && !CONDUITS[id].connu) { pieces.push(fabriquerPiece(id)); reste-- }
  }
  majPlan()
  // La flèche « SORTIE » : peinte par les égoutiers, du temps où ce conduit-là menait quelque part.
  const mure = ids.find((id) => CONDUITS[id].nature === 'mur'), vise = CONDUITS[mure].bouche
  await d.image(fleche(Math.atan2(vise[1] - SORTIE[1], vise[0] - SORTIE[0])), [SORTIE[0] - 110, SORTIE[1] - 70, 220, 140], -2.5)
  zone(touches, 'fleche', 'Une flèche peinte sur le mur', [SORTIE[0] - 110, SORTIE[1] - 70, 220, 140], () => {
    marquer('?fleche')
    if (CONDUITS[mure].connu) return parler([P, `« SORTIE », vers ${CONDUITS[mure].nom.toLowerCase()}. Qui est muré. Merci, la flèche.`])
    parler([P, `Une flèche peinte : « SORTIE ». Elle montre ${CONDUITS[mure].nom.toLowerCase()} !`], [H, "Une flèche d'égoutier. Elle date de quand ils avaient le droit de passer partout. Depuis, on a bouché pas mal de choses."])
  }).dataset.z = -2.5
  const zPoche = zone(touches, 'poche', 'Une petite grille dans le mur : quelque chose brille derrière', [POCHE.x - 50, POCHE.y - 50, 100, 100], () => prendrePoche(zPoche))
  zPoche.dataset.z = POCHE.z; zPoche.hidden = poche

  // Les conseils suivent l'air qui reste : sans bulle, on ne parle plus de souffler.
  const conseils = () => [
    [[H, bulles ? "Une bulle d'air, gamin, et cinq trous. Fais le compte : avant de souffler, fouille." : "Plus d'air, gamin. Il reste tes yeux : fouille, et élimine."]],
    [[H, "Regarde les bords des bouches : ce qu'il y a au bout y laisse sa trace. Et ce qui flotte devant sait où va le courant."]],
    [[H, "Les égoutiers perdent toujours leurs plans. Dans le noir, promène ta lueur au ras du sol, dans l'échelle… Les bouts, recolle-les : la croix dit quel conduit est bouché. Et une grille dans le mur cache de l'air."]],
    [[H, bulles ? 'Un mur répond TOC. Une grille répond en morceaux. La vase avale tout et ne rend rien. La mer, elle, te renvoie une houle lente.' : "Les traces au bord des bouches, le courant, le plan : à eux trois, ils barrent tout ce qui n'est pas la mer."]],
    [[H, !bulles ? "Sans air, élimine : ce qui reste après les traces, le courant et le plan, c'est la sortie." : "Une bulle, une onde, un seul conduit. Ne souffle pas au hasard : élimine d'abord avec les traces, le courant et le plan. Quand il n'en reste que deux, une onde tranche. Sans air, élimine, puis vas-y."]],
    [[H, `La mer, c'est ${CONDUITS[idMer].nom.toLowerCase()}. Ne me remercie pas, ça me gêne.`]]
  ]
  const reprise = valide && (trouves.size > 0 || ids.some((id) => CONDUITS[id].connu) || bulles !== AIR)
  return {
    aider: () => CONDUITS[idMer].connu ? dire([H, `La mer, c'est ${CONDUITS[idMer].nom.toLowerCase()}. Tu l'as trouvée : vas-y.`]) : indices('s5', conseils()),
    debut: () => reprise ? null : parler([P, 'Il fait noir. Complètement noir. Même mes écailles ont peur.'], [P, "Cinq trous. Et une seule bulle d'air en réserve : une seule onde. Il va falloir viser juste… ou chercher un peu."])
  }
}
