// Du dessin au volume : une image découpée devient un relief gonflé, avec une vraie tranche de carton.
import * as THREE from 'three'

// Hauteur de chaque point d'une grille (nx+1)×(ny+1) : 0 au bord du découpage, `haut` à `rayon` px vers l'intérieur.
export function hauteurs(img, w, h, nx, ny, rayon, haut) {
  const c = document.createElement('canvas'); c.width = nx + 1; c.height = ny + 1
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, nx + 1, ny + 1)
  const px = g.getImageData(0, 0, nx + 1, ny + 1).data, W = nx + 1, d = new Float32Array(W * (ny + 1))
  const ax = w / nx, ay = h / ny, diag = Math.hypot(ax, ay), lire = (x, y) => (x < 0 || y < 0 || x > nx || y > ny ? 0 : d[y * W + x])
  for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) {
    d[y * W + x] = px[(y * W + x) * 4 + 3] < 128 ? 0 : Math.min(lire(x - 1, y) + ax, lire(x, y - 1) + ay, lire(x - 1, y - 1) + diag, lire(x + 1, y - 1) + diag)
  }
  for (let y = ny; y >= 0; y--) for (let x = nx; x >= 0; x--) {
    d[y * W + x] = Math.min(d[y * W + x], lire(x + 1, y) + ax, lire(x, y + 1) + ay, lire(x + 1, y + 1) + diag, lire(x - 1, y + 1) + diag)
  }
  return d.map((v) => { const k = 1 - Math.min(1, v / rayon); return haut * Math.sqrt(1 - k * k) })
}

// Pousse vers l'avant les sommets d'un PlaneGeometry(w·e, h·e, nx, ny). `plus(x, y)` ajoute une forme (px de l'image).
export function gonfler(geo, img, w, h, { rayon = 20, haut = 20, e = 1, plus } = {}) {
  const { widthSegments: nx, heightSegments: ny } = geo.parameters, z = hauteurs(img, w, h, nx, ny, rayon, haut), p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = (i % (nx + 1)) / nx * w, y = Math.floor(i / (nx + 1)) / ny * h
    p.setZ(i, (z[i] + (plus ? plus(x, y) : 0)) * e)
  }
  p.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere()
}

// Safari (et tout navigateur sur iPhone/iPad, qui tourne sous WebKit) : le détourage lissé par l'anticrénelage
// (alphaToCoverage) y fait clignoter des pixels, qui laissent voir l'eau bleue derrière. Là, on détoure net.
export const SAFARI = (() => {
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Safari/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/.test(ua))
})()
export const matierePapier = (map, plus = {}) => (map.colorSpace = THREE.SRGBColorSpace) && new THREE.MeshStandardMaterial({
  map, bumpMap: map, bumpScale: 1.6, alphaTest: 0.5, alphaToCoverage: !SAFARI, side: THREE.DoubleSide, roughness: 1, ...plus
})

// Les personnages : le même papier, mais éclairé de l'intérieur et plus saturé, pour qu'ils ressortent du décor.
export function matierePerso(map) {
  // Transparent : pas de détourage lissé en plus (les deux ensemble clignotent sur Safari).
  const m = matierePapier(map, { transparent: true, alphaToCoverage: false, emissive: new THREE.Color('#FFFFFF'), emissiveMap: map, emissiveIntensity: 0.42 })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float gris = dot(outgoingLight, vec3(.3, .59, .11));
      outgoingLight = max(mix(vec3(gris), outgoingLight, 1.22), 0.);
      #include <opaque_fragment>`)
  }
  return m
}

// Un groupe : le relief devant, et derrière lui la tranche de carton, couche après couche.
export function relief(map, w, h, { pas = 4, epaisseur = 0.3, couches = 7, tranche = '#6E523A', e = 0.01, ...forme } = {}) {
  // Pas plus de 150 mailles par côté : au-delà, le relief ne se voit pas mieux et la carte graphique peine.
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(w * e, h * e, Math.min(150, Math.round(w / pas)), Math.min(150, Math.round(h / pas)))
  gonfler(geo, map.image, w, h, { ...forme, e })
  const face = new THREE.Mesh(geo, matierePapier(map)); face.castShadow = face.receiveShadow = true
  face.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5, side: THREE.DoubleSide })
  g.add(face); g.face = face
  const plat = new THREE.PlaneGeometry(w * e, h * e), alpha = new THREE.MeshStandardMaterial({ map, color: '#000', emissive: new THREE.Color(tranche), emissiveIntensity: 0.55, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 })
  for (let i = 1; i <= couches; i++) { const m = new THREE.Mesh(plat, alpha); m.position.z = -epaisseur * i / couches; g.add(m) }
  return g
}
