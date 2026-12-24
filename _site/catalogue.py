"""Catalogue des 60 alphabets : nom français, et lettre de chaque image dans l'ordre des fichiers.

Les fichiers ne sont pas rangés par ordre alphabétique : chaque lettre a été lue à l'œil sur des planches-contacts.
Le contrôle, en bas, vérifie que chaque dossier donne un alphabet complet, sans lettre en double.
Une série = un mot par image, séparés par des espaces. « _ » = pancarte vide.
`+` devant une lettre : la version décorée quand un dossier contient deux alphabets.
"""

A = {}


def alphabet(num, nom, texte, serie):
    A[num] = {"nom": nom, "texte": texte, "serie": serie.split()}


alphabet("01", "Patchwork", "Des lettres cousues en carrés de tissu multicolores", "W V Y K L C Q T M A Z H G N O X D S I F B P R E U J")
alphabet("02", "Bouton de rose", "Des minuscules bordées de rose, une fleur posée sur chacune", "m v t h x q s w i o d r l c j p b z n y a f e k g u")
alphabet("03", "Acrobates arc-en-ciel", "Une pyramide d’acrobates aux couleurs de l’arc-en-ciel porte chaque lettre", "L G M S C E H X P Y F I T O N A W U R K B J Q Z D V")
alphabet("04", "Lutins", "De petits lutins grimpent sur les lettres rouges ; les chiffres ont chacun leur clown", "G R E X Z B T Q 5 M I J 2 O N 8 4 P D 1 U W 0 V 3 F S A Y K L 9 7 C H 6")
alphabet("05", "Fée des couronnes", "Une fée assise dans sa couronne de lierre, la lettre d’or à ses pieds", "U J C Y Q Z H F M W P S D A G K V X B N T I L E O R")
alphabet("06", "Or brossé", "Des minuscules et des chiffres taillés dans l’or brossé", "r 4 c k 9 x 8 3 s 6 l n e 1 g b 2 z u t j 5 o a w p 0 i y 7 q m f h v d")
alphabet("07", "Peintre à la bombe", "Un garçon roux peint chaque signe en rose, à la bombe", "? T H R C S U 9 0 I P E . Q V Y N W K X G J 2 A O 5 B 4 D 6 Z L 8 3 ! F M 1 7")
alphabet("08", "Écran bleu", "La lettre s’allume en jaune sur un écran d’ordinateur", "U C E K T V Q F O I M X J Z H G B S W Y R N A L P D")
alphabet("09", "Maisonnettes", "De minuscules maisons en pixels, avec un cœur au fronton", "O Q I ? V _ ! Y P M ÉCRITEAU C A . T ♥rose W Z - ♥brun G UP! N L E X K S D ♥vert U J H B R F NEW")
alphabet("10", "Plein ciel", "Des lettres épaisses découpées dans un ciel bleu", "K T R S Q B E H L D P I F G U J Y M N W V C A Z O X")
alphabet("11", "Bannière étoilée", "Le drapeau américain, tout en paillettes", "Z D G H B F P O E L W N V R U K Q I X C M A Y S T J")
alphabet("12", "Ourson aux marguerites", "Un ourson apporte un bouquet de marguerites", "Z C O P I R X K W U L J T B V D S H Y N A G F E M Q")
alphabet("13", "Baudruche turquoise", "Des lettres gonflées, turquoise cerclé de bleu", "N T F B C S X L A W M Y Z E D G H Q U J I R P O K V")
alphabet("14", "Guerrière lunaire", "Une héroïne de manga lance la lettre d’un geste", "6 0 P W D V H B S L Q 8 U 1 O 3 Z F C J A ? G 9 7 M 4 K 2 N T E Y X ! R . I 5")
alphabet("15", "Pomme d’amour", "Une pomme rouge couverte de paillettes", "J A T S I F L W C B N V U P Z M G R E H Q Y K O X D")
alphabet("16", "Aquarium", "Des bulles de verre où nagent poissons, sirènes et grenouilles", "Z H R A X S G C Q Y I V M L J E U O D N P F B K T W")
alphabet("17", "Bulles nacrées", "Un petit poisson traverse chaque lettre de nacre", "K I F E L H S N A X V P U Z D Y C M T O G J W B R Q")
alphabet("18", "Araignée au chapeau", "Une araignée en chaussons salue de son haut-de-forme", "U I Z V W A P B Q E J C N L M G H X D F S Y O R K T")
alphabet("19", "Chrome", "Des lettres de métal poli, avec leur ombre", "Y J F G N P L C B R A W T X O D K E V Q M U S Z H I")
alphabet("20", "Papier d’argent", "Des lettres froissées dans une feuille d’argent", "A J K C Z R H G P E U X O T M N I L V B Y F D Q S W")
alphabet("21", "Pelage de tigre", "Des capitales noires tigrées de fauve", "S J B P T K I V A R D L Z H C E O N M F Y G U Q W X")
alphabet("22", "Trait d’encre", "Des capitales gravées au trait, presque transparentes", "N J S F B W V Q R T Y U I A P O X L D H G C Z K E M")
alphabet("23", "Ruban et rose", "Des lettres de ruban à moitié pailletées, une rose sur les majuscules", "d J Q V G k U E Z c a A r t Y z W b s ñ L g Ñ C O v e F o D K M p N u P f R X l y B j w I m T x i h H S q n")
alphabet("24", "Sucre d’orge", "Des bâtons rouges et blancs qui scintillent", "G N W Q H B S R X P Y F D M U A L C Z V O T J E K I")
alphabet("25", "Petite sirène", "Des lettres d’écume, seules ou accompagnées d’une sirène rousse", "K +M +A R +E +D L +T P I +O Z +V E D W +W +P B +B +Y F +K V C +N S +X A +G +R Y X +H +L +Q T +U U N +J O +F H +C G J +Z M +I Q +S")
alphabet("26", "Chats de Noël", "Deux chats sous les chaussettes rouges, un flocon sur la lettre", "F U P T Q I S N L Y C O R W M K G E Z A D V J H B X")
alphabet("27", "Ânon", "Un petit âne brun trotte à côté de la lettre", "P K G C U T S Y I B L M H E D Z N W V A F O Q J X R")
alphabet("28", "Boule de Noël", "Une boule rouge, un nœud doré et une lettre de houx", "R T H S D J K W L B O G E X P F U Y Z I Q V N M C A")
alphabet("29", "Rouge à lèvres", "Des lettres rebondies, rouge verni", "T A G Y M P Q B Z K L S I U W C V E O X F R H D J N")
alphabet("30", "Balançoire", "La lettre bleue se balance sous son portique rouge", "G A M P N T D J B O V L I S W F Q C X H U R Y Z E K")
alphabet("31", "Ballerine", "Une danseuse tourne au-dessus de la lettre", "X H B E S A N P Y W U F T I Q D J G M Z O L V R C K")
alphabet("32", "Petit rat", "Une fillette en tutu lance la jambe ; lettres et chiffres rayés de rose", "6 B E N 8 T 0 A V M 5 Z J 3 1 9 W H Q X 4 F S U 7 L K G P O R I 2 Y C D")
alphabet("33", "Éventail", "Un éventail prune, des plumes blanches, une lettre moirée", "N M T H K 4 6 B P G 3 O 1 J Z 0 9 C V U Y W X I S 7 8 Q A 2 F 5 R L D E")
alphabet("34", "Faon", "Un faon couché regarde la lettre qu’apporte un oiseau", "P C Z O M I H S E V Y K T U Q B F J X N A W G L R D")
alphabet("35", "Bébé au tournesol", "Un bébé en couche tient une grande fleur jaune", "O T Z I C K D M R S F G N U W J P X Q A Y L H V E B")
alphabet("36", "Banane", "Une banane à moitié pelée prend la pose", "X H M R W J O T G K E F Z D A L U V P C Q Y I S B N")
alphabet("37", "Pirates", "Un bateau pirate escorte les majuscules ; les minuscules naviguent seules", "r E L c p g l Y R U b q W J i m y o k P D G F j d I Z u Q e H f h T n s B v A K O M z x C a w t N S X")
alphabet("38", "Trois hommes au baquet", "Trois joyeux marins dans un baquet ; lettres en toile de jean", "e R D h b L P W Q v T i O t w E c g M Z m s I Y d B V z o H J q a N S C U x p n j K f u A k X y r l G F")
alphabet("39", "Chauve-souris", "Une chauve-souris agrippe la lettre rouge sang", "Q M O E Z S J N Y H B C L I P V W F U T A K X R D G")
alphabet("40", "Belle", "Une princesse en robe d’or près des majuscules calligraphiées ; les minuscules sont seules", "n G a o H z u v s m T C l L B b I h w D k j y Y A X g S q Z Q R J W t r c V f d K F E N U e M p i x P O")
alphabet("41", "Fer à cheval", "Un porte-bonheur autour de chaque lettre", "U H E Y I W J R M L K Q F T N X S D G A V Z B O C P")
alphabet("42", "Ours brun", "Un ours en peluche porte la lettre dans ses bras", "K H F W L X J O P V S M U E Y R T I C N Z D G Q A B")
alphabet("43", "Or et diamant", "Des capitales d’or, un cœur de diamant en pendentif", "P B M L A E T Z W Y H S K Q D C I V J U O X G R N F")
alphabet("44", "Biscuits", "Des sablés décorés de sucre, de noix et de bonbons", "E J U Z D K I X C V F Y A B S T N M W R O Q L G H P")
alphabet("45", "Gravure florale", "Des capitales noires fleuries, comme dans un vieux livre", "J U G P L B W Y S K X E F D M H I T Q R V Z C N O A")
alphabet("46", "Entrelacs celtes", "Des lettres de manuscrit, nouées d’entrelacs", "Y M P G O N T R V Q D L I X U F B A C W J S E K H Z")
alphabet("47", "Chat noir", "Un chat noir couché ; la lettre s’élève au-dessus de lui", "J V C M Z I K B F W H O Y T R P N L E U A X D Q S G")
alphabet("48", "Chat au loup", "Un chat noir tient un loup de carnaval devant ses yeux", "G K L V X O D J Z S N F M Y Q H T U R P A I W C B E")
alphabet("49", "Opale", "Des lettres de pierre pâle, semées de reflets", "Z p B g X N o K h R H u G O Q L D J A F V y f I v s C M w n b e Y d l q U E W x T c P j a r k z t m S i")
alphabet("50", "Givre tournant", "Des lettres de glace qui tournent sur elles-mêmes", "W F J C G L H S D B V Y P R T A X M Q K N Z O I U E")
alphabet("51", "Rondelles", "Des formes bleues percées de ronds", "L A I R Z Y X V H G M N J Q T D C B K W O S P U E F")
alphabet("52", "Fleurdelisé", "Le drapeau du Québec flotte dans chaque signe", "W 7 3 A Y 0 D R X 2 Z C L U F J G V 5 9 M 4 H 6 I P N B Q 8 T K E 1 O S")
alphabet("53", "Nuages", "Le ciel défile à l’intérieur des lettres et des chiffres", "L M 2 S C N A T G Y Q D I 1 5 P 0 X J 9 R 7 6 W O 4 K V E H B F 3 Z 8 U")
alphabet("54", "Terre cuite", "Des lettres modelées dans l’argile", "H Q M C W B S A D X R J F I Y K V O G T E Z L U P N")
alphabet("55", "Oiseau mauve", "Un oiseau sur sa branche, la lettre bleue contre lui", "J Z S D W C F Q O V & U L E X T M Y I N G K R A P B H")
alphabet("56", "Petit bleu", "Des minuscules bleues, à l’échelle d’un mot doux", "o x d p z f q r j c h l m a v @ ? k i ! n g s t y b w u e")
alphabet("57", "Damier de glace", "Un damier bleu et blanc qui scintille", "a h g q j w d i u c v b o t y p s n x e m z f l k r")
alphabet("58", "Cube tournant", "Un cube d’enfant tourne et montre sa lettre sur chaque face", "N K C L Y M D G U H Q I E A F Z P O X V R T B W S J")
alphabet("59", "Cube de bois", "Un cube de bois au cadre peint", "Y Z A U W T N J I K V R C F X P L B Q S H E M G D O")
alphabet("60", "Cube de couleurs", "Des cubes vus de haut, lettres et chiffres sur trois faces", "B 0 W Z 8 Q 6 5 J A 7 Y X 9 2 1 V K 4 3 C D E F G H I L M N O P R S T U")

