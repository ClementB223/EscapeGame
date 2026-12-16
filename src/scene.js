// La scène fait toujours 1920 x 1080 ; on la met à l'échelle de la fenêtre.
import { toujours, oublier } from './temps.js'
import { etat } from './etat.js'
import { sons } from './son.js'
export const L = 1920, H = 1080
export const scene = document.querySelector('#scene')
export const souris = { x: 960, y: 480, active: false }
// Où se trouve la tête de chaque personnage visible : les bulles de dialogue s'y accrochent.
// nom → () => { x, y } ou null s'il n'est pas à l'écran.
export const ancres = new Map()
// L'entrée d'une salle (entree) est une cinématique : bandes noires, et caméra sur celui qui parle.
// Tant qu'on y parle (actif), plus rien ne répond et le chrono attend.
export const cinema = {
  actif: false, entree: false,
  async entrer(debut) {
    this.entree = true; document.body.classList.add('cinema')
    try { await debut() } finally { this.entree = false; document.body.classList.remove('cinema') }
  },
  jouer(oui) {
    if (oui === this.actif) return
    this.actif = oui; document.body.classList.toggle('fige', oui)
    if (oui) scene.inert = true
    else if (!document.body.matches('.titre,.rideau,.servi')) scene.inert = false // sinon, c'est main.js qui rendra la main
  }
}
let ech = 1, ox = 0, oy = 0
// Les bandes autour de la scène (écran plus large ou plus haut que 16:9), en px de scène : la 3D peut s'y prolonger.
export const marges = () => ({ x: ox / ech, y: oy / ech })
function cadrer() {
  ech = Math.min(innerWidth / L, innerHeight / H); ox = (innerWidth - L * ech) / 2; oy = (innerHeight - H * ech) / 2
  scene.style.transform = `translate(${ox}px,${oy}px) scale(${ech})`
  document.documentElement.style.setProperty('--bas', oy + 'px'); document.documentElement.style.setProperty('--cote', ox + 'px')
}
addEventListener('resize', cadrer); cadrer()
// Au doigt, il n'y a pas de survol : l'appui donne aussi la position (sinon on vise là où était le doigt d'avant).
const pointer = (e) => { souris.x = (e.clientX - ox) / ech; souris.y = (e.clientY - oy) / ech; souris.active = true }
addEventListener('pointermove', pointer); addEventListener('pointerdown', pointer, true)
let plans = []
export function vider() { oublier(); plans = []; ancres.clear(); scene.replaceChildren() }
export function retirerPlan(el) { plans = plans.filter((p) => p.el !== el); el.remove() }
export function plan(nom, profondeur = 0, z = 0) {
  const el = document.createElement('div'); el.className = 'plan'; el.dataset.nom = nom; el.style.zIndex = z
  scene.append(el); plans.push({ el, profondeur }); return el
}
let px = 0, py = 0
toujours(() => {
  const but = etat.reglages.calme ? [0, 0] : [(souris.x - L / 2) / L, (souris.y - H / 2) / H]
  px += (but[0] - px) * 0.25; py += (but[1] - py) * 0.25
  for (const p of plans) p.el.style.transform = `translate(${(-px * p.profondeur).toFixed(1)}px,${(-py * p.profondeur * 0.5).toFixed(1)}px)`
})
export function image(parent, src, [x, y, w, h]) {
  const i = new Image(); i.src = src; i.alt = ''; i.draggable = false
  Object.assign(i.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); parent.append(i); return i
}
export function zone(parent, id, nom, [x, y, w, h], action) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'zone'; b.id = 'z-' + id; b.setAttribute('aria-label', nom); b.dataset.nom = nom
  Object.assign(b.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' })
  b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { souris.x = x + w / 2; souris.y = y + h / 2 } })
  b.addEventListener('click', () => sons.goutte()) // on touche quelque chose
  if (action) b.addEventListener('click', action)
  parent.append(b); return b
}
