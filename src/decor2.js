// Le décor de la salle 2, en volume : le bar, son évier vitré, et tout ce qui traîne autour.
// Le mur vient du dessin d'origine (public/img/s2/fond.webp), prolongé des deux côtés ; le reste est modélisé ici.
// Même repère que les autres salles : un point (px, py) du jeu 2D est en ((px - 960) / 100, (540 - py) / 100).
import * as THREE from 'three'
import { grain } from './decor1.js'

const MUR = { z: -10, k: 1.55, x: 0.9, y: -1.5 }
export const REGLAGES = {
  tons: false, relief: true,
  camera: { position: [-3.2, 3.4, 15.5], cible: [0.3, -1.4, -1.5], fov: 42 },
  fond: MUR, calques: { 1: 'fond' }, // le homard, dans son aquarium peint
  bouge: [1.2, 0.6]
}
const C = { encre: '#0B2229', nuit: '#0D2730', petrole: '#1B4A53', saumon: '#E9705C', brique: '#B0483A', creme: '#DDD0B8', taupe: '#7A6C5C', noir: '#15130F', liege: '#C98F55', laiton: '#B98A4E' }
const X = (px) => (px - 960) / 100, Y = (py) => (540 - py) / 100
const XG = X(262), XD = X(1658), SOL = Y(984), BORD = Y(600), ZA = -2.2, ZV = 1.4 // l'intérieur du bac
const LOIN = 36 // demi-longueur du comptoir : bien au-delà de l'écran

let graine = 23
const h = (a = 0, b = 1) => { graine = (graine * 16807) % 2147483647; return a + (b - a) * graine / 2147483647 }
const toile = (w, hh) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; return [c, c.getContext('2d')] }
const texture = (c, rx, ry) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry) } return t }

