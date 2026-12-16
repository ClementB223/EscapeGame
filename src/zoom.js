const d = document.querySelector('#zoom')
const VUES = {
  carte: ['La carte postale', '<img src="/img/s1/carte_zoom.webp" alt="Le restaurant vu depuis la mer. Sous le quai, une sortie d\'eau est fermée par une grille en losange.">'],
  ardoise: ["Le reflet de l'ardoise", `
    <div class="ardoise" role="img" aria-label="Ardoise vue à l'envers dans la vitre. On y lit : Plat du jour, table 7. La dernière ligne est cachée par une antenne du homard.">
      <div class="craie"><i>Plat du jour</i><b>Table 7</b><em>poisson et homard grillés</em></div>
      <svg viewBox="0 0 900 560"><path d="M-20 420C160 318 420 282 640 292S850 330 930 300L930 372C850 402 740 382 640 372 420 356 190 392-20 500Z"/><path class="chant" d="M-20 420C160 318 420 282 640 292S850 330 930 300"/></svg>
    </div>`],
  horloge: ["L'horloge des marées", '<img src="/img/s2/horloge_zoom.webp" alt="Une horloge sans chiffres. Sa grosse flèche pointe vers le bas, et l\'eau gravée est basse : la marée descend.">'],
  verres: ['Deux verres, deux olives', '<img src="/img/s2/verres_zoom.webp" alt="Dans le premier verre, l\'olive est au fond. Dans le second, au bord couvert de gros sel, la même olive flotte.">'],
  note: ['Une note au mur', `<div class="note"><p>Passage du plombier</p><p><b>Eau chaude :</b> retour à l'aquarium.</p><p><b>Eau froide :</b> rejet à la mer.</p><p>Ne pas confondre. On a déjà servi de la bisque à des touristes.</p></div>`]
}
export function zoomer(nom) {
  const [titre, html] = VUES[nom]
  d.querySelector('h2').textContent = titre
  d.querySelector('#zoom-corps').innerHTML = html
  d.showModal()
  return new Promise((r) => d.addEventListener('close', r, { once: true }))
}
for (const x of document.querySelectorAll('dialog')) {
  if (x.id === 'panne') { x.addEventListener('cancel', (e) => e.preventDefault()); continue } // seul « Réessayer » en sort
  x.addEventListener('click', (e) => { if (e.target === x || e.target.closest('[data-fermer]')) x.close() })
}
