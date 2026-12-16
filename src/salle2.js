import * as THREE from 'three'
import { zone, souris, plan } from './scene.js'
import { charger, creerHeros, creerHomard, indices, dire, piste, HOMARD as H, VOUS as P } from './monde.js'
import { bulles } from './eau.js'
import { particules } from './liquide.js'
import { chaqueImage, plusTard, anime, pause, entree, rebond } from './temps.js'
import { etat, sauver } from './etat.js'
import { sons } from './son.js'
import { parler, crier, bruitage, suite } from './parole.js'
import { zoomer } from './zoom.js'
import { diorama, profondeur } from './trois.js'
import { decor2, REGLAGES } from './decor2.js'

// L'épuisette : boîte de l'image, et centre du cercle (en coordonnées de scène, position de départ).
const NET = { boite: [0, 0, 760, 498], cercle: [150, 300] }
const INDICES = [
  [[H, "Ce bouchon est trop lourd pour toi. Compare plutôt les deux verres, là-haut. Même olive, pas le même caractère."]],
  [[H, "Dans l'eau salée, tout flotte mieux. Et qui a laissé du gros sel au bord du bac ? Le barman. Il bâcle."]],
  [[H, "Sous la soucoupe, agite l'eau : clique vite, plein de fois. Trois bonnes vagues et le sel tombe. Et si l'épuisette passe, cache-toi."]]
]
export async function salle2(finir) {
  await charger(2) // les pantins

  // --- Décor : le bar et son bac vitré, en volumes (decor2.js) ---
  const d = await diorama(2, REGLAGES), n = d.n, decor = await decor2(d)
  creerHomard(1, 8, 215, 455, 0.36)
  const b = bulles(5, { x: 0, y: 0, haut: 640, plafond: 640 }, 18); b.debit = 0
  const heros = creerHeros(6, 18, [380, 720, 1540, 890], [1000, 800], b.souffler)
  const PH = profondeur(6) // le poisson ; les cachettes sont juste derrière (salle2.py : PF = -0.9)
  const o = d.eau([262, 622, 1396, 362], -2.2, 1.4, '#2B7F92'); o.centre = 510
  const pa = particules(8, 18)
  // L'épuisette : une image plate qui plonge juste devant le poisson, et son ombre sur l'eau.
  const net = await d.image('/img/s2/epuisette.webp', NET.boite, PH + 0.15, NET.cercle)
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshBasicMaterial({ color: '#0B2229', transparent: true, opacity: 0, depthWrite: false }))
  ombre.rotation.x = -Math.PI / 2; ombre.scale.y = 0.45; ombre.position.set(0, -0.8, -0.4); ombre.renderOrder = 7
  net.parent.add(ombre)
  const voirNet = (oui) => { net.visible = oui }; voirNet(false)
  const touches = plan('touches', 0, 20)
  const sous = (id, z) => { document.querySelector('#z-' + id).dataset.z = z }

  const jeu = { cache: null, peche: false, prevenu: false, sel: etat.sel, monte: etat.sel >= 3 ? 1 : 0, elan: 0, parti: false, essais: 0, occupe: false }
  o.sel = jeu.monte
  chaqueImage((t) => {
    decor.vivre(t, etat.reglages.calme)
    // Le bouchon remonte avec la densité, puis danse à la surface.
    const flotte = jeu.monte * (-265 + Math.sin(t * 1.7) * 6), p0 = n.bouchon.userData.base.position
    n.bouchon.position.set(p0.x + (jeu.monte * -40 + (jeu.choc || 0)) / 100, p0.y - flotte / 100, p0.z)
    n.bouchon.rotation.z = n.bouchon.userData.base.rotation.z - jeu.monte * Math.sin(t * 1.3) * 0.12
    jeu.choc = (jeu.choc || 0) * -0.6
    jeu.elan = Math.max(0, jeu.elan - 0.05)
    ;[n.verre_doux, n.verre_sale].forEach((v, i) => { v.rotation.z = v.userData.base.rotation.z + o.agite * Math.sin(t * 20 + i) * 0.02 })
  })
  // La soucoupe glisse vers le bord à chaque vague, puis bascule son sel dans l'eau. anime : on la voit bouger.
  let geste = 0
  const placer = (anim) => {
    const etape = Math.min(3, jeu.sel), s0 = n.soucoupe, t0 = n.sel_tas, p0 = s0.userData.base.position, q0 = t0.userData.base.position
    const cible = { x: p0.x + [0, 0.12, 0.4, 0.4][etape], y: p0.y + [0, 0, 0.05, 0.38][etape], r: s0.userData.base.rotation.z + [0, -0.08, -0.3, Math.PI][etape], // vidée, elle finit retournée
      tx: q0.x + [0, 0.12, 0.45, 0.45][etape], tr: t0.userData.base.rotation.z + [0, -0.08, -0.3, -0.3][etape] }
    const poser = (x, y, r, tx, tr) => { s0.position.x = x; s0.position.y = y; s0.rotation.z = r; t0.position.x = tx; t0.rotation.z = tr }
    const id = ++geste
    if (!anim) { poser(cible.x, cible.y, cible.r, cible.tx, cible.tr); t0.visible = etape < 3; return }
    const d = { x: s0.position.x, y: s0.position.y, r: s0.rotation.z, tx: t0.position.x, tr: t0.rotation.z }, m = (u, v, k) => u + (v - u) * k
    t0.visible = true
    if (etape === 3) // Elle se soulève au bord, pivote cul par-dessus tête, et retombe retournée avec un petit rebond.
      return anime(0.9, (k) => {
        if (id !== geste) return
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, saut = Math.sin(k * Math.PI) * 0.3 + (k > 0.85 ? Math.sin((k - 0.85) / 0.15 * Math.PI) * 0.03 : 0)
        poser(m(d.x, cible.x, e), m(d.y, cible.y, e) + saut, m(d.r, cible.r, e), m(d.tx, cible.tx + 0.15, k), m(d.tr, cible.tr - 0.6, k))
        t0.visible = k < 0.4 // le sel tombe dès qu'elle penche
      }, (k) => k, true)
    // Une glissade sur la vague : elle file vers le bord en tanguant, puis se pose.
    return anime(0.55, (k) => {
      if (id !== geste) return
      const e = 1 - (1 - k) ** 3, tangue = Math.sin(k * Math.PI * 2) * 0.05 * (1 - k)
      poser(m(d.x, cible.x, e), m(d.y, cible.y, e) + Math.sin(k * Math.PI) * 0.03, m(d.r, cible.r, e) + tangue, m(d.tx, cible.tx, e), m(d.tr, cible.tr, e) + tangue)
    }, (k) => k, true)
  }
  const montrer = (anim = false) => {
    placer(anim)
    const libre = jeu.monte === 1
    zSel.hidden = jeu.sel >= 3
    const zs = document.querySelector('#z-soucoupe'); if (zs) zs.hidden = jeu.sel >= 3 // vidée, elle n'est plus une piste
    zBouchon.classList.toggle('sortie', libre)
    zBouchon.dataset.nom = libre ? 'Plonger' : 'Le bouchon'
    zBouchon.setAttribute('aria-label', libre ? "L'évacuation est ouverte : plonger" : "Le bouchon de l'évacuation")
  }

  zone(touches, 'horloge', "L'horloge des marées", [1400, 100, 240, 240], () => zoomer('horloge')).dataset.z = 'fond'
  zone(touches, 'verres', 'Deux verres, deux olives', [775, 325, 380, 225], () => zoomer('verres')).dataset.z = -3.2
  zone(touches, 'homard', "L'aquarium, au loin", [50, 200, 340, 280], () => document.querySelector('#b-aide').click()).dataset.z = 'fond'
  // L'éponge et le parasol : un gag la première fois, puis des cachettes quand l'épuisette passe.
  const cachette = (id, nom, r, place, lignes) => {
    let vu = false
    const z = zone(touches, id, nom, r, () => {
      if (jeu.peche) return cacher(id, place)
      sons.papier(); b.eclater(place[0], place[1] - 30, 7)
      if (!vu) { vu = true; parler(...lignes) }
    })
    z.dataset.nom = nom; z.dataset.z = -0.9
  }
  cachette('eponge', 'Une éponge', [700, 890, 180, 95], [790, 905], [[P, 'Bonjour. Vous habitez ici ?'], [P, "Elle ne répond pas. Elle a l'air d'avoir tout absorbé."]])
  cachette('parasol', 'Un petit parasol', [980, 830, 160, 155], [1062, 915], [[P, "Les vacances de quelqu'un ont mal tourné."], [P, "Mais il fait de l'ombre. Ça peut servir."]])
  function cacher(id, [x, y]) {
    if (jeu.cache || jeu.joue) return // trop tard : l'épuisette a déjà plongé
    jeu.cache = id; heros.cible = [x, y, 0]; heros.vigueur = 1; heros.pantin.prof(-1.6)
    sons.clapot(); bruitage(id === 'eponge' ? "[il se plaque derrière l'éponge]" : '[il se glisse sous le parasol]')
  }
  function sortir() { jeu.cache = null; heros.cible = null; heros.vigueur = 0; heros.pantin.prof(PH) }

  piste(touches, 'soucoupe', 'La soucoupe de gros sel', [380, 462, 265, 95], () => {
    heros.vy = -1500; heros.vigueur = 1; sons.clapot(); b.eclater(heros.x, 720, 8); plusTard(() => { heros.vigueur = 0 }, 500)
    parler([P, "Si je saute assez haut, je la fais tomber moi-même !"], [P, "... Je suis un poisson. Je ne saute pas. Je flotte, avec ambition."])
  }, [P, "Trop haute pour moi. Il faut que l'eau la bouscule à ma place."])
  sous('soucoupe', -1.6)
  piste(touches, 'bouteilles', "L'étagère à sirops", [690, 40, 640, 250], () => parler(
    [P, "Du sirop de grenadine ! Le sucre, ça alourdit l'eau aussi, non ?"],
    [H, "Si. Et il est rangé à deux mètres au-dessus de toi, derrière une vitre. Bonne chance."]
  ), [P, "Le sirop est trop haut. Et je n'ai jamais aimé la grenadine."])
  sous('bouteilles', 'fond')
  const zSel = zone(touches, 'sel', "L'eau sous la soucoupe de sel", [360, 612, 320, 200], () => {})
  zSel.dataset.nom = "Agiter l'eau"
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
    heros.vigueur = 1; heros.vx += (Math.random() < 0.5 ? -1 : 1) * 380; plusTard(() => { heros.vigueur = 0 }, 250)
    remuer(0.36)
    if (!jeu.dit && jeu.elan < 1) { jeu.dit = 1; bruitage('[vaguelette : plus vite !]') }
  })
  async function vague() {
    if (jeu.occupe || jeu.sel >= 3) return
    jeu.occupe = true; jeu.elan = 0; o.agite = 1
    sons.plouf(); pa.gerbe(510, 620, 22, 560)
    await pause(0.25)
    jeu.sel++; montrer(true); sons.tinte(); bruitage(jeu.sel < 3 ? '[la soucoupe glisse]' : '[le sel tombe]')
    // La vague n'est sauvegardée qu'une fois l'épuisette passée : recharger la page ne permet pas d'y échapper.
    if (jeu.sel < 3) { await pause(0.7); await epuisette(); etat.sel = jeu.sel; sauver(); jeu.occupe = false; return }
    etat.sel = jeu.sel; sauver()
    sons.sel(); pa.sel(520, 570, 930)
    await pause(1.5)
    anime(2, (k) => { o.sel = k })
    await pause(0.7); sons.bouchon(); bruitage('[POP]'); b.eclater(1480, 900, 18)
    await anime(1.5, (k) => { jeu.monte = k }, rebond)
    jeu.monte = 1; montrer()
    await parler([P, "C'est salé ! On dirait la maison."], [P, "Et le bouchon est remonté tout seul."], [H, "Tu vois l'épuisette ? Moi oui. Elle vient par ici. Ne m'attends pas."])
    jeu.occupe = false
  }
  // --- L'épuisette : une ombre sur l'eau, trois secondes pour se cacher, puis elle plonge. ---
  const poserNet = (x, y, rot = 0) => net.poser(x, y, rot)
  async function epuisette() {
    jeu.peche = true
    sons.pas(); bruitage("[des pas au-dessus du bac]")
    // Le homard prévient sans bloquer le jeu : on peut filer se cacher pendant qu'il parle.
    const premier = !jeu.prevenu
    if (premier) { jeu.prevenu = true; crier([H, "L'épuisette ! Cache-toi, vite !"]) } // urgent : ça ne fait pas la queue
    else bruitage("[l'épuisette revient : cache-toi !]")
    // L'ombre grandit là où est le poisson, pendant qu'on a le temps de filer.
    const delai = (etat.reglages.simple ? 5 : 3) + (premier ? 1.5 : 0), vise = { x: heros.x }
    await anime(delai, (k) => { if (!jeu.cache) vise.x = heros.x; ombre.position.copy(d.versMonde(vise.x, 626, PH + 0.15)); ombre.material.opacity = (Math.round(k * 5) / 6 + 0.1) * 0.7; ombre.scale.set(0.5 + k * 0.5, 0.45 * (0.5 + k * 0.5), 1) }, (t) => t, true)
    jeu.joue = true // l'épuisette plonge : c'est joué, caché ou pas
    const x = jeu.cache ? (heros.x < 900 ? 1250 : 560) : vise.x, fond = 760
    if (premier && document.querySelector('#dit').textContent.startsWith("L'épuisette")) suite()
    voirNet(true); ombre.material.opacity = 0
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
      jeu.sel = Math.max(0, jeu.sel - 1); montrer(true); sons.tinte(); bruitage('[la soucoupe recule]')
      parler([P, 'Les mailles ! Trop larges pour moi. Ouf.'], [H, "Et la soucoupe a reculé avec tes vagues. La prochaine fois, cache-toi."])
    }
    jeu.peche = jeu.joue = false
    if (jeu.cache) sortir()
  }
  async function plonger() {
    if (jeu.parti) return
    jeu.parti = true; zBouchon.hidden = true
    Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    const { x, y } = heros
    // Il file au-dessus de la bonde, puis l'évacuation l'aspire : il tourne, rapetisse et s'efface dans le trou.
    // (Il ne descend jamais sous le fond du bac : on ne le voit pas traverser le décor.)
    const BX = 1480, BY = 984, BZ = -0.42 // la bonde (decor2.js : XB, SOL, ZB) ; le poisson glisse jusqu'à sa profondeur
    await anime(0.6, (k) => { heros.x = x + (BX - x) * k; heros.y = y + (BY - 110 - y) * k; heros.pantin.prof?.(PH + (BZ - PH) * k) })
    sons.grosseBulle(); bruitage('[GLOUP]'); b.eclater(BX, BY, 20)
    await anime(0.9, (k) => {
      const r = 50 * (1 - k), a = k * 9
      heros.x = BX + Math.cos(a) * r; heros.y = BY - 110 * (1 - k) ** 2 + Math.sin(a) * r * 0.3
      heros.rot = 90 * Math.min(1, k * 2) + k * 160; heros.taille = Math.max(0.02, 1 - k * 0.97)
      heros.pantin.opacite?.(Math.min(1, (1 - k) * 2.5))
    }, entree)
    heros.pantin.voir?.(false); if (heros.el) heros.el.style.visibility = 'hidden'
    finir()
  }
  const aider = () => jeu.sel >= 3 && jeu.monte < 1 ? dire([H, 'Le sel est dans l\'eau, gamin. Regarde le bouchon, et attends.']) : jeu.monte === 1 ? dire([H, "L'évacuation est ouverte. Plonge, avant que je change d'avis pour toi."]) : indices('s2', INDICES)
  montrer()
  return { aider, debut: () => jeu.sel ? null : parler([P, "De l'eau du robinet. Fade. Zéro étoile."], [H, "Le bac du bar. L'évacuation au fond mène à la cuisine. Enfin, sous le bouchon."], [P, 'La cuisine ? Mais c\'est là que...'], [H, "La mer est derrière la cuisine, gamin. Je n'ai pas dessiné les plans."]) }
}
