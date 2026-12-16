// Le décor de la salle 1, en volume : la même image que le jeu 2D vue de face, mais tout a une épaisseur.
// Les dessins d'origine (public/img/s1) servent de textures ; ce qui est simple (tuyau, loquet, gravier) est modélisé ici.
// Une règle : un objet posé à la profondeur z est agrandi ou réduit pour tomber sur ses px d'origine, vu de face.
import * as THREE from 'three'
import { relief, SAFARI } from './relief.js'

export const DISTANCE = 16.6 // de la caméra au plan de jeu (z = 0)
const FOND = -12
const face = (z) => (DISTANCE - z) / DISTANCE
export const REGLAGES = {
  modele: false, tons: false, relief: true,
  camera: { position: [3.6, 1.3, DISTANCE + 3.6], cible: [0.3, -0.25, 0], // reculée : on voit le bac entier, ses vitres et son cadre // un peu de côté, pour voir l'épaisseur des choses
    fov: 2 * Math.atan(5.4 / DISTANCE) * 180 / Math.PI },
  fond: { z: FOND, k: face(FOND), x: 0, y: 0 },
  calques: { 0: 'fond', 1: 'fond', 2: 'fond' },
  bouge: [1.7, 0.7]
}
const C = { encre: '#0B2229', petrole: '#1B4A53', saumon: '#E9705C', corail: '#D65F4B', creme: '#D9CBB2', noir: '#15130F', brun: '#8C6754', kraft: '#B08A63' }

let graine = 11
const h = (a = 0, b = 1) => { graine = (graine * 16807) % 2147483647; return a + (b - a) * graine / 2147483647 }
const X = (px, z = 0) => (px - 960) / 100 * face(z), Y = (py, z = 0) => (540 - py) / 100 * face(z)

// Le grain du papier : des fibres et des taches, presque blanches, multipliées par la couleur.
export function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const g = c.getContext('2d'); g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) { g.fillStyle = h() < 0.5 ? `rgba(0,0,0,${h(0.02, 0.1)})` : `rgba(255,255,255,${h(0.05, 0.3)})`; g.fillRect(h(0, 256), h(0, 256), h(1, 22), h(0.6, 1.8)) }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
  return t
}

