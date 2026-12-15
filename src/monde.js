// Ce que toutes les salles partagent : chargement, personnages, indices, gestes.
import { plan, image, zone, souris, voir, $ } from './scene.js'
import { chaqueImage } from './temps.js'
import { parler, parleEnCours } from './parole.js'
import { etat, sauver } from './etat.js'
import { sons } from './son.js'

export const HOMARD = 'Le homard', VOUS = 'Vous', CHEF = 'Le chef'
const simple = () => etat.reglages.simple
const toucheAction = (e) => e.key === ' ' || e.key === 'Enter'

// Charge les positions des images d'une salle (public/img/s<n>/plans.json).
// poser('fond', profondeur, z) crée un calque contenant l'image à sa place.
let persos
export async function charger(n) {
  persos ??= await fetch('/img/perso/pantins.json').then((r) => r.json())
  const m = await fetch(`/img/s${n}/plans.json`).then((r) => r.json())
  const poser = (nom, prof, z) => {
    const p = plan(nom, prof, z)
    image(p, `/img/s${n}/${nom}.webp`, m[nom])
    return p
  }
  return { m, poser }
}
export const imagesPretes = () => Promise.all([...document.querySelectorAll('#scene img')].map((i) => i.decode().catch(() => {})))

// --- Pantins de papier : chaque pièce tourne autour de son attache (public/img/perso/pantins.json) ---
function pantin(parent, nom, echelle = 1) {
  const d = persos[nom], el = document.createElement('div')
  el.className = 'pantin'
  el.style.width = d.w + 'px'; el.style.height = d.h + 'px'
  parent.append(el)
  const pieces = {}
  for (const p of d.pieces) {
    const i = image(el, `/img/perso/${p.fichier}`, [p.x, p.y, p.w, p.h])
    i.style.transformOrigin = `${p.pivot[0]}px ${p.pivot[1]}px`
    i.style.zIndex = p.z
    if (p.cache) i.style.visibility = 'hidden'
    pieces[p.nom] = i
  }
  return {
    el, w: d.w * echelle, h: d.h * echelle,
    poser(x, y, rot = 0, sx = 1, s = 1) { el.style.transform = `translate(${x - d.w / 2}px,${y - d.h / 2}px) rotate(${rot}deg) scale(${sx * echelle * s},${echelle * s})` },
    tourner(nom, deg) { if (pieces[nom]) pieces[nom].style.transform = `rotate(${deg.toFixed(1)}deg)` },
    montrer(nom, oui) { if (pieces[nom]) voir(pieces[nom], oui) }
  }
}

// Le poisson suit la souris dans les limites [x1, y1, x2, y2]. « cible » le force à un endroit précis.
export function creerHeros(z, prof, bornes, [x, y], bulle) {
  const p = pantin(plan('poisson', prof, z), 'poisson', 0.82)
  const h = { x, y, vx: 0, vy: 0, sens: 1, rot: 0, fixe: false, cible: null, tremble: 0, vigueur: 0, el: p.el }
  let clin = 2
  chaqueImage((t, dt) => {
    if (h.cible) {
      const [cx, cy, r] = h.cible
      h.x += (cx - h.x) * 0.55; h.y += (cy - h.y) * 0.55; h.rot += (r - h.rot) * 0.55
      h.sens = 1; h.vx = h.vy = 0
    } else if (!h.fixe) {
      const [x1, y1, x2, y2] = bornes
      // Il se place à côté du curseur, pas dessous, pour ne pas cacher ce qu'on vise.
      const bx = Math.max(x1, Math.min(x2, souris.x + (souris.x > (x1 + x2) / 2 ? -240 : 240)))
      const by = Math.max(y1, Math.min(y2, souris.y - 10))
      h.vx += ((bx - h.x) * 3.2 - h.vx * 3.4) * dt
      h.vy += ((by - h.y) * 3.2 - h.vy * 3.4) * dt
      h.x += h.vx * dt; h.y += h.vy * dt
      h.rot += (h.vy * 0.03 * h.sens - h.rot) * 0.5
      if (Math.abs(souris.x - h.x) > 60) h.sens = souris.x > h.x ? 1 : -1
    }
    const v = Math.max(h.vigueur, Math.min(1, Math.hypot(h.vx, h.vy) / 500))
    const s = etat.reglages.calme ? 0 : h.tremble
    const secoue = () => (Math.random() - 0.5) * s * 12
    p.poser(h.x + secoue(), h.y + (h.cible ? 0 : Math.sin(t * 2) * 7) + secoue(), h.rot, h.sens)
    p.tourner('queue', Math.sin(t * (5 + v * 13)) * (9 + v * 13))
    p.tourner('nageoire', Math.sin(t * 4.2) * 16)
    p.tourner('dorsale', Math.sin(t * 3) * 3)
    p.montrer('paupiere', t > clin || s > 0.5)
    if (t > clin + 0.16) clin = t + 1.5 + Math.random() * 4
    if (Math.random() < 0.012) bulle?.(h.x + h.sens * 110, h.y)
  })
  return h
}
// Le héros quitte la salle : on ne le dirige plus, il nage à fond.
export const partir = (h) => Object.assign(h, { fixe: true, sens: 1, vigueur: 1 })

