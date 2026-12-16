// Bruitages fabriqués en direct (Web Audio) ; l'ambiance de fond est un fichier (public/son/ambiance.mp3),
// déjà sous-marine, elle ne passe pas par le filtre d'etouffer (les bruitages, si).
import { etat } from './etat.js'
let ctx, maitre, filtre, souffle, lance = false
// Ouvrir la carte son et fabriquer le bruit de fond prend un instant : on le fait pendant le chargement (contexte en
// veille, sans aucun son), pour que le clic sur « S'échapper » ne fige pas l'écran.
function preparer() {
  if (ctx) return
  ctx = new AudioContext()
  maitre = ctx.createGain(); maitre.gain.value = etat.reglages.son ? 0.8 : 0; maitre.connect(ctx.destination)
  filtre = ctx.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 420; filtre.connect(maitre)
  const b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = b.getChannelData(0)
  let v = 0
  for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = v * 5 }
  souffle = b
}
;(window.requestIdleCallback || setTimeout)(() => { try { preparer() } catch { /* sans son */ } })
export function allumer() {
  preparer(); ctx.resume()
  if (lance) return
  lance = true
  const piste = new Audio('/son/ambiance.mp3'); piste.loop = true
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.9, ctx.currentTime + 3) // entrée en fondu
  ctx.createMediaElementSource(piste).connect(g).connect(maitre); piste.play().catch(() => {}) // déjà sous-marine : pas de filtre en plus
}
export function couper(oui) { if (maitre) maitre.gain.setTargetAtTime(oui ? 0 : 0.8, ctx.currentTime, 0.05) }
// Hors de l'eau, on entend de nouveau les aigus.
export function etouffer(hz) { if (filtre) filtre.frequency.exponentialRampToValueAtTime(hz, ctx.currentTime + 1.6) }
function note(type, f0, f1, duree, vol, retard = 0) {
  if (!ctx) return
  const t = ctx.currentTime + retard, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duree)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  o.connect(g).connect(maitre); o.start(t); o.stop(t + duree + 0.05)
}
function bruit(duree, vol, freq, retard = 0) {
  if (!ctx) return
  const t = ctx.currentTime + retard, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter()
  s.buffer = souffle; f.type = 'bandpass'; f.frequency.value = freq
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  s.connect(f).connect(g).connect(maitre); s.start(t, Math.random() * 2, duree)
}
export const sons = {
  bulle: (k = 1) => note('sine', 260 / k, 900 / k, 0.13, 0.2),
  grosseBulle: () => { note('sine', 70, 240, 0.5, 0.5); bruit(0.5, 0.8, 300) },
  tinte: () => note('triangle', 1900, 1700, 0.25, 0.07),
  cran: () => { note('square', 180, 70, 0.09, 0.22); note('triangle', 900, 500, 0.3, 0.16, 0.02); bruit(0.12, 2, 1400) },
  papier: () => bruit(0.14, 1.6, 2600),
  pas: () => { note('sine', 85, 45, 0.18, 0.5); note('sine', 80, 42, 0.18, 0.4, 0.55) },
  plouf: () => { bruit(0.9, 3, 800); note('sine', 400, 60, 0.4, 0.4) },
  sel: () => { for (let i = 0; i < 12; i++) bruit(0.08, 1.5, 4000 + Math.random() * 2500, i * 0.07) },
  clapot: () => bruit(0.25, 2.2, 700),
  bouchon: () => { note('sine', 120, 520, 0.16, 0.5, 0); bruit(0.7, 2, 500, 0.1) },
  vapeur: () => { bruit(1.3, 4, 5200); bruit(0.8, 2, 2500) },
  // Chacun sa voix : le poisson couine, le homard bougonne, le chef gronde.
  parle: (nom) => { const f = { Vous: 430, 'Le homard': 170, 'Le chef': 85, 'La crevette': 640 }[nom] ?? 200; note('square', f * (0.95 + Math.random() * 0.1), f * 0.9, 0.05, 0.035) }
}
let tension
export function tendre(k) {
  if (!ctx) return
  if (k === null) { tension?.o.stop(); tension = null; return }
  if (!tension) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; g.gain.value = 0.05; o.connect(g).connect(maitre); o.start(); tension = { o } }
  tension.o.frequency.value = 90 + k * 190
}
