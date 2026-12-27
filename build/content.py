# -*- coding: utf-8 -*-
"""All texts of the Mutinský site. Czech only. {n…} are filled in by build_site.py from the data, so they stay right when the tree grows.
No names of living people may stand here: they come only from living.json."""
import re

# (graph key of the person, year the plate stands at, title, text)
STORIES = [
("MU_FRANTISEK_1914", 1920, "Ze tří dětí zůstal jeden",
 "V únoru 1920 přišla rodina Mutinských v Lysé nad Labem během čtyř dnů o dvě děti: roční Zdenka zemřela na zápal plic a tříletý Karel na španělskou chřipku. Jejich bratrovi Františkovi bylo pět. Přežil a je to náš předek."),
("FH_VACLAV_HLAVAC", 1885, "Dragoun na statku",
 "Václav Hlaváč byl záložník 14. pluku dragounů. V únoru 1885 se oženil s Marií Šebelíkovou a stal se sedlákem na statku jejího otce ve Štěchovicích. Ten se tam v roce 1850 přiženil taky, vzal si Barboru Masopustovou. Statek tak dvakrát po sobě přešel na dceru a za pětatřicet let měl tři příjmení."),
("FR_KATERINA_ZEMANOVA", 1859, "Zeman neboli Domina",
 "Zemanovi hospodařili v Nestanicích na statku č. 1 skoro sto padesát let a lidé jim říkali Domina, nejspíš podle statku. Tomáš Zeman je tak zapsaný v roce 1769 a ještě v roce 1859 dostala obě jména holčička, která se tam narodila. Byla to sestra naší Kateřiny. Při Tomášově svatbě zapomněl farář napsat jméno nevěsty a pak ho připsal na okraj: Johanna."),
("LK_JAN_SPICAR", 1848, "Dva vojáci, jeden svatební den",
 "František a Jan Špicarovi byli oba vojáci. 20. února 1848, ve 39 a 33 letech, se oba oženili ve stejné farnosti a ve stejný den. Janově dceři Anně bylo už sedm let a teprve teď k jejímu křtu připsali jméno otce."),
("FB_JAN", 1835, "Bobrovi a jejich chalupa",
 "Bobrovi byli dlouho podruzi, to znamená, že bydleli u cizích. Když se Janu Bobrovi v roce 1835 narodil ve Výhni č. 2 syn Josef, farář napsal ještě podruh. Později je Jan zapsaný jako chalupník. Jeho vnuk, taky Josef, byl zedník. V tom domě se narodil a v roce 1952 v něm i zemřel, bylo mu jednaosmdesát."),
("FS_JOSEF_MASOPUST", 1828, "Masopust si bere Masopustovou",
 "V roce 1828 se v Kraselově oženil Josef Masopust s Annou Masopustovou. Jemu bylo osmnáct, jí osmnáct nebo devatenáct, a tak museli dát svolení oba otcové. Oba se podepsali třemi křížky."),
("FS_JAN_SVAGR", 1827, "Sirotčí peníze",
 "Janu Švagrovi zemřel otec dřív, než Jan dospěl, a dědictví mu schovával úřad. V červenci 1828 si Jan řekl faráři o křestní list, aby si peníze mohl vyzvednout. Farář důvod připsal ke křtu a dá se tam přečíst dodnes."),
("RB_ANNA_VOHLA", 1820, "Sedmnáct let a jeden den",
 "Anna Vohla se narodila ve vsi Třebouň a farář nechal místo pro jméno otce prázdné. V devíti letech jí zemřela matka. 27. listopadu 1813 jí bylo deset a ten den zemřela i babička. 28. listopadu 1820 se vdala za Josepha Scharfa. Den předtím jí bylo sedmnáct."),
("MU_JAN_1794", 1814, "Bratr a sestra, sestra a bratr",
 "1. listopadu 1814 měli Mutinští z Hvozdu dvě svatby najednou. Jan si vzal Rozálii Hamouzovou a jeho sestra Veronika si vzala Rozáliina bratra Jana Hamouze. Jan s Rozálií potom hospodařili na statku č. 9 a my jsme jejich potomci."),
("SB_KAREL_VIBLINGER", 1803, "Nejdřív nikdo, potom kovář",
 "Když se v září 1803 narodil Matěj Viblinger, nebyli jeho rodiče oddaní. Farář napsal, že k otcovství se nehlásí nikdo. Pak slovo „nikdo“ škrtl a připsal Karla Viblingera, kováře ze Žáru. Za pět týdnů byla svatba. Z Matěje byl později taky kovář."),
("FG_KATERINA_GILKOVA", 1790, "Vdova, která si nechala statek",
 "Pavel Gilek z Výhně zemřel v květnu 1790 na souchotiny. Jeho vdově Kateřině bylo čtyřicet a měla doma děti. Když se v říjnu znovu vdávala, matrika ji zapsala jako selku a nový muž se přistěhoval na její statek. O rok později se její dcera Marie vdala za sousedova syna Floriána. Z nich pocházíme."),
("KC_JAN_PESIK_SR", 1782, "Evangelíci s povolením",
 "Pešíkovi a Němečkovi patřili k reformované církvi a u Ježků k ní patřili muži. To bylo v Čechách zakázané až do roku 1781, kdy ji povolil císař Josef II. Čeští faráři už žádní nebyli, a tak naši rodinu oddávali a křtili kazatelé z Uher."),
("KC_VACLAV_ZANTOVSKY", 1774, "Rychtářův dům",
 "V roce 1772, po dvou letech hladu, zemřeli v domě rychtáře v Jizerním Vtelně od března do června čtyři lidé: dvě malé děti, jejich babička a sám rychtář Jan Žantovský, kterému bylo podle matriky 73. Za rok se tam narodil chlapec. Dostal jméno Václav po mrtvém bratrovi a je to náš předek."),
("LS_JIRI_VINKLAR", 1772, "Třicet dní po pohřbu",
 "Ve farnosti Libštát umíralo v běžném roce kolem padesáti lidí. V roce 1772, v době hladu, jich farář napočítal 562. V červenci pohřbil sedlák Jiří Vinklář během jednoho týdne ženu Alžbětu, třináctiletého chlapce ze svého domu a malého syna. Třicet dní po pohřbu ženy se oženil s Annou Křížovou, které bylo sedmnáct. Jejich první dcera je naše předkyně."),
("RB_JAN_PAVEL_1730", 1761, "Vepřík pro opata",
 "V roce 1761 koupil Jan Pavel Rabas od plaského kláštera mlýn Mozolín. Stál 350 zlatých a Jan ho splácel jedenáct let. Ve smlouvě se zavázal, že klášteru každý rok vykrmí jednoho vepříka. Klášter mu zase každý rok dával fůru habrového dřeva na zuby mlýnských kol. Mlýnské kameny si musel koupit na panské hoře u Potvorova."),
("SB_MATEJ_VIBLINGER_1737", 1760, "Výborný kovář",
 "Matěj Viblinger byl pokřtěn v roce 1737 jako syn kováře. Po letech se farář k zápisu vrátil a připsal, že se z chlapce stal výborný podkovář. Také prodával pivo."),
("SB_ROZINA_BENDOVA", 1757, "Nevěsta ve čtrnácti",
 "Rozina Bendová z Ločenic byla pokřtěná v březnu 1743. V listopadu 1757 se vdala za Lukáše Šachtu a bylo jí čtrnáct. Proč tak brzy, matrika nepíše. Její otec už nežil a na statku asi chyběl hospodář. Lukáš se tam přistěhoval a lidé mu začali říkat Benda."),
("SB_MATEJ_PIBERKA", 1744, "Tři zlaté svatby",
 "V neděli 9. února 1744 slavily ve velešínském kostele zlatou svatbu tři páry najednou. Dva z nich se brali ve stejný den, 9. listopadu 1692. Do kostela šli v průvodu s hudbou a farář zapsal, že se tam lidé skoro nevešli. Třetí nevěsta, Dorota, byla teta našeho předka Matěje Piberky."),
("SC_ROZINA_KAMARYTOVA", 1737, "Dívka ze mlýna",
 "Rozina Šeberová byla dcera měšťana z Kaplice, ale od dětství žila ve velešínském mlýně. Napsal to farář, který ji v únoru 1737 oddával s Pavlem Kamarýtem. Proč vyrůstala tam, nenapsal. Zemřela nejpozději v roce 1745. Její syn František si potom vzal pravnučku mlynáře z Velešína."),
("MS_KAREL_RABAS", 1731, "Bratr, kterého nešlo mít doma",
 "V roce 1729 převzal Dolní mlýn u Bučku Jiřík Rabas. V pozemkové knize stojí, že svého bratra Václava „u sebe trpěti nemůže“. Musel mu proto do smrti platit šedesát grošů ročně, aby bydlel jinde. Naším předkem je Václav. Jeho syn Karel byl později mlynářem na Správce u Chříče."),
("RB_ROZINA_HLUSIKOVA", 1728, "Rozina předává mlýn",
 "3. května 1728 řekla Rozina Rabasová úředníkům v Plasích, že je už moc stará na to, aby vedla Spálený mlýn. Dala ho nejmladšímu synovi Adamovi a s ním dva voly, tři krávy, dvě telata a dvě prasata. Pro sebe nechtěla žádné peníze. Písař zapsal, že jí má Adam prokazovat všechno dobré a dávat jí jídlo a šaty. Žila ještě tři roky."),
("RB_MAGDALENA_KONDELOVA", 1722, "Stavitel v rodině",
 "Mlynářka Magdalena měla bratra, který stavěl klášter. Matěj Ondřej Kondel, po rodinném gruntu zvaný také Kučera, byl sedlákův syn z Kaznějova. V roce 1718 ho farář nazývá zednickým mistrem a o osm let později architektem. Pro klášter v Plasích stavěl mnoho let."),
("RB_JAKUB_VODRAZKA", 1718, "Soupis všech lidí",
 "V roce 1718 dal pán na Manětíně sepsat úplně každého člověka ve svých vesnicích, i nemluvňata. Písaři zapisovali také, kde kdo je: koho vzali na vojnu, kdo chodí žebrat a kdo utekl. Ve mlýně ve Spankově našli tříletého Jakuba Vodrážku. Je to náš předek."),
("RB_JAN_1675", 1706, "Dvojčata Adam a Eva",
 "V červnu 1710 se v Pobudově mlýně narodila dvojčata, chlapec a holčička. Mlynář Jan a jeho žena Judita je dali pokřtít Adam a Eva."),
("KD_JIRIK_JARES", 1688, "Svatba 29. února",
 "Jiřík Jareš a Magdalena Baštářová ze Semic měli svatbu 29. února 1688. O dva týdny dřív se vzal jiný pár ze stejné vsi, Jakub Kašička a Dorota Čepičková. Oběma nevěstám bylo osmnáct. V roce 1716 se syn prvního páru oženil s dcerou druhého."),
("RB_JAKUB_1634", 1672, "Jeden muž, tři jména",
 "Na svatbě v roce 1671 je to Jakub Rabas. Při křtu v roce 1673 Feyffar. V roce 1675 jen „mlynář ze Spáleného mlýna“ a na pohřbu v roce 1714 Rabbas. Lidem se často říkalo podle mlýna nebo statku, kde žili."),
("MS_JAN_RABAS_DOLNI", 1665, "Dva bratři, dva mlýny",
 "Mlynář Matouš Fejfar měl syny Jana a Jakuba. Jan mlel v Dolním mlýně pod Bučkem. Jakub koupil v roce 1665 Spálený mlýn nad Bučkem, za 45 kop grošů a dva strychy žitné mouky. O devět generací později se dva jejich potomci vzali. Jsou to bratranec a sestřenice z devátého kolena a přišlo se na to až v matrikách."),
("RB_VAVRINEC_KABAT", 1660, "Místo u stolu",
 "Když si bratři Kabátové z Horní Břízy v roce 1676 dělili statek, dali podíl i postiženému bratru Bartovi a slepé neteři Kateřině. Jejich matka Eva si měla nechat krávu a tele a do smrti jíst s nimi u stolu."),
("MR_JAKUB_RUZICKA", 1655, "Starosta Malinové",
 "Jakub Růžička byl v roce 1657 rychtářem ve vsi Malinová. Ve velké matrice v Rakovníku jsou křty sedmi jeho dětí. Další dítě, Anna, je naše předkyně a její křest se zatím nenašel."),
("RB_MATOUS_1609", 1634, "Klášterní mlynář",
 "Kolem roku 1650 byl Matouš Pfeyfar mlynářem v Plasích, nejspíš přímo v klášterním mlýně. Soupis z roku 1651 ho uvádí hned vedle opatových lidí: kuchařů, pekařů, varhaníka a sládka."),
("RB_ZUZANA_1611", 1626, "Eva na svátek Adama a Evy",
 "Na Štědrý den roku 1651 pokřtili v Kralovicích holčičku ze mlýna pod Bučkem. Ten den mají svátek Adam a Eva a ona dostala jméno Eva. Je to jeden z prvních pěti křtů v nejstarší kralovické matrice. Otce zapsal farář jako Matěje, ale mlynář se jmenoval Matouš. Eva tedy byla nejspíš dcera našeho Matouše a jeho ženy Zuzany."),
("RW_STEPAN_KRISTAL", 1642, "Markéta a vojáci",
 "Za třicetileté války odešla Markéta Křístalová z Obory z domova. Když si bratři v roce 1642 dělili statek, písař zapsal, že šla mezi vojáky z vlastní vůle, a tak o svůj podíl přišla. Víc o ní nevíme. Její bratr Štěpán na statku zůstal a my jsme nejspíš jeho potomci."),
("RB_HAVEL", 1600, "Tři bratři a jeden mlýn",
 "V roce 1610 se tři bratři dohodli o mlýně, který zdědili. Havel si ho nechal a matce a bratrům vyplácel po 45 kopách grošů, dohromady deset kop ročně. Pozemková kniha zapisuje splátky až do roku 1623. Jejich ovdovělá matka si vzala Řehoře Rabase a jeho jméno zůstalo mlýnu a potom i rodině."),
("RB_VAVRINEC", 1552, "Nejhlubší kořeny",
 "Úplně dole stojí tři muži. Brykcí Brejcha měl statek v Lomničce už před rokem 1564. Jíra Matějovec je zapsaný v Horní Bříze v roce 1571. Vávra Pfeyfar postavil Dolní mlýn u Bučku, nejspíš v roce 1587. Všichni se narodili nejspíš před rokem 1560. Poslední vazby k nim jsou pravděpodobné, ne dokázané, a kdo byli jejich rodiče, nevíme."),
]