export async function decor1(d) {
  const charge = new THREE.TextureLoader()
  const tex = async (nom) => { const t = await charge.loadAsync(`/img/s1/${nom}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  const [fond, ruine, plante, pompe, vague] = await Promise.all(['fond', 'ruine', 'plante', 'pompe', 'surface'].map(tex))
  const n = d.n, fibre = grain()
  const mat = (color, plus) => new THREE.MeshStandardMaterial({ color, map: fibre, bumpMap: fibre, bumpScale: 0.8, roughness: 1, ...plus })
  const ajoute = (o, nom) => { o.traverse((m) => { if (m.isMesh && !m.userData.plat) m.castShadow = m.receiveShadow = true }); d.ajouter(o); if (nom) range(o, nom); return o }
  const range = (o, nom) => { o.userData.base = { position: o.position.clone(), rotation: o.rotation.clone() }; n[nom] = o }
  const pose = (o, [x, y, w, hh], z) => { o.position.set(X(x + w / 2, z), Y(y + hh / 2, z), z); o.scale.setScalar(face(z)); return o }
  const boite = (x0, y0, x1, y1, z, p, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) / 100, (y1 - y0) / 100, p), m); b.position.set(((x0 + x1) / 2 - 960) / 100, (540 - (y0 + y1) / 2) / 100, z); return b }

  restaurant(d, fond)

  // --- La ruine : colonnes rondes, arc en saillie, fronton qui avance ---
  const rond = (x, cx, r) => Math.sqrt(Math.max(0, 1 - ((x - cx) / r) ** 2))
  const R = relief(ruine, 382, 432, { pas: 2.5, rayon: 9, haut: 8, epaisseur: 0.55, couches: 12, plus(x, y) {
    let z = 0
    for (const cx of [88, 325]) {
      if (y > 98 && y < 388) z = Math.max(z, 34 * rond(x, cx, 23)) // fûts
      if ((y > 98 && y < 142) || (y > 355 && y < 392)) z = Math.max(z, 40 * rond(x, cx, 31)) // chapiteaux et bases
    }
    if (y > 24 && y < 98 && ((x > 62 && x < 160) || x > 292)) z = Math.max(z, 46 - Math.max(0, y - 50) * 0.25) // entablement
    const r = Math.hypot(x - 198, y - 186)
    if (y < 200 && r > 74 && r < 106) z = Math.max(z, 27 * Math.min(1, (106 - r) / 7))
    const a = (x - 48) * 0.95 - (y - 365) * 0.3 // le fût tombé, penché
    if (y > 312 && x < 92) z = Math.max(z, 52 * rond(a, 0, 27))
    return z
  } })
  ajoute(pose(R, [89, 499, 382, 432], -1.9)).rotation.y = 0.06

  // --- La plante : chaque feuille a sa courbure, la tige ondule d'avant en arrière ---
  const P = relief(plante, 280, 842, { pas: 4, rayon: 26, haut: 20, epaisseur: 0.07, couches: 3, tranche: '#7A2E22', plus: (x, y) => y > 770 ? 34 * rond(x, 118, 44) : Math.sin(y / 74) * 24 + (x - 140) * (x - 140) * 0.0035 })
  ajoute(pose(P, [1620, 119, 280, 842], -0.9), 'plante')

  gravier(d, mat)
  bac(d, mat)

  // --- La pompe et le tuyau ---
  const PT = -0.28
  ajoute(pose(relief(pompe, 143, 126, { pas: 2.5, rayon: 12, haut: 14, epaisseur: 0.9, couches: 16, tranche: '#12343D', plus: (x, y) => y < 34 ? 30 * rond(x, 70, 17) : Math.hypot(x - 67, y - 78) < 17 ? 16 : 0 }), [1299, 836, 143, 126], PT))
  const rayures = document.createElement('canvas'); rayures.width = 8; rayures.height = 128
  { const g = rayures.getContext('2d'); g.fillStyle = C.creme; g.fillRect(0, 0, 8, 128); for (let i = 0; i < 4; i++) { g.fillStyle = '#8B6A58'; g.fillRect(0, i * 32 + 17, 8, 12); g.fillStyle = '#3A2B24'; g.fillRect(0, i * 32 + 29, 8, 1.5) } }
  const tRayures = new THREE.CanvasTexture(rayures); tRayures.colorSpace = THREE.SRGBColorSpace
  const chemin = new THREE.CatmullRomCurve3([[1597, -80], [1604, 160], [1609, 380], [1604, 600], [1592, 750], [1560, 850], [1500, 896], [1428, 903]].map(([x, y]) => new THREE.Vector3(X(x, PT), Y(y, PT), PT)), false, 'centripetal')
  const tuyau = (r, m, nom) => ajoute(new THREE.Mesh(new THREE.TubeGeometry(chemin, 120, r, 18), m), nom)
  tuyau(0.125, new THREE.MeshStandardMaterial({ map: tRayures, roughness: 0.8 }), 'tuyau')
  // Le tuyau mordu : une poche d'air enfle dans le coude (comme sur le dessin d'origine), et le caoutchouc rosit.
  const gonfle = tuyau(0.125, new THREE.MeshStandardMaterial({ map: tRayures, roughness: 0.45 }), 'tuyau_gonfle')
  gonfle.castShadow = false; gonfle.visible = false
  {
    const pos = gonfle.geometry.attributes.position, S = 120, R = 19, base = pos.array.slice(), centres = []
    for (let i = 0; i <= S; i++) centres.push(chemin.getPointAt(i / S))
    const creme = new THREE.Color('#FFFFFF'), rose = new THREE.Color('#FF8F78')
    gonfle.userData.gonfler = (k) => {
      for (let i = 0; i <= S; i++) {
        const u = i / S, c = centres[i], f = 1.05 + k * (0.3 + 2.1 * Math.exp(-(((u - 0.875) / 0.055) ** 2)) + 0.5 * Math.exp(-(((u - 0.6) / 0.25) ** 2)))
        for (let j = 0; j < R; j++) {
          const v = (i * R + j) * 3
          pos.array[v] = c.x + (base[v] - c.x) * f; pos.array[v + 1] = c.y + (base[v + 1] - c.y) * f; pos.array[v + 2] = c.z + (base[v + 2] - c.z) * f
        }
      }
      pos.needsUpdate = true; gonfle.geometry.computeVertexNormals(); gonfle.geometry.computeBoundingSphere()
      gonfle.material.color.copy(creme).lerp(rose, Math.min(1, k * 1.2))
    }
  }

  // --- Le couvercle, la trappe et la cuisine qu'on devine dessus ---
  const bois = mat(C.noir), z0 = -0.45
  for (const [a, b] of [[-15, 1180], [1560, 1935]]) ajoute(boite(a, -60, b, 40, z0, 0.9, bois))
  for (const [a, b] of [[-15, 1180], [1560, 1935]]) ajoute(boite(a, 40, b, 46, z0, 0.96, mat('#2C5F69')))
  const lueur = boite(1190, -60, 1550, 74, -0.9, 0.02, new THREE.MeshBasicMaterial({ color: '#FFD9A6' })); lueur.userData.plat = true; ajoute(lueur)
  const trappe = new THREE.Group(); trappe.position.set(X(1370), 5.4, -0.85)
  const dans = (o) => { o.position.sub(trappe.position); trappe.add(o) }
  dans(boite(1186, -40, 1554, 68, z0, 0.8, mat('#143B44'))); dans(boite(1212, 4, 1528, 56, 0, 0.1, mat('#1D4D57'))); dans(boite(1192, 68, 1548, 76, z0, 0.86, mat(C.brun)))
  ajoute(trappe, 'trappe')
  for (const x of [1192, 1548]) {
    ajoute(boite(x - 13, 34, x + 13, 78, 0.02, 0.14, mat(C.noir))); ajoute(vis(x, 57, 0.1, mat))
  }

  // --- Le loquet : deux platines, une crémaillère à trois dents, et la coupelle en cloche dessous ---
  const loquet = new THREE.Group(), ox = 1289, oy = 59
  const L = (x0, y0, x1, y1, z, p, m) => boite(ox + x0, oy + y0, ox + x1, oy + y1, z, p, m)
  ajoute(L(0, 0, 40, 72, PT, 0.16, mat(C.brun))); ajoute(L(0, 32, 40, 60, PT + 0.02, 0.16, mat('#12343D')))
  ajoute(L(80, 0, 160, 72, PT, 0.16, mat('#1F4E58'))); ajoute(L(86, 6, 154, 66, PT + 0.03, 0.16, mat(C.noir)))
  for (const [x, y] of [[12, 14], [104, 14], [146, 14]]) ajoute(vis(ox + x, oy + y, PT + 0.14, mat))
  loquet.add(L(5, 40, 150, 57, 0, 0.14, mat(C.corail)), L(5, 36, 150, 41, 0, 0.17, mat(C.creme)))
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Shape([[0, 0], [0.15, 0], [0.12, 0.17]].map((p) => new THREE.Vector2(...p))), dent = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), mat(C.saumon))
    dent.position.set((ox + 26 + i * 15 - 960) / 100, (540 - oy - 36) / 100, -0.06); loquet.add(dent)
  }
  loquet.position.z = PT + 0.2; ajoute(loquet, 'loquet')
  ajoute(L(69, 17, 111, 59, PT + 0.24, 0.2, mat(C.brun))); ajoute(L(78, 26, 102, 50, PT + 0.3, 0.12, mat('#12343D')))
  const cloche = new THREE.Group(); cloche.position.set((ox + 80 - 960) / 100, (540 - oy - 98) / 100, PT + 0.1)
  const profil = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; profil.push(new THREE.Vector2(0.02 + Math.sin(a) * 0.55, -0.4 * (1 - Math.cos(a)))) }
  const tour = (m, geo, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; cloche.add(o); return o }
  tour(mat(C.saumon, { side: THREE.DoubleSide }), new THREE.LatheGeometry(profil, 36), 0, 0, 0)
  tour(mat('#F0DFC4'), new THREE.TorusGeometry(0.56, 0.035, 8, 40), 0, -0.4, 0, Math.PI / 2)
  tour(new THREE.MeshBasicMaterial({ color: '#1A0F0C', side: THREE.DoubleSide }), new THREE.CircleGeometry(0.53, 32), 0, -0.39, 0, Math.PI / 2)
  tour(mat(C.brun), new THREE.CylinderGeometry(0.06, 0.06, 0.3, 12), 0, 0.12, 0)
  tour(mat(C.noir), new THREE.SphereGeometry(0.15, 20, 14), 0, 0.3, 0.12); tour(mat(C.saumon), new THREE.SphereGeometry(0.1, 18, 12), 0, 0.3, 0.2); tour(mat('#F5E6CF'), new THREE.SphereGeometry(0.035, 10, 8), 0.0, 0.31, 0.29)
  ajoute(cloche, 'coupelle')
  for (let i = 0; i < 3; i++) { // les trois crans de papier, sur la vitre
    const c = boite(1191, 95 + i * 32, 1231, 120 + i * 32, 0.12, 0.06, mat(C.encre)), bord = boite(1187, 92 + i * 32, 1235, 123 + i * 32, 0.07, 0.04, mat(C.creme))
    c.rotation.z = bord.rotation.z = [0, -0.05, 0.035][i]; ajoute(bord); ajoute(c, 'cran_' + (i + 1))
  }

  // --- La surface : trois vagues de papier l'une derrière l'autre ---
  vague.wrapS = THREE.RepeatWrapping
  const surface = new THREE.Group(); surface.vagues = []
  for (const [z, dy, teinte, v] of [[-4.5, 26, '#6F8C90', 9], [-2.6, 12, '#A9BFC0', -16], [-1, 0, '#FFFFFF', 26]]) {
    const t = vague.clone(); t.repeat.x = 1.3; t.needsUpdate = true
    const m = new THREE.Mesh(new THREE.PlaneGeometry(24.96, 1.1), new THREE.MeshStandardMaterial({ map: t, color: teinte, alphaTest: 0.5, alphaToCoverage: !SAFARI, roughness: 1, emissive: '#16343B', emissiveIntensity: 0.4 }))
    pose(m, [960 - 1248, dy, 2496, 110], z); m.position.x = 0; m.scale.x = (BAC.x1 - BAC.x0 - 0.2) / 24.96; t.repeat.x = 1.3 * m.scale.x / face(z) // dans le bac seulement
    surface.add(m); surface.vagues.push({ t, v })
  }
  ajoute(surface, 'surface')

  // --- Lumière : douce et claire de face, chaude depuis la cuisine, un peu de bleu dans les ombres ---
  const { hemi, lampe, chaude } = d.lumieres
  hemi.color.set('#F3EDE2'); hemi.groundColor.set('#2F5560'); hemi.intensity = 2
  lampe.color.set('#FFE9D2'); lampe.intensity = 2; lampe.position.set(-5, 9, 11)
  lampe.shadow.radius = 5; lampe.shadow.normalBias = 0.03
  chaude.color.set('#FF7A5E'); chaude.intensity = 60; chaude.distance = 14; chaude.position.set(2.6, 0.3, -4)
  return {
    vivre(t, calme) {
      if (calme) return
      for (const { t: m, v } of surface.vagues) m.offset.x = (t * v / 1920) % 1
      n.plante.rotation.set(0, Math.sin(t * 0.5) * 0.12, Math.sin(t * 0.7) * 0.012)
    }
  }
}

// La zone cliquable d'un objet posé à la profondeur z : même rectangle, ramené dans son plan.
export function zoneEn(z, b) {
  const [x, y, w, hh] = ['left', 'top', 'width', 'height'].map((k) => parseFloat(b.style[k])), k = face(z)
  b.dataset.r = [960 + (x - 960) * k, 540 + (y - 540) * k, w * k, hh * k].join(','); b.dataset.z = z
}

function vis(px, py, z, mat) {
  const g = new THREE.Group(); g.position.set((px - 960) / 100, (540 - py) / 100, z)
  const a = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.05, 18), mat('#E8D6B8')), b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12), mat('#15130F'))
  a.rotation.x = b.rotation.x = Math.PI / 2; g.add(a, b); return g
}

// --- Le restaurant : le décor peint est projeté sur un relief (fenêtre et porte creusées, tables et lampes en avant) ---
function restaurant(d, map) {
  const NX = 320, NY = 180, c = document.createElement('canvas'); c.width = NX + 1; c.height = NY + 1
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale((NX + 1) / 1440, (NY + 1) / 810)
  // Gris = avancée : 64 est le mur, 255 tout devant, 0 au fond de la porte.
  const gris = (v) => { g.fillStyle = `rgb(${v},${v},${v})` }
  const poly = (v, ...p) => { gris(v); g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.fill() }
  gris(64); g.fillRect(0, 0, 1440, 810)
  const sol = g.createLinearGradient(0, 458, 0, 810); sol.addColorStop(0, 'rgb(64,64,64)'); sol.addColorStop(1, 'rgb(215,215,215)'); g.fillStyle = sol; g.fillRect(0, 458, 1440, 352)
  poly(72, [0, 340], [1440, 340], [1440, 352], [0, 352])
  poly(80, [376, 84], [772, 84], [772, 345], [376, 345]); poly(24, [390, 92], [756, 92], [756, 336], [390, 336]); poly(92, [388, 90], [764, 90], [764, 126], [388, 126])
  poly(80, [798, 114], [988, 114], [988, 468], [798, 468]); poly(8, [816, 133], [969, 133], [969, 464], [816, 464])
  poly(112, [250, 356], [612, 356], [642, 458], [616, 508], [246, 508], [222, 458]); poly(112, [1010, 372], [1250, 372], [1282, 462], [1258, 496], [1014, 494], [990, 458])
  poly(116, [374, 262], [448, 262], [464, 330], [462, 370], [356, 370], [356, 326]); poly(116, [1124, 298], [1180, 298], [1190, 350], [1190, 382], [1114, 382], [1114, 346])
  poly(106, [684, 301], [783, 303], [776, 488], [752, 494], [664, 494])
  for (const [x, y, w, hh] of [[514, 382, 48, 62], [1078, 396, 34, 52]]) { gris(138); g.beginPath(); g.ellipse(x, y, w, hh, 0, 0, 7); g.fill(); g.fillRect(x - w, y + hh * 0.6, w * 2, hh * 1.65) }
  for (const [x, y, w, hh] of [[386, 184, 61, 30], [1109, 216, 49, 28]]) { gris(96); g.fillRect(x - 3, 0, 6, y); g.beginPath(); g.ellipse(x, y, w, hh, 0, 0, 7); g.fill() }
  // L'image est prolongée en miroir autour d'elle-même : la caméra de côté ne voit jamais son bord.
  const MARGE = 1.9, dans = (i, N) => { const q = Math.abs((i / N - 0.5) * MARGE + 0.5); return Math.round((q > 1 ? 2 - q : q) * N) }
  // Contours adoucis : sans ça, les bords de la porte et de la fenêtre font des dents de scie.
  const doux = document.createElement('canvas'); doux.width = NX + 1; doux.height = NY + 1
  const gd = doux.getContext('2d', { willReadFrequently: true }); gd.drawImage(c, 0, 0); gd.filter = 'blur(2.2px)'; gd.drawImage(c, 0, 0)
  const px = gd.getImageData(0, 0, NX + 1, NY + 1).data
  const geo = new THREE.PlaneGeometry(19.2, 10.8, NX, NY), p = geo.attributes.position
  for (let i = 0; i < p.count; i++) { const ix = i % (NX + 1), iy = Math.floor(i / (NX + 1)), z = FOND - 0.02 + (px[(dans(iy, NY) * (NX + 1) + dans(ix, NX)) * 4] - 64) / 191 * 4.5, k = face(z) * MARGE; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, z) }
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * MARGE + 0.5, (uv.getY(i) - 0.5) * MARGE + 0.5)
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, fog: false, depthWrite: false })); m.renderOrder = -10; d.ajouter(m)
}

// --- Le gravier : des éclats de carton plié, aux arêtes déchirées ---
function gravier(d, mat) {
  const teintes = [C.petrole, C.petrole, '#14373F', C.corail, C.corail, C.creme, '#B9AB94', C.noir, '#23201B'].map((c) => new THREE.Color(c)), lots = []
  for (let v = 0; v < 6; v++) {
    // Un pavé dont le dessus est rétréci et décalé : quelques grandes facettes, comme un carton plié.
    const g = new THREE.BoxGeometry(2, 1.3, 2).toNonIndexed(), p = g.attributes.position, vu = new Map()
    const dx = h(-0.35, 0.35), dz = h(-0.35, 0.25)
    for (let i = 0; i < p.count; i++) {
      const haut = p.getY(i) > 0, cle = [p.getX(i), p.getY(i), p.getZ(i)].join()
      if (!vu.has(cle)) vu.set(cle, [h(0.72, 1.12), h(0.65, 1.15), h(0.72, 1.12)])
      const [a, b, c] = vu.get(cle), k = haut ? 0.5 : 1
      p.setXYZ(i, p.getX(i) * a * k + (haut ? dx : 0), p.getY(i) * b, p.getZ(i) * c * k + (haut ? dz : 0))
    }
    g.computeVertexNormals(); g.setAttribute('bord', g.attributes.uv.clone()); lots.push({ g, m: [] })
  }
  const o = new THREE.Object3D()
  for (let z = -4.6; z < BAC.z1 - 0.25; z += 0.56) for (let x = BAC.x0 + 0.3; x < BAC.x1 - 0.2; x += 0.74) {
    const s = h(0.36, 0.56), creux = Math.max(Math.abs(x - 4.1) < 1.15 && Math.abs(z - 0.5) < 1.5 ? 0.42 : 0, Math.abs(x - 7.9) < 0.9 && Math.abs(z) < 1.4 ? 0.36 : 0) // dégager la pompe et le pot
    o.position.set(x + h(-0.3, 0.3), -4.0 - creux + h(-0.1, 0.16) + Math.sin(x * 0.9 + z) * 0.08, z + h(-0.22, 0.22))
    o.rotation.set(h(-0.15, 0.65), h(0, 6.3), h(-0.4, 0.4)); o.scale.set(s * 1.2, s * 0.9, s); o.updateMatrix()
    lots[Math.floor(h(0, 5.99))].m.push(o.matrix.clone())
  }
  const m = mat('#FFFFFF', { flatShading: true })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 bord; varying vec2 vBord;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBord = bord;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBord;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q = min(vBord, 1. - vBord); float bord = min(q.x, q.y), dent = .02 + .012 * sin(vBord.x * 57. + vBord.y * 71.);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.5, vec3(.46, .30, .18), .55), .8 * (1. - smoothstep(dent, dent + fwidth(bord) * 1.2, bord)));`)
  }
  for (const { g, m: liste } of lots) {
    const i = new THREE.InstancedMesh(g, m, liste.length)
    liste.forEach((mm, k) => { i.setMatrixAt(k, mm); i.setColorAt(k, teintes[Math.floor(h(0, teintes.length - 0.01))]) })
    i.castShadow = i.receiveShadow = true; i.frustumCulled = false; d.ajouter(i)
  }
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(BAC.x1 - BAC.x0, BAC.z1 - BAC.z0).rotateX(-Math.PI / 2), mat('#0A1A1F')); sol.position.set(0, -4.2, (BAC.z0 + BAC.z1) / 2); d.ajouter(sol)
}

