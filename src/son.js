// Le son du jeu. Trois musiques (public/son) : l'ambiance, la tension (les trois dernières minutes) et la fin (la mer),
// qui passent de l'une à l'autre en fondu. Les bruitages enregistrés (public/son/sfx) sont chargés pendant le
// chargement ; tant qu'un fichier manque, on le remplace par un bruitage fabriqué en direct (Web Audio).
import { etat } from './etat.js'
let ctx, maitre, filtre, souffle, lance = false
// Ouvrir la carte son et fabriquer le bruit de fond prend un instant : on le fait pendant le chargement (contexte en
// veille, sans aucun son), pour que le clic sur « S'échapper » ne fige pas l'écran.
function preparer() {
  if (ctx) return
  ctx = new AudioContext()
  maitre = ctx.createGain(); maitre.gain.value = niveau(); maitre.connect(ctx.destination)
  filtre = ctx.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 420; filtre.connect(maitre)
  const b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = b.getChannelData(0)
  let v = 0
  for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = v * 5 }
  souffle = b
  for (const [nom, f] of Object.entries(ECHANTILLONS)) {
    fetch('/son/sfx/' + f).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((t) => { tampons[nom] = t }).catch(() => {})
  }
}
const ECHANTILLONS = { bulle: 'bulle.mp3', grosseBulle: 'grosse_bulle.wav', cran: 'cran.wav', goutte: 'goutte.wav', vanne: 'vanne.mp3', transition: 'transition.wav', vapeur: 'vapeur.mp3' }
// Les bruitages enregistrés sont mixés bien plus fort que la musique : on les ramène à moitié (retour de test).
const SFX = 0.5
const tampons = {}
// Joue un bruitage enregistré ; faux s'il n'est pas (encore) là. duree : on le coupe en fondu au bout de ce temps.
function jouer(nom, { vol = 1, vitesse = 1, duree } = {}) {
  const b = tampons[nom]
  if (!ctx || !b || (!lance && ctx.state !== 'running')) return false // pas de son en attente avant le début du jeu
  const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain()
  vol *= SFX; s.buffer = b; s.playbackRate.value = vitesse; g.gain.setValueAtTime(vol, t)
  if (duree) { g.gain.setValueAtTime(vol, t + duree * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + duree) }
  s.connect(g).connect(maitre); s.start(t); if (duree) s.stop(t + duree + 0.05)
  return true
}
;(window.requestIdleCallback || setTimeout)(() => { try { preparer() } catch { /* sans son */ } })
// nom : la musique du moment où l'on reprend (l'ambiance, la tension, ou la fin).
export function allumer(nom = 'base') {
  try { preparer(); ctx.resume() } catch { return } // pas de son (navigateur, réglages) : on joue en silence
  if (lance) return musique(nom) // déjà allumé à l'accueil : on passe juste à la bonne musique
  lance = true
  musique(nom)
}
// --- Les musiques : une seule à la fois ; on passe de l'une à l'autre en fondu (2,5 s) ---
// [fichier, volume, début] : l'ambiance commence par plusieurs secondes presque muettes, on les saute au premier lancement.
// fin.mp3 est mixé ~11,5 dB plus fort que les autres musiques : 0,22 le ramène au niveau de l'ambiance.
const PISTES = { base: ['/son/ambiance.mp3', 0.9, 6.5], tension: ['/son/tension.mp3', 0.75], fin: ['/son/fin.mp3', 0.22] }
const pistes = {}
let enCours = null
// Recale une musique à l'instant t (s) du morceau, avec un très court fondu, pour qu'un temps fort tombe pile sur
// une action (la main du chef qui se referme). La lancer d'abord si ce n'est pas elle qui joue.
export function caler(nom, t) {
  if (!ctx || !lance) return
  musique(nom)
  const p = pistes[nom], g = p.g.gain, now = ctx.currentTime
  p.el.currentTime = t
  g.cancelScheduledValues(now); g.setValueAtTime(0.0001, now); g.exponentialRampToValueAtTime(PISTES[nom][1], now + 0.15)
}
// Le navigateur autorise-t-il déjà le son, sans attendre un geste ?
export const permis = () => ctx?.state === 'running'
// Pour le film d'ouverture : lancer une musique à l'instant t sans qu'on l'entende, puis la monter en duree secondes.
export function caleEnSilence(nom, t) {
  allumer(nom)
  const p = pistes[nom]; if (!ctx || !p) return
  p.el.currentTime = t; p.g.gain.cancelScheduledValues(ctx.currentTime); p.g.gain.setValueAtTime(0.0001, ctx.currentTime)
}
export function monter(nom, duree) {
  const p = pistes[nom]; if (!ctx || !p) return
  const g = p.g.gain, now = ctx.currentTime
  g.cancelScheduledValues(now); g.setValueAtTime(0.0001, now); g.linearRampToValueAtTime(PISTES[nom][1], now + duree)
}
export function musique(nom, duree = 2.5) { // duree : celle du fondu de sortie
  if (!ctx || !lance || nom === enCours) return
  const t = ctx.currentTime, ancien = enCours && pistes[enCours]
  if (ancien) {
    ancien.g.gain.cancelScheduledValues(t); ancien.g.gain.setValueAtTime(Math.max(0.0001, ancien.g.gain.value), t); ancien.g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
    setTimeout(() => { if (pistes[enCours] !== ancien) ancien.el.pause() }, duree * 1000 + 200)
  }
  enCours = nom
  if (!nom) return
  let p = pistes[nom]
  if (!p) {
    const el = new Audio(PISTES[nom][0]), g = ctx.createGain(); el.loop = true; el.currentTime = PISTES[nom][2] ?? 0; g.gain.value = 0.0001
    ctx.createMediaElementSource(el).connect(g).connect(maitre) // déjà sous-marines : pas de filtre en plus
    p = pistes[nom] = { el, g }
  }
  p.el.play().catch(() => {})
  p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(Math.max(0.0001, p.g.gain.value), t); p.g.gain.exponentialRampToValueAtTime(PISTES[nom][1], t + 3)
}
// Le volume général : le curseur des réglages (0 à 1), à zéro si le son est coupé.
export const niveau = () => etat.reglages.son ? 0.8 * etat.reglages.volume : 0
export function regler() { if (maitre) maitre.gain.setTargetAtTime(niveau(), ctx.currentTime, 0.05) }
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
  // Une attaque de quelques millisecondes : un bruit qui part d'un coup à plein volume fait « clac » dans le haut-parleur.
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  s.connect(f).connect(g).connect(maitre); s.start(t, Math.random() * 2, duree)
}
export const sons = {
  bulle: (k = 1) => jouer('bulle', { vol: 0.55, vitesse: (0.9 + Math.random() * 0.2) / k }) || note('sine', 260 / k, 900 / k, 0.13, 0.2),
  grosseBulle: () => jouer('grosseBulle', { vol: 0.8 }) || (note('sine', 70, 240, 0.5, 0.5), bruit(0.5, 0.8, 300)),
  // Retour de test : plus de sons synthétisés (sauf les voix). Ceux-ci passent par les bulles enregistrées, ou se taisent.
  tinte: () => jouer('bulle', { vol: 0.4, vitesse: 1.5 }),
  cran: () => jouer('cran', { vol: 0.75, duree: 1.3 }) || (note('square', 180, 70, 0.09, 0.22), note('triangle', 900, 500, 0.3, 0.16, 0.02), bruit(0.12, 2, 1400)),
  // Un volant, une vanne, un robinet qu'on tourne.
  vanne: () => jouer('vanne', { vol: 0.8 }) || note('triangle', 1900, 1700, 0.25, 0.07),
  // Le rideau entre deux salles.
  transition: () => jouer('transition', { vol: 0.7 }) || bruit(0.14, 1.6, 2600),
  // L'onde envoyée dans un conduit (salle des conduits seulement) ; on appuie sur un bouton de l'interface.
  goutte: () => jouer('goutte', { vol: 0.7, duree: 0.9 }),
  papier: () => {},
  // Un pas sourd, étouffé par la vitre : un bruit grave et court, sans glissando (sinon on croit entendre une bulle).
  pas: () => {},
  plouf: () => jouer('grosseBulle', { vol: 0.45, vitesse: 0.85 }),
  sel: () => {},
  clapot: (k = 1) => jouer('bulle', { vol: 0.25 * k, vitesse: 0.7 }),
  bouchon: () => jouer('bulle', { vol: 0.6, vitesse: 0.6 }),
  vapeur: () => jouer('vapeur', { vol: 0.75, duree: 3 }) || (bruit(1.3, 4, 5200), bruit(0.8, 2, 2500)),
  // Chacun sa voix : le poisson couine, le homard bougonne, le chef gronde.
  parle: (nom) => { const f = { Vous: 430, 'Le homard': 170, 'Le chef': 85, 'La crevette': 640 }[nom] ?? 200; note('square', f * (0.95 + Math.random() * 0.1), f * 0.9, 0.05, 0.035) }
}
