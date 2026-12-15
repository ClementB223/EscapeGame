# Plat du jour : cahier des charges graphique

Tout ce qu'il faut dessiner pour refaire la direction artistique du jeu sans toucher aux mécaniques. Chaque élément listé ici correspond à un fichier ou à une variable CSS que le code utilise déjà.

## 1. Organiser le fichier Figma

Une page par bloc, dans cet ordre :

| Page Figma | Contenu |
|---|---|
| **00 Fondations** | Couleurs, typographies, forme « découpe », exemples d'équerres |
| **01 Interface** | Tous les composants HTML (section 3) |
| **02 Personnages** | Poisson, homard, chef, pièce par pièce (section 5) |
| **03 Salle 1 Aquarium** … **08 Fin** | Une frame **1920 × 1080** par salle (section 4) |
| **09 Gros plans** | Les images d'indices en plein écran |

Règles qui rendent l'export direct :

- **Nommer chaque calque exactement comme le fichier** (`loquet_2`, `verre_sale`…). Le code les cherche par ce nom.
- **Placer chaque objet à sa vraie position dans la frame 1920 × 1080.** Les valeurs X, Y, L, H que Figma affiche sont celles qui vont dans `public/img/s<n>/plans.json`.
- Les états d'un même objet (`loquet_0` à `loquet_3`) gardent **la même boîte** quand c'est possible. Ils s'affichent l'un à la place de l'autre.
- Export en PNG transparent, puis conversion en **WebP**. Tu peux exporter en @2x pour un rendu net sur grand écran : le code impose la taille d'affichage, une image deux fois plus grande s'affiche juste plus nette.
- Les fonds (`fond`, `gravier`) sont agrandis de 3 % pour la parallaxe : ne mets rien d'important à moins de **30 px des bords**.

## 2. Fondations

### Couleurs

Elles sont toutes dans le bloc `:root` en haut de [src/style.css](src/style.css). Crée un style de couleur Figma par variable, avec le même nom. Celles marquées **JS** servent aussi aux effets dessinés en direct (bulles, eau, vapeur, ondes) : en changeant la variable, tu recolores aussi ces effets.

| Variable | Rôle actuel |
|---|---|
| `--fonce` | Fond de page, ombres des bulles et de la vapeur (JS) |
| `--petrole` | Rideau entre deux salles, eau profonde (JS) |
| `--blanc` | Le « papier » : boîtes, bulles, écume, sel, vapeur (JS) |
| `--noir` | Texte, boutons |
| `--saumon` | Accent : sorties, échos, mire de visée (JS) |
| `--brique` | Accent foncé : nom de qui parle, survol des boutons |
| `--eau` | Gouttes, éclaboussures (JS) |
| `--eau-fonce` | Eau des bacs, eau dans la conduite (JS) |
| `--houle` | Onde qui revient de la mer, salle 5 (JS) |
| `--papier-ombre` | Contour des nuages de vapeur (JS) |
| `--nuit` | Le noir de la salle 5 (JS) |

### Typographies

| Variable | Usage | Actuelle |
|---|---|---|
| `--titre` | Titre, boutons, étiquettes, noms | Londrina Solid |
| `--texte` | Dialogues, paragraphes | Atkinson Hyperlegible (garde une police très lisible ici) |
| `--craie` | Ardoise, tickets, note manuscrite | Caveat Brush |

Pour changer de police : installe-la avec `npm i @fontsource/<nom>`, remplace les imports en haut de [src/main.js](src/main.js), puis la variable.

### Forme

`--decoupe` est le bord de papier légèrement de travers appliqué aux boutons, aux dialogues et aux étiquettes. Dans ta DA, ça peut devenir des coins arrondis, un biseau, ou rien du tout.

## 3. Composants d'interface (HTML + CSS)

Ceux-là se dessinent dans Figma mais se codent en CSS : pas d'export d'image, sauf si tu veux une texture. Pour chacun, dessine les états indiqués.

