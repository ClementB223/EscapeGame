// Ce que toutes les salles partagent : chargement, calques, héros, chef, homard.
import { plan, image, souris, zone, ancres, cinema, retirerPlan } from './scene.js'
import { pantin } from './pantin.js'
import { rendu3d } from './trois.js'
import { chaqueImage } from './temps.js'
import { parleEnCours } from './parole.js'
import { etat, sauver, marquer } from './etat.js'
import { parler } from './parole.js'
import { penalite } from './chrono.js'
export const HOMARD = 'Le homard', VOUS = 'Vous', CHEF = 'Le chef', CREVETTE = 'La crevette'
export const voir = (el, oui) => { el.style.visibility = oui ? 'visible' : 'hidden' }
export const touche = (e) => e.key === ' ' || e.key === 'Enter'

// Fausse piste : une idée qui a l'air bonne. La première fois, on essaie pour de vrai ;
// ensuite, le poisson s'en souvient en une phrase.
export function piste(parent, id, nom, rect, essai, rappel) {
  let n = 0
  return zone(parent, id, nom, rect, () => { marquer('?' + id); if (n++ === 0) essai(); else parler(rappel) })
}

let persos
// En 3D, le pantin est posé dans la salle modélisée ; sinon, dans son calque.
const figure = (nomPlan, prof, z, nom, echelle, enDom) => (!enDom && rendu3d()?.pantin(nom, z, echelle, persos)) || pantin(plan(nomPlan, prof, z), persos, nom, echelle)
export async function charger(n) {
  persos ??= await fetch('/img/perso/pantins.json').then((r) => r.json())
  const m = await fetch(`/img/s${n}/plans.json`).then((r) => r.json())
  return { m, persos, poser: (nom, prof, z) => { const p = plan(nom, prof, z); image(p, `/img/s${n}/${nom}.webp`, m[nom]); return p } }
}
export const imagesPretes = () => Promise.all([...document.querySelectorAll('#scene img')].map((i) => i.decode().catch(() => {})))

