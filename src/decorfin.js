// La mer, comme les autres salles : le dessin 2D en relief, au cadrage de l'aquarium.
// Le quai et le restaurant avancent, la bouche du tuyau se creuse, le large reste loin ;
// des algues découpées dans le papier de l'aquarium ondulent au premier plan (fin.js les fait bouger).
import * as THREE from 'three'
import { relief } from './relief.js'
import { murPeint, reglages, X, Y } from './peint.js'

const LOIN = -4.2
export const REGLAGES = reglages(LOIN, { 1: -1, 2: -1 })

export async function decorfin(d) {
  const charge = new THREE.TextureLoader()
  const tex = async (src) => { const t = await charge.loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  const [mer, plante] = await Promise.all([tex('/img/sfin/mer.webp'), tex('/img/s1/plante.webp')])
  murPeint(d, mer, { mur: LOIN, ampleur: 4.2, pente: 0.5, echelle: 1.45 }, ({ rect, rond, poly, degrade }) => {
    poly(-3.6, [1570, 300], [1920, 300], [1920, 420], [1560, 420]) // le cap et son phare
    rect(-1.9, 0, 60, 640, 398) // le restaurant, sur le quai
    rect(-1.4, 0, 398, 655, 1000) // le quai
    rond(-1.15, 330, 700, 160); rond(-2.8, 330, 700, 120) // la bouche du tuyau, et le noir dedans
    rect(-1.0, 28, 560, 182, 842) // la grille ouverte
    degrade(LOIN, -0.4, 0, 960, 1920, 1080) // le fond de sable avance
  })
  // Les algues : la plante de l'aquarium sans son pot (on est en mer), pivot au pied, pour onduler.
  const H = 770, c = document.createElement('canvas'); c.width = 280; c.height = H; c.getContext('2d').drawImage(plante.image, 0, 0, 280, H, 0, 0, 280, H)
  const algue = new THREE.CanvasTexture(c); algue.colorSpace = THREE.SRGBColorSpace
  for (const [i, [x, z, s]] of [[1690, 0.2, 0.42], [1180, -1.4, 0.34], [760, -0.4, 0.38], [1460, -2.2, 0.3], [560, 0.6, 0.3]].entries()) {
    const h = H * s, a = relief(algue, 280, H, { pas: 6, rayon: 22, haut: 16, epaisseur: 0.06, couches: 2, tranche: '#7A2E22' })
    a.scale.setScalar(s); a.position.y = h / 200
    const g = new THREE.Group(); g.add(a); g.position.set(X(x), Y(1070), z); g.rotation.z = (i % 2 ? -1 : 1) * 0.04
    g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true })
    g.userData.base = { position: g.position.clone(), rotation: g.rotation.clone() }
    d.ajouter(g); d.n['algue_' + i] = g
  }
  const { hemi, lampe, chaude } = d.lumieres
  hemi.color.set('#D6E6EE'); hemi.groundColor.set('#10202A'); hemi.intensity = 1.9
  lampe.color.set('#DCE8F4'); lampe.intensity = 1.6; lampe.position.set(3, 10, 8) // la lune
  chaude.color.set('#FF8A60'); chaude.intensity = 10; chaude.distance = 8; chaude.position.set(X(320), Y(260), -0.8) // les fenêtres du restaurant
}
