import * as THREE from 'three'
import { plan, zone } from './scene.js'
import { diorama } from './trois.js'
import { charger, creerHeros, indices, HOMARD as H, VOUS as P } from './monde.js'
import { chaqueImage, anime, pause, entree } from './temps.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

const X0 = 420, Y0 = 540
const CONDUITS = {
  haut: { nom: 'Le conduit du haut', x: 1050, y: 230, bout: 1600, echo: 'hache', bruit: '[écho haché : tac-tac-tac]', choc: 'Une grille. Je ne passe pas.' },
  milieu: { nom: 'Le conduit du milieu', x: 1120, y: 540, bout: 1500, echo: 'sec', bruit: '[écho net : TOC]', choc: 'Un mur. Mon nez confirme.' },
  bas: { nom: 'Le conduit du bas', x: 1050, y: 860, bout: 1920, echo: null, bruit: "[pas d'écho, une houle lente]" }
}
const INDICES = [
  [[H, "Ma voix porte loin, dans les tuyaux. Un poisson n'a pas besoin d'y voir. Envoie une onde et regarde ce qui revient."]],
  [[H, 'Un mur renvoie tout. Une grille renvoie des morceaux. La mer, elle, ne renvoie rien. Elle respire.']],
  [[H, 'Celui du bas, gamin. La houle vient de là.']]
]
export async function salle5(finir) {
  await charger(5)
  // --- Décor : les trois conduits modélisés dans Blender (outils/blender/salle5.py), dans le noir ---
  const d = await diorama(5, {
    camera: { position: [-2.6, 1.3, 14], cible: [0.6, 0, -1], fov: 46 },
    fond: { z: -2.4, k: 1, x: 0, y: 0 }, piece: {}
  })
  const { hemi, lampe, chaude } = d.lumieres
  lampe.intensity = 0; chaude.intensity = 0
  const heros = creerHeros(3, 8, [330, 380, 620, 720], [X0, Y0])
  // La seule lumière : une lueur autour du poisson. Et un souffle bleuté à la bouche de chaque conduit.
  const lueur = d.lueur('#D8EEEE', 26, 7)
  const bouches = Object.values(CONDUITS).map((c) => { const l = d.lueur('#4B9AA9', 0, 6); l.placer(c.x + 60, c.y, -0.2); return l })
  const ondes = [], sonde = {}
  const touches = plan('touches', 0, 20)
  let occupe = false, parti = false, jour = 0
  const COULEURS = { houle: '#4B9AA9', retour: '#E9705C', onde: '#EADFCB' }
  // Une onde : un, deux ou trois arcs, et une petite lumière qui voyage avec eux.
  const dessinerOnde = (o) => {
    const g = new THREE.Group(), coul = new THREE.Color(o.genre === 'houle' ? COULEURS.houle : o.retour ? COULEURS.retour : COULEURS.onde)
    const n = { hache: 1, houle: 3 }[o.genre] || 2, ep = ({ sec: 16, houle: 9 }[o.genre] || 7) * 0.006
    for (let j = 0; j < n; j++) g.add(new THREE.Mesh(new THREE.TorusGeometry((92 - j * 24) * 0.01, ep, 6, 24, 1.5), new THREE.MeshBasicMaterial({ color: coul })))
    const l = new THREE.PointLight(coul, 8, 5, 1.6); g.add(l)
    return d.ajouter(g)
  }
  chaqueImage((t, dt) => {
    // Avancer les ondes : du poisson vers le bout du conduit, ou l'inverse pour l'écho.
    for (let i = ondes.length - 1; i >= 0; i--) {
      const o = ondes[i]; o.t += dt
      if (o.t >= o.duree) { ondes.splice(i, 1); o.g?.removeFromParent(); o.fin(); continue }
      const k = Math.max(0, o.t / o.duree), a = Math.hypot(o.c.x - X0, o.c.y - Y0), tot = a + o.c.bout - o.c.x, dd = (o.retour ? 1 - k : k) * tot
      if (dd < a) { o.x = X0 + (o.c.x - X0) * dd / a; o.y = Y0 + (o.c.y - Y0) * dd / a; o.a = Math.atan2(o.c.y - Y0, o.c.x - X0) } else { o.x = o.c.x + dd - a; o.y = o.c.y; o.a = 0 }
      if (o.t > 0) {
        o.g ??= dessinerOnde(o)
        const s = o.a + (o.retour ? Math.PI : 0)
        o.g.position.copy(d.versMonde(o.x - Math.cos(s) * 70, o.y - Math.sin(s) * 70, dd < a ? 0 : -0.8))
        o.g.rotation.z = -s - 0.75
      }
    }
    lueur.placer(heros.x, heros.y, 1.6)
    Object.keys(CONDUITS).forEach((id, i) => { bouches[i].intensity = (sonde[id] ? 6 : 3) + 1.6 * Math.sin(t * 1.4 + i * 2.1) })
    hemi.intensity = 0.05 + jour * 1.4
  })
  const envoyer = (o) => new Promise((fin) => ondes.push({ t: 0, x: X0, y: Y0, a: 0, duree: 1, fin, ...o }))

  async function sonder(id) {
    const c = CONDUITS[id]
    if (occupe || parti) return
    if (sonde[id]) return engager(id)
    occupe = true; heros.vigueur = 1; heros.sens = 1; sons.grosseBulle(); bruitage('[onde]')
    await envoyer({ c, genre: 'onde' })
    heros.vigueur = 0
    if (c.echo === 'sec') { sons.cran(); bruitage(c.bruit); await envoyer({ c, genre: 'sec', retour: true, duree: 0.7 }) }
    else if (c.echo === 'hache') {
      for (let i = 0; i < 3; i++) setTimeout(sons.tinte, i * 110)
      bruitage(c.bruit)
      await Promise.all([0, -0.17, -0.34].map((t) => envoyer({ c, genre: 'hache', retour: true, t })))
    } else {
      await pause(0.9); bruitage(c.bruit)
      for (let i = 0; i < 3; i++) { sons.clapot(); envoyer({ c, genre: 'houle', retour: true, duree: 2.6 }); await pause(1.1) }
    }
    sonde[id] = true; occupe = false
    const z = document.querySelector('#z-c' + id)
    z.dataset.nom = "S'y engager"; z.setAttribute('aria-label', `${c.nom}, ${c.bruit.slice(1, -1)}. S'y engager`)
    if (Object.keys(sonde).length === 1) parler([P, c.echo ? "Quelque chose m'a renvoyé mon onde. Et les autres conduits ?" : 'Rien ne revient. Mais ça bouge, au fond.'])
  }
  async function engager(id) {
    const c = CONDUITS[id], arret = c.bout - 130
    occupe = true; Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    const { x, y } = heros
    heros.rot = Math.atan2(c.y - y, c.x - x) * 57.3
    await anime(0.7, (k) => { heros.x = x + (c.x - x) * k; heros.y = y + (c.y - y) * k })
    heros.rot = 0
    if (c.echo) {
      await anime(0.5, (k) => { heros.x = c.x + (arret - c.x) * k }, entree)
      sons.cran(); bruitage('[BONK]'); heros.vigueur = 0
      await parler([P, c.choc])
      await anime(0.8, (k) => { heros.x = arret + (X0 - arret) * k; heros.y = c.y + (Y0 - c.y) * k })
      heros.fixe = false; heros.vx = heros.vy = 0; occupe = false
      return
    }
    parti = true
    anime(1.6, (k) => { jour = k * 0.8 })
    await anime(1.6, (k) => { heros.x = c.x + 1050 * k }, entree)
    finir()
  }
  for (const id in CONDUITS) {
    const c = CONDUITS[id]
    const z = zone(touches, 'c' + id, c.nom + '. Envoyer une onde', [c.x - 60, c.y - 125, 620, 250], () => sonder(id))
    z.dataset.nom = c.nom; z.dataset.z = -0.8
  }
  return { aider: () => indices('s5', INDICES), debut: () => parler([P, 'Il fait noir. Complètement noir. Même mes écailles ont peur.'], [P, "Trois courants d'air froid. Trois conduits. Si j'envoyais une onde, pour voir ?"]) }
}
