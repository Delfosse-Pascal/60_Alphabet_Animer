# 60_Alphabet_Animer — « Montgolphabet »

Un site statique pour parcourir 60 alphabets : 1 828 images, dont 1 178 animées. Chaque image est accrochée à une montgolfière : plus elle bouge vite, plus son ballon vole haut.

- **Site en ligne** : <https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/60_Alphabet_Animer/index.html> (l'adresse du site complet, avec ses images ; elle montre la version qui y a été déposée en dernier)
- **En local** : ouvrez `index.html` d'un double-clic, depuis le dossier complet qui contient les images et les musiques. Aucun serveur, aucune installation.

## Les images et les musiques ne sont pas dans ce dépôt

Ce dépôt ne contient que les fichiers texte du site : HTML, CSS, JavaScript, JSON, Python, Markdown. Un clone affiche donc les pages sans leurs images ; seul le ciel garde ses vignettes, écrites dans `atlas.js`. Le site complet s'ouvre depuis le dossier local, qui contient en plus :

| Dossier local | Contenu |
|---|---|
| `Alphabet_Animer/01` à `60` | 1 828 images (GIF pour l'essentiel), dont 1 178 animées |
| `musique/` | 13 fichiers mp3, 2 h 06 min |
| `_site/paquets/` | les vues de chaque GIF, pour l'ascension et l'enregistrement des messages (refait par `paquets.py`) |
| `_site/fixes/` | 65 images fixes pour les alphabets 07 et 08, dont la première vue ne montre aucune lettre (refait par `generer.py`) |
| `_site/spectres/` | le spectre des 13 musiques (refait par `generer.py`) |
| `_site/tests/` | le banc de test et le contrôle des liens |
| `_site/cache/` | les mesures déjà faites |

## Ce qu'on peut y faire

- **Le ciel** : les 1 828 ballons dans une seule scène WebGL2. Choisissez une lettre : ses ballons s'approchent. Quatre rangements : par lettre, par alphabet, par couleur, par ressemblance.
- **Le message volant** (`pages/message.html`) : un texte s'écrit avec les vraies lettres animées. On l'enregistre en GIF, en PNG ou en page HTML, ou on le laisse flotter au-dessus des autres fenêtres.
- **L'ascension** : dans la visionneuse d'une image, les vues d'un GIF se séparent et s'étagent.
- **Le mur** : chercher par signe, par alphabet, par mot, trier par couleur, cadence ou ressemblance.
- **La salle d'écoute** : 13 musiques, avec leur onde et leur spectre réels.
- Dix palettes et trente thèmes tirés des alphabets, chacun en clair et en sombre, neuf polices, une console de commandes (`Ctrl` + `K`), un spectacle en plein écran, un bouton pour figer toutes les lettres.

## La barre du haut

Sept ballons, toujours visibles : **Accueil**, **Calligraphie** (police du texte), **Thèmes** (dix palettes et trente thèmes, jour ou nuit), **Musique**, **Console**, **Hasard** (une lettre au hasard) et **Spectacle**. La palette de départ est *Sunset*. Le thème, la clarté et la police choisis sont retenus d'une page à l'autre.

Le bouton **Musique** ouvre une petite fenêtre, pour que la musique continue quand on change de page. Si le navigateur la bloque, autorisez les fenêtres pop-up pour ce site.

## Raccourcis

| Touche | Effet |
|---|---|
| `Ctrl` + `K` ou `/` | la console : chercher une lettre, un alphabet, une musique, ou lancer une commande |
| `←` `→` dans la visionneuse | image précédente, image suivante |
| une lettre, dans le ciel | appelle ses ballons ; les flèches vont de l'un à l'autre, `Entrée` ouvre, `Échap` relâche |
| `Espace`, `←` `→` dans l'ascension | jouer ou arrêter, vue précédente ou suivante |
| `Échap` | ferme la fenêtre ouverte |

## Technologies

HTML, CSS, JavaScript et GLSL écrits à la main, sans framework ni bibliothèque. Les pages sont produites par un script Python (NumPy et Pillow). Le site fonctionne hors ligne ; en ligne, il ajoute les menus communs aux autres sites de la collection.

Les capacités récentes de Chrome sont utilisées quand elles existent ; sinon le site s'en passe :

| Capacité | Sert à | Sans elle |
|---|---|---|
| WebGL2 | le ciel et la lumière d'ambiance | dessin en canvas 2D, dégradé CSS |
| View Transitions | le fondu entre deux thèmes | changement immédiat |
| Animations liées au défilement | l'apparition des blocs | `IntersectionObserver` |
| Document Picture-in-Picture | le message au-dessus des autres fenêtres | petite fenêtre ordinaire |
| Screen Wake Lock | l'écran allumé pendant le spectacle | rien ne manque |

## Organisation

| Fichier | Rôle |
|---|---|
| `index.html` | l'accueil |
| `pages/01-….html` à `60-….html` | un alphabet par page |
| `pages/carte.html`, `message.html`, `ecoute.html` | la montgolfiade, le message volant, la salle d'écoute |
| `_site/site.js`, `effets.js`, `lumiere.js` | navigation, thèmes et curseur ; mur, visionneuse et spectacle ; lumière d'ambiance |
| `_site/ciel.js`, `message.js`, `gif.js`, `ascension.js`, `visionneuse.js` | les modules propres à ce site |
| `_site/site.css`, `pieces.css` | la mise en forme |
| `_site/catalogue.py` | le nom de chaque alphabet et la lettre de chaque image |
| `_site/images.py`, `medias.py`, `atlas.py`, `paquets.py` | les mesures des images et des musiques, les vignettes du ciel, les vues des GIF |
| `_site/generer.py` | écrit toutes les pages et contrôle les contrastes |
| `_site/univers.md` | l'idée du site et ses choix |

## Refaire le site

Depuis le dossier local complet, avec Python 3.12 ou plus récent, NumPy et Pillow :

```powershell
python _site\images.py
python _site\atlas.py
python _site\paquets.py
python _site\generer.py --sans-inscription
```

Les trois premières commandes ne servent que si les images ont changé. `medias.py` a besoin de `ffmpeg` et n'est lancé que si une musique a changé.

Le banc de test pilote Chrome (Node 22 ou plus récent) ; il est dans le dossier local, pas dans ce dépôt :

```powershell
node _site\tests\banc.mjs tout
python _site\tests\verifier_liens.py
```

## Accessibilité

Contraste mesuré sur chaque thème (4,5:1 au moins pour le texte), navigation complète au clavier, lettres figées et animations coupées quand le système demande moins de mouvement.

---
*Collection de Pascal Delfosse — <https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/>*
