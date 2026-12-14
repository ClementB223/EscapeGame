import { zone, souris } from './scene.js'
import { charger, creerHeros, creerHomard, indices, voir, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { eau, particules } from './liquide.js'
import { chaqueImage, anime, pause, entree, rebond } from './temps.js'
import { etat, sauver } from './etat.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'
import { zoomer } from './zoom.js'

const INDICES = [
  [[H, "Ce bouchon est trop lourd pour toi. Compare plutôt les deux verres, là-haut. Même olive, pas le même caractère."]],
  [[H, "Dans l'eau salée, tout flotte mieux. Et qui a laissé du gros sel au bord du bac ? Le barman. Il bâcle."]],
  [[H, "Sous la soucoupe, agite l'eau : de gauche à droite, vite. Trois bonnes vagues et le sel tombe."]]
]
export async function salle2(finir) {
  const { poser } = await charger(2)
  poser('fond', 8, 0)
  creerHomard(1, 8, 215, 455, 0.36)
  const verres = [poser('verre_doux', 18, 2), poser('verre_sale', 18, 2)]
  poser('planche', 18, 2)
  const soucoupes = [0, 1, 2, 3].map((i) => poser('soucoupe_' + i, 18, 3))
  const bouchon = poser('bouchon', 18, 4)
  poser('eponge', 18, 4); poser('parasol', 18, 4)
  const b = bulles(5, { x: 0, y: 0, haut: 640, plafond: 640 }, 18); b.debit = 0
  const heros = creerHeros(6, 18, [380, 720, 1540, 890], [1000, 800], b.souffler)
  const o = eau(1, 18, [262, 622, 1396, 362]); o.centre = 510
  const pa = particules(8, 18)
  poser('avant', 18, 9)
  const touches = document.createElement('div'); document.querySelector('.plan[data-nom=avant]').after(touches); touches.className = 'plan'; touches.style.zIndex = 20

  const jeu = { sel: etat.sel, monte: etat.sel >= 3 ? 1 : 0, elan: 0, parti: false, essais: 0, occupe: false }
  o.sel = jeu.monte
  chaqueImage((t) => {
    // Le bouchon remonte avec la densité, puis danse à la surface.
    const flotte = jeu.monte * (-265 + Math.sin(t * 1.7) * 6)
    bouchon.firstChild.style.transform = `translate(${jeu.monte * -40 + (jeu.choc || 0)}px,${flotte}px) rotate(${jeu.monte * Math.sin(t * 1.3) * 7}deg)`
    jeu.choc = (jeu.choc || 0) * -0.6
    jeu.elan = Math.max(0, jeu.elan - 0.05)
    verres.forEach((v, i) => { v.firstChild.style.transform = `rotate(${o.agite * Math.sin(t * 20 + i) * 1.2}deg)` })
  })
  const montrer = () => {
    soucoupes.forEach((s, i) => voir(s, i === Math.min(3, jeu.sel)))
    const libre = jeu.monte === 1
    zSel.hidden = jeu.sel >= 3
    zBouchon.classList.toggle('sortie', libre)
    zBouchon.dataset.nom = libre ? 'Plonger' : 'Le bouchon'
    zBouchon.setAttribute('aria-label', libre ? "L'évacuation est ouverte : plonger" : "Le bouchon de l'évacuation")
  }

  zone(touches, 'horloge', "L'horloge des marées", [1400, 100, 240, 240], () => zoomer('horloge'))
  zone(touches, 'verres', 'Deux verres, deux olives', [775, 325, 380, 225], () => zoomer('verres'))
  zone(touches, 'homard', "L'aquarium, au loin", [50, 200, 340, 280], () => aider())
  const gag = (id, nom, r, lignes, effet) => { const z = zone(touches, id, nom, r, () => { effet(); z.hidden = true; parler(...lignes) }) }
  gag('eponge', 'Une éponge', [700, 890, 180, 95], [[P, 'Bonjour. Vous habitez ici ?'], [P, "Elle ne répond pas. Elle a l'air d'avoir tout absorbé."]], () => b.eclater(790, 890, 9))
  gag('parasol', 'Un petit parasol', [980, 830, 160, 155], [[P, "Les vacances de quelqu'un ont mal tourné."]], () => { sons.papier(); b.eclater(1060, 850, 6) })

  const zSel = zone(touches, 'sel', "L'eau sous la soucoupe de sel. Alterner flèche gauche et flèche droite pour agiter l'eau", [360, 612, 320, 200], () => {})
  zSel.dataset.nom = "L'eau, sous la soucoupe"
  const zBouchon = zone(touches, 'bouchon', 'Le bouchon', [1395, 835, 170, 150], () => {
    if (jeu.monte === 1) return plonger()
    sons.clapot(); jeu.choc = 14; heros.vx = -300
    parler([P, ["Il ne bouge pas. Trop lourd.", "Toujours trop lourd. S'il pouvait remonter tout seul...", "Je vais me faire mal au nez."][Math.min(2, jeu.essais++)]])
  })

  // --- Frotter : chaque aller-retour sous la soucoupe donne de l'élan ---
  let dernierX = null, sens = 0, depuis = 0
  function remuer(force) {
    if (jeu.occupe || jeu.sel >= 3) return
    jeu.elan += force; o.agite = Math.min(1, o.agite + 0.35)
    if (jeu.elan >= 1) vague(); else sons.clapot()
  }
  zSel.addEventListener('pointermove', () => {
    const x = souris.x
    if (dernierX === null) { dernierX = depuis = x; return }
    const s = Math.sign(x - dernierX)
    if (s && s !== sens) { if (Math.abs(x - depuis) > 45) remuer(0.3); depuis = dernierX; sens = s }
    dernierX = x
  })
  zSel.addEventListener('pointerleave', () => { dernierX = null })
  let fleche = ''
  zSel.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    if (e.repeat || e.key === fleche) return
    fleche = e.key; remuer(0.3)
  })
  zSel.addEventListener('click', (e) => {
    if (etat.reglages.simple || e.detail === 0) return vague()
    heros.vigueur = 1; setTimeout(() => { heros.vigueur = 0 }, 300); o.agite = Math.min(1, o.agite + 0.25); sons.clapot()
    if (!jeu.dit) { jeu.dit = 1; parler([P, "Une vaguelette. La soucoupe a frémi. Il faudrait remuer l'eau bien plus fort."]) }
  })
  async function vague() {
    if (jeu.occupe || jeu.sel >= 3) return
    jeu.occupe = true; jeu.elan = 0; o.agite = 1
    sons.plouf(); pa.gerbe(510, 620, 22, 560)
    await pause(0.25)
    jeu.sel++; etat.sel = jeu.sel; sauver(); montrer(); sons.tinte(); bruitage(jeu.sel < 3 ? '[la soucoupe glisse]' : '[le sel tombe]')
    if (jeu.sel < 3) { await pause(0.35); jeu.occupe = false; return }
    const clavier = document.activeElement === zSel || document.activeElement === document.body
    sons.sel(); pa.sel(520, 570, 930)
    await pause(1.5)
    anime(2, (k) => { o.sel = k })
    await pause(0.7); sons.bouchon(); bruitage('[POP]'); b.eclater(1480, 900, 18)
    await anime(1.5, (k) => { jeu.monte = k }, rebond)
    jeu.monte = 1; montrer()
    await parler([P, "C'est salé ! On dirait la maison."], [P, "Et le bouchon est remonté tout seul."], [H, "Tu vois l'épuisette ? Moi oui. Elle vient par ici. Ne m'attends pas."])
    if (clavier) zBouchon.focus()
    jeu.occupe = false
  }
  async function plonger() {
    if (jeu.parti) return
    jeu.parti = true; zBouchon.hidden = true
    Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    const { x, y } = heros
    await anime(0.5, (k) => { heros.x = x + (1440 - x) * k; heros.y = y + (780 - y) * k })
    sons.grosseBulle(); bruitage('[GLOUP]'); b.eclater(1480, 920, 20)
    await anime(0.5, (k) => { heros.rot = 85 * Math.min(1, k * 2); heros.x = 1440 + 40 * k; heros.y = 780 + 420 * k }, entree)
    finir()
  }
  const aider = () => jeu.monte === 1 ? parler([H, "L'évacuation est ouverte. Plonge, avant que je change d'avis pour toi."]) : indices('s2', INDICES)
  montrer()
  return { aider, debut: () => jeu.sel ? null : parler([P, "De l'eau du robinet. Fade."], [H, "Le bac du bar. L'évacuation au fond mène à la cuisine. Enfin, sous le bouchon."], [P, 'La cuisine ? Mais c\'est là que...'], [H, "La mer est derrière la cuisine, gamin. Je n'ai pas dessiné les plans."]) }
}
