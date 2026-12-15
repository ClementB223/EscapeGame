// Bulles en papier découpé, dessinées à 12 images par seconde.
import { plan, L, H } from './scene.js'
import { rendu3d } from './trois.js'
import { chaqueImage } from './temps.js'
const BLANC = '#EADFCB'

// « plafond » : la surface, où éclatent les bulles des petites gerbes.
export function bulles(z, source, profondeur = 0) {
  const c = document.createElement('canvas')
  c.width = L; c.height = H
  if (rendu3d()) rendu3d().toile(c, z); else plan('bulles', profondeur, z).append(c)
  const g = c.getContext('2d'), liste = [], flux = { debit: 1 }
  let prochaine = 0

  // Un rond coupé aux ciseaux : neuf côtés, jamais parfait.
  const rond = (x, y, r, graine) => {
    g.beginPath()
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283, k = r * (1 + 0.09 * Math.sin(graine * 7 + i * 2.4))
      g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k)
    }
    g.closePath()
  }
  const dessiner = (b) => {
    rond(b.x + 4, b.y + 5, b.r, b.g); g.fillStyle = 'rgba(11,34,41,.45)'; g.fill()
    rond(b.x, b.y, b.r, b.g); g.fillStyle = b.r > 20 ? 'rgba(234,223,203,.3)' : 'rgba(234,223,203,.16)'; g.fill()
    g.lineWidth = Math.max(2, b.r * 0.1); g.strokeStyle = BLANC; g.stroke()
    if (b.r > 7) { rond(b.x - b.r * 0.35, b.y - b.r * 0.38, b.r * 0.2, b.g + 2); g.fillStyle = BLANC; g.fill() }
  }
  const ajouter = (b) => liste.push({ g: Math.random() * 9, vx: 0, t: 0, v: 190 + Math.random() * 90, haut: source.haut, ...b })

  chaqueImage((t, dt) => {
    g.clearRect(0, 0, L, H)
    if (t > prochaine && flux.debit > 0) {
      ajouter({ x: source.x + (Math.random() - 0.5) * 34, y: source.y, r: 4 + Math.random() * 7 })
      prochaine = t + 0.16
    }
    for (let i = liste.length - 1; i >= 0; i--) {
      const b = liste[i]
      b.t += dt; b.y -= b.v * dt; b.x += (b.vx + Math.sin(b.t * 5 + b.g) * 26) * dt; b.vx *= 0.9
      if (b.y < b.haut) { liste.splice(i, 1); b.fin?.(b) } else dessiner(b)
    }
  })

  return Object.assign(flux, {
    grosse: (r, haut) => new Promise((fin) => ajouter({ x: source.x, y: source.y, r, v: 560, haut, fin })),
    eclater: (x, y, n = 14) => { for (let i = 0; i < n; i++) ajouter({ x, y, r: 4 + Math.random() * 10, vx: (Math.random() - 0.5) * 620, haut: source.plafond ?? 60 }) },
    souffler: (x, y) => ajouter({ x, y, r: 4 + Math.random() * 4, haut: source.plafond ?? 100 })
  })
}
