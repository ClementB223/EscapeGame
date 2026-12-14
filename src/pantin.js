// Pantins de papier : chaque pièce tourne autour de son attache.
import { image } from './scene.js'
export function pantin(parent, donnees, nom, echelle = 1) {
  const d = donnees[nom], el = document.createElement('div'); el.className = 'pantin'; parent.append(el)
  const pieces = {}
  for (const p of d.pieces) {
    const i = image(el, `/img/perso/${p.fichier.replace('.png', '.webp')}`, [p.x, p.y, p.w, p.h])
    i.style.transformOrigin = `${p.pivot[0]}px ${p.pivot[1]}px`; i.style.zIndex = p.z
    if (p.cache) i.style.visibility = 'hidden'
    pieces[p.nom] = i
  }
  el.style.width = d.w + 'px'; el.style.height = d.h + 'px'
  return {
    el, pieces, w: d.w * echelle, h: d.h * echelle,
    poser(x, y, rot = 0, sx = 1, s = 1) { el.style.transform = `translate(${x - d.w / 2}px,${y - d.h / 2}px) rotate(${rot}deg) scale(${sx * echelle * s},${echelle * s})` },
    tourner(nom, deg) { const p = pieces[nom]; if (p) p.style.transform = `rotate(${deg.toFixed(1)}deg)` },
    montrer(nom, oui) { const p = pieces[nom]; if (p) p.style.visibility = oui ? 'visible' : 'hidden' }
  }
}
