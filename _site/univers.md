# Montgolphabet — l'univers du site

**Idée.** Un festival de montgolfières où chaque ballon porte une lettre animée : on y lit, on y cherche et on y écrit dans le ciel.

**Projection : 2083.** Les GIF de lettres des années 2000 servaient à signer un courriel ou une page personnelle. Quatre-vingts ans plus tard,
les 60 alphabets de la collection se sont envolés. Chaque image est devenue un ballon. Un brûleur à plasma froid le soulève, et plus l'animation
bat vite, plus il monte. Les images fixes restent au sol. Le festival dure toujours : l'heure est arrêtée au coucher du soleil.

**Ambiance** : crépusculaire, joueuse, aérienne.

**Palette : Sunset** (choix de l'utilisateur) : `#ff7b1c · #ff5e62 · #ff8fb8 · #7a3fa3`, nuit `#1a0a14`. Couleurs fixes : ivoire `#fff1e6`, flamme `#ffb36b`.
La roue propose les 10 palettes du prompt et 30 thèmes tirés des alphabets, les plus éloignés les uns des autres.

**Matières du futur**
- toile à mémoire de forme : les fuseaux des ballons, du dock, des cartes et du voile de page ;
- plasma froid : les flammes des brûleurs, aux couleurs de la palette, nourries par le spectre de la musique ;
- brume ionisée : le fond du ciel, qui s'éclaire sous le pointeur.

**Typographie** : titres en Bahnschrift (police variable de Windows), texte dans la police choisie (Segoe Script au départ), commandes en Segoe UI, mesures en Consolas.

**Shader** (`lumiere.js`) : colonnes de plasma qui montent du bas de l'écran, une par bande de fréquence, et bancs de brume. Il reçoit les couleurs du thème ou de la
lettre regardée, le pointeur, le dernier clic, le défilement et les 16 bandes du son. En tête de chaque alphabet, il peint le crépuscule entier : soleil, brume, ballons lointains.

**Signature animée**
- titres : décodage par fuseaux (`◐◓◑◒`), puis un reflet de flamme monte dans chaque lettre ;
- changement de page : une toile se gonfle depuis le point cliqué, puis s'envole et découvre la page suivante ;
- dock : sept ballons amarrés en haut de l'écran, l'icône sur la toile, le nom sur la nacelle, une flamme entre les deux ;
- allumage : un ballon se gonfle et décolle ;
- veille : la caméra dérive seule dans la montgolfiade.

**Curseur : la manche à air.** Le point visé est l'anneau du mât. La manche, en cinq anneaux de toile, est une vraie chaîne simulée : elle pend au repos, se tend à l'opposé du mouvement,
et se lève selon la cadence de la lettre survolée. Traînée en allée de tourbillons, amarrage de la carte visée, coup de brûleur au clic.

**Modules signature**
1. **La montgolfiade** (`ciel.js`) : 1 828 ballons dans un ciel WebGL2, une altitude par cadence, quatre rangements, un clavier qui fait s'envoler les lettres.
2. **Le message volant** (`message.js`) : un texte écrit avec les vraies lettres animées, enregistré en GIF, PNG ou HTML, ou envoyé flotter au-dessus des autres fenêtres.
3. **L'ascension** (`ascension.js`) : les vues d'un GIF se séparent et s'étagent en altitude ; on les joue au ralenti, en arrière ou pas à pas.

**Vocabulaire** (chaque mot est expliqué à l'écran)

| Mot | Sens | Phrase qui l'explique |
|---|---|---|
| Montgolphabet | montgolfière + alphabet, le nom du lieu | « 1 828 lettres, chacune accrochée à sa montgolfière. » |
| altitude | la cadence de l'animation, en images par seconde | « Plus une lettre bouge vite, plus son ballon vole haut. » |
| vue | une image d'un GIF | « Un GIF est une suite de vues. » |
| ascension | la décomposition d'un GIF | « L'ascension sépare ses vues et les étage. » |

**Capacités du navigateur et repli**

| Capacité | Usage | Repli |
|---|---|---|
| WebGL2 | montgolfiade, moteur de lumière | canvas 2D, aurore CSS |
| Document Picture-in-Picture | message au-dessus des autres fenêtres | petite fenêtre ordinaire |
| View Transitions | fondu des thèmes depuis le point cliqué | changement immédiat |
| `animation-timeline` | apparition des blocs, barre de lecture | IntersectionObserver |
| popover | curseur et messages au-dessus des fenêtres | curseur du système dans les fenêtres |
| CSS Custom Highlight | lettres trouvées dans la console | balise `<mark>` |
| Screen Wake Lock | écran allumé pendant le spectacle | rien ne manque |

**Ce qui est retiré du socle, et pourquoi**

| Retiré | Raison |
|---|---|
| sentier, planche, greffe, appeau, mycélium | modules signature de Sylphonie |
| synthétiseur MIDI, barre du joueur, sève | aucune partition MIDI ici |
| samare, vrilles, filaments | le curseur ne se répète pas d'un site à l'autre |
| dock en branche, frondaison, germination, sous-bois | décor de Sylphonie |
| arbres, souches, lisière | dessins liés aux morceaux MIDI |
| page par image | au-delà de 300 éléments, une page par alphabet et une visionneuse suffisent |
| narration, capteurs, IA locale, HUD, inclinaison, synesthésie | aucun apport pour des lettres animées |

**Comparaison avec les univers déjà faits**

| Univers | Ce qui le distingue de Montgolphabet |
|---|---|
| cire et bougie | flamme immobile et fonte ; ici le feu soulève et tout monte |
| laser et gravure | trait fin sur matière dure ; ici toile souple et volumes ronds |
| salle de concert | intérieur, scène et public ; ici plein air |
| studio MIDI et papier gravé | bureau de musicien ; ici aucun instrument |
| magasin de composants | circuit et grille ; ici dérive et vent |
| cabinet de magie | théâtre la nuit ; ici terrain de décollage au couchant |
| atelier du calligraphe | la lettre est tracée à la main ; ici elle est un objet volant |
| planche à tracer | cyanotype, bleu, cotes ; ici ni plan ni bleu |
| Chromatorium | couleur étudiée en laboratoire ; ici la couleur habille un ballon |
| Prisme symphonique | partitions et familles d'instruments ; ici des alphabets |
| Phonarium | chambre close, sons ; ici ciel ouvert, images |
| Cryothèque | glace, conservation ; ici chaleur et mouvement |
| Vitralium | verre fixe traversé par la lumière du couchant ; ici le couchant est dehors et la toile se gonfle |
| Sélénophone | Lune, vide, silence ; ici air, vent, foule |
| Pentafil | fil et métier à tisser ; ici la toile est déjà cousue, on vole avec |
| Kinédrome | rue de néons, courbes d'accélération ; ici campagne et altitude |
| Grand Feu | four, émail, cuisson ; ici plasma froid et envol |
| Almageste | étoiles lointaines cataloguées ; ici des ballons proches que l'on touche |
| Pyrophone | basalte et lave, sous terre ; ici au-dessus du sol |
| Sylphonie | un arbre par morceau, enraciné ; ici un ballon par image, sans attache |
