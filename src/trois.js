// Le rendu 3D : une salle modélisée dans Blender (public/3d/salle<n>.glb, script outils/blender/salle<n>.py).
//
// Repère : x à droite, y en haut, z vers la caméra, en mètres. Le « plan de jeu » est le plan z = 0 :
// un point (px, py) des anciennes coordonnées 2D 1920×1080 y est posé en ((px - 960) / 100, -(py - 540) / 100).
// Le code des salles garde donc ses coordonnées en px : la souris est projetée sur ce plan,
// et les zones cliquables suivent les objets à l'écran.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { plan, souris, scene, ancres, cinema, marges, L, H } from './scene.js'
import { chaqueImage } from './temps.js'
import { etat } from './etat.js'
import { gonfler, matierePerso } from './relief.js'

const M = 0.01
const couleur = (nom) => getComputedStyle(document.documentElement).getPropertyValue('--' + nom).trim() || '#3B7480'
// Une « profondeur » est soit un z en mètres, soit 'fond' : le décor peint, une grande image posée loin derrière.
// Un point (px, py) du calque 'fond' tombe sur le pixel correspondant de cette image.
// Réglages par défaut, que chaque salle peut changer (diorama(n, réglages)) :
const DEFAUT = {
  camera: { position: [5.2, 2.6, 17], cible: [0.2, -0.4, -0.8], fov: 40 }, // vue de trois quarts, en légère plongée
  fond: { z: -12, k: 1.75, x: 1.2, y: 0.4 }, // le décor peint : profondeur, agrandissement, décalage
  calques: { 0: 'fond', 1: -3.94, 2: -6.5 }, // calques de l'ancien jeu 2D qui ne suivent pas la règle générale
  bouge: [1.2, 0.6], // amplitude du mouvement de caméra avec la souris
  modele: true, // charger salle<n>.glb et le décor peint ; sinon la salle construit tout elle-même
  tons: true, // rendu « cinéma » (ACES) ; sinon les couleurs des dessins sortent telles quelles
  relief: false // gonfler les pantins
}
let R = DEFAUT
// Profondeur d'un calque de l'ancien jeu 2D : autour du plan de jeu, sauf exceptions de la salle.
export const profondeur = (z) => R.calques[z] ?? (z - 9) * 0.14
const echelleDe = (prof) => prof === 'fond' ? R.fond.k : 1
function versMonde(x, y, prof) {
  if (prof !== 'fond') return new THREE.Vector3((x - 960) * M, -(y - 540) * M, prof)
  const f = R.fond
  return new THREE.Vector3((x - 960) * M * f.k + f.x, -(y - 540) * M * f.k + f.y, f.z + 0.05)
}
// Pantin → nom de son ancre de dialogue (scene.js)
const ANCRES = { poisson: 'Vous', homard: 'Le homard', chef: 'Le chef' }
const profAncre = {}

let actif = null
export const rendu3d = () => actif
export function arreter3d() { actif?.detruire(); actif = null }

function ombres(o) { o.castShadow = o.receiveShadow = true }
function papier(map) {
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.01, side: THREE.DoubleSide, roughness: 0.6 })
}
function ombreDecoupee(mesh, map) {
  ombres(mesh)
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 })
}

