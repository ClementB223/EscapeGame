import '@fontsource/londrina-solid/latin-400.css'
import '@fontsource/londrina-solid/latin-900.css'
import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import '@fontsource/caveat-brush/latin-400.css'
import './style.css'
import { etat, sauver, partieEnCours, remettreAZero } from './etat.js'
import { allumer, couper, etouffer, sons } from './son.js'
import { suite } from './parole.js'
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
import { demarrer, arreter, ecoule } from './chrono.js'
import { arreter3d } from './trois.js'
const $ = (s) => document.querySelector(s)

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
  $('#b-son').setAttribute('aria-pressed', r.son)
  const nom = r.son ? 'Couper le son' : 'Remettre le son'
  $('#b-son').setAttribute('aria-label', nom); $('#b-son').title = nom
  couper(!r.son); sauver()
}
for (const k of ['simple', 'calme', 'reperes']) {
  const c = $('#r-' + k)
  c.checked = r[k]; c.addEventListener('change', () => { r[k] = c.checked; appliquer() })
}
$('#b-son').addEventListener('click', () => { r.son = !r.son; appliquer() })
$('#b-reglages').addEventListener('click', () => $('#reglages').showModal())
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
  salle = await SALLES[n](() => passer(n + 1), assiette)
  $('#b-memoire').hidden = n < 2 || n >= FIN
  await Promise.race([imagesPretes(), pause(6)])
  document.body.dataset.salle = n
}
async function passer(n) {
  $('#scene').inert = true; document.body.classList.add('rideau'); sons.papier()
  etat.salle = n; if (n === FIN) arreter(); sauver()
  await pause(0.9); await ouvrir(n); etouffer(SON[n])
  document.body.classList.remove('rideau'); $('#scene').inert = false
  await pause(0.7); cinema.entrer(salle.debut)
}
$('#scene').inert = true
const pret = ouvrir(etat.salle).then(() => document.body.classList.add('charge'))

async function lancer() {
  allumer(); sons.papier(); await pret
  document.body.classList.remove('titre')
  $('#accueil').inert = true; $('#outils').hidden = false; $('#scene').inert = false
  await pause(0.7); $('#accueil').hidden = true
  if (etat.salle < FIN) demarrer(servi)
  cinema.entrer(salle.debut)
}
if (partieEnCours()) { $('#reprendre').hidden = false; $('#jouer').textContent = 'Nouvelle partie' }
$('#jouer').addEventListener('click', () => {
  if (!partieEnCours()) return lancer()
  remettreAZero(); sessionStorage.setItem('go', 1); location.reload()
})
$('#reprendre').addEventListener('click', lancer)
if (sessionStorage.getItem('go')) { sessionStorage.removeItem('go'); pret.then(lancer) }
$('#b-aide').addEventListener('click', () => salle.aider())

// Le temps est écoulé : la table 7 est servie.
function servi() {
  $('#scene').inert = true; $('#outils').hidden = true; $('#parole').hidden = true
  for (const d of document.querySelectorAll('dialog[open]')) d.close()
  document.body.classList.add('servi'); sons.cran(); $('#perdu').hidden = false; $('#rejouer-perdu').focus()
}
$('#rejouer-perdu').addEventListener('click', () => { remettreAZero(); sessionStorage.setItem('go', 1); location.reload() })
$('#b-memoire').addEventListener('click', seSouvenir)
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('dialog[open]')) suite() })
