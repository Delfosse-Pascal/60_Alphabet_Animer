# -*- coding: utf-8 -*-
r"""Montgolphabet — générateur du site de 60_Alphabet_Animer. Prompt v10, palette Sunset.

Relance (depuis n'importe où) :  python _site\generer.py            (tout, inscription comprise)
                                  python _site\generer.py --sans-inscription
                                  python _site\generer.py --final    (chemins du dossier définitif, sur le Bureau)
Lit   : catalogue.py (noms et lettres), images.py (mesures des images) et medias.py (mesures des musiques). Aucune image ni musique n'est modifiée.
Écrit : index.html, pages/*.html (60 alphabets, carte, message, écoute), _site/ambiances.js, donnees.js, mesures.js, spectres/*.js, site.json, musique.html,
        puis contrôle le contraste (échec = code de sortie 1) et inscrit le site.
"""
import bisect
import datetime
import html
import json
import math
import os
import re
import subprocess
import sys
import unicodedata
from urllib.parse import quote

import numpy as np

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

SITE = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(SITE)


def trouver_bureau():
    """Dossier qui contient la bibliothèque des sites : le Bureau, un cran au-dessus du site, plus haut pendant un essai."""
    d = os.path.dirname(RACINE)
    while not os.path.isdir(os.path.join(d, "11111111", "_Bibliotheque_Sites")):
        if os.path.dirname(d) == d:
            return os.path.dirname(RACINE)
        d = os.path.dirname(d)
    return d


BUREAU = trouver_bureau()
MONTEE = "../" if "--final" in sys.argv else os.path.relpath(BUREAU, RACINE).replace("\\", "/") + "/"   # de la racine du site au Bureau
BIBLIO = os.path.join(BUREAU, "11111111", "_Bibliotheque_Sites")
PAGES = os.path.join(RACINE, "pages")
ID = "60_Alphabet_Animer"
AUJOURDHUI = datetime.date.today().isoformat()
PALETTE = "sunset"   # prompt §6.0 : réponse « Sunset »
# Les 10 palettes du prompt (§6.0) : slug, nom, couleurs dominantes (départ, ajustées par ajuster()), fond nuit.
PALETTES = [
    ("inferno", "Inferno", ["#e3261c", "#ff7a1a", "#ffd23f"], "#1a0604"),
    ("volcan", "Volcan", ["#c8141e", "#ff6a13", "#0e0a09"], "#0e0a09"),
    ("neon", "Néon futuriste", ["#8b2cf5", "#ff1fc4", "#ff7ad1"], "#12061f"),
    ("ocean", "Océan", ["#19d3c5", "#00b4f0", "#0b3a7a"], "#03121c"),
    ("nature", "Nature", ["#12b886", "#1f5c3a", "#d9a930"], "#07130c"),
    ("royal", "Royal", ["#4a1782", "#d4af37", "#0b0710"], "#0b0710"),
    ("glacial", "Glacial", ["#f4f9ff", "#b9c3cf", "#7cc6ee"], "#0a141c"),
    ("sunset", "Sunset", ["#ff7b1c", "#ff5e62", "#ff8fb8", "#7a3fa3"], "#1a0a14"),
    ("elegance", "Élégance", ["#c8783a", "#2f3137", "#0c0c0e"], "#0c0c0e"),
    ("galaxie", "Galaxie", ["#2e1d7a", "#7c3aed", "#ff5fd2"], "#07051a"),
]
NUIT, BLANC, FLAMME, SOIR = "#1a0a14", "#fff1e6", "#ffb36b", "#2b1222"   # couleurs fixes de l'univers : nuit, ivoire, flamme, nacelle
FONDS = {"img-clair": "#fff6ec", "img-sombre": SOIR}   # toile posée derrière les images d'un alphabet, selon leur clarté

sys.path.insert(0, SITE)
import atlas  # noqa: E402  (la vue à montrer d'un GIF)
import catalogue  # noqa: E402  (noms et lettres)
import images  # noqa: E402  (mesures des images)
import medias  # noqa: E402  (mesures des mp3 et cache)
from couleurs import chroma, dist, hexa, hls, hx, lum, mix, oklab, oklch_rgb, ratio, vers_hls  # noqa: E402

MODULES = {
    "galaxie": True, "curseur": True, "dock": True, "roue": True, "inondation": True, "lumiere": True, "aurore": True,
    "revelations": True, "camera": True, "decodage": True, "barre": True, "console": True, "allumage": True, "veille": True,
    "mur": True, "carte": True, "spectre": True, "onde": True, "ruban": True, "du_jour": True, "garde_fou": True, "spectacle": True,
    "visionneuse": True, "figer": True, "sons": True, "ciel": True, "message": True, "ascension": True, "png": True,
    "narration": False, "atelier": False, "capteurs": False, "ia_locale": False, "hud": False, "inclinaison": False, "synesthesie": False,
}
NB_GRAINES = 30


# ------------------------------------------------------------------------------------------------ nombres et mots
assert abs(ratio((255, 255, 255), (0, 0, 0)) - 21) < 1e-6 and hexa(hx("#13547a")) == "#13547a"
assert dist(oklch_rgb(0.7, 0.1, 140), oklch_rgb(0.7, 0.1, 140)) == 0 and hexa(oklch_rgb(1, 0, 0)) == "#ffffff"


def nombre(x, d=1):
    x = math.floor(x * 10 + 0.5) / 10 if d == 1 else x   # 6,25 donne 6,3, comme S.cadence
    s = f"{x:,.{d}f}".replace(",", "\u202f").replace(".", ",")
    return s[:-2] if d == 1 and s.endswith(",0") else s

def duree_fr(s):
    """Même règle que S.duree : arrondi avant découpe, jamais « 0,0 s »."""
    if s < 9.95:
        return f"{nombre(max(1, math.floor(s * 10 + 0.5)) / 10)}\u00a0s"
    s = math.floor(s + 0.5)
    if s < 60:
        return f"{s}\u00a0s"
    if s < 3600:
        return f"{s // 60}\u00a0min\u00a0{s % 60:02d}\u00a0s"
    return f"{s // 3600}\u00a0h\u00a0{s % 3600 // 60:02d}\u00a0min"


def mmss(s):
    s = int(round(s))
    return f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60}:{s % 60:02d}"


def de(nom):
    return ("d’" if unicodedata.normalize("NFD", nom)[0].lower() in "aeiouyh" else "de ") + nom


assert duree_fr(4.24) == "4,2\u00a0s" and duree_fr(4.25) == "4,3\u00a0s" and duree_fr(0.01) == "0,1\u00a0s" and duree_fr(59.7) == "1\u00a0min\u00a000\u00a0s"
assert duree_fr(131) == "2\u00a0min\u00a011\u00a0s" and nombre(1771, 0) == "1\u202f771" and mmss(4596) == "1:16:36" and de("a-ha") == "d’a-ha" and de("Camel") == "de Camel"


# ------------------------------------------------------------------------------------------------ catalogue
def sans_accent(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.category(c).startswith("M")).lower()


def cadence(m):
    """Même règle que S.cadence : une décimale, virgule française."""
    if not m["ms"]:
        return "immobile"
    v = math.floor(m["n"] * 10000 / m["ms"] + 0.5) / 10
    return nombre(v) + ("\u00a0image/s" if v < 2 else "\u00a0images/s")


def fiche(m):
    return f"{m['n']}\u00a0vues ·\u00a0{cadence(m)}" if m["ms"] else "Image fixe"


