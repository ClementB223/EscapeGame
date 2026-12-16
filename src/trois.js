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
import { gonfler, matierePerso, SAFARI } from './relief.js'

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
// À appeler quand la salle est entièrement construite : tout est préparé pour la carte graphique avant qu'on joue.
export function preparer3d() { try { actif?.precompiler() } catch (e) { console.warn(e) } }

function ombres(o) { o.castShadow = o.receiveShadow = true }
function papier(map) {
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.01, side: THREE.DoubleSide, roughness: 0.6 })
}
function ombreDecoupee(mesh, map) {
  ombres(mesh)
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 })
}

// Mode léger : retenu pour cet ordinateur dès qu'une salle a ramé même à la plus basse résolution.
// Sans anticrénelage, ombres plus grossières et plus rares, résolution plafonnée : les petites cartes graphiques respirent.
// Retenu le temps de la session seulement : un ralentissement passager ne dégrade pas le jeu pour toujours.
let leger = (() => { try { return sessionStorage.getItem('plat-leger') === '1' } catch { return false } })()
export async function diorama(n, reglages = {}) {
  arreter3d()
  R = { ...DEFAUT, ...reglages, calques: { ...DEFAUT.calques, ...reglages.calques } }
  const CAMERA = { ...R.camera, position: new THREE.Vector3(...R.camera.position), cible: new THREE.Vector3(...R.camera.cible) }
  const renderer = new THREE.WebGLRenderer({ antialias: !leger, powerPreference: 'high-performance' })
  // Résolution adaptative : on part de 1,25 au plus (au-delà, la carte graphique rame pour presque rien), et on baisse
  // tout seul si l'ordinateur peine, jusqu'à 0,6 ; on remonte quand ça va mieux.
  const MAX = Math.min(leger ? 1 : 1.25, devicePixelRatio), MIN = 0.5
  const finesse = { max: MAX, k: MAX, lent: 0, vite: 0, avant: performance.now(), bas: 0 }
  renderer.setPixelRatio(finesse.k)
  renderer.setSize(L, H, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = R.tons ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false // les ombres sont recalculées une image sur deux (voir la boucle)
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
    // Plafond de pixels : sur un téléphone en portrait, la vue s'étire beaucoup en hauteur ; sans limite, la carte
    // graphique dessinerait plus de 12 millions de pixels par image avant que la résolution adaptative réagisse.
    renderer.setPixelRatio(Math.min(finesse.k, Math.sqrt(4.2e6 / (vue.W * vue.H))))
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
  lampe.shadow.mapSize.setScalar(leger ? 512 : 1024)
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

  // --- Surbrillance : l'objet visé s'éclaire et prend un liseré de papier blanc ---
  // Chaque zone est reliée une fois pour toutes à l'objet 3D qu'elle désigne : on lance des rayons à travers la zone
  // et on garde l'objet dont le contour à l'écran colle le mieux à son rectangle. Ensuite, c'est l'objet lui-même
  // qu'on vise à la souris, au pixel près (même hors du rectangle). Un détail peint sur le mur : une flaque de lumière.
  const sonde = new THREE.Raycaster(), boite = new THREE.Box3(), ndc = new THREE.Vector2()
  const cibles = () => monde.children.filter((o) => !o.userData.mur && !o.isLight) // jamais le mur : 100 000 triangles pour rien
  const visible = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true }
  // Les découpes de papier sont des plans : on regarde la transparence du dessin au point touché (une petite copie, gardée).
  const alphas = new WeakMap()
  const opaque = (i) => {
    const img = i.object.material?.map?.image; if (!img || !i.uv || !(img.width > 0)) return true
    let a = alphas.get(img)
    if (!a) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); try { g.drawImage(img, 0, 0, 128, 128); a = g.getImageData(0, 0, 128, 128).data } catch { a = null } alphas.set(img, a || 1) }
    if (a === 1) return true
    const uv = i.uv.clone(); i.object.material.map.transformUv(uv)
    return a[(Math.min(127, Math.floor((1 - uv.y) * 128)) * 128 + Math.min(127, Math.floor(uv.x * 128))) * 4 + 3] > 100
  }
  const vitre = (x) => x?.transparent && (!x.depthWrite || x.opacity < 0.9) // verre, eau : on vise à travers ; le papier détouré, non
  const touchable = (i) => visible(i.object) && !vitre(i.object.material) && i.object.renderOrder < 20 && !i.object.userData.liseré && opaque(i) // on vise à travers les vitres
  const ecranDe = (o) => {
    boite.setFromObject(o); if (boite.isEmpty()) return null
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (let i = 0; i < 8; i++) {
      coin.set(i & 1 ? boite.max.x : boite.min.x, i & 2 ? boite.max.y : boite.min.y, i & 4 ? boite.max.z : boite.min.z).project(camera)
      const x = (coin.x + 1) / 2 * vue.W - vue.bx, y = (1 - coin.y) / 2 * vue.H - vue.by
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
    }
    return [x0, y0, x1, y1]
  }
  const accord = (a, b) => { // recouvrement des deux rectangles / leur union
    const ix = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), iy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))
    const i = ix * iy, u = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i
    return u > 0 ? i / u : 0
  }
  const viserEcran = (x, y) => { ndc.set((x + vue.bx) / vue.W * 2 - 1, 1 - (y + vue.by) / vue.H * 2); sonde.setFromCamera(ndc, camera); return sonde.intersectObjects(cibles(), true).find(touchable) }
  const objetDe = (zoneEl) => {
    const l = parseFloat(zoneEl.style.left), t = parseFloat(zoneEl.style.top), w = parseFloat(zoneEl.style.width), h = parseFloat(zoneEl.style.height)
    if (!w || !h) return null
    const cadre = [l, t, l + w, t + h], vus = new Set()
    for (const fx of [0.2, 0.5, 0.8]) for (const fy of [0.2, 0.5, 0.8]) for (let o = viserEcran(l + w * fx, t + h * fy)?.object; o && o !== monde; o = o.parent) vus.add(o)
    let mieux = null, score = 0.12
    // Score : la part de la zone que l'objet couvre, pénalisée si l'objet est bien plus grand qu'elle (un tuyau long et fin
    // garde sa chance ; l'aquarium entier, non).
    for (const o of vus) { const r = ecranDe(o); if (!r) continue; const ar = (r[2] - r[0]) * (r[3] - r[1]), s = accord(r, cadre) * (ar + w * h) / (w * h) * Math.min(1, 4 * w * h / ar) / 2; if (s > score) { score = s; mieux = o } }
    if (!mieux) return null
    // L'objet entier (la plante, pas une seule feuille) : on remonte tant que le contour reste raisonnable.
    let haut = mieux
    for (let o = mieux.parent; o && o !== monde; o = o.parent) { const r = ecranDe(o); if (r && (r[2] - r[0]) * (r[3] - r[1]) < 4 * w * h) haut = o; else break }
    return haut
  }
  const liens = new Map() // zone → objet (ou null : peint sur le mur)
  const lier = (z) => { if (!liens.has(z)) liens.set(z, objetDe(z)); return liens.get(z) }
  // Le liseré : la silhouette de chaque morceau, en blanc papier, un peu plus grande, juste derrière.
  const LISERE = '#FFF4DC'
  // Un objet plat (découpe de papier) est agrandi autour de son propre centre ; un volume (tuyau, pot) est gonflé
  // le long de ses normales : le liseré épouse sa forme sans jamais se décaler.
  const LISERE_UNIF = { gonfle: { value: 0 } } // partagé : il pulse pour tous les liserés d'un coup
  // Une découpe (dessin détouré) : on élargit sa silhouette dans l'image même (16 directions, 2 distances), juste derrière elle.
  const silhouette = (m, plat, centre, taille) => new THREE.ShaderMaterial({
    uniforms: { map: { value: m.material.map || null }, avecMap: { value: !!m.material.map && (m.material.alphaTest > 0 || m.material.transparent) } /* un dessin détouré, bombé ou non */, couleur: { value: new THREE.Color(LISERE) }, plat: { value: plat }, centre: { value: centre }, gonfle: LISERE_UNIF.gonfle,
      rayon: { value: new THREE.Vector2(0.065 / Math.max(taille.x, 0.01), 0.065 / Math.max(taille.y, 0.01)) } },
    vertexShader: `uniform bool plat; uniform bool avecMap; uniform vec3 centre; uniform float gonfle; varying vec2 vUv;
      void main() { vUv = uv; vec3 p = avecMap ? position + vec3(0.0, 0.0, -0.08) : plat ? centre + (position - centre) * (1.06 + gonfle) + vec3(0.0, 0.0, -0.03) : position + normal * (0.035 + gonfle * 0.6);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform bool avecMap; uniform vec3 couleur; uniform vec2 rayon; uniform float gonfle; varying vec2 vUv;
      void main() {
        if (avecMap) { float a = texture2D(map, vUv).a; vec2 r = rayon * (1.0 + gonfle * 20.0);
          for (int i = 0; i < 16; i++) { float t = float(i) * 0.3927; vec2 d = vec2(cos(t), sin(t)) * r; a = max(a, max(texture2D(map, vUv + d).a, texture2D(map, vUv + d * 0.5).a)); }
          if (a < 0.5) discard; }
        gl_FragColor = vec4(couleur, 1.0); }`,
    side: THREE.DoubleSide
  })
  const mesurer = (g) => { g.computeBoundingBox(); const s = new THREE.Vector3(), c = new THREE.Vector3(); g.boundingBox.getSize(s); g.boundingBox.getCenter(c); return { plat: s.z < Math.min(s.x, s.y) * 0.35, c, s } }
  const liserer = (o) => {
    const liste = []
    o.traverse((m) => {
      if (!m.isMesh || m.userData.liseré || !m.geometry || vitre(m.material) || m.material?.color?.getHex() === 0) return // pas les tranches noires des reliefs
      if (!m.visible) return
      const { plat, c: centre, s: taille } = mesurer(m.geometry)
      const c = new THREE.Mesh(m.geometry, silhouette(m, plat, centre, taille)); c.userData.liseré = true; c.renderOrder = m.renderOrder // juste derrière l'objet : il le recouvre, sauf au bord
      if (!plat && !c.material.uniforms.avecMap.value) c.material.side = THREE.BackSide
      c.raycast = () => {}; m.add(c); liste.push(c)
    })
    return liste
  }
  // Le liseré est compilé dès le chargement (un morceau minuscule) : le premier survol ne fige pas le jeu.
  { const amorce = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), silhouette({ material: {} }, true, new THREE.Vector3(), new THREE.Vector3(1, 1, 1))); amorce.position.set(0, 0, -20); /* dans le champ (sinon pas dessinée, donc pas compilée), cachée derrière le mur */ amorce.raycast = () => {}; amorce.userData.liseré = true; monde.add(amorce) }
  let usages = null // matériaux utilisés par plusieurs objets (calculé une fois)
  const partage = () => {
    if (usages) return usages
    const n = new Map(); monde.traverse((m) => { if (m.isMesh && !m.userData.liseré) n.set(m.material, (n.get(m.material) || 0) + 1) })
    usages = new Set([...n].filter(([, k]) => k > 1).map(([x]) => x)); return usages
  }
  const flaque = new THREE.PointLight(0xfff4e0, 0, 4, 0); monde.add(flaque) // sans affaiblissement : la portée seule dessine la flaque
  let allume = null, liseres = [], zoneVisee = null
  const eclairer = (o, oui) => o.traverse((m) => {
    if (!m.isMesh || !m.material || m.userData.liseré) return
    // Un matériau partagé avec un autre objet est copié (sinon les deux s'allumeraient) ; un matériau propre à l'objet
    // est modifié sur place, pour que la salle garde la main dessus (le tuyau qui gonfle, par exemple).
    if (oui && !m.userData.propre && partage().has(m.material)) { m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone(); m.userData.propre = true }
    // On éclaircit sans délaver : la couleur (qui multiplie le dessin) monte, la teinte reste.
    for (const x of Array.isArray(m.material) ? m.material : [m.material]) {
      if (oui) x.userData.avant = { c: x.color?.clone(), i: x.emissiveIntensity }
      const av = x.userData.avant; if (!av) continue
      if (x.color && av.c) x.color.copy(av.c).multiplyScalar(oui ? 1.4 : 1)
      if (x.emissiveMap) x.emissiveIntensity = oui ? av.i * 1.35 + 0.06 : av.i
    }
  })
  // Pendant qu'on appuie, la surbrillance s'efface : on voit l'objet réagir tel qu'il est (le tuyau qui gonfle et rosit).
  let eteint = false
  const presser = (oui) => {
    if (oui === eteint || !allume) return
    eteint = oui; eclairer(allume, !oui); for (const c of liseres) c.visible = !oui
  }
  const survoler = (zoneEl) => {
    if (zoneEl === zoneVisee) return
    if (allume && !eteint) eclairer(allume, false)
    eteint = false
    for (const c of liseres) { c.removeFromParent(); c.material.dispose() } // la géométrie, elle, est celle de l'objet
    zoneVisee?.classList.remove('vise')
    allume = null; liseres = []; flaque.intensity = 0; zoneVisee = zoneEl; scene.style.cursor = zoneEl ? 'pointer' : ''
    if (!zoneEl || zoneEl.hidden) return
    zoneEl.classList.add('vise') // son étiquette s'affiche, même si la souris est hors du rectangle
    zoneEl.classList.toggle('etiquette-bas', zoneEl.getBoundingClientRect().top < 90) // collée en haut de l'écran : l'étiquette passe dessous
    allume = lier(zoneEl)
    if (allume) { eclairer(allume, true); liseres = liserer(allume); return }
    // Rien de détaché : on éclaire l'endroit du mur, juste devant.
    const [x, y, w, h] = (zoneEl.dataset.r || '').split(',').map(Number), z = zoneEl.dataset.z === 'fond' ? R.fond.z : Number(zoneEl.dataset.z || 0)
    if (!w) return
    const zMur = R.modele ? z : Math.min(z, R.fond.z)
    flaque.position.copy(versMonde(x + w / 2, y + h / 2, zMur)).add(new THREE.Vector3(0, 0, 0.9 + Math.max(w, h) * M * 0.3))
    flaque.distance = 1.4 + Math.max(w, h) * M * 0.6; flaque.intensity = 7
  }
  // Ce que la souris vise : d'abord l'objet 3D sous elle (s'il appartient à une zone), sinon la zone sous elle.
  const zones = () => [...scene.querySelectorAll('.zone')].filter((z) => !z.hidden && !z.closest('[hidden],[inert]'))
  // Relier une zone coûte une dizaine de rayons sur des décors lourds : on ne relie à la volée que les zones proches
  // de l'objet visé (leur rectangle touche le sien à l'écran). Les autres l'ont été à l'avance (prelier, plus bas).
  const zoneDeObjet = (o) => {
    let haut = o; while (haut.parent && haut.parent !== monde) haut = haut.parent
    const r = ecranDe(haut)
    for (const z of zones()) {
      if (!liens.has(z) && r) {
        const l = parseFloat(z.style.left), t = parseFloat(z.style.top), w = parseFloat(z.style.width), h = parseFloat(z.style.height)
        if (l > r[2] || l + w < r[0] || t > r[3] || t + h < r[1]) continue
      }
      const c = lier(z); if (c) for (let p = o; p && p !== monde; p = p.parent) if (p === c) return z
    }
    return null
  }
  // Pendant l'écran titre et les cinématiques (rien à survoler), on relie les zones à l'avance, une par image :
  // c'était le gel d'une seconde au premier mouvement de souris, quand tout se calculait d'un coup.
  const prelier = () => { for (const z of scene.querySelectorAll('.zone')) if (!z.hidden && !liens.has(z)) { lier(z); return } }
  let pointeur = null, aViser = false
  const bouger = (e) => { pointeur = e; aViser = true }
  const viserSouris = () => {
    aViser = false
    const e = pointeur; if (!e || document.body.matches('.titre,.cinema,.fige')) return survoler(null) // ni à l'accueil, ni pendant une cinématique
    const sous = document.elementFromPoint(e.clientX, e.clientY), zDom = sous?.closest?.('.zone')
    if (zDom && !zDom.hidden) return survoler(zDom)
    if (sous && !scene.contains(sous)) return survoler(null) // un bouton, un dialogue par-dessus
    const r = renderer.domElement.getBoundingClientRect(), i = viserEcran((e.clientX - r.left) / r.width * vue.W - vue.bx, (e.clientY - r.top) / r.height * vue.H - vue.by)
    survoler(i ? zoneDeObjet(i.object) : null)
  }
  // Hors du rectangle, appuyer sur l'objet visé vaut appuyer sur sa zone : on lui passe l'appui et on lui confie le pointeur,
  // pour que maintenir (mordre le tuyau) et glisser (tirer le levier) marchent aussi, et que le clic qui suit tombe sur elle.
  const appuyer = (e) => {
    presser(true)
    if (!zoneVisee || document.body.classList.contains('repos') || e.target.closest?.('.zone,button,dialog')) return
    const { clientX, clientY, pointerId, pointerType, button, buttons, isPrimary } = e
    zoneVisee.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX, clientY, pointerId, pointerType, button, buttons, isPrimary }))
    try { zoneVisee.setPointerCapture(pointerId) } catch { /* pointeur déjà relâché */ }
  }
  const cliquer = (e) => { if (zoneVisee && !document.body.classList.contains('repos') && !e.target.closest?.('.zone,button,dialog')) zoneVisee.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: e.clientX, clientY: e.clientY })) }
  const relacher = () => presser(false)
  const surFocus = (e) => survoler(e.target.closest?.('.zone') || null)
  addEventListener('pointermove', bouger); scene.addEventListener('pointerdown', appuyer, true); scene.addEventListener('click', cliquer); scene.addEventListener('focusin', surFocus)
  addEventListener('pointerup', relacher); addEventListener('pointercancel', relacher)
  const oublier = () => { liens.clear(); zoneVisee = null } // la salle a bougé : on relie de nouveau
  addEventListener('resize', oublier)

  const ajusterFinesse = () => {
    const now = performance.now(), dt = now - finesse.avant; finesse.avant = now
    if (dt > 250) return // onglet caché, chargement : on ne juge pas là-dessus
    // Safari limite souvent l'animation à 30 images/s (économie d'énergie) et chaque changement de résolution y fait
    // un flash : là, on ne baisse que si ça rame vraiment (moins de 22 images/s), et on ne remonte jamais.
    if (SAFARI) { if (dt > 45) finesse.lent++; else finesse.lent = Math.max(0, finesse.lent - 1); finesse.vite = 0; if (finesse.lent <= 90) return }
    else if (dt > 22) { finesse.lent++; finesse.vite = 0 } else if (dt < 19) { finesse.vite++; finesse.lent = Math.max(0, finesse.lent - 1) } else finesse.vite = 0
    let k = finesse.k
    if (finesse.lent > 30) { // environ une demi-seconde sous 45 images/s
      if (k > MIN) k = Math.max(MIN, k - 0.15)
      else if (!leger && ++finesse.bas >= 2) { // déjà au plus bas, et ça rame encore : mode léger, tout de suite et pour la suite
        leger = true; try { sessionStorage.setItem('plat-leger', '1') } catch { /* sans sauvegarde */ }
        finesse.max = Math.min(finesse.max, 1); lampe.shadow.mapSize.setScalar(512); lampe.shadow.map?.dispose(); lampe.shadow.map = null
      }
      finesse.lent = 0
    } else if (finesse.vite > 240 && k < finesse.max) k = Math.min(finesse.max, k + 0.1) // quatre secondes bien fluides
    if (k !== finesse.k) { finesse.k = k; finesse.lent = finesse.vite = 0; renderer.setPixelRatio(k); recadrer() }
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
  // Tous les matériaux de la salle sont compilés d'un coup, juste après sa construction (pendant l'écran titre ou le
  // rideau), même ceux des objets encore cachés : sinon chacun fige l'image la première fois qu'il apparaît.
  const precompiler = () => {
    const caches = [], textures = new Set()
    monde.traverse((o) => {
      if (!o.visible) { caches.push(o); o.visible = true }
      for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture && v.image) textures.add(v)
    })
    try { renderer.compile(monde, camera); for (const t of textures) renderer.initTexture(t) } finally { for (const o of caches) o.visible = false }
  }
  let derniere = 0
  const rendre = (maintenant) => {
    if (!enCours) return
    // Au plus ~60 images/s : un écran à 120 ou 144 Hz ne fait pas travailler la carte graphique deux fois plus pour rien.
    if (maintenant - derniere < 13) { requestAnimationFrame(rendre); return }
    derniere = maintenant
    const k = etat.reglages.calme ? 0 : 1, t = performance.now() / 1000, titre = accueil()
    let bx = CAMERA.position.x + ((ecran.x - 960) / 960) * R.bouge[0] * k * (CAMERA.ampleur ?? 1), by = CAMERA.position.y - ((ecran.y - 540) / 540) * R.bouge[1] * k * (CAMERA.ampleur ?? 1), bz = CAMERA.position.z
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
    if ((aViser && tour % 2 === 0) || (zoneVisee && (zoneVisee.hidden || !zoneVisee.isConnected || document.body.matches('.cinema,.fige')))) viserSouris() // une fois par image, pas à chaque mouvement
    if (flaque.intensity) flaque.intensity = 7 + Math.sin(t * 4) * 1.2
    LISERE_UNIF.gonfle.value = (Math.sin(t * 5) + 1) * 0.012
    if (++tour % 3 === 0) placerZones() // écrire le style des zones à chaque image force la page à tout recalculer
    else if (tour % 3 === 1) prelier()
    if (tour % (leger ? 4 : 3) === 0) renderer.shadowMap.needsUpdate = true // les ombres bougent peu : une image sur trois suffit
    renderer.render(monde, camera)
    ajusterFinesse()
    requestAnimationFrame(rendre)
  }
  camera.lookAt(CAMERA.cible)
  requestAnimationFrame(rendre)

  actif = {
    precompiler,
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
    projeter, // un point de la scène (px, profondeur) -> où il tombe à l'écran
    pantin: (nom, z, echelle, donnees) => pantin3d(monde, donnees, nom, profondeur(z), echelle),
    detruire() {
      enCours = false
      removeEventListener('pointermove', suivre); removeEventListener('resize', recadrer); scene.style.overflow = ''
      removeEventListener('pointermove', bouger); scene.removeEventListener('pointerdown', appuyer, true); removeEventListener('pointerup', relacher); removeEventListener('pointercancel', relacher); scene.removeEventListener('click', cliquer); scene.removeEventListener('focusin', surFocus); removeEventListener('resize', oublier)
      delete ancres.get
      for (const k in profAncre) delete profAncre[k]
      // Tout ce qui est parti sur la carte graphique est rendu : géométries, matériaux, et toutes leurs textures.
      const textures = new Set(), liberer = (m) => {
        if (!m) return
        for (const v of Object.values(m)) if (v?.isTexture) textures.add(v)
        for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture) textures.add(u.value)
        m.dispose()
      }
      monde.traverse((o) => {
        o.geometry?.dispose()
        for (const m of [o.material, o.customDepthMaterial].flat()) liberer(m)
        if (o.shadow?.map) o.shadow.map.dispose()
      })
      for (const t of textures) t.dispose()
      renderer.dispose(); renderer.forceContextLoss() // le contexte WebGL est rendu tout de suite, pas au ramasse-miettes
      renderer.domElement.remove()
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
    // Accrochée à une autre pièce (dans), elle bouge avec elle : un gant sur la nageoire.
    ajouter(nomPiece, src, [x, y, w, h], zp = 1, dans) {
      const map = textureSvg(src, w, h), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), papier(map)), g = new THREE.Group()
      g.position.set(x + w / 2 - d.w / 2, -(y + h / 2 - d.h / 2), zp * 0.4)
      const parent = pieces[dans] || racine
      if (parent !== racine) g.position.sub(parent.position)
      ombreDecoupee(m, map); g.add(m); parent.add(g); pieces[nomPiece] = g
    },
    // Coupe une pièce en deux (mêmes dimensions, deux images) : la seconde tourne autour de [px, py], en px de la pièce.
    articuler(nomPiece, srcFixe, nomMobile, srcMobile, [px, py]) {
      const g = pieces[nomPiece], m = g.children[0], { width: w, height: h } = m.geometry.parameters, f = new THREE.Group(), c = m.clone()
      for (const [mesh, src] of [[m, srcFixe], [c, srcMobile]]) { const map = textureSvg(src, w, h); mesh.material = bombe ? matierePerso(map) : papier(map); ombreDecoupee(mesh, map) }
      f.position.set(m.position.x - w / 2 + px, m.position.y + h / 2 - py, 0.8); c.position.set(w / 2 - px, py - h / 2, 0)
      f.add(c); g.add(f); pieces[nomMobile] = f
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
    prof(p) { z = p; if (ANCRES[nom]) profAncre[ANCRES[nom]] = p },
    profondeur: () => z
  }
}
