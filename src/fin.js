import { plan, ancres } from './scene.js'
import { charger, creerHeros, creerHomard, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { anime, pause, sortie, chaqueImage } from './temps.js'
import { diorama } from './trois.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'
import { remettreAZero, etat } from './etat.js'
import { EQUIPE } from './equipe.js'
const $ = (s) => document.querySelector(s)

export async function mer() {
  const { poser } = await charger('fin')
  // --- Décor : le fond marin modélisé dans Blender (outils/blender/sallefin.py), la côte peinte au loin ---
  const d = await diorama('fin', {
    camera: { position: [2.5, 2.6, 16], cible: [0, -0.6, -3], fov: 46 },
    fond: { src: '/img/sfin/mer.webp', z: -14, k: 2.1, x: -2, y: 1.5 }
  })
  d.lumieres.chaude.position.set(-6, 6, -10); d.lumieres.lampe.color.set('#CFE2F0') // la lune
  const algues = Object.entries(d.n).filter(([nom]) => nom.startsWith('algue')).map(([, o]) => o)
  chaqueImage((t) => algues.forEach((a, i) => { a.rotation.z = a.userData.base.rotation.z + Math.sin(t * 1.1 + i) * 0.05 }))
  const b = bulles(3, { x: 0, y: 0, haut: 440, plafond: 440 }, 24); b.debit = 0
  const homard = creerHomard(2, 24, -900, 800, 0.62)
  homard.voir?.(false) // la caméra 3D voit plus large : il reste caché jusqu'à son entrée
  const heros = creerHeros(4, 24, [520, 540, 1640, 860], [200, 700], b.souffler)
  Object.assign(heros, { fixe: true, sens: 1 })
  const ardoise = poser('ardoise', 0, 8); ardoise.style.opacity = 0
  ardoise.insertAdjacentHTML('beforeend', '<div class="finale"><i>Plat du jour</i><b>Table 7</b><em>Homard grillé</em></div>')
  return {
    aider: () => parler([H, "Tu n'as plus besoin de moi. C'est vexant."]),
    async debut() {
      sons.plouf(); bruitage('[PLOUF]'); b.eclater(380, 700, 24); heros.vigueur = 1
      await anime(1.3, (k) => { heros.x = 200 + 900 * k; heros.y = 700 - Math.sin(k * 3.1) * 90; heros.rot = -8 + 14 * k })
      heros.vigueur = 0; heros.fixe = false
      await parler([P, 'La mer. La vraie. Elle est salée, elle est froide, elle est immense.'], [P, "J'aurais voulu que le vieux voie ça."])
      // Un homard nage à reculons : il sort du tuyau par la queue.
      homard.libre = true; homard.x = 150; homard.pied = 850; homard.voir?.(true)
      sons.plouf(); bruitage('[PLOUF]'); b.eclater(420, 700, 30)
      await anime(1.5, (k) => { homard.x = 150 + 560 * k; homard.pied = 850 + 90 * k; homard.rot = -14 * (1 - k) }, sortie)
      await parler([H, 'Pas mal. Un peu humide.'], [P, 'Vous ! Mais vos pinces ?'], [H, "J'ai scié l'élastique sur la grille que tu as si gentiment choisie."], [P, 'Vous auriez pu me dire que vous veniez.'], [H, "Tu n'as jamais lu la dernière ligne de l'ardoise, hein ?"])
      // L'ardoise couvre la scène : pendant qu'elle est affichée, on parle dans la boîte du bas,
      // pour qu'aucune bulle ne cache « Homard grillé ».
      const cachees = new Map(ancres); ancres.clear()
      sons.papier(); await anime(0.6, (k) => { ardoise.style.opacity = k })
      await pause(1.4)
      await parler([P, "C'était vous, le plat du jour."], [H, "Huit ans que j'attends quelqu'un d'assez petit pour ouvrir le chemin, et d'assez inquiet pour ne pas poser de questions."], [H, 'Merci, gamin. Viens. Je connais un coin sans restaurant.'])
      await anime(0.4, (k) => { ardoise.style.opacity = 1 - k })
      for (const [nom, ancre] of cachees) ancres.set(nom, ancre)
      generique()
    }
  }
}
function generique() {
  $('#equipe').innerHTML = ''
  for (const [role, noms] of Object.entries(EQUIPE)) {
    if (!noms.length) continue
    const p = document.createElement('p'), q = document.createElement('b')
    q.textContent = role + ' : '; p.append(q, noms.join(', ')); $('#equipe').append(p)
  }
  const s = Math.round(15 * 60 - etat.temps)
  $('#fin-temps').textContent = `Évadé en ${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s.`
  $('#generique').hidden = false; $('#outils').hidden = true; $('#chrono').hidden = true
  $('#rejouer').onclick = () => { remettreAZero(); location.reload() }
  $('#rejouer').focus()
}

// Mauvais réglage : un gag, puis retour immédiat au collecteur.
export async function assiette() {
  const { poser } = await charger('fin')
  const p = poser('assiette', 0, 30), h = creerHeros(31, 0, [0, 0, 1, 1], [960, 550], null, true) // par-dessus la 3D, en papier
  Object.assign(h, { fixe: true, rot: 4, vigueur: 0.2 }); h.el.parentElement.style.scale = 1.9; h.el.parentElement.style.transformOrigin = '960px 550px'
  sons.tinte(); bruitage('[cling]')
  await parler([P, "Retour en cuisine. C'est tiède, ici. Ça sent le persil."], [P, 'Mauvais réglage. Je redescends, et on ne le dit à personne.'])
  p.remove(); h.el.parentElement.remove(); sons.plouf(); bruitage('[retour au collecteur]')
}
