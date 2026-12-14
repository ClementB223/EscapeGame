// Ce que toutes les salles partagent : chargement, calques, héros, chef, homard.
import { plan, image, souris } from './scene.js'
import { pantin } from './pantin.js'
import { chaqueImage } from './temps.js'
import { parleEnCours } from './parole.js'
import { etat, sauver } from './etat.js'
import { parler } from './parole.js'
export const HOMARD = 'Le homard', VOUS = 'Vous', CHEF = 'Le chef'
export const voir = (el, oui) => { el.style.visibility = oui ? 'visible' : 'hidden' }
export const touche = (e) => e.key === ' ' || e.key === 'Enter'

let persos
export async function charger(n) {
  persos ??= await fetch('/img/perso/pantins.json').then((r) => r.json())
  const m = await fetch(`/img/s${n}/plans.json`).then((r) => r.json())
  return { m, persos, poser: (nom, prof, z) => { const p = plan(nom, prof, z); image(p, `/img/s${n}/${nom}.webp`, m[nom]); return p } }
}
export const imagesPretes = () => Promise.all([...document.querySelectorAll('#scene img')].map((i) => i.decode().catch(() => {})))

// Le poisson suit la souris dans les limites [x1, y1, x2, y2]. « cible » le force à un endroit précis.
export function creerHeros(z, prof, bornes, [x, y], bulle) {
  const p = pantin(plan('poisson', prof, z), persos, 'poisson', 0.82)
  const h = { x, y, vx: 0, vy: 0, sens: 1, rot: 0, fixe: false, cible: null, tremble: 0, vigueur: 0, el: p.el }
  let clin = 2
  chaqueImage((t, dt) => {
    if (h.cible) {
      const [cx, cy, r] = h.cible
      h.x += (cx - h.x) * 0.55; h.y += (cy - h.y) * 0.55; h.rot += (r - h.rot) * 0.55; h.sens = 1; h.vx = h.vy = 0
    } else if (!h.fixe) {
      const [x1, y1, x2, y2] = bornes
      const bx = Math.max(x1, Math.min(x2, souris.x + (souris.x > (x1 + x2) / 2 ? -240 : 240))), by = Math.max(y1, Math.min(y2, souris.y - 10))
      h.vx += ((bx - h.x) * 3.2 - h.vx * 3.4) * dt; h.vy += ((by - h.y) * 3.2 - h.vy * 3.4) * dt
      h.x += h.vx * dt; h.y += h.vy * dt; h.rot += (h.vy * 0.03 * h.sens - h.rot) * 0.5
      if (Math.abs(souris.x - h.x) > 60) h.sens = souris.x > h.x ? 1 : -1
    }
    const v = Math.max(h.vigueur, Math.min(1, Math.hypot(h.vx, h.vy) / 500)), s = etat.reglages.calme ? 0 : h.tremble
    p.poser(h.x + (Math.random() - 0.5) * s * 12, h.y + (h.cible ? 0 : Math.sin(t * 2) * 7) + (Math.random() - 0.5) * s * 12, h.rot, h.sens)
    p.tourner('queue', Math.sin(t * (5 + v * 13)) * (9 + v * 13))
    p.tourner('nageoire', Math.sin(t * 4.2) * 16)
    p.tourner('dorsale', Math.sin(t * 3) * 3)
    p.montrer('paupiere', t > clin || s > 0.5)
    if (t > clin + 0.16) clin = t + 1.5 + Math.random() * 4
    if (Math.random() < 0.012) bulle?.(h.x + h.sens * 110, h.y)
  })
  return h
}

export function creerHomard(z, prof, x, pied, echelle = 1) {
  const p = pantin(plan('homard', prof, z), persos, 'homard', echelle)
  Object.assign(p, { x, pied, rot: 0, libre: false })
  chaqueImage((t) => {
    const parle = parleEnCours(HOMARD)
    // Dès qu'il parle de ses pinces, il tire dessus. L'élastique tient bon.
    const force = parle && !p.libre && /pinces/i.test(document.querySelector('#dit').textContent) && t % 1.4 < 0.8
    p.poser(p.x, p.pied - p.h / 2 + Math.sin(t * 1.1) * 3 * echelle, p.rot)
    p.montrer('libre_pince', p.libre); p.montrer('pince_d', !p.libre)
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
  const el = plan('chef', prof, z), p = pantin(el, persos, 'chef'), c = { place, vite: 0.12 }
  let s = place.slice()
  chaqueImage((t) => {
    s = s.map((a, i) => a + (c.place[i] - a) * c.vite)
    const marche = Math.abs(c.place[2] - s[2]) > 0.04 || Math.abs(c.place[0] - s[0]) > 12, b = marche ? 9 : 2, w = marche ? 7 : 1
    p.poser(s[0], s[1] - p.h * s[2] / 2, marche ? Math.sin(t * 7) * 2 : 0, 1, s[2])
    p.tourner('bras_g', Math.sin(t * w) * b); p.tourner('bras_d', -Math.sin(t * w) * b)
    voir(el, s[2] > 0.5)
  })
  return c
}

// Trois paliers d'indice par salle, le dernier donne la solution.
export function indices(cle, liste) {
  const n = etat.indices[cle] || 0
  etat.indices[cle] = Math.min(liste.length - 1, n + 1); sauver()
  return parler(...liste[n])
}

// Tirer un objet dans une direction (sens = -1 vers le haut, 1 vers le bas). Un simple clic marche
// en gestes simples, au lecteur d'écran et au clavier.
export function tirer(z, sens, suivre, reussi, clic) {
  let y0 = null, fait = false
  const ech = () => z.getBoundingClientRect().height / z.offsetHeight
  const fin = () => { y0 = null; if (!fait) suivre(0) }
  z.addEventListener('pointerdown', (e) => { if (e.button) return; y0 = e.clientY; fait = false; z.setPointerCapture(e.pointerId) })
  z.addEventListener('pointermove', (e) => {
    if (y0 === null) return
    const d = Math.max(0, (e.clientY - y0) / ech() * sens)
    suivre(Math.min(110, d))
    if (d > 90) { fait = true; y0 = null; reussi() }
  })
  z.addEventListener('pointerup', fin); z.addEventListener('pointercancel', fin)
  z.addEventListener('keydown', (e) => { if (e.key === (sens < 0 ? 'ArrowUp' : 'ArrowDown')) { e.preventDefault(); if (!e.repeat) reussi() } })
  z.addEventListener('click', (e) => { if (fait) { fait = false; return } if (etat.reglages.simple || e.detail === 0) reussi(); else clic() })
}
