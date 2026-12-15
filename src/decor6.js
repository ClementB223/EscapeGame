// La vanne finale, comme les autres salles : le dessin 2D en relief, au cadrage de l'aquarium.
// Le panneau avance, ses trois hublots se creusent, le levier est la découpe du jeu 2D ; le filtre de la crevette
// est un anneau de métal au bout de son tuyau.
import * as THREE from 'three'
import { relief } from './relief.js'
import { murPeint, reglages, X, Y } from './peint.js'

const MUR = -2.6
export const REGLAGES = reglages(MUR, {})

export async function decor6(d, filtre) {
  const charge = new THREE.TextureLoader()
  const tex = async (nom) => { const t = await charge.loadAsync(`/img/s6/${nom}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  const [fond, levier] = await Promise.all(['fond', 'levier_0'].map(tex))
  murPeint(d, fond, { mur: MUR, ampleur: 3.4 }, ({ rect, rond }) => {
    for (const x of [470, 950, 1430]) rect(-2.2, x, 0, x + 100, 215) // les tuyaux du plafond
    rect(-2.2, 0, 400, 270, 530); rect(-2.2, 1650, 400, 1920, 530) // les tuyaux des côtés
    rect(-1.25, 200, 210, 1720, 728) // le panneau
    for (const x of [480, 960, 1440]) { rond(-1.0, x, 470, 212); rond(-1.6, x, 470, 172) } // hublots : la bague avance, le fond se creuse
    rect(-1.15, 808, 684, 1118, 1060); rect(-1.7, 912, 712, 1012, 1042) // la plaque du levier, et sa fente
  })
  // Le levier, qui coulisse dans sa fente (salle6.js le fait descendre).
  const lv = relief(levier, 279, 225, { pas: 3, rayon: 16, haut: 18, epaisseur: 0.3, couches: 5, tranche: '#7E3428' })
  lv.position.set(X(822 + 139.5), Y(701 + 112.5), -0.85); lv.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true })
  lv.userData.base = { position: lv.position.clone(), rotation: lv.rotation.clone() }
  d.ajouter(lv); d.n.levier = lv
  // Le filtre : un anneau de métal au bout du tuyau qui sort du mur.
  const metal = new THREE.MeshStandardMaterial({ color: '#8FA3A2', roughness: 0.4, metalness: 0.35 })
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(filtre.r / 100 + 0.04, 0.09, 12, 48), metal)
  anneau.position.set(X(filtre.x), Y(filtre.y), -0.5); anneau.castShadow = true; d.ajouter(anneau)
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(filtre.r / 100 + 0.06, filtre.r / 100 + 0.06, 2.1, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#2C3E42', roughness: 0.7, side: THREE.DoubleSide }))
  tube.rotation.x = Math.PI / 2; tube.position.set(X(filtre.x), Y(filtre.y), -1.55); tube.receiveShadow = true; d.ajouter(tube)

  const { hemi, lampe, chaude } = d.lumieres
  hemi.color.set('#E4ECEA'); hemi.groundColor.set('#141E22'); hemi.intensity = 1.8
  lampe.color.set('#FFF0DC'); lampe.intensity = 1.5; lampe.position.set(-5, 9, 11)
  lampe.shadow.radius = 5; lampe.shadow.normalBias = 0.03
  chaude.color.set('#FF7A52'); chaude.intensity = 14; chaude.distance = 8; chaude.position.set(X(1850), Y(300), MUR + 1)
}
