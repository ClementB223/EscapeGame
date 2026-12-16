// Les dialogues : un petit carton en bas de l'écran, le portrait de celui qui parle, et son texte qui s'écrit lettre à lettre.
// Tout avance seul après un temps de lecture, ou d'un clic n'importe où.
// À l'entrée d'une salle, le jeu attend la fin du dialogue. Partout ailleurs, on continue à nager et à jouer pendant qu'on parle.
import { sons } from './son.js'
import { ancres, cinema } from './scene.js'
import { etat, partie } from './etat.js'
const $ = (s) => document.querySelector(s)
const boite = $('#parole'), dit = $('#dit'), qui = $('#qui'), lu = $('#lu'), visage = $('#visage'), bSuite = $('#suite')
// Vrai quand la dernière action vient du clavier.
let clavier = false
addEventListener('keydown', () => { clavier = true }, true)
addEventListener('pointerdown', () => { clavier = false }, true)
let repos = 0
let attente = [] // les dialogues qui attendent leur tour : { lignes, fin }
let file = [], apres = null, voix = 0, retour = null, auto, parleur = null, present = false, debut = 0
const lecture = (texte) => 1700 + texte.length * 52
const FACE = { Vous: 0, 'Le homard': 1, 'Le chef': 2, 'La crevette': 3 } // la colonne dans portraits.webp (outils/portraits.py)

// Le texte entier est toujours dans la boîte : on ne fait que le découvrir. Les lecteurs d'écran, eux, lisent #lu d'un coup.
let ecrit = 0
function decouvrir(texte, n) {
  ecrit = n
  const reste = document.createElement('span'); reste.className = 'reste'; reste.textContent = texte.slice(n)
  dit.replaceChildren(texte.slice(0, n), reste)
}
function finirTexte() { clearInterval(voix); decouvrir(dit.textContent, dit.textContent.length); visage.classList.remove('ouvert') }

function afficher([nom, texte]) {
  if (nom !== parleur) { // un nouveau venu : le carton glisse, son portrait se retourne
    const neuf = boite.hidden ? 'entre' : 'change'
    boite.classList.remove('entre', 'change'); void boite.offsetWidth; boite.classList.add(neuf)
  }
  parleur = nom; qui.textContent = nom === 'Vous' ? 'Le poisson' : nom; lu.textContent = nom + ' : ' + texte; boite.dataset.qui = nom
  present = !!ancres.get(nom)?.() // il est dans la pièce : on ne retire pas le focus de la scène
  visage.style.setProperty('--face', FACE[nom] ?? 0); visage.classList.remove('ouvert')
  boite.hidden = false
  bSuite.textContent = file.length ? 'Suite' : "D'accord"
  clearInterval(voix); decouvrir(texte, etat.reglages.calme ? texte.length : 0)
  if (etat.reglages.calme) sons.parle(nom)
  else voix = setInterval(() => {
    if (ecrit >= texte.length) return finirTexte()
    decouvrir(texte, ecrit + 1)
    const lettre = /[\p{L}\d]/u.test(texte[ecrit - 1])
    if (ecrit % 2) { if (lettre) sons.parle(nom); visage.classList.toggle('ouvert', lettre && ecrit % 4 === 1) }
  }, 30)
  clearTimeout(auto)
  auto = setTimeout(function attendre() { if (!boite.hidden && clavier && document.activeElement === bSuite) auto = setTimeout(attendre, 1000); else suite() }, lecture(texte))
}

// Un dialogue lancé pendant un autre attend son tour : on ne coupe plus la parole, et chacun garde sa promesse.
// Le même dialogue demandé deux fois de suite (clics répétés) ne se répète pas.
const cle = (lignes) => lignes.map((l) => l.join(':')).join('|')
let enCours = ''
export function parler(...lignes) {
  if (partie.finie) return new Promise(() => {}) // la partie est finie : plus rien ne se dit, et la suite ne vient jamais
  if (!parleur) return commencer(lignes)
  const k = cle(lignes)
  if (k === enCours || attente.some((a) => a.k === k)) return Promise.resolve()
  return new Promise((fin) => attente.push({ lignes, fin, k }))
}
// Urgent : on coupe ce qui se dit (sa promesse est tenue), ce qui attendait passe après.
export function crier(...lignes) {
  if (partie.finie) return new Promise(() => {})
  return commencer(lignes)
}
function commencer(lignes, tenue) {
  return new Promise((fin) => {
    if (tenue) { const f = fin; fin = () => { f(); tenue() } }
    const fige = cinema.entree
    const ancien = apres; apres = fin; file = lignes.slice(1); enCours = cle(lignes)
    const actif = document.activeElement
    debut = performance.now(); cinema.jouer(fige)
    afficher(lignes[0])
    // Au clavier, dans la boîte, le focus va sur « Suite », puis revient là où il était.
    if (clavier && (fige || !present)) { if (actif !== bSuite) retour = actif?.matches('.zone,#outils button') ? actif : null; bSuite.focus() }
    ancien?.()
  })
}
export const penser = (texte) => parler(['Vous', texte])

export function suite() {
  if (!parleur) return
  if (file.length) return afficher(file.shift())
  const auClavier = clavier && document.activeElement === bSuite
  boite.hidden = true; clearInterval(voix); clearTimeout(auto); parleur = null; cinema.jouer(false)
  // Un court repos : le clic qui ferme le dialogue (ou le suivant, trop rapide) ne tombe pas sur l'objet en dessous.
  document.body.classList.add('repos'); clearTimeout(repos); repos = setTimeout(() => document.body.classList.remove('repos'), 450)
  // Au clavier, on revient où l'on était ; jamais sur la sortie, ce serait donner la solution.
  if (auClavier) (retour?.isConnected && !retour.hidden ? retour : $('.zone:not([hidden]):not(.sortie)'))?.focus()
  retour = null
  const f = apres; apres = null; enCours = ''
  f?.()
  // Au suivant, s'il n'a pas déjà été lancé par la fin de celui-ci.
  if (!parleur && attente.length) { const a = attente.shift(); commencer(a.lignes, a.fin) }
}
// Fin de partie : le dialogue s'arrête là, et la suite de la salle n'est jamais relancée.
export function taire() {
  clearInterval(voix); clearTimeout(auto); boite.hidden = true
  file = []; apres = null; parleur = null; retour = null; attente = []; enCours = ''; cinema.jouer(false)
}
// Un premier clic finit d'écrire la phrase, le suivant passe à la suite.
const avancer = () => ecrit < dit.textContent.length ? finirTexte() : suite()
bSuite.addEventListener('click', avancer)
// Quand le jeu est figé, on peut cliquer n'importe où (mais pas avec le clic qui vient de lancer le dialogue).
addEventListener('click', (e) => { if (cinema.actif && parleur && performance.now() - debut > 300 && !e.target.closest?.('#suite,#outils,dialog')) avancer() })
export const parleEnCours = (nom) => parleur === nom

// Les bruitages ne s'écrivent plus à l'écran : le son et l'animation suffisent. Les lecteurs d'écran, eux, les entendent.
const annonce = document.querySelector('#annonce')
let efface = 0
export function bruitage(texte) {
  if (!annonce || !texte) return
  annonce.textContent = ''; clearTimeout(efface)
  requestAnimationFrame(() => { annonce.textContent = texte.replace(/^\[|\]$/g, '') })
  efface = setTimeout(() => { annonce.textContent = '' }, 4000)
}
