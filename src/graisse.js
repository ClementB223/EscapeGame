// Le bac à graisse : sous l'évier, une croûte de graisse figée bouche la sortie. L'eau chaude la fait fondre.
import { plan, zone } from './scene.js'
import { charger, creerHeros, indices, piste, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { eau, particules } from './liquide.js'
import { chaqueImage, anime, pause, entree } from './temps.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

// Coordonnées de scène (1920 x 1080), calées sur le décor.
export const BAC = { x: 466, y: 432, w: 1094, h: 606 }
export const CROUTE = { haut: 462, epais: 118 }
export const SORTIE = [1560, 532]
export const ROBINETS = { chaud: [232, 252], froid: [395, 252] }
export const ARRIVEE = [486, 500]
const N = 34

const INDICES = [
  [[H, "Une croûte de graisse. Les cuisiniers versent tout dans l'évier, et voilà ce que ça donne."]],
  [[H, "Le beurre, gamin. Dans une poêle froide, il reste dur. Dans une poêle chaude ?"]],
  [[H, "Le robinet rouge, c'est l'eau chaude. Ouvre-le et laisse couler jusqu'à ce que la croûte fonde jusqu'à la sortie."]]
]

export async function graisse(finir) {
  const { poser } = await charger('g')
  poser('fond', 8, 0)
  const b = bulles(3, { x: 0, y: 0, haut: CROUTE.haut + CROUTE.epais, plafond: CROUTE.haut + CROUTE.epais }, 8); b.debit = 0
  const o = eau(2, 8, [BAC.x, CROUTE.haut + 20, BAC.w, BAC.y + BAC.h - CROUTE.haut - 20]); o.centre = ARRIVEE[0] + 100
  const heros = creerHeros(4, 8, [BAC.x + 140, CROUTE.haut + CROUTE.epais + 70, BAC.x + BAC.w - 140, BAC.y + BAC.h - 80], [ARRIVEE[0] + 120, 640], b.souffler)
  const c = plan('croute', 8, 5), cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; c.append(cv)
  const g = cv.getContext('2d'), pa = particules(6, 8)
  const touches = plan('touches', 8, 20)

  // Chaque colonne de croûte a son épaisseur et son grain ; la chaleur la fait fondre de gauche à droite.
  const cols = Array.from({ length: N }, (_, i) => ({ e: CROUTE.epais * (0.85 + Math.random() * 0.3), b: Math.random() * 14, f: 0, dy: 0, vy: 0 }))
  const jeu = { robinet: null, chaleur: 0, dur: 0, ouvert: false, parti: false, dit: {} }
  const largeur = BAC.w / N
  // Fausses pistes dessinées : une fourchette plantée dans la croûte, une bonde au fond du bac.
  const fourchette = { x: 1185, y: CROUTE.haut + 40, vy: 0, rot: 0.38, tombe: false }
  const BONDE = [BAC.x + BAC.w * 0.5, BAC.y + BAC.h - 22]
  const coups = { n: 0 }

  chaqueImage((t, dt) => {
    // Chaleur : l'eau chaude la fait monter, l'eau froide la fait tomber et durcit la graisse.
    if (jeu.robinet === 'chaud') { jeu.chaleur = Math.min(1.25, jeu.chaleur + dt / 5.5); jeu.dur = Math.max(0, jeu.dur - dt) }
    else if (jeu.robinet === 'froid') { jeu.chaleur = Math.max(0, jeu.chaleur - dt / 1.5); jeu.dur = Math.min(1, jeu.dur + dt / 2) }
    else if (!jeu.ouvert) jeu.chaleur = Math.max(0, jeu.chaleur - dt / 9)
    const front = jeu.chaleur * N
    g.clearRect(0, 0, 1920, 1080)
    // Une colonne fond quand le front de chaleur la dépasse. La croûte reste d'un seul tenant :
    // on trace un bloc par morceau continu, bord haut puis bord bas, découpé comme du papier.
    const blanc = Math.round(200 + jeu.dur * 30), morceaux = [[]]
    cols.forEach((k, i) => {
      const cible = jeu.ouvert ? 1 : Math.max(0, Math.min(1, front - i))
      k.f += (cible - k.f) * 0.35
      const e = k.e * (1 - k.f) * (1 + jeu.dur * 0.15)
      if (e < 6) { if (morceaux.at(-1).length) morceaux.push([]); return }
      morceaux.at(-1).push({ x: BAC.x + (i + 0.5) * largeur, haut: CROUTE.haut + Math.sin(i * 3.1) * 5 + k.f * 10 + Math.sin(t * 2 + i) * k.f * 5, bas: CROUTE.haut + e + Math.sin(i * 2.3) * 7, i })
    })
    for (const m of morceaux) {
      if (!m.length) continue
      const g0 = m[0].i === 0 ? BAC.x : m[0].x - largeur * 0.5, g1 = m.at(-1).i === N - 1 ? BAC.x + BAC.w : m.at(-1).x + largeur * 0.5
      g.beginPath(); g.moveTo(g0, m[0].haut)
      for (const p of m) g.lineTo(p.x, p.haut)
      g.lineTo(g1, m.at(-1).haut)
      g.lineTo(g1, m.at(-1).bas)
      for (let j = m.length - 1; j >= 0; j--) g.lineTo(m[j].x, m[j].bas)
      g.lineTo(g0, m[0].bas); g.closePath()
      g.fillStyle = `rgb(${blanc + 16},${blanc - 8},${150 + jeu.dur * 60})`; g.fill()
      g.lineWidth = 4; g.strokeStyle = '#8C6F3C'; g.stroke()
      g.fillStyle = '#A8894F'
      for (const p of m) if (p.i % 2 === 0 && p.bas - p.haut > 30) { g.fillRect(p.x - 6, p.haut + (p.bas - p.haut) * 0.4, 6, 5); g.fillRect(p.x + 9, p.haut + (p.bas - p.haut) * 0.72, 4, 4) }
    }
    // La fourchette tombe au fond quand la graisse qui la tenait a fondu.
    const fi = Math.floor((fourchette.x - BAC.x) / largeur)
    if (!fourchette.tombe && cols[fi]?.f > 0.6) fourchette.tombe = true
    if (fourchette.tombe && fourchette.y < BAC.y + BAC.h - 40) { fourchette.vy += 500 * dt; fourchette.y = Math.min(BAC.y + BAC.h - 40, fourchette.y + fourchette.vy * dt); fourchette.rot += 2.6 * dt }
    g.save(); g.translate(fourchette.x, fourchette.y); g.rotate(fourchette.rot)
    g.lineCap = 'round'; g.strokeStyle = '#0B2229'; g.lineWidth = 17; g.beginPath(); g.moveTo(0, -120); g.lineTo(0, 30); g.stroke()
    g.strokeStyle = '#B9C4C2'; g.lineWidth = 11; g.beginPath(); g.moveTo(0, -120); g.lineTo(0, 30); g.stroke()
    for (const dx of [-14, 0, 14]) { g.strokeStyle = '#0B2229'; g.lineWidth = 9; g.beginPath(); g.moveTo(dx * 0.4, 30); g.lineTo(dx, 78); g.stroke(); g.strokeStyle = '#B9C4C2'; g.lineWidth = 5; g.stroke() }
    g.restore()
    // La bonde de vidange, au fond.
    g.fillStyle = '#0B2229'; g.beginPath(); g.ellipse(BONDE[0], BONDE[1], 46, 14, 0, 0, 6.3); g.fill()
    g.strokeStyle = '#B9C4C2'; g.lineWidth = 5; g.stroke()
    g.strokeStyle = '#B9C4C2'; g.lineWidth = 4; g.beginPath(); g.moveTo(BONDE[0], BONDE[1] - 12); g.bezierCurveTo(BONDE[0] + 10, BONDE[1] - 60, BONDE[0] - 14, BONDE[1] - 70, BONDE[0] + 6, BONDE[1] - 96); g.stroke()
    g.beginPath(); g.arc(BONDE[0] + 6, BONDE[1] - 106, 10, 0, 6.3); g.stroke()
    if (jeu.robinet) {
      const chaud = jeu.robinet === 'chaud'
      for (let i = 0; i < 3; i++) pa.un({ x: ARRIVEE[0] + (Math.random() - 0.5) * 22, y: ARRIVEE[1] + i * 20, vy: 560, g: 700, vie: 0.6, r: 10, bas: CROUTE.haut + 10, c: chaud ? '#E9705C' : '#9FD0DA' })
      if (chaud && Math.random() < 0.5) pa.vapeur(BAC.x + Math.random() * front * largeur, CROUTE.haut, 1, 16)
      o.agite = Math.min(1, o.agite + 0.06)
    }
    // La croûte a fondu jusqu'à la sortie.
    if (!jeu.ouvert && jeu.chaleur >= 1.18) ouvrir()
  })

  const tourner = (nom) => {
    if (jeu.parti || jeu.ouvert) return
    const avant = jeu.robinet
    jeu.robinet = avant === nom ? null : nom
    sons.tinte(); sons.clapot()
    if (!jeu.robinet) return bruitage('[le robinet se ferme]')
    bruitage(nom === 'chaud' ? "[l'eau chaude arrive]" : "[l'eau froide arrive]")
    if (nom === 'froid' && !jeu.dit.froid) { jeu.dit.froid = 1; setTimeout(() => parler([P, 'Brr. La graisse blanchit. Elle durcit, même.'], [H, "Bravo. Tu fais de la pâte à tarte."]), 1800) }
    if (nom === 'chaud' && !jeu.dit.chaud) { jeu.dit.chaud = 1; setTimeout(() => parler([P, 'Ça fond ! Ça sent la frite.'], [P, "Il ne faut pas que j'arrête avant que ce soit fondu jusqu'à la sortie."]), 1600) }
  }
  const [cx, cy] = ROBINETS.chaud, [fx, fy] = ROBINETS.froid
  zone(touches, 'chaud', "Le robinet rouge. Ouvrir ou fermer", [cx - 55, cy - 55, 110, 110], () => tourner('chaud')).dataset.nom = 'Le robinet rouge'
  zone(touches, 'froid', 'Le robinet bleu. Ouvrir ou fermer', [fx - 55, fy - 55, 110, 110], () => tourner('froid')).dataset.nom = 'Le robinet bleu'
  // Foncer dans la croûte : ça craque, un peu, mais jamais assez.
  zone(touches, 'croute', 'La croûte de graisse', [BAC.x + 60, CROUTE.haut - 10, BAC.w - 160, CROUTE.epais + 20], async () => {
    if (jeu.ouvert || jeu.coup) return
    jeu.coup = true; const x = Math.max(BAC.x + 160, Math.min(BAC.x + BAC.w - 160, heros.x))
    heros.cible = [x, CROUTE.haut + CROUTE.epais + 40, -60]; await pause(0.35)
    sons.cran(); bruitage(jeu.dur > 0.5 ? '[TONK]' : '[CRAC]'); b.eclater(x, CROUTE.haut + CROUTE.epais + 20, 6); heros.tremble = 1
    await pause(0.3); heros.cible = null; heros.tremble = 0; heros.vy = 400; jeu.coup = false
    const n = coups.n++
    if (n === 0) parler([P, "Je fonce dedans. Elle va bien finir par céder."])
    else if (n === 2) parler(jeu.dur > 0.5 ? [P, "Dure comme du bois. Je me suis fait une bosse."] : [P, "Trois coups de tête, trois miettes. Il me faudrait trois mois."], [H, "Tu as une tête de poisson, pas un marteau. Réfléchis plutôt."])
  })
  piste(touches, 'fourchette', 'Une fourchette plantée dans la graisse', [1120, CROUTE.haut - 70, 140, 200], () => {
    if (fourchette.tombe) return parler([P, 'La fourchette est tombée au fond. Bon débarras.'])
    heros.cible = [fourchette.x - 20, CROUTE.haut + CROUTE.epais + 50, -40]; sons.papier(); setTimeout(() => { heros.cible = null }, 900)
    parler([P, "Une fourchette ! Je peux creuser un passage avec."], [P, "... J'ai gratté trois miettes. À ce rythme, je sors pour Noël."], [H, "Et encore. Noël, c'est le jour des huîtres. Évite."])
  }, [P, "La fourchette. Trois miettes par heure. Non."])
  piste(touches, 'bonde', 'La bonde, au fond du bac', [BONDE[0] - 60, BONDE[1] - 125, 120, 150], () => {
    heros.cible = [BONDE[0], BONDE[1] - 70, 80]; sons.bouchon(); bruitage('[glou... glou.]'); o.agite = 0.6
    setTimeout(() => { heros.cible = null }, 1100)
    parler([P, "Une bonde, au fond ! Si je vide le bac, la croûte descendra avec l'eau."], [P, "Elle s'entrouvre et se rebouche aussitôt. La graisse a tout colmaté, même en bas."])
  }, [P, 'La bonde est collée. La graisse est partout.'])
  piste(touches, 'trappe', 'Une trappe de visite, sur le bac', [880, 392, 300, 48], () => parler(
    [P, "Une trappe de visite, sur le dessus du bac !"],
    [P, "Boulonnée. De l'autre côté, évidemment. Les trappes s'ouvrent toujours de l'autre côté."]
  ), [P, 'La trappe. Boulonnée de dehors.'])
  const zSortie = zone(touches, 'sortie', 'La sortie, bouchée par la graisse', [SORTIE[0] - 140, SORTIE[1] - 80, 170, 160], () => jeu.ouvert ? partir() : parler([P, "Bouchée. La croûte arrive pile à sa hauteur."]))
  zSortie.dataset.nom = 'La sortie'

  async function ouvrir() {
    jeu.ouvert = true; jeu.robinet = null
    sons.grosseBulle(); bruitage('[GLOUGLOU]'); b.eclater(SORTIE[0] - 80, SORTIE[1] + 40, 16)
    zSortie.classList.add('sortie'); zSortie.dataset.nom = 'Filer par la sortie'; zSortie.setAttribute('aria-label', 'La croûte a fondu : filer par la sortie')
    await parler([P, "Fondu jusqu'au bout. La sortie est libre."], [H, 'Bien. Tu sens le graillon, mais tu es libre. File.'])
  }
  async function partir() {
    if (jeu.parti) return
    jeu.parti = true; zSortie.hidden = true
    Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    const { x, y } = heros
    await anime(0.7, (k) => { heros.x = x + (SORTIE[0] - 60 - x) * k; heros.y = y + (SORTIE[1] + 10 - y) * k; heros.rot = -20 * k })
    sons.plouf(); bruitage('[FLOUCH]')
    await anime(0.6, (k) => { heros.x = SORTIE[0] - 60 + 500 * k; heros.rot = 0 }, entree)
    finir()
  }
  return {
    aider: () => jeu.ouvert ? parler([H, 'La sortie, à droite. Tu attends que ça refige ?']) : indices('g', INDICES),
    async debut() {
      sons.plouf(); b.eclater(ARRIVEE[0] + 60, 600, 16)
      await pause(0.3)
      await parler([P, 'Pouah. Où je suis tombé ?'], [H, "Le bac à graisse. Tout ce que la cuisine jette finit ici. Moi aussi, presque."], [P, 'Il y a une sortie, là-haut à droite. Mais une croûte jaune la bouche.'])
    }
  }
}
