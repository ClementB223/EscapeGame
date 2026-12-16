// Eau d'un bac vu en coupe, et particules de papier (sel, vapeur, éclaboussures).
import { plan, L, H } from './scene.js'
import { chaqueImage } from './temps.js'
import { etat } from './etat.js'
import { rendu3d } from './trois.js'
function toile(nom, z, prof) {
  const c = document.createElement('canvas'); c.width = L; c.height = H
  if (rendu3d()) rendu3d().toile(c, z); else plan(nom, prof, z).append(c)
  return c.getContext('2d')
}

// « r » = [x, y, largeur, hauteur], modifiable pour faire monter le niveau.
export function eau(z, prof, r) {
  const g = toile('eau', z, prof), e = { agite: 0, sel: 0, centre: r[0] + r[2] / 2 }
  chaqueImage((t) => {
    g.clearRect(0, 0, L, H); e.agite *= 0.9
    const [x, y, w, h] = r
    const tt = etat.reglages.calme ? 0 : t
    for (const [dy, teinte, v] of [[0, 'rgba(233,223,203,.5)', 1.3], [7, 'rgba(46,104,116,.42)', 1.3], [34, 'rgba(18,52,61,.35)', -0.9]]) {
      g.beginPath(); g.moveTo(x, y + h)
      for (let k = 0; k <= w + 27; k += 28) {
        const i = Math.min(k, w)
        const pres = Math.exp(-(((x + i - e.centre) / 190) ** 2))
        g.lineTo(x + i, y + dy + Math.sin(i * 0.018 + tt * v * 2) * 6 + Math.sin(i * 0.047 - tt * 3) * 2 + Math.sin(i * 0.05 + t * 14) * e.agite * 34 * pres)
      }
      g.lineTo(x + w, y + h); g.closePath()
      if (dy === 0) { g.save(); g.clip(); g.fillStyle = teinte; g.fillRect(x, y - 60, w, 110); g.restore() } else { if (dy === 7) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(); g.restore() } g.fillStyle = teinte; g.fill() }
    }
    if (e.sel > 0) { g.fillStyle = `rgba(234,223,203,${0.13 * e.sel})`; g.fillRect(x, y + 14, w, h - 14) }
  })
  return e
}

export function particules(z, prof) {
  const g = toile('particules', z, prof), liste = []
  chaqueImage((t, dt) => {
    g.clearRect(0, 0, L, H)
    for (let i = liste.length - 1; i >= 0; i--) {
      const p = liste[i]; p.t += dt
      if (p.t > p.vie || p.y > (p.bas ?? H)) { liste.splice(i, 1); p.fin?.(); continue }
      p.vy += p.g * dt; p.vx += (p.vent || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt
      const k = p.t / p.vie, r = p.r * (1 + k * (p.enfle || 0)), n = p.cotes || 5
      if (p.goutte) { // une goutte d'eau : effilée vers l'arrière de sa course, un bord sombre, un éclat clair
        const a = Math.atan2(p.vy, p.vx), l = r * (1.6 + Math.min(1.6, Math.hypot(p.vx, p.vy) / 450))
        g.save(); g.translate(p.x, p.y); g.rotate(a); g.globalAlpha = k > 0.8 ? 0.5 : 1
        g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-r * 0.4, -r, r * 0.2, -r * 0.9); g.arc(r * 0.2, 0, r * 0.9, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(-r * 0.4, r, -l, 0); g.closePath()
        g.fillStyle = p.c; g.fill(); g.lineWidth = 2; g.strokeStyle = p.bord || '#1E4652'; g.stroke()
        g.beginPath(); g.ellipse(r * 0.1, -r * 0.3, r * 0.5, r * 0.2, 0, 0, 7); g.fillStyle = p.clair || '#F1EBDA'; g.fill(); g.restore(); continue
      }
      const trace = () => { g.beginPath(); for (let j = 0; j < n; j++) { const a = j / n * 6.283 + p.a, q = r * (1 + 0.16 * Math.sin(p.a * 5 + j * 2.1)); g[j ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * q, p.y + Math.sin(a) * q) } g.closePath() }
      g.globalAlpha = k > 0.65 ? Math.round((1 - k) / 0.35 * 4) / 4 : 1
      if (p.ombre) { g.save(); g.translate(5, 7); trace(); g.fillStyle = 'rgba(11,34,41,.35)'; g.fill(); g.restore() }
      trace(); g.fillStyle = p.c; g.fill(); if (p.bord) { g.lineWidth = 3; g.strokeStyle = p.bord; g.stroke() }
    }
    g.globalAlpha = 1
  })
  const R = (a, b) => a + Math.random() * (b - a)
  const un = (p) => liste.push({ t: 0, vx: 0, vy: 0, g: 0, vie: 1, r: 8, a: R(0, 6), c: '#EADFCB', ...p })
  return {
    un,
    gerbe: (x, y, n = 16, haut = 420) => { for (let i = 0; i < n; i++) un({ x: x + R(-40, 40), y, vx: R(-190, 190), vy: -R(haut * 0.5, haut), g: 1100, vie: R(0.5, 0.9), r: R(5, 13), c: Math.random() < 0.6 ? '#EADFCB' : '#3B7480' }) },
    sel: (x, y, bas) => { for (let i = 0; i < 70; i++) setTimeout(() => un({ x: x + R(-30, 70), y, vx: R(-30, 110), vy: 40, g: 260, vie: 2.4, r: R(3, 8), cotes: 4, bas }), i * 16) },
    // La hotte aspire : toute vapeur dérive vers la droite.
    vapeur: (x, y, n = 1, r = 20) => { for (let i = 0; i < n; i++) un({ x: x + R(-16, 16), y: y + R(-8, 8), vx: 20, vent: 62, vy: -R(170, 215), vie: R(1.6, 1.9), r: R(r * 0.8, r * 1.3), enfle: 2.4, cotes: 11, c: 'rgba(234,223,203,.22)', bord: 'rgba(234,223,203,.35)' }) }
  }
}
