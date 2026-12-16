import '@fontsource/londrina-solid/latin-400.css'
import '@fontsource/londrina-solid/latin-900.css'
import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import '@fontsource/caveat-brush/latin-400.css'
import './style.css'
import { etat, sauver, partieEnCours, remettreAZero, partie } from './etat.js'
import { allumer, musique, couper, etouffer, sons } from './son.js'
import { suite, taire } from './parole.js'
import { pause } from './temps.js'
import { salle1 } from './salle1.js'
import { salle2 } from './salle2.js'
import { salle3 } from './salle3.js'
import { salle4 } from './salle4.js'
import { graisse } from './graisse.js'
import { salle5 } from './salle5.js'
import { salle6 } from './salle6.js'
import { mer, assiette } from './fin.js'
import { imagesPretes } from './monde.js'
import { vider, cinema } from './scene.js'
import { seSouvenir } from './memoire.js'
import { demarrer, arreter, suspendre } from './chrono.js'
import { arreter3d, preparer3d } from './trois.js'
const $ = (s) => document.querySelector(s)
// sessionStorage peut être interdit (navigation très privée) : sans lui, on joue quand même.
const session = {
  lire: (k) => { try { return sessionStorage.getItem(k) } catch { return null } },
  ecrire: (k, v) => { try { sessionStorage.setItem(k, v) } catch { /* sans relance automatique */ } },
  oter: (k) => { try { sessionStorage.removeItem(k) } catch { /* idem */ } }
}
// Une partie perdue ne se reprend pas : on repart de zéro (les réglages restent).
if (etat.temps <= 0) remettreAZero()

// Titre en lettres découpées, posées une par une.
let n = 0
for (const mot of ['Plat', 'du', 'jour']) {
  const m = document.createElement('span')
  m.className = 'mot m-' + mot; m.setAttribute('aria-hidden', 'true')
  for (const c of mot) {
    const l = document.createElement('span')
    l.textContent = c; l.className = 'lettre l' + (n % 5); l.style.setProperty('--n', n++); m.append(l)
  }
  $('#nom-jeu').append(m)
}

// Réglages
const r = etat.reglages
function appliquer() {
  document.body.classList.toggle('calme', r.calme)
  document.body.classList.toggle('reperes', r.reperes)
  const nom = r.son ? 'Couper le son' : 'Remettre le son'
  for (const id of ['#b-son', '#a-son']) { $(id).setAttribute('aria-pressed', r.son); $(id).setAttribute('aria-label', nom); $(id).title = nom }
  couper(!r.son); sauver()
}
for (const k of ['simple', 'calme', 'reperes']) {
  const c = $('#r-' + k)
  c.checked = r[k]; c.addEventListener('change', () => { r[k] = c.checked; appliquer() })
}
for (const id of ['#b-son', '#a-son']) $(id).addEventListener('click', () => { r.son = !r.son; appliquer() })
for (const id of ['#b-reglages', '#a-reglages']) $(id).addEventListener('click', () => $('#reglages').showModal())
$('#r-zero').addEventListener('click', () => { remettreAZero(); location.reload() })
appliquer()

