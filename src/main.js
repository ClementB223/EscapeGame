import '@fontsource/londrina-solid/latin-400.css'
import '@fontsource/londrina-solid/latin-900.css'
import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import '@fontsource/caveat-brush/latin-400.css'
import './style.css'
import { etat, sauver, partieEnCours, remettreAZero, partie } from './etat.js'
import { allumer, permis, musique, regler, etouffer, sons } from './son.js'
import { suite, taire } from './parole.js'
import { pause, oublier, figer } from './temps.js'
import { salle1 } from './salle1.js'
import { salle2 } from './salle2.js'
import { salle3 } from './salle3.js'
import { salle4 } from './salle4.js'
import { graisse } from './graisse.js'
import { salle5 } from './salle5.js'
import { salle6 } from './salle6.js'
import { mer, assiette } from './fin.js'
import { imagesPretes, aide } from './monde.js'
import { vider, cinema } from './scene.js'
import { seSouvenir } from './memoire.js'
import { demarrer, arreter, suspendre } from './chrono.js'
import { arreter3d, preparer3d } from './trois.js'
import { preparerFilm, jouerFilm, leverVoile } from './intro.js'
const $ = (s) => document.querySelector(s)
// sessionStorage peut être interdit (navigation très privée) : sans lui, on joue quand même.
const session = {
  lire: (k) => { try { return sessionStorage.getItem(k) } catch { return null } },
  ecrire: (k, v) => { try { sessionStorage.setItem(k, v) } catch { /* sans relance automatique */ } },
  oter: (k) => { try { sessionStorage.removeItem(k) } catch { /* idem */ } }
}
// Une partie perdue, ou gagnée, ne se reprend pas : on repart de zéro (les réglages restent).
if (etat.temps <= 0 || etat.salle >= 8 /* la mer : c'est gagné */) remettreAZero()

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
  const fort = r.son && r.volume > 0, nom = `Son : ${fort ? 'volume ' + Math.round(r.volume * 100) + ' %' : 'coupé'}`
  for (const id of ['#b-son', '#a-son']) { $(id).setAttribute('aria-pressed', fort); $(id).setAttribute('aria-label', nom); $(id).title = nom; $(id).setAttribute('aria-expanded', String(!barre.hidden)) }
  regler(); sauver()
}
for (const k of ['simple', 'calme', 'reperes']) {
  const c = $('#r-' + k)
  c.checked = r[k]; c.addEventListener('change', () => { r[k] = c.checked; appliquer() })
}
// Le son : une barre de volume qui s'ouvre sous le bouton (accueil ou jeu).
const barre = document.createElement('div'); barre.id = 'volume'; barre.hidden = true
barre.innerHTML = '<label for="volume-curseur">Volume</label><input id="volume-curseur" type="range" min="0" max="100" step="5">'
document.body.append(barre)
const curseur = barre.querySelector('input'); let sous = null
const fermerVolume = () => { barre.hidden = true; appliquer(); sous?.focus(); sous = null }
for (const id of ['#b-son', '#a-son']) $(id).addEventListener('click', (e) => {
  if (!barre.hidden && sous === e.currentTarget) return fermerVolume()
  sous = e.currentTarget; const b = sous.getBoundingClientRect()
  barre.style.left = b.left + 'px'; barre.style.top = b.bottom + 8 + 'px'
  curseur.value = r.son ? Math.round(r.volume * 100) : 0; barre.hidden = false; appliquer(); curseur.focus()
})
curseur.addEventListener('input', () => { r.volume = curseur.value / 100; r.son = r.volume > 0; appliquer() })
addEventListener('pointerdown', (e) => { if (!barre.hidden && !e.target.closest('#volume,#b-son,#a-son')) { barre.hidden = true; sous = null; appliquer() } }, true)
for (const id of ['#b-reglages', '#a-reglages']) $(id).addEventListener('click', () => { figer(true); $('#reglages').showModal() })
$('#reglages').addEventListener('close', () => { figer(false); zero(false) }) // la salle reprend où elle en était
$('#a-credits').addEventListener('click', () => $('#credits').showModal())
// Recommencer efface la partie : un premier clic demande confirmation, le second efface.
const bZero = $('#r-zero'), texteZero = bZero.textContent
const zero = (arme) => { bZero.dataset.arme = arme ? 1 : ''; bZero.textContent = arme ? 'Sûr ? Toute la partie sera effacée. Cliquer encore pour confirmer' : texteZero }
bZero.addEventListener('click', () => { if (!bZero.dataset.arme) return zero(true); remettreAZero(); location.reload() })
appliquer()

