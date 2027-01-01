/**
 * @typedef {object} LandmarkStep
 * @property {number} year - First year of this change. Negative years are BCE, positive years are CE.
 * @property {string|null} name - Catalogue scene name, or null to hide the landmark.
 */

/**
 * @typedef {object} LandmarkPlacement
 * @property {string} id - Landmark key in the model catalogue.
 * @property {number} x - Eastward offset from the map origin in metres.
 * @property {number} z - Southward offset from the map origin in metres.
 * @property {number} span - Approximate display width in metres.
 * @property {LandmarkStep[]} steps - Changes in chronological order.
 */

// Row format: id x z span year[:scene] ...
// A bare year selects "representative". A year followed by ":-" hides the landmark.
/** @type {LandmarkPlacement[]} */
export const placements = `
abbot-constantine -445 -579 27 551 638:-
ablution-gate -194 -43 14 1266
absalom 244 153 15 1
acra -113 332 52 -175
adiabene -114 428 22 1 135:-
akeldama -246 1060 32 1101
al-aqsa -29 174 74 638:timber 715 775:fifteen-aisles 1345:expanded 1943
al-kas -41 85 12 1193
al-wad -339 -227 38 1905
all-nations 353 -169 48 380:byzantine 1101:chapel 1187:- 1924
american-colony -393 -1390 52 1895
aminiyya -121 -295 19 1330
antonia -125 -209 65 -35
archaeological-park -105 264 35 1968
arghuniyya -240 -94 19 1356
armenian-patriarchate -636 351 42 1601
armenian-quarter -688 328 52 1187 1886:-
armenians-mosaic -521 -624 12 1894
arrub-aqueduct -927 1555 89 30
ascension-chapel 950 -99 14 384:open 1101
ashrafiyya -176 -6 24 1465:earlier
augusta-victoria 1202 -1070 56 1910:tall-spire 1927 1988
austrian-hospice -361 -166 40 1854 1932:extended
barclays-gate -141 142 12 -20
baris -146 -215 40 -167 -35:-
basitiyya -63 -307 18 1412
batei-mahse -390 372 40 1857
beit-el -389 228 19 1737
beit-haliba -226 111 24 2021
benei-hezir 253 201 16 -200
bethesda -4 -404 61 -800
bezalel-pavilion -837 112 10 1912
bezetha -210 -504 56 1 135:-
bikur-cholim -390 319 21 1826
botanic-garden 894 -1602 70 1931
broad-wall -451 193 43 -725
buraq -130 132 12 903
burnt-house -345 213 17 1 135:- 1970:ruins
byu-center 694 -784 76 1984
cenacle -550 658 28 1180
central-post-office -1230 -371 39 1934
chain-gate -156 66 18 1200 1345:one-closed
chain-minaret -167 52 6 1329 1923:canopy
chain-street -340 73 38 1401
christ-church -736 168 30 1849
city-hall -951 -312 75 1930
city-of-david -36 573 64 -1200 70:-
city-of-david-defences 39 508 53 -1800 70:-
city-walls -608 -382 100 -150 1099 1537 1886:-
civic-archives -334 105 27 1
condemnation -191 -309 18 1904
cotton-gate -180 -70 16 1336 1927:blocked-window
cotton-market -271 -57 72 1336 1564:extended
council-gate -197 -144 14 1203
council-inn -219 -159 17 1260
damascus-gate -466 -472 33 135:roman 1101:outer-works 1230:outer-works 1537
darkness-gate -88 -293 15 1213
davids-tomb -556 685 22 801
davidson-center -159 249 23 2001
decumanus -444 -201 71 130 638:-
deir-sultan -522 -70 21 1654
dome-of-the-chain -19 -35 14 691 903:twenty-columns 1190
dome-of-the-rock -56 -33 56 691:mosaic 1022:mosaic 1545:lead 1964
dominus-flevit 531 -25 18 401:byzantine 638:- 1955
dormition -606 628 44 1910
duhovnia -1163 -536 44 1863
dung-gate -225 309 19 1538 1952:widened
duwaydariyya -92 -325 18 1295
eastern-cardo -327 -120 64 135 638:-
ecce-homo -254 -257 20 135
ecce-homo-church -256 -287 27 1857
english-hospital -1580 -734 50 1914
ethiopian-consulate -1449 -764 25 1910
etz-chaim -445 293 20 1857
fakhriyya -165 182 23 1282
fakhriyya-minaret -130 211 5 1278
farisiyya -12 -311 17 1352
first-temple -56 -33 79 -1000
flagellation -165 -314 22 1839
food-stores -472 94 26 66
four-sephardic -414 339 30 1586
gallicantu -400 723 37 457:byzantine 1102:chapel 1187:- 1931
garden-tomb -445 -780 13 -800
generali -1310 -488 40 1934
ghanim-gate -214 -244 12 1308
ghawanima -207 -250 5 1297
gihon-channel 53 587 40 -1800
gihon-houses 32 456 42 -800 -586:-
gihon-spring 63 540 22 -825
givati -124 380 47 -900
givati-administration -97 391 26 550
golden-gate 116 -195 21 520 1187:sealed
grammarians -94 24 15 1207
hadassah 1110 -1830 125 1934
hagia-zion -594 679 47 401 1010:-
hakotel -322 298 35 1967
hananeel -187 -301 14 -500 70:-
haram-ascension -83 -56 10 1200
haseki -410 -127 41 1552
hasmonean-palace -390 107 45 -167 70:-
hebrew-university 795 -1500 108 1918:cornerstone 1925 1967
herodian-siege -622 -540 55 -37 -36:-
herodian-theatre -599 232 52 -37 70:-
herods-gate -103 -650 17 1875
herods-palace -766 297 86 -25 135:-
hezekiah-pool -676 30 54 1
holy-name -836 -115 35 1872
holy-sepulchre -560 -64 72 326:early 970:early 1048 1149:high-belfry 1810
holy-trinity -1100 -492 45 1860
huldah-gates -34 218 32 -20
hurva -431 265 28 1720:earlier 1721:- 1864 1977:memorial-arch 2006:- 2010
husayni-residence -318 -1483 27 1865
iron-gate -191 -106 14 1354
isardiyya -35 -304 17 1369
israel-pool 56 -309 48 130 1936:-
israelite-tower -339 174 13 -800 -586:-
italian-hospital -849 -835 61 1912
jaffa-clock -802 131 7 1908
jaffa-gate -802 131 25 1538 1898:breach
jaffa-houses -814 43 44 1890
jaffa-road -1120 -237 75 2011
jason-tomb -2152 461 14 -103
jawliyya -165 -282 20 1312
jewish-quarter -473 328 50 1871 1886:-
joseph-dome -25 11 9 1191
kathisma -742 2340 62 450 900:-
ketef-hinnom -1070 884 33 -625
khalidi-library -262 82 19 1389
khalili -99 -88 12 1701
khan-sultan -444 71 49 1099
khan-tankiz -286 -20 20 1336
khatuniyya -196 -22 18 1349
khidr -103 -122 9 1517
khutniyya -26 204 13 1191
kilaniyya -300 59 12 1352
king-david-hotel -1290 467 88 1931 1950
large-stone-structure -6 414 40 -1000 -586:-
legion-pool -477 229 18 135 400:- 2010
lions-gate 137 -364 22 1538
little-wall -194 -120 11 70
mahanaim -1187 -710 30 1885
malikiyya -150 -294 18 1340
mamilla -1021 128 93 1890 2007
mamilla-burial -1247 64 14 614
mamilla-cemetery -1245 -19 72 1020
mamilla-pool -1280 108 56 -37
mandelbaum -618 -1245 25 1927
mansur-ribat -249 -143 21 1282
mansuri -283 -161 20 1282
marianskaya -1071 -412 49 1864
mary-magdalene 453 -126 31 1888
mary-of-the-germans -323 245 23 1126
misgav-ladach -452 357 22 1854
mishkenot -961 654 55 1860
montefiore -1015 672 15 1857 1878:idle 2012
moroccan-mosque -97 196 25 1119
moses-dome -92 99 14 1249
muazzam-cistern -108 35 20 1210
mughrabi-bridge -169 148 47 1967:ramp 2004:- 2005:scaffold 2012
mughrabi-gate -142 165 11 1313
mughrabi-quarter -204 152 91 1193
muristan -594 30 58 800 1050 1457:-
muristan-bazaar -563 26 50 1903
museum-on-the-seam -624 -1116 21 1932
muslim-market -430 -205 50 1972
nea -423 445 64 543 1100:-
netiv-aryeh -213 79 20 2003
new-gate -802 -217 20 1889 1946:barrier 1967
nicanor 905 -1538 14 1
nikolai-hospice -1231 -619 49 1903
nisa-ribat -210 53 18 1329
north-portico -38 -271 93 1213
northeast-arcade -4 -129 12 1325
northwest-arcade -96 -147 15 1376
notre-dame -846 -244 65 1884
ohel-yitzchak -263 18 19 1875 1967:reduced 2008
old-city -642 -220 59 1841 1886:-
old-yishuv -504 286 28 1880
olives-cemetery 506 144 140 1301
omar -598 -17 14 1193
ophel -9 306 48 -1000 -586:-
orient-house -396 -1201 34 1897
orson-hyde 415 63 74 1979
our-lady -335 -177 21 1881
palace-hotel -1257 192 68 1929 2014:extended
palatial-mansion -353 271 35 -37 135:- 1988:ruins
paralytic 8 -447 17 1101 1200:-
pater-noster 966 -28 52 325:byzantine 1106:chapel 1187:- 1868
pilgrim-road -192 415 88 30 70:- 2019
porat-yosef -304 179 32 1923
probatike 13 -389 24 401
prophet -68 -63 8 1539
prophets-tomb 646 64 26 -100
public-latrines -238 -10 13 1193
qasim-pasha -128 57 9 1526
qaytbay -138 -16 11 1455
ramban -458 272 17 1267 1474:- 1475 1967
redeemer -515 7 35 1898
refuse-terrace 137 332 32 -50 70:-
robinsons-arch -160 204 27 18
rockefeller-museum 15 -753 79 1930
roman-auditorium -196 84 15 125 305:-
roman-camp 708 -1480 85 70 71:-
roman-forum -564 4 70 135 326:-
roman-sanctuary -560 -64 60 135
rothschild-hospital -1442 -608 38 1888
royal-stoa -16 204 177 -18
russian-ascension 1075 -123 41 1886
russian-compound -1146 -454 75 1858
russian-hospital -975 -360 38 1863
russian-hostel -1061 -608 55 1864
saint-anne -52 -382 42 1138
saint-george -557 -1290 40 1899
saint-helena -529 -43 14 1130
saint-james -653 289 40 1162
saint-mark -582 187 29 401
saint-vincent -967 76 42 1886
saladin-minbar -17 179 5 1187 1969:- 2007:replacement
salahiyya -584 -119 21 1187
sanhedrin -2400 -2310 31 1
scopus-water-tower 980 -1563 21 1969
second-temple -56 -33 89 -515:early -164:early -37:no-porticoes -18 70:ruins 135:-
second-wall -581 -268 86 -37 70:-
sergei-hospice -1196 -610 44 1889
shebna 145 518 10 -700
sheikh-jarrah-mosque -411 -1599 24 1895
shroud-tomb -184 1015 14 1
siege-ramps -157 -331 35 70 71:-
sifting-project 1411 -1329 35 2004
siloam -133 823 56 -103 70:- 450 1100:- 2004
siloam-dam -144 766 30 -810
siloam-tunnel -55 684 63 -800
silwan-monolith 191 462 14 -900
silwan-necropolis 185 395 34 -900:monolith
simeon -372 -1739 21 41
single-gate 70 203 11 1034
solomon-dome -81 -194 12 1187
solomons-pools -1420 2420 130 -150
solomons-stables 70 156 57 661 1999:exit
southeast-arcade -5 32 13 1030
southern-wall -6 234 93 -20
southwest-arcade -83 33 15 1472
spirits -46 -80 8 1517
stepped-stone 5 467 38 -1200
stern-house -1008 184 22 1898
struthion -149 -274 24 -167
sultan-sabil -824 147 8 1900
sultans-pool -900 811 106 -37
summer-pulpit -53 33 6 1335
tancred -799 -279 26 1001 1219:-
tankiz-baths -302 -29 17 1336
tankiziyya -186 63 22 1328
tanners-gate -265 367 12 1995
tanshaq -407 -248 37 1391
tashtamuriyya -378 73 19 1382
temple-mount -44 -32 196 -219 -164:fortified
terra-sancta -672 -174 38 1902
tetrapylon -589 -144 17 135 638:-
theodotus -67 466 25 -100 70:-
third-wall -408 -716 116 41 70:-
tiferet -371 218 26 1872
tomb-of-mary 309 -219 29 401 1130
tombs-of-the-kings -362 -1389 62 1
torat-chaim -434 -8 20 1886
tower-of-david -796 178 78 -37 1240 1310
tribes-gate 80 -287 15 1213
tribes-minaret 93 -275 5 1367 1927:bulb
turkan-khatun -323 85 13 1352
tyropoeon-drain -206 490 40 -167
tzahal-tunnel -931 -208 70 2004
umayyad-palaces -10 262 65 701 1033:-
uthmaniyya -211 -64 20 1436
via-dolorosa -289 -233 54 1875
wall-chambers -238 53 14 2020
wall-tunnels -176 7 30 101
war-cemetery 580 -1655 118 1927
warrens-gate -163 25 12 638
well-of-souls -48 -24 10 685
west-portico -165 -45 52 1307
western-arcade -118 -37 14 951
western-cardo -510 119 86 135 638:-
western-market -183 183 22 30 70:-
western-plaza -201 124 82 1967
western-street -227 15 40 30 70:-
western-vaults -270 45 23 1250
western-wall -146 110 68 -20 701 1840:lane 1967
wilson-banquet -208 21 18 -50
wilsons-arch -165 85 22 -90
womens-mosque -67 194 37 1187
yemin-moshe -983 539 75 1855
ymca -1397 468 69 1933
zechariah 277 224 13 1
zedekiahs-cave -390 -511 48 -20
zion-abbey -584 622 37 1101
zion-gate -551 505 24 1540
zion-shops -584 484 35 1851
`
  .trim()
  .split('\n')
  .map((line) => {
    const [id, x, z, span, ...steps] = line.split(' ');
    return {
      id,
      x: +x,
      z: +z,
      span: +span,
      steps: steps.map((step) => {
        const [year, name = 'representative'] = step.split(':');
        return { year: +year, name: name === '-' ? null : name };
      }),
    };
  });