SIGNES = {"?": "point d’interrogation", "!": "point d’exclamation", ".": "point", "-": "tiret", "&": "esperluette", "@": "arobase", "_": "pancarte vide",
          "♥rose": "cœur rose", "♥brun": "cœur brun", "♥vert": "cœur vert", "UP!": "panneau « UP! »", "NEW": "panneau « NEW »", "ÉCRITEAU": "écriteau A"}
# lettres absentes du dossier d'origine (constat, pas un oubli de lecture)
MANQUES = {"37": "V"}


def genre(car):
    """maj, min, chiffre ou signe."""
    c = car.lstrip("+") if len(car) > 1 else car
    return "signe" if c in SIGNES else "chiffre" if c.isdigit() else "maj" if c.isupper() else "min"


def lire(num, car):
    """→ (signe affiché, titre) : « A », « a minuscule », « 7 », « cœur vert ». Une pancarte de plusieurs lettres (« NEW ») a pour signe « ★ » : elle ne compte dans aucune lettre."""
    c, orne = (car[1:], True) if len(car) > 1 and car[0] == "+" else (car, False)
    g, deux = genre(c), len({genre(x) for x in A[num]["serie"]} & {"maj", "min"}) == 2
    t = SIGNES[c] if g == "signe" else c + (" minuscule" if g == "min" and deux else "")
    return ("★" if len(c) > 1 and c[0] != "♥" and g == "signe" else c[0] if g == "signe" else c), t + (" à la sirène" if orne else "")


def controle():
    abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    for num, a in A.items():
        s, n = a["serie"], {}
        assert len(set(s)) == len(s), (num, sorted(x for x in s if s.count(x) > 1))
        maj = {x for x in s if genre(x) == "maj" and x[0] != "+" and x != "Ñ"}
        mi = {x for x in s if genre(x) == "min" and x != "ñ"}
        orne = {x[1:] for x in s if x[0] == "+" and len(x) > 1}
        chif = {x for x in s if genre(x) == "chiffre"}
        assert maj or mi, num
        if maj:
            assert maj == set(abc) - set(MANQUES.get(num, "")), (num, sorted(set(abc) ^ maj))
        if mi:
            assert mi == set(abc.lower()), (num, sorted(set(abc.lower()) ^ mi))
        assert not orne or orne == set(abc), num
        assert not chif or chif == set("0123456789"), (num, sorted(chif))
    assert len(A) == 60 and sum(len(a["serie"]) for a in A.values()) == 1828


if __name__ == "__main__":
    import os
    controle()
    ici = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "Alphabet_Animer")
    for num, a in A.items():
        assert len(os.listdir(os.path.join(ici, num))) == len(a["serie"]), num
    print("catalogue : 60 alphabets, 1828 images, chaque série complète")
