// Tout ce qui est en papier bouge à 12 images par seconde, comme en stop-motion.
import { etat } from './etat.js'
const IPS = 12
const abonnes = new Set(), permanents = new Set()
let dernier = -1
function boucle(ms) {
  const n = Math.floor(ms / (1000 / IPS))
  if (n !== dernier) {
    dernier = n
    for (const f of [...permanents, ...abonnes]) f(n / IPS, 1 / IPS)
  }
  requestAnimationFrame(boucle)
}
requestAnimationFrame(boucle)

// chaqueImage : vit le temps d'une salle. toujours : vit tout le jeu.
export const chaqueImage = (f) => { abonnes.add(f); return () => abonnes.delete(f) }
export const toujours = (f) => permanents.add(f)
export const oublier = () => abonnes.clear()
export const pause = (s) => new Promise((r) => setTimeout(r, s * 1000))

// Courbes d'animation
export const sortie = (t) => 1 - (1 - t) ** 3
export const entree = (t) => t * t
export const lineaire = (t) => t
export const rebond = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2

// anime(durée, f) appelle f(k) avec k qui va de 0 à 1.
export function anime(duree, f, courbe = sortie) {
  if (etat.reglages.calme) duree = Math.min(duree, 0.25)
  return new Promise((fin) => {
    let t = 0
    const stop = chaqueImage((_, dt) => {
      t = Math.min(1, t + dt / duree)
      f(courbe(t))
      if (t === 1) { stop(); fin() }
    })
  })
}
