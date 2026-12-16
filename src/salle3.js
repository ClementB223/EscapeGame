import { plan, zone, souris } from './scene.js'
import { diorama } from './trois.js'
import { decor3, REGLAGES } from './decor3.js'
import { charger, creerHeros, creerHomard, creerChef, indices, dire, piste, HOMARD as H, VOUS as P, CHEF as C } from './monde.js'
import { bulles } from './eau.js'
import { particules } from './liquide.js'
import { chaqueImage, plusTard, anime, pause, entree } from './temps.js'
import { etat, sauver, marquer } from './etat.js'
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
  const { m } = await charger(3)

  // --- Décor : le dessin 2D de la cuisine, en volume, au cadrage de l'aquarium (decor3.js) ---
  const d = await diorama(3, REGLAGES)
  await decor3(d)
  const carte = (nom, prof) => d.image(`/img/s3/${nom}.webp`, m[nom], prof)
  await carte('note', -2.35); await carte('gants', -2.35)
  // Les tickets : papier découpé, avec leur texte écrit dessus, pendus à la barre par le haut.
  const feuilles = { noir: await carte('ticket_noir', -1.95) }
  const TEXTES = { a: ['3', '2 soupes'], b: ['5', '1 tarte'], 7: ['7', '1 plat', 'du jour'] }
  for (const t of TICKETS) feuilles[t.id] = await d.image(await ticket('ticket_' + t.id, m['ticket_' + t.id], TEXTES[t.id]), m['ticket_' + t.id], -1.95, [m['ticket_' + t.id][2] / 2, 6])
  feuilles['7n'] = await d.image('/img/s3/ticket_7_noir.webp', m.ticket_7_noir, -1.95, [m.ticket_7_noir[2] / 2, 6])
  feuilles.noir.mesh.position.y = -(m.ticket_noir[3] / 2 - 6) * 0.01 // pivot en haut, lui aussi
  for (const id in feuilles) feuilles[id].base = [m[id === '7n' ? 'ticket_7_noir' : 'ticket_' + id][0] + m[id === '7n' ? 'ticket_7_noir' : 'ticket_' + id][2] / 2, m[id === '7n' ? 'ticket_7_noir' : 'ticket_' + id][1] + 6]
  const chef = creerChef(5, 14, etat.ticket ? [1680, 750, 0] : [1630, 830, 1.35])
  creerHomard(6, 22, 1690, 962, 0.42)
  await carte('citron', -0.3)
  const b = bulles(8, { x: 0, y: 0, haut: 715, plafond: 715 }, 18); b.debit = 0
  const heros = creerHeros(9, 18, [275, 790, 545, 900], [400, 840], b.souffler)
  d.eau([157, 700, 506, 284], -0.95, 0.95)
  const pa = particules(12, 18)
  // La visée : un pointillé en arc, dessiné sur une toile posée au-dessus de la plaque.
  const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080
  const gv = cv.getContext('2d'); d.toile(cv, 13)
  const touches = plan('touches', 0, 20)
  const enProf = (id, z) => { document.querySelector('#z-' + id).dataset.z = z }

  const jeu = { x: 1000, occupe: false, fini: etat.ticket, libre: etat.ticket, parti: false, rates: 0, gouttes: null, tremble: {} }
  const sommet = () => 430
  chaqueImage((t) => {
    if (Math.floor(t * 12) % 5 === 0) pa.vapeur(845, 600, 1, 13)
    for (const id in feuilles) {
      const a = (jeu.tremble[id] = (jeu.tremble[id] || 0) * 0.93)
      feuilles[id].poser(...feuilles[id].base, Math.sin(t * 1.3 + 4 + id.charCodeAt(0)) * 1.2 + Math.sin(t * 16) * a * 9)
    }
    const vise = !jeu.fini && !jeu.occupe && (zPlaque.matches(':hover') || zPlaque.matches(':focus-visible'))
    gv.clearRect(0, 0, 1920, 1080)
    if (vise) {
      gv.setLineDash([4, 24]); gv.lineCap = 'round'; gv.lineWidth = 7; gv.strokeStyle = '#EADFCB'
      gv.beginPath(); gv.moveTo(...DEPART); gv.quadraticCurveTo((DEPART[0] + jeu.x) / 2, sommet(), jeu.x, 712); gv.stroke(); gv.setLineDash([])
      gv.beginPath(); gv.moveTo(jeu.x - 34, 712); gv.lineTo(jeu.x, 699); gv.lineTo(jeu.x + 34, 712); gv.lineTo(jeu.x, 725); gv.closePath()
      gv.fillStyle = '#E9705C'; gv.fill(); gv.lineWidth = 4; gv.strokeStyle = '#14110F'; gv.stroke()
    }
    if (jeu.gouttes !== null) {
      jeu.gouttes += 0.14
      for (let i = 0; i < 4; i++) { const k = jeu.gouttes - i * 0.05; if (k > 0 && k < 1) pa.un({ x: (1 - k) ** 2 * DEPART[0] + 2 * k * (1 - k) * (DEPART[0] + jeu.x) / 2 + k * k * jeu.x, y: (1 - k) ** 2 * DEPART[1] + 2 * k * (1 - k) * sommet() + k * k * 712, vie: 0.13, r: 13 - i * 2, c: '#3B7480', bord: '#EADFCB' }) }
    }
  })
  const montrer = () => {
    feuilles['7'].visible = !jeu.fini; feuilles['7n'].visible = jeu.fini; zPlaque.hidden = zChef.hidden = jeu.fini
    zRigole.classList.toggle('sortie', jeu.libre); zRigole.dataset.nom = jeu.libre ? "Glisser jusqu'à l'évier" : 'La rigole'
    zRigole.setAttribute('aria-label', jeu.libre ? "Le chef est parti. Glisser dans la rigole jusqu'à l'évier" : 'La rigole qui mène à l\'évier')
  }
  zone(touches, 'note', 'Une note au mur', [75, 215, 210, 260], () => zoomer('note'))
  zone(touches, 'noir', 'Un ticket tout noir', [895, 300, 118, 185], () => parler([P, "Illisible. Il a pris la vapeur de la casserole."], [P, "Pourtant, il n'est pas juste au-dessus. La vapeur part vers la droite."]))
  zone(touches, 't7', 'Le ticket à la pince rouge', [1260, 300, 120, 200], () => parler(jeu.fini ? [P, 'Tout noir. Comme l\'avenir de la table 7.'] : [P, '« Table 7, un plat du jour ». Tant qu\'il peut lire ça, il reste planté là.']))
  const zChef = zone(touches, 'chef', 'Le chef', [1520, 250, 230, 440], () => parler([C, 'Sept... sept... le plat du jour pour la sept.'], [P, 'Il relit le même ticket depuis cinq minutes.']))
  zone(touches, 'homard', 'Le homard, dans l\'évier', [1540, 775, 320, 125], () => document.querySelector('#b-aide').click())
  const gag = (id, nom, r, lignes) => { const z = zone(touches, id, nom, r, () => { marquer('?' + id); sons.papier(); z.hidden = true; parler(...lignes) }) }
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
  for (const [id, z] of [['note', -2.35], ['noir', -1.95], ['t7', -1.95], ['chef', -1.4], ['homard', -0.8], ['citron', -0.3], ['gants', -2.35], ['poeles', -2.2], ['four', -0.2], ['plaque', -1.0]]) enProf(id, z)
  const zRigole = zone(touches, 'rigole', 'La rigole', [690, 880, 800, 110], () => jeu.libre ? glisser() : parler(jeu.fini ? [P, "Pas tant qu'il est là. Il faut qu'il s'en aille d'abord."] : [P, "Elle mène droit à l'évier. Mais le chef me verrait passer. Je suis rose, ça se remarque."]))

  const borner = (x) => Math.max(800, Math.min(1450, x))
  const viser = () => { if (!jeu.occupe) jeu.x = borner(souris.x) }
  zPlaque.addEventListener('pointermove', viser); zPlaque.addEventListener('pointerdown', viser)
  zPlaque.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -35, ArrowRight: 35 }[e.key]
    if (d) {
      e.preventDefault(); if (jeu.occupe) return
      jeu.x = borner(jeu.x + d)
      // Au lecteur d'écran : où l'on vise, au-dessus de la plaque (pas où la vapeur ira : ça, c'est l'énigme).
      const t = TICKETS.find((q) => Math.abs(jeu.x - q.x) <= 48), pc = Math.round((jeu.x - 800) / 650 * 100)
      bruitage(t ? `Visée : au-dessus du ticket de la table ${{ a: 3, b: 5, 7: 7 }[t.id]}` : `Visée : ${pc} % de la plaque, de gauche à droite`)
    }
  })
  async function cracher() {
    if (jeu.occupe || jeu.fini) return
    jeu.occupe = true; sons.bulle(0.6); sons.clapot(); heros.vy = -260; jeu.gouttes = 0
    const x = jeu.x
    await pause(0.68); jeu.gouttes = null
    sons.vapeur(); bruitage('[PSCHHH]'); pa.gerbe(x, 705, 8, 220); for (let i = 0; i < 16; i++) plusTard(() => pa.vapeur(x, 692, 1, 18 + Math.random() * 20), i * 50)
    await pause(1.45)
    const t = TICKETS.find((q) => !q.brule && Math.abs(x + DERIVE - q.x) <= 48)
    if (t) { jeu.tremble[t.id] = 1; jeu.tremble['7n'] = t.id === '7' ? 1 : 0; sons.papier() }
    if (t?.id === '7') return reussir()
    if (t) { t.brule = true; feuilles[t.id].mesh.material.color.setScalar(0.13); await parler([P, `Noir comme du charbon. Mais c'était la table ${t.id === 'a' ? 3 : 5}.`], [P, t.id === 'a' ? 'La sept est plus à droite.' : 'Juste à côté. Encore un peu à droite.']) }
    else if (jeu.rates++ % 2 === 0) await parler([P, x + DERIVE > 1370 ? 'Trop à droite. La hotte emporte tout.' : "Raté. La vapeur ne monte pas droit, la hotte l'aspire vers la droite."])
    jeu.occupe = false
  }
  async function reussir() {
    jeu.fini = etat.ticket = true; sauver(); montrer(); bruitage('[le ticket noircit]')
    await parler([C, "Qu'est-ce que c'est que ce ticket ? On ne lit plus rien !"], [C, "La sept ! Qu'est-ce qu'elle voulait, la sept ?"])
    // Il se retourne, file vers la porte du fond et disparaît dans la salle.
    chef.dos = true; await pause(0.35)
    sons.pas(); chef.vite = 0.08; chef.place = [1700, 762, 1.02]
    await pause(1.5); chef.place = [1700, 762, 0]
    jeu.libre = true; montrer() // il a disparu : la rigole est à nous
    await parler([H, 'Il est allé redemander. Tu as deux minutes. Trois, si le client est bavard.'], [P, "Qu'est-ce que vous faites dans l'évier ?"], [H, "On m'a déplacé. Ne pose pas de questions. Glisse."])
    jeu.occupe = false
  }
  async function glisser() {
    if (jeu.parti || !jeu.libre) return
    jeu.parti = true; zRigole.hidden = true
    Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    heros.pantin.prof(0.4) // il passe devant le bac
    const { x, y } = heros
    sons.plouf(); pa.gerbe(600, 690, 18)
    await anime(0.65, (k) => { heros.x = x + (780 - x) * k; heros.y = y + (880 - y) * k - Math.sin(k * 3.14) * 330; heros.rot = -50 + 100 * k }, (t) => t)
    sons.clapot(); bruitage('[ZIIIP]')
    await anime(0.9, (k) => { heros.x = 780 + 760 * k; heros.y = 880 + 55 * k; heros.rot = 5; if (Math.random() < 0.7) pa.gerbe(heros.x - 80, heros.y + 20, 3, 260) }, entree)
    sons.plouf(); pa.gerbe(1620, 900, 26, 600)
    await anime(0.35, (k) => { heros.x = 1540 + 120 * k; heros.y = 935 + 250 * k; heros.rot = 60 * k })
    finir()
  }
  const aider = () => jeu.fini && !jeu.libre ? dire([H, 'Laisse-le partir, gamin. Quand il aura tourné le dos, la rigole est à toi.']) : jeu.libre ? dire([H, "La voie est libre. La rigole, gamin. C'est le truc qui descend."]) : indices('s3', INDICES)
  montrer()
  return { aider, debut: () => jeu.fini ? null : parler([P, "Une cuisine. Des couteaux. Du citron. Je n'aime pas cette recette."], [C, 'Table 7, plat du jour... Où est passée mon épuisette ?'], [P, "L'évier est de l'autre côté. Il faut qu'il s'en aille."]) }
}

// Un ticket de commande : le papier découpé, et ce qui est écrit dessus (comme .ticket dans style.css).
async function ticket(nom, [, , w, h], [num, ...lignes]) {
  const img = new Image(); img.src = `/img/s3/${nom}.webp`; await img.decode()
  await document.fonts.load('46px "Londrina Solid"'); await document.fonts.load('19px "Caveat Brush"')
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2
  const g = c.getContext('2d'); g.scale(2, 2); g.drawImage(img, 0, 0, w, h)
  g.textAlign = 'center'; g.fillStyle = '#A93A28'; g.font = '900 46px "Londrina Solid"'; g.fillText(num, w / 2, (nom === 'ticket_7' ? 61 : 46) + 40)
  g.fillStyle = '#14110F'; g.font = '19px "Caveat Brush"'
  lignes.forEach((l, i) => g.fillText(l, w / 2, (nom === 'ticket_7' ? 61 : 46) + 64 + i * 21))
  return c
}