// Déroulé : les salles s'enchaînent derrière un rideau de papier.
const SALLES = [null, salle1, salle2, salle3, salle4, graisse, salle5, salle6, mer]
const SON = [0, 420, 900, 1600, 900, 380, 300, 500, 1400]
const FIN = SALLES.length - 1
if (import.meta.env.DEV) { // en développement : /?salle=3 pour aller droit à une salle
  const n = +new URLSearchParams(location.search).get('salle')
  if (n) { etat.salle = n; etat.crans = etat.sel = 0; etat.ticket = false }
}
let salle
async function ouvrir(n) {
  arreter3d(); vider()
  if ($('#b-plan')) $('#b-plan').hidden = true // le plan des conduits : seulement dans leur salle
  salle = await SALLES[n](() => passer(n + 1), assiette)
  preparer3d()
  $('#b-memoire').hidden = n < 2 || n >= FIN
  await Promise.race([imagesPretes(), pause(6)])
  document.body.dataset.salle = n
}
// Une salle qui ne se charge pas (réseau, fichier absent, WebGL refusé) : on le dit, et on propose de réessayer.
// La partie est déjà sauvegardée sur la bonne salle, recharger la page suffit.
function panne(err) {
  console.error(err)
  suspendre(true); $('#scene').inert = true
  const d = $('#panne'); if (!d.open) d.showModal()
}
$('#panne-reessayer').addEventListener('click', () => location.reload())
let enRoute = false // une seule transition à la fois
async function passer(n) {
  // Temps écoulé : c'est perdu, même si l'animation de sortie était déjà lancée.
  if (partie.finie || enRoute) return
  enRoute = true; suspendre(true)
  $('#scene').inert = true; document.body.classList.add('rideau'); sons.transition()
  etat.salle = n; if (n === FIN) arreter(); sauver()
  musique(n >= FIN ? 'fin' : etat.temps <= 180 ? 'tension' : 'base') // le chef est loin : on souffle, sauf s'il reste peu de temps
  try { await pause(0.9); await ouvrir(n) } catch (e) { return panne(e) }
  etouffer(SON[n])
  document.body.classList.remove('rideau'); $('#scene').inert = false
  await pause(0.7); enRoute = false; suspendre(false)
  if (!partie.finie) cinema.entrer(salle.debut)
}
$('#scene').inert = true
const pret = ouvrir(etat.salle).then(() => document.body.classList.add('charge'))
pret.catch(panne)

let lance = false // un double clic sur « S'échapper » ne lance pas deux parties
async function lancer() {
  if (lance) return
  lance = true; $('#jouer').disabled = $('#reprendre').disabled = true
  allumer(etat.salle >= FIN ? 'fin' : etat.temps <= 180 || (etat.salle === 1 && etat.crans >= 1) ? 'tension' : 'base'); await pret
  document.body.classList.remove('titre')
  $('#accueil').inert = true; $('#outils').hidden = false; $('#scene').inert = false
  await pause(0.7); $('#accueil').hidden = true
  if (etat.salle < FIN) demarrer(servi)
  if (!partie.finie) cinema.entrer(salle.debut)
}
if (partieEnCours()) { $('#reprendre').hidden = false; $('#jouer').textContent = 'Nouvelle partie' }
// L'accueil a sa musique : l'ambiance, dès le premier geste (le navigateur refuse le son avant).
const eveil = () => { removeEventListener('pointerdown', eveil, true); removeEventListener('keydown', eveil, true); if (!$('#accueil').hidden) allumer('base') }
addEventListener('pointerdown', eveil, true); addEventListener('keydown', eveil, true)
$('#jouer').addEventListener('click', () => {
  if (!partieEnCours()) return lancer()
  remettreAZero(); session.ecrire('go', 1); location.reload()
})
$('#reprendre').addEventListener('click', lancer)
if (session.lire('go')) { session.oter('go'); pret.then(lancer, () => {}) }
$('#b-aide').addEventListener('click', () => salle.aider())

// Le temps est écoulé : la table 7 est servie.
function servi() {
  partie.finie = true; document.body.classList.add('servi')
  taire() // le dialogue en cours s'arrête, et ce qui devait suivre n'arrivera pas
  $('#scene').inert = true; $('#outils').hidden = true; $('#parole').hidden = true
  for (const d of document.querySelectorAll('dialog[open]')) d.close()
  document.body.classList.add('servi'); sons.cran(); musique(null); $('#perdu').hidden = false; $('#rejouer-perdu').focus()
}
$('#rejouer-perdu').addEventListener('click', () => { remettreAZero(); session.ecrire('go', 1); location.reload() })
$('#b-memoire').addEventListener('click', seSouvenir)
// Chaque bouton de l'interface (pas les zones de la salle, ni « Suite » des dialogues) fait son petit bruit.
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.classList.contains('zone') && b.id !== 'suite') sons.interface() })
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('dialog[open]')) suite() })