def dominantes(lettres):
    """Deux ou trois couleurs qui résument un alphabet : la plus entourée, puis les plus entourées parmi celles qui s'en éloignent."""
    cs = [(hx(c), p) for m in lettres for c, p in zip(m["c"], (3, 2, 1))]
    L, P = np.array([oklab(c) for c, _ in cs]), np.array([p for _, p in cs], float)
    C = np.hypot(L[:, 1], L[:, 2])
    dens = (np.exp(-((L[:, None] - L[None]) ** 2).sum(-1) / 0.006) * P).sum(1) * (0.35 + np.minimum(C, 0.2) * 5)
    pris = []
    for seuil in (0, 0.16, 0.13):
        loin = np.array([all(np.linalg.norm(L[k] - L[q]) > seuil for q in pris) for k in range(len(L))])
        if loin.any():
            pris.append(int(np.argmax(np.where(loin, dens, -1))))
    return [hexa(cs[k][0]) for k in pris] + [hexa(cs[pris[-1]][0])] * (3 - len(pris))


def rang_signe(m):
    """Ordre de lecture d'un alphabet : A à Z (majuscule avant minuscule, seule avant ornée), chiffres, autres signes."""
    return ({"maj": 0, "min": 0, "chiffre": 1, "signe": 2}[m["g"]], sans_accent(m["car"]), m["g"] == "min", m["orne"], m["i"])


def lire_collection():
    catalogue.controle()
    M, alph = images.mesures(), []
    for i, m in enumerate(M):
        m["i"], m["id"] = i, f"i{i + 1}"
    for a, (num, d) in enumerate(catalogue.A.items()):
        l = [m for m in M if m["a"] == a]
        clair = np.mean([lum(hx(c)) for m in l for c in m["c"][:2]])
        nom = d["nom"]
        alph.append({"a": a, "num": num, "nom": nom, "texte": d["texte"], "debut": l[0]["i"], "nb": len(l), "c": dominantes(l), "lettres": l, "ordre": sorted(l, key=rang_signe),
                     "page": f"{num}-{re.sub('[^a-z0-9]+', '-', sans_accent(nom)).strip('-')}.html", "fond": "img-sombre" if clair > 0.36 else "img-clair",
                     "anim": sum(m["ms"] > 0 for m in l)})
        assert [m["r"] for m in l] == list(range(len(l))) and len(l) == len(d["serie"]), num
    return M, alph


def lire_musiques(alph):
    """Les mp3, du plus long au plus court ; chacun prend les couleurs d'un alphabet, réparties sur la collection."""
    src, an = medias.recenser(), medias.lire_json("analyses.json", {})
    if set(src) != set(an):
        subprocess.run([sys.executable, os.path.join(SITE, "medias.py")], check=True)
        an = medias.lire_json("analyses.json", {})
    vifs = sorted(alph, key=lambda a: -chroma(hx(a["c"][0])))[:26]
    l = sorted(({"id": k, "titre": re.sub(r"\s*\([^)]*kbit[^)]*\)", "", os.path.splitext(os.path.basename(s["rel"]))[0]), "rel": s["rel"], "poids": s["poids"], **an[k]} for k, s in src.items() if k in an), key=lambda m: -m["duree"])
    for k, m in enumerate(l):
        m["c"] = vifs[k * 2 % len(vifs)]["c"]
    return l


# ------------------------------------------------------------------------------------------------ ambiances (thèmes)
AURORE = 0.16    # voile du moteur de lumière / de l'aurore au fond de page
VERRE = 0.12     # transparence des panneaux de verre


def lum_np(rgb):
    v = rgb / 255
    v = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
    return v @ np.array([0.2126, 0.7152, 0.0722])


def lums(fonds, T=None):
    """Luminances triées (dédoublonnées) des fonds fixes + des voiles de lumière et de verre teintés par chaque couleur de T."""
    L = [lum(f) for f in fonds]
    if T is not None:
        f, c = np.array(fonds[0], float), np.array(fonds[1], float)
        L += lum_np(f * (1 - AURORE) + T * AURORE).tolist() + lum_np(c * (1 - VERRE) + T * VERRE).tolist()
    return sorted(set(round(x, 7) for x in L))


def pire(c, L):
    """Ratio minimal de c contre une liste triée de luminances de fond (le pire fond est celui de luminance la plus proche)."""
    lc = lum(c)
    i = bisect.bisect(L, lc)
    return min((max(lc, l) + 0.05) / (min(lc, l) + 0.05) for l in L[max(0, i - 1):i + 1])


def ajuster(c, L, cible, sens):
    h, l, s = vers_hls(c)
    for _ in range(120):
        col = hls(h, l, s)
        if pire(col, L) >= cible:
            return col
        l = min(1.0, max(0.0, l + 0.01 * sens))
    col = (255, 255, 255) if sens > 0 else (0, 0, 0)
    assert pire(col, L) >= cible, (hexa(c), cible)
    return col


def ambiance(cs, T, fond_nuit=None):
    """Six couleurs par mode. La teinte des fonds vient de la couleur la plus saturée ; les accents sont celles qui le restent après ajustement."""
    h0, _, s0 = vers_hls(max(cs, key=chroma))
    res = {}
    for mode in ("jour", "nuit"):
        if mode == "nuit":   # la nuit (fond imposé par une palette : son « fond nuit »)
            fond, carte_, sens = hls(h0, 0.065, min(s0, 0.55)), hls(h0, 0.12, min(s0, 0.45)), +1
            if fond_nuit:
                fond = hx(fond_nuit)
                carte_ = mix(mix(fond, (255, 255, 255), 0.06), max(cs, key=chroma), 0.08)
            texte0, bord0 = hls(h0, 0.93, 0.35), hls(h0, 0.5, 0.3)
        else:                # le jour
            fond, carte_, sens = hls(h0, 0.95, min(s0, 0.55)), hls(h0, 0.985, 0.5), -1
            texte0, bord0 = hls(h0, 0.13, 0.5), hls(h0, 0.5, 0.3)
        L = lums([fond, carte_], T)
        texte = ajuster(texte0, L, 7.0, sens)
        k = max(range(len(cs)), key=lambda k: chroma(ajuster(cs[k], L, 4.8, sens)))
        a1 = ajuster(cs[k], L, 4.8, sens)
        a2 = max((ajuster(c, L, 3.3, sens) for j, c in enumerate(cs) if j != k), key=chroma)
        Lb = lums([fond, carte_])
        bord = ajuster(bord0, Lb, 3.0, sens)
        res[mode] = [hexa(x) for x in (fond, carte_, texte, a1, a2, bord)]
        res[mode + "_min"] = {"texte": pire(texte, L), "accent1": pire(a1, L), "accent2": pire(a2, L),
                              "bordure": pire(bord, Lb), "fond/accent1": ratio(fond, a1)}
    return res

def graines(alph):
    """NB_GRAINES thèmes pris dans les alphabets : les plus éloignés les uns des autres (OKLab), rangés par teinte. Rend aussi le thème le plus proche de chaque alphabet."""
    L = np.array([[*oklab(hx(a["c"][0])), *(0.5 * np.array(oklab(hx(a["c"][1]))))] for a in alph])
    pris = [int(np.argmax([chroma(hx(a["c"][0])) for a in alph]))]
    while len(pris) < NB_GRAINES:
        pris.append(int(np.argmax(np.min(np.linalg.norm(L[:, None] - L[pris][None], axis=2), axis=1))))
    teinte = lambda k: (chroma(hx(alph[k]["c"][0])) < 0.03, math.atan2(L[k][2], L[k][1]))
    pris.sort(key=teinte)
    res = {"alphabet-" + alph[k]["num"]: {"n": alph[k]["nom"], "g": alph[k]["c"][:2]} for k in pris}
    return res, {a["num"]: "alphabet-" + alph[pris[int(np.argmin(np.linalg.norm(L[pris] - L[a["a"]], axis=1)))]]["num"] for a in alph}


