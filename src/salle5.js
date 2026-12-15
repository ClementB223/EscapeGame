import { plan, zone, L, H as HT } from './scene.js'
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
  const { poser } = await charger(5)
  poser('fond', 8, 0)
  const heros = creerHeros(3, 8, [330, 380, 620, 720], [X0, Y0])
  const p = plan('noir', 8, 5), c = document.createElement('canvas')
  c.width = L; c.height = HT; p.append(c)
  const g = c.getContext('2d'), ondes = [], sonde = {}
  const touches = plan('touches', 8, 20)
  let occupe = false, parti = false, jour = 0
  const trou = (x, y, r, a) => {
    const d = g.createRadialGradient(x, y, r * 0.1, x, y, r)
    d.addColorStop(0, `rgba(0,0,0,${a})`); d.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  chaqueImage((t, dt) => {
    // Avancer les ondes : du poisson vers le bout du conduit, ou l'inverse pour l'écho.
    for (let i = ondes.length - 1; i >= 0; i--) {
      const o = ondes[i]; o.t += dt
      if (o.t >= o.duree) { ondes.splice(i, 1); o.fin(); continue }
      const k = Math.max(0, o.t / o.duree), a = Math.hypot(o.c.x - X0, o.c.y - Y0), tot = a + o.c.bout - o.c.x, d = (o.retour ? 1 - k : k) * tot
      if (d < a) { o.x = X0 + (o.c.x - X0) * d / a; o.y = Y0 + (o.c.y - Y0) * d / a; o.a = Math.atan2(o.c.y - Y0, o.c.x - X0) } else { o.x = o.c.x + d - a; o.y = o.c.y; o.a = 0 }
    }
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, L, HT)
    g.fillStyle = `rgba(6,16,20,${0.988 - jour})`; g.fillRect(0, 0, L, HT)
    g.globalCompositeOperation = 'destination-out'
    trou(heros.x, heros.y, 250, 0.85)
    // Les trois bouches se devinent à peine : un courant d'air froid les fait respirer.
    Object.values(CONDUITS).forEach((c, i) => trou(c.x, c.y, 175, (sonde[Object.keys(CONDUITS)[i]] ? 0.34 : 0.2) + 0.07 * Math.sin(t * 1.4 + i * 2.1)))
    for (const o of ondes) if (o.t > 0) trou(o.x, o.y, 190, 0.42)
    g.globalCompositeOperation = 'source-over'
    for (const o of ondes) {
      if (o.t <= 0) continue
      const s = o.a + (o.retour ? Math.PI : 0)
      g.strokeStyle = o.genre === 'houle' ? '#4B9AA9' : o.retour ? '#E9705C' : '#EADFCB'
      g.lineWidth = { sec: 16, houle: 9 }[o.genre] || 7
      g.setLineDash(o.genre === 'hache' ? [17, 17] : [])
      for (let j = 0; j < ({ hache: 1, houle: 3 }[o.genre] || 2); j++) { g.beginPath(); g.arc(o.x - Math.cos(s) * 70, o.y - Math.sin(s) * 70, 92 - j * 24, s - 0.75, s + 0.75); g.stroke() }
      g.setLineDash([])
    }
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
    zone(touches, 'c' + id, c.nom + '. Envoyer une onde', [c.x - 60, c.y - 125, 620, 250], () => sonder(id)).dataset.nom = c.nom
  }
  return { aider: () => indices('s5', INDICES), debut: () => parler([P, 'Il fait noir. Complètement noir.'], [P, "Trois courants d'air froid. Trois conduits. Si j'envoyais une onde, pour voir ?"]) }
}
