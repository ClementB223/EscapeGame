// Le décor de la cuisine, comme l'aquarium (decor1.js) : le dessin 2D d'origine, vu de face au même cadrage,
// mais en volume. Le mur peint est posé sur un relief (hotte, four, porte), prolongé en miroir sur les côtés ;
// les objets sont les découpes du jeu 2D, avec une épaisseur de carton.
import * as THREE from 'three'
import { relief } from './relief.js'
import { murPeint, reglages, X, Y } from './peint.js'

const MUR = -2.6, AMPLEUR = 3.5 // profondeur du carrelage, et de combien le relief peut avancer
export const REGLAGES = reglages(MUR, { 0: 'fond', 1: -2.35, 3: -1.1, 4: -1.95, 5: -1.4, 6: -0.8, 7: -0.3, 12: -1.0, 13: -1.0 })

export async function decor3(d) {
  const charge = new THREE.TextureLoader()
  const tex = async (nom) => { const t = await charge.loadAsync(`/img/s3/${nom}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  const [fond, bacImg, evier, rigole, casserole] = await Promise.all(['fond', 'bac', 'evier', 'rigole', 'casserole'].map(tex))
  const ajoute = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); d.ajouter(o); return o }
  const pose = (o, [x, y, w, hh], z) => { o.position.set(X(x + w / 2), Y(y + hh / 2), z); return ajoute(o) }

  mur(d, fond)
  pose(relief(casserole, 176, 116, { pas: 2.5, rayon: 22, haut: 26, epaisseur: 0.5, couches: 8, tranche: '#2A3A3C' }), [755, 589, 176, 116], -1.2)
  pose(relief(evier, 406, 281, { pas: 4, rayon: 18, haut: 16, epaisseur: 0.5, couches: 8, tranche: '#4A4A42' }), [1495, 799, 406, 281], -0.15)
  pose(relief(rigole, 869, 124, { pas: 4, rayon: 14, haut: 12, epaisseur: 0.3, couches: 5, tranche: '#2C4048' }), [674, 905, 869, 124], 0.25)
  bac(d, bacImg)

  // Lumière : froide et douce de face, la porte du fond rougeoie, la hotte éclaire la plaque.
  const { hemi, lampe, chaude } = d.lumieres
  hemi.color.set('#EEF0EA'); hemi.groundColor.set('#24373C'); hemi.intensity = 2
  lampe.color.set('#FFF0DC'); lampe.intensity = 1.7; lampe.position.set(-5, 9, 11)
  lampe.shadow.radius = 5; lampe.shadow.normalBias = 0.03
  chaude.color.set('#FF6A4E'); chaude.intensity = 22; chaude.distance = 7; chaude.position.set(X(1700), Y(420), MUR + 0.35)
  const hotte = new THREE.PointLight('#FFE2B8', 10, 6, 1.6); hotte.position.set(X(1110), Y(330), -1.4); d.ajouter(hotte)
}

// --- Le bac du poisson : le cadre dessiné devant, le même au fond, des montants entre les deux, et des vitres ---
function bac(d, map) {
  const [x0, y0, x1, y1] = [129, 638, 693, 1013], z0 = -0.95, z1 = 0.95, P = z1 - z0
  const metal = new THREE.MeshStandardMaterial({ color: '#7C8B88', roughness: 0.55, metalness: 0.25 })
  const cadre = (z, teinte) => {
    const r = relief(map, x1 - x0, y1 - y0, { pas: 3, rayon: 6, haut: 7, epaisseur: 0.12, couches: 3, tranche: '#3C4847' })
    r.position.set(X((x0 + x1) / 2), Y((y0 + y1) / 2), z); if (teinte) r.face.material.color.set(teinte)
    r.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); d.ajouter(r)
  }
  cadre(z1); cadre(z0, '#8A9592')
  const e = 0.14
  for (const [x, y] of [[x0 + 9, y0 + 9], [x1 - 9, y0 + 9], [x0 + 9, y1 - 9], [x1 - 9, y1 - 9]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(e, e, P), metal); b.position.set(X(x), Y(y), 0); b.castShadow = true; d.ajouter(b)
  }
  const fondBac = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) / 100, 0.08, P), new THREE.MeshStandardMaterial({ color: '#1C2E33', roughness: 0.9 }))
  fondBac.position.set(X((x0 + x1) / 2), Y(y1 - 12), 0); fondBac.receiveShadow = true; d.ajouter(fondBac)
  const vitre = new THREE.MeshStandardMaterial({ color: '#9FD0DA', transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })
  for (const x of [x0 + 9, x1 - 9]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(P, (y1 - y0 - 18) / 100), vitre); v.position.set(X(x), Y((y0 + y1) / 2), 0); v.rotation.y = Math.PI / 2; v.renderOrder = 12; d.ajouter(v) }
}

// --- Le mur peint, posé sur un relief : hotte, barre, poêles, four et sol avancent, la porte se creuse ---
const SOL = 705, BORD = -0.45 // le sol avance du pied du mur jusque derrière l'évier et la rigole
function mur(d, map) {
  murPeint(d, map, { mur: MUR, ampleur: AMPLEUR, pente: (BORD - MUR) / 3.75 * 0.6 }, ({ rect, poly, rond, degrade }) => {
    degrade(MUR, BORD, 0, SOL, 1920, 1080)
    poly(-1.55, [835, 0], [1395, 0], [1500, 155], [720, 155]); rect(-1.35, 718, 152, 1502, 224) // la hotte
    rect(-1.95, 816, 284, 1464, 314) // la barre des tickets
    rect(-2.3, 338, 118, 664, 152); rond(-2.35, 418, 298, 64); rond(-2.35, 580, 325, 56) // poêles
    rect(-1.2, 762, 686, 1476, 742); rect(-1.0, 770, 742, 1468, 962) // le four : le dessus un peu en retrait, la façade devant
    rect(MUR - 0.12, 1556, 198, 1806, 764); rond(MUR - 0.2, 1685, 345, 74) // la porte, et son hublot
  })
}
