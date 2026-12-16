import { plan, ancres, retirerPlan, marges } from './scene.js'
import { charger, creerHeros, creerHomard, dire, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { anime, pause, sortie, chaqueImage } from './temps.js'
import { diorama } from './trois.js'
import { decorfin, REGLAGES } from './decorfin.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'
import { remettreAZero, etat } from './etat.js'
import { EQUIPE } from './equipe.js'
const $ = (s) => document.querySelector(s)

// Une image plein cadre (ardoise, assiette) ne couvre que le 16:9 : sur un écran plus large ou plus haut, on prolonge
// son fond jusqu'aux bords, et (fondu) ses bords s'y fondent, pour ne plus voir la salle derrière.
function etendre(p, couleur, fondu = false) {
  const m = marges(), fond = document.createElement('div')
  Object.assign(fond.style, { position: 'absolute', left: -m.x - 4 + 'px', top: -m.y - 4 + 'px', width: 1928 + 2 * m.x + 'px', height: 1088 + 2 * m.y + 'px', background: couleur })
  p.prepend(fond)
  const img = p.querySelector('img')
  if (fondu && img && (m.x > 1 || m.y > 1)) {
    const bord = 'transparent, #000 5%, #000 95%, transparent'
    img.style.maskImage = img.style.webkitMaskImage = m.x > 1 ? `linear-gradient(90deg, ${bord})` : `linear-gradient(${bord})`
  }
}
export async function mer() {
  const { poser } = await charger('fin')
  // --- Décor : le dessin 2D de la mer, en volume, au cadrage de l'aquarium (decorfin.js) ---
  const d = await diorama('fin', REGLAGES)
  await decorfin(d)
  const algues = Object.entries(d.n).filter(([nom]) => nom.startsWith('algue')).map(([, o]) => o)
  chaqueImage((t) => { if (!etat.reglages.calme) algues.forEach((a, i) => { a.rotation.z = a.userData.base.rotation.z + Math.sin(t * 1.1 + i) * 0.05 }) }) // mouvements réduits : les algues se tiennent tranquilles
  const b = bulles(3, { x: 0, y: 0, haut: 440, plafond: 440 }, 24); b.debit = 0
  const homard = creerHomard(2, 24, -900, 800, 0.62)
  homard.voir?.(false) // la caméra 3D voit plus large : il reste caché jusqu'à son entrée
  const heros = creerHeros(4, 24, [520, 540, 1640, 860], [200, 700], b.souffler)
  Object.assign(heros, { fixe: true, sens: 1 })
  const ardoise = poser('ardoise', 0, 8); ardoise.style.opacity = 0
  etendre(ardoise, 'radial-gradient(ellipse at 50% 40%, #12262D, #070D10 75%)', true)
  ardoise.insertAdjacentHTML('beforeend', '<div class="finale"><i>Plat du jour</i><b>Table 7</b><em>Poisson et homard grillés</em></div>')
  // Travelling final : les deux évadés nagent vers le large, la caméra les suit en plongeant vers le phare.
  async function travelling() {
    const cam = d.camera, p0 = cam.position.clone(), c0 = cam.cible.clone()
    const hx = heros.x, hy = heros.y, mx = homard.x, mp = homard.pied
    heros.fixe = true; heros.sens = 1; homard.libre = true; b.debit = 2
    sons.plouf(); bruitage('[ils nagent vers le large]')
    await anime(4.5, (k) => {
      heros.x = hx + 2000 * k; heros.y = hy - 260 * k + Math.sin(k * 14) * 18; heros.rot = -6 + Math.sin(k * 14) * 6
      homard.x = mx + 2200 * k - 120 * Math.max(0, 0.3 - k); homard.pied = mp - 200 * k
      cam.position.set(p0.x + 2.4 * k, p0.y - 0.3 * k, p0.z - 6 * k)
      cam.cible.set(c0.x + 2.8 * k, c0.y + 0.5 * k, c0.z)
      if (k > 0.55) b.eclater(300 + 1500 * k, 300 + Math.random() * 500, 1)
    }, (t) => t * t * (3 - 2 * t))
    b.debit = 0
  }
  return {
    aider: () => dire([H, "Tu n'as plus besoin de moi. C'est vexant."]),
    async debut() {
      sons.plouf(); bruitage('[PLOUF]'); b.eclater(380, 700, 24); heros.vigueur = 1
      await anime(1.3, (k) => { heros.x = 200 + 900 * k; heros.y = 700 - Math.sin(k * 3.1) * 90; heros.rot = -8 + 14 * k })
      heros.vigueur = 0; heros.fixe = false
      await parler([P, 'La mer. La vraie. Elle est salée, elle est froide, elle est immense.'], [P, "J'aurais voulu que le vieux voie ça."])
      // Un homard nage à reculons : il sort du tuyau par la queue.
      homard.libre = true; homard.x = 150; homard.pied = 850; homard.voir?.(true)
      sons.plouf(); bruitage('[PLOUF]'); b.eclater(420, 700, 30)
      await anime(1.5, (k) => { homard.x = 150 + 470 * k; homard.pied = 850 + 90 * k; homard.rot = -14 * (1 - k) }, sortie)
      // Sorti à reculons, il se retourne vers le poisson (et vers le large).
      await anime(0.35, (k) => { homard.sens = Math.cos(k * Math.PI) })
      homard.sens = -1
      await parler([H, 'Pas mal. Un peu humide.'], [P, 'Vous ! Et votre autre pince ?'], [H, "J'ai scié le deuxième élastique sur la grille que tu as si gentiment choisie."], [P, 'Vous auriez pu me dire que vous veniez.'], [H, "Tu n'as jamais lu la dernière ligne de l'ardoise, hein ?"])
      // L'ardoise couvre la scène : pendant qu'elle est affichée, on parle dans la boîte du bas,
      // pour qu'aucune bulle ne cache « Poisson et homard grillés ».
      const cachees = new Map(ancres); ancres.clear()
      sons.papier(); await anime(0.6, (k) => { ardoise.style.opacity = k })
      await pause(1.4)
      await parler([P, "Poisson ET homard... On était le plat du jour. Tous les deux."], [H, "Toi en entrée, moi en plat. Huit ans que j'attends quelqu'un d'assez petit pour ouvrir le chemin, et d'assez inquiet pour ne pas poser de questions."], [H, 'Merci, gamin. Viens. Je connais un coin sans restaurant.'])
      await anime(0.4, (k) => { ardoise.style.opacity = 1 - k })
      for (const [nom, ancre] of cachees) ancres.set(nom, ancre)
      await travelling()
      generique()
    }
  }
}
// Le générique : un ticket de caisse, avec ce que la partie a coûté.
// Les « pistes » et petits gags des salles (marquer('?' + id)) : la liste fait foi, le total s'en déduit.
const CURIOSITES = [
  'ruine', 'plante', 'pompe', 'gravier', // l'aquarium
  'soucoupe', 'bouteilles', // le bar
  'citron', 'gants', 'poeles', 'four', // la cuisine
  'gant', 'tropplein', 'bidon', 'seau', // l'évier
  'fourchette', 'etiquette', 'trappe', // le bac à graisse
  'rouille', 'fleche', // les conduits
  'graffiti', 'craie' // la vanne
]
function generique() {
  const s = Math.round(15 * 60 - etat.temps), indices = etat.demandes || Object.values(etat.indices).reduce((a, n) => a + n, 0)
  const curieux = CURIOSITES.filter((id) => etat.vus.includes('?' + id)).length
  const lignes = [
    ['Évasion, 7 énigmes', `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`],
    ['Conseils du homard', indices ? `${indices} × 15 s` : 'aucun'],
    ['Curiosités goûtées', `${curieux} / ${CURIOSITES.length}`],
    ['Poisson et homard grillés', 'annulés'],
    ['Pourboire', 'une pince']
  ]
  $('#recu-lignes').replaceChildren(...lignes.map(([a, b]) => {
    const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd')
    dt.textContent = a; dd.textContent = b; div.append(dt, dd); return div
  }))
  $('#equipe').innerHTML = ''
  for (const [role, noms] of Object.entries(EQUIPE)) {
    if (!noms.length) continue
    const p = document.createElement('p'), q = document.createElement('b')
    q.textContent = role + ' : '; p.append(q, noms.join(', ')); $('#equipe').append(p)
  }
  $('#generique').hidden = false; $('#outils').hidden = true; $('#chrono').hidden = true
  $('#rejouer').onclick = () => { remettreAZero(); location.reload() }
  $('#rejouer').focus()
}

// Mauvais réglage : un gag, puis retour immédiat au collecteur.
export async function assiette() {
  let poser
  try { ({ poser } = await charger('fin')) } catch (e) { // sans réseau, pas d'assiette : on le dit quand même
    console.warn(e); return parler([P, 'Mauvais réglage. Je remonte en cuisine… et je redescends. Ces signes, je les ai déjà vus quelque part.'])
  }
  const avant = Map.prototype.get.call(ancres, P) // le poisson de l'assiette prend la parole : on rendra la sienne au vrai poisson
  const p = poser('assiette', 0, 30)
  etendre(p, '#A6A199') // la nappe continue jusqu'aux bords
  const h = creerHeros(31, 0, [0, 0, 1, 1], [960, 550], null, true) // par-dessus la 3D, en papier
  Object.assign(h, { fixe: true, rot: 4, vigueur: 0.2 }); h.el.parentElement.style.scale = 1.9; h.el.parentElement.style.transformOrigin = '960px 550px'
  sons.tinte(); bruitage('[cling]')
  await parler([P, "Retour en cuisine. C'est tiède, ici. Ça sent le persil."], [P, 'Mauvais réglage. Je redescends, et on ne le dit à personne.'], [P, "Ces signes sur les roues, je les ai déjà vus quelque part. Il faut que je fouille ma mémoire de poisson : les salles d'avant."])
  retirerPlan(p); h.detruire(); if (avant) ancres.set(P, avant); sons.plouf(); bruitage('[retour au collecteur]')
}
