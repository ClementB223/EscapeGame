import { plan, zone } from './scene.js'
import { charger, creerHeros, indices, voir, tirer, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { chaqueImage, pause } from './temps.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

const ROUES = {
  grille: { x: 480, nom: 'La grille de sortie', bon: 2, choix: [['grille_ronds', 'Trous ronds'], ['grille_barres', 'Barreaux'], ['grille_losange', 'Losanges']] },
  temp: { x: 960, nom: "La température de l'eau", bon: 1, choix: [['temp_chaud', 'Eau chaude'], ['temp_froid', 'Eau froide']] },
  sens: { x: 1440, nom: 'La marée', bon: 1, choix: [['sens_haut', 'Marée montante'], ['sens_bas', 'Marée descendante']] }
}
const INDICES = [
  [[H, 'Trois réglages. Tu as déjà vu les trois réponses. Un poisson a trois secondes de mémoire, il paraît. Prouve le contraire.']],
  [[H, 'La sortie était sur la carte postale. La marée, au-dessus du bar. Le plombier, lui, a laissé un mot en cuisine. Regarde dans ta mémoire.']],
  [[H, "Grille en losange, eau froide, marée descendante. Et baisse le levier. Vite, j'ai... froid."]]
]
export async function salle6(finir, perdre) {
  const { poser } = await charger(6)
  poser('fond', 8, 0)
  const pos = { grille: 0, temp: 0, sens: 0 }, calques = {}, saut = {}
  for (const id in ROUES) calques[id] = ROUES[id].choix.map(([f]) => poser(f, 8, 1))
  const leviers = [poser('levier_0', 8, 2), poser('levier_1', 8, 2)]
  const b = bulles(5, { x: 0, y: 0, haut: 60 }, 14); b.debit = 0
  creerHeros(4, 14, [200, 780, 700, 960], [300, 860], b.souffler)
  const touches = plan('touches', 8, 20)
  let baisse = false, d = 0
  chaqueImage(() => {
    for (const id in ROUES) {
      saut[id] = (saut[id] || 0) * 0.6
      for (const e of calques[id]) { e.style.transformOrigin = `${ROUES[id].x}px 470px`; e.style.rotate = saut[id].toFixed(1) + 'deg' }
    }
    voir(leviers[0], !baisse); voir(leviers[1], baisse); leviers[0].firstChild.style.transform = `translateY(${d * 0.5}px)`
  })
  function montrer(id) {
    const r = ROUES[id], z = document.querySelector('#z-' + id), actuel = r.choix[pos[id]][1]
    calques[id].forEach((e, i) => voir(e, i === pos[id]))
    z.dataset.nom = actuel; z.setAttribute('aria-label', `${r.nom} : ${actuel}. Changer`)
  }
  for (const id in ROUES) {
    zone(touches, id, '', [ROUES[id].x - 175, 295, 350, 350], () => {
      if (baisse) return
      pos[id] = (pos[id] + 1) % ROUES[id].choix.length; saut[id] = 38; sons.cran(); montrer(id)
    })
    montrer(id)
  }
  const z = zone(touches, 'levier', 'Le levier. Tirer vers le bas pour ouvrir la vanne', [830, 700, 270, 330])
  z.dataset.nom = 'Le levier'
  tirer(z, 1, (v) => { d = v }, ouvrir, () => parler([P, 'Il faut le tirer vers le bas. Quand je serai sûr.']))
  async function ouvrir() {
    if (baisse) return
    baisse = true; d = 0; sons.cran(); sons.grosseBulle(); bruitage('[la vanne tourne]'); b.eclater(960, 700, 26)
    await pause(1.2)
    if (Object.keys(ROUES).every((id) => pos[id] === ROUES[id].bon)) return finir()
    await perdre(); baisse = false
  }
  return { aider: () => indices('s6', INDICES), debut: () => parler([P, 'La dernière vanne. Trois roues, et pas une étiquette.'], [P, 'Un mauvais réglage, et je remonte en cuisine.'], [P, "J'ai déjà vu ces signes quelque part. Dans les salles d'avant."]) }
}
