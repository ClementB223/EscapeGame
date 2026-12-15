import { plan, zone, image, ancres } from './scene.js'
import { charger, creerHeros, indices, voir, tirer, piste, HOMARD as H, VOUS as P, CREVETTE as K } from './monde.js'
import { bulles } from './eau.js'
import { chaqueImage, pause, anime, rebond } from './temps.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

const ROUES = {
  grille: { x: 480, nom: 'La grille de sortie', bon: 2, choix: [['grille_ronds', 'Trous ronds'], ['grille_barres', 'Barreaux'], ['grille_losange', 'Losanges']] },
  temp: { x: 960, nom: "La température de l'eau", bon: 1, choix: [['temp_chaud', 'Eau chaude'], ['temp_froid', 'Eau froide']] },
  sens: { x: 1440, nom: 'La marée', bon: 1, choix: [['sens_haut', 'Marée montante'], ['sens_bas', 'Marée descendante']] }
}
// La crevette est coincée dans le filtre, en bas à droite. Quatre coups de dents et elle est libre.
const FILTRE = { x: 1640, y: 880, r: 118 }, MAILLES = 4
const SEUL = [H, "Ce levier est trop dur pour toi tout seul. Mais il y a quelqu'un de coincé dans le filtre, en bas à droite. Une pince de plus, ça aide."]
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
  const heros = creerHeros(4, 14, [200, 780, 1500, 960], [300, 860], b.souffler)
  // --- La crevette, derrière les mailles du filtre ---
  const pK = plan('crevette', 14, 3), kv = image(pK, '/img/s6/crevette.webp', [FILTRE.x - 95, FILTRE.y - 95, 190, 190])
  const pF = plan('filtre', 14, 5)
  const fils = []
  for (let i = 0; i < 9; i++) { const d = -FILTRE.r + 12 + i * (FILTRE.r * 2 - 24) / 8; const h = Math.sqrt(FILTRE.r ** 2 - d ** 2); fils.push(`<path d="M${FILTRE.x + d} ${FILTRE.y - h}V${FILTRE.y + h}"/>`, `<path d="M${FILTRE.x - h} ${FILTRE.y + d}H${FILTRE.x + h}"/>`) }
  pF.innerHTML = `<svg class="filtre" viewBox="0 0 1920 1080" aria-hidden="true"><circle cx="${FILTRE.x}" cy="${FILTRE.y}" r="${FILTRE.r + 14}" class="cadre"/><g>${fils.join('')}</g><circle cx="${FILTRE.x}" cy="${FILTRE.y}" r="${FILTRE.r}" class="bord"/></svg>`
  const traits = [...pF.querySelectorAll('g path')]
  const k = { x: FILTRE.x, y: FILTRE.y, rot: 0, libre: false, mailles: 0, aide: false, tremble: 0 }
  ancres.set(K, () => ({ x: k.x, y: k.y - (k.libre ? 90 : FILTRE.r + 20) }))
  const touches = plan('touches', 8, 20)
  let baisse = false, d = 0
  chaqueImage(() => {
    for (const id in ROUES) {
      saut[id] = (saut[id] || 0) * 0.6
      for (const e of calques[id]) { e.style.transformOrigin = `${ROUES[id].x}px 470px`; e.style.rotate = saut[id].toFixed(1) + 'deg' }
    }
    voir(leviers[0], !baisse); voir(leviers[1], baisse); leviers[0].firstChild.style.transform = `translateY(${d * 0.5}px)`
    const t = performance.now() / 1000
    k.tremble *= 0.8
    kv.style.transform = `translate(${k.x - FILTRE.x + (Math.random() - 0.5) * k.tremble * 14}px,${k.y - FILTRE.y + Math.sin(t * 2.2) * 6 + (k.aide ? d * 0.5 : 0)}px) rotate(${k.rot + Math.sin(t * 1.7) * 4}deg)`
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
  const zF = zone(touches, 'filtre', 'Le filtre. Cliquer plusieurs fois pour ronger les mailles', [FILTRE.x - FILTRE.r, FILTRE.y - FILTRE.r, FILTRE.r * 2, FILTRE.r * 2], async () => {
    if (k.libre) return
    if (!k.parle) { k.parle = true; return parler([K, 'Psst ! Toi ! Oui, le poisson.'], [K, "Je suis coincée dans ce filtre depuis mardi. Ronge les mailles, et je te donne un coup de pince."], [P, "Une crevette qui parle. J'aurai tout vu, ce soir."]) }
    k.mailles++; k.tremble = 1; sons.papier(); bruitage('[crac]'); b.eclater(FILTRE.x - 60, FILTRE.y, 5)
    heros.vx += 300
    for (let i = 0; i < traits.length; i++) if (i % MAILLES < k.mailles) traits[i].style.visibility = 'hidden'
    if (k.mailles < MAILLES) return
    k.libre = true; zF.hidden = true
    sons.bouchon(); bruitage('[POP]'); b.eclater(FILTRE.x, FILTRE.y, 18)
    await anime(0.8, (q) => { k.x = FILTRE.x - 260 * q; k.y = FILTRE.y - 140 * Math.sin(q * 3.1) - 40 * q; k.rot = -360 * q }, rebond)
    k.rot = 0
    await parler([K, 'Libre ! Merci, le poisson.'], [K, "La grille de sortie, tout au bout ? Je l'ai vue de près, j'y suis restée collée trois jours. Des losanges. Partout. Je les vois encore en fermant les yeux."], [K, 'Et ce levier, je le connais. Tout seul, personne ne le baisse. On tire ensemble quand tu es prêt.'])
    k.aide = true
    await anime(0.7, (q) => { k.x = FILTRE.x - 260 + (1040 - FILTRE.x + 260) * q; k.y = FILTRE.y - 40 + (760 - FILTRE.y + 40) * q })
  })
  zF.dataset.nom = 'Le filtre'
  // Un autre poisson est passé par là. Il avait tort.
  const pG = plan('graffiti', 8, 1)
  pG.innerHTML = '<p class="graffiti" aria-hidden="true">Gérard est passé ici<br><b>TOUT EN CHAUD !</b> trous ronds</p>'
  piste(touches, 'graffiti', 'Un graffiti sur le mur', [30, 890, 490, 140], () => parler(
    [P, "Quelqu'un a gratté le mur. « Gérard est passé ici. Tout en chaud. Trous ronds. »"],
    k.libre ? [K, "Gérard ? Un turbot. Il est remonté en cuisine mardi. On ne l'a jamais revu."] : [P, "Gérard. Qui est Gérard ? Et où est Gérard, maintenant ?"],
    [P, "La note du plombier disait autre chose. Je préfère croire le plombier."]
  ), [P, "Le graffiti de Gérard. Gérard s'est trompé, je crois."])
  const z = zone(touches, 'levier', 'Le levier. Tirer vers le bas pour ouvrir la vanne', [830, 700, 270, 330])
  z.dataset.nom = 'Le levier'
  tirer(z, 1, (v) => { d = k.aide ? v : Math.min(v, 22) }, ouvrir, () => parler([P, k.aide ? 'Il faut le tirer vers le bas. Quand je serai sûr.' : "Il faut le tirer vers le bas. S'il voulait bien bouger."]))
  async function ouvrir() {
    if (baisse) return
    if (!k.aide) {
      d = 0; sons.cran(); bruitage('[le levier ne bouge pas]')
      return parler(k.libre ? [K, "Attends-moi ! À deux, ça ira."] : [P, "Trop dur. Il me faudrait une pince de plus."])
    }
    baisse = true; d = 0; sons.cran(); sons.grosseBulle(); bruitage('[la vanne tourne]'); b.eclater(960, 700, 26)
    await pause(1.2)
    if (Object.keys(ROUES).every((id) => pos[id] === ROUES[id].bon)) return finir()
    await perdre(); baisse = false
  }
  return { aider: () => k.aide ? indices('s6', INDICES) : parler(SEUL), debut: () => parler([P, 'La dernière vanne. Trois roues, et pas une étiquette.'], [P, 'Un mauvais réglage, et je remonte en cuisine.'], [P, "J'ai déjà vu ces signes quelque part. Dans les salles d'avant."], [K, 'Psst...']) }
}
