// Les dialogues. Un personnage visible parle dans une bulle au-dessus de sa tête, qui le suit.
// Un personnage hors champ (le homard quand il n'est pas dans la pièce) parle dans la boîte du bas.
// Tout avance seul après un temps de lecture : on n'a jamais à valider pour continuer à jouer.
import { sons } from './son.js'
import { ancres } from './scene.js'
const $ = (s) => document.querySelector(s)
const boite = $('#parole'), dit = $('#dit'), qui = $('#qui'), bSuite = $('#suite')
// Vrai quand la dernière action vient du clavier.
let clavier = false
addEventListener('keydown', () => { clavier = true }, true)
addEventListener('pointerdown', () => { clavier = false }, true)
let file = [], apres = null, voix = 0, retour = null, minuteur, auto, parleur = null, bulle = null, enBulle = false
const lecture = (texte) => 1700 + texte.length * 52

// Bulle au-dessus de celui qui parle. Elle suit son ancre à chaque image.
function montrerBulle(nom, texte, ancre) {
  if (!bulle?.isConnected) { bulle = document.createElement('p'); bulle.className = 'pensee'; bulle.setAttribute('role', 'status') }
  $('#scene').append(bulle)
  bulle.dataset.qui = nom; bulle.textContent = texte
  bulle.classList.remove('la'); void bulle.offsetWidth; bulle.classList.add('la')
  const el = bulle
  const suivre = () => {
    if (!enBulle || el.dataset.qui !== nom || el.textContent !== texte) return
    const a = ancre()
    if (a) {
      el.style.left = Math.max(300, Math.min(1620, a.x)) + 'px'; el.style.top = Math.max(250, a.y) + 'px'
      el.classList.toggle('bas', a.y < 250)
    }
    requestAnimationFrame(suivre)
  }
  suivre()
}
function cacherBulle() { enBulle = false; bulle?.classList.remove('la') }

function afficher([nom, texte]) {
  parleur = nom; dit.textContent = texte; qui.textContent = nom; boite.dataset.qui = nom
  const ancre = ancres.get(nom)
  if (ancre?.()) {
    enBulle = true; boite.hidden = true; montrerBulle(nom, texte, ancre)
  } else {
    cacherBulle()
    boite.hidden = false; boite.classList.remove('entre'); void boite.offsetWidth; boite.classList.add('entre')
    bSuite.textContent = file.length ? 'Suite' : "D'accord"
  }
  clearInterval(voix); let n = 0
  voix = setInterval(() => { sons.parle(); if (++n > Math.min(6, texte.length / 12)) clearInterval(voix) }, 85)
  clearTimeout(auto); boite.style.setProperty('--lecture', lecture(texte) + 'ms')
  auto = setTimeout(function avancer() { if (!boite.hidden && clavier && document.activeElement === bSuite) auto = setTimeout(avancer, 1000); else suite() }, lecture(texte))
}

export function parler(...lignes) {
  return new Promise((fin) => {
    const ancien = apres; apres = fin; file = lignes.slice(1)
    const actif = document.activeElement
    afficher(lignes[0])
    // Au clavier, dans la boîte, le focus va sur « Suite », puis revient là où il était.
    if (clavier && !boite.hidden) { if (actif !== bSuite) retour = actif?.matches('.zone,#outils button') ? actif : null; bSuite.focus() }
    ancien?.()
  })
}
export const penser = (texte) => parler(['Vous', texte])

export function suite() {
  if (!parleur) return
  if (file.length) return afficher(file.shift())
  const auClavier = clavier && document.activeElement === bSuite
  boite.hidden = true; cacherBulle(); clearInterval(voix); clearTimeout(auto); parleur = null
  if (auClavier) (retour?.isConnected && !retour.hidden ? retour : $('.zone.sortie:not([hidden])') || $('.zone:not([hidden])'))?.focus()
  retour = null
  const f = apres; apres = null; f?.()
}
bSuite.addEventListener('click', suite)
export const parleEnCours = (nom) => parleur === nom

export function bruitage(texte) {
  const b = $('#bruit'); b.textContent = texte; b.classList.add('la')
  clearTimeout(minuteur); minuteur = setTimeout(() => b.classList.remove('la'), 1600)
}
