// La bonde du bac à graisse : quatre anneaux de papier encrassés, chacun avec une encoche, et quelque chose qui brille derrière.
// On y joue sur place : la caméra s'approche, le poisson pousse les anneaux du nez. Pousser un anneau le fait tourner d'un huitième
// de tour et entraîne le suivant en sens contraire (le dernier entraîne le premier).
// Quand les quatre encoches tombent sur ce qui brille, il se libère. On ne dit jamais ce que c'est.
import * as THREE from 'three'
import { zone } from './scene.js'
import { grain } from './decor1.js'
import { parler } from './parole.js'
import { VOUS as P, HOMARD as H } from './monde.js'
import { pause } from './temps.js'
import { sons } from './son.js'

const R = [0.6, 0.475, 0.355, 0.235, 0.12] // rayons, du grand anneau au moyeu (mètres)
export const CIBLE = 3 // en bas à droite, en huitièmes de tour dans le sens des aiguilles
const DEPART = [1, 0, 5, 6] // 10 poussées au mieux (2, 5, 3 et 0). La somme ne change jamais : garder la même si on y touche
const NOMS = ['Le grand anneau', 'Le deuxième anneau', 'Le troisième anneau', 'Le petit anneau']
const OU = ['en haut', 'en haut à droite', 'à droite', 'en bas à droite', 'en bas', 'en bas à gauche', 'à gauche', 'en haut à gauche']
const TEINTES = ['#4E6F6C', '#8A5A45', '#3A6670', '#9A6248']
const Z = (i) => -1.0 - i * 0.045 // en entonnoir : le petit anneau est le plus au fond
export const angle = (p) => -p * Math.PI / 4

