// La scène fait toujours 1920 x 1080 ; on la met à l'échelle de la fenêtre.
import { toujours, oublier } from './temps.js'
import { etat } from './etat.js'

export const L = 1920, H = 1080
export const $ = (s) => document.querySelector(s)
export const scene = $('#scene')
export const souris = { x: 960, y: 480 }

// Les couleurs du jeu sont définies une seule fois, en variables dans style.css.
const couleurs = {}
export const couleur = (nom) => (couleurs[nom] ??= getComputedStyle(document.documentElement).getPropertyValue('--' + nom).trim())

let ech = 1, ox = 0, oy = 0
function cadrer() {
  ech = Math.min(innerWidth / L, innerHeight / H)
  ox = (innerWidth - L * ech) / 2
  oy = (innerHeight - H * ech) / 2
  scene.style.transform = `translate(${ox}px,${oy}px) scale(${ech})`
  document.documentElement.style.setProperty('--bas', oy + 'px')
  document.documentElement.style.setProperty('--cote', ox + 'px')
}
addEventListener('resize', cadrer)
cadrer()
addEventListener('pointermove', (e) => {
  souris.x = (e.clientX - ox) / ech
  souris.y = (e.clientY - oy) / ech
})

// Un plan est un calque plein cadre. Plus il est profond, plus il bouge avec la souris (parallaxe).
let plans = []
export function vider() { oublier(); plans = []; scene.replaceChildren() }
export function plan(nom, profondeur = 0, z = 0) {
  const el = document.createElement('div')
  el.className = 'plan'; el.dataset.nom = nom; el.style.zIndex = z
  scene.append(el)
  plans.push({ el, profondeur })
  return el
}
let px = 0, py = 0
toujours(() => {
  const but = etat.reglages.calme ? [0, 0] : [(souris.x - L / 2) / L, (souris.y - H / 2) / H]
  px += (but[0] - px) * 0.25
  py += (but[1] - py) * 0.25
  for (const p of plans) p.el.style.transform = `translate(${(-px * p.profondeur).toFixed(1)}px,${(-py * p.profondeur * 0.5).toFixed(1)}px)`
})

export function image(parent, src, [x, y, w, h]) {
  const i = new Image()
  i.src = src; i.alt = ''; i.draggable = false
  Object.assign(i.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' })
  parent.append(i)
  return i
}

// Une zone cliquable. « nom » s'affiche au survol, « label » est lu par les lecteurs d'écran.
export function zone(parent, id, nom, [x, y, w, h], action, label = nom) {
  const b = document.createElement('button')
  b.type = 'button'; b.className = 'zone'; b.id = 'z-' + id
  etiqueter(b, nom, label)
  Object.assign(b.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' })
  b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { souris.x = x + w / 2; souris.y = y + h / 2 } })
  if (action) b.addEventListener('click', action)
  parent.append(b)
  return b
}
export function etiqueter(z, nom, label = nom) {
  z.dataset.nom = nom
  z.setAttribute('aria-label', label)
}
// Une « sortie » est la zone qui fait quitter la salle : elle reste toujours entourée.
export function sortie(z, oui, nom, label) {
  z.classList.toggle('sortie', oui)
  etiqueter(z, nom, label)
}
export const voir = (el, oui) => { el.style.visibility = oui ? 'visible' : 'hidden' }
