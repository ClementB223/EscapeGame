import * as THREE from 'three'
import { plan, zone, ancres } from './scene.js'
import { diorama } from './trois.js'
import { decor6, REGLAGES } from './decor6.js'
import { charger, creerHeros, indices, dire, tirer, piste, HOMARD as H, VOUS as P, CREVETTE as K } from './monde.js'
import { bulles } from './eau.js'
import { chaqueImage, pause, anime, rebond, entree } from './temps.js'
import { sons } from './son.js'
import { parler, bruitage, parleEnCours } from './parole.js'
import { penalite } from './chrono.js'
import { etat, sauver } from './etat.js'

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
  const { m } = await charger(6)
  // --- Décor : le dessin 2D de la vanne, en volume, au cadrage de l'aquarium (decor6.js) ---
  const d = await diorama(6, REGLAGES)
  await decor6(d, FILTRE)
  const n = d.n
  const pos = { grille: 0, temp: 0, sens: 0 }, calques = {}, saut = {}
  // Les symboles des roues, posés dans les hublots ; un seul visible par roue.
  for (const id in ROUES) calques[id] = await Promise.all(ROUES[id].choix.map(([f]) => d.image(`/img/s6/${f}.webp`, m[f], -1.15)))
  const b = bulles(5, { x: 0, y: 0, haut: 60 }, 14); b.debit = 0
  const heros = creerHeros(4, 14, [200, 780, 1500, 960], [300, 860], b.souffler)
  // --- La crevette, derrière les mailles du filtre ---
  const kv = await d.image('/img/s6/crevette.webp', [FILTRE.x - 95, FILTRE.y - 95, 190, 190], -0.85)
  // Les mailles du filtre : des fils de métal, verticaux et horizontaux, qu'on ronge un par un.
  const metal = new THREE.MeshStandardMaterial({ color: '#EADFCB', roughness: 0.35, metalness: 0.3 })
  const traits = []
  for (let i = 0; i < 9; i++) {
    const dd = -FILTRE.r + 12 + i * (FILTRE.r * 2 - 24) / 8, h = Math.sqrt(FILTRE.r ** 2 - dd ** 2)
    for (const vertical of [true, false]) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h * 0.02, 8), metal)
      f.position.copy(d.versMonde(FILTRE.x + (vertical ? dd : 0), FILTRE.y + (vertical ? 0 : dd), vertical ? -0.5 : -0.56))
      if (!vertical) f.rotation.z = Math.PI / 2
      f.castShadow = true; traits.push(d.ajouter(f))
    }
  }
  const k = { x: FILTRE.x, y: FILTRE.y, rot: 0, libre: false, mailles: 0, aide: false, tremble: 0 }
  ancres.set(K, () => ({ x: k.x, y: k.y - (k.libre ? 90 : FILTRE.r + 20) }))
  const touches = plan('touches', 0, 20)
  let baisse = false, tire = 0, ronge = false
  chaqueImage(() => {
    for (const id in ROUES) {
      saut[id] = (saut[id] || 0) * 0.6
      for (const e of calques[id]) e.poser(ROUES[id].x, 470, saut[id])
    }
    n.levier.position.y = n.levier.userData.base.position.y - (baisse ? 110 : tire * 0.5) / 100
    const t = performance.now() / 1000, va = etat.reglages.calme ? 0 : 1 // mouvements réduits : elle ne se dandine plus
    k.tremble *= 0.8
    kv.poser(k.x + (Math.random() - 0.5) * k.tremble * 14 * va, k.y + Math.sin(t * 2.2) * 6 * va + (k.aide ? tire * 0.5 : 0), k.rot + Math.sin(t * 1.7) * 4 * va)
  })
  function montrer(id) {
    const r = ROUES[id], z = document.querySelector('#z-' + id), actuel = r.choix[pos[id]][1]
    calques[id].forEach((e, i) => { e.visible = i === pos[id] })
    z.dataset.nom = actuel; z.setAttribute('aria-label', `${r.nom} : ${actuel}. Changer`)
  }
  for (const id in ROUES) {
    zone(touches, id, '', [ROUES[id].x - 175, 295, 350, 350], () => {
      if (baisse) return
      pos[id] = (pos[id] + 1) % ROUES[id].choix.length; saut[id] = 38; sons.vanne(); montrer(id); garder()
    })
    montrer(id)
  }
  const zF = zone(touches, 'filtre', 'Le filtre. Cliquer plusieurs fois pour ronger les mailles', [FILTRE.x - FILTRE.r, FILTRE.y - FILTRE.r, FILTRE.r * 2, FILTRE.r * 2], async () => {
    if (k.libre) return
    if (!k.parle) { k.parle = true; garder(); return parler([K, 'Psst ! Toi ! Oui, le poisson.'], [K, "Je suis coincée dans ce filtre depuis mardi. Ronge les mailles, et je te donne un coup de pince."], [P, "Une crevette qui parle. J'aurai tout vu, ce soir."]) }
    if (ronge) return
    ronge = true; k.mailles++; garder()
    // Le poisson prend de l'élan, fonce sur le filtre, mord une maille et tire en secouant la tête. Elle casse.
    const m = k.mailles, hy = FILTRE.y + [-45, 35, -10, 55][m - 1], bord = FILTRE.x - FILTRE.r + 25, x0 = heros.x, y0 = heros.y
    Object.assign(heros, { fixe: true, sens: 1, vigueur: 1 })
    await anime(0.35, (q) => { heros.x = x0 + (bord - 190 - x0) * q; heros.y = y0 + (hy - y0) * q; heros.rot = 14 * Math.sin(q * Math.PI) }, undefined, true)
    await anime(0.16, (q) => { heros.x = bord - 190 + 190 * q; heros.taille = 1 + 0.08 * q; heros.rot = -6 * q }, entree, true)
    sons.cran(); k.tremble = 1; b.eclater(bord + 10, hy, 4); heros.tremble = 0.5
    await anime(0.5, (q) => { heros.rot = 16 * Math.sin(q * Math.PI * 5) * (1 - q * 0.4); heros.x = bord - 18 * Math.abs(Math.sin(q * Math.PI * 5)); heros.taille = 1.08 - 0.08 * q }, (q) => q, true)
    heros.tremble = 0; k.tremble = 1.4; sons.papier(); bruitage(m < MAILLES ? '[CRAC]' : '[CRAAAC]'); b.eclater(bord + 30, hy, 8)
    // Les fils de cette rangée sautent et tombent au fond en tournoyant.
    traits.forEach((f, i) => {
      if (i % MAILLES !== m - 1) return
      const p0 = f.position.clone(), r0 = f.rotation.z, vx = (Math.random() - 0.3) * 1.2, s = Math.random() < 0.5 ? -1 : 1
      anime(0.9, (q) => { f.position.set(p0.x + vx * q, p0.y + 0.9 * q - 4.2 * q * q, p0.z + 0.3 * q); f.rotation.z = r0 + s * 7 * q; f.scale.setScalar(1 - 0.5 * q) }, (q) => q, true).then(() => { f.visible = false })
    })
    // Il recule, la maille entre les dents, et la recrache.
    await anime(0.45, (q) => { heros.x = bord - 150 * q; heros.rot = -10 * (1 - q) }, undefined, true)
    Object.assign(heros, { fixe: false, vx: 0, vy: 0, rot: 0, taille: 1, vigueur: 0 }); ronge = false
    if (m < MAILLES) { if (m === 3) parler([K, 'Encore une ! Tu y es presque !']); return }
    k.libre = true; zF.hidden = true
    sons.bouchon(); bruitage('[POP]'); b.eclater(FILTRE.x, FILTRE.y, 18)
    await anime(0.8, (q) => { k.x = FILTRE.x - 260 * q; k.y = FILTRE.y - 140 * Math.sin(q * 3.1) - 40 * q; k.rot = -360 * q }, rebond)
    k.rot = 0
    await parler([K, 'Libre ! Merci, le poisson.'], [K, "La grille de sortie, tout au bout ? Je l'ai vue de près, j'y suis restée collée trois jours. Des losanges. Partout. Je les vois encore en fermant les yeux."], [K, "Et l'eau, chaude ! J'ai vu la sortie fumer, l'autre soir. Chaude, j'en mettrais mes antennes à couper."], [K, 'Et ce levier, je le connais. Tout seul, personne ne le baisse. On tire ensemble quand tu es prêt.'])
    await anime(0.7, (q) => { k.x = FILTRE.x - 260 + (1040 - FILTRE.x + 260) * q; k.y = FILTRE.y - 40 + (760 - FILTRE.y + 40) * q })
    k.aide = true; garder() // elle est au levier : maintenant seulement, on peut tirer à deux
  })
  zF.dataset.nom = 'Le filtre'; zF.dataset.z = -0.5
  // Un autre poisson est passé par là. Il avait tort.
  await d.image(await graffiti(), [40, 890, 480, 150], -2.38)
  piste(touches, 'graffiti', 'Un graffiti sur le mur', [30, 890, 490, 140], () => parler(
    [P, "Quelqu'un a gratté le mur. « Gérard est passé ici. Tout en chaud. Trous ronds. »"],
    k.libre ? [K, "Gérard ? Un turbot. Il est remonté en cuisine mardi. On ne l'a jamais revu."] : [P, "Gérard. Qui est Gérard ? Et où est Gérard, maintenant ?"],
    [P, "La note du plombier disait autre chose. Je préfère croire le plombier."]
  ), [P, "Le graffiti de Gérard. Gérard s'est trompé, je crois."])
  const z = zone(touches, 'levier', 'Le levier. Tirer vers le bas pour ouvrir la vanne', [830, 700, 270, 330])
  z.dataset.nom = 'Le levier'; z.dataset.z = -0.8
  for (const id in ROUES) document.querySelector('#z-' + id).dataset.z = -1.15
  document.querySelector('#z-graffiti').dataset.z = -2.38
  // Fausse piste : Gérard a aussi marqué la roue de la marée, à la craie. Gérard se trompe toujours.
  await d.image(await craie(), [1100, 735, 300, 100], -2.38)
  piste(touches, 'craie', 'Une marque à la craie', [1100, 735, 300, 100], () => parler(
    [P, "À la craie, sous la roue de la marée : « MONTANTE ! » avec une flèche. Signé : G."],
    k.libre ? [K, "G… comme Gérard. Le turbot. Celui qu'on n'a jamais revu."] : [P, 'G. Comme… Gérard ?']
  ), [P, "La craie de Gérard : marée montante, d'après lui."])
  document.querySelector('#z-craie').dataset.z = -2.38
  tirer(z, 1, (v) => { tire = k.aide ? v : Math.min(v, 22) }, ouvrir, () => parler([P, k.aide ? 'Il faut le tirer vers le bas. Quand je serai sûr.' : "Il faut le tirer vers le bas. S'il voulait bien bouger."]))
  async function ouvrir() {
    if (baisse) return
    if (!k.aide) {
      tire = 0; sons.cran(); bruitage('[le levier ne bouge pas]')
      if (parleEnCours(K)) return // elle parle encore : on ne lui coupe pas la parole
      return parler(k.libre ? [K, "Attends-moi ! À deux, ça ira."] : [P, "Trop dur. Il me faudrait une pince de plus."])
    }
    baisse = true; tire = 0; sons.cran(); sons.vanne(); sons.grosseBulle(); bruitage('[la vanne tourne]'); b.eclater(960, 700, 26)
    await pause(1.2)
    if (Object.keys(ROUES).every((id) => pos[id] === ROUES[id].bon)) return finir()
    // Un mauvais réglage coûte trente secondes : on réfléchit avant d'essayer toutes les combinaisons.
    penalite(30)
    try { await perdre() } catch (e) { console.warn(e) } finally { baisse = false } // sans réseau, pas d'assiette : on reste à la vanne // même si le gag plante, le levier reste utilisable
    // Elle avait juré « chaude »… Elle se rattrape, une fois.
    if (k.libre && pos.temp === 0 && !k.avoue) { k.avoue = true; await parler([K, "Bon. La fumée, c'était peut-être la cuisine. Je suis une crevette, pas un thermomètre."]) }
  }
  // Reprise : la crevette libérée, les mailles rongées et les roues réglées sont sauvegardées.
  function garder() { etat.vanne = { pos: { ...pos }, mailles: k.mailles, parle: !!k.parle, aide: k.aide }; sauver() }
  const sv = etat.vanne
  if (sv && typeof sv === 'object') {
    for (const id in ROUES) if (Number.isInteger(sv.pos?.[id]) && sv.pos[id] >= 0 && sv.pos[id] < ROUES[id].choix.length) { pos[id] = sv.pos[id]; montrer(id) }
    k.parle = sv.parle === true
    k.mailles = Math.max(0, Math.min(MAILLES, Number.isInteger(sv.mailles) ? sv.mailles : 0))
    traits.forEach((f, i) => { if (i % MAILLES < k.mailles) f.visible = false })
    if (k.mailles >= MAILLES) { Object.assign(k, { libre: true, aide: true, x: 1040, y: 760 }); zF.hidden = true }
  }
  const reprise = !!sv
  return { aider: () => k.aide ? indices('s6', INDICES) : k.libre ? dire([H, 'Elle arrive au levier, gamin. Laisse-lui une seconde.']) : dire(SEUL), debut: () => reprise ? null : parler([P, 'La dernière vanne. Trois roues, et pas une étiquette. Merci les plombiers.'], [P, 'Un mauvais réglage, et je remonte en cuisine. Trente secondes de perdues, au bas mot.'], [P, "J'ai déjà vu ces signes quelque part. Dans les salles d'avant."], [K, 'Psst...']) }
}