export function creerBonde(d, touches, [cx, cy], ouverte) {
  let graine = 5
  const h = (a, b) => { graine = (graine * 16807) % 2147483647; return a + (b - a) * graine / 2147483647 }
  const fibre = grain(); fibre.repeat.set(1.6, 1.6)
  const papier = (color, plus) => new THREE.MeshStandardMaterial({ color, map: fibre, bumpMap: fibre, bumpScale: 1, roughness: 1, ...plus })
  const centre = d.versMonde(cx, cy, 0)
  const pose = (o, z, dans) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); if (dans) { o.position.z = z; dans.add(o) } else { o.position.set(centre.x, centre.y, z); d.ajouter(o) } return o }
  // Un anneau découpé aux ciseaux, encoche en haut ; « creux » : en retrait du bord, « tremble » : le papier déchiré.
  const couronne = (a, b, creux, tremble, ep, m) => {
    const r1 = a - creux, r2 = b + creux, f = 0.046 + creux, pts = [], u = Math.asin(f / r1), v = Math.asin(f / r2), N = 72
    const pt = (r, t) => { const q = r + h(-tremble, tremble); pts.push(new THREE.Vector2(q * Math.sin(t), q * Math.cos(t))) }
    for (let i = 0; i <= N; i++) pt(r1, u + (Math.PI * 2 - 2 * u) * i / N)
    for (let i = N; i >= 0; i--) pt(r2, v + (Math.PI * 2 - 2 * v) * i / N)
    return new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: ep, bevelEnabled: false }), m)
  }
  pose(new THREE.Mesh(new THREE.CircleGeometry(R[0] + 0.03, 48), new THREE.MeshBasicMaterial({ color: '#050B0A' })), -1.225)
  // Le bord de fonte, riveté comme le cadre du bac.
  // Il est ouvert d'une encoche, en face de ce qui brille : c'est là qu'il faut amener celles des anneaux.
  const fonte = papier('#5E6B66'), bord = new THREE.Group(), BRECHE = 0.2, tg = Math.PI / 2 + angle(CIBLE) // l'angle à l'écran de la brèche
  const rb = R[0] + 0.045, tore = new THREE.Mesh(new THREE.TorusGeometry(rb, 0.05, 10, 56, Math.PI * 2 - BRECHE), fonte)
  tore.rotation.z = tg + BRECHE / 2; bord.add(tore)
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), fonte), t = tg + s * BRECHE / 2; b.position.set(rb * Math.cos(t), rb * Math.sin(t), 0); bord.add(b) } // les bouts arrondis
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.125), new THREE.MeshBasicMaterial({ color: '#050B0A' })) // le trou, noir, qui traverse le bord
  fond.position.set((rb + 0.01) * Math.cos(tg), (rb + 0.01) * Math.sin(tg), -0.03); fond.rotation.z = tg; bord.add(fond)
  for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), papier('#93A197')), a = (i + 0.5) * Math.PI / 4; b.position.set((R[0] + 0.045) * Math.sin(a), (R[0] + 0.045) * Math.cos(a), 0.045); bord.add(b) }
  pose(bord, -1.0)
  const places = ouverte ? [CIBLE, CIBLE, CIBLE, CIBLE] : DEPART.slice(), tours = places.slice()
  const dechirure = papier('#CFC2A2'), clou = papier('#2A3533'), gras = papier('#E2CD8C', { roughness: 0.6 })
  const anneaux = TEINTES.map((c, i) => {
    const g = new THREE.Group(), a = R[i], b = R[i + 1], m = (a + b) / 2
    g.add(couronne(a, b, 0.003, 0.0035, 0.03, dechirure)); pose(couronne(a, b, 0.009, 0.002, 0.012, papier(c)), 0.03, g)
    for (let k = 1; k < 8; k++) { const t = k * Math.PI / 4, n = new THREE.Mesh(new THREE.SphereGeometry(k === 4 ? 0.016 : 0.01, 10, 8), clou); n.position.set(m * Math.sin(t), m * Math.cos(t), 0.043); g.add(n) }
    for (let k = 0; k < 3; k++) { // des paquets de graisse, jamais sur l'encoche
      const t = 1 + (k * 1.5 + i * 1.3) % 4.3, o = new THREE.Mesh(new THREE.CircleGeometry(1, 11), gras), p = o.geometry.attributes.position
      for (let j = 1; j < p.count - 1; j++) { const q = h(0.72, 1.15); p.setXY(j, p.getX(j) * q, p.getY(j) * q) } p.setXY(p.count - 1, p.getX(1), p.getY(1))
      o.scale.set(h(0.03, 0.05), h(0.02, 0.032), 1); o.rotation.z = h(0, 3); o.position.set(m * Math.sin(t), m * Math.cos(t), 0.046 + k * 0.001); g.add(o)
    }
    g.rotation.z = angle(places[i]); return pose(g, Z(i))
  })
  const moyeu = new THREE.Group() // la croix de la grille
  moyeu.add(new THREE.Mesh(new THREE.CylinderGeometry(R[4], R[4], 0.04, 32).rotateX(Math.PI / 2), papier('#33423F')))
  for (const a of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.034, 0.03), papier('#8D9B91')); b.rotation.z = a; b.position.z = 0.03; moyeu.add(b) }
  pose(moyeu, -1.13)

  // Ce qui brille dépasse un peu au bord, là où il faut amener les encoches : un éclat qui palpite, en bas à droite.
  const eclat = new THREE.Group(), lueur = new THREE.MeshBasicMaterial({ color: '#FFF6D8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  for (const [l, e, r] of [[0.16, 0.012, 0], [0.16, 0.012, Math.PI / 2], [0.09, 0.008, Math.PI / 4], [0.09, 0.008, -Math.PI / 4]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, e), lueur); m.rotation.z = r; eclat.add(m) }
  eclat.add(new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), lueur))
  const ac = angle(CIBLE); eclat.position.set(centre.x - (R[0] + 0.045) * Math.sin(ac), centre.y + (R[0] + 0.045) * Math.cos(ac), -0.95) // comme l'encoche d'un anneau tourné de ac
  d.ajouter(eclat); eclat.visible = !ouverte
  const justes = () => places.filter((p) => p === CIBLE).length
  let pousser = null
  const zones = anneaux.map((_, i) => {
    const r = R[i] * 100, z = zone(touches, 'anneau' + i, '', [cx - r, cy - r, r * 2, r * 2], () => pousser?.(i))
    z.classList.add('anneau'); z.dataset.z = Z(i) + 0.04; z.hidden = true; return z
  })
  const nommer = () => zones.forEach((z, i) => z.setAttribute('aria-label', `${NOMS[i]}, encoche ${OU[places[i]]}${places[i] === CIBLE ? ' : ça brille' : ''}. Pousser`))
  let vus = 0
  const alignes = new Set() // les alignements ratés déjà commentés

  return {
    vivre() {
      anneaux.forEach((g, i) => { g.rotation.z += (angle(tours[i]) - g.rotation.z) * 0.45 })
      if (eclat.visible) { const t = performance.now() / 1000, k = 0.55 + 0.45 * Math.sin(t * 2.6); lueur.opacity = 0.35 + 0.6 * k; eclat.scale.setScalar(0.45 + 0.25 * k); eclat.rotation.z = t * 0.4 }
    },
    // Rend vrai si la chose est libérée, faux si on est reparti avant.
    async fouiller(heros) {
      const cam = d.camera, p0 = cam.position.clone(), c0 = cam.cible.clone(), clavier = document.activeElement?.matches('.zone:focus-visible') ? document.activeElement : null
      const caches = [...touches.querySelectorAll('.zone:not(.anneau)')].filter((z) => !z.hidden)
      for (const z of caches) z.hidden = true
      for (const z of zones) z.hidden = false
      nommer(); if (clavier) zones[0].focus()
      // La caméra se penche sur la bonde, un peu de côté pour voir l'épaisseur des anneaux. Le poisson y colle le nez.
      cam.position.set(centre.x + 0.55, centre.y + 0.5, 2.5); cam.cible.set(centre.x - 0.12, centre.y - 0.14, -1.05); cam.ampleur = 0.14
      const nez = [cx - 162, cy + 6, 4]; heros.cible = nez.slice()
      const sortir = document.createElement('button'); Object.assign(sortir, { type: 'button', className: 'bouton', id: 'b-revenir', textContent: 'Revenir' }); document.body.append(sortir)
      if (!vus) { vus = -1; parler([P, 'Il fait noir, là-dedans. Et ces anneaux bougent encore, un peu.'], [P, `Quelque chose brille, au bord, ${OU[CIBLE]}. Les encoches pourraient s'ouvrir dessus.`]) }
      const trouve = await new Promise((fin) => {
        const echap = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]') && document.querySelector('#parole').hidden) fini(false) }
        const fini = (v) => { pousser = null; removeEventListener('keydown', echap, true); fin(v) }
        addEventListener('keydown', echap, true); sortir.onclick = () => fini(false)
        pousser = (i) => {
          const avant = justes(), j = (i + 1) % 4
          tours[i]++; tours[j]--; places[i] = (places[i] + 1) % 8; places[j] = (places[j] + 7) % 8
          sons.cran(); nommer(); heros.cible = [nez[0] + 16, nez[1] - 4, nez[2]]; setTimeout(() => { if (pousser) heros.cible = nez.slice() }, 160)
          const n = justes(); if (n > avant) sons.tinte()
          if (n > Math.max(0, vus) && n < 4) {
            vus = n
            if (n === 1) parler([P, 'Tiens. Quelque chose a brillé, derrière.'])
            else if (n === 2) parler([P, "Ça brille encore. C'est froid, et c'est dur."])
            else parler([P, "C'est long. Et ça ne demande qu'à sortir."], [H, 'Moi, ce qui brille au fond d\'un égout, je le laisse.'])
          }
          if (n === 4) fini(true)
          // Les quatre encoches alignées, mais pas sur ce qui brille : ça ressemble à une réussite, il faut le dire.
          else if (places.every((q) => q === places[0]) && !alignes.has(places[0])) {
            alignes.add(places[0])
            parler([P, `Les quatre encoches sont alignées, ${OU[places[0]]}… Mais rien ne sort. Ce qui brille est ${OU[CIBLE]}.`], ...(alignes.size === 1 ? [[H, "Un passage qui ne mène nulle part, c'est un mur avec de l'ambition. Mets-le devant ce qui brille."]] : []))
          }
        }
      })
      if (trouve) { eclat.visible = false; await pause(0.6); sons.bouchon() }
      sortir.remove(); cam.position.copy(p0); cam.cible.copy(c0); cam.ampleur = 1; heros.cible = null
      for (const z of zones) z.hidden = true
      for (const z of caches) z.hidden = false
      if (clavier) clavier.focus()
      return trouve
    }
  }
}