TRADES = {  # key: (one, 2-4, many)
 "farmer": ("sedlák", "sedláci", "sedláků"),
 "labourer": ("nádeník", "nádeníci", "nádeníků"),
 "lodger": ("podruh", "podruzi", "podruhů"),
 "cottager": ("chalupník", "chalupníci", "chalupníků"),
 "miller": ("mlynář", "mlynáři", "mlynářů"),
 "mason": ("zedník", "zedníci", "zedníků"),
 "smith": ("kovář", "kováři", "kovářů"),
 "headman": ("rychtář", "rychtáři", "rychtářů"),
 "burgher": ("měšťan", "měšťané", "měšťanů"),
 "cooper": ("bednář", "bednáři", "bednářů"),
 "steward": ("šafář", "šafáři", "šafářů"),
 "shepherd": ("ovčák", "ovčáci", "ovčáků"),
 "carpenter": ("tesař", "tesaři", "tesařů"),
 "baker": ("pekař", "pekaři", "pekařů"),
 "weaver": ("tkadlec", "tkalci", "tkalců"),
 "innkeeper": ("hospodský", "hospodští", "hospodských"),
 "hostess": ("hospodská", "hospodské", "hospodských"),
 "railwayman": ("železničář", "železničáři", "železničářů"),
 "gardener": ("zahradník", "zahradníci", "zahradníků"),
 "brickmaker": ("cihlář", "cihláři", "cihlářů"),
 "soldier": ("voják", "vojáci", "vojáků"),
 "tailor": ("krejčí", "krejčí", "krejčích"),
 "wheelwright": ("kolář", "koláři", "kolářů"),
 "shoemaker": ("švec", "ševci", "ševců"),
 "tinsmith": ("klempíř", "klempíři", "klempířů"),
 "butcher": ("řezník", "řezníci", "řezníků"),
 "forester": ("hajný", "hajní", "hajných"),
 "schoolmaster": ("kantor", "kantoři", "kantorů"),
 "glazier": ("sklenář", "sklenáři", "sklenářů"),
 "fitter": ("strojní zámečník", "strojní zámečníci", "strojních zámečníků"),
 "upholsterer": ("čalouník", "čalouníci", "čalouníků"),
 "varnisher": ("lakýrník", "lakýrníci", "lakýrníků"),
}