// Déroulé : les salles s'enchaînent derrière un rideau de papier.
const SALLES = [null, salle1, salle2, salle3, salle4, graisse, salle5, salle6, mer]
const SON = [0, 420, 900, 1600, 900, 380, 300, 500, 1400]
const FIN = SALLES.length - 1
if (import.meta.env.DEV) { // en développement : /?salle=3 pour aller droit à une salle
  const n = +new URLSearchParams(location.search).get('salle')
  if (n) { etat.salle = n; etat.crans = etat.sel = 0; etat.ticket = false }
}
let salle, calme = Date.now(), dernierRappel = 0 // calme : depuis quand on n'a pas demandé d'aide (pour le rappel du homard)
async function ouvrir(n) {
  arreter3d(); vider(); calme = Date.now() // une nouvelle salle : le rappel du homard attend un peu
  if ($('#b-plan')) $('#b-plan').hidden = true // le plan des conduits : seulement dans leur salle
  salle = await SALLES[n](() => passer(n + 1), assiette)
  preparer3d()
  $('#b-memoire').hidden = n < 2 || n >= FIN
  await Promise.race([imagesPretes(), pause(6)])
  document.body.dataset.salle = n; signaler()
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
  taire(); fermerAide() // une réplique de la salle d'avant ne suit pas le poisson pendant le rideau
  $('#scene').inert = $('#outils').inert = true; document.body.classList.add('rideau'); sons.transition()
  etat.salle = n; if (n === FIN) arreter(); sauver()
  musique(n >= FIN ? 'fin' : etat.temps <= 180 && n !== FIN - 1 ? 'tension' : 'base') // le chef est loin : on souffle, sauf s'il reste peu de temps
  try { await pause(0.9); await Promise.race([ouvrir(n), pause(40).then(() => { throw new Error('salle ' + n + ' : chargement trop long') })]) } catch (e) { return panne(e) }
  etouffer(SON[n]); taire() // ni ce qui a pu se dire pendant le rideau
  document.body.classList.remove('rideau'); $('#scene').inert = $('#outils').inert = false
  await pause(0.7); enRoute = false; suspendre(false)
  if (!partie.finie) cinema.entrer(salle.debut)
}
$('#scene').inert = true
const pret = ouvrir(etat.salle).then(() => document.body.classList.add('charge'))
pret.catch(panne)

let lance = false // un double clic sur « S'échapper » ne lance pas deux parties
// film : la cinématique d'ouverture, pour une nouvelle partie. direct : la page vient d'être rechargée, sans fondu depuis l'accueil.
async function lancer({ film = false, direct = false } = {}) {
  if (lance) return
  lance = true; $('#jouer').disabled = $('#reprendre').disabled = true
  if (film) await jouerFilm(direct)
  allumer(etat.salle >= FIN ? 'fin' : (etat.temps <= 180 && etat.salle !== FIN - 1) || (etat.salle === 1 && etat.crans >= 1) ? 'tension' : 'base'); await pret
  document.body.classList.remove('titre')
  $('#accueil').inert = true; $('#outils').hidden = false; $('#scene').inert = false
  await (film ? leverVoile() : pause(0.7)); $('#accueil').hidden = true // la caméra ne part qu'une fois le film effacé
  if (etat.salle < FIN) demarrer(servi)
  if (!partie.finie) cinema.entrer(salle.debut)
}
if (partieEnCours()) { $('#reprendre').hidden = false; $('#jouer').textContent = 'Nouvelle partie' }
// L'accueil a sa musique : l'ambiance, dès le premier geste (la plupart des navigateurs refusent le son avant ; sinon, tout de suite).
const eveil = () => { removeEventListener('pointerdown', eveil, true); removeEventListener('keydown', eveil, true); if (!$('#accueil').hidden && !document.body.classList.contains('film')) allumer('base') }
addEventListener('pointerdown', eveil, true); addEventListener('keydown', eveil, true)
pret.then(() => { if (permis() && document.body.classList.contains('titre')) eveil() }, () => {})
$('#jouer').addEventListener('click', () => {
  if (!partieEnCours()) return lancer({ film: true })
  remettreAZero(); session.ecrire('go', 'film'); location.reload()
})
$('#reprendre').addEventListener('click', () => lancer())
// go : la page a été rechargée pour repartir de zéro. « film » depuis l'accueil (le film couvre le chargement), sinon après une défaite.
const go = session.lire('go'); session.oter('go')
if (go === 'film') lancer({ film: true, direct: true }).catch(panne)
else if (go) pret.then(() => lancer(), () => {})
else if (!partieEnCours()) preparerFilm(pret)
// Le homard : un petit menu. Un nouveau conseil coûte 15 secondes ; revoir le dernier est gratuit.
const bAide = $('#b-aide'), menuAide = document.createElement('div')
menuAide.id = 'menu-aide'; menuAide.hidden = true
// Ouvrir le menu ne coûte rien : c'est « Un nouveau conseil » qui coûte 15 secondes.
// Plus de nouveau conseil : on ne propose que de revoir le conseil actuel.
const NOUVEAU = '<button type="button" data-choix="nouveau">Un nouveau conseil <b>−15 s</b></button>'
const REVOIR = (seul) => `<button type="button" data-choix="revoir">${seul ? 'Revoir le conseil' : 'Revoir le dernier'} <b>gratuit</b></button>`
const resteUn = () => { aide.sonder = true; aide.nouveau = false; try { salle?.aider() } catch { aide.nouveau = false } finally { aide.sonder = false } return aide.nouveau }
$('#outils').append(menuAide); bAide.setAttribute('aria-expanded', 'false'); bAide.setAttribute('aria-controls', 'menu-aide')
const fermerAide = () => { menuAide.hidden = true; bAide.setAttribute('aria-expanded', 'false') }
bAide.addEventListener('click', (e) => {
  calme = Date.now(); rappel.hidden = true; bAide.classList.remove('rappel')
  const neuf = resteUn(); menuAide.innerHTML = neuf ? NOUVEAU + REVOIR(false) : REVOIR(true); menuAide.hidden = !menuAide.hidden; bAide.setAttribute('aria-expanded', String(!menuAide.hidden))
  if (!menuAide.hidden && e.detail === 0) menuAide.querySelector('[data-choix=revoir]').focus() // au clavier seulement, et sur le choix gratuit
})
const conseil = (revoir) => { aide.revoir = revoir; try { salle.aider() } finally { aide.revoir = false } }
menuAide.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return
  const c = b.dataset.choix
  fermerAide(); bAide.focus()
  if (c === 'nouveau') conseil(false)
  else if (c === 'revoir') conseil(true)
  signaler()
})
addEventListener('pointerdown', (e) => { if (!menuAide.hidden && !e.target.closest('#menu-aide,#b-aide')) fermerAide() }, true)
// De temps en temps, s'il y a longtemps qu'on n'a rien demandé, le bouton saute avec un « ! » : on peut demander.
const rappel = document.createElement('span'); rappel.id = 'rappel-aide'; rappel.hidden = true; rappel.setAttribute('aria-hidden', 'true')
rappel.innerHTML = '<b>!</b> Bloqué ? Le homard aide (−15 s)'; $('#outils').append(rappel)

