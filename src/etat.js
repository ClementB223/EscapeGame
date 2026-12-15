// La partie en cours, sauvegardée dans le navigateur.
const CLE = 'plat-du-jour'
const neuf = () => ({
  salle: 1,
  crans: 0, // salle 1 : crans du loquet ouverts
  sel: 0, // salle 2 : soucoupes de sel renversées
  ticket: false, // salle 3 : ticket de la table 7 noirci
  vus: [], // indices déjà commentés
  indices: {}, // palier d'indice atteint, par salle
  reglages: { simple: false, calme: matchMedia('(prefers-reduced-motion: reduce)').matches, reperes: false, son: true }
})

let lu = null
try { lu = JSON.parse(localStorage.getItem(CLE)) } catch { /* stockage bloqué : on joue sans sauvegarde */ }
export const etat = { ...neuf(), ...lu }

export function sauver() {
  try { localStorage.setItem(CLE, JSON.stringify(etat)) } catch { /* idem */ }
}
export function remettreAZero() {
  Object.assign(etat, neuf(), { reglages: etat.reglages })
  sauver()
}
export const partieEnCours = () => etat.salle > 1 || etat.crans > 0 || etat.vus.length > 0
export const vu = (id) => etat.vus.includes(id)
export function marquer(id) {
  if (!vu(id)) { etat.vus.push(id); sauver() }
}
