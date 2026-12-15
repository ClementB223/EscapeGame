// Le bac à graisse, comme les autres salles : le dessin 2D en relief, au cadrage de l'aquarium.
// Le cadre riveté du bac est découpé dans le dessin et avancé devant l'eau ; les deux volants aussi, pour tourner.
import * as THREE from 'three'
import { relief } from './relief.js'
import { murPeint, reglages, decoupe, ROND, CADRE, X, Y } from './peint.js'

const MUR = -2.6, ARRIERE = -1.25, AVANT = 0.95
const CADRE_BAC = [315, 380, 1285, 688], EP = 36
export const REGLAGES = reglages(MUR, {})

export async function decorg(d) {
  const fond = await new THREE.TextureLoader().loadAsync('/img/sg/fond.webp'); fond.colorSpace = THREE.SRGBColorSpace; fond.anisotropy = 8
  const ajoute = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); d.ajouter(o); return o }
  const pose = (o, [x, y, w, h], z) => { o.position.set(X(x + w / 2), Y(y + h / 2), z); return ajoute(o) }

  murPeint(d, fond, { mur: MUR, ampleur: 3.6, pente: 0.5, bordG: 165 }, ({ rect, poly, rond }) => {
    rond(-2.35, 233, 253, 62); rond(-2.35, 397, 253, 62) // les volants peints, au ras de leur découpe
    rect(-1.6, 0, 0, 1920, 95) // le carrelage du dessus avance : c'est le dessous de l'évier
    rect(-2.35, 210, 95, 280, 470); poly(-2.35, [210, 430], [280, 430], [360, 470], [360, 520], [240, 520]) // le tuyau d'arrivée
    rect(-2.15, 1535, 478, 1920, 562) // le tuyau de sortie
    rect(ARRIERE, 315, 380, 1600, 1080) // le fond du bac, contre le mur
  })
  // Le cadre de devant, découpé dans le dessin ; celui du fond reste peint.
  const [x0, y0, w, h] = CADRE_BAC, x1 = x0 + w, y1 = y0 + h, P = AVANT - ARRIERE
  const cadre = decoupe(fond, CADRE_BAC, CADRE(EP))
  pose(relief(cadre, w, h, { pas: 4, rayon: 8, haut: 9, epaisseur: 0.14, couches: 3, tranche: '#3F4C47' }), CADRE_BAC, AVANT)
  const metal = new THREE.MeshStandardMaterial({ color: '#7C8A80', roughness: 0.6, metalness: 0.2 })
  for (const [x, y] of [[x0 + 17, y0 + 17], [x1 - 17, y0 + 17], [x0 + 17, y1 - 17], [x1 - 17, y1 - 17]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, P), metal); b.position.set(X(x), Y(y), (AVANT + ARRIERE) / 2); ajoute(b)
  }
  const vitre = new THREE.MeshStandardMaterial({ color: '#9FD0DA', transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })
  for (const x of [x0 + 17, x1 - 17]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(P, (h - 34) / 100), vitre); v.position.set(X(x), Y((y0 + y1) / 2), (AVANT + ARRIERE) / 2); v.rotation.y = Math.PI / 2; v.renderOrder = 12; d.ajouter(v) }
  // Les volants : découpés ronds, ils tournent quand l'eau coule (graisse.js les cherche dans d.n).
  for (const [nom, cx] of [['vanne_chaud', 233], ['vanne_froid', 397]]) {
    const r = [cx - 57, 196, 114, 114]
    d.n[nom] = pose(relief(decoupe(fond, r, ROND), 114, 114, { pas: 3, rayon: 10, haut: 10, epaisseur: 0.04, couches: 2, tranche: '#5A4A44' }), r, -2.33)
  }

  const { hemi, lampe, chaude } = d.lumieres
  hemi.color.set('#E6EEE4'); hemi.groundColor.set('#1A2A26'); hemi.intensity = 1.8
  lampe.color.set('#FFF0D8'); lampe.intensity = 1.5; lampe.position.set(-5, 9, 11)
  lampe.shadow.radius = 5; lampe.shadow.normalBias = 0.03
  chaude.color.set('#E8C070'); chaude.intensity = 8; chaude.distance = 9; chaude.position.set(X(960), Y(560), 0.4) // la graisse jaune luit doucement
}