def palettes(T):
    res = {}
    for slug, nom, cs, fn in PALETTES:
        res[slug] = {"n": f"Palette {nom}", "g": cs, "a": ambiance([hx(c) for c in cs], T, fn), "p": 1}
    return res

# ------------------------------------------------------------------------------------------------ HTML commun
E = html.escape
EXT = """<link rel="canonical" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/">
<link rel="icon" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/favicondepascal.png" type="image/png">
<link rel="icon" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/favicondepascal.ico" type="image/x-icon">
<link rel="stylesheet" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/style.css">
<link rel="stylesheet" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/basedusite.css">
<script src="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/script.js" defer></script>
<script src="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/menu.js" defer></script>"""
SOCIAL = """<nav class="social-menu" aria-label="Réseaux sociaux">
  <ul>
    <li><a href="https://fr.pinterest.com/pascal509/mes-tableaux-tous-genre/" target="_blank" rel="noopener">Pinterest</a></li>
    <li><a href="https://www.flickr.com/photos/delfossepascal" target="_blank" rel="noopener">Flickr</a></li>
    <li><a href="https://www.tumblr.com/lestoilesdepascal" target="_blank" rel="noopener">Tumblr</a></li>
    <li><a href="https://x.com/PascalDelfossee" target="_blank" rel="noopener">X</a></li>
    <li><a href="https://www.youtube.com/c/DelfossePascal" target="_blank" rel="noopener">YouTube</a></li>
  </ul>
</nav>"""

def bouton_dock(ident, glyphe, lib, extra=""):
    return (f'<button id="{ident}" class="dock-btn" type="button"{extra}><span class="dock-ico" aria-hidden="true">'
            f'<span class="glyphe">{glyphe}</span></span><span class="dock-lib">{lib}</span></button>')

def dock(R):
    """Barre de commandes fixée en haut ; ordre imposé (prompt §8-D) : Accueil, Police, Thèmes, Musique, puis Console, Hasard, Spectacle."""
    b = [f'<a id="btn-accueil" class="dock-btn" href="{R}index.html" aria-label="Accueil"><span class="dock-ico" aria-hidden="true"><span class="glyphe">⌂</span></span><span class="dock-lib">Accueil</span></a>',
         '<button id="btn-police" class="dock-btn" type="button" aria-label="Changer de police"><span class="dock-ico" aria-hidden="true"><span class="glyphe glyphe-police">Aa</span></span><span class="dock-lib">Calligraphie</span></button>',
         bouton_dock("btn-ambiances", "◐", "Thèmes", ' aria-haspopup="dialog" aria-expanded="false" aria-label="Thèmes : ouvrir la roue des thèmes"'),
         '<button id="btn-musique" class="dock-btn" type="button" aria-label="Musique : ouvrir le lecteur en fenêtre"><span class="dock-ico" aria-hidden="true"><i class="eq"><b></b><b></b><b></b></i><span class="glyphe">♫</span></span><span class="dock-lib">Musique</span></button>',
         bouton_dock("btn-console", "⌘", "Console", ' aria-haspopup="dialog" aria-expanded="false" aria-label="Console de bord (Ctrl+K)" aria-keyshortcuts="Control+K /"'),
         bouton_dock("btn-hasard", "⚄", "Hasard", ' aria-label="Une lettre au hasard"'),
         bouton_dock("btn-spectacle", "✺", "Spectacle", ' aria-haspopup="dialog" aria-label="Spectacle : les lettres en plein écran"')]
    return '<div class="dock" role="toolbar" aria-label="Outils du site">\n  ' + "\n  ".join(b) + "\n</div>"


def page(titre, desc, R, corps, attrs="", lecteur=False, classe="", modules=()):
    B = ("../" if R else "") + MONTEE
    corps = re.sub(r" ([:;?!»%])(?=[\s<.,\"])", "\u00a0\\1", corps).replace("« ", "«\u00a0").replace(" · ", " ·\u00a0")   # jamais de signe orphelin en bout de ligne
    css = "" if lecteur else f'\n<link rel="stylesheet" href="{R}_site/pieces.css">'
    css += "".join(f'\n<link rel="stylesheet" href="{R}_site/{m}.css">' for m in modules)
    tete = f"""<!DOCTYPE html>
<html lang="fr" data-racine="{R}" data-bureau="{B}"{attrs}{' data-lecteur' if lecteur else ''}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(titre)}</title>
<meta name="description" content="{E(desc)}">
{EXT}
<!-- Nos fichiers APRÈS les externes : ils ont le dernier mot. capacites.js et ambiances.js sont synchrones (radar, anti-flash) -->
<script src="{R}_site/capacites.js"></script>
<script src="{R}_site/ambiances.js"></script>
<link rel="stylesheet" href="{R}_site/site.css">{css}
<script src="{B}11111111/_Bibliotheque_Sites/sites.js" defer></script>
<script src="{R}_site/donnees.js" defer></script>{"" if lecteur else chr(10) + f'<script src="{R}_site/mesures.js" defer></script>'}
<script src="{R}_site/site.js" defer></script>"""
    if lecteur:
        return tete + f'\n</head>\n<body class="{classe}">\n{corps}\n</body>\n</html>\n'
    js = "".join(f'\n<script src="{R}_site/{m}.js" defer></script>' for m in modules)
    return tete + f"""
<script src="{R}_site/effets.js" defer></script>
<script src="{R}_site/lumiere.js" defer></script>{js}
</head>
<body class="{classe}">
<a class="saut" href="#contenu">Aller au contenu</a>
{dock(R)}
{SOCIAL}
<header class="ancre-menu"></header>
<canvas id="lumiere" aria-hidden="true"></canvas>
<div id="aurore" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div id="barre-lecture" aria-hidden="true"></div>
<svg class="filtres" width="0" height="0" aria-hidden="true" focusable="false"><filter id="verre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .013" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
{corps}
<footer class="ruban" aria-label="Toutes les images"></footer>
</body>
</html>
"""


def ecrire(chemin, texte):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    with open(chemin, "w", encoding="utf-8", newline="\n") as f:
        f.write(texte)


GLYPHES = "◐◓◑◒◍◌◎◉"   # toiles qui tournent : le décodage des titres


def graphemes(texte):
    out = []
    for ch in texte:
        if out and unicodedata.category(ch).startswith("M"):
            out[-1] += ch
        else:
            out.append(ch)
    return out

def titre_cinetique(texte, balise="h1", ident="titre-site"):
    """Lettres groupées par mot (la ligne ne se coupe qu'entre deux mots) ; data-g = ballon qui tourne (calque ::before)."""
    i, mots = 0, []
    for mot in texte.split(" "):
        g = graphemes(mot)
        mots.append('<span class="mot">' + "".join(
            f'<span class="l" style="--i:{i + k}" data-g="{GLYPHES[(i + k) * 7 % len(GLYPHES)]}">{E(ch)}</span>' for k, ch in enumerate(g)) + "</span>")
        i += len(g) + 1
    return f'<{balise} id="{ident}" class="titre-cinetique" aria-label="{E(texte)}"><span aria-hidden="true">{" ".join(mots)}</span></{balise}>'


def fil(R, *etapes):
    t = f'<nav class="fil" aria-label="Fil d’Ariane"><a href="{R}index.html">Accueil</a>'
    for nom, lien in etapes:
        t += '<span aria-hidden="true"> › </span>' + (f'<a href="{lien}">{E(nom)}</a>' if lien else f'<span aria-current="page">{E(nom)}</span>')
    return t + "</nav>"

def pluriel(n, mot, mots=None):
    return f"{nombre(n, 0)} {(mots or mot + 's') if n > 1 else mot}"


