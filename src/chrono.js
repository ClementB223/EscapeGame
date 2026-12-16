// Le chrono : 15 minutes avant que la table 7 soit servie. Il est sauvegardé avec la partie.
import { etat, sauver, partie } from './etat.js'
import { sons, musique } from './son.js'
import { cinema } from './scene.js'
export const DUREE = 15 * 60
const el = document.querySelector('#chrono'), chiffres = el.querySelector('b')
let actif = false, dernier = 0, vu = -1, auBout = null, suspendu = false
// Le temps attend pendant le rideau entre deux salles (chargement compris).
export const suspendre = (oui) => { suspendu = oui }

function afficher() {
  const s = Math.ceil(etat.temps)
  if (s === vu) return
  vu = s
  chiffres.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  el.classList.toggle('presse', s <= 180); el.classList.toggle('urgent', s <= 60)
  el.classList.remove('tic'); void el.offsetWidth; if (s <= 60) el.classList.add('tic')
  if (s <= 10 && s > 0) sons.tinte()
  if (s <= 180 && s > 0 && etat.salle < 7) musique('tension') // les trois dernières minutes ; pas à la vanne (retour de test)
  if (s % 5 === 0) sauver()
}
setInterval(() => {
  const now = performance.now(), dt = Math.min(1, (now - dernier) / 1000); dernier = now // onglet en veille, machine qui rame : jamais plus d'une seconde d'un coup
  // Le temps s'arrête pendant les cinématiques et les rideaux (on ne peut rien y faire), et quand l'onglet est caché.
  if (!actif || cinema.actif || suspendu || document.hidden) return
  etat.temps = Math.max(0, etat.temps - dt); afficher()
  if (etat.temps <= 0) perdre()
}, 200)
document.addEventListener('visibilitychange', () => { dernier = performance.now() })
function perdre() { actif = false; partie.finie = true; sauver(); auBout?.() }
export function demarrer(fin) { auBout = fin; dernier = performance.now(); actif = etat.temps > 0; el.hidden = false; afficher(); if (!actif) perdre() }
export function arreter() { actif = false; sauver() }
export const ecoule = () => DUREE - etat.temps
// Une erreur coûte du temps, et ça doit faire peur : l'écran rougit sur les bords, un gros tampon « −1:00 » s'abat
// au milieu puis file se coller sous le chrono, qui tremble et reste rouge quelques secondes.
export function penalite(s) {
  if (partie.finie) return
  etat.temps = Math.max(0, etat.temps - s); vu = -1; afficher(); sauver()
  if (etat.temps <= 0 && actif) return perdre() // la pénalité a mangé les dernières secondes : c'est servi tout de suite
  sons.cran(); sons.grosseBulle()
  el.classList.remove('coup', 'blesse'); void el.offsetWidth; el.classList.add('coup', 'blesse'); setTimeout(() => el.classList.remove('blesse'), 3500)
  const voile = document.createElement('div'); voile.className = 'alerte'; document.body.append(voile); setTimeout(() => voile.remove(), 1200)
  const r = el.getBoundingClientRect(), t = document.createElement('div')
  t.className = 'moins'; t.setAttribute('role', 'status'); t.textContent = `−${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  t.style.setProperty('--vers-x', r.left + r.width / 2 - innerWidth / 2 + 'px'); t.style.setProperty('--vers-y', r.bottom + 40 - innerHeight / 2 + 'px')
  document.body.append(t); setTimeout(() => t.remove(), 3000)
}
