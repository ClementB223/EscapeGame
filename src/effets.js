// Effets dessinés au canvas, à 12 images par seconde : bulles, eau vue en coupe, particules.
// Les couleurs viennent des variables de style.css (--blanc, --eau...).
import { plan, couleur, L, H } from './scene.js'
import { chaqueImage } from './temps.js'
import { etat } from './etat.js'

function toile(nom, z, prof) {
  const c = document.createElement('canvas')
  c.width = L; c.height = H
  plan(nom, prof, z).append(c)
  return c.getContext('2d')
}
// Remplit le tracé en cours avec une couleur et une opacité.
function remplir(g, nom, alpha = 1) {
  g.globalAlpha = alpha; g.fillStyle = couleur(nom); g.fill(); g.globalAlpha = 1
}
// Un rond coupé aux ciseaux : jamais parfait.
function rond(g, x, y, r, cotes, graine, bosse) {
  g.beginPath()
  for (let i = 0; i < cotes; i++) {
    const a = i / cotes * 6.283 + graine, k = r * (1 + bosse * Math.sin(graine * 5 + i * 2.2))
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k)
  }
  g.closePath()
}
const hasard = (a, b) => a + Math.random() * (b - a)

// --- Bulles : un flux qui part de « source » et éclate à source.haut ---
// source.plafond : hauteur où éclatent les petites gerbes.
export function bulles(z, source, profondeur = 0) {
  const g = toile('bulles', z, profondeur), liste = [], flux = { debit: 1 }
  let prochaine = 0
  const dessiner = (b) => {
    rond(g, b.x + 4, b.y + 5, b.r, 9, b.g, 0.09); remplir(g, 'fonce', 0.45)
    rond(g, b.x, b.y, b.r, 9, b.g, 0.09); remplir(g, 'blanc', b.r > 20 ? 0.3 : 0.16)
    g.lineWidth = Math.max(2, b.r * 0.1); g.strokeStyle = couleur('blanc'); g.stroke()
    if (b.r > 7) { rond(g, b.x - b.r * 0.35, b.y - b.r * 0.38, b.r * 0.2, 9, b.g + 2, 0.09); remplir(g, 'blanc') }
  }
  const ajouter = (b) => liste.push({ g: Math.random() * 9, vx: 0, t: 0, v: hasard(190, 280), haut: source.haut, ...b })

  chaqueImage((t, dt) => {
    g.clearRect(0, 0, L, H)
    if (t > prochaine && flux.debit > 0) {
      ajouter({ x: source.x + hasard(-17, 17), y: source.y, r: hasard(4, 11) })
      prochaine = t + 0.16
    }
    for (let i = liste.length - 1; i >= 0; i--) {
      const b = liste[i]
      b.t += dt
      b.y -= b.v * dt
      b.x += (b.vx + Math.sin(b.t * 5 + b.g) * 26) * dt
      b.vx *= 0.9
      if (b.y < b.haut) { liste.splice(i, 1); b.fin?.(b) } else dessiner(b)
    }
  })

  return Object.assign(flux, {
    grosse: (r, haut) => new Promise((fin) => ajouter({ x: source.x, y: source.y, r, v: 560, haut, fin })),
    eclater: (x, y, n = 14) => { for (let i = 0; i < n; i++) ajouter({ x, y, r: hasard(4, 14), vx: hasard(-310, 310), haut: source.plafond ?? 60 }) },
    souffler: (x, y) => ajouter({ x, y, r: hasard(4, 8), haut: source.plafond ?? 100 })
  })
}

