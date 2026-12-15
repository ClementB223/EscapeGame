import { zone, souris, plan, image } from './scene.js'
import { charger, creerHeros, creerHomard, indices, voir, piste, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { eau, particules } from './liquide.js'
import { chaqueImage, anime, pause, entree, rebond } from './temps.js'
import { etat, sauver } from './etat.js'
import { sons } from './son.js'
import { parler, bruitage, suite } from './parole.js'
import { zoomer } from './zoom.js'

// L'épuisette : boîte de l'image, et centre du cercle (en coordonnées de scène, position de départ).
const NET = { boite: [0, 0, 760, 498], cercle: [150, 300] }
const INDICES = [
  [[H, "Ce bouchon est trop lourd pour toi. Compare plutôt les deux verres, là-haut. Même olive, pas le même caractère."]],
  [[H, "Dans l'eau salée, tout flotte mieux. Et qui a laissé du gros sel au bord du bac ? Le barman. Il bâcle."]],
  [[H, "Sous la soucoupe, agite l'eau : clique vite, plein de fois. Trois bonnes vagues et le sel tombe. Et si l'épuisette passe, cache-toi."]]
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
  // L'épuisette en deux couches : le fond (manche, arrière du cercle, filet du fond) passe derrière le poisson,
  // l'avant (bord avant du cercle et filet) devant lui. Une fois pris, il est vraiment dans le filet.
  const pNet = plan('epuisette', 18, 5), pAvant = plan('epuisette-avant', 18, 7)
  const nets = [image(pNet, '/img/s2/epuisette.webp', NET.boite), image(pAvant, '/img/s2/epuisette.webp', NET.boite)]
  nets[1].classList.add('net-avant')
  pNet.insertAdjacentHTML('afterbegin', '<div class="ombre-net"></div>')
  const ombre = pNet.firstChild
  const voirNet = (oui) => nets.forEach((n) => { n.style.visibility = oui ? 'visible' : 'hidden' }); voirNet(false)
  poser('avant', 18, 9)
  const touches = document.createElement('div'); document.querySelector('.plan[data-nom=avant]').after(touches); touches.className = 'plan'; touches.style.zIndex = 20

  const jeu = { cache: null, peche: false, prevenu: false, sel: etat.sel, monte: etat.sel >= 3 ? 1 : 0, elan: 0, parti: false, essais: 0, occupe: false }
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
  // L'éponge et le parasol : un gag la première fois, puis des cachettes quand l'épuisette passe.
  const cachette = (id, nom, r, place, lignes) => {
    let vu = false
    const z = zone(touches, id, nom, r, () => {
      if (jeu.peche) return cacher(id, place)
      sons.papier(); b.eclater(place[0], place[1] - 30, 7)
      if (!vu) { vu = true; parler(...lignes) }
    })
    z.dataset.nom = nom
  }
  cachette('eponge', 'Une éponge', [700, 890, 180, 95], [790, 905], [[P, 'Bonjour. Vous habitez ici ?'], [P, "Elle ne répond pas. Elle a l'air d'avoir tout absorbé."]])
  cachette('parasol', 'Un petit parasol', [980, 830, 160, 155], [1062, 915], [[P, "Les vacances de quelqu'un ont mal tourné."], [P, "Mais il fait de l'ombre. Ça peut servir."]])
  const plan_heros = heros.el.parentElement
  function cacher(id, [x, y]) {
    if (jeu.cache) return
    jeu.cache = id; heros.cible = [x, y, 0]; heros.vigueur = 1; plan_heros.style.zIndex = 3
    sons.clapot(); bruitage(id === 'eponge' ? "[il se plaque derrière l'éponge]" : '[il se glisse sous le parasol]')
  }
  function sortir() { jeu.cache = null; heros.cible = null; heros.vigueur = 0; plan_heros.style.zIndex = 6 }

  piste(touches, 'soucoupe', 'La soucoupe de gros sel', [380, 462, 265, 95], () => {
    heros.vy = -1500; heros.vigueur = 1; sons.clapot(); b.eclater(heros.x, 720, 8); setTimeout(() => { heros.vigueur = 0 }, 500)
    parler([P, "Si je saute assez haut, je la fais tomber moi-même !"], [P, "... Je suis un poisson. Je ne saute pas. Je flotte, avec ambition."])
  }, [P, "Trop haute pour moi. Il faut que l'eau la bouscule à ma place."])
  piste(touches, 'bouteilles', "L'étagère à sirops", [690, 40, 640, 250], () => parler(
    [P, "Du sirop de grenadine ! Le sucre, ça alourdit l'eau aussi, non ?"],
    [H, "Si. Et il est rangé à deux mètres au-dessus de toi, derrière une vitre. Regarde ce qui est à portée de nageoire."]
  ), [P, "Le sirop est trop haut. Et je n'ai jamais aimé la grenadine."])
  const zSel = zone(touches, 'sel', "L'eau sous la soucoupe de sel. Cliquer plusieurs fois, vite, pour faire des vagues", [360, 612, 320, 200], () => {})
  zSel.dataset.nom = "Agiter l'eau (cliquer vite)"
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
  // Chaque clic donne un coup de queue : trois ou quatre clics rapides font une vague.
  zSel.addEventListener('click', (e) => {
    if (jeu.peche) return jeu.cache ? null : bruitage('[cache-toi !]')
    if (etat.reglages.simple || e.detail === 0) return vague()
    heros.vigueur = 1; heros.vx += (Math.random() < 0.5 ? -1 : 1) * 380; setTimeout(() => { heros.vigueur = 0 }, 250)
    remuer(0.36)
    if (!jeu.dit && jeu.elan < 1) { jeu.dit = 1; bruitage('[vaguelette : plus vite !]') }
  })
  async function vague() {
    if (jeu.occupe || jeu.sel >= 3) return
    jeu.occupe = true; jeu.elan = 0; o.agite = 1
    sons.plouf(); pa.gerbe(510, 620, 22, 560)
    await pause(0.25)
    jeu.sel++; etat.sel = jeu.sel; sauver(); montrer(); sons.tinte(); bruitage(jeu.sel < 3 ? '[la soucoupe glisse]' : '[le sel tombe]')
    if (jeu.sel < 3) { await pause(0.7); await epuisette(); jeu.occupe = false; return }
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
  // --- L'épuisette : une ombre sur l'eau, trois secondes pour se cacher, puis elle plonge. ---
  const poserNet = (x, y, rot = 0) => nets.forEach((net) => { net.style.transform = `translate(${x - NET.cercle[0]}px,${y - NET.cercle[1]}px) rotate(${rot}deg)`; net.style.transformOrigin = `${NET.cercle[0] - NET.boite[0]}px ${NET.cercle[1] - NET.boite[1]}px` })
  async function epuisette() {
    jeu.peche = true
    sons.pas(); bruitage("[des pas au-dessus du bac]")
    // Le homard prévient sans bloquer le jeu : on peut filer se cacher pendant qu'il parle.
    const premier = !jeu.prevenu
    if (premier) { jeu.prevenu = true; parler([H, "L'épuisette ! Cache-toi derrière l'éponge ou le parasol. Vite !"]) }
    else bruitage("[l'épuisette revient : cache-toi !]")
    // L'ombre grandit là où est le poisson, pendant qu'on a le temps de filer.
    const delai = (etat.reglages.simple ? 5 : 3) + (premier ? 1.5 : 0), vise = { x: heros.x }
    await anime(delai, (k) => { if (!jeu.cache) vise.x = heros.x; ombre.style.left = vise.x - 160 + 'px'; ombre.style.opacity = Math.round(k * 5) / 6 + 0.1; ombre.style.scale = 0.5 + k * 0.5 }, (t) => t)
    const x = jeu.cache ? (heros.x < 900 ? 1250 : 560) : vise.x, fond = 760
    if (premier && document.querySelector('#dit').textContent.startsWith("L'épuisette")) suite()
    voirNet(true); ombre.style.opacity = 0
    await anime(0.45, (k) => poserNet(x + 260 * (1 - k), -260 + (fond + 260) * k, -12 * (1 - k)), entree)
    sons.plouf(); bruitage('[SPLASH]'); pa.gerbe(x, 630, 20, 520); o.agite = 1
    if (jeu.cache) {
      await anime(0.9, (k) => poserNet(x + Math.sin(k * 9) * 60, fond - Math.sin(k * 3.1) * 25, Math.sin(k * 9) * 6), (t) => t)
      await anime(0.5, (k) => poserNet(x, fond - (fond + 300) * k, 8 * k), entree)
      voirNet(false); sortir()
      bruitage(jeu.prevenu === 'deux' ? '[raté ! continue à agiter]' : "[bredouille ! continue à agiter l'eau]")
      jeu.prevenu = 'deux'
    } else {
      // Pris ! L'épuisette remonte, le poisson se débat et glisse entre les mailles.
      heros.cible = [x, fond, 0]; heros.tremble = 1
      await anime(0.9, (k) => { const y = fond - 380 * k; poserNet(x, y, 6 * k); heros.cible = [x, y - 10, 90] }, entree)
      sons.bulle(1.6); await pause(0.5)
      heros.cible = null; heros.tremble = 0; heros.vy = 500; sons.plouf(); bruitage('[PLOC]'); pa.gerbe(x, 630, 14)
      await anime(0.5, (k) => poserNet(x, fond - 380 - 600 * k, 6), entree)
      voirNet(false)
      jeu.sel = Math.max(0, jeu.sel - 1); etat.sel = jeu.sel; sauver(); montrer(); sons.tinte(); bruitage('[la soucoupe recule]')
      parler([P, 'Les mailles ! Trop larges pour moi. Ouf.'], [H, "Et la soucoupe a reculé avec tes vagues. La prochaine fois, cache-toi."])
    }
    jeu.peche = false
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