// --- Le bac : vitres, cadre noir, socle. Vu de trois quarts, on voit qu'on est enfermé ---
const BAC = { x0: -9.75, x1: 9.75, y0: -4.75, y1: 5.45, z0: -5.4, z1: 1.6 }
function bac(d, mat) {
  const { x0, x1, y0, y1, z0, z1 } = BAC, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, Hh = y1 - y0, P = z1 - z0
  const noir = mat('#15130F', { roughness: 0.7 }), e = 0.22
  const barre = (w, h, p, x, y, z, m = noir) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; d.ajouter(b); return b }
  // Les arêtes du bac : cadre de devant, cadre du fond, et les quatre longerons qui les relient.
  for (const z of [z1, z0]) {
    barre(W + e, e * 1.6, e, cx, y1, z); barre(W + e, e * 1.4, e, cx, y0, z)
    barre(e, Hh + e, e, x0, cy, z); barre(e, Hh + e, e, x1, cy, z)
  }
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) barre(e, e, P, x, y, cz)
  // Un filet crème sur le cadre de devant, comme le carton du jeu 2D.
  const creme = new THREE.MeshBasicMaterial({ color: '#D9CBB2', transparent: true, opacity: 0.55 })
  barre(W - e, 0.035, 0.02, cx, y1 - e * 0.8, z1 + e / 2 + 0.01, creme); barre(W - e, 0.035, 0.02, cx, y0 + e * 0.7, z1 + e / 2 + 0.01, creme)
  barre(0.035, Hh - e * 1.4, 0.02, x0 + e * 0.6, cy, z1 + e / 2 + 0.01, creme); barre(0.035, Hh - e * 1.4, 0.02, x1 - e * 0.6, cy, z1 + e / 2 + 0.01, creme)
  // Le socle en bois sombre sous le bac.
  barre(W + 0.9, 1.1, P + 0.9, cx, y0 - 0.66, cz, mat('#2A1F19', { roughness: 0.9 }))
  barre(W + 1.1, 0.14, P + 1.1, cx, y0 - 0.1, cz, mat('#3A2B22'))
  // Le meuble sous le socle, jusqu'au sol (hors du cadre) : le chef qui s'approche reste caché derrière.
  const bois = mat('#241A15', { roughness: 0.9 }), cadre = mat('#33261F', { roughness: 0.85 }), laiton = mat('#B08A55', { roughness: 0.4, metalness: 0.5 })
  const haut = y0 - 1.21, H = 7, avant = cz + (P + 0.5) / 2
  barre(W + 0.5, H, P + 0.5, cx, haut - H / 2, cz, bois)
  barre(W + 0.7, 0.12, P + 0.7, cx, haut - 0.06, cz, cadre) // la ceinture sous le socle
  // Deux portes : un cadre en relief, une poignée en laiton chacune.
  for (const s of [-1, 1]) {
    const px = cx + s * (W + 0.5) / 4, pw = (W + 0.5) / 2 - 0.5
    barre(pw, 0.1, 0.06, px, haut - 0.45, avant + 0.03, cadre); barre(pw, 0.1, 0.06, px, haut - H + 0.6, avant + 0.03, cadre)
    barre(0.1, H - 1.05, 0.06, px - pw / 2, haut - H / 2 - 0.08, avant + 0.03, cadre); barre(0.1, H - 1.05, 0.06, px + pw / 2, haut - H / 2 - 0.08, avant + 0.03, cadre)
    const poignee = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), laiton); poignee.position.set(cx + s * 0.45, haut - 1.4, avant + 0.08); poignee.castShadow = true; d.ajouter(poignee)
  }
  // Les vitres : un voile bleuté sur les côtés, à peine visible devant, et des reflets.
  const vitre = (opacite) => new THREE.MeshStandardMaterial({ color: '#9FD0DA', transparent: true, opacity: opacite, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide })
  const pan = (w, h, m, x, y, z, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; o.renderOrder = 12; d.ajouter(o); return o }
  pan(P, Hh, vitre(0.16), x0, cy, cz, Math.PI / 2); pan(P, Hh, vitre(0.16), x1, cy, cz, Math.PI / 2)
  const c = document.createElement('canvas'); c.width = 512; c.height = 256
  const g = c.getContext('2d'), traits = [[0.16, 0.07, 0.10], [0.24, 0.025, 0.06], [0.63, 0.05, 0.07], [0.71, 0.015, 0.05]]
  for (const [x, l, a] of traits) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(x * 512, 256); g.lineTo((x + l) * 512, 256); g.lineTo((x + l + 0.12) * 512, 0); g.lineTo((x + 0.12) * 512, 0); g.fill() }
  const reflets = new THREE.CanvasTexture(c); reflets.colorSpace = THREE.SRGBColorSpace
  pan(W, Hh, new THREE.MeshBasicMaterial({ map: reflets, transparent: true, depthWrite: false, color: '#E8F4F2' }), cx, cy, z1, 0)
  pan(W, Hh, vitre(0.04), cx, cy, z1 - 0.01, 0)
}
