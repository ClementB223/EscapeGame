// Les conduits, comme les autres salles : le dessin 2D en relief, au cadrage de l'aquarium.
// Il fait noir : le décor ne s'éclaire presque pas de lui-même, c'est la lueur du poisson qui le révèle.
// Le dessin montrait la grille et le mur au fond des conduits : on les efface (on recopie le conduit du bas, vide),
// pour que seules les ondes les révèlent. Deux conduits de plus, en volume : une buse au plafond, un regard au sol.
import * as THREE from 'three'
import { murPeint, reglages, X, Y } from './peint.js'
import { grain } from './decor1.js'

const MUR = -2.6
export const REGLAGES = reglages(MUR, {})
export const BUSES = { plafond: { x: 690, y: 215 }, sol: { x: 700, y: 875 } } // bouche de chaque conduit ajouté
export const FISSURE = [1350, 388] // la rouille qui perce le conduit du haut dans celui du milieu
export const Z_BUSE = -1.25

export async function decor5(d) {
  const orig = await new THREE.TextureLoader().loadAsync('/img/s5/fond.webp'); orig.colorSpace = THREE.SRGBColorSpace
  const img = orig.image, k = img.width / 1920, c = document.createElement('canvas'); c.width = img.width; c.height = img.height
  const g = c.getContext('2d'); g.drawImage(img, 0, 0)
  const copier = ([sx, sy, sw, sh], [dx, dy, dw, dh]) => g.drawImage(img, sx * k, sy * k, sw * k, sh * k, dx * k, dy * k, dw * k, dh * k)
  copier([1160, 748, 760, 242], [1160, 112, 760, 236]) // le conduit du haut, sans sa grille
  copier([1232, 750, 688, 238], [1232, 428, 688, 224]) // celui du milieu, sans ses briques
  const fond = new THREE.CanvasTexture(c); fond.colorSpace = THREE.SRGBColorSpace; fond.anisotropy = 8

  murPeint(d, fond, { mur: MUR, ampleur: 3.4, pente: 0.4, lumiere: 0.14 }, ({ rect, rond, degrade }) => {
    rect(-2.25, 160, 0, 240, 300); rect(-2.25, 0, 270, 240, 320) // le tuyau qui descend du plafond
    rect(-2.2, 318, 0, 470, 970) // l'échelle
    rect(-2.05, 0, 530, 105, 1030); rect(-2.05, 838, 530, 970, 1030) // les piliers de l'arche
    // Les trois conduits : des tubes qui avancent, renflés au milieu, l'embouchure encore un peu plus avant.
    for (const [y0, y1] of [[85, 380], [395, 680], [715, 1005]]) {
      degrade(-2.3, -1.3, 1080, y0, 1920, (y0 + y1) / 2); degrade(-1.3, -2.3, 1080, (y0 + y1) / 2, 1920, y1)
    }
    for (const [x, y, rx] of [[1050, 232, 100], [1120, 530, 105], [1050, 860, 100]]) rond(-1.05, x, y, rx * 1.4)
    degrade(MUR, -1.2, 0, 1015, 1920, 1080) // le gravier du fond avance
  })

  // --- Les deux conduits en volume : un tube de tôle, une collerette boulonnée, le noir dedans ---
  const fibre = grain(); fibre.repeat.set(3, 2)
  const tole = new THREE.MeshStandardMaterial({ color: '#4A707A', roughness: 0.85, map: fibre, bumpMap: fibre, bumpScale: 1.2, side: THREE.DoubleSide })
  const bord = new THREE.MeshStandardMaterial({ color: '#7E9A9C', roughness: 0.6, metalness: 0.2 })
  const noir = new THREE.MeshBasicMaterial({ color: '#04080A', side: THREE.DoubleSide })
  const buse = (x, yBouche, yLoin) => {
    const gr = new THREE.Group(), long = Math.abs(yLoin - yBouche) / 100, sens = Math.sign(yLoin - yBouche) // +1 : le tube descend
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, long, 28, 1, true), tole); tube.position.y = -sens * long / 2; gr.add(tube)
    const col = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.09, 8, 32), bord); col.rotation.x = Math.PI / 2; gr.add(col)
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bord); b.position.set(Math.cos(a) * 0.66, 0, Math.sin(a) * 0.66); b.position.y = -sens * 0.02; gr.add(b) }
    const bague = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.05, 6, 32), bord); bague.rotation.x = Math.PI / 2; bague.position.y = -sens * long * 0.55; gr.add(bague)
    const fond = new THREE.Mesh(new THREE.CircleGeometry(0.6, 28), noir); fond.rotation.x = Math.PI / 2; fond.position.y = -sens * 0.35; gr.add(fond) // le noir, juste dedans
    gr.position.set(X(x), Y(yBouche), Z_BUSE)
    gr.traverse((m) => { if (m.isMesh && m.material !== noir) m.castShadow = m.receiveShadow = true })
    return d.ajouter(gr)
  }
  d.n.buse_plafond = buse(BUSES.plafond.x, BUSES.plafond.y, -80)
  d.n.buse_sol = buse(BUSES.sol.x, BUSES.sol.y, 1140)

  // --- La rouille : une plaque rongée entre les deux conduits du haut, percée, qui coule un peu ---
  const rouille = new THREE.Group(), forme = new THREE.Shape(), trou = new THREE.Path()
  for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = 0.5 + Math.sin(i * 2.7) * 0.08 + Math.cos(i * 5.1) * 0.05; (i ? forme.lineTo.bind(forme) : forme.moveTo.bind(forme))(Math.cos(a) * r * 1.25, Math.sin(a) * r) }
  for (let i = 0; i <= 14; i++) { const a = -i / 14 * Math.PI * 2, r = 0.17 + Math.sin(i * 3.3) * 0.05; (i ? trou.lineTo.bind(trou) : trou.moveTo.bind(trou))(Math.cos(a) * r * 1.3, Math.sin(a) * r) }
  forme.holes.push(trou)
  rouille.add(new THREE.Mesh(new THREE.ShapeGeometry(forme), new THREE.MeshStandardMaterial({ color: '#9A5230', roughness: 1, map: fibre, emissive: '#6A2E12', emissiveIntensity: 0.45 })))
  const dedans = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), noir); dedans.scale.x = 1.3; dedans.position.z = -0.02; rouille.add(dedans)
  for (const [x, l] of [[-0.3, 0.5], [0.12, 0.75], [0.38, 0.4]]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.06, l), rouille.children[0].material); c.position.set(x, -0.35 - l / 2, 0.005); rouille.add(c) }
  rouille.position.set(X(FISSURE[0]), Y(FISSURE[1]), -1.45)
  d.n.rouille = d.ajouter(rouille)

  const { hemi } = d.lumieres
  hemi.color.set('#BFD8DE'); hemi.groundColor.set('#0B1418')
  return { orig }
}