// Le poisson suit la souris dans les limites [x1, y1, x2, y2]. « cible » le force à un endroit précis.
export function creerHeros(z, prof, bornes, [x, y], bulle, enDom = false) {
  const p = figure('poisson', prof, z, 'poisson', 0.82, enDom)
  const h = { x, y, vx: 0, vy: 0, sens: 1, rot: 0, fixe: false, cible: null, tremble: 0, vigueur: 0, taille: 1, el: p.el, pantin: p }
  let stop = null
  h.detruire = () => { stop?.(); if (h.el?.parentElement) retirerPlan(h.el.parentElement) }
  ancres.set(VOUS, () => ({ x: h.x, y: h.y - 70 }))
  let clin = 2
  stop = chaqueImage((t, dt) => {
    if (h.cible) {
      const [cx, cy, r] = h.cible
      h.x += (cx - h.x) * 0.55; h.y += (cy - h.y) * 0.55; h.rot += (r - h.rot) * 0.55; h.sens = 1; h.vx = h.vy = 0
    } else if (!h.fixe) {
      const [x1, y1, x2, y2] = bornes, fige = cinema.actif // en cinématique, il flotte sur place
      const bx = fige ? h.x : Math.max(x1, Math.min(x2, souris.x + (souris.x > (x1 + x2) / 2 ? -240 : 240))), by = fige ? Math.max(y1, Math.min(y2, h.y)) : Math.max(y1, Math.min(y2, souris.y - 10))
      h.vx += ((bx - h.x) * 3.2 - h.vx * 3.4) * dt; h.vy += ((by - h.y) * 3.2 - h.vy * 3.4) * dt
      h.x += h.vx * dt; h.y += h.vy * dt; h.rot += (h.vy * 0.03 * h.sens - h.rot) * 0.5
      if (!fige && Math.abs(souris.x - h.x) > 60) h.sens = souris.x > h.x ? 1 : -1
    }
    const v = Math.max(h.vigueur, Math.min(1, Math.hypot(h.vx, h.vy) / 500)), s = etat.reglages.calme ? 0 : h.tremble
    const parle = cinema.actif && !h.cible && !h.fixe && !etat.reglages.calme && parleEnCours(VOUS) // il s'anime en parlant
    p.poser(h.x + (Math.random() - 0.5) * s * 12, h.y + (h.cible || h.raide ? 0 : Math.sin(t * 2) * 7) + (Math.random() - 0.5) * s * 12 - (parle ? Math.abs(Math.sin(t * 7)) * 9 : 0), h.rot + (parle ? Math.sin(t * 7) * 5 : 0), h.sens, h.taille)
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
  const p = figure('homard', prof, z, 'homard', echelle)
  Object.assign(p, { x, pied, rot: 0, libre: false, sens: 1 }) // sens 1 : il regarde à gauche (le dessin) ; -1 : à droite
  ancres.set(HOMARD, () => p.x > 80 && p.x < 1840 ? { x: p.x - p.w * 0.15 * p.sens, y: p.pied - p.h - 10 } : null)
  chaqueImage((t) => {
    const parle = parleEnCours(HOMARD)
    // Dès qu'il parle de ses pinces, il tire dessus. L'élastique tient bon.
    const force = parle && !p.libre && /pinces/i.test(document.querySelector('#dit').textContent) && t % 1.4 < 0.8
    p.poser(p.x, p.pied - p.h / 2 + Math.sin(t * 1.1) * 3 * echelle, p.rot, p.sens)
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

// « place » = [x, y des pieds, taille]. Taille 0 : absent. Il entre et sort en fondu, à sa place,
// au lieu de grandir depuis rien. Quand il s'éloigne (ou si « dos » est vrai), on le voit de dos.
export function creerChef(z, prof, place) {
  const p = figure('chef', prof, z, 'chef'), c = { place, vite: 0.12, dos: false, marche: false, leve: 0, cache: false, ou: place } // leve : il tend un bras vers le haut
  // Deux poses de marche, de face (corps, pas) et de dos : l'une a la jambe gauche devant, l'autre la droite.
  let el
  const dos = ['/img/perso/chef_dos.webp', '/img/perso/chef_dos_pas.webp'].map((src, i) => {
    if (p.el) { el = p.el.parentNode; const e = image(p.el, src, [46, 0, 155.5, 431]); e.style.zIndex = 1; return (oui) => voir(e, oui) }
    p.ajouter('dos' + i, src, [46, 0, 155.5, 431]); return (oui) => p.montrer('dos' + i, oui)
  })
  let s = place.slice(), vis = place[2] > 0 ? 1 : 0, pas = 0, deDos = false, leve = 0
  ancres.set(CHEF, () => vis > 0.5 ? { x: s[0], y: s[1] - p.h * s[2] - 10 } : null)
  chaqueImage((t, dt) => {
    const cible = c.place, la = cible[2] > 0
    if (la && vis === 0) s = cible.slice()
    if (la) s = s.map((a, i) => a + (cible[i] - a) * c.vite)
    vis = Math.max(0, Math.min(1, vis + (la ? dt / 0.6 : -dt / 0.5)))
    const avance = la && (c.marche || Math.abs(cible[2] - s[2]) > 0.04 || Math.abs(cible[0] - s[0]) > 12)
    const marche = avance || (vis > 0 && vis < 1)
    if (avance) deDos = cible[2] < s[2] - 0.02
    if (marche) pas += dt
    const vu = c.dos || deDos || (!la && vis < 1)
    // Le pas : il tangue d'un pied sur l'autre et rebondit à chaque appui.
    const appui = Math.sin(pas * 6.5), saut = marche ? Math.abs(appui) * 9 * s[2] : 0
    p.poser(s[0], s[1] - p.h * s[2] / 2 - saut, marche ? appui * 2.4 : Math.sin(t * 0.8) * 0.4, 1, s[2])
    const b = marche ? 11 : 2, w = marche ? 6.5 : 1, ph = marche ? pas : t
    p.tourner('bras_g', Math.sin(ph * w) * b); leve += (c.leve - leve) * 0.35; p.tourner('bras_d', -Math.sin(ph * w) * b * (1 - leve) - 165 * leve)
    // On change de jambe en l'air, entre deux appuis.
    const j = marche ? Math.floor(pas * 6.5 / Math.PI + 0.5) % 2 : 0
    p.montrer('corps', !vu && !j); p.montrer('pas', !vu && !!j); dos.forEach((f, i) => f(vu && i === j)); c.ou = s
    if (el) { el.style.opacity = Math.round(vis * 6) / 6; voir(el, vis > 0 && !c.cache) } else { p.opacite(Math.round(vis * 6) / 6); p.voir(vis > 0 && !c.cache) }
  })
  return c
}

// Trois paliers d'indice par salle, le dernier donne la solution. Un nouveau conseil coûte 15 secondes ;
// revoir le dernier, ou redemander quand le homard n'a plus rien à dire, est gratuit.
// etat.indices[cle] : combien de conseils de cette liste on a déjà eus.
// sonder : on demande seulement s'il reste un nouveau conseil (réponse dans aide.nouveau), sans rien dire.
export const aide = { revoir: false, sonder: false, nouveau: false, PRIX: 15 }
// Une réplique de circonstance à la place d'un conseil (gratuite, et pas un « nouveau conseil »).
export const dire = (...l) => aide.sonder ? (aide.nouveau = false) : parler(...l)
export function indices(cle, liste) {
  const n = Math.min(etat.indices[cle] || 0, liste.length)
  if (aide.sonder) { aide.nouveau = n < liste.length; return }
  if (aide.revoir || n >= liste.length) {
    if (!n) return parler([HOMARD, "Je ne t'ai encore rien dit, gamin. Demande d'abord."])
    return parler(...liste[n - 1])
  }
  etat.indices[cle] = n + 1; etat.demandes++; sauver(); penalite(aide.PRIX)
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
