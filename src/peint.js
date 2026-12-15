// Un décor peint du jeu 2D posé sur un relief, vu de face au même cadrage (cuisine, évier…) :
// une carte en niveaux de gris dit de combien chaque endroit avance. L'image est prolongée en miroir tout autour,
// pour que la caméra de côté ne voie jamais son bord.
import * as THREE from 'three'

export const X = (px) => (px - 960) / 100, Y = (py) => (540 - py) / 100
export const reglages = (mur, calques) => ({
  modele: false, tons: false, relief: true,
  camera: { position: [3.4, 1.2, 17.6], cible: [0.3, -0.3, -1], fov: 2 * Math.atan(5.4 / 16.6) * 180 / Math.PI }, // le cadrage de l'aquarium
  fond: { z: mur, k: 1, x: 0, y: 0 }, calques, bouge: [1.7, 0.7]
})

// peindre({ rect, poly, rond, degrade }) : chaque forme reçoit une profondeur z (en mètres).
// pente : sous l'image, de combien le sol continue d'avancer par mètre.
export function murPeint(d, map, { mur, ampleur, pente = 0 }, peindre) {
  const gris = (z) => Math.round(64 + (z - mur) / ampleur * 191), zDe = (v) => mur + (v - 64) / 191 * ampleur
  const NX = 320, NY = 180, c = document.createElement('canvas'); c.width = NX + 1; c.height = NY + 1
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale((NX + 1) / 1920, (NY + 1) / 1080)
  const coul = (z) => { const v = gris(z); return `rgb(${v},${v},${v})` }
  const poly = (z, ...p) => { g.fillStyle = coul(z); g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.fill() }
  const rect = (z, x0, y0, x1, y1) => poly(z, [x0, y0], [x1, y0], [x1, y1], [x0, y1])
  const rond = (z, x, y, r) => { g.fillStyle = coul(z); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
  const degrade = (za, zb, x0, y0, x1, y1) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, coul(za)); l.addColorStop(1, coul(zb)); g.fillStyle = l; g.fillRect(x0, y0, x1 - x0, y1 - y0) }
  rect(mur, 0, 0, 1920, 1080)
  peindre({ rect, poly, rond, degrade })
  const MARGE = 1.9, dans = (q) => Math.abs(q > 1 ? 2 - q : q)
  const doux = document.createElement('canvas'); doux.width = NX + 1; doux.height = NY + 1
  const gd = doux.getContext('2d', { willReadFrequently: true }); gd.filter = 'blur(1.6px)'; gd.drawImage(c, 0, 0)
  const px = gd.getImageData(0, 0, NX + 1, NY + 1).data
  const geo = new THREE.PlaneGeometry(19.2 * MARGE, 10.8 * MARGE, NX, NY), p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const ix = i % (NX + 1), iy = Math.floor(i / (NX + 1))
    const qx = (ix / NX - 0.5) * MARGE + 0.5, qy = (iy / NY - 0.5) * MARGE + 0.5
    let z = zDe(px[(Math.round(dans(qy) * NY) * (NX + 1) + Math.round(dans(qx) * NX)) * 4])
    if (qy > 1) z = zDe(px[(NY * (NX + 1) + Math.round(dans(qx) * NX)) * 4]) + (qy - 1) * 10.8 * pente
    p.setZ(i, z)
  }
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * MARGE + 0.5, (uv.getY(i) - 0.5) * MARGE + 0.5)
  geo.computeVertexNormals()
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.95, emissive: '#FFFFFF', emissiveMap: map, emissiveIntensity: 0.55 }))
  m.receiveShadow = true; d.ajouter(m)
  return m
}