# ------------------------------------------------------------------------------------------------ cartes et pages d'alphabet
def carte(m, a, R):
    """Une image : un ballon, sa nacelle porte le nom (mêmes balises que carte() dans effets.js)."""
    return (f'<article class="piece" id="{m["id"]}" data-i="{m["i"]}" style="--c1:{m["c"][0]};--c2:{m["c"][1]}"><a class="piece-lien" data-voir data-i="{m["i"]}" href="{R}pages/{a["page"]}#{m["id"]}"><span class="piece-fig {a["fond"]}">'
            f'<img src="{R}{quote(m["rel"])}" alt="" width="{m["w"]}" height="{m["h"]}" loading="lazy" decoding="async"></span><span class="piece-nom"><b>{E(m["t"])}</b> {E(a["nom"])}</span><small class="piece-meta">{fiche(m)}</small></a></article>')


def signe_de(a, ch):
    """L'image d'un alphabet qui montre ce signe (majuscule d'abord), ou None."""
    l = [m for m in a["ordre"] if m["g"] != "signe" and sans_accent(m["car"]) == sans_accent(ch) and not m["orne"]]
    return l[0] if l else None


def enseigne(texte, choisir, R, haut=""):
    """Un mot écrit avec de vraies lettres animées ; décor, le même texte est toujours écrit à côté."""
    h = ""
    for mot in texte.split():
        l = [m for m in (choisir(ch, k) for k, ch in enumerate(mot)) if m]
        h += '<span class="enseigne-mot">' + "".join(f'<img src="{R}{quote(m["rel"])}" alt="" width="{m["w"]}" height="{m["h"]}" decoding="async" style="--i:{k}">' for k, m in enumerate(l)) + "</span>"
    return f'<div class="enseigne {haut}" aria-hidden="true">{h}</div>'


def pages_alphabets(alph):
    R = "../"
    for k, a in enumerate(alph):
        av, ap, l = alph[k - 1], alph[(k + 1) % len(alph)], a["lettres"]
        ips = [m["n"] * 1000 / m["ms"] for m in l if m["ms"]]
        sortes = [pluriel(n, un, des) for n, un, des in ((sum(m["g"] == g for m in l), un, des) for g, un, des in (("maj", "majuscule", None), ("min", "minuscule", None), ("chiffre", "chiffre", None), ("signe", "autre signe", "autres signes"))) if n]
        if not ips:
            vie = "Les images sont fixes : leurs ballons restent au sol."
        else:
            combien = "Toutes sont animées" if len(ips) == len(l) else f"{pluriel(len(ips), 'image')} sur {len(l)} {'bougent' if len(ips) > 1 else 'bouge'}"
            bas, haut, mot = nombre(min(ips)), nombre(max(ips)), "image" if max(ips) < 1.95 else "images"
            vie = combien + (f", à {bas} {mot} par seconde." if bas == haut else f", de {bas} à {haut} {mot} par seconde.")
        manque = catalogue.MANQUES.get(a["num"])
        lettres = "".join(f'<li><a class="mini" href="{b["page"]}"{" aria-current=page" if b is a else ""} aria-label="{E(b["num"] + ", " + b["nom"])}">{b["num"]}</a></li>' for b in alph)
        corps = f"""<main id="contenu" class="alphabet">
{fil(R, (a["nom"], None))}
<section class="tete-alphabet" aria-labelledby="titre-alphabet" style="--c1:{a["c"][0]};--c2:{a["c"][1]}">
  <div class="tete-scene" id="zone-ciel">{enseigne(a["nom"].replace("-", " ").replace("’", " "), lambda ch, _: signe_de(a, ch), R)}</div>
  <div class="tete-texte panneau">
    <p class="sur-titre">Alphabet {a["num"]} sur {len(alph)}</p>
    {titre_cinetique(a["nom"], "h1", "titre-alphabet")}
    <p class="intro">{E(a["texte"])}. {sortes[0].capitalize() if len(sortes) == 1 else ", ".join(sortes[:-1]) + " et " + sortes[-1]}. {vie}{f" La majuscule {manque} manque dans le dossier." if manque else ""}</p>
    <p class="actions"><a class="bouton bouton-plein" href="message.html#a={a["num"]}">✎ Écrire avec cet alphabet</a><button type="button" class="bouton" data-figer>❚❚ Figer les lettres</button></p>
  </div>
</section>
<div class="mur">{"".join(carte(m, a, R) for m in a["ordre"])}</div>
<nav class="voisins" aria-label="Alphabets voisins"><a class="bouton" href="{av["page"]}">← {E(av["nom"])}</a><a class="bouton" href="{ap["page"]}">{E(ap["nom"])} →</a></nav>
<nav class="lots" aria-label="Les {len(alph)} alphabets"><ul>{lettres}</ul></nav>
</main>"""
        ecrire(os.path.join(PAGES, a["page"]), page(f"{a['nom']} · Montgolphabet", f"Alphabet {a['num']}, {a['nom']} : {a['texte'][0].lower() + a['texte'][1:]}. {len(l)} images.", R, corps, f' data-page="alphabet" data-alphabet="{a["num"]}"', classe="page-alphabet"))