HEADS = [  # the Mutinský line, youngest first: name, years, text. Checked against hrosso_graf; years of death of Jan I., Matěj and František II. are from online trees, that of František I. from his death certificate
 ("František II.", "1914–1984", "Narozen v Lysé nad Labem. Jediný ze tří dětí, který přežil únor 1920."),
 ("František I.", "1888–1958", "Syn kováře z Hvozdu, strojní zámečník v továrně v Lysé nad Labem. V roce 1913 si tam vzal Antonii Strnadovou, dceru tesaře."),
 ("Celestýn", "narozen 1851", "Kovář ve Hvozdu č. 27, první řemeslník mezi Mutinskými, o kterém víme. Jeho žena Paulina byla dcera cihláře ze Zhoře. Kdy zemřel, nevíme."),
 ("Jan II.", "narozen 1828", "Sedlák ve Hvozdu č. 9. V roce 1848 se oženil s Barborou Truxovou. Oběma bylo dvacet, a tak museli oba otcové do matriky napsat, že souhlasí."),
 ("Jan I.", "1794–1856", "Sedlák ve Hvozdu č. 9. V den jeho svatby se jeho sestra vdala za bratra nevěsty."),
 ("Matěj", "1752–1825", "Sedlák ve Hvozdu č. 9. To číslo domu je poprvé zapsané u jeho svatby v roce 1774."),
 ("Martin", "1715–1783", "Narozen a zemřel ve Hvozdu. Při pohřbu mu farář napsal sedmdesát let, ale bylo mu šedesát sedm."),
 ("Ondřej", "1684–1741", "Pokřtěn v Panoším Újezdě, kmotrem mu byl kněz Ondřej. V roce 1706 se oženil ve Hvozdu a Mutinští tam pak žili dvě stě let."),
 ("Jiří", "asi 1656–1712", "Soused, tedy hospodář, v Panoším Újezdě. V roce 1681 si vzal Annu Růžičkovou, dceru rychtáře z Malinové. Nejstarší Mutinský, kterého známe z matriky."),
]