// La marque à la craie de Gérard, sous la roue de la marée.
async function craie() {
  await document.fonts.load('34px "Caveat Brush"')
  const c = document.createElement('canvas'); c.width = 600; c.height = 200
  const g = c.getContext('2d'); g.scale(2, 2); g.translate(150, 50); g.rotate(3 * Math.PI / 180)
  g.textAlign = 'center'; g.fillStyle = '#F2EEE2cc'; g.strokeStyle = '#F2EEE2cc'; g.lineWidth = 4; g.lineCap = 'round'
  g.font = '38px "Caveat Brush"'; g.fillText('MONTANTE !', -10, 4)
  g.beginPath(); g.moveTo(95, 10); g.lineTo(118, -30); g.moveTo(104, -24); g.lineTo(118, -30); g.lineTo(121, -15); g.stroke()
  g.font = '26px "Caveat Brush"'; g.fillText('— G.', 70, 38)
  return c
}

// « Gérard est passé ici » : gratté sur le mur, comme .graffiti dans style.css.
async function graffiti() {
  await document.fonts.load('34px "Caveat Brush"')
  const c = document.createElement('canvas'); c.width = 960; c.height = 300
  const g = c.getContext('2d'); g.scale(2, 2); g.translate(240, 75); g.rotate(-4 * Math.PI / 180)
  g.textAlign = 'center'; g.font = '34px "Caveat Brush"'; g.fillStyle = '#EADFCBaa'; g.fillText('Gérard est passé ici', 0, -12)
  g.font = '30px "Caveat Brush"'; g.fillStyle = '#E9705Ccc'; g.fillText('TOUT EN CHAUD !', -75, 26)
  g.font = '34px "Caveat Brush"'; g.fillStyle = '#EADFCBaa'; g.fillText('trous ronds', 130, 26)
  return c
}
