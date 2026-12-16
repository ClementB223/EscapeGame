import * as THREE from 'three'
import { plan, zone } from './scene.js'
import { diorama } from './trois.js'
import { decor4, REGLAGES } from './decor4.js'
import { charger, creerHeros, creerHomard, indices, tirer, touche, piste, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { relief } from './relief.js'
import { particules } from './liquide.js'
import { chaqueImage, anime, pause, entree } from './temps.js'
import { etat } from './etat.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

const COUDE = 430, TROP_PLEIN = 312
// L'énigme : le robinet est pris dans le calcaire (le vinaigre le débloque), l'eau doit passer au-dessus
// de la bosse, et la chaînette, savonneuse, ne se tient qu'avec le gant de vaisselle.
// Fausses pistes : l'éponge sur la bonde (elle boit l'eau : jamais au-dessus de EPONGE_NIV, sous la bosse),
// les glaçons (l'eau monte d'un poil), la chaînette de la lampe.
const EPONGE_NIV = 482, EP_HAUT = [195, 145, 160, 85], EP_BAS = [712, 560, 160, 80], EP_COTE = [380, 572, 160, 80]
const FLACON = [1295, 238], LAMPE = [205, 294] // le vinaigre debout sur le plan de travail ; la lampe vissée dessous
const GANT = [1765, 318], GLACE = [1440, 236], PIVOT = [412, 171] // le gant pendu à un clou ; le bac à glaçons ; le levier
const INDICES = [
  [[H, "Ton robinet est tout blanc autour du levier. Du calcaire, gamin. Sur le plan de travail, il y a de quoi décaper."]],
  [[H, "Sous l'évier, le tuyau fait une bosse. L'eau se met au même niveau des deux côtés : remplis l'évier plus haut que la bosse."]],
  [[H, "La chaînette est pleine de savon. Il te faut quelque chose qui accroche. Regarde sous l'évier, du côté des bidons."]]
]
// Le gant de vaisselle, dessiné doigts vers la gauche : pendu au clou (tourné), puis sur la nageoire du poisson.
function dessinGant() {
  const c = document.createElement('canvas'); c.width = 400; c.height = 300
  const g = c.getContext('2d'); g.scale(2, 2); g.lineCap = g.lineJoin = 'round'
  const doigts = [[34, 18, 82, 40], [32, 14, 92, 64], [32, 18, 88, 88], [26, 32, 80, 110]] // y, x du bout, x de la base, y
  const forme = (bord) => {
    const e = bord ? 10 : 0
    g.lineWidth = 20 + e; for (const [, x0, x1, y] of doigts) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke() }
    g.lineWidth = 22 + e; g.beginPath(); g.moveTo(118, 34); g.lineTo(96, 12); g.stroke() // le pouce
    g.lineWidth = 2 + e; g.beginPath(); g.roundRect(72, 28, 84, 94, 22); g.fill(); g.stroke() // la paume
    g.beginPath(); g.moveTo(150, 34); g.lineTo(192, 22); g.lineTo(192, 128); g.lineTo(150, 116); g.closePath(); g.fill(); g.stroke() // le poignet évasé
  }
  g.strokeStyle = g.fillStyle = '#6E2436'; forme(true)
  g.strokeStyle = g.fillStyle = '#E7809A'; forme(false)
  g.strokeStyle = '#F7B8C8'; g.lineWidth = 5 // les reflets du caoutchouc
  for (const [, x0, x1, y] of doigts) { g.beginPath(); g.moveTo(x0 + 8, y - 5); g.lineTo(x1 - 10, y - 5); g.stroke() }
  g.beginPath(); g.moveTo(90, 44); g.lineTo(140, 44); g.stroke()
  g.strokeStyle = '#B8546C'; g.lineWidth = 3; for (const x of [166, 176, 186]) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x, 122); g.stroke() }
  return c
}
export async function salle4(finir) {
  await charger(4)

  // --- Décor : le dessin 2D de l'évier, en volume, au cadrage de l'aquarium (decor4.js) ---
  const d = await diorama(4, REGLAGES)
  await decor4(d)
  const n = d.n
  // Le chemin du siphon : un tracé SVG caché, qui sert à placer le tuyau 3D, l'eau dedans, et le poisson.
  const pEau = plan('conduite', 0, 1); pEau.style.visibility = 'hidden'
  pEau.innerHTML = '<svg viewBox="0 0 1920 1080" aria-hidden="true"><path d="M800 620V840A60 60 0 0 0 860 900H1270A60 60 0 0 0 1330 840V490A60 60 0 0 1 1390 430H1450A60 60 0 0 1 1510 490V1090"/></svg>'
  const chemin = pEau.querySelector('path'), long = chemin.getTotalLength()
  const points = Array.from({ length: 90 }, (_, i) => { const q = chemin.getPointAtLength(long * i / 89); return [q.x, q.y] })
  const flot = d.tube(points, 0.27, 0, '#2E6874'); flot.remplir(0) // l'eau qui y avance
  const niveau = [362, 505, 876, 114]
  const homard = creerHomard(3, 12, 1080, 622, 0.4)
  const source = { x: 0, y: 0, haut: 440, plafond: 520 }, b = bulles(5, source, 12); b.debit = 0
  const bornes = [480, 560, 900, 575]
  const heros = creerHeros(6, 12, bornes, [560, 565], b.souffler)
  const o = d.eau(niveau, -1.25, 1.05); o.centre = 600
  const pa = particules(8, 12)
  const touches = plan('touches', 0, 20)

  // L'évier est plein de mousse dès l'arrivée : le plongeur a eu la main lourde.
  const jeu = { ouvert: false, occupe: false, parti: false, file: 0, tire: 0, plein: false, eponge: false, ep: 'haut', gonfle: 0, mousse: 1, verse: false, noir: false, libre: false, gant: false, glisse: 0, bloque: 0, secoue: 0 }

  // --- Le flacon de vinaigre blanc, au bord de l'évier : il décape le calcaire du robinet ---
  const verre = new THREE.MeshStandardMaterial({ color: '#E4E0C6', roughness: 0.15, emissive: '#4A4630', emissiveIntensity: 0.3, transparent: true, opacity: 0.88 })
  const flacon = new THREE.Group(), corps = new THREE.Group()
  const fut = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.85, 20), verre); fut.position.y = 0.43
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.17, 0.2, 16), verre); col.position.y = 0.95
  const bec = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.16, 12), new THREE.MeshStandardMaterial({ color: '#E9705C', roughness: 0.5 })); bec.position.y = 1.12
  const ce = document.createElement('canvas'); ce.width = 256; ce.height = 110
  const ge = ce.getContext('2d'); ge.fillStyle = '#F2EAD3'; ge.fillRect(0, 0, 256, 110); ge.fillStyle = '#A93A28'; ge.textAlign = 'center'
  ge.font = '900 50px sans-serif'; ge.fillText('VINAIGRE', 128, 58); ge.font = '600 28px sans-serif'; ge.fillStyle = '#14110F'; ge.fillText('blanc', 128, 94)
  const texEt = new THREE.CanvasTexture(ce); texEt.colorSpace = THREE.SRGBColorSpace
  const etiquette = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.232, 0.34, 20, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ map: texEt, roughness: 0.8 })); etiquette.position.y = 0.42
  corps.add(fut, col, bec, etiquette); corps.position.x = -0.22 // il bascule autour de son coin bas gauche
  const flaconPos = d.versMonde(FLACON[0] + 30, FLACON[1], 0.95)
  flacon.add(corps); flacon.scale.setScalar(0.95); flacon.position.copy(flaconPos)
  flacon.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); d.ajouter(flacon)
  // Le calcaire : une croûte blanche autour du levier du robinet.
  const craie = new THREE.MeshStandardMaterial({ color: '#EDEBE0', roughness: 1, emissive: '#5A5A52', emissiveIntensity: 0.3 })
  const tartre = [[-30, -6, 1], [-22, 20, 0.8], [0, 30, 1.1], [24, 22, 0.9], [32, -2, 0.8], [18, -26, 0.7], [-8, -30, 0.9], [-58, 6, 0.7], [-84, 2, 0.6], [44, 50, 0.8], [60, 80, 0.6]].map(([dx, dy, k], i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), craie)
    m.position.copy(d.versMonde(PIVOT[0] + dx, PIVOT[1] + dy, -0.38)); m.rotation.set(i, i * 2, i * 3)
    const s = new THREE.Vector3(0.17, 0.12, 0.08).multiplyScalar(k); m.scale.copy(s); m.userData.s = s
    m.castShadow = true; return d.ajouter(m)
  })
  // --- Le gant de vaisselle, pendu à un clou sous l'évier ---
  const toile = dessinGant(), texGant = new THREE.CanvasTexture(toile); texGant.colorSpace = THREE.SRGBColorSpace
  const gant = new THREE.Group(), gantForme = relief(texGant, 100, 75, { pas: 3, rayon: 14, haut: 16, epaisseur: 0.18, couches: 4, tranche: '#9A4458' })
  gantForme.rotation.z = Math.PI / 2; gantForme.position.y = -0.5; gant.add(gantForme) // doigts vers le bas, le poignet au clou
  const gantPos = d.versMonde(GANT[0], GANT[1], -1.05); gant.position.copy(gantPos); d.ajouter(gant)
  const clou = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 8), fer0()); clou.rotation.x = Math.PI / 2; clou.position.copy(d.versMonde(GANT[0], GANT[1] - 4, -1.0)); d.ajouter(clou)
  function fer0() { return new THREE.MeshStandardMaterial({ color: '#8E9896', metalness: 0.6, roughness: 0.4 }) }
  // --- Le bac à glaçons, sur le plan de travail ---
  const glace = new THREE.MeshStandardMaterial({ color: '#DDF2F8', roughness: 0.08, emissive: '#6FA3B2', emissiveIntensity: 0.35, transparent: true, opacity: 0.85 })
  const bac = new THREE.Group(), cuve = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.5), new THREE.MeshStandardMaterial({ color: '#7FC4D6', roughness: 0.3, transparent: true, opacity: 0.8 }))
  cuve.position.set(0.65, 0.07, 0); bac.add(cuve) // le bac bascule autour de son bord gauche
  const glacons = Array.from({ length: 6 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.15, 0.17), glace); m.position.set(0.17 + (i % 3) * 0.48, 0.2, i < 3 ? -0.11 : 0.11); m.rotation.y = i * 0.3
    m.castShadow = true; bac.add(m); return { m, x: 0, z: 0, fonte: 1, ph: i * 1.3, flotte: false }
  })
  bac.position.copy(d.versMonde(GLACE[0], GLACE[1], 0.8)); d.ajouter(bac)
  // La mousse : des boules blanches qui flottent sur l'eau, autour de la bonde.
  const savon = new THREE.MeshStandardMaterial({ color: '#F6F3EA', roughness: 0.55, emissive: '#B9C8C4', emissiveIntensity: 0.35 })
  const boule = new THREE.IcosahedronGeometry(1, 1)
  const mousse = Array.from({ length: 22 }, (_, i) => {
    const m = new THREE.Mesh(boule, savon); m.scale.setScalar(0.0001)
    return { m: d.ajouter(m), x: 640 + Math.random() * 560, z: -1 + Math.random() * 1.9, r: 0.16 + Math.random() * 0.2, ph: i * 1.7 }
  })
  // --- La lampe du placard, sous l'évier, et sa chaînette (qui ressemble beaucoup à celle de la bonde) ---
  const fer = new THREE.MeshStandardMaterial({ color: '#B8C2C0', metalness: 0.5, roughness: 0.35 })
  const lampe = new THREE.Group()
  const douille = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 12), new THREE.MeshStandardMaterial({ color: '#3A4446', roughness: 0.6 })); douille.position.y = -0.08
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshStandardMaterial({ color: '#FFF4D8', emissive: '#FFD88A', emissiveIntensity: 1.2, roughness: 0.3 })); ampoule.position.y = -0.27
  lampe.add(douille, ampoule)
  const maillons = new THREE.Group()
  for (let i = 0; i < 15; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.011, 6, 10), fer); m.position.set(0.13, -0.08 - i * 0.075, 0); m.rotation.y = i % 2 ? Math.PI / 2 : 0; maillons.add(m) }
  const perle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: '#E9705C', roughness: 0.5 })); perle.position.set(0.13, -1.22, 0); maillons.add(perle)
  lampe.add(maillons); lampe.scale.setScalar(1.3); lampe.position.copy(d.versMonde(LAMPE[0], LAMPE[1], 0.85)); maillons.userData.y = maillons.position.y
  lampe.traverse((m) => { if (m.isMesh) m.castShadow = true }); d.ajouter(lampe)
  const ampouleLueur = d.lueur('#FFD88A', 2.5, 3); ampouleLueur.placer(LAMPE[0], LAMPE[1] + 45, 1.1)
  const lum = d.lumieres, jour = { hemi: lum.hemi.intensity, lampe: lum.lampe.intensity }

  // Longueur d'eau dans le tuyau quand elle s'arrête dans la montée, à la hauteur y.
  const jusque = (y) => 754 + (900 - y)
  const epCote = d.versMonde(EP_COTE[0] + 80, EP_COTE[1] + 40, 0.15) // l'éponge repoussée dans le coin de l'évier
  chaqueImage((t, dt) => {
    const plafondEau = jeu.eponge ? EPONGE_NIV : TROP_PLEIN
    if (jeu.ouvert && niveau[1] > plafondEau) niveau[1] = Math.max(plafondEau, niveau[1] - 46 * dt)
    // L'éponge boit : l'eau redescend jusqu'à son niveau, et elle gonfle tant que le robinet coule.
    if (jeu.eponge && niveau[1] < EPONGE_NIV) niveau[1] = Math.min(EPONGE_NIV, niveau[1] + 40 * dt)
    if (jeu.eponge && jeu.ouvert) jeu.gonfle = Math.min(1, jeu.gonfle + dt * 0.25)
    if (!jeu.bougeEp) n.eponge.scale.set(1 + jeu.gonfle * 0.18, 1 + jeu.gonfle * 0.3, 1)
    if (jeu.ep === 'cote' && !jeu.bougeEp) { n.eponge.position.copy(epCote); n.eponge.position.y += Math.sin(t * 1.3) * 0.015; n.eponge.rotation.z = 0.08 + Math.sin(t * 0.9) * 0.03 }
    // Les glaçons flottent, tanguent, et fondent doucement.
    for (const c of glacons) {
      if (!c.flotte) continue
      c.fonte = Math.max(0, c.fonte - dt / 35)
      c.m.position.copy(d.versMonde(c.x + Math.sin(t * 0.7 + c.ph) * 8, niveau[1] - 5 + Math.sin(t * 2 + c.ph) * 2, c.z))
      c.m.rotation.set(Math.sin(t + c.ph) * 0.2, c.ph + t * 0.1, Math.sin(t * 1.3 + c.ph) * 0.15); c.m.scale.setScalar(Math.max(0.0001, c.fonte))
    }
    if (jeu.eponge && jeu.ouvert && niveau[1] >= EPONGE_NIV - 1 && !jeu.ditEponge && !jeu.occupe) {
      jeu.ditEponge = 1; parler([P, "L'eau ne monte plus ! Elle coule, et elle disparaît."], [H, "C'est une éponge, gamin. Ça éponge. C'est écrit dans le nom."])
    }
    // La mousse : l'eau du robinet la rince ; sans eau, elle retombe toute seule, très lentement.
    jeu.mousse = Math.max(0, jeu.mousse - dt * (jeu.ouvert ? 0.13 : 0.008))
    for (const b of mousse) {
      const k = jeu.mousse * (1 - Math.abs(b.x - 860) / 700)
      if (k < 0.02) { b.m.scale.setScalar(0.0001); continue }
      b.m.position.copy(d.versMonde(b.x + Math.sin(t * 0.6 + b.ph) * 10, niveau[1] - 6, b.z)); b.m.scale.set(b.r * k * 1.3, b.r * k, b.r * k * (1 + 0.08 * Math.sin(t * 2 + b.ph)))
    }
    maillons.position.y = maillons.userData.y - (jeu.tireLampe || 0) / 100
    niveau[3] = 619 - niveau[1]; source.plafond = niveau[1] + 15; bornes[1] = Math.min(575, niveau[1] + 70)
    if (jeu.ouvert) {
      for (let i = 0; i < 4; i++) pa.un({ x: 600 + (Math.random() - 0.5) * 16, y: 335 + i * 22, vy: 620, g: 900, vie: 0.8, r: 12, bas: niveau[1] + 10, c: i % 2 ? '#EADFCB' : '#3B7480' })
      o.agite = Math.min(1, o.agite + 0.12)
      if (niveau[1] === TROP_PLEIN && !jeu.plein) { jeu.plein = true; bruitage('[le trop-plein glougloute]') }
    }
    flot.remplir(jeu.file / long)
    n.levier.rotation.z += ((jeu.ouvert ? -1.4 : jeu.secoue) - n.levier.rotation.z) * 0.5
    n.bonde.position.y = n.bonde.userData.base.position.y + jeu.tire / 100
    homard.rot = jeu.parti ? Math.sin(t * 9) * 5 : 0
  })
  zone(touches, 'bosse', 'La bosse du tuyau', [1270, 375, 300, 180], () => parler([P, "Le tuyau remonte avant de redescendre. Tout en haut de la bosse, il n'y a que de l'air."]))
  // --- L'éponge : sur la bonde, elle a l'air de boucher. En vrai, elle boit tout. Une fois dans l'évier, elle y reste. ---
  const ep = zone(touches, 'eponge', 'Une vieille éponge', EP_HAUT, () => eponge())
  const deplacer = (z, r, prof) => { z.dataset.r = r.join(','); z.dataset.z = prof }
  const epBonde = d.versMonde(EP_BAS[0] + 80, EP_BAS[1] + 42, 0.15)
  const ecraser = (sx, sy) => n.eponge.scale.set((1 + jeu.gonfle * 0.18) * sx, (1 + jeu.gonfle * 0.3) * sy, 1)
  const rebond = (k, f = 1) => ecraser(1 + 0.18 * f * Math.sin(k * Math.PI), 1 - 0.28 * f * Math.sin(k * Math.PI))
  async function eponge() {
    if (jeu.parti || jeu.occupe || jeu.bougeEp) return
    jeu.bougeEp = true
    const e = n.eponge, a = e.position.clone(), r0 = e.rotation.z
    if (jeu.ep === 'haut') {
      // Elle se tasse, saute du plan de travail en tournoyant, plonge, puis coule en se dandinant jusqu'à la bonde.
      await anime(0.22, (k) => rebond(k), undefined, true)
      const surface = d.versMonde(EP_BAS[0] + 80, niveau[1] - 10, 0.15)
      await anime(0.7, (k) => {
        e.position.lerpVectors(a, surface, k); e.position.y += Math.sin(k * Math.PI) * 0.9
        e.rotation.z = r0 + k * Math.PI * 2; ecraser(1 - 0.1 * Math.sin(k * Math.PI), 1 + 0.15 * Math.sin(k * Math.PI))
      }, undefined, true)
      sons.plouf(); bruitage('[splotch]'); pa.gerbe(EP_BAS[0] + 80, niveau[1], 14, 380); b.eclater(EP_BAS[0] + 80, niveau[1] + 30, 10); o.agite = 1
      const s0 = e.position.clone()
      await anime(1.1, (k) => {
        e.position.lerpVectors(s0, epBonde, k); e.position.x += Math.sin(k * Math.PI * 3) * 0.12 * (1 - k)
        e.rotation.z = Math.sin(k * Math.PI * 3) * 0.25 * (1 - k)
        if (Math.random() < 0.25) b.souffler(EP_BAS[0] + 60 + Math.random() * 40, EP_BAS[1] + 30)
      }, (x) => 1 - (1 - x) * (1 - x), true)
      sons.clapot(); await anime(0.3, (k) => rebond(k), undefined, true)
      jeu.ep = 'bonde'; jeu.eponge = true
    } else if (jeu.ep === 'bonde') {
      // Elle se décolle de la bonde, recrache des bulles, et roule jusqu'au coin de l'évier. Elle y reste.
      await anime(0.25, (k) => { e.position.y = epBonde.y + 0.12 * Math.sin(k * Math.PI / 2); ecraser(1 - 0.15 * k, 1 + 0.1 * k) }, undefined, true)
      b.eclater(EP_BAS[0] + 80, EP_BAS[1] + 30, 12); sons.bulle()
      const s0 = e.position.clone()
      await anime(1, (k) => {
        e.position.lerpVectors(s0, epCote, k); e.position.y += Math.abs(Math.sin(k * Math.PI * 2)) * 0.12 * (1 - k)
        e.rotation.z = Math.sin(k * Math.PI * 2) * 0.3 * (1 - k) + 0.08 * k; ecraser(1, 1)
      }, (x) => 1 - (1 - x) ** 3, true)
      sons.clapot(); await anime(0.25, (k) => rebond(k, 0.7), undefined, true)
      jeu.ep = 'cote'; jeu.eponge = false
    } else {
      // Du coin de l'évier, retour sur la bonde.
      const s0 = e.position.clone()
      await anime(0.9, (k) => { e.position.lerpVectors(s0, epBonde, k); e.position.y += Math.sin(k * Math.PI) * 0.25; e.rotation.z = 0.08 * (1 - k) }, undefined, true)
      sons.clapot(); await anime(0.25, (k) => rebond(k, 0.7), undefined, true)
      jeu.ep = 'bonde'; jeu.eponge = true
    }
    const [r, nom] = jeu.ep === 'bonde' ? [EP_BAS, "L'éponge, sur la bonde. La pousser dans le coin"] : [EP_COTE, "L'éponge, dans le coin de l'évier. La remettre sur la bonde"]
    deplacer(ep, r, 0.15); ep.dataset.nom = "L'éponge"; ep.setAttribute('aria-label', nom)
    jeu.bougeEp = false
    if (jeu.ep === 'bonde' && !jeu.vuEp) { jeu.vuEp = 1; await parler([P, "Je pose l'éponge sur la bonde. Rien ne s'échappe : l'eau va monter deux fois plus vite !"]) }
    if (jeu.ep === 'cote' && !jeu.vuCote) { jeu.vuCote = 1; await parler([P, "Hop, dans le coin, l'éponge ! Elle a bu la moitié de l'évier, la gourmande."]) }
  }
  // --- Le vinaigre : on le verse sur le levier, le calcaire grésille et fond. ---
  const zFlacon = zone(touches, 'flacon', 'Un flacon de vinaigre blanc', [FLACON[0] - 50, FLACON[1] - 135, 110, 140], async () => {
    if (jeu.parti || jeu.occupe) return
    if (jeu.verse) return parler([P, 'Vide. Le robinet a tout bu.'])
    jeu.verse = true; jeu.occupe = true
    parler([P, "Du vinaigre blanc ! Le chef dit que ça décape tout. Même les casseroles qu'il a brûlées."])
    const vers = d.versMonde(610, 130, 0.95)
    await anime(0.9, (k) => { flacon.position.lerpVectors(flaconPos, vers, k); flacon.position.y += Math.sin(k * Math.PI) * 0.8; flacon.rotation.z = k * 0.3 }, undefined, true)
    await anime(0.45, (k) => { flacon.rotation.z = 0.3 + k * 1.45 }, undefined, true)
    sons.clapot(); bruitage('[glouglou]')
    await anime(1.2, () => { for (let i = 0; i < 2; i++) pa.un({ x: 430 + (Math.random() - 0.5) * 8, y: 150, vx: -20, vy: 120, g: 700, vie: 0.5, r: 7, bas: 330, c: '#F3EDC8' }) }, (x) => x, true)
    bruitage('[pschhhhh…]'); sons.bulle(); setTimeout(() => sons.bulle(1.3), 250); setTimeout(() => sons.bulle(0.8), 600)
    const retour = anime(0.9, (k) => { flacon.position.lerpVectors(vers, flaconPos, k); flacon.position.y += Math.sin(k * Math.PI) * 0.5; flacon.rotation.z = 1.75 * (1 - k) }, undefined, true)
    await anime(1.6, (k) => {
      for (const m of tartre) m.scale.copy(m.userData.s).multiplyScalar(Math.max(0.0001, 1 - k))
      if (Math.random() < 0.6) pa.un({ x: PIVOT[0] + (Math.random() - 0.5) * 120, y: PIVOT[1] + (Math.random() - 0.3) * 70, vx: (Math.random() - 0.5) * 40, vy: -90, g: -30, vie: 0.7, r: 3 + Math.random() * 5, c: '#FFFFFF' })
    }, (x) => x, true)
    await retour
    for (const m of tartre) m.visible = false
    jeu.libre = true; jeu.occupe = false
    await parler([P, 'Ça grésille… La croûte fond !'], [H, 'Le vinaigre, ça décape tout. Même ma dignité.'])
  })
  // --- Le gant : le poisson l'enfile sur sa nageoire. La chaînette savonneuse ne lui échappe plus. ---
  const zGant = zone(touches, 'gant', 'Un gant de vaisselle, pendu à un clou', [GANT[0] - 55, GANT[1] - 5, 110, 140], async () => {
    if (jeu.parti || jeu.occupe || jeu.gant) return
    jeu.gant = true; jeu.occupe = true; zGant.hidden = true; sons.tinte()
    const dit = parler([P, "Un gant de vaisselle ! Cinq doigts. J'en ai zéro, mais ça accroche."])
    const a = gant.position.clone()
    await anime(1, (k) => {
      const v = d.versMonde(heros.x + 20, heros.y + 10, 0.3)
      gant.position.lerpVectors(a, v, k); gant.position.y += Math.sin(k * Math.PI) * 1.2
      gant.rotation.z = k * Math.PI * 3; gant.scale.setScalar(1 - 0.6 * k)
    }, (x) => x * x * (3 - 2 * x), true)
    gant.visible = false; sons.bouchon(); bruitage('[shlop]')
    heros.pantin.ajouter?.('gant', toile.toDataURL(), [110, 48, 76, 57], 46, 'nageoire')
    jeu.occupe = false; await dit
  })
  zGant.dataset.z = -1.05
  // --- Les glaçons : « ça va faire monter l'eau ». D'un poil. Puis ils fondent. ---
  const zGlace = zone(touches, 'glacons', 'Un bac à glaçons', [GLACE[0] - 10, GLACE[1] - 50, 150, 70], async () => {
    if (jeu.parti || jeu.occupe) return
    if (jeu.glace) return parler([P, "Le bac à glaçons est vide. Et l'évier n'a presque pas bougé."])
    jeu.glace = true; jeu.occupe = true
    parler([P, "Des glaçons ! Si j'en mets plein dans l'évier, l'eau montera jusqu'à la bosse."])
    await anime(0.5, (k) => { bac.rotation.z = k * 0.9 }, undefined, true)
    const departs = glacons.map((c) => { const p = new THREE.Vector3(); c.m.getWorldPosition(p); bac.remove(c.m); d.ajouter(c.m); c.m.position.copy(p); return p })
    glacons.forEach((c, i) => { c.x = 960 + i * 48 + Math.random() * 20; c.z = -0.6 + Math.random() * 1.2 })
    await anime(0.9, (k) => glacons.forEach((c, i) => {
      const kk = Math.min(1, Math.max(0, k * 1.6 - i * 0.12))
      c.m.position.lerpVectors(departs[i], d.versMonde(c.x, niveau[1] - 5, c.z), kk); c.m.position.y += Math.sin(kk * Math.PI) * 0.6; c.m.rotation.x = kk * 4
    }), undefined, true)
    for (const c of glacons) { c.flotte = true; pa.gerbe(c.x, niveau[1], 5, 250) }
    sons.plouf(); bruitage('[plic ploc plouf]'); o.agite = 1
    if (!jeu.eponge) niveau[1] = Math.max(TROP_PLEIN, niveau[1] - 6)
    await anime(0.5, (k) => { bac.rotation.z = 0.9 * (1 - k) }, undefined, true)
    jeu.occupe = false
    await parler([P, "… Elle a monté d'un millimètre. Peut-être deux."], [H, "Bravo, gamin. T'as fait un cocktail."])
  })
  zGlace.dataset.z = 0.8
  zFlacon.dataset.z = 0.95
  // --- La chaînette de la lampe : on tire, la lumière s'éteint. On retire, elle se rallume. ---
  const zLampe = zone(touches, 'lampe', 'Une chaînette, sous l\'évier. Tirer vers le bas', [LAMPE[0] - 30, LAMPE[1] - 10, 100, 220])
  zLampe.dataset.nom = 'Une chaînette'; zLampe.dataset.z = 0.85
  tirer(zLampe, 1, (v) => { jeu.tireLampe = v * 0.4 }, () => {
    jeu.tireLampe = 0; jeu.noir = !jeu.noir; sons.tinte(); bruitage('[clic]')
    lum.hemi.intensity = jour.hemi * (jeu.noir ? 0.3 : 1); lum.lampe.intensity = jour.lampe * (jeu.noir ? 0.3 : 1)
    ampoule.material.emissiveIntensity = jeu.noir ? 0 : 1.2; ampouleLueur.intensity = jeu.noir ? 0 : 2.5
    if (jeu.noir && !jeu.vuLampe) { jeu.vuLampe = 1; parler([P, "Une deuxième chaînette ! C'est peut-être celle-là, la bonne…"], [P, "… Ah. C'était la lumière du placard."], [H, 'Rallume. Je ne vois plus mes pinces, et elles sont grosses.']) }
  }, () => parler([P, 'Une chaînette, sous l\'évier. Il faut tirer vers le bas.']))
  zone(touches, 'homard', 'Le homard', [930, 440, 290, 180], () => document.querySelector('#b-aide').click())
  piste(touches, 'tropplein', 'Un petit trou en haut de l\'évier', [1190, 250, 85, 80], () => parler(
    [P, "Un petit trou, en haut de l'évier. Une sortie secrète ?"],
    [P, "Le trop-plein. Il se jette dans le même tuyau, juste après la bonde. Et je n'y passe même pas la tête."]
  ), [P, "Le trop-plein. Trop petit, et il mène au même endroit."])
  piste(touches, 'bidon', 'Les bidons de produit', [1600, 630, 250, 370], () => parler(
    [P, "Du produit vaisselle ! Ça glisse, ça mousse. Ça pousserait l'eau dans le tuyau ?"],
    [H, "Ça pique les yeux, surtout. Et pour dévisser un bouchon, il faut des doigts. Montre-moi tes doigts."]
  ), [P, 'Les bidons. Pas de doigts, pas de bouchon.'])
  piste(touches, 'seau', 'Un seau', [140, 720, 440, 310], () => parler(
    [P, "Un seau ! Si je saute dedans, on m'emportera dehors ?"],
    [H, "On t'emportera en cuisine. Le seau, c'est l'aquarium des gens pressés."]
  ), [P, 'Le seau. Un aquarium, en plus moche.'])
  const zRob = zone(touches, 'robinet', "Le robinet. Maintenir pour faire couler l'eau", [235, 20, 410, 310])
  zRob.dataset.nom = 'Le robinet'
  touches.append(ep) // l'éponge passe devant le robinet
  for (const [id, z] of [['eponge', -0.6], ['homard', -0.84], ['tropplein', -1.25], ['bidon', 'fond'], ['seau', 'fond'], ['robinet', -0.6]]) document.querySelector('#z-' + id).dataset.z = z
  const couler = (oui) => {
    if (jeu.parti || jeu.ouvert === oui) return
    if (oui && !jeu.libre) return coince()
    jeu.ouvert = oui; sons.vanne()
    if (oui) { sons.clapot(); bruitage("[l'eau coule]") } else if (niveau[1] <= COUDE - 15 && !jeu.dit) { jeu.dit = 1; parler([P, "L'eau est plus haute que la bosse, maintenant."]) }
  }
  // Le levier, pris dans le calcaire : il tressaute, et ne s'ouvre pas.
  async function coince() {
    if (jeu.secouant) return
    jeu.secouant = true; sons.cran(); bruitage('[clonk]')
    await anime(0.5, (k) => { jeu.secoue = -0.1 * Math.sin(k * Math.PI * 4) * (1 - k) })
    jeu.secoue = 0; jeu.secouant = false
    if (jeu.occupe) return
    if (!jeu.bloque++) parler([P, 'Coincé ! Le levier ne bouge pas.'], [P, "Tout autour, c'est blanc et dur. Une croûte de calcaire."])
    else parler([P, 'Toujours coincé. Cette croûte blanche…'])
  }
  const simple = () => etat.reglages.simple
  zRob.addEventListener('pointerdown', (e) => { if (simple() || e.button) return; zRob.setPointerCapture(e.pointerId); couler(true) })
  for (const ev of ['pointerup', 'pointercancel', 'blur']) zRob.addEventListener(ev, () => { if (!simple()) couler(false) })
  zRob.addEventListener('keydown', (e) => { if (!touche(e)) return; e.preventDefault(); if (!e.repeat) couler(simple() ? !jeu.ouvert : true) })
  zRob.addEventListener('keyup', (e) => { if (touche(e)) { e.preventDefault(); if (!simple()) couler(false) } })
  zRob.addEventListener('click', (e) => { if (simple() || e.detail === 0) couler(!jeu.ouvert) })

  const zBonde = zone(touches, 'bonde', 'La chaînette de la bonde. Tirer vers le haut', [735, 275, 130, 130])
  zBonde.dataset.nom = 'La chaînette'
  tirer(zBonde, -1, (d) => { if (!jeu.occupe) jeu.tire = d }, vider, () => parler([P, 'Il faut tirer dessus, vers le haut. Avec des nageoires. Facile.']))

  async function vider() {
    if (jeu.occupe || jeu.parti) return
    if (jeu.eponge) { jeu.tire = 0; sons.cran(); return parler([P, "La bonde ne se soulève pas : l'éponge est assise dessus."]) }
    if (!jeu.gant) { // la chaînette est savonneuse : sans quelque chose qui accroche, elle file entre les nageoires
      jeu.tire = 0; sons.cran(); bruitage('[la chaînette glisse]')
      if (!jeu.glisse++) return parler([P, 'La chaînette glisse ! Pleine de savon, impossible de la tenir.'], [H, 'Des nageoires savonneuses sur une chaînette savonneuse. Il te faudrait quelque chose qui accroche.'])
      if (jeu.mousse < 0.15 && !jeu.ditRince) { jeu.ditRince = 1; return parler([P, 'Même rincée, elle glisse. Le savon est incrusté dans les maillons.']) }
      return parler([P, 'Elle glisse encore. Il me faut quelque chose qui accroche.'])
    }
    const clavier = zBonde.matches(':focus-visible')
    jeu.occupe = true; jeu.ouvert = false; jeu.tire = 95; sons.bouchon(); bruitage('[POP]')
    if (niveau[1] > COUDE - 15) {
      const de = jeu.file, a = jusque(Math.max(niveau[1], COUDE + 70))
      await anime(1.3, (k) => { jeu.file = Math.max(de, a * k) })
      sons.clapot(); await pause(0.4)
      await anime(0.3, (k) => { jeu.tire = 95 * (1 - k) }); sons.cran()
      jeu.occupe = false
      return parler([P, "L'eau monte dans le tuyau, et elle s'arrête avant la bosse."], [P, "Pile à la même hauteur que dans l'évier."])
    }
    jeu.parti = true; zBonde.hidden = zRob.hidden = true
    Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    const de = jeu.file
    await anime(1.6, (k) => { jeu.file = de + (long - de) * k }, (t) => t)
    sons.grosseBulle(); bruitage('[GLOUGLOUGLOU]')
    const d = parler([P, 'Ça aspire !'], [H, "Ça s'appelle un siphon. Pars devant. Je te suis. Enfin, je réfléchis."])
    if (clavier) document.querySelector('#suite').focus()
    await d
    const { x, y } = heros
    await anime(0.5, (k) => { heros.x = x + (800 - x) * k; heros.y = y + (520 - y) * k; heros.rot = 85 * k })
    heros.pantin.prof(0.3) // dans le tuyau : devant l'eau du tube (rayon 0,27), derrière le contour peint (0,34)
    sons.plouf()
    await anime(1.9, (k) => {
      const l = k * long, p = chemin.getPointAtLength(l), q = chemin.getPointAtLength(Math.min(long, l + 12))
      heros.x = p.x; heros.y = p.y; if (l < long - 12) heros.rot = Math.atan2(q.y - p.y, q.x - p.x) * 57.3
      niveau[1] = Math.min(600, niveau[1] + 7)
    }, entree)
    finir()
  }
  const aider = () => indices('s4', INDICES)
  return { aider, debut: () => parler([H, "Bienvenue dans l'évier. C'est comme l'aquarium, avec moins de gravier et plus de spaghettis."], [P, 'Et la mer ?'], [H, "Au bout du tuyau. Mais il fait une bosse, regarde. Sans élan, l'eau ne passe pas."], [P, "Et pourquoi c'est plein de mousse ?"], [H, 'Le plongeur a eu la main lourde sur le produit. Comme toujours.']) }
}