// Un petit « ! » sur le homard (un conseil neuf l'attend) et sur la mémoire (une salle de plus à revoir).
let souvenirsVus = 0
const souvenirs = () => Math.min(Math.max(etat.salle - 1, 0), 3)
function signaler() {
  bAide.querySelector('.pastille').hidden = !salle || !resteUn()
  $('#b-memoire .pastille').hidden = souvenirs() <= souvenirsVus
}
$('#b-memoire').addEventListener('click', () => { souvenirsVus = souvenirs(); signaler() })
setInterval(() => {
  signaler()
  const libre = !$('#outils').hidden && !document.body.classList.contains('cinema') && menuAide.hidden && !document.querySelector('dialog[open]') && $('#parole').hidden
  if (!libre || Date.now() - calme < 100000 || Date.now() - dernierRappel < 120000) return
  dernierRappel = Date.now(); rappel.hidden = false; bAide.classList.remove('rappel'); void bAide.offsetWidth; bAide.classList.add('rappel')
  setTimeout(() => { rappel.hidden = true; bAide.classList.remove('rappel') }, 5000)
}, 3000)

// Le temps est écoulé : la table 7 est servie.
function servi() {
  partie.finie = true; document.body.classList.add('servi')
  oublier() // les animations et minuteries de la salle s'arrêtent avec elle
  taire() // le dialogue en cours s'arrête, et ce qui devait suivre n'arrivera pas
  $('#scene').inert = true; $('#outils').hidden = true; $('#parole').hidden = true
  for (const d of document.querySelectorAll('dialog[open]')) d.close()
  document.body.classList.add('servi'); sons.cran(); musique(null); $('#perdu').hidden = false; $('#rejouer-perdu').focus()
}
$('#rejouer-perdu').addEventListener('click', () => { remettreAZero(); session.ecrire('go', 1); location.reload() })
$('#b-memoire').addEventListener('click', seSouvenir)
// Chaque bouton de l'interface (pas les zones de la salle, ni « Suite » des dialogues) fait son petit bruit.
// Échap, une seule chose à la fois : le volume, puis le menu du homard, puis le dialogue.
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  if (!barre.hidden) return fermerVolume()
  if (!menuAide.hidden) { fermerAide(); bAide.focus(); return }
  if (!$('dialog[open]')) suite()
})
