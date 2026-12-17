// La cinématique d'ouverture (public/video/intro.mp4) : elle passe entre l'accueil et le début d'une nouvelle partie.
// Sa dernière image est le premier plan de l'aquarium, et sa bande-son finit sur la musique d'ambiance : le jeu prend
// la suite sans coupure, à l'image comme au son.
import { niveau, musique, caleEnSilence, monter } from './son.js'
import { pause } from './temps.js'
const RACCORD = 6.529 // le film s'arrête sur cette seconde de /son/ambiance.mp3 (à remesurer si la fin du film change)
let voile, film, passer
// Le film se télécharge pendant l'accueil, après la première salle.
export function preparerFilm(apres = Promise.resolve()) {
  voile = document.createElement('div'); voile.id = 'film'; voile.hidden = true
  voile.innerHTML = '<video src="/video/intro.mp4" preload="metadata" playsinline aria-label="Au restaurant, la table 7 commande le plat du jour : le poisson. En cuisine, le chef s\'y met. Dans l\'aquarium, le poisson a tout entendu."></video><button class="bouton petit" type="button">Passer</button>'
  film = voile.querySelector('video'); passer = voile.querySelector('button')
  document.body.append(voile)
  apres.then(() => { film.preload = 'auto' }, () => {})
}
// Joue le film ; la promesse se tient à la fin, quand on le passe, ou s'il ne peut pas être lu (on joue alors sans lui).
// Le voile reste sur la dernière image : leverVoile() le retire quand la salle est prête.
export async function jouerFilm(direct = false) {
  if (!voile) preparerFilm()
  const cadre = document.querySelector('#cadre')
  cadre.inert = true; document.body.classList.add('film'); voile.hidden = false; void voile.offsetWidth; voile.classList.add('la')
  musique(null, 0.9)
  if (!direct) await pause(0.65)
  film.volume = niveau(); film.preload = 'auto'
  let cale = false
  const fini = await new Promise((r) => {
    const touche = (e) => { if (e.key === 'Escape') fin(false) }
    const fin = (entier) => { removeEventListener('keydown', touche); film.onended = film.onerror = film.ontimeupdate = passer.onclick = null; r(entier) }
    film.onended = () => fin(true); film.onerror = () => fin(false); passer.onclick = () => fin(false); addEventListener('keydown', touche)
    // Juste avant la fin, la musique du jeu part sans un bruit, calée sur celle du film.
    film.ontimeupdate = () => { const reste = film.duration - film.currentTime; if (!cale && reste < 1.5) { cale = true; caleEnSilence('base', Math.max(0, RACCORD - reste)) } }
    film.play().then(() => passer.focus({ focusVisible: false }), () => fin(false))
    pause(8).then(() => { if (!film.currentTime) fin(false) }) // connexion trop lente : on n'attend pas le film
  })
  if (!cale) caleEnSilence('base', RACCORD)
  monter('base', fini ? 0.06 : 2)
  if (!fini) { const v = film.volume; for (let k = 1; k <= 15; k++) setTimeout(() => { film.volume = v * (1 - k / 15) }, k * 40) }
  passer.hidden = true; cadre.inert = false
}
export async function leverVoile() {
  await pause(0.75) // l'accueil a fini de s'effacer dessous
  voile.classList.remove('la'); await pause(0.65)
  film.pause(); voile.remove(); voile = null; document.body.classList.remove('film')
}