RABAS = [  # the Rabas line, youngest first, like HEADS. Registers F98 and land books F102 up to Matouš; Matouš son of Havel is not proven (I72). From online trees: František 1813 and 1900, his eleven children, Antonín II. 1842, the guild in 1729, Matouš 1667. The fire of 1904: Jitka's table of the mills (F147)
 ("Anna", "1902–1986", "Narozena v Dolním zámeckém mlýně pod Prohoří u Žlutic. V roce 1927 se vdala za Josefa Hájka."),
 ("Karel", "1854–1923", "Nájemce Dolního zámeckého mlýna. Podle rodinných záznamů mlýn v roce 1904 vyhořel."),
 ("František", "1813–1900", "Mlynářský mistr v Horním zámeckém mlýně u Prohoře. S Terezií Scharfovou měli jedenáct dětí."),
 ("Antonín II.", "1766–1842", "Narozen v Mozolíně na Kralovicku. V roce 1800 se oženil v Komárově u Prohoře a mlel v Horním zámeckém mlýně."),
 ("Jan Pavel", "narozen 1730", "V roce 1761 koupil mlýn Mozolín od plaského kláštera. Pro syna Jana pak získal ještě Podhrázský mlýn u Mladotic."),
 ("Antonín I.", "1707–1758", "Mlynář v Mozolíně. V roce 1729 si vzal vdovu Magdalenu, rozenou Kondelovou. Podle internetového rodokmenu ho v témže roce přijal cech v Kralovicích za mistra."),
 ("Jan", "1675–1761", "Mlynář v Pobudově mlýně pod Řemešínem. Zemřel v osmdesáti šesti letech, farář mu jich napsal skoro devadesát devět."),
 ("Jakub", "asi 1634–1714", "V roce 1665 koupil Spálený mlýn nad Bučkem. V matrikách je jednou Rabas a jednou Fejfar."),
 ("Matouš", "asi 1609–1667", "Mlynář v Plasích, potom v Dolním mlýně pod Bučkem. Jeho synové Jan a Jakub jsou oba naši předkové."),
 ("Havel", "v zápisech 1609–1631", "V roce 1610 převzal Dolní mlýn po otci Vávrovi a vyplácel matku a bratry. Že byl Matouš jeho syn, je pravděpodobné, ale zápis o tom nemáme."),
 ("Vávra Pfeyfar", "zemřel nejpozději 1609", "Nejspíš v roce 1587 postavil Dolní mlýn pod Bučkem. Měl dvě kola. Starší předky v této linii neznáme."),
]