# ------------------------------------------------------------------------------------------------ accueil, carte, message
def page_accueil(M, alph, mus, rem):
    n, anim = len(M), sum(m["ms"] > 0 for m in M)
    abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    vitrine = [(signe_de(alph[k * 7 % 60], abc[k % 26]) or alph[k * 7 % 60]["ordre"][0], alph[k * 7 % 60]) for k in range(48)]   # le mur s'ouvre sur un A à Z pris dans 48 alphabets
    touches = "".join(f'<button type="button" class="touche" data-car="{c}" aria-pressed="false"><b>{c}</b><small></small></button>' for c in abc + "0123456789")
    corteges = "".join(f'<li><a class="cortege" href="pages/{a["page"]}" data-i="{(signe_de(a, a["nom"][0]) or a["ordre"][0])["i"]}" data-curseur="↗ Ouvrir" style="--c1:{a["c"][0]};--c2:{a["c"][1]}"><span class="cortege-fig {a["fond"]}"><img src="{quote((signe_de(a, a["nom"][0]) or a["ordre"][0])["rel"])}" alt="" loading="lazy" decoding="async"></span><b>{E(a["nom"])}</b><small>{a["num"]} · {pluriel(a["nb"], "image")}</small></a></li>' for a in alph)
    portes = "".join(f'<li><a class="porte" href="pages/{f}"><span class="porte-ico" aria-hidden="true">{g}</span><span class="porte-nom">{E(t)}</span><span class="porte-desc">{E(x)}</span></a></li>' for f, g, t, x in (
        ("message.html", "✎", "Le message volant", "Tapez un texte : il s’écrit avec les vraies lettres animées. On l’enregistre en GIF, ou on le laisse flotter au-dessus des autres fenêtres."),
        ("carte.html", "◍", "La montgolfiade en grand", "Les mêmes ballons dans un ciel plus grand, où l’on peut zoomer, avec une veille en plein écran."),
        ("ecoute.html", "♫", "La salle d’écoute", f"{pluriel(len(mus), 'musique')}, {duree_fr(sum(m['duree'] for m in mus))} en tout. Quand l’une joue, les brûleurs suivent le son.")))
    bonjour = enseigne("BONJOUR", lambda ch, k: signe_de(alph[(23, 8, 36, 25, 3, 27, 18)[k]], ch), "", "enseigne-mots")
    corps = f"""<main id="contenu" class="accueil">
<section class="hero" aria-labelledby="titre-site">
  <div class="hero-texte">
    {titre_cinetique("Montgolphabet")}
    <div class="hero-mots">
      <p class="sous-titre"><strong><span data-compte="{n}">{nombre(n, 0)}</span> lettres</strong>, chacune accrochée à sa montgolfière. Plus une lettre bouge vite, plus son ballon vole haut.</p>
      <p class="chiffres"><b data-compte="{len(alph)}">{len(alph)}</b> alphabets, <b data-compte="{anim}">{nombre(anim, 0)}</b> images qui bougent, <b data-compte="{len(mus)}">{len(mus)}</b> musiques.</p>
      <div class="actions"><a class="bouton bouton-plein" href="pages/message.html">✎ Écrire dans le ciel</a><button type="button" class="bouton" data-spectacle>✺ Spectacle</button></div>
    </div>
  </div>
  <div id="ciel" data-vue="accueil" data-aide="{AIDE_CIEL}"></div>
</section>

<section class="presentation revele" aria-labelledby="t-presentation">
  <h2 id="t-presentation" class="titre-section">Des lettres qui bougent</h2>
  <div class="presentation-corps">
    <div>
      <p class="intro">Voici {len(alph)} alphabets, animés pour la plupart : un peintre à la bombe, des sirènes, du chrome, une fée. D’autres sont fixes, comme les lutins et les chats de Noël. Choisissez une lettre sous le ciel ci-dessus : tous ses ballons viennent vers vous.</p>
      <p class="intro">Un GIF est une suite de vues. Ouvrez une image pour séparer ses vues et les étager : c’est son <strong>ascension</strong>.</p>
      <p class="intro">Les ballons du haut de l’écran changent la police et les thèmes, et ouvrent la musique. <kbd>Ctrl</kbd> <kbd>K</kbd> cherche une lettre ou un alphabet.</p>
    </div>
    <a class="banderole" href="pages/message.html" aria-label="Écrire votre message avec ces lettres">{bonjour}<span class="banderole-mot">Écrire votre message →</span></a>
  </div>
</section>

<section class="corteges revele" aria-labelledby="t-corteges">
  <h2 id="t-corteges" class="titre-section">Les {len(alph)} alphabets</h2>
  <p class="actions"><button type="button" class="bouton" data-figer>❚❚ Figer les lettres</button></p>
  <ul class="cortege-liste">{corteges}</ul>
</section>

<section class="du-jour panneau revele" aria-labelledby="t-jour">
  <h2 id="t-jour" class="titre-section">La lettre du jour</h2>
  <div id="lettre-du-jour" class="jour-carte"></div>
</section>

<section class="ateliers revele" aria-labelledby="t-ateliers">
  <h2 id="t-ateliers" class="titre-section">À faire dans le ciel</h2>
  <ul class="portes">{portes}</ul>
</section>

<section id="mur" class="mur-section" aria-labelledby="t-mur">
  <h2 id="t-mur" class="titre-section">Chercher une lettre</h2>
  <div class="mur-outils panneau">
    <div class="touches" role="group" aria-label="Choisir un signe">{touches}</div>
    <div class="mur-champs">
      <label class="champ">Rechercher <input id="mur-recherche" type="search" autocomplete="off" placeholder="sirène, K patchwork, chat noir…"></label>
      <label class="champ">Alphabet <select id="mur-alphabet"></select></label>
      <label class="champ">Trier <select id="mur-tri"></select></label>
    </div>
    <div class="mur-champs"><div id="mur-genres" class="filtres" role="group" aria-label="Sorte de signe"></div><div id="mur-mouv" class="filtres" role="group" aria-label="Mouvement"></div><button type="button" class="mini" id="mur-ciel">◍ Montrer dans le ciel</button></div>
  </div>
  <p class="mur-compte" aria-live="polite"></p>
  <div class="mur" id="mur-grille">{"".join(carte(m, a, "") for m, a in vitrine)}</div>
  <p class="mur-plus"><button type="button" class="bouton" id="mur-plus">Afficher la suite</button></p>
</section>
</main>"""
    ecrire(os.path.join(RACINE, "index.html"), page(f"Montgolphabet · {nombre(n, 0)} lettres, dont {nombre(anim, 0)} animées", f"{len(alph)} alphabets, {nombre(n, 0)} images dont {nombre(anim, 0)} animées : un festival de montgolfières où l’on lit, cherche et écrit avec les lettres, hors ligne.",
                                                     "", corps, ' data-page="accueil"', classe="page-accueil", modules=("ciel",)))


# dans la page, pas dans atlas.js : écrit dès le départ, ce texte ne décale rien quand les ballons arrivent
AIDE_CIEL = "À la souris\u00a0: glissez pour vous déplacer, cliquez pour ouvrir. Au doigt\u00a0: touchez un ballon pour lire son nom, touchez-le encore pour l’ouvrir. Au clavier, une fois dans le ciel\u00a0: une lettre ou un chiffre appelle ses ballons, les flèches vont de l’un à l’autre, Entrée ouvre, Échap relâche, Espace souffle."


def page_carte(M, alph, var):
    R = "../"
    liste = "".join(f'<li><a href="{a["page"]}">{a["num"]} · {E(a["nom"])}</a></li>' for a in alph)
    corps = f"""<main id="contenu" class="carte-ciel">
{fil(R, ("La montgolfiade", None))}
<section class="tete" aria-labelledby="titre-carte">
  {titre_cinetique("La montgolfiade", "h1", "titre-carte")}
  <p class="intro">Les {nombre(len(M), 0)} images, un ballon chacune. L’altitude est la cadence de l’animation. « Par ressemblance » rapproche les images de couleurs, de formes et de mouvements voisins. C’est une approximation ; sous chaque zone, l’alphabet qu’on y voit le plus. Pour zoomer : la molette, ou les touches + et −.</p>
</section>
<div id="ciel" data-vue="carte" data-aide="{AIDE_CIEL}"></div>
<details class="carte-liste panneau"><summary>La même collection en liste, alphabet par alphabet</summary><ul>{liste}</ul></details>
</main>"""
    ecrire(os.path.join(PAGES, "carte.html"), page("La montgolfiade · Montgolphabet", f"Les {nombre(len(M), 0)} images dans un seul ciel, à ranger de quatre façons.", R, corps, ' data-page="carte"', classe="page-carte", modules=("ciel",)))


def page_message():
    R = "../"
    corps = f"""<main id="contenu" class="message-volant">
{fil(R, ("Le message volant", None))}
<section class="tete" aria-labelledby="titre-message">
  {titre_cinetique("Le message volant", "h1", "titre-message")}
  <p class="intro">Tapez un texte : il s’écrit avec les vraies images de la collection. Choisissez un alphabet, mélangez-les, ou cliquez sur une lettre pour en changer une seule.</p>
</section>
<div id="message"></div>
</main>"""
    ecrire(os.path.join(PAGES, "message.html"), page("Le message volant · Montgolphabet", "Écrire un texte avec 60 alphabets de lettres animées et l’enregistrer en GIF, PNG ou page HTML.", R, corps, ' data-page="message"', classe="page-message", modules=("message",)))


# ------------------------------------------------------------------------------------------------ salle d'écoute, lecteur
def piste(m, R, k):
    pics = "".join("0123456789abcdefghijklmnopqrstuvwxyz"[min(35, round(x * 35))] for x in m["pics"])
    t = E(m["titre"])
    return f"""<article class="piste revele" id="{m['id']}" data-son="{m['id']}" style="--i:{k % 10};--c1:{m['c'][0]};--c2:{m['c'][1]};--c3:{m['c'][2]}">
  <span class="disque"><canvas width="320" height="320" aria-hidden="true"></canvas></span>
  <div class="piste-corps">
    <h2 class="piste-titre">{t}</h2>
    <p class="piste-meta"><span class="duree">{mmss(m["duree"])}</span> · {nombre(m["poids"] / 1e6)} Mo</p>
    <div class="onde onde-cliquable" data-pics="{pics}" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Position dans « {t} » : cliquez sur l’onde ou utilisez les flèches ← →"></div>
    <div class="piste-commandes"><button type="button" class="piste-jouer" aria-label="Écouter « {t} »"><span aria-hidden="true">▶</span></button><span class="piste-temps">0:00 / {mmss(m["duree"])}</span></div>
  </div>
  <audio data-son="{m['id']}" src="{R}{quote(m['rel'])}" preload="none"></audio>
</article>"""


