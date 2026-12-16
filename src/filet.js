// Un filet de liquide en papier : un ruban bombé qui suit un chemin, et dont les bandes défilent vers le bas.
// Il a un début et une fin : la tête tombe quand on ouvre, la queue se détache et tombe à son tour quand on ferme.
import * as THREE from 'three'
import { matierePapier } from './relief.js'

const RANGS = 28, COLS = 6
// map : une texture qui se répète en hauteur (outils/evier_objets.py). pas : longueur d'un motif, en mètres.
export function creerFilet(map, { pas = 1.6, vitesse = 3.2 } = {}) {
  map.wrapT = THREE.RepeatWrapping
  const geo = new THREE.PlaneGeometry(1, 1, COLS, RANGS), mesh = new THREE.Mesh(geo, matierePapier(map, { bumpScale: 0.8 }))
  mesh.castShadow = true; mesh.frustumCulled = false; mesh.visible = false
  const pos = geo.attributes.position, uv = geo.attributes.uv, p = new THREE.Vector3(), q = new THREE.Vector3()
  return {
    mesh,
    // chemin(u, v) écrit dans v le point à u (0 : la source, 1 : l'arrivée) ; largeur(u) en mètres ; de, a : ce qui est visible.
    tracer(t, chemin, largeur, de = 0, a = 1) {
      mesh.visible = a - de > 0.01
      if (!mesh.visible) return
      let long = 0
      for (let i = 0; i <= RANGS; i++) {
        const u = de + (a - de) * i / RANGS
        chemin(Math.max(0, u - 0.01), q); chemin(Math.min(1, u + 0.01), p); p.sub(q); const l = Math.hypot(p.x, p.y) || 1, nx = -p.y / l, ny = p.x / l
        if (i) long += p.length() * (a - de) / RANGS / 0.02
        // La pointe s'effile tant que le filet n'a pas touché le fond ; la queue aussi, une fois le robinet fermé.
        const bout = Math.min(a < 1 ? Math.sqrt((1 - i / RANGS) * 5) : 1, de > 0 ? Math.sqrt(i / RANGS * 5) : 1, 1), w = largeur(u) * bout
        chemin(u, p)
        for (let j = 0; j <= COLS; j++) {
          const s = j / COLS - 0.5, n = i * (COLS + 1) + j
          pos.setXYZ(n, p.x + nx * s * w, p.y + ny * s * w, p.z + Math.cos(s * Math.PI) * w * 0.4)
          uv.setXY(n, 0.5 + s, (t * vitesse - long) / pas)
        }
      }
      pos.needsUpdate = uv.needsUpdate = true; geo.computeVertexNormals()
    }
  }
}
