// Salle 4, l'évier : remplir au-dessus de la bosse du tuyau, puis tirer la bonde pour amorcer le siphon.
import { plan, zone, voir, $ } from './scene.js'
import { charger, creerHeros, creerHomard, indices, maintenir, tirer, partir, HOMARD as H, VOUS as P } from './monde.js'
import { bulles, eau, particules } from './effets.js'
import { chaqueImage, anime, pause, entree, lineaire } from './temps.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

const BOSSE = 430, TROP_PLEIN = 312 // hauteurs (y) : le haut de la bosse, le niveau maximum de l'évier
const CONDUITE = 'M800 620V840A60 60 0 0 0 860 900H1270A60 60 0 0 0 1330 840V490A60 60 0 0 1 1390 430H1450A60 60 0 0 1 1510 490V1090'
const INDICES = [
  [[H, "Sous l'évier, le tuyau fait une bosse. L'eau, c'est comme moi : elle ne monte pas une bosse sans raison."]],
  [[H, "L'eau se met au même niveau des deux côtés. Si l'évier est plus haut que la bosse, ça passe."]],
  [[H, "Ouvre le robinet jusqu'à ce que l'eau dépasse le haut de la bosse. Ensuite, tire la chaînette vers le haut."]]
]
export async function salle4(finir) {
  const { poser } = await charger(4)
  poser('fond', 8, 0)
  // L'eau dans la conduite : un trait SVG qu'on remplit sur une longueur donnée.
  const pEau = plan('conduite', 12, 1)
  pEau.innerHTML = '<svg viewBox="0 0 1920 1080" class="conduite" aria-hidden="true"><path class="ombre"/><path class="flot"/><path class="reflets"/></svg>'
  const [chemin, flot, reflets] = pEau.querySelectorAll('path')
  for (const p of [chemin, flot, reflets]) p.setAttribute('d', CONDUITE)
  const long = chemin.getTotalLength()
  poser('tuyau', 12, 2)
  const niveau = [362, 505, 876, 114] // l'eau de l'évier : [x, y, largeur, hauteur]
  const homard = creerHomard(3, 12, 1080, 622, 0.4)
  const bonde = poser('bonde', 12, 4)
  const source = { x: 0, y: 0, haut: 440, plafond: 520 }, b = bulles(5, source, 12)
  b.debit = 0
  const bornes = [480, 560, 900, 575]
  const heros = creerHeros(6, 12, bornes, [560, 565], b.souffler)
  const o = eau(2, 12, niveau)
  o.centre = 600
  const pa = particules(8, 12)
  poser('robinet', 12, 9)
  const leviers = [poser('levier_0', 12, 10), poser('levier_1', 12, 10)]
  const eponge = poser('eponge', 12, 9)
  const touches = plan('touches', 12, 20)

  // file : longueur d'eau dans la conduite. tire : de combien la chaînette est tirée.
  const jeu = { ouvert: false, occupe: false, parti: false, file: 0, tire: 0, plein: false, dit: false }

  // Longueur d'eau dans la conduite quand elle s'arrête dans la montée, à la hauteur y.
  const jusque = (y) => 754 + (900 - y)
  chaqueImage((t, dt) => {
    if (jeu.ouvert && niveau[1] > TROP_PLEIN) niveau[1] = Math.max(TROP_PLEIN, niveau[1] - 46 * dt)
    niveau[3] = 619 - niveau[1]
    source.plafond = niveau[1] + 15
    bornes[1] = Math.min(575, niveau[1] + 70)
    if (jeu.ouvert) {
      for (let i = 0; i < 4; i++) pa.un({ x: 600 + (Math.random() - 0.5) * 16, y: 335 + i * 22, vy: 620, g: 900, vie: 0.8, r: 12, bas: niveau[1] + 10, c: i % 2 ? 'blanc' : 'eau' })
      o.agite = Math.min(1, o.agite + 0.12)
      if (niveau[1] === TROP_PLEIN && !jeu.plein) { jeu.plein = true; bruitage('[le trop-plein glougloute]') }
    }
    flot.setAttribute('stroke-dasharray', `${jeu.file} ${long}`)
    reflets.setAttribute('stroke-dasharray', '40 60')
    reflets.setAttribute('stroke-dashoffset', -t * 300 % 100)
    reflets.style.opacity = jeu.parti ? 0.7 : 0
    voir(leviers[0], !jeu.ouvert)
    voir(leviers[1], jeu.ouvert)
    bonde.firstChild.style.transform = `translateY(${-jeu.tire}px)`
    homard.rot = jeu.parti ? Math.sin(t * 9) * 5 : 0
  })

  zone(touches, 'bosse', 'La bosse du tuyau', [1270, 375, 300, 180], () => parler([P, "Le tuyau remonte avant de redescendre. Tout en haut de la bosse, il n'y a que de l'air."]))
  zone(touches, 'homard', 'Le homard', [930, 440, 290, 180], () => aider())
  const zRob = zone(touches, 'robinet', 'Le robinet', [235, 20, 410, 310], null, "Le robinet. Maintenir pour faire couler l'eau")
  // L'éponge vient après le robinet dans le DOM : elle passe devant lui.
  const zEponge = zone(touches, 'eponge', 'Une vieille éponge', [195, 145, 160, 85], () => {
    zEponge.hidden = true
    eponge.firstChild.style.transform = 'rotate(-4deg) translateY(6px)'
    sons.papier()
    parler([P, 'Encore une ? Elles sont combien ?'], [H, 'Une famille. On ne parle pas du bar.'])
  })

  const couler = (oui) => {
    if (jeu.parti || jeu.ouvert === oui) return
    jeu.ouvert = oui
    sons.tinte()
    if (oui) { sons.clapot(); bruitage("[l'eau coule]") }
    else if (niveau[1] <= BOSSE - 15 && !jeu.dit) { jeu.dit = true; parler([P, "L'eau est plus haute que la bosse, maintenant."]) }
  }
  maintenir(zRob, () => couler(true), () => couler(false), () => jeu.ouvert)

  const zBonde = zone(touches, 'bonde', 'La chaînette', [735, 275, 130, 130], null, 'La chaînette de la bonde. Tirer vers le haut')
  tirer(zBonde, -1, (d) => { if (!jeu.occupe) jeu.tire = d }, vider, () => parler([P, 'Il faut tirer dessus, vers le haut.']))

  async function vider() {
    if (jeu.occupe || jeu.parti) return
    const clavier = zBonde.matches(':focus-visible')
    jeu.occupe = true; jeu.ouvert = false; jeu.tire = 95
    sons.bouchon(); bruitage('[POP]')
    // Pas assez d'eau : elle monte dans la conduite et s'arrête au niveau de l'évier.
    if (niveau[1] > BOSSE - 15) {
      const de = jeu.file, a = jusque(Math.max(niveau[1], BOSSE + 70))
      await anime(1.3, (k) => { jeu.file = Math.max(de, a * k) })
      sons.clapot()
      await pause(0.4)
      await anime(0.3, (k) => { jeu.tire = 95 * (1 - k) })
      sons.cran()
      jeu.occupe = false
      return parler([P, "L'eau monte dans le tuyau, et elle s'arrête avant la bosse."], [P, "Pile à la même hauteur que dans l'évier."])
    }
    // Assez d'eau : le siphon s'amorce et aspire tout.
    jeu.parti = true; zBonde.hidden = zRob.hidden = true
    partir(heros)
    const de = jeu.file
    await anime(1.6, (k) => { jeu.file = de + (long - de) * k }, lineaire)
    sons.grosseBulle(); bruitage('[GLOUGLOUGLOU]')
    const d = parler([P, 'Ça aspire !'], [H, "Ça s'appelle un siphon. Pars devant. Je te suis. Enfin, je réfléchis."])
    if (clavier) $('#suite').focus()
    await d
    const { x, y } = heros
    await anime(0.5, (k) => { heros.x = x + (800 - x) * k; heros.y = y + (520 - y) * k; heros.rot = 85 * k })
    heros.el.parentElement.style.zIndex = 1
    sons.plouf()
    // Le poisson suit la conduite jusqu'au bout.
    await anime(1.9, (k) => {
      const l = k * long, p = chemin.getPointAtLength(l), q = chemin.getPointAtLength(Math.min(long, l + 12))
      heros.x = p.x; heros.y = p.y
      if (l < long - 12) heros.rot = Math.atan2(q.y - p.y, q.x - p.x) * 57.3
      niveau[1] = Math.min(600, niveau[1] + 7)
    }, entree)
    finir()
  }
  const aider = () => indices('s4', INDICES)
  return {
    aider,
    debut: () => parler(
      [H, "Bienvenue dans l'évier. C'est comme l'aquarium, avec moins de gravier et plus de spaghettis."],
      [P, 'Et la mer ?'],
      [H, "Au bout du tuyau. Mais il fait une bosse, regarde. Sans élan, l'eau ne passe pas."])
  }
}