| Composant | Où | États à dessiner |
|---|---|---|
| **Titre du jeu** « Plat du jour » | Accueil | Lettres posées une à une (5 variantes de lettre `.l0` à `.l4`) |
| **Bon de commande** | Accueil | Bloc avec en-tête, « Table 7 », « Un plat du jour », texte, bouton, lien |
| **Bouton principal** `.bouton` | Partout | Normal, survol, focus clavier |
| **Lien** `.lien` | Accueil, réglages | Normal, focus |
| **Barre d'outils** | En haut à gauche (à droite en salle 4) | 4 boutons : « Demander au homard » (accentué), « Mémoire de poisson », « Couper le son », « Réglages ». Normal, survol, focus |
| **Boîte de dialogue** `#parole` | En bas | Nom de qui parle, texte sur 1 à 3 lignes, bouton « Suite » / « D'accord » |
| **Bruitage** `#bruit` | En bas à droite | Petite étiquette : « [PLOUF] », « [CLAC] »… |
| **Zone cliquable** | Sur la scène | Survol : 4 équerres aux coins + étiquette du nom. Version **sortie** (accent) toujours visible. Mode « repères visibles » : équerres sans étiquette |
| **Jauge du tuyau** | Salle 1 | Vide, en cours, prête (seuil à 80 %) |
| **Fenêtre** `dialog` | Gros plans, réglages, mémoire | Titre, contenu, bouton « Revenir », fond assombri derrière |
| **Réglages** | Fenêtre | 3 cases à cocher avec titre + explication, lien « Recommencer » |
| **Mémoire de poisson** | Fenêtre | Onglets (actif / inactif) + capture de salle + zones à revoir |
| **Rideau** | Entre deux salles | Forme qui monte et recouvre l'écran (actuellement une vague) |
| **Générique** | Fin | « Fin », phrase, liste de l'équipe, bouton « Rejouer » |
| **Écrits à la craie** | Salle 1, salle 3, fin | Reflet de l'ardoise (à l'envers), ardoise en gros plan, tickets (numéro + plat), note du plombier, ardoise finale |
| **Visée du crachat** | Salle 3 | Trait pointillé en arc + losange de mire |

## 4. Décors, salle par salle

Toutes les images vont dans `public/img/<dossier>/`. Taille et position en pixels sur la frame 1920 × 1080.

### Salle 1, l'aquarium (`s1/`)

Le poisson doit envoyer 3 grosses bulles dans le loquet du couvercle.

| Fichier | Taille | Position | Rôle |
|---|---|---|---|
| `fond` | 1920 × 1080 | 0, 0 | Le restaurant vu à travers la vitre, porte, ardoise de dos |
| `carte` | 156 × 110 | 247, 230 | Carte postale collée sur la vitre |
| `ruine` | 382 × 432 | 89, 499 | Décor d'aquarium (gag) |
| `couvercle` / `couvercle_ouvert` | 1920 × 78 | 0, 0 | Couvercle fermé / trappe ouverte |
| `loquet_0` à `loquet_3` | 162 × 154 | 1289, 59 | Loquet à 0, 1, 2, 3 crans ouverts |
| `surface` | 1920 × 110 | 0, 0 | Surface de l'eau. **Doit se raccorder** à droite et à gauche : elle défile en boucle |
| `tuyau` / `tuyau_gonfle` | 218 × 937 / 220 × 954 | 1405, 0 | Tuyau d'air, normal puis gonflé (fondu de l'un à l'autre) |
| `pompe` | 143 × 126 | 1299, 836 | Diffuseur d'air au bout du tuyau |
| `plante` | 280 × 842 | 1620, 119 | Plante en plastique (gag) |
| `gravier` | 1920 × 231 | 0, 849 | Premier plan |
| `carte_zoom` | 1200 × 800 | (gros plan) | La carte en grand. **Indice : la grille de sortie est en losange** |

### Salle 2, le bac du bar (`s2/`)

Agiter l'eau fait tomber le sel, l'eau salée fait remonter le bouchon.