export async function decor2(d) {
  const charge = new THREE.TextureLoader()
  const [fond, eponge, carte] = await Promise.all(['s2/fond', 's2/eponge', 's1/carte'].map((n) => charge.loadAsync(`/img/${n}.webp`)))
  const n = d.n, fibre = grain()
  const mat = (color, plus) => new THREE.MeshStandardMaterial({ color, map: fibre, bumpMap: fibre, bumpScale: 0.8, roughness: 0.95, ...plus })
  const verre = (opacity, color = '#CFE6EA', plus) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, depthWrite: false, side: THREE.DoubleSide, ...plus })
  const maille = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (m.transparent) o.renderOrder = 10; else o.castShadow = o.receiveShadow = true; return o }
  const boite = (x0, y0, z0, x1, y1, z1, m) => maille(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const tour = (profil, m, seg = 40) => maille(new THREE.LatheGeometry(profil.map((p) => new THREE.Vector2(...p)), seg), m)
  const anneau = (r, e, m, y) => { const o = maille(new THREE.TorusGeometry(r, e, 8, 48), m, 0, y, 0); o.rotation.x = Math.PI / 2; return o }
  const groupe = (nom, x, y, z, ...objets) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(...objets); d.ajouter(g); if (nom) { g.userData.base = { position: g.position.clone(), rotation: g.rotation.clone() }; n[nom] = g } return g }
  const pose = (...o) => o.forEach((x) => d.ajouter(x))

  mur(d, fond.image, carte.image)

  // --- Le comptoir : plateau crème à chant épais, lambris rayé, barre de laiton ---
  const plateau = mat(C.creme), chant = mat('#A08B76'), caisson = mat(C.nuit)
  const grainLong = fibre.clone(); grainLong.repeat.set(14, 3); grainLong.needsUpdate = true
  plateau.map = plateau.bumpMap = grainLong
  const lambris = (w) => new THREE.MeshStandardMaterial({ map: texture(planches(), w / 3.2, 1), roughness: 1 })
  for (const [a, b] of [[-LOIN, XG - 0.22], [XD + 0.22, LOIN]]) {
    pose(boite(a, BORD - 0.02, -4.4, b, BORD + 0.16, ZV + 0.5, plateau), boite(a, BORD - 0.2, -4.4, b, BORD - 0.02, ZV + 0.42, chant))
    pose(boite(a, -9, -4.4, b, BORD - 0.2, ZV + 0.18, caisson))
    pose(maille(new THREE.PlaneGeometry(b - a, 8.4), lambris(b - a), (a + b) / 2, BORD - 0.2 - 4.2, ZV + 0.19))
  }
  // Derrière le bac : un gradin plus haut, où le barman pose ses verres.
  pose(boite(XG - 0.22, -0.14, -4.4, XD + 0.22, 0.02, ZA - 0.12, plateau), boite(XG - 0.22, -0.3, -4.4, XD + 0.22, -0.14, ZA - 0.2, chant), boite(XG - 0.22, -9, -4.4, XD + 0.22, -0.3, ZA - 0.24, mat('#12343D')))
  // Le couloir du barman, puis le meuble contre le mur.
  pose(boite(-LOIN, -1.75, -9.95, LOIN, -1.6, -8.2, plateau), boite(-LOIN, -9, -9.95, LOIN, -1.75, -8.4, caisson))
  // Sous le bac : la façade claire et la barre où l'on pose les pieds.
  pose(boite(XG - 0.22, SOL - 1.35, ZV - 0.2, XD + 0.22, SOL - 0.16, ZV + 0.2, mat(C.taupe)), boite(XG - 0.22, -9, ZV - 0.2, XD + 0.22, SOL - 1.35, ZV + 0.1, caisson))
  const laiton = new THREE.MeshStandardMaterial({ color: C.laiton, roughness: 0.35, metalness: 0.35 })
  const barre = maille(new THREE.CylinderGeometry(0.11, 0.11, LOIN * 2, 14), laiton, 0, SOL - 1.75, ZV + 0.75); barre.rotation.z = Math.PI / 2; pose(barre)
  for (let x = -33; x < LOIN; x += 6) { const b = maille(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 10), laiton, x, SOL - 1.75, ZV + 0.45); b.rotation.x = Math.PI / 2; pose(b) }

  // --- Le bac : montants crème, fond en pierre claire, paroi carrelée, vitre devant ---
  const montant = mat(C.creme), e = 0.22
  pose(boite(XG, SOL - 0.16, ZA, XD, SOL, ZV, mat('#8F8270')))
  pose(boite(XG, SOL, ZA - 0.12, XD, BORD, ZA, new THREE.MeshStandardMaterial({ map: texture(carreaux(), 4, 1.1), roughness: 0.8 })))
  for (const x of [XG - e / 2, XD + e / 2]) pose(boite(x - 0.04, SOL, ZA, x + 0.04, BORD, ZV, mat('#235763')))
  for (const x of [XG - e / 2, XD + e / 2]) for (const z of [ZA, ZV]) pose(boite(x - e / 2, SOL - 0.16, z - e / 2, x + e / 2, BORD + 0.17, z + e / 2 + (z > 0 ? 0.06 : 0), montant))
  pose(boite(XG, SOL - 0.16, ZV - 0.08, XD, SOL + 0.05, ZV + 0.24, montant))
  for (const z of [ZA, ZV]) pose(boite(XG, BORD + 0.03, z - 0.07, XD, BORD + 0.16, z + 0.07, montant))
  for (const x of [XG - e / 2, XD + e / 2]) pose(boite(x - 0.09, BORD + 0.03, ZA, x + 0.09, BORD + 0.16, ZV, montant))
  const [cr, gr] = toile(512, 160)
  for (const [x, l, a] of [[0.03, 0.02, 0.22], [0.07, 0.008, 0.18], [0.5, 0.05, 0.05], [0.9, 0.018, 0.2], [0.94, 0.007, 0.15]]) { gr.fillStyle = `rgba(255,255,255,${a})`; gr.beginPath(); gr.moveTo(x * 512, 120); gr.lineTo((x + l) * 512, 120); gr.lineTo((x + l + 0.035) * 512, 12); gr.lineTo((x + 0.035) * 512, 12); gr.fill() }
  const reflets = maille(new THREE.PlaneGeometry(XD - XG, BORD - SOL), new THREE.MeshBasicMaterial({ map: texture(cr), transparent: true, depthWrite: false }), 0, (SOL + BORD) / 2, ZV); reflets.renderOrder = 12; pose(reflets)
  // La bonde, sous le bouchon.
  const XB = X(1480), ZB = -0.42
  for (const [r, c, y] of [[0.82, '#B9AC96', 0.012], [0.7, C.noir, 0.018]]) { const o = maille(new THREE.CircleGeometry(r, 40), mat(c), XB, SOL + y, ZB); o.rotation.x = -Math.PI / 2; pose(o) }
  // La lumière qui danse au fond de l'eau.
  const ondes = [0, 1].map((i) => {
    const t = texture(caustiques(), 3, 0.9), o = maille(new THREE.PlaneGeometry(XD - XG, ZV - ZA), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, color: '#BFEDEB' }), 0, SOL + 0.03 + i * 0.005, (ZA + ZV) / 2)
    o.rotation.x = -Math.PI / 2; o.renderOrder = 1; pose(o); return t
  })

  // --- Le bouchon : liège, olive et cure-dent ---
  const liege = mat('#FFFFFF', { map: texture(tachete('#C98F55', ['#8F4F2B', '#E0B07A', '#A5653A'], 420), 2, 1) })
  const olive = (r) => { const g = new THREE.Group(), o = maille(new THREE.SphereGeometry(r, 28, 20), mat('#1F5A60', { roughness: 0.35, transparent: true })), p = maille(new THREE.SphereGeometry(r * 0.46, 20, 14), mat('#FF7A60', { roughness: 0.5, transparent: true }), r * 0.5, r * 0.08, r * 0.72); o.renderOrder = p.renderOrder = 11 // peintes par-dessus l'eau, pour garder leur couleur
    o.castShadow = true; o.scale.set(1.3, 0.95, 1); g.add(o, p); return g }
  const ol = olive(0.4); ol.position.y = 1.0; ol.scale.set(1.15, 0.62, 1)
  groupe('bouchon', XB, SOL, ZB,
    tour([[0, 0], [0.72, 0], [0.74, 0.06], [0.68, 0.13], [0, 0.13]], mat(C.noir, { roughness: 0.5 })),
    tour([[0, 0.12], [0.5, 0.12], [0.54, 0.16], [0.73, 0.6], [0.71, 0.66], [0, 0.67]], liege), ol,
    maille(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 10), mat('#E2C28C'), 0, 1.0, 0), maille(new THREE.ConeGeometry(0.06, 0.16, 10), mat('#E2C28C'), 0, 1.45, 0))

  // --- L'éponge : le dessin sur toutes les faces, des bords mangés ---
  const tE = eponge.clone(); tE.colorSpace = THREE.SRGBColorSpace; tE.repeat.set(0.9, 0.7); tE.offset.set(0.05, 0.22); tE.needsUpdate = true
  const bloc = new THREE.BoxGeometry(1.75, 0.72, 1.05, 18, 8, 10), pb = bloc.attributes.position
  for (let i = 0; i < pb.count; i++) {
    const x = pb.getX(i), y = pb.getY(i), z = pb.getZ(i), b = Math.sin(x * 9 + z * 5) * 0.025 + Math.sin(y * 13 + x * 4) * 0.022 + Math.sin(z * 11 + y * 7) * 0.022
    const coin = 1 - 0.05 * ((Math.abs(x) > 0.8) + (Math.abs(y) > 0.3) + (Math.abs(z) > 0.45) > 1)
    pb.setXYZ(i, (x + b) * coin, (y + b) * coin, (z + b) * coin)
  }
  bloc.computeVertexNormals()
  const PF = -0.9
  groupe(null, X(790), SOL, PF, maille(bloc, new THREE.MeshStandardMaterial({ map: tE, bumpMap: tE, bumpScale: 1.5, roughness: 1, emissive: new THREE.Color('#FFFFFF'), emissiveMap: tE, emissiveIntensity: 0.3 }), 0, 0.5, 0), boite(-0.86, 0, -0.5, 0.86, 0.16, 0.5, mat('#17454B'))).rotation.y = 0.12

  // --- Le parasol de cocktail : douze pans festonnés, un mât, une perle ---
  const pans = new THREE.Group()
  for (let i = 0; i < 12; i++) {
    const a0 = i / 12 * Math.PI * 2, g = new THREE.BufferGeometry(), v = []
    const pt = (r, u) => { const a = a0 + u * Math.PI / 6, f = r === 1 ? 1 + 0.09 * Math.sin(u * Math.PI) : 1; return [Math.cos(a) * r * 0.88 * f, -0.5 * r ** 1.5 + 0.02 * Math.sin(u * Math.PI) * r, Math.sin(a) * r * 0.88 * f] }
    for (let r = 0; r < 5; r++) for (let u = 0; u < 5; u++) { const [p, q, s, t] = [pt(r / 5, u / 5), pt((r + 1) / 5, u / 5), pt((r + 1) / 5, (u + 1) / 5), pt(r / 5, (u + 1) / 5)]; v.push(...p, ...s, ...q, ...p, ...t, ...s) }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals()
    pans.add(maille(g, new THREE.MeshStandardMaterial({ color: i % 2 ? '#E2D4BA' : '#DE5B43', side: THREE.DoubleSide, roughness: 0.9 })))
  }
  pans.position.y = 1.5
  const parasol = groupe(null, X(1010), SOL + 0.04, PF, pans, maille(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 10), mat('#D8C39A'), 0, 0.75, 0), maille(new THREE.SphereGeometry(0.085, 16, 12), mat(C.noir), 0, 1.54, 0))
  parasol.rotation.set(0.3, 0, -0.5)

  // --- La tablette de gauche, la soucoupe et son tas de gros sel ---
  pose(boite(X(330), -0.37, -2.6, X(700), -0.23, -0.9, mat('#B5604A')))
  groupe('soucoupe', X(510), -0.23, -1.6,
    tour([[0, 0], [0.6, 0], [0.66, 0.06], [1.22, 0.3], [1.3, 0.36]], mat(C.brique, { side: THREE.DoubleSide, roughness: 0.6 }), 56),
    tour([[0, 0.1], [0.62, 0.1], [1.2, 0.35], [1.3, 0.37]], mat('#E6DAC3', { side: THREE.DoubleSide, roughness: 0.6 }), 56), anneau(1.3, 0.035, mat('#EADFCB'), 0.36), anneau(0.95, 0.022, mat('#EADFCB'), 0.165))
  const cristaux = new THREE.InstancedMesh(CUBE, mat('#F2EDE2', { roughness: 0.7 }), 420), o = new THREE.Object3D()
  for (let i = 0; i < 420; i++) {
    const r = Math.sqrt(h()) * 0.98, a = h(0, 6.283); o.position.set(Math.cos(a) * r, 0.2 + 0.62 * (1 - r) ** 0.8 + h(-0.05, 0.03), Math.sin(a) * r)
    o.rotation.set(h(0, 3), h(0, 3), h(0, 3)); o.scale.setScalar(h(0.09, 0.17)); o.updateMatrix(); cristaux.setMatrixAt(i, o.matrix)
  }
  cristaux.castShadow = cristaux.receiveShadow = true
  groupe('sel_tas', X(510), -0.23, -1.6, cristaux, tour([[1.0, 0.15], [0.85, 0.28], [0.5, 0.5], [0, 0.78]], mat('#D9D2C4'), 30))

  // --- La planche et les deux verres : dans l'eau douce l'olive coule, dans la salée elle flotte ---
  pose(boite(X(759), 0.02, -3.95, X(1172), 0.2, -2.5, mat('#C4745A')), boite(X(759), 0.02, -2.5, X(1172), 0.09, -2.47, mat('#7A3B2E')))
  const coupe = [[0.06, 1.02], [0.2, 1.06], [0.36, 1.2], [0.56, 1.62], [0.77, 2.16]]
  const cocktail = (nom, px, sale) => {
    const o1 = olive(0.17); o1.position.set(sale ? 0.04 : -0.05, sale ? 1.78 : 1.3, 0.12)
    const liquide = tour([[0, 1.07], ...coupe.slice(1, 4).map(([r, y]) => [r * 0.94, y + 0.02]), [0.66, 1.88], [0, 1.88]], verre(0.62, '#3F93A6')), g = groupe(nom, X(px), 0.2, -3.2,
      tour([[0, 0], [0.5, 0], [0.5, 0.035], [0.1, 0.09], [0.055, 0.2], [0.05, 0.95], [0.09, 1.03]], mat('#DCE6E2', { roughness: 0.3 })),
      tour(coupe, verre(0.24)), liquide, anneau(0.77, 0.022, mat('#EEE8DA'), 2.16), anneau(0.655, 0.01, mat('#A9D3D6'), 1.885), o1)
    liquide.renderOrder = 9
    if (sale) for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, s = h(0.06, 0.12), c = maille(CUBE, SEL, Math.cos(a) * 0.79, 2.17 + h(-0.03, 0.05), Math.sin(a) * 0.79); c.scale.setScalar(s); c.rotation.set(h(0, 3), h(0, 3), 0); g.add(c) }
  }
  const SEL = mat('#F4EEE2')
  cocktail('verre_doux', 866, false); cocktail('verre_sale', 1064, true)

  // --- Ce qui traîne sur le comptoir, de part et d'autre ---
  const FORMES = {
    haute: [[0, 0], [0.3, 0], [0.33, 0.05], [0.33, 1.25], [0.27, 1.45], [0.11, 1.65], [0.1, 2.1], [0.13, 2.12], [0.13, 2.2], [0, 2.2]],
    ronde: [[0, 0], [0.4, 0], [0.52, 0.14], [0.56, 0.45], [0.46, 0.8], [0.18, 1.0], [0.12, 1.12], [0.12, 1.42], [0.15, 1.44], [0.15, 1.52], [0, 1.52]]
  }
  const bouteille = (x, z, forme, couleur) => {
    const ronde = forme === 'ronde', r = ronde ? 0.565 : 0.345, y = ronde ? 0.45 : 0.75, hb = ronde ? 0.42 : 0.7, b = FORMES[forme], top = b[b.length - 1][1]
    const etiquette = maille(new THREE.CylinderGeometry(r, r, hb, 24, 1, true, -0.95, 1.9), mat('#E3D6BC', { side: THREE.DoubleSide }), 0, y, 0)
    groupe(null, x, BORD + 0.16, z, tour(b, mat(couleur, { roughness: 0.3 }), 36), etiquette, maille(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 16), mat('#D9B98A'), 0, top + 0.08, 0)).rotation.y = -0.15 + h(-0.25, 0.25)
  }
  for (const b of [[8.6, -3.4, 'haute', C.saumon], [9.5, -3.7, 'ronde', '#1F5560'], [10.5, -3.3, 'haute', '#18201F'], [14.2, -3.5, 'ronde', C.saumon], [15.3, -3.7, 'haute', '#1F5560'], [20, -3.4, 'haute', C.saumon], [21, -3.6, 'ronde', '#18201F'], [-11.6, -3.6, 'haute', '#1F5560'], [-12.6, -3.5, 'ronde', C.saumon], [-18, -3.5, 'haute', '#18201F'], [-19, -3.7, 'haute', C.saumon]]) bouteille(...b)
  const gobelet = (x, z, y = 0) => groupe(null, x, BORD + 0.16 + y, z, tour([[0, 0.02], [0.24, 0.02], [0.34, 0.62]], verre(0.34)), anneau(0.34, 0.016, mat('#EEE8DA'), 0.62), anneau(0.24, 0.016, mat('#EEE8DA'), 0.02))
  for (const [x, z] of [[-8.6, -0.4], [-9.5, -0.8], [-9.0, 0.5], [17, -1], [17.9, -0.6]]) gobelet(x, z)
  // Un shaker, et une coupe de citrons.
  groupe(null, 12.2, BORD + 0.16, -2.2, tour([[0, 0], [0.34, 0], [0.46, 1.15], [0.47, 1.2], [0.4, 1.45], [0.2, 1.62], [0.2, 1.8], [0, 1.82]], new THREE.MeshStandardMaterial({ color: '#B7B2A4', roughness: 0.3, metalness: 0.3 })), anneau(0.47, 0.03, laiton, 1.18))
  const citron = (x, y, z, r) => { const c = maille(new THREE.SphereGeometry(0.24, 20, 14), mat('#E3B24C', { roughness: 0.7 }), x, y, z); c.scale.x = 1.3; c.rotation.set(0, r, 0.2); return c }
  groupe(null, 9.3, BORD + 0.16, -0.5, tour([[0, 0], [0.4, 0], [0.45, 0.08], [0.86, 0.42], [0.82, 0.42], [0.4, 0.12], [0, 0.1]], mat(C.brique, { side: THREE.DoubleSide, roughness: 0.6 })), citron(-0.3, 0.4, 0.1, 0.4), citron(0.28, 0.42, -0.1, 1.2), citron(0, 0.43, 0.35, 2.4), citron(0.02, 0.68, 0.05, 0.2))
  // Un torchon plié au bord.
  const torchon = groupe(null, -8.4, BORD + 0.16, ZV - 0.1, boite(-0.8, 0, -0.7, 0.8, 0.05, 0.64, mat('#D8CBB3')), boite(-0.8, -1.2, 0.6, 0.8, 0.05, 0.66, mat('#D8CBB3')), boite(-0.8, -0.95, 0.655, 0.8, -0.83, 0.67, mat('#D65F4B')), boite(-0.8, -0.75, 0.655, 0.8, -0.71, 0.67, mat('#D65F4B')))
  torchon.position.x = -9.6

  // --- Lumière : le soir, deux lampes rouges qui réchauffent le comptoir ---
  const { hemi, lampe, chaude } = d.lumieres
  hemi.color.set('#DDE6E2'); hemi.groundColor.set('#3A4C50'); hemi.intensity = 1.75
  lampe.color.set('#FFE4C6'); lampe.intensity = 1.9; lampe.position.set(-5, 13, 9)
  Object.assign(lampe.shadow.camera, { left: -17, right: 17, top: 10, bottom: -10 }); lampe.shadow.camera.updateProjectionMatrix()
  lampe.shadow.mapSize.setScalar(d.leger ? 512 : 2048); lampe.shadow.radius = 4; lampe.shadow.normalBias = 0.03
  chaude.color.set('#FF9A72'); chaude.intensity = 45; chaude.distance = 13; chaude.position.set(-5.4, 3.6, -5)
  const l2 = new THREE.PointLight('#FF9A72', 45, 13); l2.position.set(13.5, 4.4, -5); pose(l2)
  return { vivre(t, calme) { if (!calme) ondes.forEach((m, i) => m.offset.set(Math.sin(t * 0.22 + i * 2) * 0.12 + t * (i ? -0.012 : 0.015), Math.cos(t * 0.3 + i) * 0.06)) } }
}
const CUBE = new THREE.BoxGeometry(1, 1, 1)

