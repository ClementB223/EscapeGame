// Le chef de près : il se penche derrière l'aquarium et colle son visage à la vitre du fond pour regarder le poisson.
// C'est le dessin de son pantin, agrandi par outils/chef_pres.py, dans les mêmes unités (242 x 431) : on passe de l'un à l'autre sans saut.
import * as THREE from 'three'

const Z = -5.9 // juste derrière la vitre du fond
const PRES = [1070, 400, 6.2] // où finissent ses yeux (px du mur du fond) et sa taille
const YEUX = [121.3, 85], COU = [124, 100], S = 8
const sortie = (t) => 1 - (1 - t) ** 2

export async function creerVisage(d) {
  const charge = new THREE.TextureLoader()
  // Une découpe : son coin haut gauche en (x, y), accrochée à son pivot.
  const piece = async (nom, [x, y], [px, py], z, parent) => {
    const map = await charge.loadAsync(`/img/s1/chef_${nom}.webp`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
    const w = map.image.width / S, h = map.image.height / S, g = new THREE.Group()
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, fog: false }))
    m.userData.liseré = true // ni visé à la souris, ni mis en surbrillance
    m.position.set(x + w / 2 - px, -(y + h / 2 - py), 0)
    g.position.set(px - YEUX[0], -(py - YEUX[1]), z); g.add(m); parent.add(g); return g
  }
  const racine = new THREE.Group(), E = 0.15 // écart entre deux feuilles, en unités du pantin
  const tete = await piece('tete', [46, 0], COU, 0, racine) // derrière le col
  await piece('buste', [46, 0], YEUX, 4 * E, racine)
  await piece('bras_g', [0, 104.6], [64.5, 122], 8 * E, racine)
  const bras = await piece('bras_d', [166.1, 104], [182.5, 122], 8 * E, racine)
  // Les paupières : deux caches noirs sur les yeux du dessin.
  const encre = new THREE.MeshBasicMaterial({ color: '#13100F', fog: false }), cils = []
  for (const x of [113.2, 133.4]) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(15, 8), encre); c.userData.liseré = true; c.visible = false
    c.position.set(x - COU[0], -(85 - COU[1]), 2 * E); tete.add(c); cils.push(c)
  }
  // La buée de son souffle sur la vitre.
  const b = document.createElement('canvas'); b.width = b.height = 128
  { const g = b.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(226,240,240,.75)'); r.addColorStop(0.6, 'rgba(226,240,240,.35)'); r.addColorStop(1, 'rgba(226,240,240,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) }
  const buee = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(b), transparent: true, depthWrite: false, fog: false, opacity: 0 }))
  buee.userData.liseré = true; buee.position.set(0, -24, 24 * E); buee.renderOrder = 4; racine.add(buee)
  d.ajouter(racine); racine.visible = false

  const oeil = d.camera.position.clone(), p = new THREE.Vector3(), k = d.versMonde(1060, 540, 'fond').x - d.versMonde(960, 540, 'fond').x
  let de = null, av = 0, leve = 0, rx = 0, ry = 0, clin = 2
  return {
    la: () => !!de,
    // « depuis » : la place du pantin [x, y des pieds, taille] au moment où le gros plan prend le relais.
    // Il ne devient visible qu'une fois placé (dans vivre) : sinon, une image durant, il s'affiche à sa taille brute devant la caméra.
    entrer(depuis) { de = [depuis[0], depuis[1] - (431 - YEUX[1]) * depuis[2], depuis[2]]; av = 0 },
    arrive: () => av >= 1,
    vivre(t, dt, poisson, brasLeve, calme) {
      if (!de) return
      av = Math.min(1, av + dt / 1.5)
      const q = sortie(av), pas = av < 1 && !calme ? Math.abs(Math.sin(av * Math.PI * 3)) : 0 // trois derniers pas, lourds
      // Il regarde le poisson : il tourne et penche la tête.
      const vx = Math.max(-1, Math.min(1, (poisson.x - 1150) / 600)), vy = Math.max(-1, Math.min(1, (poisson.y - 400) / 320))
      rx += (vx - rx) * 0.22; ry += (vy - ry) * 0.22
      const [x, y, s] = PRES.map((v, i) => de[i] + (v - de[i]) * q)
      p.copy(d.versMonde(x + rx * 45 * q, y - pas * 22 * q + (calme ? 0 : Math.sin(t * 1.1) * 3), 'fond'))
      const a = (Z - p.z) / (oeil.z - p.z); racine.position.copy(p.lerp(oeil, a)); racine.scale.setScalar(s * k / 100 * (1 - a)); racine.visible = true
      racine.rotation.z = av < 1 && !calme ? Math.sin(av * Math.PI * 3) * 0.025 : 0
      tete.position.y = -(COU[1] - YEUX[1]) - (1.5 + ry * 2.5) * q; tete.position.x = COU[0] - YEUX[0] + rx * 4 * q
      tete.rotation.z = (-rx * 0.1 + (calme ? 0 : Math.sin(t * 0.7) * 0.015)) * q
      leve += (brasLeve - leve) * 0.35; bras.rotation.z = leve * 2.9
      if (t > clin + 0.17) clin = t + 1.8 + Math.random() * 3
      for (const c of cils) c.visible = t > clin
      buee.position.x = tete.position.x + rx * 3; buee.position.y = tete.position.y - 6
      buee.material.opacity = av < 1 ? 0 : calme ? 0.35 : 0.1 + 0.45 * Math.max(0, Math.sin(t * 1.9))
    }
  }
}
