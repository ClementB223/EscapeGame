const CLE = 'plat-du-jour'
const neuf = () => ({ salle: 1, temps: 15 * 60, crans: 0, sel: 0, ticket: false, vus: [], indices: {}, reglages: { simple: false, calme: matchMedia('(prefers-reduced-motion: reduce)').matches, reperes: false, son: true } })
let lu = null
try { lu = JSON.parse(localStorage.getItem(CLE)) } catch { /* stockage bloqué : on joue sans sauvegarde */ }
export const etat = { ...neuf(), ...(lu || {}) }
export const partieEnCours = () => etat.salle > 1 || etat.crans > 0 || etat.vus.length > 0
export function sauver() { try { localStorage.setItem(CLE, JSON.stringify(etat)) } catch { /* idem */ } }
export function remettreAZero() { const r = etat.reglages; Object.assign(etat, neuf(), { reglages: r }); sauver() }
export const vu = (id) => etat.vus.includes(id)
export function marquer(id) { if (!vu(id)) { etat.vus.push(id); sauver() } }
