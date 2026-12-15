import { plan, zone } from './scene.js'
import { diorama } from './trois.js'
import { charger, creerHeros, creerHomard, indices, tirer, touche, piste, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { particules } from './liquide.js'
import { chaqueImage, anime, pause, entree } from './temps.js'
import { etat } from './etat.js'
import { sons } from './son.js'
import { parler, bruitage } from './parole.js'

const COUDE = 430, TROP_PLEIN = 312
const INDICES = [
  [[H, "Sous l'évier, le tuyau fait une bosse. L'eau, c'est comme moi : elle ne monte pas une bosse sans raison."]],
  [[H, "L'eau se met au même niveau des deux côtés. Si l'évier est plus haut que la bosse, ça passe."]],
  [[H, "Ouvre le robinet jusqu'à ce que l'eau dépasse le haut de la bosse. Ensuite, tire la chaînette vers le haut."]]
]
export async function salle4(finir) {
  await charger(4)

  // --- Décor : l'évier modélisé dans Blender (outils/blender/salle4.py) devant le placard peint ---
  const d = await diorama(4, {
    camera: { position: [3.4, 2.4, 15.5], cible: [0.2, 0.3, -1], fov: 46 },
    fond: { z: -2.4, k: 1, x: 0, y: 0 }, piece: {}
  })
  const n = d.n
  // Le chemin du siphon : un tracé SVG caché, qui sert à placer le tuyau 3D, l'eau dedans, et le poisson.
  const pEau = plan('conduite', 0, 1); pEau.style.visibility = 'hidden'
  pEau.innerHTML = '<svg viewBox="0 0 1920 1080" aria-hidden="true"><path d="M800 620V840A60 60 0 0 0 860 900H1270A60 60 0 0 0 1330 840V490A60 60 0 0 1 1390 430H1450A60 60 0 0 1 1510 490V1090"/></svg>'
  const chemin = pEau.querySelector('path'), long = chemin.getTotalLength()
  const points = Array.from({ length: 90 }, (_, i) => { const q = chemin.getPointAtLength(long * i / 89); return [q.x, q.y] })
  d.tube(points, 0.34, 0, '#9FB8BC', { opacite: 0.28 }) // le tuyau, translucide
  const flot = d.tube(points, 0.27, 0, '#2E6874'); flot.remplir(0) // l'eau qui y avance
  const niveau = [362, 505, 876, 114]
  const homard = creerHomard(3, 12, 1080, 622, 0.4)
  const source = { x: 0, y: 0, haut: 440, plafond: 520 }, b = bulles(5, source, 12); b.debit = 0
  const bornes = [480, 560, 900, 575]
  const heros = creerHeros(6, 12, bornes, [560, 565], b.souffler)
  const o = d.eau(niveau, -1.25, 1.05); o.centre = 600
  const pa = particules(8, 12)
  const touches = plan('touches', 0, 20)

  const jeu = { ouvert: false, occupe: false, parti: false, file: 0, tire: 0, plein: false }

  // Longueur d'eau dans le tuyau quand elle s'arrête dans la montée, à la hauteur y.
  const jusque = (y) => 754 + (900 - y)
  chaqueImage((t, dt) => {
    if (jeu.ouvert && niveau[1] > TROP_PLEIN) niveau[1] = Math.max(TROP_PLEIN, niveau[1] - 46 * dt)
    niveau[3] = 619 - niveau[1]; source.plafond = niveau[1] + 15; bornes[1] = Math.min(575, niveau[1] + 70)
    if (jeu.ouvert) {
      for (let i = 0; i < 4; i++) pa.un({ x: 600 + (Math.random() - 0.5) * 16, y: 335 + i * 22, vy: 620, g: 900, vie: 0.8, r: 12, bas: niveau[1] + 10, c: i % 2 ? '#EADFCB' : '#3B7480' })
      o.agite = Math.min(1, o.agite + 0.12)
      if (niveau[1] === TROP_PLEIN && !jeu.plein) { jeu.plein = true; bruitage('[le trop-plein glougloute]') }
    }
    flot.remplir(jeu.file / long)
    n.levier.rotation.z += ((jeu.ouvert ? -1.4 : 0) - n.levier.rotation.z) * 0.5
    n.bonde.position.y = n.bonde.userData.base.position.y + jeu.tire / 100
    homard.rot = jeu.parti ? Math.sin(t * 9) * 5 : 0
  })
  zone(touches, 'bosse', 'La bosse du tuyau', [1270, 375, 300, 180], () => parler([P, "Le tuyau remonte avant de redescendre. Tout en haut de la bosse, il n'y a que de l'air."]))
  const ep = zone(touches, 'eponge', 'Une vieille éponge', [195, 145, 160, 85], () => { ep.hidden = true; n.eponge.rotation.z = 0.07; n.eponge.position.y -= 0.06; sons.papier(); parler([P, 'Encore une ? Elles sont combien ?'], [H, 'Une famille. On ne parle pas du bar.']) })
  zone(touches, 'homard', 'Le homard', [930, 440, 290, 180], () => aider())
  piste(touches, 'tropplein', 'Un petit trou en haut de l\'évier', [1190, 250, 85, 80], () => parler(
    [P, "Un petit trou, en haut de l'évier. Une sortie secrète ?"],
    [P, "Le trop-plein. Il se jette dans le même tuyau, juste après la bonde. Et je n'y passe même pas la tête."]
  ), [P, "Le trop-plein. Trop petit, et il mène au même endroit."])
  piste(touches, 'bidon', 'Les bidons de produit', [1600, 630, 250, 370], () => parler(
    [P, "Du produit vaisselle ! Ça glisse, ça mousse. Ça pousserait l'eau dans le tuyau ?"],
    [H, "Ça pique les yeux, surtout. Et pour dévisser un bouchon, il faut des doigts. Montre-moi tes doigts."]
  ), [P, 'Les bidons. Pas de doigts, pas de bouchon.'])
  piste(touches, 'seau', 'Un seau', [140, 720, 440, 310], () => parler(
    [P, "Un seau ! Si je saute dedans, on m'emportera dehors ?"],
    [H, "On t'emportera en cuisine. Le seau, c'est l'aquarium des gens pressés."]
  ), [P, 'Le seau. Un aquarium, en plus moche.'])
  const zRob = zone(touches, 'robinet', "Le robinet. Maintenir pour faire couler l'eau", [235, 20, 410, 310])
  zRob.dataset.nom = 'Le robinet'
  touches.append(ep) // l'éponge passe devant le robinet
  for (const [id, z] of [['eponge', -0.6], ['homard', -0.84], ['tropplein', -1.25], ['bidon', 'fond'], ['seau', 'fond'], ['robinet', -0.6]]) document.querySelector('#z-' + id).dataset.z = z
  const couler = (oui) => {
    if (jeu.parti || jeu.ouvert === oui) return
    jeu.ouvert = oui; sons.tinte()
    if (oui) { sons.clapot(); bruitage("[l'eau coule]") } else if (niveau[1] <= COUDE - 15 && !jeu.dit) { jeu.dit = 1; parler([P, "L'eau est plus haute que la bosse, maintenant."]) }
  }
  const simple = () => etat.reglages.simple
  zRob.addEventListener('pointerdown', (e) => { if (simple() || e.button) return; zRob.setPointerCapture(e.pointerId); couler(true) })
  for (const ev of ['pointerup', 'pointercancel', 'blur']) zRob.addEventListener(ev, () => { if (!simple()) couler(false) })
  zRob.addEventListener('keydown', (e) => { if (!touche(e)) return; e.preventDefault(); if (!e.repeat) couler(simple() ? !jeu.ouvert : true) })
  zRob.addEventListener('keyup', (e) => { if (touche(e)) { e.preventDefault(); if (!simple()) couler(false) } })
  zRob.addEventListener('click', (e) => { if (simple() || e.detail === 0) couler(!jeu.ouvert) })

  const zBonde = zone(touches, 'bonde', 'La chaînette de la bonde. Tirer vers le haut', [735, 275, 130, 130])
  zBonde.dataset.nom = 'La chaînette'
  tirer(zBonde, -1, (d) => { if (!jeu.occupe) jeu.tire = d }, vider, () => parler([P, 'Il faut tirer dessus, vers le haut. Avec des nageoires. Facile.']))

  async function vider() {
    if (jeu.occupe || jeu.parti) return
    const clavier = zBonde.matches(':focus-visible')
    jeu.occupe = true; jeu.ouvert = false; jeu.tire = 95; sons.bouchon(); bruitage('[POP]')
    if (niveau[1] > COUDE - 15) {
      const de = jeu.file, a = jusque(Math.max(niveau[1], COUDE + 70))
      await anime(1.3, (k) => { jeu.file = Math.max(de, a * k) })
      sons.clapot(); await pause(0.4)
      await anime(0.3, (k) => { jeu.tire = 95 * (1 - k) }); sons.cran()
      jeu.occupe = false
      return parler([P, "L'eau monte dans le tuyau, et elle s'arrête avant la bosse."], [P, "Pile à la même hauteur que dans l'évier."])
    }
    jeu.parti = true; zBonde.hidden = zRob.hidden = true
    Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    const de = jeu.file
    await anime(1.6, (k) => { jeu.file = de + (long - de) * k }, (t) => t)
    sons.grosseBulle(); bruitage('[GLOUGLOUGLOU]')
    const d = parler([P, 'Ça aspire !'], [H, "Ça s'appelle un siphon. Pars devant. Je te suis. Enfin, je réfléchis."])
    if (clavier) document.querySelector('#suite').focus()
    await d
    const { x, y } = heros
    await anime(0.5, (k) => { heros.x = x + (800 - x) * k; heros.y = y + (520 - y) * k; heros.rot = 85 * k })
    heros.pantin.prof(0) // dans le tuyau
    sons.plouf()
    await anime(1.9, (k) => {
      const l = k * long, p = chemin.getPointAtLength(l), q = chemin.getPointAtLength(Math.min(long, l + 12))
      heros.x = p.x; heros.y = p.y; if (l < long - 12) heros.rot = Math.atan2(q.y - p.y, q.x - p.x) * 57.3
      niveau[1] = Math.min(600, niveau[1] + 7)
    }, entree)
    finir()
  }
  const aider = () => indices('s4', INDICES)
  return { aider, debut: () => parler([H, "Bienvenue dans l'évier. C'est comme l'aquarium, avec moins de gravier et plus de spaghettis."], [P, 'Et la mer ?'], [H, "Au bout du tuyau. Mais il fait une bosse, regarde. Sans élan, l'eau ne passe pas."]) }
}