// --- Les papiers peints à la main ---
function planches() {
  const [c, g] = toile(320, 840); g.fillStyle = '#0D2730'; g.fillRect(0, 0, 320, 840)
  for (let i = 0; i < 900; i++) { g.fillStyle = h() < 0.6 ? `rgba(0,0,0,${h(0.05, 0.22)})` : `rgba(90,140,150,${h(0.02, 0.09)})`; g.fillRect(h(-20, 320), h(0, 840), h(10, 90), h(0.6, 2)) }
  for (let i = 0; i < 5; i++) for (const [dx, col, l] of [[0, 'rgba(62,108,120,.75)', 3], [5, 'rgba(150,84,70,.6)', 2.4]]) {
    g.strokeStyle = col; g.lineWidth = l; g.beginPath(); for (let y = 0; y <= 840; y += 20) g.lineTo(32 + i * 64 + dx + Math.sin(y * 0.0075 * Math.PI + i) * 1.8, y); g.stroke()
  }
  return c
}
function carreaux() {
  const [c, g] = toile(512, 512); g.fillStyle = '#23616E'; g.fillRect(0, 0, 512, 512)
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `rgba(${h() < 0.5 ? '10,40,50' : '90,160,170'},${h(0.02, 0.14)})`; g.fillRect(x * 128, y * 128, 128, 128) }
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${h() < 0.5 ? '0,20,26' : '150,200,205'},${h(0.02, 0.1)})`; g.fillRect(h(0, 512), h(0, 512), h(8, 70), h(0.6, 1.8)) }
  g.strokeStyle = 'rgba(140,190,195,.38)'; g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { g.strokeRect(i * 128, -5, 0.1, 530); g.strokeRect(-5, i * 128, 530, 0.1) }
  return c
}
function tachete(base, tons, nb) {
  const [c, g] = toile(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < nb; i++) { g.fillStyle = tons[Math.floor(h(0, tons.length - 0.01))]; g.globalAlpha = h(0.3, 0.9); g.beginPath(); g.ellipse(h(0, 256), h(0, 256), h(2, 8), h(1, 3), h(-0.3, 0.3), 0, 7); g.fill() }
  return c
}
function caustiques() {
  const [c, g] = toile(256, 256), pts = Array.from({ length: 26 }, () => [h(0, 256), h(0, 256)]), im = g.createImageData(256, 256)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { // l'écart entre les deux points les plus proches dessine un filet de lumière
    let a = 1e9, b = 1e9
    for (const [px, py] of pts) { let dx = Math.abs(x - px), dy = Math.abs(y - py); dx = Math.min(dx, 256 - dx); dy = Math.min(dy, 256 - dy); const q = Math.hypot(dx, dy); if (q < a) { b = a; a = q } else if (q < b) b = q }
    const v = 255 * Math.max(0, 1 - (b - a) / 13) ** 2.4, i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255
  }
  g.putImageData(im, 0, 0); return c
}

// --- Le mur du bar : le dessin d'origine au centre, la suite de la salle à gauche et à droite ---
function mur(d, img, carte) {
  const G = 1500, D = 1700, W = G + 1920 + D, H = 640, [c, g] = toile(W, H)
  // Le carrelage nu, pris entre l'étagère et l'horloge, puis étiré : ses lignes horizontales continuent le dessin.
  g.drawImage(img, 1334, 0, 30, 538, 0, 0, W, 538); g.fillStyle = '#0B252D'; g.fillRect(0, 536, W, H - 536)
  for (let i = 0; i < 9000; i++) { g.fillStyle = h() < 0.62 ? `rgba(2,16,22,${h(0.05, 0.25)})` : `rgba(90,145,155,${h(0.02, 0.1)})`; g.fillRect(h(-40, W), h(0, 538), h(12, 110), h(0.7, 2.2)) }
  const trait = (x, y0, y1, a) => { g.strokeStyle = `rgba(110,160,170,${a})`; g.lineWidth = 1.6; g.beginPath(); for (let y = y0; y <= y1; y += 12) g.lineTo(x + Math.sin(y * 0.04 + x) * 1.2, y); g.stroke() }
  for (let x = 40; x < W; x += 153) { trait(x, 0, 350, 0.3); trait(x + 60, 362, 536, 0.22) }
  // Un morceau du dessin, recopié avec des bords fondus.
  const coller = (sx, sy, sw, sh, dx, dy, f, source = img, dw = sw, dh = sh) => {
    const [t, k] = toile(dw, dh); k.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh)
    if (f) { k.globalCompositeOperation = 'destination-in'; const a = k.createLinearGradient(0, 0, dw, 0); a.addColorStop(0, '#0000'); a.addColorStop(f / dw, '#000'); a.addColorStop(1 - f / dw, '#000'); a.addColorStop(1, '#0000'); k.fillStyle = a; k.fillRect(0, 0, dw, dh)
      const b = k.createLinearGradient(0, 0, 0, dh); b.addColorStop(0, '#000'); b.addColorStop(1 - f / dh, '#000'); b.addColorStop(1, '#0000'); k.fillStyle = b; k.fillRect(0, 0, dw, dh) }
    g.drawImage(t, dx, dy)
  }
  const lampe = (x) => { const r = g.createRadialGradient(x, 290, 10, x, 330, 210); r.addColorStop(0, 'rgba(226,120,96,.34)'); r.addColorStop(1, 'rgba(226,120,96,0)'); g.fillStyle = r; g.fillRect(x - 220, 230, 440, 310); coller(436, 0, 226, 276, x - 112, 0, 14) }
  const etagere = (x) => coller(668, 34, 662, 280, x, 34, 0)
  const cadre = (x, y, w, hh) => { g.fillStyle = '#0A1D23'; g.fillRect(x - 14, y - 14, w + 28, hh + 28); g.fillStyle = '#C9BCA2'; g.fillRect(x - 8, y - 8, w + 16, hh + 16); g.drawImage(carte, x, y, w, hh) }
  lampe(G - 190); etagere(G - 1020); lampe(G - 1200); cadre(60, 130, 170, 120)
  const R = G + 1920; cadre(R + 70, 120, 190, 134); etagere(R + 350); lampe(R + 1150); cadre(R + 1390, 130, 170, 120)
  // Le dessin lui-même, sans ses meubles du bas (ils sont en volume), fondu à gauche et à droite.
  { const [t, k] = toile(1920, 538); k.drawImage(img, 0, 0, 1920, 538, 0, 0, 1920, 538); k.globalCompositeOperation = 'destination-in'
    const a = k.createLinearGradient(0, 0, 1920, 0); a.addColorStop(0, '#0000'); a.addColorStop(0.02, '#000'); a.addColorStop(0.984, '#000'); a.addColorStop(1, '#0000'); k.fillStyle = a; k.fillRect(0, 0, 1920, 538); g.drawImage(t, G, 0) }

  // Le relief : gris 100 = le mur, plus clair = plus en avant.
  const NX = 512, NY = 110, HAUT = 460, [m, q] = toile(NX + 1, NY + 1), ech = (NX + 1) / W
  q.fillStyle = 'rgb(100,100,100)'; q.fillRect(0, 0, NX + 1, NY + 1); q.setTransform(ech, 0, 0, (NY + 1) / (H + HAUT), 0, HAUT * (NY + 1) / (H + HAUT))
  const gris = (v) => { q.fillStyle = `rgb(${v},${v},${v})` }, pave = (v, x, y, w, hh) => { gris(v); q.fillRect(x, y, w, hh) }, oeuf = (v, x, y, rx, ry) => { gris(v); q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, 7); q.fill() }
  for (const x of [G, G - 1020 - 668, R + 350 - 668]) { pave(135, x + 672, 38, 656, 272); pave(90, x + 686, 48, 630, 250); pave(128, x + 700, 168, 592, 18); pave(128, x + 700, 282, 600, 18) }
  for (const [x, y] of [[G + 548, 232], [G + 1804, 142], [G - 190, 232], [G - 1200, 232], [R + 1150, 232]]) oeuf(215, x, y, 98, 40)
  pave(160, G + 44, 200, 354, 284); oeuf(150, G + 1520, 220, 118, 118)
  const [f, qf] = toile(NX + 1, NY + 1); qf.filter = 'blur(1.1px)'; qf.drawImage(m, 0, 0)
  const px = qf.getImageData(0, 0, NX + 1, NY + 1).data, k = MUR.k / 100, geo = new THREE.PlaneGeometry(W * k, (H + HAUT) * k, NX, NY), p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) { p.setZ(i, (px[i * 4 + 3] < 250 ? 0 : px[i * 4] - 100) / 115 * 0.9); uv.setY(i, 1 - ((1 - uv.getY(i)) * (H + HAUT) - HAUT) / H) } // au-dessus du dessin, le mur continue
  const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texture(c), fog: false, depthWrite: false }))
  o.position.set(MUR.x + (W / 2 - G - 960) * k, MUR.y + (540 - (H - HAUT) / 2) * k, MUR.z - 0.02); o.renderOrder = -10; d.ajouter(o)
}
