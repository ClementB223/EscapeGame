// Tout ce qui est en papier bouge à 12 images par seconde, comme en stop-motion.
import { etat } from './etat.js'
export const IPS = 12
const abonnes = new Set(), permanents = new Set()
let dernier = -1
function boucle(ms) {
  const n = Math.floor(ms / (1000 / IPS))
  requestAnimationFrame(boucle) // d'abord : une erreur dans une animation n'arrête pas toutes les autres
  if (n === dernier) return
  dernier = n
  for (const f of fige ? [...permanents] : [...permanents, ...abonnes]) { try { f(n / IPS, 1 / IPS) } catch (e) { console.error(e); abonnes.delete(f) } }
}
// Les réglages ouverts : la salle se fige (sauf ce qui est permanent), on reprend là où on était.
let fige = false
export const figer = (oui) => { fige = oui }
requestAnimationFrame(boucle)
export const chaqueImage = (f) => { abonnes.add(f); return () => abonnes.delete(f) }
export const toujours = (f) => permanents.add(f)
// Les minuteries d'une salle (une réplique dans 2 s…) meurent avec elle : rien ne se déclenche dans la salle suivante.
const minuteries = new Set()
export const plusTard = (f, ms) => { const id = setTimeout(() => { minuteries.delete(id); f() }, ms); minuteries.add(id); return id }
export const oublier = () => { abonnes.clear(); for (const id of minuteries) clearTimeout(id); minuteries.clear() }
export const pause = (s) => new Promise((r) => setTimeout(r, s * 1000))
export const sortie = (t) => 1 - (1 - t) ** 3
export const entree = (t) => t * t
export const rebond = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
// « Mouvements réduits » raccourcit les animations, jamais un délai de jeu (jeu = true : le temps pour se cacher…).
export function anime(duree, f, courbe = sortie, jeu = false) {
  if (etat.reglages.calme && !jeu) duree = Math.min(duree, 0.25)
  return new Promise((fin) => {
    let t = 0
    const stop = chaqueImage((_, dt) => { t = Math.min(1, t + dt / duree); f(courbe(t)); if (t === 1) { stop(); fin() } })
  })
}
