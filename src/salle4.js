import * as THREE from 'three'
import { plan, zone } from './scene.js'
import { diorama } from './trois.js'
import { decor4, REGLAGES } from './decor4.js'
import { charger, creerHeros, creerHomard, indices, tirer, touche, piste, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { particules } from './liquide.js'
import { chaqueImage, anime, pause, entree } from './temps.js'
import { etat } from './etat.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

const COUDE = 430, TROP_PLEIN = 312
// Fausses pistes : l'éponge sur la bonde (elle boit l'eau : jamais au-dessus de EPONGE_NIV, sous la bosse),
// le flacon de produit (la mousse rend la chaînette glissante, il faut rincer), la chaînette de la lampe.
const EPONGE_NIV = 482, EP_HAUT = [195, 145, 160, 85], EP_BAS = [712, 560, 160, 80]
const FLACON = [1295, 238], LAMPE = [205, 294] // le flacon debout sur le plan de travail ; la lampe vissée dessous
const INDICES = [
  [[H, "Sous l'évier, le tuyau fait une bosse. L'eau, c'est comme moi : elle ne monte pas une bosse sans raison."]],
  [[H, "L'eau se met au même niveau des deux côtés. Si l'évier est plus haut que la bosse, ça passe."]],
  [[H, "Ouvre le robinet jusqu'à ce que l'eau dépasse le haut de la bosse. Ensuite, tire la chaînette vers le haut."]]
]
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

  const jeu = { ouvert: false, occupe: false, parti: false, file: 0, tire: 0, plein: false, eponge: false, gonfle: 0, mousse: 0, verse: false, noir: false, ditMousse: 0 }

  // --- Le flacon de produit vaisselle, au bord de l'évier : on le renverse, et ça mousse ---
  const plastique = new THREE.MeshStandardMaterial({ color: '#8CC873', roughness: 0.35, emissive: '#2E4A22', emissiveIntensity: 0.4 })
  const flacon = new THREE.Group(), corps = new THREE.Group()
  const fut = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.85, 20), plastique); fut.position.y = 0.43
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.17, 0.2, 16), plastique); col.position.y = 0.95
  const bec = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.16, 12), new THREE.MeshStandardMaterial({ color: '#E9705C', roughness: 0.5 })); bec.position.y = 1.12
  const etiquette = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.232, 0.34, 20, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ color: '#F2EAD3', roughness: 0.8 })); etiquette.position.y = 0.42
  corps.add(fut, col, bec, etiquette); corps.position.x = -0.22 // il bascule autour de son coin bas gauche
  flacon.add(corps); flacon.scale.setScalar(0.95); flacon.position.copy(d.versMonde(FLACON[0] + 30, FLACON[1], 0.95))
  flacon.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); d.ajouter(flacon)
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
  chaqueImage((t, dt) => {
    const plafondEau = jeu.eponge ? EPONGE_NIV : TROP_PLEIN
    if (jeu.ouvert && niveau[1] > plafondEau) niveau[1] = Math.max(plafondEau, niveau[1] - 46 * dt)
    // L'éponge boit : l'eau redescend jusqu'à son niveau, et elle gonfle tant que le robinet coule.
    if (jeu.eponge && niveau[1] < EPONGE_NIV) niveau[1] = Math.min(EPONGE_NIV, niveau[1] + 40 * dt)
    if (jeu.eponge && jeu.ouvert) jeu.gonfle = Math.min(1, jeu.gonfle + dt * 0.25)
    if (jeu.eponge) n.eponge.scale.set(1 + jeu.gonfle * 0.18, 1 + jeu.gonfle * 0.3, 1)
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
    n.levier.rotation.z += ((jeu.ouvert ? -1.4 : 0) - n.levier.rotation.z) * 0.5
    n.bonde.position.y = n.bonde.userData.base.position.y + jeu.tire / 100
    homard.rot = jeu.parti ? Math.sin(t * 9) * 5 : 0
  })
  zone(touches, 'bosse', 'La bosse du tuyau', [1270, 375, 300, 180], () => parler([P, "Le tuyau remonte avant de redescendre. Tout en haut de la bosse, il n'y a que de l'air."]))
  // --- L'éponge : sur la bonde, elle a l'air de boucher. En vrai, elle boit tout. ---
  const ep = zone(touches, 'eponge', 'Une vieille éponge', EP_HAUT, () => eponge())
  const deplacer = (z, r, prof) => { z.dataset.r = r.join(','); z.dataset.z = prof }
  async function eponge() {
    if (jeu.parti || jeu.occupe || jeu.bougeEp) return
    jeu.bougeEp = true; sons.papier()
    const a = n.eponge.position.clone(), b = jeu.eponge ? n.eponge.userData.base.position.clone() : d.versMonde(EP_BAS[0] + 80, EP_BAS[1] + 42, 0.15)
    const r0 = n.eponge.rotation.z, s0 = n.eponge.scale.clone()
    await anime(0.9, (k) => { n.eponge.position.lerpVectors(a, b, k); n.eponge.position.y += Math.sin(k * Math.PI) * 0.7; n.eponge.rotation.z = r0 * (1 - k); if (jeu.eponge) n.eponge.scale.lerpVectors(s0, new THREE.Vector3(1, 1, 1), k) }, undefined, true)
    if (!jeu.eponge) {
      jeu.eponge = true; jeu.gonfle = 0; deplacer(ep, EP_BAS, 0.15); ep.dataset.nom = "L'éponge, sur la bonde"; ep.setAttribute('aria-label', "L'éponge, sur la bonde. La retirer"); sons.plouf()
      jeu.bougeEp = false
      if (!jeu.vuEp) { jeu.vuEp = 1; await parler([P, "Je pose l'éponge sur la bonde. Rien ne s'échappe : l'eau va monter deux fois plus vite !"]) }
    } else {
      jeu.eponge = false; jeu.gonfle = 0; n.eponge.scale.setScalar(1); deplacer(ep, EP_HAUT, -0.6); ep.dataset.nom = 'Une vieille éponge'; ep.setAttribute('aria-label', 'Une vieille éponge')
      jeu.bougeEp = false
      await parler([P, "Dehors, l'éponge ! Elle a bu la moitié de l'évier."])
    }
  }
  // --- Le flacon : du produit vaisselle, pour que l'eau « glisse » mieux. Elle mousse, surtout. ---
  const zFlacon = zone(touches, 'flacon', 'Un flacon de produit vaisselle', [FLACON[0] - 50, FLACON[1] - 135, 110, 140], async () => {
    if (jeu.parti || jeu.occupe) return
    if (jeu.verse) return parler([P, 'Vide. Il a tout donné.'])
    jeu.verse = true; jeu.occupe = true
    parler([P, "Du produit vaisselle ! Ça glisse. Si l'eau glisse mieux, elle passera la bosse toute seule."])
    await anime(0.6, (k) => { flacon.rotation.z = k * 1.75 }, undefined, true)
    sons.clapot(); bruitage('[glouglou… pfffshhh]')
    await anime(1.6, (k) => {
      for (let i = 0; i < 2; i++) pa.un({ x: FLACON[0] - 150 + (Math.random() - 0.5) * 10, y: FLACON[1] + 20, vy: 300, g: 900, vie: 0.7, r: 9, bas: niveau[1] + 6, c: '#BFE8A0' })
      jeu.mousse = Math.max(jeu.mousse, k)
    }, (x) => x, true)
    jeu.occupe = false
    await parler([P, 'Ça mousse ! Ça mousse… beaucoup.'], [H, "Bravo. Le chef va croire que l'évier prend un bain moussant."])
  })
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
    jeu.ouvert = oui; sons.vanne()
    if (oui) { sons.clapot(); bruitage("[l'eau coule]") } else if (niveau[1] <= COUDE - 15 && !jeu.dit) { jeu.dit = 1; parler([P, "L'eau est plus haute que la bosse, maintenant."]) }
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
    if (jeu.mousse > 0.15) {
      jeu.tire = 0; sons.cran(); bruitage('[la chaînette glisse]')
      return parler(jeu.ditMousse++ ? [P, 'Elle glisse encore. Trop de produit.'] : [P, 'La chaînette glisse ! Elle est pleine de produit, impossible de la tenir.'], ...(jeu.ditMousse === 1 ? [[H, "Avec quoi on rince, d'habitude ? Moi, je dis ça…"]] : []))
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
  return { aider, debut: () => parler([H, "Bienvenue dans l'évier. C'est comme l'aquarium, avec moins de gravier et plus de spaghettis."], [P, 'Et la mer ?'], [H, "Au bout du tuyau. Mais il fait une bosse, regarde. Sans élan, l'eau ne passe pas."]) }
}