export async function diorama(n, reglages = {}) {
  arreter3d()
  R = { ...DEFAUT, ...reglages, calques: { ...DEFAUT.calques, ...reglages.calques } }
  const CAMERA = { ...R.camera, position: new THREE.Vector3(...R.camera.position), cible: new THREE.Vector3(...R.camera.cible) }
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(1.25, devicePixelRatio)) // au-delà, la carte graphique rame pour presque rien
  renderer.setSize(L, H, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = R.tons ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  Object.assign(renderer.domElement.style, { width: L + 'px', height: H + 'px' })
  plan('trois', 0, 0).append(renderer.domElement)

  const monde = new THREE.Scene()
  const fond = new THREE.Color(couleur('fonce'))
  monde.background = fond
  monde.fog = new THREE.Fog(new THREE.Color(couleur('petrole')).lerp(fond, 0.5), 20, 42) // l'eau trouble au loin
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, L / H, 0.5, 80)
  // La vue déborde dans les bandes de l'écran : à gauche et à droite, on voit la suite de la salle plutôt que du vide.
  const vue = { W: L, H, bx: 0, by: 0 }
  const recadrer = () => {
    const m = marges(); vue.bx = Math.max(0, Math.ceil(m.x)); vue.by = Math.max(0, Math.ceil(m.y)); vue.W = L + 2 * vue.bx; vue.H = H + 2 * vue.by
    renderer.setSize(vue.W, vue.H, false)
    Object.assign(renderer.domElement.style, { position: 'absolute', left: -vue.bx + 'px', top: -vue.by + 'px', width: vue.W + 'px', height: vue.H + 'px' })
    camera.aspect = vue.W / vue.H
    camera.fov = 2 * Math.atan(Math.tan(CAMERA.fov * Math.PI / 360) * vue.H / H) * 180 / Math.PI
    camera.updateProjectionMatrix()
  }
  scene.style.overflow = 'visible'
  addEventListener('resize', recadrer); recadrer()
  camera.position.copy(CAMERA.position)
  // À l'accueil, la caméra flotte en retrait devant l'aquarium ; au lancement, elle glisse jusqu'au cadrage du jeu.
  const accueil = () => document.body.classList.contains('titre')
  if (accueil()) camera.position.z += 3.5

  // Lumière : le ciel d'eau, et la lampe du restaurant qui tombe à travers la surface.
  const hemi = new THREE.HemisphereLight(0xd8eeee, new THREE.Color(couleur('fonce')), 1.6)
  monde.add(hemi)
  const lampe = new THREE.DirectionalLight(0xfff1e0, 2.4)
  lampe.position.set(3, 14, 8)
  lampe.castShadow = true
  Object.assign(lampe.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 40 })
  lampe.shadow.mapSize.set(1024, 1024)
  lampe.shadow.bias = -0.0005
  monde.add(lampe)
  const chaude = new THREE.PointLight(new THREE.Color(couleur('saumon')), 30, 30) // la porte de la cuisine, au fond
  chaude.position.set(1.5, 0, -7)
  monde.add(chaude)

  const n3d = {}
  if (R.modele) {
  // Le décor peint, loin derrière.
  const decor = await new THREE.TextureLoader().loadAsync(R.fond.src ?? `/img/s${n}/fond.webp`)
  decor.colorSpace = THREE.SRGBColorSpace
  const toile = new THREE.Mesh(new THREE.PlaneGeometry(19.2 * R.fond.k, 10.8 * R.fond.k), R.piece ? new THREE.MeshStandardMaterial({ map: decor, roughness: 0.95 }) : new THREE.MeshBasicMaterial({ map: decor, fog: false })) // une salle fermée : le mur prend la lumière
  toile.position.set(R.fond.x, R.fond.y, R.fond.z)
  toile.receiveShadow = !!R.piece
  monde.add(toile)
  if (R.piece) monde.add(piece(decor, R.fond, R.piece))

  // La salle modélisée.
  const gltf = await new GLTFLoader().loadAsync(`/3d/salle${n}.glb`)
  // Un objet à plusieurs matériaux arrive en groupe de plusieurs meshes : on garde le groupe sous son nom.
  gltf.scene.traverse((o) => {
    if (o === gltf.scene) return
    if (!o.isMesh || !o.parent.userData.base) { n3d[o.name] = o; o.userData.base = { position: o.position.clone(), rotation: o.rotation.clone() } }
    if (!o.isMesh) return
    o.material = o.material.clone()
    if (o.material.transparent) { o.material.depthWrite = false; o.renderOrder = 10 } else ombres(o)
  })
  monde.add(gltf.scene)
  } else monde.fog = null

  // --- Souris : projetée sur le plan de jeu (z = 0), en px de l'ancien repère 2D ---
  const ecran = { x: 960, y: 540 }, rayon = new THREE.Raycaster(), planJeu = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), point = new THREE.Vector3()
  const suivre = (e) => {
    const r = renderer.domElement.getBoundingClientRect()
    ecran.x = (e.clientX - r.left) / r.width * vue.W - vue.bx
    ecran.y = (e.clientY - r.top) / r.height * vue.H - vue.by
    rayon.setFromCamera(new THREE.Vector2((ecran.x + vue.bx) / vue.W * 2 - 1, 1 - (ecran.y + vue.by) / vue.H * 2), camera)
    if (rayon.ray.intersectPlane(planJeu, point)) { souris.x = point.x / M + 960; souris.y = -point.y / M + 540 }
  }
  addEventListener('pointermove', suivre)

  // --- Zones cliquables : on projette leur rectangle (px, sur le plan de profondeur data-z) à l'écran ---
  const coin = new THREE.Vector3()
  const projeter = (x, y, z) => { coin.copy(versMonde(x, y, z)).project(camera); return [(coin.x + 1) / 2 * vue.W - vue.bx, (1 - coin.y) / 2 * vue.H - vue.by] }
  function placerZones() {
    for (const b of scene.querySelectorAll('.zone')) {
      b.dataset.r ??= [b.style.left, b.style.top, b.style.width, b.style.height].map(parseFloat).join(',')
      const [x, y, w, h] = b.dataset.r.split(',').map(Number), z = b.dataset.z === 'fond' ? 'fond' : Number(b.dataset.z || 0)
      const pts = [projeter(x, y, z), projeter(x + w, y, z), projeter(x, y + h, z), projeter(x + w, y + h, z)]
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
      Object.assign(b.style, { left: Math.min(...xs) + 'px', top: Math.min(...ys) + 'px', width: Math.max(...xs) - Math.min(...xs) + 'px', height: Math.max(...ys) - Math.min(...ys) + 'px' })
    }
  }

  // --- Bulles de dialogue : la tête des personnages, projetée à l'écran ---
  const lire = ancres.get.bind(ancres)
  ancres.get = (nom) => {
    const f = lire(nom)
    return f && (() => { const a = f(); if (!a) return a; const [x, y] = projeter(a.x, a.y, profAncre[nom] ?? 0); return { x, y } })
  }

  // --- Boucle de rendu ---
  let enCours = true, tour = 0
  // En cinématique, la caméra s'avance et se tourne vers celui qui parle. S'il n'est pas dans la pièce, elle regarde le poisson.
  const regard = CAMERA.cible.clone(), but = new THREE.Vector3(), place = new THREE.Vector3(), tete = new THREE.Vector3()
  const parleur = () => {
    for (const nom of [document.querySelector('#parole').dataset.qui, 'Vous']) {
      const a = lire(nom)?.()
      if (a) return tete.copy(versMonde(a.x, a.y, profAncre[nom] ?? 0))
    }
  }
  const rendre = () => {
    if (!enCours) return
    const k = etat.reglages.calme ? 0 : 1, t = performance.now() / 1000, titre = accueil()
    let bx = CAMERA.position.x + ((ecran.x - 960) / 960) * R.bouge[0] * k, by = CAMERA.position.y - ((ecran.y - 540) / 540) * R.bouge[1] * k, bz = CAMERA.position.z
    if (titre) { bx += Math.sin(t * 0.13) * 2.2 * k; by += Math.sin(t * 0.21) * 0.5 * k; bz += 3.5 }
    but.copy(CAMERA.cible)
    const p = cinema.actif && k && !titre && parleur()
    if (p) {
      place.copy(CAMERA.position).lerp(p, 0.24); bx = place.x; by = place.y; bz = place.z
      but.lerp(p, 0.55); but.y -= 0.6 // un peu de place en bas pour le carton
    }
    const v = titre ? 0.02 : 0.05
    regard.lerp(but, cinema.entree ? 0.04 : 0.06)
    camera.position.x += (bx - camera.position.x) * v
    camera.position.y += (by - camera.position.y) * v
    camera.position.z += (bz - camera.position.z) * (titre ? 0.05 : 0.035)
    camera.lookAt(regard)
    if (++tour % 3 === 0) placerZones() // écrire le style des zones à chaque image force la page à tout recalculer
    renderer.render(monde, camera)
    requestAnimationFrame(rendre)
  }
  camera.lookAt(CAMERA.cible)
  requestAnimationFrame(rendre)

  actif = {
    camera: CAMERA, // position et cible visées : la caméra les rejoint en douceur (travelling de fin)
    n: n3d, // les objets de la salle, par nom (tuyau, trappe, loquet…)
    // Une toile 2D plein cadre (bulles, texte), posée dans le plan du calque z.
    // Fluidité : la toile est recopiée en demi-taille, et seulement quand on y a dessiné.
    toile(canvas, z) {
      const copie = document.createElement('canvas'); copie.width = canvas.width / 2; copie.height = canvas.height / 2
      const gc = copie.getContext('2d', { willReadFrequently: true }), g = canvas.getContext('2d', { willReadFrequently: true })
      let dessine = true, vide = false
      for (const f of ['fill', 'stroke', 'drawImage', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'putImageData']) {
        const orig = g[f]; g[f] = function (...a) { dessine = true; return orig.apply(this, a) }
      }
      const tex = new THREE.CanvasTexture(copie)
      tex.colorSpace = THREE.SRGBColorSpace
      const m = new THREE.Mesh(new THREE.PlaneGeometry(L * M, H * M), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
      const prof = profondeur(z)
      m.position.copy(versMonde(960, 540, prof)); m.scale.setScalar(echelleDe(prof))
      m.renderOrder = 20
      monde.add(m)
      chaqueImage(() => {
        if (!dessine && vide) return
        gc.clearRect(0, 0, copie.width, copie.height); gc.drawImage(canvas, 0, 0, copie.width, copie.height)
        tex.needsUpdate = true; vide = !dessine; dessine = false
      })
      return m
    },
    // Une image plate (une carte postale…), rect en px, posée à la profondeur prof (mètres ou 'fond').
    // « pivot » (px, dans l'image) : le point autour duquel elle tourne et qu'on place ; par défaut le centre.
    async image(src, [x, y, w, h], prof, pivot = [w / 2, h / 2]) {
      const map = typeof src === 'string' ? await new THREE.TextureLoader().loadAsync(src) : new THREE.CanvasTexture(src)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * M, h * M), papier(map)), g = new THREE.Group()
      g.mesh = m; g.opacite = (v) => { m.material.opacity = v }
      g.redessiner = () => { map.needsUpdate = true }
      m.position.set((w / 2 - pivot[0]) * M, -(h / 2 - pivot[1]) * M, 0)
      ombreDecoupee(m, map)
      g.add(m); monde.add(g)
      g.poser = (px, py, deg = 0) => { g.position.copy(versMonde(px, py, prof)); g.rotation.z = -deg * Math.PI / 180; g.scale.setScalar(echelleDe(prof)) }
      g.poser(x + pivot[0], y + pivot[1])
      return g
    },
    // De l'eau en volume dans le rect [x, y (surface), w, h] (px), entre les profondeurs z0 et z1.
    // Même réglages que l'eau 2D (liquide.js) : agite (0..1), sel (0..1, l'eau blanchit), centre (px, où ça remue).
    eau(rect, z0, z1, teinteEau) {
      const [x, , w] = rect, e = { agite: 0, sel: 0, centre: x + w / 2, rect }, p = Math.abs(z1 - z0)
      const teinte = new THREE.Color(teinteEau ?? new THREE.Color(couleur('petrole')).lerp(new THREE.Color('#3B7480'), 0.6)), blanc = new THREE.Color('#EADFCB')
      const volume = new THREE.Mesh(new THREE.BoxGeometry(w * M, 1, p), new THREE.MeshStandardMaterial({ color: teinte, transparent: true, opacity: 0.32, roughness: 0.15, depthWrite: false }))
      volume.renderOrder = 5
      const nappe = new THREE.PlaneGeometry(w * M, p, 70, 4)
      nappe.rotateX(-Math.PI / 2)
      const surface = new THREE.Mesh(nappe, new THREE.MeshStandardMaterial({ color: '#9FC9CC', transparent: true, opacity: 0.5, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }))
      surface.renderOrder = 6
      const caler = () => { // le niveau peut changer (salle 4) : rect[1] = surface, rect[3] = hauteur
        const [, y, , h] = rect
        volume.scale.y = Math.max(0.01, h * M); volume.position.copy(versMonde(x + w / 2, y + h / 2, (z0 + z1) / 2))
        surface.position.copy(versMonde(x + w / 2, y, (z0 + z1) / 2))
      }
      caler()
      monde.add(volume, surface)
      const pos = nappe.attributes.position
      chaqueImage((t) => {
        e.agite *= 0.9; caler()
        const tt = etat.reglages.calme ? 0 : t
        for (let i = 0; i < pos.count; i++) {
          const i_ = pos.getX(i) / M + w / 2, pres = Math.exp(-(((x + i_ - e.centre) / 190) ** 2)), zz = pos.getZ(i)
          pos.setY(i, -(Math.sin(i_ * 0.018 + tt * 2.6 + zz) * 6 + Math.sin(i_ * 0.047 - tt * 3) * 2 + Math.sin(i_ * 0.05 + t * 14) * e.agite * 34 * pres) * M)
        }
        pos.needsUpdate = true; nappe.computeVertexNormals()
        volume.material.color.copy(teinte).lerp(blanc, 0.35 * e.sel)
      })
      return e
    },
    lumieres: { hemi, lampe, chaude },
    // Une lumière qui suit un point (px) : la lampe du poisson, dans le noir.
    lueur(couleurLueur, intensite, portee) { const l = new THREE.PointLight(couleurLueur, intensite, portee, 1.6); monde.add(l); l.placer = (x, y, z = 1) => l.position.copy(versMonde(x, y, z)); return l },
    // Un tuyau 3D le long d'une suite de points (px) à la profondeur prof.
    // remplir(k) n'en montre que la fraction k (de l'eau qui avance dedans).
    tube(points, rayon, prof, couleurTube, opts = {}) {
      const courbe = new THREE.CatmullRomCurve3(points.map(([x, y]) => versMonde(x, y, prof)), false, 'centripetal')
      const geo = new THREE.TubeGeometry(courbe, points.length * 6, rayon, 16, false)
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: couleurTube, roughness: 0.3, transparent: !!opts.opacite, opacity: opts.opacite ?? 1, depthWrite: !opts.opacite }))
      if (!opts.opacite) ombres(m); else m.renderOrder = 8
      const total = geo.index.count
      m.remplir = (k) => { geo.setDrawRange(0, Math.floor(total * Math.max(0, Math.min(1, k)) / 6) * 6) }
      monde.add(m)
      return m
    },
    // Ajouter un objet three.js à la scène (pour les effets propres à une salle).
    ajouter(o) { monde.add(o); return o },
    versMonde,
    pantin: (nom, z, echelle, donnees) => pantin3d(monde, donnees, nom, profondeur(z), echelle),
    detruire() {
      enCours = false
      removeEventListener('pointermove', suivre); removeEventListener('resize', recadrer); scene.style.overflow = ''
      delete ancres.get
      for (const k in profAncre) delete profAncre[k]
      renderer.dispose()
      monde.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.() })
    }
  }
  return actif
}