def page_ecoute(mus):
    R = "../"
    corps = f"""<main id="contenu" class="ecoute">
{fil(R, ("La salle d’écoute", None))}
<section class="ecoute-tete panneau tete" aria-labelledby="titre-ecoute">
  <div>{titre_cinetique("La salle d’écoute", "h1", "titre-ecoute")}
  <p class="intro">{pluriel(len(mus), "musique")} en mp3, {duree_fr(sum(m["duree"] for m in mus))} en tout, de la plus longue à la plus courte. Chaque disque est un ballon vu d’en dessous : seize fuseaux, un par bande de fréquences, du grave à l’aigu, qui s’allument avec le son. L’onde est calculée sur la vraie musique ; un clic dessus vous place dans le morceau.</p>
  <p class="actions"><button type="button" class="bouton bouton-plein" id="btn-musique-page">♫ Écouter en naviguant (lecteur en fenêtre)</button></p></div>
</section>
<section class="pistes" aria-label="Musiques">{"".join(piste(m, R, i) for i, m in enumerate(mus))}</section>
</main>"""
    ecrire(os.path.join(PAGES, "ecoute.html"), page("La salle d’écoute · Montgolphabet", f"{pluriel(len(mus), 'musique')} avec leur onde et leur spectre réels.", R, corps, ' data-page="ecoute"', classe="page-ecoute"))


def fuseaux(m):
    """Les 16 bandes du morceau ramenées entre 0 et 1 (racine : les bandes faibles restent visibles)."""
    b = np.array(m["bandes"], float)
    return [round(float(x), 3) for x in np.sqrt(b / (b.max() + 1e-9))]


def lecteur(mus):
    pl = [{"t": m["titre"], "s": "../" + quote(m["rel"]), "o": round(m["duree"], 2), "z": mmss(m["duree"]), "pics": [round(v, 2) for v in m["pics"][::2]],
           "g": m["c"], "sp": m["id"]} for m in mus]
    corps = f"""<main class="lecteur platine" aria-label="Lecteur de musique">
  <h1 class="platine-titre">♫ La salle d’écoute</h1>
  <div class="platine-scene" aria-hidden="true">
    <svg class="platine-onde" viewBox="-160 -160 320 320"><g id="onde-anneau"></g><circle class="platine-progres" r="152" pathLength="1000"></circle></svg>
    <div class="platine-disque"><canvas id="platine-figure" width="220" height="220" aria-hidden="true"></canvas></div>
  </div>
  <p id="titre-piste" class="titre-piste" aria-live="polite">…</p>
  <div class="temps"><span id="temps-ecoule">0:00</span><input id="progression" type="range" min="0" max="1000" value="0" aria-label="Position dans le morceau"><span id="temps-total">0:00</span></div>
  <div class="commandes">
    <button type="button" id="btn-alea" aria-pressed="false" aria-label="Aléatoire">⤮</button>
    <button type="button" id="btn-prec" aria-label="Précédent">⏮&#xFE0E;</button>
    <button type="button" id="btn-lecture" class="btn-lecture" aria-label="Lecture">▶</button>
    <button type="button" id="btn-suiv" aria-label="Suivant">⏭&#xFE0E;</button>
    <button type="button" id="btn-repet" aria-pressed="false" aria-label="Répéter la liste">↻</button>
  </div>
  <label class="volume">Volume <input id="volume" type="range" min="0" max="1" step="0.01" value="1"><span id="volume-val">100 %</span></label>
  <p id="vide" class="vide" hidden>Aucune musique dans ce dossier.</p>
  <ol id="liste" class="liste-pistes"></ol>
  <audio id="audio" preload="metadata"></audio>
</main>
<script>window.PLAYLIST = {json.dumps(pl, ensure_ascii=False).replace("</", "<\\/")};</script>
<script src="lecteur.js" defer></script>
<script src="platine.js" defer></script>"""
    ecrire(os.path.join(SITE, "musique.html"), page("♫ La salle d’écoute · Montgolphabet", "Lecteur de musique en fenêtre.", "../", corps, lecteur=True, classe="page-lecteur"))

# ------------------------------------------------------------------------------------------------ données JS
POLICES = [["Calligraphie", "'Segoe Script','Brush Script MT',cursive"], ["Segoe UI", "'Segoe UI',system-ui,sans-serif"], ["Georgia", "Georgia,'Times New Roman',serif"],
           ["Palatino", "'Palatino Linotype','Book Antiqua',Palatino,serif"], ["Cambria", "Cambria,Georgia,serif"], ["Trebuchet", "'Trebuchet MS',sans-serif"],
           ["Verdana", "Verdana,Geneva,sans-serif"], ["Garamond", "Garamond,'EB Garamond',Georgia,serif"], ["Consolas", "Consolas,'Courier New',monospace"]]


AMBIANCE_JS = r"""(function () {
  "use strict";
  var H = document.documentElement, A = window.AMBIANCES;
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var NOMS = ["--fond", "--fond-carte", "--texte", "--accent1", "--accent2", "--bordure"];
  var auto = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  /* Applique une ambiance : 6 couleurs de thème + 2 couleurs de la graine (moteur de lumière, titres) sur <html>. */
  window.appliquerAmbiance = function (slug, mode) {
    if (!A.l[slug]) slug = A.defaut;
    var a = A.l[slug], choisi = mode === "jour" || mode === "nuit" || mode === "auto" ? mode : "auto";
    var reel = choisi === "auto" ? (auto && auto.matches ? "nuit" : "jour") : choisi;
    var v = reel === "jour" ? a.j : a.s, g = a.g;
    for (var i = 0; i < 6; i++) H.style.setProperty(NOMS[i], v[i]);
    H.style.setProperty("--g1", g[0]); H.style.setProperty("--g2", g[1]); H.style.setProperty("--g3", v[3]);
    H.style.setProperty("--ambiance", "linear-gradient(135deg," + g[0] + "," + g[1] + ")");
    H.setAttribute("data-ambiance", slug); H.setAttribute("data-mode", reel); H.setAttribute("data-mode-choisi", choisi);
  };
  window.ambianceVoulue = function () {
    var mode = lire("mode");
    if (mode !== "jour" && mode !== "nuit" && mode !== "auto") mode = "auto"; // première visite : le réglage du système
    var slug = lire("ambiance") || A.defaut, num = H.getAttribute("data-alphabet");
    if (num && A.alphabets[num] && lire("cameleon") === "1") slug = A.alphabets[num];
    return [slug, mode];
  };
  var v = window.ambianceVoulue();
  window.appliquerAmbiance(v[0], v[1]);
  if (auto && auto.addEventListener) auto.addEventListener("change", function () { var w = [H.getAttribute("data-ambiance"), H.getAttribute("data-mode-choisi")]; if (w[1] === "auto") { window.appliquerAmbiance(w[0], w[1]); document.dispatchEvent(new CustomEvent("ambiance")); } });
  var p = lire("police"), P = window.POLICES, k = 0;
  for (var j = 0; j < P.length; j++) if (P[j][0] === p) k = j;
  H.style.setProperty("--police", P[k][1]);
})();
"""

