// La boîte de dialogue en bas de l'écran, et les bruitages écrits ([PLOUF]).
import { sons } from './son.js'
import { $ } from './scene.js'
const boite = $('#parole'), dit = $('#dit'), qui = $('#qui'), bSuite = $('#suite')

// Vrai quand la dernière action vient du clavier.
let clavier = false
addEventListener('keydown', () => { clavier = true }, true)
addEventListener('pointerdown', () => { clavier = false }, true)

let file = [], apres = null, voix = 0, retour = null, minuteur

function afficher([nom, texte]) {
  qui.textContent = nom; boite.dataset.qui = nom; dit.textContent = texte
  boite.hidden = false
  boite.classList.remove('entre'); void boite.offsetWidth; boite.classList.add('entre') // relance l'animation
  clearInterval(voix)
  let n = 0
  voix = setInterval(() => { sons.parle(); if (++n > Math.min(7, texte.length / 12)) clearInterval(voix) }, 85)
  bSuite.textContent = file.length ? 'Suite' : "D'accord"
}

// parler([qui, texte], [qui, texte]...) : se résout quand la dernière réplique est fermée.
export function parler(...lignes) {
  return new Promise((fin) => {
    const ancien = apres
    apres = fin; file = lignes.slice(1)
    const actif = document.activeElement
    afficher(lignes[0])
    // Au clavier, le focus va sur « Suite », puis revient là où il était.
    if (clavier) {
      if (actif !== bSuite) retour = actif?.matches('.zone,#outils button') ? actif : null
      bSuite.focus()
    }
    ancien?.()
  })
}

export function suite() {
  if (boite.hidden) return
  if (file.length) return afficher(file.shift())
  const auClavier = clavier && document.activeElement === bSuite
  boite.hidden = true
  clearInterval(voix)
  if (auClavier) (retour?.isConnected && !retour.hidden ? retour : $('.zone.sortie:not([hidden])') || $('.zone:not([hidden])'))?.focus()
  retour = null
  const f = apres
  apres = null
  f?.()
}
bSuite.addEventListener('click', suite)
export const parleEnCours = (nom) => !boite.hidden && boite.dataset.qui === nom

export function bruitage(texte) {
  const b = $('#bruit')
  b.textContent = texte
  b.classList.add('la')
  clearTimeout(minuteur)
  minuteur = setTimeout(() => b.classList.remove('la'), 1600)
}