# one family, two names: people were called after the farm or the mill they lived on. Every pair stands in the registers or land books; what is only our reading is said in the text
# (name before, name after, where, year or years, one or two sentences)
NAMES = [
 ("Fejfar", "Rabas", "Dolní mlýn pod Bučkem", "od roku 1609", "Ovdovělá mlynářka Regina se znovu vdala za mlynáře Řehoře Rabase. Jejím dětem a vnukům se pak říkalo Rabas, nejspíš po něm. Faráři psali ještě v roce 1679 jednou Rabas a podruhé Fejfar."),
 ("Rabas", "Pobuda", "Pobudův mlýn pod Řemešínem", "1701–1761", "Jan Rabas si vzal Juditu, vdovu po mlynáři Pobudovi, a za šest let je zapsaný jako Jan Pobuda. Při pohřbu dostal obě jména. Jeho syn Antonín je zase Rabas."),
 ("Kondel", "Kučera", "Kaznějov", "od roku 1677", "Jan Kondel koupil Kučerův statek a jeho děti jsou pokřtěné jako Kučerovy. Jeho otec se původně jmenoval Juha a Kondelem se stal, když v roce 1649 koupil Kondelův statek v Bílově."),
 ("Seidl", "Motl", "Hadačka č. 9", "1708–1764", "Jakub Seidl si vzal Kateřinu Motlovou a začalo se mu říkat Motl. V roce 1744 je v matrice „Seidl řečený Motl“. Že se přistěhoval do chalupy Motlových, je náš závěr."),
 ("Korbel", "Lemoch", "Dlouhá č. 2", "1734–1812", "Tomáš Korbel přišel ze samoty, která se jmenovala Korbel. V Dlouhé byl „Lemoch nebo Korbel“. Šimon, nejspíš jeho syn, je už jen Lemoch. Nad zápis z roku 1812 připsal farář: správně Korbel."),
 ("Švagr", "Červený", "Chlum č. 1 u Svatého Jana nad Malší", "1757–1803", "Šimon Švagr z Ločenic přešel na statek Červených a dostal jejich jméno. Vnuk Jan byl v roce 1803 pokřtěný jako Červený a farář k tomu připsal: lépe Švagr."),
 ("Šachta", "Benda", "Ločenice č. 11", "1757", "Lukáš Šachta se oženil s Rozinou Bendovou a na okraji zápisu stojí „Šachta nebo Benda“. Její otec se narodil jako Blažej Lorenc a Bendou se stal na stejném statku v roce 1734."),
 ("Ročně", "Hvizda", "Výheň č. 14", "1759–1811", "Florián byl pokřtěný jako Ročně, ale oženil se jako Hvizda. Jeho vnukovi připsal farář nad jméno Hvizda zase Ročně a to už rodině zůstalo. Proč se jim říkalo Hvizda, nevíme. Že je to jedna rodina, je velmi pravděpodobné."),
 ("Dvořák", "Kodras", "Ločenice č. 18", "1772–1805", "Šimon Dvořák si vzal vdovu po sedláku Šimonu Kodrasovi, který mu byl kdysi za kmotra. Když se v roce 1793 ženil jeho syn, farář zapsal otce jako Šimona Dvořáka „aneb Kodrasa“."),
]