// --- La pièce autour du décor peint : sol, plafond, murs, faits des bords de l'image étirés ---
// Le décor peint sert de mur du fond ; vu de trois quarts, on verrait ses bords : on referme la pièce.
function piece(decor, f, { profondeur: P = 16 } = {}) {
  const g = new THREE.Group(), W = 19.2 * f.k, Hh = 10.8 * f.k, z0 = f.z
  // Couleur moyenne de chaque bord de l'image, un peu assombrie : la pièce prolonge le décor sans le copier.
  const c = document.createElement('canvas'); c.width = 16; c.height = 9
  const cx2 = c.getContext('2d'); cx2.drawImage(decor.image, 0, 0, 16, 9)
  const px_ = cx2.getImageData(0, 0, 16, 9).data
  const moyenne = (x0, y0, x1, y1) => {
    const t = [0, 0, 0]; let k = 0
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * 16 + x) * 4; t[0] += px_[i]; t[1] += px_[i + 1]; t[2] += px_[i + 2]; k++ }
    return new THREE.Color(`rgb(${t.map((v) => Math.round(v / k * 0.8)).join(',')})`)
  }
  const pan = (w, h, teinte, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: teinte, roughness: 0.9 }))
    m.position.set(...pos); m.rotation.set(...rot); m.receiveShadow = true; g.add(m)
  }
  const { x: cx, y: cy } = f
  pan(W, P, moyenne(0, 8, 16, 9), [cx, cy - Hh / 2, z0 + P / 2], [-Math.PI / 2, 0, 0]) // sol
  pan(W, P, moyenne(0, 0, 16, 1), [cx, cy + Hh / 2, z0 + P / 2], [Math.PI / 2, 0, 0]) // plafond
  pan(P, Hh, moyenne(0, 0, 1, 9), [cx - W / 2, cy, z0 + P / 2], [0, Math.PI / 2, 0]) // mur gauche
  pan(P, Hh, moyenne(15, 0, 16, 9), [cx + W / 2, cy, z0 + P / 2], [0, -Math.PI / 2, 0]) // mur droit
  return g
}