export function creerHomard(z, prof, x, pied, echelle = 1) {
  const p = pantin(plan('homard', prof, z), 'homard', echelle)
  Object.assign(p, { x, pied, rot: 0, libre: false })
  chaqueImage((t) => {
    const parle = parleEnCours(HOMARD)
    // Dès qu'il parle de ses pinces, il tire dessus. L'élastique tient bon.
    const force = parle && !p.libre && /pinces/i.test($('#dit').textContent) && t % 1.4 < 0.8
    p.poser(p.x, p.pied - p.h / 2 + Math.sin(t * 1.1) * 3 * echelle, p.rot)
    p.montrer('libre_pince', p.libre)
    p.montrer('pince_d', !p.libre)
    p.tourner('antenne_1', Math.sin(t * 0.9) * 4 + (parle ? Math.sin(t * 9) * 3 : 0))
    p.tourner('antenne_2', Math.sin(t * 0.8 + 1) * 5)
    p.tourner('pince_g', force ? 7 + Math.random() * 7 : Math.sin(t * 0.7) * 1.5)
    p.tourner('pince_d', force ? -6 - Math.random() * 8 : parle ? Math.sin(t * 6) * 3 : Math.sin(t * 0.6) * 1.2)
    p.tourner('libre_pince', Math.sin(t * 5) * (parle ? 12 : 4))
    p.montrer('bouche', parle && Math.floor(t * 6) % 2 === 0)
    p.montrer('paupieres', force || t % 5.3 < 0.25 || (!parle && t % 23 > 18))
  })
  return p
}

// « place » = [x, y des pieds, taille]. Taille 0 : absent.
export function creerChef(z, prof, place) {
  const el = plan('chef', prof, z), p = pantin(el, 'chef'), c = { place, vite: 0.12 }
  let s = place.slice()
  chaqueImage((t) => {
    s = s.map((a, i) => a + (c.place[i] - a) * c.vite)
    const marche = Math.abs(c.place[2] - s[2]) > 0.04 || Math.abs(c.place[0] - s[0]) > 12
    const bras = marche ? 9 : 2, rythme = marche ? 7 : 1
    p.poser(s[0], s[1] - p.h * s[2] / 2, marche ? Math.sin(t * 7) * 2 : 0, 1, s[2])
    p.tourner('bras_g', Math.sin(t * rythme) * bras)
    p.tourner('bras_d', -Math.sin(t * rythme) * bras)
    voir(el, s[2] > 0.5)
  })
  return c
}

// Trois paliers d'indice par salle, le dernier donne la solution.
export function indices(cle, liste) {
  const n = etat.indices[cle] || 0
  etat.indices[cle] = Math.min(liste.length - 1, n + 1)
  sauver()
  return parler(...liste[n])
}

// Un petit gag : une réplique, une seule fois, puis la zone disparaît.
export function gag(parent, id, nom, rect, lignes, effet = sons.papier) {
  const z = zone(parent, id, nom, rect, () => { effet(); z.hidden = true; parler(...lignes) })
}

// Maintenir pour agir (souris, Espace ou Entrée), relâcher pour arrêter.
// En gestes simples, ou avec un lecteur d'écran qui n'envoie qu'un clic, chaque clic bascule.
export function maintenir(z, debut, fin, actif) {
  const basculer = () => actif() ? fin() : debut()
  z.addEventListener('pointerdown', (e) => {
    if (simple() || e.button) return
    z.setPointerCapture(e.pointerId); debut()
  })
  for (const ev of ['pointerup', 'pointercancel', 'blur']) z.addEventListener(ev, () => { if (!simple()) fin() })
  z.addEventListener('keydown', (e) => {
    if (!toucheAction(e)) return
    e.preventDefault()
    if (!e.repeat) simple() ? basculer() : debut()
  })
  z.addEventListener('keyup', (e) => {
    if (!toucheAction(e)) return
    e.preventDefault()
    if (!simple()) fin()
  })
  z.addEventListener('click', (e) => { if (simple() || e.detail === 0) basculer() })
}

// Tirer un objet dans une direction (sens = -1 vers le haut, 1 vers le bas).
// Un simple clic suffit en gestes simples, au lecteur d'écran et au clavier (flèche).
export function tirer(z, sens, suivre, reussi, clic) {
  let y0 = null, fait = false
  const ech = () => z.getBoundingClientRect().height / z.offsetHeight
  const lacher = () => { y0 = null; if (!fait) suivre(0) }
  z.addEventListener('pointerdown', (e) => {
    if (e.button) return
    y0 = e.clientY; fait = false; z.setPointerCapture(e.pointerId)
  })
  z.addEventListener('pointermove', (e) => {
    if (y0 === null) return
    const d = Math.max(0, (e.clientY - y0) / ech() * sens)
    suivre(Math.min(110, d))
    if (d > 90) { fait = true; y0 = null; reussi() }
  })
  z.addEventListener('pointerup', lacher)
  z.addEventListener('pointercancel', lacher)
  z.addEventListener('keydown', (e) => {
    if (e.key !== (sens < 0 ? 'ArrowUp' : 'ArrowDown')) return
    e.preventDefault()
    if (!e.repeat) reussi()
  })
  z.addEventListener('click', (e) => {
    if (fait) { fait = false; return }
    if (simple() || e.detail === 0) reussi(); else clic()
  })
}