SONG = ("Kolo, kolo mlýnský,", "za čtyři rýnský.", "Kolo se nám polámalo,", "mnoho škody nadělalo,", "udělalo bác!")

T = {
"cs": dict(
 lang="cs",
 title="Mutinští: rodina z jednoho mlýna",
 desc="Jabloň, která má místo kořenů {n} předků: mlynáře, kováře, sedláky a rychtáře z jižních, západních a středních Čech a z Podkrkonoší až do 16. století.",
 nav=[('roots', 'Kořeny'), ('house', 'Mutinští'), ('rabas', 'Rabasové'), ('name', 'Jména'), ('realm', 'Kraj'), ('sources', 'Prameny')],
 nav_tree="Prozkoumat strom",
 nav_names="Všechna jména",
 skip="Přeskočit na obsah",
 home="Domů",
 lead="Rodina z jednoho mlýna.",
 intro="Rodokmen Mutinských a rodin, ze kterých pocházejí. Je v něm {n} předků od 16. století, hlavně sedláků, chalupníků a mlynářů z českých vesnic. Vychází z matrik, pozemkových knih, sčítání lidu a z toho, co se v rodině vypráví.",
 hero_link="Podívat se, kdo je kdo ve stromu",
 motto="Jablko nepadá daleko od stromu.",
 ground="Tady začínají kořeny, rok {ground}. Všichni předkové v nich se narodili před víc než sto lety a zemřeli před víc než třiceti. Stejně dlouho zůstávají podle českého zákona zavřené matriky narozených a zemřelých. U těch, kdo jsou naživu, neuvádíme data ani adresy.",
 hud="předků naživu: {n}",
 hud1="předků naživu: 1",
 rootslabel="Kořeny: všichni známí předkové podle roku narození",
 hint="Najeďte na kořen a uvidíte, kdo to je. Kliknutím ho otevřete ve stromu.",
 hint_touch="Klepněte na kořen a uvidíte, kdo to je.",
 open="Otevřít ve stromu",
 bottom_h="Dál zatím nikoho neznáme.",
 bottom="Zdejší matriky začínají kolem roku 1650. Starší jména jsou z pozemkových knih plaského kláštera, nebo to jsou rodiče prvních lidí zapsaných v matrikách.",
 house_h="Mutinští z Hvozdu",
 house_sub="Po nich je v rodině příjmení. Až do roku 2026 jsme je skoro neznali.",
 dl=[('Domov', 'Panoší Újezd a od roku 1706 Hvozd u Rakovníka, dohromady přes dvě stě let. Pak Lysá nad Labem.'), ('Řemesla', 'Sedláci ve Hvozdu, potom kovář Celestýn a jeho syn František, strojní zámečník.'), ('Jméno', 'V matrikách je pořád stejné, jen se píše různě: Mutienský (1681), Mutynský (1740), Mutlinský (1774), Mutlenský (1783) a od roku 1794 už Mutinský. Odkud je, nevíme. Kniha Naše příjmení z roku 1894 ho odvozuje od Mutínska, zaniklé vsi u Křince na Nymbursku. Byl tam vodní mlýn a v roce 1651 na něm žil Matěj Mutinský. Od Panošího Újezda je to asi sto kilometrů a žádný zápis, který by obě místa spojoval, jsme nenašli.')],
 heads_h="Mutinští jeden po druhém",
 heads_note="Mladší Mutinští jsou v koruně stromu.",
 pretender="Před Jiřím stojí v internetových rodokmenech ještě Matěj, narozený kolem roku 1611, a jeho žena Salomena. V matrikách jsme je nenašli.",
 arms_label="Znamení Mutinských: podkova",
 rabas_h="Rabasové od Bučku",
 rabas_sub="Předkové Anny Rabasové. Byli to mlynáři, nejdřív na Kralovicku a potom u Žlutic.",
 rabas_dl=[('Domov', 'Dolní mlýn pod Bučkem a další mlýny kolem Kralovic a Plas. Od začátku 19. století Prohoř u Žlutic.'), ('Řemeslo', 'Nejspíš deset generací mlynářů za sebou, od konce 16. do začátku 20. století.'), ('Jméno', 'Původně Fejfar. Rabas je nejspíš po Řehoři Rabasovi, druhém muži ovdovělé mlynářky Reginy.'), ('Dvě větve', 'Od bratrů Jakuba a Jana vedou k Dolnímu mlýnu dvě větve rodiny. Od Jakuba pochází Anna Rabasová, od Jana Paulina, žena kováře Celestýna Mutinského.')],
 rabas_heads_h="Rabasové jeden po druhém",
 rabas_note="Annini potomci jsou v koruně stromu.",
 rabas_arms="Znamení Rabasů: mlýnské kolo",
 sign_h="Znamení rodiny",
 sign_p="Podkova je za Mutinské, za kováře Celestýna. Mlýnské kolo je za Rabasy. Navrženo v roce 2026, protože rodina nikdy žádné znamení neměla.",
 sign_arms="Znamení rodiny: podkova v mlýnském kole",
 song_src="Dětská hra",
 name_h="Jméno podle stavení",
 name_p1="Kdo koupil cizí statek nebo se přiženil do mlýna, tomu se začalo říkat po něm. Faráři to zapisovali, jak zrovna slyšeli, a tak má leckterý předek dvě příjmení.",
 name_p2="",
 realm_h="Kraj",
 realm_p="Posouvejte rok a uvidíte, kde předkové žili. Skoro všichni byli z vesnic: na Rakovnicku a Kralovicku, v Polabí, v Podkrkonoší a na jihu Čech. Kolem Žlutic se v nich mluvilo i německy. Mezi předky je {court}. Většina těch rodin se nikdy nepotkala.",
 realm_out="V roce {y} žilo {n} předků, asi v {v} obcích.",
 realm_play="Přehrát od roku {first}",
 realm_pause="Zastavit",
 realm_year="Rok",
 realm_note="Červeně jsou Mutinští. Kde obec neznáme, stojí člověk v obci svého dítěte. Roky narození a úmrtí jsou zčásti odhadnuté.",
 src_h="Odkud to víme",
 src=['Každý člověk tady pochází z matriky, sčítání lidu, pozemkové knihy, rodinného dokumentu nebo místy z internetového rodokmenu jiné rodiny. Plné kořeny jsou vazby, o kterých nemáme důvod pochybovat. Čárkované jsou pravděpodobné nebo možné a důvody máme zapsané.', 'Matriky jsme četli v internetových sbírkách oblastních archivů v Plzni (Porta fontium), Praze a Zámrsku a na FamilySearch, kde jsou jihočeské knihy. Nejstarší zápisy jsou z pozemkových knih panství Plasy a Manětín, ze soupisu poddaných z roku 1651 a ze soupisu lidí na Manětínsku z roku 1718. K nejmladším předkům pomohlo sčítání lidu z roku 1921 a rodinné papíry.', 'Velkou část čtení udělal model umělé inteligence. Staré písmo je těžké pro lidi i pro stroje, takže něco bude špatně. Když najdete chybu, napište nám, prosím.'],
 stat=[('{n}', 'předků'), ('{gen}', 'generací'), ('{vill}', 'obcí'), ('{unproven}', 'lidí s nedokázanou vazbou')],
 contact_h="Je některý z těch kořenů i váš?",
 contact_p="Palkoska, Halaburd, Žantovský, Viblinger, Kamarýt nebo Šebelík nejsou častá příjmení. Jestli některé z nich máte v rodokmenu, budeme rádi, když se ozvete.",
 contact_btn="Napsat na {email}",
 contact_names="Zobrazit všech {s} příjmení",
 foot="Žádné cookies, žádné sledování, nic se nenačítá z cizích serverů.",
 foot_map="Souřadnice obcí a hranice: © přispěvatelé OpenStreetMap.",
 foot_fonts="Písma: Latin Modern (GUST) a Clear Sans (Intel).",
 tree_title="Prozkoumat strom",
 tree_help="Tažením posouváte, kolečkem nebo dvěma prsty přibližujete, kliknutím na jablko nebo kořen zjistíte, kdo to je.",
 search="Najít jméno nebo obec",
 noresult="Nikdo toho jména ve stromu není.",
 fit="Zobrazit všechny",
 zin="Přiblížit",
 zout="Oddálit",
 close="Zavřít",
 p_born="narození",
 p_about="asi",
 p_est="narození kolem roku {y} (odhad)",
 p_died="úmrtí",
 p_village="Obec",
 p_trade="Povolání",
 p_parents="Rodiče",
 p_child="Dítě",
 p_noparents="Zatím nenalezeni. Pokud je znáte, napište nám, prosím.",
 p_partner="Partner",
 p_step={"M": "Nevlastní otec", "F": "Nevlastní matka"},
 p_stepchild={"M": "Nevlastní syn", "F": "Nevlastní dcera"},
 p_children="Děti",
 p_town="Město",
 p_dead="Už nežije",
 p_nee="rozená {s}",
 p_siblings="Sourozenci",
 p_above="V koruně",
 flat="Ve 2D",
 p_private="Potomek, který tu není jmenovaný",
 p_unproven="Vazba na mladší generaci je pravděpodobná nebo možná, ne dokázaná.",
 p_unproven2="Některá vazba výš na tomto kořeni není dokázaná, takže sem tento člověk možná nepatří.",
 p_husband="provdaná {s}",
 p_path="Cesta do koruny",
 p_nomaiden="Rodné příjmení neznáme; po muži se jmenovala {s}.",
 names_title="Všechna jména",
 names_p="Příjmení všech {n} předků s obcemi a roky, kde se objevují. Ženy jsou uvedené pod rodným příjmením, pokud ho známe.",
 names_cols=('Příjmení', 'Lidí', 'Roky narození', 'Obce'),
 names_nomaiden="(rodné příjmení neznáme)",
 nf_h="Tuhle stránku přehlodal bobr.",
 nf_p="Strom ještě stojí.",
 nf_a="Jít ke stromu",
 site="Mutinští",
)}

