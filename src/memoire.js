// « Mémoire de poisson » : revoir les salles passées. On regarde, on ne touche plus à rien.
import { etat } from './etat.js'
import { zoomer } from './zoom.js'
const d = document.querySelector('#memoire'), corps = d.querySelector('#memoire-corps'), onglets = d.querySelector('#memoire-salles')
const SALLES = {
  1: { nom: "L'aquarium", alt: "L'aquarium. Derrière la vitre : une carte postale, un reflet d'ardoise.", vues: [['carte', 'La carte postale', 12.5, 20, 9.5, 13], ['ardoise', "Le reflet de l'ardoise", 32, 15, 15, 22]] },
  2: { nom: 'Le bar', alt: 'Le bar. Deux verres sur une planche, une horloge sans chiffres.', vues: [['horloge', "L'horloge", 73, 9, 13, 23], ['verres', 'Les deux verres', 40, 30, 20, 21]] },
  3: { nom: 'La cuisine', alt: 'La cuisine. Une note est aimantée au mur.', vues: [['note', 'La note au mur', 4, 20, 11, 24]] }
}
const bouton = (texte, action) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = texte; b.addEventListener('click', action); return b }
function montrer(n) {
  const s = SALLES[n]
  corps.innerHTML = `<img src="/img/memoire/${n}.webp" alt="${s.alt}">`
  for (const [vue, nom, x, y, w, h] of s.vues) {
    const b = bouton('', () => zoomer(vue)); b.className = 'souvenir'; b.setAttribute('aria-label', 'Revoir : ' + nom)
    Object.assign(b.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' }); corps.append(b)
  }
  for (const b of onglets.children) b.setAttribute('aria-pressed', b.dataset.n === String(n))
}
export function seSouvenir() {
  onglets.innerHTML = ''
  const dispo = [1, 2, 3].filter((n) => n < etat.salle)
  for (const n of dispo) { const b = bouton(SALLES[n].nom, () => montrer(n)); b.dataset.n = n; onglets.append(b) }
  montrer(dispo[0]); d.showModal()
}