| Fichier | Taille | Position | Rôle |
|---|---|---|---|
| `fond` | 1920 × 1080 | 0, 0 | Le bar, l'aquarium au loin, **l'horloge des marées** |
| `verre_doux` / `verre_sale` | 154 × 215 / 156 × 220 | 789, 332 / 986, 327 | Olive au fond / olive qui flotte (bord salé) |
| `planche` | 413 × 28 | 759, 538 | Étagère des verres |
| `soucoupe_0` à `soucoupe_3` | 263 × 93 → 263 × 64 | ~380, 400 à 500 | La soucoupe de sel qui glisse en 3 étapes, puis vide |
| `bouchon` | 154 × 147 | 1403, 839 | Bouchon de l'évacuation (il remonte de 265 px) |
| `eponge` | 182 × 87 | 699, 899 | Gag |
| `parasol` | 162 × 157 | 979, 829 | Gag |
| `avant` | 1453 × 520 | 234, 560 | Parois du bac, au premier plan |
| `horloge_zoom` | 1200 × 800 | (gros plan) | **Indice : marée descendante** |
| `verres_zoom` | 1200 × 800 | (gros plan) | Indice : le sel fait flotter |

### Salle 3, la cuisine (`s3/`)

Cracher sur la plaque : la vapeur, déviée par la hotte, noircit le ticket de la table 7.

| Fichier | Taille | Position | Rôle |
|---|---|---|---|
| `fond` | 1920 × 1080 | 0, 0 | Cuisine, hotte, **plaque brûlante** (x 800 à 1450, y ≈ 712) |
| `note` | 209 × 265 | 74, 215 | Note du plombier au mur |
| `gants` | 68 × 151 | 1496, 328 | Gag |
| `casserole` | 176 × 116 | 755, 589 | Source de vapeur |
| `ticket_noir` | 117 × 192 | 895, 295 | Ticket déjà brûlé (indice) |
| `ticket_a` / `ticket_b` | 108 × 184 / 104 × 183 | 1025, 295 / 1138, 295 | Tickets tables 3 et 5 (texte ajouté en HTML) |
| `ticket_7` / `ticket_7_noir` | 128 × 215 | 1255, 294 | Ticket table 7, pince rouge / noirci |
| `citron` | 98 × 86 | 554, 574 | Gag |
| `evier` | 406 × 281 | 1495, 799 | Où attend le homard |
| `rigole` | 869 × 124 | 674, 905 | Toboggan vers l'évier |
| `bac` | 564 × 375 | 129, 638 | Bac où nage le poisson |
| `note_zoom` | 800 × 1000 | (gros plan) | Fond papier de la note (texte en HTML) |

Les tickets sont des pièces suspendues qui se balancent : dessine la pince en haut.

### Salle 4, l'évier (`s4/`)

Remplir au-dessus de la bosse du tuyau, puis tirer la bonde : le siphon s'amorce.

| Fichier | Taille | Position | Rôle |
|---|---|---|---|
| `fond` | 1920 × 1080 | 0, 0 | Évier vu en coupe, placard dessous |
| `tuyau` | 815 × 689 | 761, 391 | Tuyau avec sa bosse. **Son tracé doit suivre la conduite d'eau dessinée par le code** (variable `CONDUITE` dans [src/salle4.js](src/salle4.js)) |
| `bonde` | 109 × 367 | 743, 284 | Bonde + chaînette (monte quand on tire) |
| `robinet` | 268 × 302 | 367, 39 | Robinet |
| `levier_0` / `levier_1` | 205 × 111 / 68 × 187 | 237, 86 / 374, 10 | Manette fermée / ouverte |
| `eponge` | 160 × 88 | 193, 148 | Gag |

### Salle 5, les conduits (`s5/`)

Dans le noir, envoyer une onde dans chaque conduit et écouter l'écho.

| Fichier | Taille | Position | Rôle |
|---|---|---|---|
| `fond` | 1920 × 1080 | 0, 0 | Trois conduits : haut (y 230), milieu (y 540), bas (y 860), entrées vers x 1050. Presque tout est caché par le noir : soigne la zone autour du poisson (x 330 à 620) |

Les ondes sont dessinées par le code (couleurs `--blanc`, `--saumon`, `--houle`, `--nuit`).

### Salle 6, la vanne (`s6/`)

Régler trois roues d'après les indices, puis baisser le levier.

| Fichier | Taille | Position | Rôle |
|---|---|---|---|
| `fond` | 1920 × 1080 | 0, 0 | Panneau avec 3 hublots (centres x 480, 960, 1440 ; y 470) |
| `grille_ronds` / `grille_barres` / `grille_losange` | 335 × 337 | 313, 302 | Roue 1 : la forme de la grille |
| `temp_chaud` / `temp_froid` | 205 × 237 / 266 × 218 | 862, 347 / 827, 360 | Roue 2 : température |
| `sens_haut` / `sens_bas` | 226 × 251 / 225 × 250 | 1327, 339 / 1328, 350 | Roue 3 : marée montante / descendante |
| `levier_0` / `levier_1` | 279 × 225 / 281 × 225 | 822, 701 / 820, 816 | Levier levé / baissé |