FEM = {"Falladová": "Fallada", "Hovorková": "Hovorka", "Konopásková": "Konopásek", "Konvalinková": "Konvalinka", "Mikutová": "Mikuta", "Pletková": "Pletka", "Plichtová": "Plichta",
       "Suchánková": "Suchánek", "Doubková": "Doubek", "Hažová": "Haže", "Buchtelová": "Buchtele", "Froňková": "Froněk", "Vítková": "Vítek", "Šafránková": "Šafránek", "Makalová": "Makalová"}
GUESSED = set()
# {words in braces} are only shown when there are people above the ground (living.js)
T3 = {
"cs": dict(nav="Ve 3D", title="Kořeny ve 3D", help="Tažením otáčíte, kolečkem jdete do minulosti, kliknutím na {jablko nebo }kořen zjistíte, kdo to je.", help_touch="Tahem do strany otáčíte, nahoru jdete do minulosti. Dvěma prsty nakláníte a přibližujete.", intro="Každý kořen vede do vsi, kde se ten člověk narodil, a sahá tak hluboko, jak dávno to bylo.{ Z koruny vede od každé domácnosti linka k jejímu městu.}", side="Z boku", above="Shora", turn="Pomalu otáčet", stop="Zastavit otáčení", next="Další příběh", prev="Předchozí příběh", year="Rok", no3d="Tento prohlížeč neumí 3D grafiku. Plochý strom ukazuje stejné lidi."),
}

