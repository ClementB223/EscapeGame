// La main du chef qui plonge dans l'aquarium. Dessins : outils/main_chef.py.
// Position = le creux de la main, en px de scène, dans le plan du poisson ; le bras part toujours du dessus du bac.
import * as THREE from 'three'

const Z = -1.15 // derrière le couvercle, devant les vagues du fond
const EPAULE = [1230, -260] // d'où vient le bras, hors champ
const CREUX = 110 // de la paume au creux de la main
// [base x, y (depuis le creux), échelle, phalange ouverte → fermée, bout ouvert → fermé, profondeur]
const DOIGTS = [
  [62, -92, 0.95, -66, 10, 26, 44, -0.03], [34, -68, 1.1, -40, 14, 20, 52, 0.03],
  [-2, -62, 1.06, -10, 18, 12, 62, 0.05], [-66, -96, 1, 62, -6, -24, -54, -0.05]
]
const tourne = (o, deg) => { o.rotation.z = -deg * Math.PI / 180 }

export async function creerMain(d, zPoisson) {
  const piece = async (nom, w, h, pivot) => {
    const g = await d.image(`/img/s1/main_${nom}.webp`, [0, 0, w, h], 0, pivot)
    g.mesh.userData.liseré = true // ni visée à la souris, ni mise en surbrillance
    g.position.set(0, 0, 0); return g
  }
  const racine = new THREE.Group(), bras = await piece('bras', 300, 1250, [150, 1150 + CREUX]); racine.add(bras)
  const doigts = []
  for (const [x, y, e, , , , , z] of DOIGTS) {
    const a = await piece('doigt', 96, 160, [45, 40]), b = await piece('bout', 84, 150, [40, 32])
    a.position.set(x / 100, -y / 100, z); a.scale.setScalar(e); b.position.set(0, -0.8, -0.01)
    a.add(b); racine.add(a); doigts.push([a, b])
  }
  d.ajouter(racine); racine.visible = false
  const oeil = d.camera.position.clone(), p = new THREE.Vector3()
  return {
    x: EPAULE[0], y: -200,
    // prise : 0 grande ouverte, 1 refermée. « frisson » fait remuer les doigts.
    poser(x, y, prise = 0, frisson = 0) {
      this.x = x; this.y = y; racine.visible = y > -190
      // La main est derrière le poisson : on la place dans l'axe du regard, pour qu'elle tombe pile sur lui à l'écran.
      p.copy(d.versMonde(x, y, zPoisson)); racine.position.copy(p.lerp(oeil, (Z - zPoisson) / (oeil.z - zPoisson)))
      tourne(racine, Math.atan2(EPAULE[0] - x, y - EPAULE[1]) * 180 / Math.PI)
      DOIGTS.forEach(([, , , a0, a1, b0, b1], i) => {
        const k = Math.min(1, Math.max(0, prise * 0.88 + Math.sin(frisson * 9 + i * 1.7) * (frisson ? 0.1 : 0)))
        tourne(doigts[i][0], a0 + (a1 - a0) * k); tourne(doigts[i][1], b0 + (b1 - b0) * k)
      })
    }
  }
}
