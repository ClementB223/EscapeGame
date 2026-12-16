// Le chrono : 15 minutes avant que la table 7 soit servie. Il est sauvegardé avec la partie.
import { etat, sauver } from './etat.js'
import { sons } from './son.js'
import { cinema } from './scene.js'
export const DUREE = 15 * 60
const el = document.querySelector('#chrono'), chiffres = el.querySelector('b')
let actif = false, dernier = 0, vu = -1, auBout = null

function afficher() {
  const s = Math.ceil(etat.temps)
  if (s === vu) return
  vu = s
  chiffres.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  el.classList.toggle('presse', s <= 180); el.classList.toggle('urgent', s <= 60)
  el.classList.remove('tic'); void el.offsetWidth; if (s <= 60) el.classList.add('tic')
  if (s <= 10 && s > 0) sons.tinte()
  if (s % 5 === 0) sauver()
}
setInterval(() => {
  const now = performance.now(), dt = (now - dernier) / 1000; dernier = now
  if (!actif || cinema.actif) return // le temps s'arrête pendant les cinématiques : on ne peut rien y faire
  etat.temps = Math.max(0, etat.temps - dt); afficher()
  if (etat.temps <= 0) { actif = false; sauver(); auBout?.() }
}, 200)
export function demarrer(fin) { auBout = fin; dernier = performance.now(); actif = etat.temps > 0; el.hidden = false; afficher(); if (!actif) fin() }
export function arreter() { actif = false; sauver() }
export const ecoule = () => DUREE - etat.temps
