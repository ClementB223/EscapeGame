// Salle 3, la cuisine : cracher sur la plaque pour que la vapeur noircisse le ticket de la table 7.
import { plan, zone, sortie, souris, voir, $ } from './scene.js'
import { charger, creerHeros, creerHomard, creerChef, indices, gag, partir, HOMARD as H, VOUS as P, CHEF as C } from './monde.js'
import { bulles, eau, particules } from './effets.js'
import { chaqueImage, anime, pause, entree, lineaire } from './temps.js'
import { etat, sauver } from './etat.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'
import { zoomer } from './vues.js'

const DERIVE = 112 // la hotte pousse la vapeur de 112 px vers la droite
const DEPART = [590, 690], SOMMET = 430, PLAQUE = 712 // le crachat : départ, hauteur de l'arc, arrivée
// Les tickets suspendus : x de la pince, texte, et où écrire le texte.
const TICKETS = [
  { id: 'a', x: 1080, html: '<b>3</b>2 soupes', zone: [1038, 340, 84] },
  { id: 'b', x: 1192, html: '<b>5</b>1 tarte', zone: [1151, 340, 84] },
  { id: '7', x: 1320, html: '<b>7</b>1 plat<br>du jour', zone: [1270, 355, 100] }
]
const INDICES = [
  [[H, "Le chef ne quitte pas des yeux le ticket à la pince rouge. Et regarde l'autre, tout noir, près de la casserole."]],
  [[H, 'Ces tickets noircissent à la chaleur. Pas de flamme ici, mais une plaque brûlante, et toi tu as de l\'eau.']],
  [[H, 'Crache sur la plaque, un peu à gauche du ticket de la table 7. La hotte pousse la vapeur vers la droite.']]
]
export async function salle3(finir) {
  const { poser } = await charger(3)
  poser('fond', 8, 0)
  poser('note', 10, 1)
  poser('gants', 10, 1)
  poser('casserole', 18, 3)
  const feuilles = { noir: poser('ticket_noir', 18, 4) }
  for (const t of TICKETS) {
    feuilles[t.id] = poser('ticket_' + t.id, 18, 4)
    const [left, top, width] = t.zone
    const d = document.createElement('div')
    d.className = 'ticket'; d.innerHTML = t.html
    Object.assign(d.style, { left: left + 'px', top: top + 'px', width: width + 'px' })
    feuilles[t.id].append(d)
  }
  feuilles['7n'] = poser('ticket_7_noir', 18, 4)
  const chef = creerChef(5, 14, etat.ticket ? [1680, 750, 0] : [1630, 830, 1.35])
  creerHomard(6, 22, 1690, 962, 0.42)
  poser('evier', 22, 7)
  poser('rigole', 22, 7)
  poser('citron', 18, 7)
  const b = bulles(8, { x: 0, y: 0, haut: 715, plafond: 715 }, 18)
  b.debit = 0
  const heros = creerHeros(9, 18, [275, 790, 545, 900], [400, 840], b.souffler)
  eau(2, 18, [157, 700, 506, 284])
  poser('bac', 18, 11)
  const pa = particules(12, 18)
  const trajet = plan('trajet', 18, 13)
  trajet.innerHTML = '<svg class="trajet" viewBox="0 0 1920 1080" aria-hidden="true"><path/><g><path d="M-34 0L0-13 34 0 0 13Z"/></g></svg>'
  const svg = trajet.firstChild, arc = svg.querySelector('path'), mire = svg.querySelector('g')
  const touches = plan('touches', 18, 20)

  // x : où l'on vise sur la plaque. gouttes : avancée du crachat, de 0 à 1. tremble : par ticket.
  const jeu = { x: 1000, occupe: false, fini: etat.ticket, parti: false, rates: 0, gouttes: null, brules: new Set(), tremble: {} }
  // Point de l'arc du crachat à l'instant k (courbe de Bézier).
  const arcEn = (k, cible) => [
    (1 - k) ** 2 * DEPART[0] + 2 * k * (1 - k) * (DEPART[0] + cible) / 2 + k * k * cible,
    (1 - k) ** 2 * DEPART[1] + 2 * k * (1 - k) * SOMMET + k * k * PLAQUE
  ]
  chaqueImage((t) => {
    if (Math.floor(t * 12) % 5 === 0) pa.vapeur(845, 600, 1, 13)
    // Les tickets se balancent ; ils sursautent quand la vapeur les touche.
    for (const id in feuilles) {
      const a = (jeu.tremble[id] = (jeu.tremble[id] || 0) * 0.93)
      feuilles[id].style.transformOrigin = `${{ noir: 955, a: 1080, b: 1192 }[id] || 1320}px 300px`
      feuilles[id].style.rotate = (Math.sin(t * 1.3 + Number(feuilles[id].style.zIndex) + id.charCodeAt(0)) * 1.2 + Math.sin(t * 16) * a * 9).toFixed(2) + 'deg'
    }
    // La trajectoire ne s'affiche que quand on vise la plaque.
    const vise = !jeu.fini && !jeu.occupe && zPlaque.matches(':hover, :focus-visible')
    svg.style.opacity = vise ? 1 : 0
    arc.setAttribute('d', `M${DEPART[0]} ${DEPART[1]}Q${(DEPART[0] + jeu.x) / 2} ${SOMMET} ${jeu.x} ${PLAQUE}`)
    mire.setAttribute('transform', `translate(${jeu.x} ${PLAQUE})`)
    if (jeu.gouttes !== null) {
      jeu.gouttes += 0.14
      for (let i = 0; i < 4; i++) {
        const k = jeu.gouttes - i * 0.05
        if (k > 0 && k < 1) { const [x, y] = arcEn(k, jeu.x); pa.un({ x, y, vie: 0.13, r: 13 - i * 2, c: 'eau', bord: 'blanc' }) }
      }
    }
  })
  function montrer() {
    voir(feuilles['7'], !jeu.fini)
    voir(feuilles['7n'], jeu.fini)
    zPlaque.hidden = zChef.hidden = jeu.fini
    sortie(zRigole, jeu.fini, jeu.fini ? "Glisser jusqu'à l'évier" : 'La rigole', jeu.fini ? "Le chef est parti. Glisser dans la rigole jusqu'à l'évier" : "La rigole qui mène à l'évier")
  }

  zone(touches, 'note', 'Une note au mur', [75, 215, 210, 260], () => zoomer('note'))
  zone(touches, 'noir', 'Un ticket tout noir', [895, 300, 118, 185], () => parler([P, 'Illisible. Il a pris la vapeur de la casserole.'], [P, "Pourtant, il n'est pas juste au-dessus. La vapeur part vers la droite."]))
  zone(touches, 't7', 'Le ticket à la pince rouge', [1260, 300, 120, 200], () => parler(jeu.fini ? [P, "Tout noir. Comme l'avenir de la table 7."] : [P, "« Table 7, un plat du jour ». Tant qu'il peut lire ça, il reste planté là."]))
  const zChef = zone(touches, 'chef', 'Le chef', [1520, 250, 230, 440], () => parler([C, 'Sept... sept... le plat du jour pour la sept.'], [P, 'Il relit le même ticket depuis cinq minutes.']))
  zone(touches, 'homard', "Le homard, dans l'évier", [1540, 775, 320, 125], () => aider())
  gag(touches, 'citron', 'Un demi-citron', [555, 575, 100, 80], [[P, "Je n'aime pas la façon dont il me regarde."]])
  gag(touches, 'gants', 'Des maniques', [1495, 325, 70, 150], [[P, 'Des mains de rechange. Pour des gens qui en ont déjà deux.']])
  const zPlaque = zone(touches, 'plaque', 'La plaque brûlante', [770, 520, 700, 215], (e) => { if (e.detail) viser(); cracher() }, 'La plaque brûlante. Flèches gauche et droite pour viser, Entrée pour cracher')
  const zRigole = zone(touches, 'rigole', 'La rigole', [690, 880, 800, 110], () => jeu.fini ? glisser() : parler([P, "Elle mène droit à l'évier. Mais le chef me verrait passer."]))

  // --- Viser à la souris ou aux flèches ---
  const borner = (x) => Math.max(800, Math.min(1450, x))
  const viser = () => { if (!jeu.occupe) jeu.x = borner(souris.x) }
  zPlaque.addEventListener('pointermove', viser)
  zPlaque.addEventListener('pointerdown', viser)
  zPlaque.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -35, ArrowRight: 35 }[e.key]
    if (!d) return
    e.preventDefault()
    if (!jeu.occupe) jeu.x = borner(jeu.x + d)
  })

  async function cracher() {
    if (jeu.occupe || jeu.fini) return
    jeu.occupe = true
    sons.bulle(0.6); sons.clapot()
    heros.vy = -260
    jeu.gouttes = 0
    const x = jeu.x
    await pause(0.68)
    jeu.gouttes = null
    sons.vapeur(); bruitage('[PSCHHH]')
    pa.gerbe(x, 705, 8, 220)
    for (let i = 0; i < 16; i++) setTimeout(() => pa.vapeur(x, 692, 1, 18 + Math.random() * 20), i * 50)
    await pause(1.45)
    // La vapeur dérive : elle touche le ticket situé DERIVE px plus à droite.
    const id = TICKETS.find((t) => !jeu.brules.has(t.id) && Math.abs(x + DERIVE - t.x) <= 48)?.id
    if (id) { jeu.tremble[id] = 1; jeu.tremble['7n'] = id === '7' ? 1 : 0; sons.papier() }
    if (id === '7') return reussir()
    if (id) {
      jeu.brules.add(id)
      feuilles[id].firstChild.style.filter = 'brightness(.13)'
      feuilles[id].lastChild.style.visibility = 'hidden'
      await parler([P, `Noir comme du charbon. Mais c'était la table ${id === 'a' ? 3 : 5}.`], [P, id === 'a' ? 'La sept est plus à droite.' : 'Juste à côté. Encore un peu à droite.'])
    } else if (jeu.rates++ % 2 === 0) {
      await parler([P, x + DERIVE > 1370 ? 'Trop à droite. La hotte emporte tout.' : "Raté. La vapeur ne monte pas droit, la hotte l'aspire vers la droite."])
    }
    jeu.occupe = false
  }
  async function reussir() {
    const clavier = document.activeElement === zPlaque
    jeu.fini = etat.ticket = true; sauver()
    montrer()
    bruitage('[le ticket noircit]')
    await parler([C, "Qu'est-ce que c'est que ce ticket ? On ne lit plus rien !"], [C, "La sept ! Qu'est-ce qu'elle voulait, la sept ?"])
    sons.pas()
    chef.vite = 0.07; chef.place = [1680, 750, 0.95]
    await pause(1.3)
    chef.place = [1680, 750, 0]
    await parler([H, 'Il est allé redemander. Tu as deux minutes. Trois, si le client est bavard.'], [P, "Qu'est-ce que vous faites dans l'évier ?"], [H, "On m'a déplacé. Ne pose pas de questions. Glisse."])
    jeu.occupe = false
    if (clavier) zRigole.focus()
  }
  async function glisser() {
    if (jeu.parti) return
    jeu.parti = true; zRigole.hidden = true
    partir(heros)
    $('.plan[data-nom=poisson]').style.zIndex = 12
    const { x, y } = heros
    sons.plouf(); pa.gerbe(600, 690, 18)
    await anime(0.65, (k) => { heros.x = x + (780 - x) * k; heros.y = y + (880 - y) * k - Math.sin(k * 3.14) * 330; heros.rot = -50 + 100 * k }, lineaire)
    sons.clapot(); bruitage('[ZIIIP]')
    await anime(0.9, (k) => {
      heros.x = 780 + 760 * k; heros.y = 880 + 55 * k; heros.rot = 5
      if (Math.random() < 0.7) pa.gerbe(heros.x - 80, heros.y + 20, 3, 260)
    }, entree)
    sons.plouf(); pa.gerbe(1620, 900, 26, 600)
    await anime(0.35, (k) => { heros.x = 1540 + 120 * k; heros.y = 935 + 250 * k; heros.rot = 60 * k })
    finir()
  }
  const aider = () => jeu.fini ? parler([H, "La voie est libre. La rigole, gamin. C'est le truc qui descend."]) : indices('s3', INDICES)

  montrer()
  return {
    aider,
    debut: () => jeu.fini ? null : parler(
      [P, 'Une cuisine. Des couteaux. Du citron.'],
      [C, 'Table 7, plat du jour... Où est passée mon épuisette ?'],
      [P, "L'évier est de l'autre côté. Il faut qu'il s'en aille."])
  }
}