def norm_surname(s, masc=()):
    """One heading per surname: feminine forms go under the masculine one."""
    s = s.strip()
    if s in FEM: return FEM[s]
    if s.endswith("ová"):
        b = s[:-3]
        for k in (b, b + "a", b[:-1] + "e" + b[-1:]):
            if k in masc: return k
        GUESSED.add((s, b)); return b
    if s.endswith("á"): return s[:-1] + "ý"
    return s
_CZ = "aábcčdďeéěfghiíjklmnňoópqrřsštťuúůvwxyýzž"
def sortkey(s):
    s = s.lower(); return [(_CZ.index(ch) if ch in _CZ else 99) for ch in s]

SET_BIG = {"lead", "motto", "realm_out", "title", "tree_title", "names_title"}      # set in Latin Modern, whose subset has no such space
def bind(o):
    """Czech setting: a one-letter word does not stand at the end of a line, and a number stays with "č."."""
    if isinstance(o, str): return re.sub(r"(?<!\d)\bč\. (?=\d)|(?<=\d\.) (?=století)", lambda m: m[0][:-1] + "\u00a0", re.sub(r"(?<![^\s(„])([ksvzouaiKSVZOUAI]) (?=\S)", "\\1\u00a0", o))
    if isinstance(o, dict): return {k: v if k in SET_BIG or k.endswith("_h") else bind(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return type(o)(bind(v) for v in o)
    return o
STORIES, HEADS, RABAS, NAMES, T, T3 = [(k, y, h, bind(p)) for k, y, h, p in STORIES], bind(HEADS), bind(RABAS), bind(NAMES), bind(T), bind(T3)
