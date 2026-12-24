"""Atlas du ciel : une vignette par image et la place de chaque ballon →  python _site/atlas.py  écrit _site/atlas.js (window.ATLAS).

n, cols, cote : la vignette i est en colonne i % cols, ligne i // cols ; src : l'image, en base64 (en file://, une image locale est refusée comme texture WebGL).
tons[i] : "1" si la lettre se lit mieux sur une pièce claire, "0" sur une pièce sombre.
alt, prof : altitude et profondeur de chaque ballon ; rangs[nom] : x des ballons (et leur altitude ou profondeur propre), bandes {a, b, noms} pour les repères.
etages : [altitude, texte] pour l'échelle ; legende : la phrase à l'écran. Toutes les places vont de 0 à 1.
Images sources en lecture seule.
"""
import base64
import concurrent.futures as cf
import io
import json
import math
import os
import random
import unicodedata
from collections import Counter, defaultdict

import numpy as np
from PIL import Image

import catalogue
from couleurs import hx, lin

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
COTE, MARGE = 48, 2  # marge : au deuxième niveau de mipmap, une case ne déborde pas sur sa voisine
CLAIR, SOMBRE = (255, 246, 232), (38, 14, 31)  # les deux pièces de toile de ciel.js
MAXI = 2.5e6
VUE = {7: 4, 49: 0}  # écran bleu et givre tournant : leur vue la plus pleine montre un écran éteint, ou la lettre à l’envers


def lum(a):
    v = np.asarray(a, float) / 255
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4) @ np.array([0.2126, 0.7152, 0.0722])


assert abs(float(lum((255, 0, 0))) - 0.2126 * lin(255)) < 1e-9


def vignette(m):
    im = Image.open(os.path.join(RACINE, m["rel"]))
    if m["n"] > 1:
        im.seek(VUE.get(m["a"], m["pl"]))
    im = im.convert("RGBA")
    boite = im.getchannel("A").point(lambda v: 255 * (v > 24)).getbbox() or (0, 0, *im.size)
    im = im.crop(boite).convert("RGBa")  # alpha prémultiplié : pas de liseré sombre à la réduction
    z = (COTE - 2 * MARGE) / max(im.size)
    im = im.resize([max(1, round(c * z)) for c in im.size], Image.Resampling.LANCZOS).convert("RGBA")
    a = np.asarray(im).reshape(-1, 4)
    p = lum(a[a[:, 3] > 128][:, :3])
    ecart = lambda fond: np.abs(np.log((p + 0.05) / (float(lum(fond)) + 0.05))).mean()
    b = io.BytesIO()
    im.save(b, "PNG")
    return b.getvalue(), "1" if ecart(CLAIR) >= ecart(SOMBRE) else "0"


SOL, BAS, HAUT = 0.24, 0.33, 0.90  # les images fixes sous SOL, les animées entre BAS et HAUT
TEINTES = [("Rouges", -15), ("Orangés", 14), ("Jaunes", 42), ("Verts", 70), ("Turquoises", 160), ("Bleus", 195), ("Violets", 250), ("Roses", 290)]
GRIS = len(TEINTES)


def teinte(h):
    """→ (groupe, place dans le groupe)."""
    c = [v / 255 for v in hx(h)]
    d = max(c) - min(c)
    if d < 0.13:
        return GRIS, max(c)
    r, g, b = c
    t = 60 * ((g - b) / d % 6 if max(c) == r else (b - r) / d + 2 if max(c) == g else (r - g) / d + 4)
    t -= 360 * (t >= 345)
    return max(k for k, (_, debut) in enumerate(TEINTES) if t >= debut), t


assert [teinte(h)[0] for h in ("#ff0000", "#ff0022", "#00ff00", "#0000ff", "#777777")] == [0, 0, 3, 5, GRIS]


def signe(m):
    """A-Z → 0-25, 0-9 → 26-35, ponctuation et dessins → 36."""
    c = unicodedata.normalize("NFD", m["car"]).upper()[0]
    return 36 if m["g"] == "signe" else 26 + int(c) if c.isdigit() else ord(c) - 65