// --- Eau d'un bac vu en coupe. « r » = [x, y, largeur, hauteur], modifiable pour faire monter le niveau ---
export function eau(z, prof, r) {
  const g = toile('eau', z, prof), e = { agite: 0, sel: 0, centre: r[0] + r[2] / 2 }
  // Trois couches : écume, eau, profondeur. [décalage, couleur, opacité, vitesse]
  const COUCHES = [[0, 'blanc', 0.5, 1.3], [7, 'eau-fonce', 0.42, 1.3], [34, 'petrole', 0.35, -0.9]]
  chaqueImage((t) => {
    g.clearRect(0, 0, L, H)
    e.agite *= 0.9
    const [x, y, w, h] = r, tt = etat.reglages.calme ? 0 : t
    for (const [dy, teinte, alpha, v] of COUCHES) {
      g.beginPath(); g.moveTo(x, y + h)
      for (let k = 0; k <= w + 27; k += 28) {
        const i = Math.min(k, w)
        const pres = Math.exp(-(((x + i - e.centre) / 190) ** 2))
        g.lineTo(x + i, y + dy + Math.sin(i * 0.018 + tt * v * 2) * 6 + Math.sin(i * 0.047 - tt * 3) * 2 + Math.sin(i * 0.05 + t * 14) * e.agite * 34 * pres)
      }
      g.lineTo(x + w, y + h); g.closePath()
      if (dy === 0) {
        // L'écume : une bande claire découpée par la vague.
        g.save(); g.clip(); g.globalAlpha = alpha; g.fillStyle = couleur(teinte); g.fillRect(x, y - 60, w, 110); g.restore()
        continue
      }
      if (dy === 7) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(); g.restore() }
      remplir(g, teinte, alpha)
    }
    if (e.sel > 0) { g.globalAlpha = 0.13 * e.sel; g.fillStyle = couleur('blanc'); g.fillRect(x, y + 14, w, h - 14); g.globalAlpha = 1 }
  })
  return e
}

// --- Particules de papier : sel, vapeur, éclaboussures. « c » et « bord » sont des noms de couleur ---
export function particules(z, prof) {
  const g = toile('particules', z, prof), liste = []
  chaqueImage((t, dt) => {
    g.clearRect(0, 0, L, H)
    for (let i = liste.length - 1; i >= 0; i--) {
      const p = liste[i]
      p.t += dt
      if (p.t > p.vie || p.y > (p.bas ?? H)) { liste.splice(i, 1); continue }
      p.vy += p.g * dt; p.vx += (p.vent || 0) * dt
      p.x += p.vx * dt; p.y += p.vy * dt
      const k = p.t / p.vie, r = p.r * (1 + k * (p.enfle || 0))
      // Disparaît par paliers, comme un papier qu'on retire.
      const fondu = k > 0.65 ? Math.round((1 - k) / 0.35 * 4) / 4 : 1
      if (p.ombre) { rond(g, p.x + 5, p.y + 7, r, p.cotes, p.a, 0.16); remplir(g, 'fonce', 0.35 * fondu) }
      rond(g, p.x, p.y, r, p.cotes, p.a, 0.16); remplir(g, p.c, fondu)
      if (p.bord) { g.globalAlpha = fondu; g.lineWidth = 3; g.strokeStyle = couleur(p.bord); g.stroke(); g.globalAlpha = 1 }
    }
  })
  const un = (p) => liste.push({ t: 0, vx: 0, vy: 0, g: 0, vie: 1, r: 8, a: hasard(0, 6), c: 'blanc', cotes: 5, ...p })
  return {
    un,
    gerbe: (x, y, n = 16, haut = 420) => {
      for (let i = 0; i < n; i++) un({ x: x + hasard(-40, 40), y, vx: hasard(-190, 190), vy: -hasard(haut * 0.5, haut), g: 1100, vie: hasard(0.5, 0.9), r: hasard(5, 13), c: Math.random() < 0.6 ? 'blanc' : 'eau' })
    },
    sel: (x, y, bas) => {
      for (let i = 0; i < 70; i++) setTimeout(() => un({ x: x + hasard(-30, 70), y, vx: hasard(-30, 110), vy: 40, g: 260, vie: 2.4, r: hasard(3, 8), cotes: 4, bas }), i * 16)
    },
    // La hotte aspire : toute vapeur dérive vers la droite.
    vapeur: (x, y, n = 1, r = 20) => {
      for (let i = 0; i < n; i++) un({ x: x + hasard(-16, 16), y: y + hasard(-8, 8), vx: 20, vent: 62, vy: -hasard(170, 215), vie: hasard(1.6, 1.9), r: hasard(r * 0.7, r), enfle: 1.3, cotes: 9, ombre: true, bord: 'papier-ombre' })
    }
  }
}
