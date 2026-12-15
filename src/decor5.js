// Les conduits, comme les autres salles : le dessin 2D en relief, au cadrage de l'aquarium.
// Il fait noir : le décor ne s'éclaire presque pas de lui-même, c'est la lueur du poisson qui le révèle.
import * as THREE from 'three'
import { murPeint, reglages } from './peint.js'

const MUR = -2.6
export const REGLAGES = reglages(MUR, {})

export async function decor5(d) {
  const fond = await new THREE.TextureLoader().loadAsync('/img/s5/fond.webp'); fond.colorSpace = THREE.SRGBColorSpace; fond.anisotropy = 8
  murPeint(d, fond, { mur: MUR, ampleur: 3.4, pente: 0.4, lumiere: 0.14 }, ({ rect, rond, degrade }) => {
    rect(-2.25, 160, 0, 240, 300); rect(-2.25, 0, 270, 240, 320) // le tuyau qui descend du plafond
    rect(-2.2, 318, 0, 470, 970) // l'échelle
    rect(-2.05, 0, 530, 105, 1030); rect(-2.05, 838, 530, 970, 1030) // les piliers de l'arche
    // Les trois conduits : des tubes qui avancent, renflés au milieu, l'embouchure encore un peu plus avant.
    for (const [y0, y1] of [[85, 380], [395, 680], [715, 1005]]) {
      degrade(-2.3, -1.3, 1080, y0, 1920, (y0 + y1) / 2); degrade(-1.3, -2.3, 1080, (y0 + y1) / 2, 1920, y1)
    }
    for (const [x, y, rx] of [[1050, 232, 100], [1120, 530, 105], [1050, 860, 100]]) rond(-1.05, x, y, rx * 1.4)
    degrade(MUR, -1.2, 0, 1015, 1920, 1080) // le gravier du fond avance
  })
  const { hemi } = d.lumieres
  hemi.color.set('#BFD8DE'); hemi.groundColor.set('#0B1418')
}
