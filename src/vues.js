// Les gros plans (indices à lire) et la « Mémoire de poisson » (revoir les salles passées).
import { $ } from './scene.js'
import { etat } from './etat.js'

const VUES = {
  carte: ['La carte postale', '<img src="/img/s1/carte_zoom.webp" alt="Le restaurant vu depuis la mer. Sous le quai, une sortie d\'eau est fermée par une grille en losange.">'],
  ardoise: ["Le reflet de l'ardoise", `
    <div class="ardoise" role="img" aria-label="Ardoise vue à l'envers dans la vitre. On y lit : Plat du jour, table 7. La dernière ligne est cachée par une antenne du homard.">
      <div class="craie"><i>Plat du jour</i><b>Table 7</b><em>homard grillé</em></div>
      <svg viewBox="0 0 900 560"><path d="M-20 420C160 318 420 282 640 292S850 330 930 300L930 372C850 402 740 382 640 372 420 356 190 392-20 500Z"/><path class="chant" d="M-20 420C160 318 420 282 640 292S850 330 930 300"/></svg>
    </div>`],
  horloge: ["L'horloge des marées", '<img src="/img/s2/horloge_zoom.webp" alt="Une horloge sans chiffres. Sa grosse flèche pointe vers le bas, et l\'eau gravée est basse : la marée descend.">'],
  verres: ['Deux verres, deux olives', '<img src="/img/s2/verres_zoom.webp" alt="Dans le premier verre, l\'olive est au fond. Dans le second, au bord couvert de gros sel, la même olive flotte.">'],
  note: ['Une note au mur', `<div class="note"><p>Passage du plombier</p><p><b>Eau chaude :</b> retour à l'aquarium.</p><p><b>Eau froide :</b> rejet à la mer.</p><p>Ne pas confondre. On a déjà servi de la bisque à des touristes.</p></div>`]
}

// Toutes les boîtes de dialogue se ferment en cliquant à côté ou sur [data-fermer].
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-fermer]')) d.close() })
}

export function zoomer(nom) {
  const d = $('#zoom'), [titre, html] = VUES[nom]
  d.querySelector('h2').textContent = titre
  $('#zoom-corps').innerHTML = html
  d.showModal()
  return new Promise((r) => d.addEventListener('close', r, { once: true }))
}

// Pour chaque salle : une capture (public/img/memoire/<n>.webp) et les indices qu'on peut y revoir,
// placés en % de l'image : [vue, nom, x, y, largeur, hauteur].
const SOUVENIRS = {
  1: { nom: "L'aquarium", alt: "L'aquarium. Derrière la vitre : une carte postale, un reflet d'ardoise.", vues: [['carte', 'La carte postale', 12.5, 20, 9.5, 13], ['ardoise', "Le reflet de l'ardoise", 32, 15, 15, 22]] },
  2: { nom: 'Le bar', alt: 'Le bar. Deux verres sur une planche, une horloge sans chiffres.', vues: [['horloge', "L'horloge", 73, 9, 13, 23], ['verres', 'Les deux verres', 40, 30, 20, 21]] },
  3: { nom: 'La cuisine', alt: 'La cuisine. Une note est aimantée au mur.', vues: [['note', 'La note au mur', 4, 20, 11, 24]] }
}
function bouton(texte, action) {
  const b = document.createElement('button')
  b.type = 'button'; b.textContent = texte
  b.addEventListener('click', action)
  return b
}
function montrer(n) {
  const s = SOUVENIRS[n], corps = $('#memoire-corps')
  corps.innerHTML = `<img src="/img/memoire/${n}.webp" alt="${s.alt}">`
  for (const [vue, nom, x, y, w, h] of s.vues) {
    const b = bouton('', () => zoomer(vue))
    b.className = 'souvenir'; b.setAttribute('aria-label', 'Revoir : ' + nom)
    Object.assign(b.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' })
    corps.append(b)
  }
  for (const b of $('#memoire-salles').children) b.setAttribute('aria-pressed', b.dataset.n === String(n))
}
export function seSouvenir() {
  const onglets = $('#memoire-salles')
  onglets.innerHTML = ''
  const dispo = [1, 2, 3].filter((n) => n < etat.salle)
  for (const n of dispo) {
    const b = bouton(SOUVENIRS[n].nom, () => montrer(n))
    b.dataset.n = n
    onglets.append(b)
  }
  montrer(dispo[0])
  $('#memoire').showModal()
}