def donnees(M, alph, mus, rem, grs, proche, pals, ambs):
    j = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    themes = {k: {"n": v["n"], "g": v["g"], "p": 1, "j": v["a"]["jour"], "s": v["a"]["nuit"]} for k, v in pals.items()}
    themes.update({k: {**g, "j": ambs[k]["jour"], "s": ambs[k]["nuit"]} for k, g in grs.items()})
    amb = {"defaut": PALETTE, "ordre": list(themes), "l": themes, "alphabets": proche}
    ecrire(os.path.join(SITE, "ambiances.js"), f"""/* Généré par generer.py — les 10 palettes du prompt (défaut : {PALETTE}) + {len(grs)} thèmes tirés des alphabets, × jour/nuit (contraste vérifié), et polices.
   SYNCHRONE : anti-flash. */
window.AMBIANCES = {j(amb)};
window.POLICES = {j(POLICES)};
""" + AMBIANCE_JS)
    musiques = [{"id": m["id"], "nom": m["titre"], "d": round(m["duree"], 2), "g": m["c"], "f": fuseaux(m), "ips": m["ips"], "rel": m["rel"]} for m in mus]
    js = f"""/* Généré par generer.py — données légères, chargées partout. Les mesures de chaque image sont dans mesures.js. */
window.NB = {len(M)};
window.ALPHABETS = {j([[a["num"], a["nom"], a["texte"], a["debut"], a["nb"], *a["c"], a["page"], a["fond"]] for a in alph])};
window.REMARQUABLES = {j(rem)};
window.MUSIQUES = {j(musiques)};
window.MODULES = {j(MODULES)};
"""
    ecrire(os.path.join(SITE, "donnees.js"), js)
    genres, places = ["maj", "min", "chiffre", "signe"], [0] * len(M)
    for a in alph:   # la place de chaque image sur sa page : la visionneuse suit cet ordre
        for k, m in enumerate(a["ordre"]):
            places[m["i"]] = k
    col = {"f": [m["rel"].split("/")[2] for m in M], "car": "".join(m["car"] for m in M), "t": [m["t"] for m in M], "g": "".join(str(genres.index(m["g"])) for m in M), "orne": [m["i"] for m in M if m["orne"]],
           "o": [m["o"] for m in M], "w": [m["w"] for m in M], "h": [m["h"] for m in M], "n": [m["n"] for m in M], "ms": [m["ms"] for m in M], "mouv": [round(m["mouv"] * 100) for m in M], "pl": [m["pl"] for m in M], "p": places,
           "c": "".join(c[1:] for m in M for c in m["c"]), "x": [round(m["x"] * 1e4) for m in M], "y": [round(m["y"] * 1e4) for m in M], "vois": [v for m in M for v in m["vois"]]}
    assert len(col["car"]) == len(M) and len(col["c"]) == 18 * len(M)
    ms = f"/* Généré par generer.py — une colonne par mesure, {len(M)} images. */\nwindow.MESURES = {j(col)};\n"
    ecrire(os.path.join(SITE, "mesures.js"), ms)
    for m in mus:   # un paquet par musique, chargé au premier ▶
        with open(os.path.join(SITE, "cache", "spectres", m["id"] + ".b64"), encoding="ascii") as f:
            ecrire(os.path.join(SITE, "spectres", m["id"] + ".js"), f'(window.SPECTRES=window.SPECTRES||{{}})["{m["id"]}"]={{i:{m["ips"]},d:"{f.read()}"}};\n')
    ecrire(os.path.join(SITE, "site.json"), json.dumps({"id": ID, "titre": f"Montgolphabet · {nombre(len(M), 0)} lettres, dont {nombre(sum(m['ms'] > 0 for m in M), 0)} animées", "date": AUJOURDHUI, "palette": PALETTE,
                                                        "medias": len(M) + len(mus), "types": ["image", "audio", "musique"], "apercu": "_site/apercu.jpg", "curseur": CURSEUR}, ensure_ascii=False, indent=1))
    return len(js.encode("utf-8")), len(ms.encode("utf-8"))


def remarquables(alph):
    """Une image par jour de l'année : les six plus vivantes de chaque alphabet, alphabets mêlés ; à défaut de mouvement, les plus grandes."""
    par = [sorted(a["lettres"], key=lambda m: (-(m["mouv"] * m["n"]), -m["w"] * m["h"]))[:6] for a in alph]
    return [par[(k * 23 + t * 7) % len(alph)][t]["i"] for t in range(6) for k in range(len(alph))]


# ------------------------------------------------------------------------------------------------ contrôle du contraste
def controle(ambs):
    echecs, lignes = [], []
    seuils = {"texte": 7.0, "accent1": 4.5, "accent2": 3.0, "bordure": 3.0, "fond/accent1": 4.5}
    for gid, a in ambs.items():
        for mode in ("jour", "nuit"):
            m = a[mode + "_min"]
            for k, s in seuils.items():
                if m[k] < s:
                    echecs.append(f"{gid}/{mode} {k} {m[k]:.2f} < {s}")
            lignes.append((gid, mode, m))
    voile = hexa(mix((255, 255, 255), hx(NUIT), 0.88))   # nuit semi-opaque posée sur le blanc le plus fort
    fixes = [("Accueil pastels / encre #1f1020", ["#fbc2eb", "#a6c1ee", "#d4fc79", "#ffecd2", "#89f7fe", "#e0c3fc", "#ffd56b"], "#1f1020", 4.5),
             ("Musique miel / brun #2a1410", ["#f6c3cf", "#f3d9a0", "#e0965a"], "#2a1410", 4.5),
             (f"Dock, toast, allumage, ruban : ivoire {BLANC} sur nuit {NUIT} et nacelle {SOIR}", [NUIT, SOIR], BLANC, 4.5),
             (f"Curseur : étiquette nuit {NUIT} sur ivoire {BLANC}", [BLANC], NUIT, 4.5),
             (f"Flamme {FLAMME} sur nuit {NUIT} et nacelle {SOIR}, et l'inverse", [NUIT, SOIR], FLAMME, 4.5),
             (f"Étiquettes du ciel : {BLANC} sur voile de nuit 88 % au-dessus du blanc", [voile], BLANC, 4.5),
             (f"Étiquettes du ciel : flamme {FLAMME} sur le même voile", [voile], FLAMME, 4.5)]
    with open(os.path.join(SITE, "site.css"), encoding="utf-8") as f:   # objets du soir : les valeurs réelles de la feuille de style
        css = f.read()
    bas = dict(re.findall(r"--([\w-]+):\s*(#[0-9a-f]{6})", re.search(r"^\.soir[^{]*\{([^}]*)\}", css, re.M)[1]))
    fixes += [(f"Objet du soir : {k} {bas[k]} sur fond et carte", [bas["fond"], bas["fond-carte"]], bas[k], s) for k, s in (("texte", 4.5), ("accent1", 4.5), ("accent2", 3.0))]
    fixes.append((f"Objet du soir : bordure {bas['bordure']} sur fond et carte", [bas["fond"], bas["fond-carte"]], bas["bordure"], 3.0))
    for nom, fonds, txt, s in fixes:
        r = min(ratio(hx(txt), hx(f)) for f in fonds)
        lignes.append((nom, "fixe", {"ratio": r}))
        if r < s:
            echecs.append(f"{nom} {r:.2f} < {s}")
    d = {f"{mode} {k}": ambs[PALETTE][mode][i] for mode in ("jour", "nuit") for i, k in enumerate(("fond", "carte", "texte", "accent1", "accent2", "bordure"))}
    d.update({f"couleur fixe {c}": c for c in (NUIT, BLANC, FLAMME, SOIR, *bas.values(), *next(p[2] for p in PALETTES if p[0] == PALETTE), *re.findall(r"initial-value:\s*(#[0-9a-f]{6})", css))})
    for k, c in d.items():   # §6.0 : jamais de bleu par défaut
        _, a, b = oklab(hx(c))
        h = math.degrees(math.atan2(b, a)) % 360
        if math.hypot(a, b) > 0.02 and 200 <= h <= 265:
            echecs.append(f"palette par défaut, {k} : teinte bleue {h:.0f}°")
    for k in seuils:
        p = min((l for l in lignes if l[1] != "fixe"), key=lambda l: l[2][k])
        print(f"  {k:<13} pire {p[2][k]:5.2f}:1  ({p[0]} / {p[1]})")
    for l in lignes:
        if l[1] == "fixe":
            print(f"  {l[0]:<86} {l[2]['ratio']:5.2f}:1")
    return echecs


