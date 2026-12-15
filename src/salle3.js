import { plan, zone, souris } from './scene.js'
import { charger, creerHeros, creerHomard, creerChef, indices, voir, piste, HOMARD as H, VOUS as P, CHEF as C } from './monde.js'
import { bulles } from './eau.js'
import { eau, particules } from './liquide.js'
import { chaqueImage, anime, pause, entree } from './temps.js'
import { etat, sauver } from './etat.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'
import { zoomer } from './zoom.js'

const DERIVE = 112, DEPART = [590, 690]
const TICKETS = [{ id: 'a', x: 1080 }, { id: 'b', x: 1192 }, { id: '7', x: 1320 }]
const INDICES = [
  [[H, "Le chef ne quitte pas des yeux le ticket à la pince rouge. Et regarde l'autre, tout noir, près de la casserole."]],
  [[H, "Ces tickets noircissent à la chaleur. Pas de flamme ici, mais une plaque brûlante, et toi tu as de l'eau."]],
  [[H, "Crache sur la plaque, un peu à gauche du ticket de la table 7. La hotte pousse la vapeur vers la droite."]]
]
export async function salle3(finir) {
  const { poser } = await charger(3)
  poser('fond', 8, 0); poser('note', 10, 1); poser('gants', 10, 1); poser('casserole', 18, 3)
  const feuilles = { noir: poser('ticket_noir', 18, 4) }
  for (const t of TICKETS) feuilles[t.id] = poser('ticket_' + t.id, 18, 4)
  feuilles['7n'] = poser('ticket_7_noir', 18, 4)
  for (const [id, x, l, html] of [['a', 1038, 84, '<b>3</b>2 soupes'], ['b', 1151, 84, '<b>5</b>1 tarte'], ['7', 1270, 100, '<b>7</b>1 plat<br>du jour']]) {
    const d = document.createElement('div'); d.className = 'ticket'; d.innerHTML = html; d.style.left = x + 'px'; d.style.width = l + 'px'; d.style.top = (id === '7' ? 355 : 340) + 'px'; feuilles[id].append(d)
  }
  const chef = creerChef(5, 14, etat.ticket ? [1680, 750, 0] : [1630, 830, 1.35])
  creerHomard(6, 22, 1690, 962, 0.42)
  poser('evier', 22, 7); poser('rigole', 22, 7); poser('citron', 18, 7)
  const b = bulles(8, { x: 0, y: 0, haut: 715, plafond: 715 }, 18); b.debit = 0
  const heros = creerHeros(9, 18, [275, 790, 545, 900], [400, 840], b.souffler)
  eau(2, 18, [157, 700, 506, 284]); poser('bac', 18, 11)
  const pa = particules(12, 18), trajet = plan('trajet', 18, 13)
  trajet.innerHTML = '<svg class="trajet" viewBox="0 0 1920 1080" aria-hidden="true"><path/><g><path d="M-34 0L0-13 34 0 0 13Z"/></g></svg>'
  const arc = trajet.querySelector('path'), mire = trajet.querySelector('g'), svg = trajet.firstChild
  const touches = plan('touches', 18, 20)

  const jeu = { x: 1000, occupe: false, fini: etat.ticket, parti: false, rates: 0, gouttes: null, tremble: {} }
  const sommet = () => 430
  chaqueImage((t) => {
    if (Math.floor(t * 12) % 5 === 0) pa.vapeur(845, 600, 1, 13)
    for (const id in feuilles) {
      const a = (jeu.tremble[id] = (jeu.tremble[id] || 0) * 0.93)
      feuilles[id].style.transformOrigin = `${({ noir: 955, a: 1080, b: 1192 })[id] || 1320}px 300px`
      feuilles[id].style.rotate = (Math.sin(t * 1.3 + feuilles[id].style.zIndex * 1 + id.charCodeAt(0)) * 1.2 + Math.sin(t * 16) * a * 9).toFixed(2) + 'deg'
    }
    const vise = !jeu.fini && !jeu.occupe && (zPlaque.matches(':hover') || zPlaque.matches(':focus-visible'))
    svg.style.opacity = vise ? 1 : 0
    arc.setAttribute('d', `M${DEPART[0]} ${DEPART[1]}Q${(DEPART[0] + jeu.x) / 2} ${sommet()} ${jeu.x} 712`); mire.setAttribute('transform', `translate(${jeu.x} 712)`)
    if (jeu.gouttes !== null) {
      jeu.gouttes += 0.14
      for (let i = 0; i < 4; i++) { const k = jeu.gouttes - i * 0.05; if (k > 0 && k < 1) pa.un({ x: (1 - k) ** 2 * DEPART[0] + 2 * k * (1 - k) * (DEPART[0] + jeu.x) / 2 + k * k * jeu.x, y: (1 - k) ** 2 * DEPART[1] + 2 * k * (1 - k) * sommet() + k * k * 712, vie: 0.13, r: 13 - i * 2, c: '#3B7480', bord: '#EADFCB' }) }
    }
  })
  const montrer = () => {
    voir(feuilles['7'], !jeu.fini); voir(feuilles['7n'], jeu.fini); zPlaque.hidden = zChef.hidden = jeu.fini
    zRigole.classList.toggle('sortie', jeu.fini); zRigole.dataset.nom = jeu.fini ? "Glisser jusqu'à l'évier" : 'La rigole'
    zRigole.setAttribute('aria-label', jeu.fini ? "Le chef est parti. Glisser dans la rigole jusqu'à l'évier" : 'La rigole qui mène à l\'évier')
  }
  zone(touches, 'note', 'Une note au mur', [75, 215, 210, 260], () => zoomer('note'))
  zone(touches, 'noir', 'Un ticket tout noir', [895, 300, 118, 185], () => parler([P, "Illisible. Il a pris la vapeur de la casserole."], [P, "Pourtant, il n'est pas juste au-dessus. La vapeur part vers la droite."]))
  zone(touches, 't7', 'Le ticket à la pince rouge', [1260, 300, 120, 200], () => parler(jeu.fini ? [P, 'Tout noir. Comme l\'avenir de la table 7.'] : [P, '« Table 7, un plat du jour ». Tant qu\'il peut lire ça, il reste planté là.']))
  const zChef = zone(touches, 'chef', 'Le chef', [1520, 250, 230, 440], () => parler([C, 'Sept... sept... le plat du jour pour la sept.'], [P, 'Il relit le même ticket depuis cinq minutes.']))
  zone(touches, 'homard', 'Le homard, dans l\'évier', [1540, 775, 320, 125], () => aider())
  const gag = (id, nom, r, lignes) => { const z = zone(touches, id, nom, r, () => { sons.papier(); z.hidden = true; parler(...lignes) }) }
  gag('citron', 'Un demi-citron', [555, 575, 100, 80], [[P, "Je n'aime pas la façon dont il me regarde."]])
  gag('gants', 'Des maniques', [1495, 325, 70, 150], [[P, 'Des mains de rechange. Pour des gens qui en ont déjà deux.']])
  // Faire du bruit ? Le chef se retourne, puis revient à son ticket : ce n'est pas lui qu'il faut distraire.
  piste(touches, 'poeles', 'Les poêles suspendues', [336, 110, 290, 265], async () => {
    if (jeu.fini) return parler([P, "Les poêles. Plus besoin de faire du bruit."])
    heros.vy = -260; sons.bulle(0.6); await pause(0.5); sons.cran(); sons.cran(); bruitage('[GLONG]')
    chef.dos = true; await parler([C, 'Qui est là ?'])
    chef.dos = false
    parler([C, 'Personne. ... Sept. Le plat du jour pour la sept.'], [P, "Il a regardé, puis il est revenu à son ticket. Tant qu'il pourra le lire, il ne bougera pas."])
  }, [P, "Le bruit ne sert à rien. Il revient toujours à son ticket."])
  piste(touches, 'four', 'Les boutons du four', [780, 745, 690, 60], () => parler(
    [P, "Les boutons du four ! Si je l'allumais, il serait obligé d'aller voir ?"],
    [P, "Je ne les atteins pas. Et un four allumé dans une pièce où je me trouve, c'est une idée à moi que je n'aime pas."]
  ), [P, 'Le four. Non. Vraiment non.'])
  const zPlaque = zone(touches, 'plaque', 'La plaque brûlante. Flèches gauche et droite pour viser, Entrée pour cracher', [770, 520, 700, 215], (e) => { if (e.detail) viser(); cracher() })
  zPlaque.dataset.nom = 'La plaque brûlante'
  const zRigole = zone(touches, 'rigole', 'La rigole', [690, 880, 800, 110], () => jeu.fini ? glisser() : parler([P, "Elle mène droit à l'évier. Mais le chef me verrait passer."]))

  const borner = (x) => Math.max(800, Math.min(1450, x))
  const viser = () => { if (!jeu.occupe) jeu.x = borner(souris.x) }
  zPlaque.addEventListener('pointermove', viser); zPlaque.addEventListener('pointerdown', viser)
  zPlaque.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -35, ArrowRight: 35 }[e.key]
    if (d) { e.preventDefault(); if (!jeu.occupe) jeu.x = borner(jeu.x + d) }
  })
  async function cracher() {
    if (jeu.occupe || jeu.fini) return
    jeu.occupe = true; sons.bulle(0.6); sons.clapot(); heros.vy = -260; jeu.gouttes = 0
    const x = jeu.x
    await pause(0.68); jeu.gouttes = null
    sons.vapeur(); bruitage('[PSCHHH]'); pa.gerbe(x, 705, 8, 220); for (let i = 0; i < 16; i++) setTimeout(() => pa.vapeur(x, 692, 1, 18 + Math.random() * 20), i * 50)
    await pause(1.45)
    const t = TICKETS.find((q) => !q.brule && Math.abs(x + DERIVE - q.x) <= 48)
    if (t) { jeu.tremble[t.id] = 1; jeu.tremble['7n'] = t.id === '7' ? 1 : 0; sons.papier() }
    if (t?.id === '7') return reussir()
    if (t) { t.brule = true; feuilles[t.id].firstChild.style.filter = 'brightness(.13)'; feuilles[t.id].lastChild.style.visibility = 'hidden'; await parler([P, `Noir comme du charbon. Mais c'était la table ${t.id === 'a' ? 3 : 5}.`], [P, t.id === 'a' ? 'La sept est plus à droite.' : 'Juste à côté. Encore un peu à droite.']) }
    else if (jeu.rates++ % 2 === 0) await parler([P, x + DERIVE > 1370 ? 'Trop à droite. La hotte emporte tout.' : "Raté. La vapeur ne monte pas droit, la hotte l'aspire vers la droite."])
    jeu.occupe = false
  }
  async function reussir() {
    const clavier = document.activeElement === zPlaque
    jeu.fini = etat.ticket = true; sauver(); montrer(); bruitage('[le ticket noircit]')
    await parler([C, "Qu'est-ce que c'est que ce ticket ? On ne lit plus rien !"], [C, "La sept ! Qu'est-ce qu'elle voulait, la sept ?"])
    // Il se retourne, file vers la porte du fond et disparaît dans la salle.
    chef.dos = true; await pause(0.35)
    sons.pas(); chef.vite = 0.08; chef.place = [1700, 762, 1.02]
    await pause(1.5); chef.place = [1700, 762, 0]
    await parler([H, 'Il est allé redemander. Tu as deux minutes. Trois, si le client est bavard.'], [P, "Qu'est-ce que vous faites dans l'évier ?"], [H, "On m'a déplacé. Ne pose pas de questions. Glisse."])
    jeu.occupe = false
    if (clavier) zRigole.focus()
  }
  async function glisser() {
    if (jeu.parti) return
    jeu.parti = true; zRigole.hidden = true
    Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    document.querySelector('.plan[data-nom=poisson]').style.zIndex = 12
    const { x, y } = heros
    sons.plouf(); pa.gerbe(600, 690, 18)
    await anime(0.65, (k) => { heros.x = x + (780 - x) * k; heros.y = y + (880 - y) * k - Math.sin(k * 3.14) * 330; heros.rot = -50 + 100 * k }, (t) => t)
    sons.clapot(); bruitage('[ZIIIP]')
    await anime(0.9, (k) => { heros.x = 780 + 760 * k; heros.y = 880 + 55 * k; heros.rot = 5; if (Math.random() < 0.7) pa.gerbe(heros.x - 80, heros.y + 20, 3, 260) }, entree)
    sons.plouf(); pa.gerbe(1620, 900, 26, 600)
    await anime(0.35, (k) => { heros.x = 1540 + 120 * k; heros.y = 935 + 250 * k; heros.rot = 60 * k })
    finir()
  }
  const aider = () => jeu.fini ? parler([H, "La voie est libre. La rigole, gamin. C'est le truc qui descend."]) : indices('s3', INDICES)
  montrer()
  return { aider, debut: () => jeu.fini ? null : parler([P, "Une cuisine. Des couteaux. Du citron."], [C, 'Table 7, plat du jour... Où est passée mon épuisette ?'], [P, "L'évier est de l'autre côté. Il faut qu'il s'en aille."]) }
}