// --- Pantins (personnages en pièces SVG), posés dans le volume à la profondeur z ---
const textures = {}
function textureSvg(src, w, h) {
  if (textures[src]) return textures[src]
  const c = document.createElement('canvas')
  c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2)
  const tex = new THREE.CanvasTexture(c)
  const img = new Image()
  tex.userData.prete = new Promise((fini) => { img.onload = () => { c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); tex.needsUpdate = true; fini(img) } })
  img.src = src
  return (textures[src] = tex)
}
function pantin3d(monde, donnees, nom, z, echelle = 1) {
  const d = donnees[nom], racine = new THREE.Group(), pieces = {}
  const bombe = R.relief ? { homard: 46, poisson: 15, chef: 12 }[nom] ?? 12 : 0 // épaisseur, en px
  if (ANCRES[nom]) profAncre[ANCRES[nom]] = z
  for (const p of d.pieces) {
    // Chaque pièce tourne autour de son pivot : un groupe placé au pivot, la pièce décalée dedans.
    const pivot = new THREE.Group()
    pivot.position.set(p.x + p.pivot[0] - d.w / 2, -(p.y + p.pivot[1] - d.h / 2), p.z * 0.4 + (bombe && p.z > 3 ? bombe : 0))
    const map = textureSvg(`/img/perso/${p.fichier.replace('.png', '.webp')}`, p.w, p.h)
    const gonfle = bombe && Math.min(p.w, p.h) > 24 && !/antenne|paupiere|bouche/.test(p.nom)
    const geo = gonfle ? new THREE.PlaneGeometry(p.w, p.h, Math.ceil(p.w / 4), Math.ceil(p.h / 4)) : new THREE.PlaneGeometry(p.w, p.h)
    const m = new THREE.Mesh(geo, bombe ? matierePerso(map) : papier(map))
    if (bombe) m.renderOrder = 5.5 // après le volume d'eau : l'eau ne ternit pas les personnages
    if (gonfle) map.userData.prete.then((img) => gonfler(geo, img, p.w, p.h, { rayon: bombe * 1.5, haut: bombe }))
    m.position.set(p.w / 2 - p.pivot[0], -(p.h / 2 - p.pivot[1]), 0)
    ombreDecoupee(m, map)
    pivot.add(m)
    pivot.visible = !p.cache
    racine.add(pivot)
    pieces[p.nom] = pivot
  }
  monde.add(racine)
  const mats = () => racine.children.map((g) => g.children[0].material)
  return {
    // Une pièce de plus, hors pantins.json (le chef de dos) : rect en px dans le pantin.
    ajouter(nomPiece, src, [x, y, w, h], zp = 1) {
      const map = textureSvg(src, w, h), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), papier(map)), g = new THREE.Group()
      g.position.set(x + w / 2 - d.w / 2, -(y + h / 2 - d.h / 2), zp * 0.4)
      ombreDecoupee(m, map); g.add(m); racine.add(g); pieces[nomPiece] = g
    },
    opacite(v) { for (const m of mats()) m.opacity = v },
    el: null, w: d.w * echelle, h: d.h * echelle,
    poser(x, y, rot = 0, sx = 1, s = 1) {
      racine.position.copy(versMonde(x, y, z))
      racine.rotation.z = -rot * Math.PI / 180
      const k = echelleDe(z)
      racine.scale.set(sx * echelle * s * M * k, echelle * s * M * k, M * k)
    },
    tourner(nom, deg) { if (pieces[nom]) pieces[nom].rotation.z = -deg * Math.PI / 180 },
    montrer(nom, oui) { if (pieces[nom]) pieces[nom].visible = oui },
    voir(oui) { racine.visible = oui },
    // Change la profondeur (en mètres) : passer derrière une cachette, en ressortir.
    prof(p) { z = p; if (ANCRES[nom]) profAncre[ANCRES[nom]] = p }
  }
}
