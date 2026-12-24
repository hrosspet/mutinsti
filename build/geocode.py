#!/usr/bin/env python3
"""Looks up village coordinates once (OpenStreetMap Nominatim, village names only) and keeps them in places.json."""
import json, os, time, urllib.parse, urllib.request, math
# canonical name: (query, country, rough lat, rough lon)
W = {
"Belince":("Belince","sk",48.49,18.15),"Borek":("Borek, okres Karlovy Vary","cz",50.04,13.13),"Buček":("Buček, Kožlany","cz",49.95,13.5),"Bílov":("Bílov, okres Plzeň-sever","cz",49.96,13.5),
"Chelčice":("Chelčice","cz",49.13,14.18),"Chlum":("Chlum, Pavlíkov","cz",50.07,13.77),"Chlum u Štědré":("Chlum, okres Karlovy Vary","cz",50.0,13.2),
"Chotoviny":("Chotoviny","cz",49.48,14.68),"Dlouhá":("Dlouhá, okres Český Krumlov","cz",48.78,14.5),"Dolní Bělá":("Dolní Bělá","cz",49.88,13.29),"Prohoř":("Prohoř, Štědrá","cz",50.07,13.15),
"Dražeň":("Dražeň","cz",49.90,13.28),"Hadačka":("Hadačka","cz",49.96,13.45),"Hodyně":("Hodyně, Kožlany","cz",49.98,13.55),"Horní Bříza":("Horní Bříza","cz",49.84,13.36),
"Hvozd":("Hvozd, okres Rakovník","cz",50.03,13.68),"Hvozd u Manětína":("Hvozd, okres Plzeň-sever","cz",49.95,13.27),"Hvožďany":("Hvožďany","cz",49.5,13.8),"Häusles":("Žár, okres České Budějovice","cz",48.80,14.68),
"Jacovce":("Jacovce","sk",48.59,18.12),"Jistebnice":("Jistebnice","cz",49.49,14.53),"Jizerní Vtelno":("Jizerní Vtelno","cz",50.36,14.85),"Kamenné Zboží":("Kamenné Zboží","cz",50.19,14.98),
"Kaplice":("Kaplice","cz",48.74,14.50),"Kaznějov":("Kaznějov","cz",49.89,13.38),"Malé Jacovce":("Jacovce","sk",48.59,18.12),"Kochánky":("Kochánky","cz",50.28,14.78),"Kolárovice":("Kolárovice","sk",49.34,18.57),
"Komárov":("Komárov, okres Karlovy Vary","cz",50.05,13.12),"Kosmonosy":("Kosmonosy","cz",50.44,14.93),"Kostomlaty nad Labem":("Kostomlaty nad Labem","cz",50.18,14.95),"Kovanice":("Kovanice","cz",50.18,15.09),
"Košťálov":("Košťálov, okres Semily","cz",50.57,15.4),"Kralovice":("Kralovice","cz",49.98,13.49),"Kraselov":("Kraselov","cz",49.22,13.81),"Kuzmice":("Kuzmice, okres Topoľčany","sk",48.59,18.08),
"Kvášňovice":("Kvášňovice","cz",49.43,13.63),"Křepice":("Křepice, okres Strakonice","cz",49.15,14.1),"Lažany":("Defurovy Lažany","cz",49.41,13.67),"Ledce":("Ledce, okres Plzeň-sever","cz",49.84,13.3),
"Lednice":("Lednice, Kralovice","cz",49.95,13.47),"Stránov":("Stránov, Jizerní Vtelno","cz",50.37,14.87),"Litol":("Litol","cz",50.19,14.84),"Luhov":("Luhov, Toužim","cz",50.05,13.0),
"Lomany":("Lomany","cz",49.93,13.42),"Ločenice":("Ločenice","cz",48.83,14.56),"Lysá nad Labem":("Lysá nad Labem","cz",50.20,14.83),"Lány":("Lány, Kostomlaty nad Labem","cz",50.19,14.95),
"Líté":("Líté","cz",49.91,13.24),"Lazy pod Makytou":("Lazy pod Makytou","sk",49.21,18.22),"Makarov":("Makarov, Drážov","cz",49.22,13.8),"Makov":("Makov, Jistebnice","cz",49.47,14.5),
"Malinová":("Malinová, Panoší Újezd","cz",50.05,13.75),"Pořešín":("Pořešín","cz",48.78,14.51),"Malče":("Malče","cz",48.8,14.5),"Manětín":("Manětín","cz",49.99,13.23),"Mariánský Týnec":("Mariánský Týnec","cz",49.97,13.48),
"Maňovice":("Maňovice","cz",49.4,13.6),"Veľké Dvorany":("Veľké Dvorany","sk",48.52,18.13),"Nestanice":("Nestanice","cz",49.1,14.17),"Netřebice":("Netřebice, okres Český Krumlov","cz",48.78,14.45),
"Nový Dvůr":("Štědrá, okres Karlovy Vary","cz",50.06,13.12),"Nymburk":("Nymburk","cz",50.19,15.04),"Obora":("Obora, okres Plzeň-sever","cz",49.92,13.4),"Ostrá":("Ostrá, okres Nymburk","cz",50.19,14.9),
"Panoší Újezd":("Panoší Újezd","cz",50.05,13.75),"Pavlíkov":("Pavlíkov","cz",50.05,13.74),"Plasy":("Plasy","cz",49.93,13.39),"Řemešín":("Řemešín","cz",49.97,13.36),"Praha":("Praha","cz",50.08,14.43),
"Radčice":("Radčice, Vodňany","cz",49.17,14.19),"Rataje nad Sázavou":("Rataje nad Sázavou","cz",49.84,14.96),"Rousínov":("Rousínov, okres Rakovník","cz",50.0,13.6),"Rybany":("Rybany","sk",48.68,18.23),
"Skoky":("Skoky, Žlutice","cz",50.06,13.1),"Skrchleby":("Krchleby, okres Nymburk","cz",50.24,15.06),"Struhy":("Struhy","cz",50.29,14.86),"Svoříž":("Svoříž","cz",49.47,14.5),"Sytová":("Sytová","cz",50.62,15.4),
"Trhové Sviny":("Trhové Sviny","cz",48.84,14.64),"Truskovice":("Truskovice","cz",49.1,14.2),"Urmince":("Urmince","sk",48.54,18.09),
"Velešín":("Velešín","cz",48.83,14.46),"Veľké Bedzany":("Veľké Bedzany","sk",48.56,18.2),"Velký Bor":("Velký Bor, okres Klatovy","cz",49.37,13.68),"Vidrná":("Vydrná","sk",49.22,18.22),
"Vlkava":("Vlkava","cz",50.27,14.97),"Vlásenice":("Vlásenice, Jistebnice","cz",49.5,14.5),"Vodňany":("Vodňany","cz",49.15,14.18),"Volenice":("Volenice, okres Strakonice","cz",49.25,13.75),
"Výheň":("Výheň, Netřebice","cz",48.78,14.5),"Výrov":("Výrov","cz",49.96,13.48),"Všechlapy":("Všechlapy, okres Nymburk","cz",50.24,15.0),"Všetaty":("Všetaty, okres Rakovník","cz",50.0,13.65),
"Vavřín":("Kaplice","cz",48.74,14.5),"Zhoř":("Zhoř, okres Rakovník","cz",50.0,13.7),"Mostky":("Mostky, Kaplice","cz",48.7,14.55),"Šnepov":("Šnepov, Ostrá","cz",50.2,14.9),"Štichovice":("Štichovice","cz",49.96,13.3),
"Štěchovice":("Štěchovice, okres Strakonice","cz",49.25,13.8),"Štědrá":("Štědrá, okres Karlovy Vary","cz",50.06,13.12),"Žebnice":("Žebnice","cz",49.94,13.4),"Železný Brod":("Železný Brod","cz",50.64,15.25),
"Žumberk":("Žumberk, Žár","cz",48.80,14.68),"Žár":("Žár, okres České Budějovice","cz",48.8,14.7),"Česká Skalice":("Česká Skalice","cz",50.39,16.04),"Říčany":("Říčany, okres Praha-východ","cz",49.99,14.65),
"Loukov":("Loukov, Háje nad Jizerou","cz",50.6,15.4),"Bytča":("Bytča","sk",49.22,18.56),"Kysucké Nové Mesto":("Kysucké Nové Mesto","sk",49.3,18.79),
# added on 23 December 2026; villages of the same name were told apart by the parish in the records
"Bobnice":("Bobnice","cz",50.21,15.04),"Bratrouchov":("Bratrouchov, Jablonec nad Jizerou","cz",50.68,15.44),"Čelákovice":("Čelákovice","cz",50.16,14.75),"Číčenice":("Číčenice","cz",49.15,14.23),
"Hodějov":("Hodějov, okres Strakonice","cz",49.20,13.78),"Holkovice":("Holkovice, Chanovice","cz",49.40,13.70),"Horky nad Jizerou":("Horky nad Jizerou","cz",50.33,14.86),"Hudlice":("Hudlice","cz",49.96,13.97),
"Jablonec nad Jizerou":("Jablonec nad Jizerou","cz",50.70,15.43),"Kaceřov":("Kaceřov, okres Plzeň-sever","cz",49.87,13.51),"Kobylé":("Kobylé, Pšov","cz",50.07,13.18),"Kotouň":("Kotouň, Oselce","cz",49.45,13.68),
"Kožlany":("Kožlany, okres Plzeň-sever","cz",49.99,13.55),"Krnsko":("Krnsko","cz",50.37,14.86),"Křtětice":("Křtětice, Vodňany","cz",49.17,14.15),"Lašovice":("Lašovice, okres Rakovník","cz",50.05,13.78),
"Lhota u Chříče":("Lhota, Chříč","cz",49.99,13.65),"Libštát":("Libštát","cz",50.56,15.42),"Lomnička":("Lomnička, okres Plzeň-sever","cz",49.92,13.31),"Markvartice":("Markvartice, okres Český Krumlov","cz",48.82,14.43),
"Otročiněves":("Otročiněves","cz",49.98,13.96),"Paseky nad Jizerou":("Paseky nad Jizerou","cz",50.73,15.40),"Pašovice":("Pašovice, Chrášťany","cz",49.24,14.36),"Písková Lhota":("Písková Lhota, okres Mladá Boleslav","cz",50.37,14.87),
"Plánice":("Plánice, okres Klatovy","cz",49.39,13.47),"Přerov nad Labem":("Přerov nad Labem","cz",50.16,14.83),"Pšov":("Pšov, okres Karlovy Vary","cz",50.05,13.17),"Řehnice":("Řehnice, Krnsko","cz",50.39,14.85),
"Semice":("Semice, okres Nymburk","cz",50.16,14.88),"Skorkov":("Skorkov, okres Mladá Boleslav","cz",50.21,14.74),"Skřivaň":("Skřivaň, Pavlíkov","cz",50.02,13.76),"Slatina":("Slatina, okres Plzeň-sever","cz",49.98,13.63),
"Spankov":("Spankov, Líté","cz",49.91,13.23),"Strašnov":("Strašnov","cz",50.35,14.89),"Toužim":("Toužim","cz",50.06,12.98),"Třebouň":("Třebouň, Toužim","cz",50.03,13.02),"Týřovice":("Týřovice, Hřebečníky","cz",49.98,13.79),
"Újezd u Chanovic":("Újezd u Chanovic","cz",49.42,13.71),"Veleliby":("Veleliby","cz",50.21,15.03),"Vrbová Lhota":("Vrbová Lhota","cz",50.11,15.06),"Zborovy":("Zborovy, okres Klatovy","cz",49.37,13.51),
"Zbraslav u Štědré":("Zbraslav, Štědrá","cz",50.04,13.14),"Žďár u Kaplice":("Žďár, Kaplice","cz",48.76,14.50),"Žďár u Plánice":("Žďár, Nalžovské Hory","cz",49.38,13.56),
}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "places.json")
got = json.load(open(OUT)) if os.path.exists(OUT) else {}
def ask(q, cc):
    u = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({"q": q, "countrycodes": cc, "format": "json", "limit": 5})
    r = urllib.request.Request(u, headers={"User-Agent": "village-coordinate-lookup/1.0"})
    return json.load(urllib.request.urlopen(r, timeout=20))
def km(a, b, c, d): return math.hypot((a - c) * 111.2, (b - d) * 71.5)
t0 = time.time()
for n, (q, cc, la, lo) in W.items():
    if n in got or time.time() - t0 > 400: continue
    best = None
    for qq in (q, q.split(",")[0]):
        for r in ask(qq, cc):
            k = km(float(r["lat"]), float(r["lon"]), la, lo)
            if best is None or k < best[0]: best = (k, float(r["lat"]), float(r["lon"]), r["display_name"], r.get("type"))
        time.sleep(1.1)
        if best and best[0] < 25: break
    got[n] = dict(lat=round(best[1], 4), lon=round(best[2], 4), found=best[3], km_from_guess=round(best[0])) if best else None
    json.dump(got, open(OUT, "w"), ensure_ascii=False, indent=1)
print(len(got), "of", len(W)); print([n for n in W if n not in got][:3])
for n, g in got.items():
    if not g or g["km_from_guess"] > 14: print("CHECK", n, g)