# ------------------------------------------------------------------------------------------------ inscription
CURSEUR = {
    "forme": "manche à air de 33 px en cinq anneaux de toile, vraie chaîne simulée : elle pend au repos, se tend à l'opposé du mouvement et se lève selon la cadence de l'image survolée",
    "centre": "l'anneau du mât, cercle ivoire #fff1e6 de 7 px percé d'un point nuit #1a0a14, sur le point visé exact",
    "couleur": "les anneaux alternent les deux couleurs principales (c1, c2) de l'image survolée ; au repos orange et rose de la palette",
    "trainee": "allée de tourbillons : des spirales de vent se détachent en alternance à gauche et à droite du chemin suivi, tournent en sens opposés et s'effacent (canvas, 60 au plus)",
    "survol": "amarrage : quatre cordes partent des coins de la carte et s'attachent à des piquets + étiquette « ↗ Ouvrir · W · Patchwork · 4 vues · 4 images/s » avec la vraie lettre animée dedans",
    "clic": "coup de brûleur : une flamme de plasma jaillit du point + 8 à 14 petits ballons éjectés puis portés par l'air chaud + anneau d'air chaud dans le shader",
}


def inscrire():
    reg = os.path.join(BIBLIO, "curseurs.json")
    if not os.path.isfile(reg):
        return print("curseurs.json introuvable : curseur non inscrit")
    with open(reg, encoding="utf-8") as f:
        r = json.load(f)
    mini = len(CURSEUR)
    for c in r["curseurs"]:
        if c["site"] != ID:
            diff = [k for k in CURSEUR if c.get(k) != CURSEUR[k]]
            assert len(diff) >= 3, f"curseur trop proche de {c['site']}"
            mini = min(mini, len(diff))
    r["curseurs"] = [c for c in r["curseurs"] if c["site"] != ID] + [dict(site=ID, date=AUJOURDHUI, univers="Montgolphabet : festival de montgolfières (2083), un ballon par lettre animée", reference="_site/univers.md du site", **CURSEUR)]
    ecrire(reg, json.dumps(r, ensure_ascii=False, indent=2))
    print(f"Curseur inscrit dans curseurs.json ({len(r['curseurs'])} curseurs, au moins {mini} champs sur 6 différents de chaque autre).")


def apercu():
    """Photo de l'accueil prise par le pilote du banc, qui attend l'arrivée des ballons."""
    png, pilote = os.path.join(SITE, "apercu.png"), os.path.join(SITE, "tests", "pleine.mjs")
    try:
        subprocess.run(["node", pilote, png, "apercu"], check=True, capture_output=True, timeout=120)
    except (OSError, subprocess.SubprocessError) as e:
        return print(f"Aperçu non refait ({type(e).__name__}) : apercu.jpg précédent gardé")
    from PIL import Image
    im = Image.open(png).convert("RGB")
    im.thumbnail((640, 640))
    im.save(os.path.join(SITE, "apercu.jpg"), quality=86)
    os.remove(png)
    print("Aperçu : _site/apercu.jpg")


# ------------------------------------------------------------------------------------------------ principal
def fixes(M):
    """Alphabets 07 et 08 : leur première vue est un décor sans lettre. Une image fixe de la bonne vue sert à « Figer les lettres »."""
    from PIL import Image
    d = os.path.join(SITE, "fixes")
    os.makedirs(d, exist_ok=True)
    for m in M:
        f = os.path.join(d, f'{m["a"] + 1:02d}-{os.path.splitext(os.path.basename(m["rel"]))[0]}.png')
        if m["a"] in (6, 7) and not os.path.isfile(f):
            with Image.open(os.path.join(RACINE, m["rel"])) as im:
                im.seek(atlas.VUE.get(m["a"], m["pl"]))
                im.convert("RGBA").save(f)


def main():
    inconnues = set(sys.argv[1:]) - {"--final", "--sans-inscription"}
    if inconnues:
        sys.exit(f"Option inconnue : {', '.join(sorted(inconnues))} (options : --final, --sans-inscription)")
    M, alph = lire_collection()
    fixes(M)
    mus, rem = lire_musiques(alph), remarquables(alph)
    assert len(set(rem)) == len(rem) == 360
    grs, proche = graines(alph)
    # toutes les couleurs que la lumière ou le verre peuvent poser derrière un texte
    T = np.array([hx(c) for c in sorted({c for m in M for c in m["c"]} | {c for a in alph for c in a["c"]})], dtype=float)
    ambs = {k: ambiance([hx(c) for c in g["g"]], T) for k, g in grs.items()}
    pals = palettes(T)
    anim, ips = [m for m in M if m["ms"]], sorted(m["n"] * 1000 / m["ms"] for m in M if m["ms"])
    var = images.variance()
    print(f"Profil : {len(M)} images ({len(anim)} animées, {sum(m['n'] for m in M)} vues, {nombre(ips[0])} à {nombre(ips[-1])} images/s), {len(alph)} alphabets, {len(mus)} mp3 ({duree_fr(sum(m['duree'] for m in mus))})")
    poids = donnees(M, alph, mus, rem, grs, proche, pals, ambs)
    print(f"Données : donnees.js {poids[0] / 1e3:.0f} ko, mesures.js {poids[1] / 1e3:.0f} ko ; carte : {var:.0%} de l'information mesurée sur deux axes")
    page_accueil(M, alph, mus, rem)
    pages_alphabets(alph)
    page_carte(M, alph, var)
    page_message()
    page_ecoute(mus)
    lecteur(mus)
    attendues = {a["page"] for a in alph} | {"carte.html", "message.html", "ecoute.html"}
    for f in os.listdir(PAGES):   # une page d'une génération précédente devenue inutile
        if f.endswith(".html") and f not in attendues:
            os.remove(os.path.join(PAGES, f))
    print(f"Pages : index.html · pages/ ({len(alph)} alphabets, carte, message, écoute) · _site/musique.html · Bureau à {MONTEE}")
    print("Modules : " + ", ".join(k for k, v in MODULES.items() if v))
    print("Écartés : " + ", ".join(k for k, v in MODULES.items() if not v))
    print(f"Palette choisie : {PALETTE} ; thèmes : 10 palettes + {len(grs)} alphabets × jour/nuit")
    for v in pals.values():
        print(f"  {v['n']:<26} jour {' '.join(v['a']['jour'])} | nuit {' '.join(v['a']['nuit'])}")
    print(f"Contraste (pire cas lumière {AURORE:.0%} / verre {VERRE:.0%} sur les {len(T)} couleurs distinctes de la collection) :")
    echecs = controle({**ambs, **{k: v["a"] for k, v in pals.items()}})
    if echecs:
        print("ÉCHECS :\n  " + "\n  ".join(echecs))
        sys.exit(1)
    print("Contraste : 0 échec")
    if "--sans-inscription" not in sys.argv:
        inscrire()
        apercu()
        a = os.path.join(BIBLIO, "actualiser_sites.py")
        if os.path.isfile(a):
            subprocess.run([sys.executable, a])


if __name__ == "__main__":
    main()