Les symboles doivent rappeler ceux des gros plans des salles 1 à 3 : c'est l'énigme finale.

### Fin (`sfin/`)

| Fichier | Taille | Rôle |
|---|---|---|
| `mer` | 1920 × 1080 | La mer, la sortie du tuyau sous le quai |
| `ardoise` | 1920 × 1080 | Ardoise plein écran (texte ajouté en HTML) |
| `assiette` | 1920 × 1080 | Gag du mauvais réglage : le poisson dans une assiette |

### Mémoire de poisson (`memoire/`)

`1.webp`, `2.webp`, `3.webp` : captures des salles 1 à 3. **À refaire en dernier**, par une capture d'écran du jeu avec la nouvelle DA. Si les indices changent de place, ajuste les pourcentages dans `SOUVENIRS` ([src/vues.js](src/vues.js)).

## 5. Personnages (`perso/`)

Ce sont des **pantins** : chaque pièce est une image séparée qui tourne autour d'un pivot. Dessine-les à plat, membres détachés, avec un peu de recouvrement aux articulations pour qu'aucun trou n'apparaisse quand la pièce tourne.

Positions et pivots sont dans `public/img/perso/pantins.json` (position = coin haut gauche dans la boîte du personnage ; pivot = point de rotation, mesuré depuis le coin de la pièce).

**Poisson** (le héros), boîte 261 × 91, regarde vers la droite

| Pièce | Taille | Animation |
|---|---|---|
| `poisson_corps` | 212 × 70 | Fixe |
| `poisson_queue` | 67 × 64 | Bat, plus vite quand il nage |
| `poisson_nageoire` | 62 × 28 | Ondule |
| `poisson_dorsale` | 64 × 36 | Ondule légèrement |
| `poisson_oeil` | 23 × 24 | Fixe |
| `poisson_paupiere` | 25 × 26 | Cachée, apparaît pour cligner |

**Homard** (le mentor), boîte 758 × 432, regarde vers la gauche

| Pièce | Taille | Animation |
|---|---|---|
| `homard_corps` | 527 × 218 | Respire |
| `homard_pince_g` / `homard_pince_d` | 334 × 150 / 258 × 230 | **Attachées par un élastique**. Tirent dessus quand il parle de ses pinces |
| `homard_libre_pince` | 272 × 224 | Cachée. Pince droite libérée, pour la fin |
| `homard_antenne_1` / `homard_antenne_2` | 224 × 168 / 262 × 92 | Ondulent, s'agitent quand il parle |
| `homard_paupieres` | 66 × 37 | Cachées, pour cligner |
| `homard_bouche` | 34 × 18 | Cachée, s'ouvre quand il parle |

**Chef**, boîte 242 × 431, de face, en silhouette

| Pièce | Taille | Animation |
|---|---|---|
| `chef_corps` | 156 × 431 | Se balance en marchant |
| `chef_bras_g` / `chef_bras_d` | 82 × 175 / 76 × 178 | Balancent depuis l'épaule |

## 6. Remettre la DA dans le jeu

1. Remplace les couleurs et polices dans le bloc `:root` de [src/style.css](src/style.css), puis les règles des composants d'interface.
2. Exporte chaque image avec son nom exact, en WebP, dans son dossier.
3. Mets à jour `plans.json` de chaque salle si un objet a changé de taille ou de place.
4. Si tu redessines un personnage, mets à jour `pantins.json` (positions et pivots).
5. **Si un objet cliquable bouge, déplace aussi sa zone.** Les zones sont les appels `zone(touches, 'nom', 'Étiquette', [x, y, largeur, hauteur], …)` dans chaque `src/salle<n>.js`. Active « Repères visibles » dans les réglages du jeu pour les voir toutes.
6. Lance `npm run dev` et va directement à une salle avec `http://localhost:5173/?salle=3`.
7. Refais les captures de la Mémoire de poisson.
