// Le bac à graisse : sous l'évier, une croûte de graisse figée bouche la sortie. L'eau chaude la fait fondre.
import * as THREE from 'three'
import { plan, zone } from './scene.js'
import { diorama, profondeur } from './trois.js'
import { relief } from './relief.js'
import { decorg, REGLAGES } from './decorg.js'
import { grain } from './decor1.js'
import { charger, creerHeros, indices, dire, piste, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { particules } from './liquide.js'
import { chaqueImage, plusTard, anime, pause, entree, sortie } from './temps.js'
import { sons } from './son.js'
import { marquer, vu, partie } from './etat.js'
import { creerBonde, angle, CIBLE } from './bonde.js'
import { parler, bruitage } from './parole.js'

// Coordonnées de scène (1920 x 1080), calées sur le décor.
export const BAC = { x: 466, y: 432, w: 1094, h: 606 }
export const CROUTE = { haut: 462, epais: 118 }
export const SORTIE = [1560, 532]
export const ROBINETS = { chaud: [232, 252], froid: [395, 252] }
export const ARRIVEE = [486, 500]
const ETIQ = [500, 352] // l'étiquette, sur le haut du cadre (px)
const N = 34

// Avant d'avoir la fourchette, puis après. On ne dit pas tout de suite ce que cache la bonde.
const INDICES_BONDE = [
  [[H, "Une croûte de graisse. Les cuisiniers versent tout dans l'évier, et voilà ce que ça donne."]],
  [[H, "Les robinets sont grippés. Avec des nageoires, tu n'y arriveras pas. Il te faut un levier."], [H, "Cherche là où tout finit par tomber."]],
  [[H, "L'évacuation, au fond du bac. Chaque anneau que tu pousses entraîne le suivant, à l'envers. Et le dernier entraîne le premier."]],
  [[H, "Mets les quatre encoches là où ça brille : en bas à droite. Cale le grand anneau, puis ne pousse que les autres, du plus grand vers le plus petit."]]
]
const INDICES_ROBINETS = [
  [[H, "Une fourchette. Pour un poisson, c'est un peu tôt. Mais ça fait un beau levier."]],
  [[H, "Le beurre, gamin. Dans une poêle froide, il reste dur. Dans une poêle chaude ?"]],
  [[H, "Coince la fourchette dans le robinet rouge, c'est l'eau chaude. Laisse couler jusqu'à ce que la croûte fonde jusqu'à la sortie."]]
]

export async function graisse(finir) {
  await charger('g')
  // --- Décor : le dessin 2D du bac à graisse, en volume, au cadrage de l'aquarium (decorg.js) ---
  const d = await diorama('g', REGLAGES)
  await decorg(d)
  const n = d.n
  const b = bulles(3, { x: 0, y: 0, haut: CROUTE.haut + CROUTE.epais, plafond: CROUTE.haut + CROUTE.epais }, 8); b.debit = 0
  const o = d.eau([BAC.x, CROUTE.haut + 20, BAC.w, BAC.y + BAC.h - CROUTE.haut - 20], -1.25, 0.95, '#3E6B5E'); o.centre = ARRIVEE[0] + 100
  const heros = creerHeros(4, 8, [BAC.x + 140, CROUTE.haut + CROUTE.epais + 70, BAC.x + BAC.w - 140, BAC.y + BAC.h - 80], [ARRIVEE[0] + 120, 640], b.souffler)
  const pa = particules(6, 8)
  const touches = plan('touches', 0, 20)

  // Chaque colonne de croûte a son épaisseur et son grain ; la chaleur la fait fondre de gauche à droite.
  const cols = Array.from({ length: N }, (_, i) => ({ e: CROUTE.epais * (0.85 + Math.random() * 0.3), b: Math.random() * 14, f: 0, dy: 0, vy: 0, c: 0 }))
  const jeu = { robinet: null, chaleur: 0, dur: 0, ouvert: false, parti: false, dit: {}, gratte: 0, lu: 0, force: 0, regards: 0, occupe: false }
  const largeur = BAC.w / N
  const BONDE = [BAC.x + BAC.w * 0.5, BAC.y + BAC.h - 22]
  // La fourchette est coincée dans la bonde : personne ne sait qu'elle est là. Une fois sortie, le poisson la prend
  // dans sa bouche, et elle sert de levier pour les robinets.
  // ou : 'bonde' (coincée), 'libre' (elle jaillit), 'sol', 'bouche'. prise : à quelle distance de la tête il la tient (px).
  const SOL = [1270, BAC.y + BAC.h - 48]
  const fourchette = { ou: vu('fourchette') ? 'sol' : 'bonde', x: SOL[0], y: SOL[1], rot: 1.42, z: 0.2, s: 1, prise: 34 }
  const coups = { n: 0 }
  // La croûte en 3D : une colonne par tranche, sur toute la profondeur du bac.
  const fibre = grain(); fibre.repeat.set(2, 2) // du papier, comme le reste du décor
  const graisseMat = new THREE.MeshStandardMaterial({ color: '#E6D39A', roughness: 0.85, map: fibre, bumpMap: fibre, bumpScale: 1.2 })
  // Une seule surface continue, refaite à chaque image : des blocs côte à côte avaient des faces
  // dans le même plan, et la carte graphique les faisait clignoter (z-fighting).
  const MAX = (N * 2 + 4) * 6 * 3 + 64 * 3
  const forme = new THREE.BufferGeometry()
  forme.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3))
  forme.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(MAX * 2), 2))
  const croute = d.ajouter(new THREE.Mesh(forme, graisseMat)); croute.castShadow = croute.receiveShadow = true; croute.frustumCulled = false
  const PROF = 1.05 // demi-profondeur du bac (un peu en retrait du cadre, pour ne pas se confondre avec lui)
  const tracer = (morceaux) => {
    const pos = forme.attributes.position, uv = forme.attributes.uv; let v = 0
    const pt = (a, z, u, w) => { pos.setXYZ(v, a.x, a.y, a.z + z); uv.setXY(v, u, w); v++ }
    const quad = (a, b, c, e, za, zb, zc, ze, u0, u1, w0, w1) => { pt(a, za, u0, w0); pt(b, zb, u1, w0); pt(c, zc, u1, w1); pt(a, za, u0, w0); pt(c, zc, u1, w1); pt(e, ze, u0, w1) }
    for (const m of morceaux) {
      if (!m.length) continue
      // On prolonge d'une demi-colonne de chaque côté, comme les anciens blocs.
      const l = [{ ...m[0], x: m[0].x - largeur / 2 }, ...m, { ...m.at(-1), x: m.at(-1).x + largeur / 2 }]
      const h = l.map((p) => d.versMonde(p.x, p.haut, -0.15)), b = l.map((p) => d.versMonde(p.x, p.bas, -0.15)), u = l.map((p) => p.x / 300)
      for (let i = 0; i + 1 < l.length; i++) {
        quad(b[i], b[i + 1], h[i + 1], h[i], PROF, PROF, PROF, PROF, u[i], u[i + 1], 0, 0.4) // face avant
        quad(h[i], h[i + 1], h[i + 1], h[i], PROF, PROF, -PROF, -PROF, u[i], u[i + 1], 0.4, 1) // dessus
        quad(b[i + 1], b[i], b[i], b[i + 1], PROF, PROF, -PROF, -PROF, u[i + 1], u[i], 0.4, 1) // dessous
      }
      const k = l.length - 1
      quad(b[0], b[0], h[0], h[0], -PROF, PROF, PROF, -PROF, 0, 0.4, 0, 1) // bords
      quad(b[k], b[k], h[k], h[k], PROF, -PROF, -PROF, PROF, 0, 0.4, 0, 1)
    }
    forme.setDrawRange(0, v); pos.needsUpdate = uv.needsUpdate = true; forme.computeVertexNormals()
  }
  // La fourchette : du papier découpé (outils/fourchette.py), gonflé en relief comme le reste. Dents vers le bas, manche vers le haut.
  const carte = await new THREE.TextureLoader().loadAsync('/img/sg/fourchette.webp'); carte.colorSpace = THREE.SRGBColorSpace; carte.anisotropy = 8
  const fourche = new THREE.Group(), papierF = relief(carte, 60, 212, { pas: 2, rayon: 7, haut: 6, epaisseur: 0.05, couches: 3, tranche: '#5A6A67' })
  papierF.position.y = 0.25; fourche.add(papierF); d.ajouter(fourche)
  const eclat = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1.5), new THREE.MeshBasicMaterial({ color: '#FFF6DC' })); eclat.position.set(-0.02, 0.5, 0.25); fourche.add(eclat)
  const bonde = creerBonde(d, touches, [BONDE[0], BONDE[1] - 72], vu('fourchette'))
  const fonte = new THREE.MeshStandardMaterial({ color: '#5E6B66', metalness: 0.4, roughness: 0.5 })
  // La trappe de visite : une plaque boulonnée sur le dessus du cadre.
  const trappe = new THREE.Group(); trappe.position.set((1030 - 960) / 100, (540 - 408) / 100, 1.08)
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.46, 0.08), new THREE.MeshStandardMaterial({ color: '#6F7C74', metalness: 0.3, roughness: 0.55 })); trappe.add(plaque)
  for (const x of [-1.32, 1.32]) for (const y of [-0.14, 0.14]) { const boulon = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8), fonte); boulon.rotation.x = Math.PI / 2; boulon.position.set(x, y, 0.06); trappe.add(boulon) }
  const poignee = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 14, Math.PI), fonte); poignee.position.set(0, -0.02, 0.06); trappe.add(poignee)
  trappe.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); d.ajouter(trappe)
  const tourne = new THREE.Quaternion(), axe = new THREE.Vector3(0, 0, 1)
  const roue = (o, a) => o.quaternion.copy(o.userData.q ??= o.quaternion.clone()).premultiply(tourne.setFromAxisAngle(axe, a))

  chaqueImage((t, dt) => {
    // Chaleur : l'eau chaude la fait monter, l'eau froide la fait tomber et durcit la graisse.
    if (jeu.robinet === 'chaud') { jeu.chaleur = Math.min(1.25, jeu.chaleur + dt / 5.5); jeu.dur = Math.max(0, jeu.dur - dt) }
    else if (jeu.robinet === 'froid') { jeu.chaleur = Math.max(0, jeu.chaleur - dt / 1.5); jeu.dur = Math.min(1, jeu.dur + dt / 2) }
    else if (!jeu.ouvert) jeu.chaleur = Math.max(0, jeu.chaleur - dt / 9)
    const front = jeu.chaleur * N
    // Une colonne fond quand le front de chaleur la dépasse. La croûte reste d'un seul tenant :
    // on trace un bloc par morceau continu, bord haut puis bord bas, découpé comme du papier.
    const blanc = Math.round(200 + jeu.dur * 30), morceaux = [[]]
    cols.forEach((k, i) => {
      const cible = jeu.ouvert ? 1 : Math.max(0, Math.min(1, front - i))
      k.f += (cible - k.f) * 0.35
      k.c = Math.max(0, k.c - dt * 0.05) // le creux de la fourchette : la graisse le rebouche, doucement
      const e = k.e * (1 - k.f) * (1 + jeu.dur * 0.15) * (1 - k.c)
      if (e < 6) { if (morceaux.at(-1).length) morceaux.push([]); return }
      morceaux.at(-1).push({ x: BAC.x + (i + 0.5) * largeur, haut: CROUTE.haut + Math.sin(i * 3.1) * 5 + k.f * 10 + Math.sin(t * 2 + i) * k.f * 5, bas: CROUTE.haut + e + Math.sin(i * 2.3) * 7, i })
    })
    tracer(morceaux)
    graisseMat.color.setRGB((blanc + 16) / 255, (blanc - 8) / 255, (150 + jeu.dur * 60) / 255).convertSRGBToLinear()
    if (fourchette.ou === 'bouche') { // le manche dans la bouche : en nageant, les dents en l'air ; sur un volant, calée dedans
      const g = jeu.geste, vise = g ? g.rot : jeu.parti ? Math.PI * 1.5 : Math.PI - heros.sens * 0.3 + (jeu.creuse ? Math.sin(t * 22) * 0.16 : 0), k = g?.cale ? 1 : 0.5
      fourchette.rot += (vise - fourchette.rot) * k; fourchette.prise += ((g ? PRISE : 34) - fourchette.prise) * k
      const [bx, by] = bouche(heros.rot, heros.sens)
      fourchette.x = heros.x + bx - Math.sin(fourchette.rot) * fourchette.prise; fourchette.y = heros.y + by + Math.cos(fourchette.rot) * fourchette.prise
      fourchette.z = (g?.z ?? Z_NAGE) - 0.14 // juste derrière la tête : le manche disparaît dans la bouche
    }
    bonde.vivre()
    const coincee = fourchette.ou === 'bonde'
    eclat.visible = coincee; eclat.material.color.setScalar(0.8 + 0.2 * Math.sin(t * 5))
    if (coincee) { // couchée derrière les anneaux, le manche vers la bonne encoche
      const a = angle(CIBLE); fourche.position.copy(d.versMonde(BONDE[0], BONDE[1] - 72, -1.2)); fourche.position.x -= Math.sin(a) * 0.12; fourche.position.y += Math.cos(a) * 0.12
      fourche.rotation.set(0, 0, a); fourche.scale.set(0.42, 0.35, 0.1)
    } else { fourche.scale.setScalar(fourchette.s); fourche.position.copy(d.versMonde(fourchette.x, fourchette.y, fourchette.z)); fourche.rotation.set(0, 0, -fourchette.rot) }
    // Les volants des vannes tournent quand l'eau coule.
    if (jeu.robinet && jeu.geste?.nom !== jeu.robinet) { const v = n['vanne_' + jeu.robinet]; v.userData.a = (v.userData.a || 0) - dt * 4; roue(v, v.userData.a) }
    if (jeu.robinet) {
      const chaud = jeu.robinet === 'chaud'
      for (let i = 0; i < 3; i++) pa.un({ x: ARRIVEE[0] + (Math.random() - 0.5) * 22, y: ARRIVEE[1] + i * 20, vy: 560, g: 700, vie: 0.6, r: 10, bas: CROUTE.haut + 10, c: chaud ? '#E9705C' : '#9FD0DA' })
      if (chaud && Math.random() < 0.5) pa.vapeur(BAC.x + Math.random() * front * largeur, CROUTE.haut, 1, 16)
      o.agite = Math.min(1, o.agite + 0.06)
    }
    // La croûte a fondu jusqu'à la sortie.
    if (!jeu.ouvert && !jeu.occupe && jeu.chaleur >= 1.18) ouvrir()
  })

  // Où est la bouche du poisson, par rapport à son centre (px), selon son inclinaison et son sens.
  const Z_NAGE = profondeur(4), Z_VANNE = -1.9, PRISE = 80, BRAS = 158
  const bouche = (rot, sens) => { const a = rot * Math.PI / 180, x = 104 * sens, y = 18; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)] }
  // Le poisson bondit hors du bac, la fourchette en bouche, la cale dans le volant et pèse dessus de tout son poids.
  // Ouvrir : il arrive par le haut et tire vers le bas. Fermer : il arrive par le bas et pousse vers le haut.
  async function manoeuvrer(nom, ouvre) {
    jeu.occupe = true
    const [vx, vy] = ROBINETS[nom], v = n['vanne_' + nom], a0 = ouvre ? -0.65 : 0.3, a1 = ouvre ? 0.36 : -0.55
    const g = jeu.geste = { nom: null, rot: 0, cale: false, z: Z_NAGE }, mele = (a, b, k) => a + (b - a) * k
    const courbe = (p, q, s, k) => (1 - k) ** 2 * p + 2 * k * (1 - k) * q + k * k * s
    // La fourchette pointe vers l'axe du volant ; la bouche tourne autour, à bout de manche. a : en radians, vers le bas.
    const place = (a, rot) => { const [bx, by] = bouche(rot, -1); return [vx + Math.cos(a) * BRAS - bx, vy + Math.sin(a) * BRAS - by] }
    const viser = (a) => Math.atan2(Math.cos(a), -Math.sin(a))
    const percer = () => cols.forEach((c, i) => { if (Math.abs(BAC.x + (i + 0.5) * largeur - heros.x) < 80) c.c = Math.max(c.c, 0.97) })
    const croute = () => heros.y > CROUTE.haut - 60 && heros.y < CROUTE.haut + CROUTE.epais + 90
    const gouttes = (x, k) => { for (let i = 0; i < k; i++) pa.un({ x: x + (Math.random() - 0.5) * 90, y: CROUTE.haut, vx: (Math.random() - 0.5) * 380, vy: -200 - Math.random() * 380, g: 1100, vie: 0.8, r: 5 + Math.random() * 7, c: i % 3 ? '#9FD0DA' : '#E6D39A' }) }
    Object.assign(heros, { fixe: true, raide: true, sens: -1, vigueur: 1, vx: 0, vy: 0 })
    // L'élan, au fond, le nez vers le haut.
    const r0 = ouvre ? 0 : 14, [hx, hy] = place(a0, r0), x0 = heros.x, y0 = heros.y, q0 = heros.rot, dx = Math.max(BAC.x + 190, hx + 110), dy = 770
    g.rot = Math.PI + 0.35
    await anime(0.4, (k) => { heros.x = mele(x0, dx, k); heros.y = mele(y0, dy, k); heros.rot = mele(q0, 72, k) })
    // Le bond : la fourchette crève la croûte, dents devant.
    sons.grosseBulle(); let troue = false
    await anime(0.6, (k) => {
      heros.x = courbe(dx, dx - 40, hx, k); heros.y = courbe(dy, hy - 130, hy, k); heros.rot = mele(72, r0, k * k)
      g.rot = mele(Math.PI + 0.35, viser(a0), k * k); g.z = mele(Z_NAGE, Z_VANNE, Math.max(0, k * 2 - 1)); heros.pantin.prof(g.z)
      if (croute()) { percer(); if (!troue) { troue = true; sons.plouf(); bruitage('[CRAC]'); b.eclater(heros.x, CROUTE.haut + CROUTE.epais, 10); gouttes(heros.x, 16); o.agite = 1 } }
    }, sortie)
    // Calée dans les rayons. La première fois, c'est grippé : il se débat, suspendu au manche.
    g.cale = true; g.nom = nom; sons.tinte()
    const va = v.userData.a || 0
    const tenir = (a, rot) => { [heros.x, heros.y] = place(a, rot); heros.rot = rot; g.rot = viser(a); v.userData.a = va - (a - a0); roue(v, v.userData.a) }
    tenir(a0, r0)
    if (!jeu.dit[nom + 'Force']) {
      jeu.dit[nom + 'Force'] = 1; heros.tremble = 0.15; bruitage('[hnnngh…]')
      await anime(0.9, (k) => tenir(a0 + Math.sin(k * Math.PI * 6) * 0.035 + k * 0.06, r0 + Math.sin(k * Math.PI * 6) * 9), (k) => k)
      await anime(0.15, (k) => tenir(a0 + 0.06 - 0.06 * k, r0 - 8 * k)); heros.tremble = 0
    }
    sons.cran(); const r1 = ouvre ? 10 : -6, rd = heros.rot
    await anime(0.5, (k) => tenir(mele(a0, a1, k), mele(rd, r1, k) + Math.sin(k * Math.PI) * 7), ouvre ? entree : sortie)
    sons.cran(); if (partie.finie) return
    basculer(nom, ouvre)
    // Il décroche, se retourne et replonge par le trou.
    g.cale = false; g.nom = null
    const x1 = heros.x, y1 = heros.y, fx1 = Math.max(BAC.x + 230, x1 + 130), zs = g.z
    heros.sens = 1; let mouille = false
    await anime(0.75, (k) => {
      heros.x = courbe(x1, (x1 + fx1) / 2 + 40, fx1, k); heros.y = courbe(y1, Math.min(y1, 210) - 120, 720, k); heros.rot = mele(-r1 - 25, 68, Math.min(1, k * 1.3))
      g.rot = Math.PI * 1.5 + heros.rot * Math.PI / 180 - 0.2; g.z = mele(zs, Z_NAGE, Math.min(1, k * 2.2)); heros.pantin.prof(g.z)
      if (croute()) { percer(); if (!mouille && heros.y > CROUTE.haut) { mouille = true; sons.plouf(); gouttes(heros.x, 18); b.eclater(heros.x, CROUTE.haut + CROUTE.epais + 30, 14); o.agite = 1 } }
    }, (k) => k)
    heros.pantin.prof(Z_NAGE); Object.assign(heros, { fixe: false, raide: false, vigueur: 0, vx: 120, vy: 260 })
    jeu.geste = null; jeu.occupe = false
  }
  // Le robinet est grippé : sans levier, il bouge à peine.
  async function forcer(nom) {
    jeu.occupe = true; const v = n['vanne_' + nom], a0 = v.userData.a || 0, k0 = jeu.force++
    heros.cible = [ARRIVEE[0] + 150, 660, -40]; heros.tremble = 0.6; sons.cran()
    await anime(0.5, (k) => { v.userData.a = a0 - Math.sin(k * Math.PI * 4) * 0.12 * (1 - k); roue(v, v.userData.a) }, (x) => x)
    v.userData.a = a0; roue(v, a0); heros.cible = null; heros.tremble = 0; jeu.occupe = false
    if (fourchette.ou === 'sol') return parler([P, 'Grippé. Mais cette fourchette, par terre… Ça ferait un levier.'])
    if (k0 === 0) return parler([P, "Je tire. Je pousse. Il ne bouge pas. C'est la graisse, elle a tout grippé."], [H, 'Des nageoires sur un robinet. Joli spectacle.'])
    parler([P, nom === 'chaud' ? 'Le rouge est grippé. Il me faut quelque chose pour faire levier.' : 'Le bleu non plus. Il me faut quelque chose pour faire levier.'])
  }
  const tourner = (nom) => {
    if (jeu.parti || jeu.ouvert || jeu.occupe || jeu.creuse) return
    if (fourchette.ou === 'bonde' || fourchette.ou === 'sol') return forcer(nom)
    manoeuvrer(nom, jeu.robinet !== nom)
  }
  // L'eau coule, ou s'arrête.
  const basculer = (nom, ouvre) => {
    jeu.robinet = ouvre ? nom : null
    sons.vanne(); sons.clapot()
    if (!jeu.robinet) return bruitage('[le robinet se ferme]')
    bruitage(nom === 'chaud' ? "[l'eau chaude arrive]" : "[l'eau froide arrive]")
    if (nom === 'froid' && !jeu.dit.froid) { jeu.dit.froid = 1; plusTard(() => parler([P, 'Brr. La graisse blanchit. Elle durcit, même.'], [H, "Bravo. Tu fais de la pâte à tarte."]), 1800) }
    if (nom === 'chaud' && !jeu.dit.chaud) { jeu.dit.chaud = 1; plusTard(() => parler(...(jeu.lu === 1 ? [[P, "Tant pis pour l'étiquette."]] : []), [P, 'Ça fond ! Ça sent la frite.'], [P, "Il ne faut pas que j'arrête avant que ce soit fondu jusqu'à la sortie."]), 1600) }
  }
  const [cx, cy] = ROBINETS.chaud, [fx, fy] = ROBINETS.froid
  zone(touches, 'chaud', "Le robinet rouge. Ouvrir ou fermer", [cx - 55, cy - 55, 110, 110], () => tourner('chaud')).dataset.nom = 'Le robinet rouge'
  zone(touches, 'froid', 'Le robinet bleu. Ouvrir ou fermer', [fx - 55, fy - 55, 110, 110], () => tourner('froid')).dataset.nom = 'Le robinet bleu'
  // Foncer dans la croûte : ça craque, un peu, mais jamais assez.
  zone(touches, 'croute', 'La croûte de graisse', [BAC.x + 60, CROUTE.haut - 10, BAC.w - 160, CROUTE.epais + 20], async () => {
    if (jeu.ouvert || jeu.coup || jeu.occupe) return
    if (fourchette.ou === 'bouche') return creuser()
    jeu.coup = true; const x = Math.max(BAC.x + 160, Math.min(BAC.x + BAC.w - 160, heros.x))
    heros.cible = [x, CROUTE.haut + CROUTE.epais + 40, -60]; await pause(0.35)
    sons.cran(); bruitage(jeu.dur > 0.5 ? '[TONK]' : '[CRAC]'); b.eclater(x, CROUTE.haut + CROUTE.epais + 20, 6); heros.tremble = 1
    await pause(0.3); heros.cible = null; heros.tremble = 0; heros.vy = 400; jeu.coup = false
    const n = coups.n++
    if (n === 0) parler([P, "Je fonce dedans. Elle va bien finir par céder."])
    else if (n === 2) parler(jeu.dur > 0.5 ? [P, "Dure comme du bois. Je me suis fait une bosse."] : [P, "Trois coups de tête, trois miettes. Il me faudrait trois mois."], [H, "Tu as une tête de poisson, pas un marteau. Réfléchis plutôt."])
  })
  // Fausse piste : avec la fourchette, on creuse vraiment un trou dans la croûte… qui se rebouche derrière.
  async function creuser() {
    if (jeu.creuse) return
    marquer('?fourchette'); jeu.creuse = true; const k0 = jeu.gratte++
    const x = Math.max(BAC.x + 160, Math.min(BAC.x + BAC.w - 220, heros.x))
    heros.cible = [x, CROUTE.haut + CROUTE.epais + 60, -25]
    if (k0 === 0) parler([P, "Une croûte, une fourchette. Je peux creuser un passage."])
    await pause(0.35); sons.papier(); bruitage('[grat… grat… grat]'); await pause(0.6)
    const fi = Math.floor((x + 92 - BAC.x) / largeur)
    for (let i = fi - 2; i <= fi + 2; i++) if (cols[i]) cols[i].c = Math.min(0.72, cols[i].c + (i === fi ? 0.3 : Math.abs(i - fi) === 1 ? 0.2 : 0.1))
    b.eclater(x + 92, CROUTE.haut + CROUTE.epais, 4)
    heros.cible = null; jeu.creuse = false
    if (k0 === 1) parler([P, 'Ça creuse ! Un vrai petit tunnel. Encore quelques coups.'])
    else if (k0 === 3) parler([P, 'Ça se rebouche derrière moi ! Cette graisse a de la mémoire.'], [H, "Plus que toi. Continue, tu sortiras pour Noël."], [H, "Et Noël, c'est le jour des huîtres. Évite."])
    else if (k0 === 6) parler([P, "Je creuse, elle rebouche. Je creuse, elle rebouche. Il doit y avoir plus malin."])
  }
  // La fourchette, une fois sortie de la bonde : on l'attrape.
  const zFourchette = zone(touches, 'fourchette', 'Une fourchette. La prendre', [SOL[0] - 150, SOL[1] - 62, 300, 110], async () => {
    if (fourchette.ou !== 'sol' || jeu.occupe) return
    jeu.occupe = true; zFourchette.hidden = true
    heros.cible = [SOL[0] - 92, SOL[1] - 30, 25]; await pause(0.4)
    fourchette.ou = 'bouche'; sons.tinte(); await pause(0.15)
    heros.cible = null; jeu.occupe = false
    parler([P, 'Fe la tiens !'], [H, 'On ne parle pas la bouche pleine.'], [P, "J'ai dit : je la tiens. Voilà qui ferait un bon levier."])
  })
  zFourchette.dataset.nom = 'La fourchette'; zFourchette.hidden = fourchette.ou !== 'sol'
  // Fausse piste : l'étiquette du bac. En gros : pas d'eau chaude. En tout petit : pas sur la porcelaine du chef.
  await d.image(await etiquette(), [ETIQ[0], ETIQ[1], 300, 70], 1.12)
  zone(touches, 'etiquette', 'Une étiquette, sur le bac', [ETIQ[0], ETIQ[1], 300, 70], () => {
    marquer('?etiquette'); const n = jeu.lu++
    if (n === 0) return parler([P, "Une étiquette, collée sur le bac : « NE JAMAIS VERSER D'EAU CHAUDE ! »"], [P, "Ah. Bon. Pas d'eau chaude, alors."])
    if (n === 1) return parler([P, "Il y a une ligne en tout petit, dessous : « … sur la porcelaine du chef. »"], [P, "Ce n'est pas pour le bac. C'est pour les assiettes."])
    parler([P, "« Jamais d'eau chaude… sur la porcelaine du chef. » Rien sur la graisse."])
  }).dataset.z = 1.12
  // La bonde : on regarde dedans (bonde.js). Quelque chose est coincé derrière quatre anneaux.
  zone(touches, 'bonde', "L'évacuation, au fond du bac. Regarder dedans", [BONDE[0] - 66, BONDE[1] - 138, 132, 132], async () => {
    if (jeu.occupe || jeu.creuse || jeu.parti) return
    if (fourchette.ou !== 'bonde') return parler([P, "Plus rien ne brille, là-dedans. Et ça reste trop étroit pour moi."])
    jeu.occupe = true; heros.cible = [BONDE[0] - 60, BONDE[1] - 110, 40]; sons.bouchon(); o.agite = 0.6
    await pause(0.5); if (partie.finie) return
    const libre = await bonde.fouiller(heros)
    jeu.occupe = false
    if (partie.finie) return
    if (libre) return jaillir()
    if (jeu.regards++ === 0) parler([P, "Des anneaux qui s'entraînent les uns les autres. Et derrière, quelque chose qui brille."], [H, "Ce qui brille au fond d'un égout, en général, on l'y laisse."])
  }).dataset.nom = "L'évacuation"
  async function jaillir() {
    jeu.occupe = true; marquer('fourchette')
    const x0 = BONDE[0], y0 = BONDE[1] - 72
    Object.assign(fourchette, { ou: 'libre', x: x0, y: y0, rot: -angle(CIBLE), z: -0.9, s: 0.35 })
    sons.grosseBulle(); bruitage('[POP]'); b.eclater(x0, y0, 20); o.agite = 1
    Object.assign(heros, { vx: -700, vy: -300 }); heros.tremble = 0.8
    // Elle saute, tournoie, puis retombe au fond.
    await anime(0.45, (k) => { fourchette.x = x0 + 110 * k; fourchette.y = y0 - 250 * k; fourchette.rot = 2.36 + 4.64 * k; fourchette.z = -0.9 + 1.1 * k; fourchette.s = 0.35 + 0.65 * k })
    heros.tremble = 0
    await anime(0.75, (k) => { fourchette.x = x0 + 110 + (SOL[0] - x0 - 110) * k; fourchette.y = y0 - 250 + (SOL[1] - y0 + 250) * k * k; fourchette.rot = 7 + (1.42 + Math.PI * 2 - 7) * k }, (x) => x)
    sons.tinte(); sons.cran(); fourchette.ou = 'sol'; fourchette.rot = 1.42; zFourchette.hidden = false; jeu.occupe = false
    parler([P, "Une fourchette ! C'était donc ça."], [H, 'Voilà où passent les couverts. Le chef accuse les clients depuis des années.'])
  }
  piste(touches, 'trappe', 'Une trappe de visite, sur le bac', [880, 392, 300, 48], () => parler(
    [P, "Une trappe de visite, sur le dessus du bac !"],
    [P, "Boulonnée. De l'autre côté, évidemment. Les trappes s'ouvrent toujours de l'autre côté."]
  ), [P, 'La trappe. Boulonnée de dehors.'])
  for (const [id, z] of [['chaud', -1.2], ['froid', -1.2], ['fourchette', 0.2], ['bonde', -1.0], ['trappe', -0.15]]) document.querySelector('#z-' + id).dataset.z = z
  const zSortie = zone(touches, 'sortie', 'La sortie, bouchée par la graisse', [SORTIE[0] - 140, SORTIE[1] - 80, 170, 160], () => jeu.ouvert ? partir() : parler([P, "Bouchée. La croûte arrive pile à sa hauteur."]))
  zSortie.dataset.nom = 'La sortie'

  async function ouvrir() {
    jeu.ouvert = true; jeu.robinet = null
    sons.grosseBulle(); bruitage('[GLOUGLOU]'); b.eclater(SORTIE[0] - 80, SORTIE[1] + 40, 16)
    zSortie.classList.add('sortie'); zSortie.dataset.nom = 'Filer par la sortie'; zSortie.setAttribute('aria-label', 'La croûte a fondu : filer par la sortie')
    await parler([P, "Fondu jusqu'au bout. La sortie est libre."], [H, 'Bien. Tu sens le graillon, mais tu es libre. File.'])
  }
  async function partir() {
    if (jeu.parti) return
    jeu.parti = true; zSortie.hidden = true
    Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    // Le tuyau est peint sur le mur du fond (decorg.js : z -2.15, y 478 à 562) ; le poisson nage au premier plan.
    // On cherche donc, à sa profondeur, le point qui tombe à l'écran pile sur l'axe du tuyau : il s'y aligne, puis s'efface
    // en passant la bride, comme avalé par la bouche.
    const { x, y } = heros, AXE = 520, BOUCHE = 1545, ZT = -2.15
    const ecran = d.projeter
    const dans = (u) => { // u : px le long du tuyau depuis la bouche -> [x, y] à la profondeur du poisson
      const t = ecran(BOUCHE + u, AXE, ZT), o = ecran(0, 0, Z_NAGE), ex = ecran(100, 0, Z_NAGE), ey = ecran(0, 100, Z_NAGE)
      return [(t[0] - o[0]) / (ex[0] - o[0]) * 100, (t[1] - o[1]) / (ey[1] - o[1]) * 100]
    }
    await anime(0.8, (k) => { const [tx, ty] = dans(-150); heros.x = x + (tx - x) * k; heros.y = y + (ty - y) * k; heros.rot = -12 * Math.sin(k * Math.PI); heros.taille = 1 - 0.25 * k }, entree)
    sons.plouf(); bruitage('[FLOUCH]'); { const [bx, by] = dans(0); b.eclater(bx, by, 10) }
    const mats = []; fourche.traverse((m) => { if (m.material) { m.material = m.material.clone(); m.material.transparent = true; mats.push(m.material) } })
    await anime(0.8, (k) => {
      const u = -150 + 420 * k, [tx, ty] = dans(u); heros.x = tx; heros.y = ty; heros.rot = 0
      heros.pantin.opacite?.(Math.max(0, Math.min(1, 1 - (u + 20) / 110))) // le corps s'efface en passant la bride
      for (const m of mats) m.opacity = Math.max(0, Math.min(1, 1 - (u + 110) / 70)) // la fourchette, devant, d'abord
    }, (k) => k)
    heros.pantin.voir?.(false); fourche.visible = false
    finir()
  }
  // L'étiquette du bac : du papier jauni, un avertissement en gros, et la suite en tout petit.
  async function etiquette() {
    await document.fonts.load('40px "Londrina Solid"').catch(() => {})
    const c = document.createElement('canvas'); c.width = 600; c.height = 140; const g = c.getContext('2d')
    g.fillStyle = '#E8DDBF'; g.fillRect(4, 4, 592, 132); g.strokeStyle = '#A8382A'; g.lineWidth = 6; g.strokeRect(14, 14, 572, 112)
    g.fillStyle = '#A8382A'; g.font = '40px "Londrina Solid", Impact, sans-serif'; g.textAlign = 'center'; g.fillText("NE JAMAIS VERSER", 300, 62); g.fillText("D'EAU CHAUDE !", 300, 104)
    g.fillStyle = '#5A4A3A'; g.font = '15px "Atkinson Hyperlegible", sans-serif'; g.fillText('… sur la porcelaine du chef', 470, 122)
    return c
  }
  return {
    aider: () => jeu.robinet === 'chaud' && !jeu.ouvert ? dire([H, 'Laisse couler le chaud, gamin. La croûte fond, il faut juste attendre.']) : jeu.ouvert ? dire([H, 'La sortie, à droite. Tu attends que ça refige ?']) : ['bonde', 'libre'].includes(fourchette.ou) ? indices('g', INDICES_BONDE) : indices('g2', INDICES_ROBINETS),
    async debut() {
      sons.plouf(); b.eclater(ARRIVEE[0] + 60, 600, 16)
      await pause(0.3)
      await parler([P, 'Pouah. Où je suis tombé ?'], [H, "Le bac à graisse. Tout ce que la cuisine jette finit ici. Moi aussi, presque."], [P, 'Il y a une sortie, là-haut à droite. Mais une croûte jaune la bouche.'])
    }
  }
}
