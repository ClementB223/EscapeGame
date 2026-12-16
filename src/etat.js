const CLE = 'plat-du-jour'
const neuf = () => ({ salle: 1, temps: 15 * 60, crans: 0, sel: 0, ticket: false, vus: [], indices: {}, demandes: 0, conduits: null, evier: null, vanne: null, reglages: { simple: false, calme: matchMedia('(prefers-reduced-motion: reduce)').matches, reperes: false, son: true, volume: 1 } })
let lu = null
try { lu = JSON.parse(localStorage.getItem(CLE)) } catch { /* stockage bloqué : on joue sans sauvegarde */ }
// Une sauvegarde abîmée (vieille version, champ vide, valeur absurde) ne doit jamais empêcher de jouer :
// chaque champ est vérifié, sinon il reprend sa valeur de départ.
function valider(l) {
  const ok = neuf(), n = neuf()
  if (!l || typeof l !== 'object') return ok
  const entier = (v, min, max) => Number.isInteger(v) && v >= min && v <= max
  if (entier(l.salle, 1, 8)) ok.salle = l.salle
  if (typeof l.temps === 'number' && Number.isFinite(l.temps)) ok.temps = Math.max(0, Math.min(n.temps, l.temps))
  if (entier(l.crans, 0, 3)) ok.crans = l.crans
  if (entier(l.sel, 0, 3)) ok.sel = l.sel
  ok.ticket = l.ticket === true
  if (Array.isArray(l.vus)) ok.vus = l.vus.filter((v) => typeof v === 'string')
  if (l.indices && typeof l.indices === 'object') for (const [k, v] of Object.entries(l.indices)) if (entier(v, 0, 10)) ok.indices[k] = v
  if (entier(l.demandes, 0, 1000)) ok.demandes = l.demandes
  if (l.conduits && typeof l.conduits === 'object') ok.conduits = l.conduits // la salle des conduits le revérifie
  // Ce qui est fait dans l'évier et à la vanne : chaque salle relit et revérifie ses propres champs.
  for (const k of ['evier', 'vanne']) if (l[k] && typeof l[k] === 'object') ok[k] = l[k]
  if (l.reglages && typeof l.reglages === 'object') for (const k in n.reglages) if (typeof l.reglages[k] === typeof n.reglages[k]) ok.reglages[k] = l.reglages[k]
  ok.reglages.volume = Math.max(0, Math.min(1, Number(ok.reglages.volume) || 0)) // un nombre de 0 à 1
  return ok
}
export const etat = valider(lu)
// Ce qui ne se sauvegarde pas : la partie vient de se terminer (temps écoulé). Plus rien ne doit la faire avancer.
export const partie = { finie: false }
// Une partie perdue (chrono à zéro) n'est pas « en cours » : on ne propose pas de la reprendre.
export const partieEnCours = () => etat.temps > 0 && (etat.salle > 1 || etat.crans > 0 || etat.vus.length > 0)
export function sauver() { try { localStorage.setItem(CLE, JSON.stringify(etat)) } catch { /* idem */ } }
export function remettreAZero() { const r = etat.reglages; Object.assign(etat, neuf(), { reglages: r }); sauver() }
export const vu = (id) => etat.vus.includes(id)
export function marquer(id) { if (!vu(id)) { etat.vus.push(id); sauver() } }