def placer(mesures):
    """Altitude, profondeur et quatre rangements."""
    n, tirage = len(mesures), random.Random(2083)
    prof = [tirage.random() for _ in mesures]
    ips = [m["n"] * 1000 / m["ms"] if m["ms"] else 0 for m in mesures]
    # l'altitude est un rang : jamais un ballon plus lent au-dessus d'un plus rapide, et le ciel se remplit d'un bout à l'autre
    anime = sorted((i for i in range(n) if ips[i]), key=lambda i: (ips[i], tirage.random()))
    sol = lambda p: 0.015 + (SOL - 0.015) * (1 - p)  # le plus proche en bas
    alt = [sol(p) for p in prof]
    etages = defaultdict(list)
    for r, i in enumerate(anime):
        alt[i] = BAS + (HAUT - BAS) * (r + 0.5) / len(anime)
        etages[math.floor(ips[i] * 10 + 0.5) / 10].append(alt[i])  # même arrondi que S.cadence
    assert all(alt[a] < alt[b] for a, b in zip(anime, anime[1:])) and max(alt[i] for i in range(n) if not ips[i]) < BAS

    ent = lambda l: [round(v, 4) for v in l]
    rangs = {}

    def repere(a, b, court, long):
        return {"a": round(a, 4), "b": round(b, 4), "noms": [long, court]}

    def ranger(nom, cle, noms, jeu=0, ordre=None):
        g = defaultdict(list)
        for i, m in enumerate(mesures):
            g[cle(m)].append(i)
        x, bandes, x0 = [0] * n, [], 0.04
        for k in sorted(g):
            larg = 0.95 * (len(g[k]) + jeu) / (n + jeu * len(g))
            h = [alt[i] for i in g[k]]
            etale = min(3.4 * larg, max(0.76 * larg, len(h) * 2.2e-4 / (max(h) - min(h) + 0.02)))  # même cadence, donc même altitude : la grappe déborde de sa colonne
            for j, i in enumerate(sorted(g[k], key=ordre or alt.__getitem__)):  # nombre d'or : deux altitudes voisines ne se touchent pas
                x[i] = x0 + larg * (j + 0.5) / len(h) if ordre else min(0.985, x0 + larg / 2 + etale * (j * 0.618034 % 1 - 0.5))
            bandes.append(repere(x0, x0 + larg, *noms(k)))
            x0 += larg
        rangs[nom] = {"x": ent(x), "bandes": bandes}

    ranger("lettre", signe, lambda k: ("?!", "Ponctuation") if k == 36 else ("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[k],) * 2, 14)
    nom = lambda a: catalogue.A[f"{a + 1:02d}"]["nom"]
    ranger("alphabet", lambda m: m["a"], lambda a: (str(a + 1), f"{a + 1} · {nom(a)}"), 14)
    ranger("couleur", lambda m: teinte(m["c"][0])[0], lambda k: ([*TEINTES, ("Gris et noirs", 0)][k][0],) * 2, 135, lambda i: teinte(mesures[i]["c"][0])[1])
    bandes, pris = [], set()
    for k in range(8):  # ressemblance : l'alphabet le plus présent dans chaque huitième du ciel
        c = Counter(m["a"] for m in mesures if min(7, int(m["x"] * 8)) == k and m["a"] not in pris)
        a = c.most_common(1)[0][0]
        pris.add(a)
        bandes.append(repere(0.05 + 0.1175 * k, 0.1675 + 0.1175 * k, nom(a), nom(a)))
    rangs["ressemblance"] = {"x": ent(0.05 + 0.94 * m["x"] for m in mesures), "z": ent(m["y"] for m in mesures), "bandes": bandes,
                             "alt": ent(alt[i] if ips[i] else sol(m["y"]) for i, m in enumerate(mesures))}
    # l'échelle montre d'abord les cadences les plus fréquentes
    fr = lambda v: f"{v:g}".replace(".", ",")
    ech = [[SOL / 2, "fixes"]] + [[round(v[len(v) // 2], 4), fr(c) + (" image/s" if c < 2 else " images/s")] for c, v in sorted(etages.items(), key=lambda e: -len(e[1]))]
    return {"alt": ent(alt), "prof": ent(prof), "rangs": rangs, "etages": ech,
            "legende": f"Plus un ballon vole haut, plus son animation est rapide. Les {n - len(anime)} images fixes restent près du sol\xa0; "
                       f"les plus vives, tout en haut, changent {fr(round(max(ips), 1))}\xa0fois par seconde."}


def main():
    with open(os.path.join(ICI, "cache", "mesures.json"), encoding="utf-8") as f:
        mesures = json.load(f)
    with cf.ProcessPoolExecutor(4) as ex:
        res = list(ex.map(vignette, mesures, chunksize=32))
    cols = math.ceil(math.sqrt(len(res)))
    atlas = Image.new("RGBA", (cols * COTE, math.ceil(len(res) / cols) * COTE))
    for i, (png, _) in enumerate(res):
        v = Image.open(io.BytesIO(png))
        atlas.paste(v, (i % cols * COTE + (COTE - v.width) // 2, i // cols * COTE + (COTE - v.height) // 2))
    alpha = np.asarray(atlas.getchannel("A"))
    vides = [i for i in range(len(res)) if alpha[i // cols * COTE:, i % cols * COTE:][:COTE, :COTE].max() < 128]
    assert not vides, f"cases vides : {vides}"
    b = io.BytesIO()
    atlas.save(b, "WEBP", quality=70, alpha_quality=80, method=6)
    tons = "".join(t for _, t in res)
    d = {"n": len(res), "cols": cols, "cote": COTE, "tons": tons, **placer(mesures),
         "src": "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode("ascii")}
    js = "window.ATLAS=" + json.dumps(d, separators=(",", ":")) + ";\n"
    assert len(js) <= MAXI, f"atlas trop lourd : {len(js)} octets"
    with open(os.path.join(ICI, "atlas.js"), "w", encoding="ascii", newline="\n") as f:
        f.write(js)
    print(len(res), "vignettes,", atlas.size, "px,", round(len(js) / 1e6, 2), "Mo ;", tons.count("0"), "sur pièce sombre")
    return atlas


if __name__ == "__main__":
    main()
