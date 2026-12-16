// Le décor de l'évier, comme l'aquarium et la cuisine : le dessin 2D d'origine en volume, au même cadrage.
// Le placard peint est posé sur un relief (plan de travail, montants, seau, bidons), l'évier est un vrai bac
// en coupe, et les objets (robinet, levier, bonde, éponge, tuyau) sont les découpes du jeu 2D.
import * as THREE from 'three'
import { relief } from './relief.js'
import { murPeint, reglages, decoupe, X, Y } from './peint.js'

const MUR = -2.6, AMPLEUR = 3.9, PLACARD = -1.7, AVANT = 1.1
const BAC = { x0: 322, x1: 1283, y0: 232, y1: 662, z0: -1.25, z1: 1.05 }
export const REGLAGES = reglages(MUR, {})

export async function decor4(d) {
  const charge = new THREE.TextureLoader()
  const tex = async (nom) => { const t = await charge.loadAsync(`/img/s4/${nom}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  const [fond, robinet, levier, bonde, eponge, tuyau] = await Promise.all(['fond', 'robinet', 'levier_0', 'bonde', 'eponge', 'tuyau'].map(tex))
  const n = d.n
  const ajoute = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); d.ajouter(o); return o }
  const pose = (o, [x, y, w, hh], z) => { o.position.set(X(x + w / 2), Y(y + hh / 2), z); return ajoute(o) }
  const base = (o) => { o.userData.base = { position: o.position.clone(), rotation: o.rotation.clone() }; return o }

  // Sur un écran plus large, les côtés prolongent les montants du placard (pas un second seau, de seconds bidons).
  murPeint(d, fond, { mur: MUR, ampleur: AMPLEUR, bordG: 145, bordD: 98 }, ({ rect, degrade }) => {
    rect(PLACARD, 60, 292, 1860, 985) // le fond du placard
    rect(-0.75, 150, 722, 596, 1012) // le seau
    rect(-0.95, 1588, 636, 1822, 1016) // les bidons
    degrade(PLACARD, AVANT, 0, 985, 1920, 1046); rect(AVANT, 0, 1046, 1920, 1080) // le sol du placard, et la plinthe
    rect(AVANT, 0, 222, 1920, 292); rect(-0.9, 0, 292, 62, 1046); rect(-0.9, 1856, 292, 1920, 1046) // plan de travail et montants
    rect(BAC.z0, BAC.x0, BAC.y0, BAC.x1, BAC.y1) // l'évier, vu en coupe
  })
  evier(d)
  // Le seau et les bidons : découpés dans le dessin et gonflés, comme l'éponge et le robinet.
  const seau = (g) => { g.moveTo(24, 8); g.lineTo(450, 4); g.lineTo(448, 32); g.lineTo(396, 296); g.lineTo(78, 296); g.lineTo(56, 222); g.lineTo(0, 210); g.lineTo(10, 40); g.closePath() }
  pose(relief(decoupe(fond, [148, 718, 450, 300], seau), 450, 300, { pas: 4, rayon: 34, haut: 40, epaisseur: 0.3, couches: 5, tranche: '#1C2B2E' }), [148, 718, 450, 300], -0.72)
  const bidon = (cap) => (g, w, h) => { g.roundRect(0, cap, w, h - cap, 16); g.rect(w * 0.08, 0, w * 0.42, cap) }
  pose(relief(decoupe(fond, [1678, 636, 142, 378], bidon(28)), 142, 378, { pas: 4, rayon: 26, haut: 30, epaisseur: 0.3, couches: 5, tranche: '#2E2C2A' }), [1678, 636, 142, 378], -0.95)
  pose(relief(decoupe(fond, [1592, 744, 140, 270], bidon(28)), 140, 270, { pas: 4, rayon: 26, haut: 30, epaisseur: 0.3, couches: 5, tranche: '#4A4038' }), [1592, 744, 140, 270], -0.7)
  pose(relief(tuyau, 815, 689, { pas: 3, rayon: 5, haut: 6, epaisseur: 0.1, couches: 2, tranche: '#5E6F70' }), [761, 391, 815, 689], 0.34)
  pose(relief(robinet, 268, 302, { pas: 3, rayon: 30, haut: 34, epaisseur: 0.3, couches: 6, tranche: '#4C5859' }), [367, 39, 268, 302], -0.6)
  n.eponge = base(pose(relief(eponge, 160, 88, { pas: 3, rayon: 16, haut: 22, epaisseur: 0.36, couches: 8, tranche: '#8A7656' }), [193, 148, 160, 88], -0.45))
  n.bonde = base(pose(relief(bonde, 109, 367, { pas: 3, rayon: 8, haut: 10, epaisseur: 0.12, couches: 3, tranche: '#30383A' }), [743, 284, 109, 367], -0.1))
  // Le levier tourne autour de son disque : un groupe placé au pivot, le dessin décalé dedans.
  const pivot = [412, 171], lv = relief(levier, 205, 111, { pas: 3, rayon: 12, haut: 14, epaisseur: 0.25, couches: 5, tranche: '#8A3A2C' })
  lv.position.set((237 + 102.5 - pivot[0]) / 100, -(86 + 55.5 - pivot[1]) / 100, 0)
  const g = new THREE.Group(); g.position.set(X(pivot[0]), Y(pivot[1]), -0.5); g.add(lv); n.levier = base(ajoute(g))

  // Lumière : le carrelage bleu à gauche, la lueur orange de la cuisine à droite.
  const { hemi, lampe, chaude } = d.lumieres
  hemi.color.set('#E8EEEA'); hemi.groundColor.set('#1E3036'); hemi.intensity = 2
  lampe.color.set('#FFF0DC'); lampe.intensity = 1.6; lampe.position.set(-5, 9, 11)
  lampe.shadow.radius = 5; lampe.shadow.normalBias = 0.03
  chaude.color.set('#FF7A52'); chaude.intensity = 18; chaude.distance = 8; chaude.position.set(X(1650), Y(120), MUR + 1)
}

// --- L'évier en coupe : ses parois en inox (le contour blanc du dessin), extrudées de l'arrière à l'avant ---
function evier(d) {
  const { x0, x1, y0, y1, z0, z1 } = BAC, P = z1 - z0, cz = (z0 + z1) / 2
  const inox = new THREE.MeshStandardMaterial({ color: '#C7D0CD', roughness: 0.35, metalness: 0.35, emissive: '#2A3A3E', emissiveIntensity: 0.4 })
  const boite = (ax, ay, bx, by) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry((bx - ax) / 100, (by - ay) / 100, P), inox)
    b.position.set(X((ax + bx) / 2), Y((ay + by) / 2), cz); b.castShadow = b.receiveShadow = true; d.ajouter(b)
  }
  boite(x0, y0 + 58, x0 + 36, y1); boite(x1 - 36, y0 + 58, x1, y1) // les côtés, sous le plan de travail
  boite(x0 + 36, y1 - 20, 770, y1); boite(830, y1 - 20, x1 - 36, y1) // le fond, percé pour la bonde
  // Le rebord avant, et une vitre à peine visible : on regarde dans l'évier comme dans un aquarium.
  const rebord = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) / 100, 0.1, 0.12), inox); rebord.position.set(X((x0 + x1) / 2), Y(y1 - 4), z1); d.ajouter(rebord)
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0 - 72) / 100, (y1 - y0 - 78) / 100), new THREE.MeshStandardMaterial({ color: '#9FD0DA', transparent: true, opacity: 0.06, roughness: 0.05, depthWrite: false }))
  vitre.position.set(X((x0 + x1) / 2), Y((y0 + 58 + y1 - 20) / 2), z1); vitre.renderOrder = 12; d.ajouter(vitre)
}
