// Le bac à graisse : sous l'évier, une croûte de graisse figée bouche la sortie. L'eau chaude la fait fondre.
import * as THREE from 'three'
import { plan, zone } from './scene.js'
import { diorama } from './trois.js'
import { decorg, REGLAGES } from './decorg.js'
import { grain } from './decor1.js'
import { charger, creerHeros, indices, piste, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { particules } from './liquide.js'
import { chaqueImage, plusTard, anime, pause, entree } from './temps.js'
import { sons } from './son.js'
import { marquer } from './etat.js'
import { parler, bruitage } from './parole.js'

// Coordonnées de scène (1920 x 1080), calées sur le décor.
export const BAC = { x: 466, y: 432, w: 1094, h: 606 }
export const CROUTE = { haut: 462, epais: 118 }
export const SORTIE = [1560, 532]
export const ROBINETS = { chaud: [232, 252], froid: [395, 252] }
export const ARRIVEE = [486, 500]
const ETIQ = [500, 352] // l'étiquette, sur le haut du cadre (px)
const N = 34

const INDICES = [
  [[H, "Une croûte de graisse. Les cuisiniers versent tout dans l'évier, et voilà ce que ça donne."]],
  [[H, "Le beurre, gamin. Dans une poêle froide, il reste dur. Dans une poêle chaude ?"]],
  [[H, "Le robinet rouge, c'est l'eau chaude. Ouvre-le et laisse couler jusqu'à ce que la croûte fonde jusqu'à la sortie."]]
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
  const jeu = { robinet: null, chaleur: 0, dur: 0, ouvert: false, parti: false, dit: {}, gratte: 0, lu: 0 }
  const largeur = BAC.w / N
  // Fausses pistes dessinées : une fourchette plantée dans la croûte, une bonde au fond du bac.
  const fourchette = { x: 1185, y: CROUTE.haut + 70, vy: 0, rot: 0.38, tombe: false }
  const BONDE = [BAC.x + BAC.w * 0.5, BAC.y + BAC.h - 22]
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
  // La fourchette plantée dans la croûte
  const fourche = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: '#B9C4C2', metalness: 0.6, roughness: 0.25 })
  // Elle penche vers nous : le manche sort de la croûte, les dents restent dedans.
  const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 1.6, 10), metal); manche.position.y = 0.5; fourche.add(manche)
  for (const dx of [-0.15, 0, 0.15]) { const dent = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.55, 8), metal); dent.position.set(dx, -0.5, 0); fourche.add(dent) }
  const pont = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.08), metal); pont.position.y = -0.26; fourche.add(pont)
  fourche.traverse((m) => { if (m.isMesh) m.castShadow = true }); fourche.scale.setScalar(1.3)
  d.ajouter(fourche)
  // La bonde, au fond du bac : une grille ronde contre la paroi du fond, en bas.
  const fonte = new THREE.MeshStandardMaterial({ color: '#5E6B66', metalness: 0.4, roughness: 0.5 })
  const bonde = new THREE.Group(); bonde.position.copy(d.versMonde(BONDE[0], BONDE[1] - 55, -1.2))
  bonde.add(new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), new THREE.MeshStandardMaterial({ color: '#0E1A18', roughness: 1 })))
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.07, 8, 28), fonte); bonde.add(anneau)
  for (const a of [0, Math.PI / 2]) { const barre = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.06), fonte); barre.rotation.z = a; barre.position.z = 0.03; bonde.add(barre) }
  const chaine = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12), fonte); chaine.position.set(0.5, 0.35, 0.05); bonde.add(chaine)
  bonde.traverse((m) => { if (m.isMesh) m.receiveShadow = true }); d.ajouter(bonde)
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
    // La fourchette tombe au fond quand la graisse qui la tenait a fondu.
    const fi = Math.floor((fourchette.x - BAC.x) / largeur)
    if (!fourchette.tombe && cols[fi]?.f > 0.6) fourchette.tombe = true
    if (fourchette.tombe && fourchette.y < BAC.y + BAC.h - 40) { fourchette.vy += 500 * dt; fourchette.y = Math.min(BAC.y + BAC.h - 40, fourchette.y + fourchette.vy * dt); fourchette.rot += 2.6 * dt }
    fourche.position.copy(d.versMonde(fourchette.x, fourchette.y, fourchette.tombe ? 0.2 : 0.95)); fourche.rotation.z = -fourchette.rot
    fourche.rotation.x += ((fourchette.tombe ? 0 : 0.35) - fourche.rotation.x) * 0.1
    // Les volants des vannes tournent quand l'eau coule.
    if (jeu.robinet) { const v = n['vanne_' + jeu.robinet]; v.userData.a = (v.userData.a || 0) - dt * 4; roue(v, v.userData.a) }
    if (jeu.robinet) {
      const chaud = jeu.robinet === 'chaud'
      for (let i = 0; i < 3; i++) pa.un({ x: ARRIVEE[0] + (Math.random() - 0.5) * 22, y: ARRIVEE[1] + i * 20, vy: 560, g: 700, vie: 0.6, r: 10, bas: CROUTE.haut + 10, c: chaud ? '#E9705C' : '#9FD0DA' })
      if (chaud && Math.random() < 0.5) pa.vapeur(BAC.x + Math.random() * front * largeur, CROUTE.haut, 1, 16)
      o.agite = Math.min(1, o.agite + 0.06)
    }
    // La croûte a fondu jusqu'à la sortie.
    if (!jeu.ouvert && jeu.chaleur >= 1.18) ouvrir()
  })

  const tourner = (nom) => {
    if (jeu.parti || jeu.ouvert) return
    const avant = jeu.robinet
    jeu.robinet = avant === nom ? null : nom
    sons.tinte(); sons.clapot()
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
    if (jeu.ouvert || jeu.coup) return
    jeu.coup = true; const x = Math.max(BAC.x + 160, Math.min(BAC.x + BAC.w - 160, heros.x))
    heros.cible = [x, CROUTE.haut + CROUTE.epais + 40, -60]; await pause(0.35)
    sons.cran(); bruitage(jeu.dur > 0.5 ? '[TONK]' : '[CRAC]'); b.eclater(x, CROUTE.haut + CROUTE.epais + 20, 6); heros.tremble = 1
    await pause(0.3); heros.cible = null; heros.tremble = 0; heros.vy = 400; jeu.coup = false
    const n = coups.n++
    if (n === 0) parler([P, "Je fonce dedans. Elle va bien finir par céder."])
    else if (n === 2) parler(jeu.dur > 0.5 ? [P, "Dure comme du bois. Je me suis fait une bosse."] : [P, "Trois coups de tête, trois miettes. Il me faudrait trois mois."], [H, "Tu as une tête de poisson, pas un marteau. Réfléchis plutôt."])
  })
  // Fausse piste : la fourchette creuse vraiment un trou dans la croûte… qui se rebouche derrière.
  zone(touches, 'fourchette', 'Une fourchette plantée dans la graisse', [1120, CROUTE.haut - 70, 140, 200], async () => {
    marquer('?fourchette')
    if (fourchette.tombe) return parler([P, 'La fourchette est tombée au fond. Bon débarras.'])
    if (jeu.ouvert || jeu.creuse) return
    jeu.creuse = true; const n = jeu.gratte++
    heros.cible = [fourchette.x - 20, CROUTE.haut + CROUTE.epais + 50, -40]
    if (n === 0) await parler([P, "Une fourchette ! Je peux creuser un passage avec."])
    sons.papier(); bruitage('[grat… grat… grat]')
    const fi = Math.floor((fourchette.x - BAC.x) / largeur), r0 = fourchette.rot
    await anime(0.6, (k) => { fourchette.rot = r0 + Math.sin(k * Math.PI * 6) * 0.12 }, (x) => x, true)
    fourchette.rot = r0
    for (let i = fi - 2; i <= fi + 2; i++) if (cols[i]) cols[i].c = Math.min(0.72, cols[i].c + (i === fi ? 0.3 : Math.abs(i - fi) === 1 ? 0.2 : 0.1))
    b.eclater(fourchette.x, CROUTE.haut + CROUTE.epais, 4)
    heros.cible = null; jeu.creuse = false
    if (n === 0) parler([P, 'Ça creuse ! Un vrai petit tunnel. Encore quelques coups.'])
    else if (n === 3) parler([P, 'Ça se rebouche derrière moi ! Cette graisse a de la mémoire.'], [H, "Plus que toi. Continue, tu sortiras pour Noël."], [H, "Et Noël, c'est le jour des huîtres. Évite."])
    else if (n === 6) parler([P, "Je creuse, elle rebouche. Je creuse, elle rebouche. Il doit y avoir plus malin."])
  })
  // Fausse piste : l'étiquette du bac. En gros : pas d'eau chaude. En tout petit : pas sur la porcelaine du chef.
  await d.image(await etiquette(), [ETIQ[0], ETIQ[1], 300, 70], 1.12)
  zone(touches, 'etiquette', 'Une étiquette, sur le bac', [ETIQ[0], ETIQ[1], 300, 70], () => {
    marquer('?etiquette'); const n = jeu.lu++
    if (n === 0) return parler([P, "Une étiquette, collée sur le bac : « NE JAMAIS VERSER D'EAU CHAUDE ! »"], [P, "Ah. Bon. Pas d'eau chaude, alors."])
    if (n === 1) return parler([P, "Il y a une ligne en tout petit, dessous : « … sur la porcelaine du chef. »"], [P, "Ce n'est pas pour le bac. C'est pour les assiettes."])
    parler([P, "« Jamais d'eau chaude… sur la porcelaine du chef. » Rien sur la graisse."])
  }).dataset.z = 1.12
  piste(touches, 'bonde', 'La bonde, au fond du bac', [BONDE[0] - 60, BONDE[1] - 125, 120, 150], () => {
    heros.cible = [BONDE[0], BONDE[1] - 70, 80]; sons.bouchon(); bruitage('[glou... glou.]'); o.agite = 0.6
    plusTard(() => { heros.cible = null }, 1100)
    parler([P, "Une bonde, au fond ! Si je vide le bac, la croûte descendra avec l'eau."], [P, "Elle s'entrouvre et se rebouche aussitôt. La graisse a tout colmaté, même en bas."])
  }, [P, 'La bonde est collée. La graisse est partout. Même dans mes pensées.'])
  piste(touches, 'trappe', 'Une trappe de visite, sur le bac', [880, 392, 300, 48], () => parler(
    [P, "Une trappe de visite, sur le dessus du bac !"],
    [P, "Boulonnée. De l'autre côté, évidemment. Les trappes s'ouvrent toujours de l'autre côté."]
  ), [P, 'La trappe. Boulonnée de dehors.'])
  for (const [id, z] of [['chaud', -1.2], ['froid', -1.2], ['fourchette', -0.2], ['bonde', -0.2], ['trappe', -0.15]]) document.querySelector('#z-' + id).dataset.z = z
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
    const { x, y } = heros
    await anime(0.7, (k) => { heros.x = x + (SORTIE[0] - 60 - x) * k; heros.y = y + (SORTIE[1] + 10 - y) * k; heros.rot = -20 * k })
    sons.plouf(); bruitage('[FLOUCH]')
    await anime(0.6, (k) => { heros.x = SORTIE[0] - 60 + 500 * k; heros.rot = 0 }, entree)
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
    aider: () => jeu.ouvert ? parler([H, 'La sortie, à droite. Tu attends que ça refige ?']) : indices('g', INDICES),
    async debut() {
      sons.plouf(); b.eclater(ARRIVEE[0] + 60, 600, 16)
      await pause(0.3)
      await parler([P, 'Pouah. Où je suis tombé ?'], [H, "Le bac à graisse. Tout ce que la cuisine jette finit ici. Moi aussi, presque."], [P, 'Il y a une sortie, là-haut à droite. Mais une croûte jaune la bouche.'])
    }
  }
}
