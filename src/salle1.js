// Salle 1, l'aquarium : envoyer trois grosses bulles dans le loquet du couvercle.
import { plan, image, zone, sortie, voir, $ } from './scene.js'
import { charger, creerHeros, creerHomard, creerChef, indices, gag, maintenir, partir, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './effets.js'
import { chaqueImage, anime, pause, entree } from './temps.js'
import { etat, sauver, marquer, vu } from './etat.js'
import { sons, tendre } from './son.js'
import { parler, bruitage } from './parole.js'
import { zoomer } from './vues.js'

const SEUIL = 0.8 // gonflement minimum pour faire bouger le loquet
const INDICES = [
  [[H, "Tu vois ces petites bulles ? Huit ans qu'elles tapent dans la coupelle, là-haut. Huit ans que le loquet s'en moque."]],
  [[H, "Une petite bulle chatouille. Une grosse, ça cogne. Et l'air, tu sais d'où il vient : du tuyau."]],
  [[H, "Mords le tuyau et tiens bon. Laisse-le gonfler, puis lâche d'un coup. Le loquet a trois crans. Compte."]]
]
// Position des pieds du chef et taille, selon le nombre de crans ouverts.
const PLACES = [[1190, 640, 0], [1190, 628, 0.92], [1150, 720, 1.25], [1060, 860, 1.75]]

export async function salle1(finir) {
  const { m, poser } = await charger(1)

  // --- Décor, du fond vers l'avant ---
  poser('fond', 10, 0)
  plan('reflet', 10, 1).innerHTML = '<div class="reflet" aria-hidden="true"><i>Plat du jour</i><b>Table 7</b><em>homard grillé</em></div>'
  poser('carte', 12, 1)
  const chef = creerChef(2, 14, PLACES[etat.crans])
  poser('ruine', 30, 4)
  const couvercles = [poser('couvercle', 24, 5), poser('couvercle_ouvert', 24, 5)]
  const loquets = [0, 1, 2, 3].map((i) => poser('loquet_' + i, 24, 6))
  const b = bulles(7, { x: 1370, y: 838, haut: 205 }, 24)
  const surface = plan('surface', 20, 4)
  const vagues = [-20, 1900, 3820].map((x) => image(surface, '/img/s1/surface.webp', [x, m.surface[1], 1921, m.surface[3]]))
  creerHomard(9, 34, 850, 925)
  const tuyaux = [poser('tuyau', 34, 10), poser('tuyau_gonfle', 34, 11)]
  poser('pompe', 34, 11)
  poser('plante', 40, 12)
  poser('gravier', 30, 3)
  const heros = creerHeros(14, 34, [130, 190, 1790, 720], [760, 420], b.souffler)
  const touches = plan('touches', 24, 20)

  // k : gonflement du tuyau, de 0 à 1.
  const jeu = { crans: etat.crans, k: 0, pince: false, occupe: false, parti: false, secousse: 0, rates: 0 }

  // --- Vie de la scène ---
  chaqueImage((t, dt) => {
    if (!etat.reglages.calme) for (const v of vagues) v.style.transform = `translateX(${-((t * 26) % 1920)}px)`

    // Tuyau pincé : il gonfle, il tremble, et les petites bulles s'arrêtent.
    if (jeu.pince) {
      jeu.k = Math.min(1, jeu.k + dt / 1.5)
      tendre(jeu.k)
      heros.tremble = jeu.k
    } else jeu.k = Math.max(0, jeu.k - dt * 5)
    b.debit = jeu.pince || jeu.crans === 3 ? 0 : 1
    tuyaux[1].style.opacity = jeu.k < 0.08 ? 0 : Math.round(jeu.k * 5) / 5
    const tr = jeu.k > 0.7 && !etat.reglages.calme ? (Math.random() - 0.5) * 9 : 0
    for (const e of tuyaux) e.firstChild.style.transform = `translate(${tr}px,${tr / 2}px)`
    zTuyau.style.setProperty('--k', jeu.k)
    zTuyau.classList.toggle('pret', jeu.k > SEUIL)

    jeu.secousse *= 0.7
    for (const e of loquets) e.firstChild.style.transform = `translateY(${-jeu.secousse}px) rotate(${jeu.secousse * 0.3}deg)`
  })

  function montrerCrans() {
    const ouvert = jeu.crans === 3
    loquets.forEach((e, i) => voir(e, i === jeu.crans))
    voir(couvercles[0], !ouvert)
    voir(couvercles[1], ouvert)
    sortie(zTrappe, ouvert, ouvert ? 'Sauter' : 'La trappe', ouvert ? 'La trappe est ouverte : sauter' : 'La trappe du couvercle, fermée')
    zTuyau.hidden = zLoquet.hidden = ouvert
  }

  // --- Ce qui renseigne (l'ordre de création = l'ordre de tabulation) ---
  zone(touches, 'reflet', 'Un reflet dans la vitre', [610, 160, 290, 245], async () => {
    await zoomer('ardoise')
    if (vu('ardoise')) return
    marquer('ardoise')
    parler([P, '« Plat du jour, table 7 ». Et dessous ?'], [H, 'Dessous ? Rien. Le prix. Tu ne veux pas connaître ton prix.'])
  })
  zone(touches, 'dos', 'Une ardoise, vue de dos', [880, 410, 170, 250], () => parler([P, "L'ardoise du menu. D'ici, je ne vois que le dos."], [H, 'Et la nuit, une vitre, ça fait quoi ?']))
  zone(touches, 'carte', 'Une carte postale', [235, 215, 180, 140], () => zoomer('carte'))
  gag(touches, 'ruine', 'Une ruine antique', [100, 510, 350, 330], [[P, 'Un passage secret ?'], [H, "Du plâtre. Fabriqué près d'un parking. Comme nous tous."]], () => b.eclater(280, 640, 9))
  gag(touches, 'plante', 'Une plante', [1640, 150, 240, 560], [[P, 'Elle a un goût de bouchon.'], [H, "Elle est en plastique. C'est la plus ancienne ici. On la respecte."]], () => { sons.papier(); b.eclater(1740, 420, 7) })

  // --- Ce qui agit ---
  zone(touches, 'homard', 'Le homard', [560, 660, 640, 230], () => aider())
  const zLoquet = zone(touches, 'loquet', 'Le loquet', [1285, 78, 170, 140], () => parler([P, jeu.crans
    ? `Il reste ${3 - jeu.crans} cran${jeu.crans === 2 ? '' : 's'}.`
    : "Un loquet à trois crans, avec une coupelle retournée. Les petites bulles s'y cognent sans rien bouger."]))
  const zTuyau = zone(touches, 'tuyau', "Le tuyau d'air", [1440, 770, 175, 165], null, "Le tuyau d'air. Maintenir pour le mordre, relâcher pour envoyer la bulle")
  zTuyau.insertAdjacentHTML('beforeend', '<span class="jauge" aria-hidden="true"></span>')
  const zTrappe = zone(touches, 'trappe', 'La trappe', [1180, 0, 380, 76], () => {
    if (jeu.crans === 3) sauter(); else parler([P, 'Fermée. Le loquet est juste dessous.'])
  })

  // --- Le tuyau : pincer, laisser gonfler, lâcher ---
  maintenir(zTuyau, pincer, lacher, () => jeu.pince)
  function pincer() {
    if (jeu.occupe || jeu.pince || jeu.crans === 3) return
    jeu.pince = true; jeu.k = 0
    heros.cible = [1383, 824, 50]; heros.vigueur = 1
    sons.papier(); bruitage('[le tuyau grince]')
  }
  async function lacher() {
    if (!jeu.pince) return
    const k = jeu.k
    jeu.pince = false; jeu.occupe = true
    tendre(null)
    // Il lâche : le souffle le projette en arrière.
    Object.assign(heros, { cible: null, tremble: 0, vigueur: 0, vx: -500 - k * 1300, vy: -250 - k * 450 })
    if (k < SEUIL) {
      sons.bulle(1 + k)
      b.grosse(10 + k * 16, 205).then(() => { sons.tinte(); bruitage('[ting]'); jeu.secousse = 5 })
      if (jeu.rates++ === 0) parler([P, k < 0.2 ? "Quand je mords, les bulles s'arrêtent. Et si je tenais bon ?" : 'Plus grosse, celle-là. Mais pas encore assez.'])
      jeu.occupe = false
      return
    }
    sons.grosseBulle(); bruitage('[BLOUB]')
    const bulle = await b.grosse(62, 225)
    sons.cran(); bruitage('[CLAC]'); b.eclater(bulle.x, 200); jeu.secousse = 26
    const clavier = zTuyau.matches(':focus-visible')
    jeu.crans++
    etat.crans = jeu.crans; sauver()
    montrerCrans()
    chef.place = PLACES[jeu.crans]
    jeu.occupe = false
    if (jeu.crans === 3) return ouvrir(clavier)
    sons.pas()
    if (jeu.crans === 1) parler([H, "Tiens. Un cran. En huit ans, je ne l'avais jamais vu bouger."], [H, 'Ne regarde pas la porte.'])
    else parler([P, 'Il vient vers nous !'], [H, "Il cherche l'épuisette. Il la perd tous les soirs. Continue."])
  }

  async function ouvrir(clavier) {
    await pause(0.4)
    bruitage('[la trappe se soulève]')
    const dialogue = parler([H, 'Trois. Eh bien voilà.'], [P, 'Et vous ?'], [H, 'Regarde mes pinces. File, gamin. Le bac du bar est juste à côté. On se retrouvera.'])
    if (clavier) $('#suite').focus()
    await dialogue
    if (clavier) zTrappe.focus()
  }
  async function sauter() {
    if (jeu.parti) return
    jeu.parti = true; zTrappe.hidden = true
    partir(heros)
    const { x, y } = heros
    await anime(0.5, (k) => { heros.x = x + (1290 - x) * k; heros.y = y + (560 - y) * k })
    sons.plouf(); bruitage('[PLOUF]'); b.eclater(1360, 300, 22)
    await anime(0.55, (k) => { heros.x = 1290 + 80 * k; heros.y = 560 - 800 * k; heros.rot = -82 * Math.min(1, k * 2.5) }, entree)
    finir()
  }
  function aider() {
    if (jeu.crans === 3) return parler([H, "La trappe est ouverte. Tu attends un carton d'invitation ?"])
    return indices('s1', INDICES)
  }

  montrerCrans()
  return {
    aider,
    debut: () => jeu.crans ? null : parler(
      [H, 'Ne fais pas de vagues. La table 7 vient de commander le plat du jour.'],
      [P, "Et c'est quoi, le plat du jour ?"],
      [H, 'Un poisson qui pose cette question dans un restaurant. Regarde autour de toi, gamin.'],
      [H, "Le couvercle a un loquet. Moi, j'ai les pinces attachées. Toi, tu as du temps. Un peu."])
  }
}
