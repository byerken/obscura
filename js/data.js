/* Obscura topic bank.
 * Format per topic: tiers "1:" (obvious) .. "5:" (quasar-level obscure).
 * Answers separated by commas, aliases by "/". First alias is the display name.
 * opts: strip (words optional in answers), person (surname-only answers OK),
 *       no (common wrong answers -> explanation), amb (ambiguous inputs -> hint)
 */
window.OBSCURA_TOPICS = [
// ───────────────────────── GEOGRAPHY ─────────────────────────
{id:'africa',cat:'Geography',q:'Name a country in Africa',a:`
1: Egypt, Nigeria, South Africa, Kenya, Morocco
2: Ethiopia, Ghana, Algeria, Tanzania, Uganda, Zimbabwe, Somalia, Sudan, Libya, Tunisia, Senegal, Madagascar, Cameroon, Rwanda
3: Angola, Mozambique, Namibia, Botswana, Zambia, Mali, Ivory Coast/Cote d'Ivoire/Côte d'Ivoire, Democratic Republic of the Congo/DRC/DR Congo/Congo-Kinshasa/Zaire, Republic of the Congo/Congo/Congo-Brazzaville, Sierra Leone, Liberia, Niger, Chad, South Sudan, Malawi
4: Burkina Faso, Benin, Togo, Gabon, Guinea, Mauritania, Eritrea, Lesotho, Eswatini/Swaziland, Burundi, Central African Republic/CAR, Gambia/The Gambia, Djibouti, Cape Verde/Cabo Verde, Mauritius, Seychelles
5: Equatorial Guinea, Guinea-Bissau, Comoros, Sao Tome and Principe/São Tomé and Príncipe, Western Sahara/Sahrawi Republic`,
 no:{africa:'That\'s the continent, not a country.',zanzibar:'Part of Tanzania.',somaliland:'Self-declared, not widely recognised.'}},

{id:'europe',cat:'Geography',q:'Name a country in Europe',a:`
1: France, Germany, Spain, Italy, United Kingdom/UK/Britain/Great Britain
2: Portugal, Greece, Netherlands/Holland, Belgium, Switzerland/Swiss, Austria, Sweden, Norway, Denmark, Finland, Poland, Ireland, Russia, Ukraine, England, Iceland
3: Czech Republic/Czechia, Hungary, Romania, Croatia, Serbia, Bulgaria, Scotland, Wales, Turkey/Türkiye/Turkiye, Slovakia, Belarus, Estonia, Latvia, Lithuania, Luxembourg, Monaco, Northern Ireland
4: Slovenia, Bosnia and Herzegovina/Bosnia, Albania, North Macedonia/Macedonia, Montenegro, Moldova, Malta, Cyprus, Andorra, Liechtenstein, San Marino, Kosovo, Vatican City/Vatican/Holy See
5: Georgia, Armenia, Azerbaijan, Kazakhstan`,
 no:{europe:'That\'s the continent.',scandinavia:'A region, not a country.',yugoslavia:'Dissolved in 1992.',czechoslovakia:'Split in 1993.',ussr:'Dissolved in 1991.',sovietunion:'Dissolved in 1991.'}},

{id:'samerica',cat:'Geography',q:'Name a country or territory in South America',a:`
1: Brazil, Argentina
2: Chile, Peru, Colombia
3: Venezuela, Ecuador, Bolivia, Uruguay
4: Paraguay, Guyana
5: Suriname, French Guiana, Falkland Islands/Falklands/Malvinas, South Georgia`,
 no:{mexico:'North America!',panama:'Central America.',cuba:'Caribbean.',costarica:'Central America.'}},

{id:'asia',cat:'Geography',q:'Name a country in Asia',a:`
1: China, Japan, India
2: South Korea/Korea/Republic of Korea, North Korea/DPRK, Thailand, Vietnam/Viet Nam, Indonesia, Philippines, Pakistan, Russia, Israel, Iran, Iraq, Saudi Arabia, Turkey/Türkiye
3: Malaysia, Singapore, Afghanistan, Bangladesh, Nepal, Sri Lanka, Mongolia, Taiwan, Cambodia, Myanmar/Burma, Syria, Jordan, Lebanon, United Arab Emirates/UAE, Qatar, Kazakhstan, Yemen
4: Laos, Bhutan, Maldives, Uzbekistan, Kuwait, Oman, Bahrain, Brunei, Kyrgyzstan, Tajikistan, Turkmenistan, Georgia, Armenia, Azerbaijan, Cyprus, Palestine
5: East Timor/Timor-Leste`,
 no:{hongkong:'A Special Administrative Region of China.',macau:'A Special Administrative Region of China.',tibet:'An autonomous region of China.',dubai:'A city/emirate in the UAE.'}},

{id:'states',cat:'Geography',q:'Name a US state',a:`
1: California/Cali/CA, Texas/TX, Florida/FL, New York/NY
2: Washington/Washington State/WA, Hawaii/HI, Alaska/AK, Arizona/AZ, Nevada/NV, Colorado/CO, Illinois/IL, Georgia/GA, Ohio/OH, Michigan/MI, Massachusetts/Mass/MA, Pennsylvania/PA/Penn, New Jersey/Jersey/NJ, Oregon/OR, Utah/UT, Louisiana/LA, Tennessee/TN, Virginia/VA, North Carolina/NC
3: Montana/MT, Idaho/ID, Wyoming/WY, Minnesota/MN, Wisconsin/WI, Indiana/IN, Kentucky/KY, Alabama/AL, Mississippi/MS, Missouri/MO, Kansas/KS, Oklahoma/OK, New Mexico/NM, South Carolina/SC, Maryland/MD, Connecticut/CT, Maine/ME, Vermont/VT, Iowa/IA, Nebraska/NE, Arkansas/AR, West Virginia/WV
4: North Dakota/ND, South Dakota/SD, New Hampshire/NH, Rhode Island/RI
5: Delaware/DE`,
 no:{puertorico:'A territory, not a state.',washingtondc:'A federal district, not a state.',dc:'A federal district, not a state.',guam:'A territory.'}},

{id:'eucaps',cat:'Geography',q:'Name a European capital city',a:`
1: Paris, London, Rome, Berlin, Madrid
2: Lisbon, Amsterdam, Brussels, Vienna, Athens, Dublin, Moscow, Stockholm, Oslo, Copenhagen, Prague, Warsaw, Budapest
3: Helsinki, Bern, Kyiv/Kiev, Bucharest, Edinburgh, Reykjavik/Reykjavík, Belgrade, Zagreb, Sofia, Bratislava, Luxembourg/Luxembourg City, Monaco, Cardiff, Belfast
4: Tallinn, Riga, Vilnius, Ljubljana, Sarajevo, Tirana, Skopje, Podgorica, Chisinau/Chișinău, Minsk, Valletta, Nicosia, Andorra la Vella, Vaduz, San Marino, Vatican City, Pristina
5: Ankara, Tbilisi, Yerevan, Baku, Astana/Nur-Sultan`,
 no:{geneva:'Switzerland\'s capital is Bern.',zurich:'Switzerland\'s capital is Bern.',barcelona:'Spain\'s capital is Madrid.',milan:'Italy\'s capital is Rome.',istanbul:'Turkey\'s capital is Ankara.',munich:'Germany\'s capital is Berlin.',krakow:'Poland\'s capital is Warsaw.',rotterdam:'Amsterdam is the capital.',stpetersburg:'Moscow is the capital (since 1918).'}},

{id:'mcountry',cat:'Geography',q:'Name a country that starts with M',a:`
1: Mexico, Morocco
2: Madagascar, Malaysia, Mongolia, Monaco
3: Maldives, Malta, Mali, Mozambique, Myanmar
4: Malawi, Mauritius, Moldova, Montenegro, Mauritania
5: Marshall Islands, Micronesia`,
 no:{macedonia:'Now officially North Macedonia (starts with N).',martinique:'An overseas region of France.',macau:'Part of China.'}},

{id:'germany',cat:'Geography',q:'Name a country that borders Germany',a:`
1: France, Poland, Austria
2: Switzerland, Netherlands/Holland, Belgium, Denmark
3: Czech Republic/Czechia
5: Luxembourg`,
 no:{italy:'Austria and Switzerland sit in between.',hungary:'Austria is in the way.',slovakia:'Czechia is in between.',liechtenstein:'So close — but it borders Austria and Switzerland only.'}},

{id:'seas',cat:'Geography',q:'Name an ocean or sea',strip:['ocean','sea','sea of','the sea of'],a:`
1: Pacific, Atlantic
2: Indian, Arctic, Mediterranean, Caribbean, Southern/Antarctic
3: Red, Black, Dead, North, Baltic, Caspian, Arabian, South China, Adriatic, Aegean, Irish
4: Japan/East, Bering, Tasman, Coral, Ionian, Tyrrhenian, Barents, Norwegian, Sargasso, Yellow, East China, Okhotsk, Philippine, Andaman, Ligurian, Celtic, Labrador, Weddell, Ross, Beaufort, Aral, Galilee, Salton
5: Marmara, Azov, Kara, Laptev, Chukchi, Banda, Java, Sulu, Celebes, Timor, Arafura, Bismarck, Solomon, Scotia, Alboran, Balearic, Greenland, Wadden, White, Amundsen, Bellingshausen, Sibuyan, Flores, Molucca, Seram, Halmahera, Bohol, Cretan, Thracian, Myrtoan, Hebrides, Lincoln, Wandel, Pechora, Davis, Cosmonauts`,
 no:{gulfofmexico:'A gulf, not a sea.',hudsonbay:'A bay.',persiangulf:'A gulf.',lakesuperior:'A lake.'}},

{id:'canada',cat:'Geography',q:'Name a Canadian province or territory',a:`
1: Ontario, Quebec/Québec, British Columbia/BC
2: Alberta, Nova Scotia, Manitoba
3: Saskatchewan, New Brunswick, Newfoundland and Labrador/Newfoundland, Yukon
4: Prince Edward Island/PEI, Nunavut, Northwest Territories/NWT`,
 no:{toronto:'A city in Ontario.',vancouver:'A city in BC.',montreal:'A city in Quebec.',labrador:'Part of Newfoundland and Labrador.'}},

{id:'stan',cat:'Geography',q:'Name a country ending in "-stan"',a:`
1: Pakistan, Afghanistan
2: Kazakhstan, Uzbekistan
3: Kyrgyzstan, Tajikistan, Turkmenistan`,
 no:{kurdistan:'A region, not a sovereign country.',balochistan:'A province/region.',dagestan:'A Russian republic.',tatarstan:'A Russian republic.',borat:'Very nice. But no.'}},

// ───────────────────────── SCIENCE ─────────────────────────
{id:'elements',cat:'Science',q:'Name a chemical element',a:`
1: Oxygen, Hydrogen, Carbon, Gold, Iron, Helium
2: Nitrogen, Silver, Copper, Sodium, Calcium, Lead, Uranium, Zinc, Aluminium/Aluminum, Neon, Chlorine, Mercury, Platinum, Potassium, Magnesium, Silicon, Sulfur/Sulphur, Lithium, Tin, Titanium, Nickel, Plutonium
3: Fluorine, Argon, Phosphorus, Iodine, Cobalt, Chromium, Radon, Radium, Krypton, Xenon, Boron, Tungsten/Wolfram, Bromine, Arsenic, Manganese, Cesium/Caesium, Beryllium
4: Palladium, Selenium, Strontium, Barium, Bismuth, Cadmium, Gallium, Germanium, Vanadium, Zirconium, Antimony, Tellurium, Polonium, Francium, Rubidium, Osmium, Iridium, Thorium, Americium, Einsteinium, Californium, Curium, Molybdenum, Neptunium, Tantalum, Scandium, Indium, Thallium, Rhodium, Ruthenium, Astatine, Oganesson, Tennessine, Nobelium, Lawrencium, Mendelevium, Fermium, Berkelium, Neodymium
5: Yttrium, Ytterbium, Terbium, Erbium, Lanthanum, Cerium, Praseodymium, Promethium, Samarium, Europium, Gadolinium, Dysprosium, Holmium, Thulium, Lutetium, Hafnium, Rhenium, Niobium, Technetium, Actinium, Protactinium, Rutherfordium, Dubnium, Seaborgium, Bohrium, Hassium, Meitnerium, Darmstadtium, Roentgenium, Copernicium, Nihonium, Flerovium, Moscovium, Livermorium`,
 no:{water:'A compound (H₂O).',steel:'An alloy of iron and carbon.',bronze:'An alloy.',brass:'An alloy.',air:'A mixture of gases.',vibranium:'Fictional, sadly.',adamantium:'Fictional.',kryptonite:'Fictional.',unobtainium:'Fictional.',salt:'A compound (NaCl).'}},

{id:'planets',cat:'Science',q:'Name a planet or dwarf planet in our solar system',a:`
1: Mars, Jupiter, Earth, Saturn
2: Venus, Mercury, Neptune, Uranus
3: Pluto
4: Ceres, Eris
5: Makemake, Haumea`,
 no:{sun:'That\'s a star!',moon:'A natural satellite, not a planet.',nibiru:'Doesn\'t exist.',planetx:'Hypothetical (Planet Nine is still unconfirmed).',planetnine:'Hypothetical — not yet found.',sedna:'Only a dwarf-planet candidate.',vulcan:'A disproven 19th-century hypothesis.'}},

{id:'moons',cat:'Science',q:'Name a moon in our solar system',a:`
1: The Moon/Moon/Luna, Titan, Europa
2: Io, Ganymede, Callisto, Phobos, Deimos, Enceladus, Triton, Charon
3: Mimas, Iapetus, Rhea, Dione, Tethys, Miranda, Oberon, Titania, Hyperion
4: Ariel, Umbriel, Amalthea, Nereid, Proteus, Pandora, Prometheus, Phoebe, Janus, Epimetheus, Puck, Nix, Hydra, Kerberos, Styx, Dysnomia, Thebe, Himalia, Metis
5: Adrastea, Pan, Atlas, Daphnis, Helene, Telesto, Calypso, Cordelia, Ophelia, Bianca, Cressida, Desdemona, Juliet, Portia, Rosalind, Belinda, Perdita, Mab, Cupid, Sycorax, Caliban, Prospero, Setebos, Naiad, Thalassa, Despina, Galatea, Larissa, Halimede, Sao, Psamathe, Neso, Leda, Elara, Lysithea, Carme, Ananke, Pasiphae, Sinope, Hiiaka/Hi'iaka, Namaka, Vanth, Weywot, Ymir, Skathi, Kiviuq, Paaliaq, Siarnaq, Tarvos, Mundilfari, Suttungr, Thrymr, Narvi, Albiorix, Erriapus, Ijiraq, Dactyl, Ilmare, Actaea, Xiangliu`,
 no:{deathstar:'That\'s no moon.',endor:'Fictional (forest moon).',pandora:'Real, actually — try again, it counts!'}},

{id:'bones',cat:'Science',q:'Name a bone in the human body',a:`
1: Femur/Thigh bone, Skull/Cranium, Rib/Ribs, Tibia/Shin bone/Shinbone, Humerus, Vertebra/Vertebrae/Spine/Backbone
2: Fibula, Radius, Ulna, Pelvis/Hip bone/Hipbone, Clavicle/Collarbone/Collar bone, Scapula/Shoulder blade, Sternum/Breastbone, Mandible/Jawbone/Jaw, Patella/Kneecap, Coccyx/Tailbone
3: Stapes/Stirrup, Incus/Anvil, Malleus/Hammer, Sacrum, Phalanges/Phalanx, Metacarpal/Metacarpals, Metatarsal/Metatarsals, Carpal/Carpals, Tarsal/Tarsals, Maxilla, Hyoid, Atlas, Axis, Ilium, Ischium, Pubis, Talus, Calcaneus/Heel bone
4: Zygomatic/Cheekbone, Nasal bone, Frontal bone/Frontal, Parietal, Occipital, Temporal, Sphenoid, Ethmoid, Vomer, Lacrimal, Palatine, Scaphoid, Lunate, Cuboid, Navicular
5: Triquetrum, Pisiform, Trapezium, Trapezoid, Capitate, Hamate, Cuneiform, Inferior nasal concha/Nasal concha, Sesamoid`,
 no:{funnybone:'Not a bone — it\'s the ulnar nerve!',cartilage:'Connective tissue, not bone.',wishbone:'Birds only (the furcula).'}},

{id:'organs',cat:'Science',q:'Name an organ of the human body',a:`
1: Heart, Brain, Lungs/Lung, Liver, Kidney/Kidneys, Stomach, Skin
2: Intestines/Intestine/Gut/Bowel, Small intestine, Large intestine/Colon, Pancreas, Spleen, Bladder/Urinary bladder, Eye/Eyes, Gallbladder, Appendix
3: Thyroid, Esophagus/Oesophagus, Uterus/Womb, Ovary/Ovaries, Prostate, Tongue, Larynx/Voice box, Trachea/Windpipe, Testes/Testicles/Testicle
4: Thymus, Adrenal gland/Adrenals/Adrenal, Pituitary gland/Pituitary, Pineal gland/Pineal, Hypothalamus, Duodenum, Diaphragm, Pharynx, Rectum
5: Mesentery, Interstitium, Placenta, Parathyroid, Cerebellum, Tonsils/Tonsil`,
 no:{blood:'A tissue, not an organ.',bone:'Bones are organs-ish, but pick a specific organ.',muscle:'A tissue type.'}},

{id:'constellations',cat:'Science',q:'Name one of the 88 constellations',a:`
1: Orion, Ursa Major, Leo, Scorpius/Scorpio, Cassiopeia
2: Ursa Minor, Taurus, Gemini, Cancer, Virgo, Libra, Sagittarius, Capricornus/Capricorn, Aquarius, Pisces, Aries, Andromeda, Pegasus, Draco, Cygnus, Perseus, Hercules, Lyra, Crux/Southern Cross
3: Canis Major, Canis Minor, Aquila, Centaurus, Bootes/Boötes, Cepheus, Auriga, Ophiuchus, Hydra, Phoenix, Corona Borealis, Lepus, Monoceros, Delphinus, Carina, Lupus
4: Columba, Corvus, Crater, Sagitta, Vulpecula, Lacerta, Lynx, Leo Minor, Camelopardalis, Coma Berenices, Canes Venatici, Corona Australis, Triangulum, Eridanus, Cetus, Pavo, Grus, Tucana, Ara, Vela, Puppis, Pyxis, Serpens, Scutum, Equuleus, Piscis Austrinus, Musca, Sextans, Fornax
5: Antlia, Apus, Caelum, Chamaeleon, Circinus, Dorado, Horologium, Hydrus, Indus, Mensa, Microscopium, Norma, Octans, Pictor, Reticulum, Sculptor, Telescopium, Triangulum Australe, Volans`,
 no:{bigdipper:'An asterism inside Ursa Major — not a constellation itself.',littledipper:'An asterism in Ursa Minor.',pleiades:'A star cluster in Taurus.',orionsbelt:'An asterism inside Orion.',summertriangle:'An asterism.',argonavis:'Split into Carina, Puppis and Vela in the 1750s.'}},

// ───────────────────────── NATURE ─────────────────────────
{id:'dogs',cat:'Nature',q:'Name a dog breed',a:`
1: Labrador Retriever/Labrador/Lab, Golden Retriever, German Shepherd/Alsatian, Poodle, Bulldog/English Bulldog, Beagle, Chihuahua, Siberian Husky/Husky, Pug
2: Dachshund/Sausage dog/Wiener dog, Rottweiler, Boxer, Dalmatian, Great Dane, Corgi/Pembroke Welsh Corgi, Shih Tzu, Yorkshire Terrier/Yorkie, Border Collie, Collie/Rough Collie, Doberman/Dobermann/Doberman Pinscher, Pit Bull/Pitbull/American Pit Bull Terrier, French Bulldog/Frenchie, Pomeranian, Greyhound, Saint Bernard/St Bernard, Maltese, Cocker Spaniel, Jack Russell Terrier/Jack Russell, Bichon Frise, Shiba Inu/Shiba, Bernese Mountain Dog/Bernese, Australian Shepherd/Aussie
3: Basset Hound, Bloodhound, Whippet, Akita, Chow Chow, Samoyed, Alaskan Malamute/Malamute, Newfoundland, Mastiff, Bull Terrier, Staffordshire Bull Terrier/Staffy, Schnauzer, Weimaraner, Vizsla, Irish Setter, English Setter, Springer Spaniel/English Springer Spaniel, Cavalier King Charles Spaniel/King Charles Spaniel/Cavalier, West Highland White Terrier/Westie, Scottish Terrier/Scottie, Shetland Sheepdog/Sheltie, Boston Terrier, Afghan Hound, Old English Sheepdog, Lhasa Apso, Papillon, Cane Corso, Rhodesian Ridgeback, Labradoodle, Cockapoo, Goldendoodle, Havanese, Miniature Pinscher, Pekingese, Shar Pei, Great Pyrenees, Airedale Terrier/Airedale, Border Terrier, Italian Greyhound, Bullmastiff, Basenji, Saluki, Belgian Malinois/Malinois, Australian Cattle Dog/Blue Heeler/Heeler
4: Borzoi, Irish Wolfhound, Scottish Deerhound/Deerhound, Leonberger, Komondor, Puli, Kuvasz, Briard, Bouvier des Flandres/Bouvier, Bedlington Terrier, Dandie Dinmont Terrier, Schipperke, Keeshond, Affenpinscher, Brussels Griffon, Chinese Crested, Xoloitzcuintli/Xolo, Pharaoh Hound, Ibizan Hound, Portuguese Water Dog, Chesapeake Bay Retriever, Flat-Coated Retriever, Nova Scotia Duck Tolling Retriever/Toller, Brittany, English Pointer/Pointer, German Shorthaired Pointer, Coonhound/Bluetick Coonhound, Redbone Coonhound, Plott Hound, Tibetan Mastiff, Tibetan Terrier, Jindo, Dogo Argentino, Presa Canario, Anatolian Shepherd/Kangal, Caucasian Shepherd, Maremma, Beauceron, Catahoula, Kelpie, Lagotto Romagnolo, Spinone Italiano, Bergamasco, Coton de Tulear, Norwich Terrier, Norfolk Terrier, Cairn Terrier, Skye Terrier, Manchester Terrier, Rat Terrier, Kerry Blue Terrier, Soft-Coated Wheaten Terrier/Wheaten Terrier, Welsh Terrier, Irish Terrier, Foxhound, Harrier, Clumber Spaniel, Sussex Spaniel, Boykin Spaniel, Welsh Springer Spaniel, Cardigan Welsh Corgi, Swedish Vallhund, Norwegian Elkhound, Finnish Spitz, Entlebucher, Greater Swiss Mountain Dog, Eurasier, Japanese Chin, Tosa
5: Mudi, Norwegian Lundehund/Lundehund, Peruvian Inca Orchid, Thai Ridgeback, Catalburun, Chinook, Stabyhoun, Drever, Kooikerhondje, Sapsali, Azawakh, Sloughi, Otterhound, Kai Ken, Lowchen/Löwchen, Telomian, Hovawart, Appenzeller, Icelandic Sheepdog, Sealyham Terrier, Lakeland Terrier, Field Spaniel, Petit Basset Griffon Vendeen/PBGV, Bracco Italiano, Cirneco dell'Etna, Pumi, Karelian Bear Dog`,
 no:{wolf:'A wild species, not a breed.',dingo:'A wild dog, not a breed.',coyote:'Wild canid.',mutt:'Lovely, but not a breed.'}},

{id:'cats',cat:'Nature',q:'Name a species of wild cat',a:`
1: Lion, Tiger, Cheetah, Leopard, Jaguar
2: Cougar/Puma/Mountain Lion, Snow Leopard, Lynx, Bobcat, Ocelot, Black Panther/Panther
3: Clouded Leopard, Serval, Caracal, Wildcat/European Wildcat/African Wildcat, Sand Cat, Margay, Jaguarundi
4: Fishing Cat, Pallas's Cat/Pallas Cat/Manul, Iberian Lynx, Canada Lynx, Eurasian Lynx, Black-footed Cat, Kodkod/Guina, Oncilla, Geoffroy's Cat/Geoffroys Cat, Rusty-spotted Cat, Asian Golden Cat, African Golden Cat, Marbled Cat, Jungle Cat, Leopard Cat, Andean Mountain Cat/Andean Cat, Pampas Cat
5: Bay Cat/Bornean Bay Cat, Flat-headed Cat, Sunda Clouded Leopard, Iriomote Cat, Chinese Mountain Cat, Sunda Leopard Cat, Sabertooth/Smilodon/Saber-toothed cat`,
 no:{housecat:'Domesticated.',liger:'A hybrid, not a species.',tigon:'A hybrid.',hyena:'Closer to mongooses than cats!',fossa:'Cat-like but in its own family.',civet:'Not a true cat.'}},

{id:'clouds',cat:'Nature',q:'Name a type of cloud',a:`
1: Cumulus, Cirrus, Stratus, Cumulonimbus/Thundercloud/Storm cloud
2: Nimbus, Altostratus, Altocumulus, Cirrostratus, Cirrocumulus, Nimbostratus, Stratocumulus
3: Mammatus, Lenticular/Lenticularis, Fog, Contrail, Noctilucent, Anvil/Incus, Shelf cloud, Funnel cloud
4: Wall cloud, Roll cloud, Pileus/Cap cloud, Kelvin-Helmholtz/Fluctus/Wave cloud, Asperitas/Undulatus asperatus, Pyrocumulus/Fire cloud/Flammagenitus, Nacreous/Polar stratospheric/Mother of pearl, Arcus, Virga, Castellanus, Fractus, Morning Glory, Fallstreak hole/Hole punch cloud/Cavum
5: Floccus, Spissatus, Uncinus, Fibratus, Humilis, Mediocris, Congestus, Calvus, Capillatus, Pannus, Velum, Tuba, Praecipitatio, Murus, Cauda, Homogenitus, Cataractagenitus, Silvagenitus, Translucidus, Opacus, Duplicatus, Radiatus, Lacunosus, Intortus, Vertebratus`,
 no:{smoke:'Not a cloud (though pyrocumulus counts!).',rain:'That\'s what comes out of them.'}},

{id:'flightless',cat:'Nature',q:'Name a flightless bird (living or extinct)',a:`
1: Penguin, Ostrich, Emu, Kiwi
2: Dodo, Cassowary, Rhea, Kakapo, Emperor Penguin, King Penguin
3: Moa, Takahe, Great Auk, Elephant bird, Steamer duck, Weka, Flightless cormorant/Galapagos cormorant, Adelie Penguin/Adélie Penguin, Gentoo Penguin, Chinstrap Penguin, Macaroni Penguin, Rockhopper Penguin, Little Penguin/Fairy Penguin/Little Blue Penguin, Galapagos Penguin, Humboldt Penguin, African Penguin, Magellanic Penguin, Yellow-eyed Penguin
4: Inaccessible Island Rail, Kagu, Aptornis/Adzebill, Dromornis/Thunder bird, Terror bird/Phorusrhacid, Hesperornis, Gastornis, Solitaire/Rodrigues solitaire, Haast's eagle?
5: Kiwi chicks? , Lord Howe woodhen/Woodhen, Henderson crake, Okinawa rail, Guam rail, Calayan rail, Snares penguin, Fiordland penguin, Erect-crested penguin, Royal penguin`,
 no:{chicken:'Chickens can fly — just not far or well.',turkey:'Wild turkeys fly quite well!',peacock:'Peafowl can fly.',haasteagle:'An enormous flyer, actually.',bat:'A mammal, and it flies.'}},

{id:'trees',cat:'Nature',q:'Name a type of tree',a:`
1: Oak, Pine, Maple, Birch, Palm, Willow, Apple
2: Spruce, Fir, Cedar, Elm, Ash, Beech, Redwood, Sequoia, Cherry, Chestnut, Walnut, Poplar, Cypress, Eucalyptus, Sycamore, Mahogany, Teak, Baobab, Olive, Banyan, Yew
3: Hemlock, Larch, Hazel, Hawthorn, Holly, Linden/Lime/Basswood, Alder, Aspen, Juniper, Magnolia, Dogwood, Hickory, Rowan/Mountain ash, Plum, Pear, Peach, Lemon, Orange, Fig, Mango, Joshua tree, Dragon tree/Dragon blood tree, Acacia, Ebony, Rubber tree, Cork oak, Ginkgo, Monkey puzzle, Jacaranda, Hornbeam, Sassafras, Catalpa, Mulberry, Tamarind, Avocado, Coconut, Cottonwood
4: Sweetgum, Tulip tree, Black locust/Locust, Honey locust, Horse chestnut/Buckeye, Persimmon, Pawpaw, Tupelo, Kapok/Ceiba, Balsa, Sandalwood, Rosewood, Neem, Mangrove, Wollemi pine, Bristlecone pine, Ironwood, Tree of heaven/Ailanthus, Paulownia, Medlar, Quince, Elder/Elderberry, Blackthorn/Sloe, Whitebeam, Serviceberry, Sumac, Osage orange, Hackberry, Boxelder, Laburnum, Dawn redwood, Bald cypress
5: Quandong, Ombu, Kauri, Totara, Rimu, Pohutukawa, Jarrah, Karri, Sal, Deodar, Zelkova, Katsura, Wingnut, Yellowwood, Mopane, Marula, Moringa, Brazil nut, Coolibah, Cecropia, Idigbo, Wenge`,
 no:{christmas:'Usually a fir, spruce or pine. Name the species!',christmastree:'Usually a fir, spruce or pine. Name the species!',bamboo:'Technically a grass!',banana:'A giant herb — no woody trunk.',bush:'Not a tree.',shrub:'Not a tree.'}},

{id:'sharks',cat:'Nature',q:'Name a species of shark',a:`
1: Great White/White shark, Hammerhead, Tiger shark/Tiger
2: Whale shark, Bull shark, Mako/Shortfin mako, Basking shark, Nurse shark, Megalodon, Blue shark, Lemon shark
3: Thresher, Goblin shark, Greenland shark, Blacktip/Blacktip reef shark, Oceanic whitetip/Whitetip, Reef shark, Wobbegong, Angel shark, Dogfish/Spiny dogfish, Sand tiger, Cookiecutter, Megamouth, Frilled shark, Leopard shark, Zebra shark, Bamboo shark
4: Sixgill/Bluntnose sixgill, Sevengill, Porbeagle, Salmon shark, Silky shark, Dusky shark, Sandbar shark, Epaulette shark, Horn shark, Port Jackson shark, Catshark, Swell shark, Lantern shark, Sleeper shark, Bonnethead, Ganges shark, Galapagos shark, Copper shark/Bronze whaler, Spinner shark, Blacknose shark
5: Pyjama shark, Crocodile shark, Velvet belly, Kitefin, Pocket shark, Ninja lanternshark, Sawshark/Saw shark, Gulper shark, Tawny nurse shark, Carpet shark, Helicoprion, Daggernose shark, Smalltooth sand tiger, Viper dogfish`,
 no:{killerwhale:'A dolphin, actually.',orca:'A dolphin, not a shark.',stingray:'A ray — cousin, not shark.',sawfish:'A ray, despite the name.',whale:'A mammal.'}},

{id:'dinos',cat:'Nature',q:'Name a dinosaur',a:`
1: Tyrannosaurus/T rex/T-rex/Tyrannosaurus rex, Triceratops, Velociraptor/Raptor, Stegosaurus, Brachiosaurus
2: Diplodocus, Spinosaurus, Ankylosaurus, Allosaurus, Parasaurolophus, Iguanodon, Apatosaurus, Brontosaurus, Pachycephalosaurus, Dilophosaurus, Gallimimus, Compsognathus, Carnotaurus, Giganotosaurus, Archaeopteryx
3: Argentinosaurus, Oviraptor, Deinonychus, Utahraptor, Baryonyx, Maiasaura, Protoceratops, Styracosaurus, Edmontosaurus, Hadrosaurus, Plateosaurus, Coelophysis, Therizinosaurus, Microraptor, Troodon, Megalosaurus, Ceratosaurus, Corythosaurus, Albertosaurus, Mamenchisaurus, Kentrosaurus, Psittacosaurus, Carcharodontosaurus, Herrerasaurus, Eoraptor, Tarbosaurus, Indominus?
4: Gorgosaurus, Camarasaurus, Euoplocephalus, Ornithomimus, Struthiomimus, Giraffatitan, Dreadnoughtus, Patagotitan, Suchomimus, Irritator, Lambeosaurus, Sinosauropteryx, Yutyrannus, Guanlong, Dracorex, Stygimoloch, Nodosaurus, Amargasaurus, Saltasaurus, Majungasaurus, Torosaurus, Centrosaurus, Pentaceratops, Chasmosaurus, Pachyrhinosaurus, Daspletosaurus, Nanotyrannus, Sauropelta, Minmi, Mononykus, Kosmoceratops, Concavenator, Deinocheirus, Nigersaurus, Ouranosaurus, Muttaburrasaurus
5: Einiosaurus, Nasutoceratops, Zuniceratops, Leptoceratops, Alioramus, Dilong, Shuvuuia, Alvarezsaurus, Halszkaraptor, Epidexipteryx, Yi qi/Yi, Anchiornis, Rajasaurus, Australovenator, Masiakasaurus, Qianzhousaurus, Zhenyuanlong, Borealopelta, Gastonia, Gigantoraptor, Tianyulong, Heterodontosaurus, Lesothosaurus, Scelidosaurus, Spinophorosaurus, Bajadasaurus, Brachytrachelopan, Sarahsaurus, Pinacosaurus, Abelisaurus`,
 no:{pterodactyl:'A pterosaur — flying reptile, not a dinosaur.',pteranodon:'A pterosaur, not a dinosaur.',quetzalcoatlus:'A pterosaur.',mosasaurus:'A marine lizard, not a dinosaur.',plesiosaurus:'A marine reptile.',ichthyosaurus:'A marine reptile.',dimetrodon:'A synapsid — closer to mammals!',mammoth:'A mammal (and much later).',woollymammoth:'A mammal.',indominusrex:'Fictional.',indominus:'Fictional.',godzilla:'Fictional.',barney:'Debatable.',chicken:'Technically a dinosaur descendant… nice try.'}},

{id:'marsupials',cat:'Nature',q:'Name a marsupial',a:`
1: Kangaroo, Koala
2: Wallaby, Wombat, Opossum/Possum, Tasmanian devil, Sugar glider, Quokka
3: Bandicoot, Bilby, Numbat, Quoll, Thylacine/Tasmanian tiger, Wallaroo, Tree kangaroo, Pademelon, Potoroo, Bettong
4: Cuscus, Dunnart, Antechinus, Marsupial mole, Kowari, Kultarr, Monito del monte, Shrew opossum, Honey possum, Feathertail glider, Ringtail possum, Brushtail possum, Greater glider, Mahogany glider, Rock-wallaby
5: Ningaui, Planigale, Phascogale, Mulgara, Dibbler, Thylacoleo/Marsupial lion, Diprotodon, Procoptodon, Yapok/Water opossum, Mouse opossum, Woolly opossum, Quolls? `,
 no:{platypus:'A monotreme — it lays eggs!',echidna:'A monotreme.',raccoon:'A placental mammal.',sloth:'Placental.',lemur:'A primate.'}},

// ───────────────────────── FOOD & DRINK ─────────────────────────
{id:'pasta',cat:'Food & Drink',q:'Name a pasta shape',a:`
1: Spaghetti, Penne, Macaroni, Lasagne/Lasagna, Fettuccine/Fettucine, Ravioli
2: Linguine, Fusilli, Rigatoni, Farfalle/Bow tie/Bowtie, Tagliatelle, Tortellini, Ziti, Orzo/Risoni, Gnocchi, Conchiglie/Shells, Cannelloni, Vermicelli, Capellini/Angel hair, Rotini, Pappardelle
3: Orecchiette, Bucatini, Ditalini, Cavatappi, Gemelli, Radiatori, Paccheri, Agnolotti, Manicotti, Tortelloni, Campanelle, Fregola/Fregula, Mafaldine, Rotelle/Wagon wheels, Stelline, Anelli, Acini di pepe, Cavatelli, Trofie, Strozzapreti, Casarecce, Lumache, Tagliolini, Spaghettini, Pici
4: Garganelli, Mezzelune, Sacchetti, Cappelletti, Culurgiones, Corzetti, Malloreddus, Busiate, Calamarata, Mezze maniche, Cappellacci, Scialatielli, Bigoli, Testaroli, Pizzoccheri, Trenette, Bavette, Tortiglioni, Sedani, Lanterne, Creste di gallo, Gigli, Reginette, Maltagliati, Ditali
5: Su filindeu, Lorighittas, Foglie d'ulivo, Fazzoletti, Cencioni, Quadrefiore, Fiori, Lagane, Sagne, Fileja, Lumaconi, Tripoline, Ricciutelle, Gramigna, Passatelli, Stringozzi, Umbricelli, Chitarra/Spaghetti alla chitarra`,
 no:{ramen:'Noodles, but not pasta in the Italian sense.',udon:'A Japanese noodle.',couscous:'Technically pasta-adjacent, but not a shape. Close!'}},

{id:'cheese',cat:'Food & Drink',q:'Name a cheese',a:`
1: Cheddar, Mozzarella, Brie, Parmesan/Parmigiano Reggiano/Parmigiano, Swiss, Gouda, Feta
2: Camembert, Blue cheese/Blue, Stilton, Gorgonzola, Roquefort, Ricotta, Cottage cheese, Cream cheese, Monterey Jack/Jack, Pepper Jack, Colby, Provolone, Emmental/Emmentaler, Gruyere/Gruyère, Edam, Halloumi, Mascarpone, Manchego, Pecorino/Pecorino Romano, Havarti, American cheese/American, Goat cheese/Chevre/Chèvre
3: Burrata, Paneer, Jarlsberg, Wensleydale, Red Leicester, Double Gloucester, Comte/Comté, Raclette, Fontina, Asiago, Taleggio, Munster/Muenster, Limburger, Queso fresco, Cotija, Oaxaca, Port Salut, Boursin, Reblochon, Grana Padano, Stracciatella, Bocconcini, String cheese, Labneh, Quark, Neufchatel, Caerphilly, Lancashire, Cheshire, Leerdammer, Brunost/Gjetost/Brown cheese, Velveeta, Queso blanco
4: Epoisses/Époisses, Vacherin/Mont d'Or, Morbier, Tomme, Cantal, Saint-Nectaire, Pont-l'Eveque, Livarot, Beaufort, Abondance, Mimolette, Ossau-Iraty, Valencay, Crottin de Chavignol/Crottin, Brillat-Savarin, Saint-Agur, Fourme d'Ambert, Bleu d'Auvergne, Danish Blue/Danablu, Cambozola, Caciocavallo, Scamorza, Provola, Casu marzu, Stinking Bishop, Shropshire Blue, Cornish Yarg/Yarg, Sage Derby, Tilsit, Appenzeller, Sbrinz, Tete de Moine, Idiazabal, Mahon, Tetilla, Cabrales, Kashkaval, Sulguni, Kefalotyri, Kasseri, Graviera, Mizithra, Chaource, Langres, Maroilles
5: Bryndza, Oscypek, Pule, Milbenkase/Milbenkäse, Bitto, Castelmagno, Bagoss, Torta del Casar, Herve, Vieux-Boulogne, Rollot, Bethmale, Anthotyros, Paški sir/Pag cheese, Leipäjuusto/Squeaky cheese, Nabulsi, Akkawi, Chhena, Kalari, Chura, Rubing, Qula`,
 no:{tofu:'Bean curd, not cheese.',butter:'Dairy, but not cheese.',yogurt:'Dairy, but not cheese.'}},

{id:'fruit',cat:'Food & Drink',q:'Name a fruit',a:`
1: Apple, Banana, Orange, Strawberry, Grape, Mango, Pineapple, Watermelon
2: Pear, Peach, Cherry, Lemon, Lime, Blueberry, Raspberry, Kiwi/Kiwifruit, Plum, Melon, Cantaloupe, Grapefruit, Papaya, Coconut, Pomegranate, Apricot, Blackberry, Fig, Avocado, Tomato, Nectarine, Cranberry, Tangerine, Clementine, Mandarin, Passion fruit, Honeydew
3: Lychee/Litchi, Dragon fruit/Pitaya/Pitahaya, Guava, Persimmon, Date, Quince, Kumquat, Gooseberry, Elderberry, Mulberry, Boysenberry, Starfruit/Carambola, Jackfruit, Durian, Plantain, Blackcurrant/Currant, Redcurrant, Olive, Tamarind, Lingonberry, Cloudberry, Huckleberry, Acai/Açaí, Goji berry/Goji/Wolfberry, Kiwano/Horned melon, Yuzu, Satsuma, Blood orange, Pomelo
4: Rambutan, Mangosteen, Longan, Salak/Snake fruit, Cherimoya/Custard apple, Soursop/Graviola, Sapodilla, Feijoa, Loquat, Jabuticaba, Ackee, Breadfruit, Medlar, Pawpaw, Ugli fruit, Physalis/Cape gooseberry/Ground cherry, Tamarillo, Sloe, Cupuacu, Miracle fruit/Miracle berry, Buddha's hand, Bergamot, Calamansi, Jujube, Marionberry, Loganberry, Tayberry, Salmonberry, Sea buckthorn, Mamey/Mamey sapote, Langsat, Santol, Marula, Noni, Bilberry, Damson, Greengage, Mirabelle, Saskatoon berry
5: Cempedak, Lucuma, Pequi, Black sapote, Biriba/Rollinia, Bael, Wood apple, Ilama, Pulasan, Abiu, Atemoya, Carissa/Natal plum, Kei apple, Monstera deliciosa, Cocoplum, Ice cream bean, Mangaba, Salal, Jambolan, Mamoncillo, Duku, Gac, Kepel, Pitomba, Bignay`,
 no:{carrot:'A root vegetable.',potato:'A tuber.',rhubarb:'Botanically a vegetable (the stalk).',peanut:'A legume.'}},

{id:'spices',cat:'Food & Drink',q:'Name a herb or spice',a:`
1: Basil, Black pepper/Pepper/Peppercorn, Cinnamon, Oregano, Garlic, Parsley, Rosemary, Thyme, Paprika, Ginger
2: Cumin, Nutmeg, Turmeric, Mint, Sage, Dill, Coriander/Cilantro, Chili/Chilli/Chili powder, Cayenne, Clove/Cloves, Saffron, Vanilla, Bay leaf/Bay, Chives, Curry powder, Mustard seed/Mustard, Cardamom, Allspice, Star anise, Anise/Aniseed, Fennel, Lemongrass, Tarragon
3: Marjoram, Fenugreek, Sumac, Za'atar/Zaatar, Garam masala, Caraway, Celery seed, Juniper/Juniper berry, Mace, Lavender, Horseradish, Wasabi, Sesame, Poppy seed, Chervil, Lovage, Savory, Lemon balm, Borage, Sorrel, Sichuan pepper/Szechuan pepper, White pepper, Pink peppercorn, Smoked paprika, Asafoetida/Hing, Nigella/Kalonji/Black cumin, Galangal, Makrut lime leaf/Kaffir lime leaf, Curry leaf/Curry leaves, Five spice/Chinese five spice, Ras el hanout, Herbes de Provence, Shallot, Onion powder
4: Annatto/Achiote, Grains of paradise, Long pepper, Ajwain/Carom, Amchur/Mango powder, Epazote, Hyssop, Rue, Angelica, Mahlab, Black lime/Loomi, Shiso/Perilla, Culantro, Fingerroot, Cubeb, Mastic, Tonka bean, Woodruff, Wormwood, Costmary, Berbere, Dukkah, Baharat, Shichimi, Panch phoron, Hoja santa, Lemon verbena, Pandan
5: Kokum, Anardana, Kencur, Melegueta, Sansho, Grains of selim, Timut pepper, Voatsiperifery, Alligator pepper, Kaala namak/Kala namak, Sweet cicely, Silphium, Mitsuba, Rau ram/Vietnamese coriander, Sassafras/File/Filé`,
 no:{salt:'A mineral, not a herb or spice.',sugar:'Not a spice.',msg:'A seasoning, not a herb or spice.',ketchup:'A condiment.'}},

{id:'cocktails',cat:'Food & Drink',q:'Name a cocktail',a:`
1: Margarita, Mojito, Martini, Pina Colada/Piña Colada, Cosmopolitan/Cosmo
2: Old Fashioned, Manhattan, Daiquiri, Bloody Mary, Negroni, Mai Tai, Long Island Iced Tea, Moscow Mule, Gin and Tonic/G&T, Whiskey Sour/Whisky Sour, Tequila Sunrise, Sex on the Beach, Mimosa, Bellini, Aperol Spritz/Spritz, Caipirinha, Espresso Martini, White Russian, Black Russian, Screwdriver, Cuba Libre/Rum and Coke, Paloma, Sangria, Mint Julep, Tom Collins, Irish Coffee
3: Sidecar, Gimlet, French 75, Sazerac, Aviation, Pisco Sour, Dark 'n' Stormy/Dark and Stormy, Zombie, Hurricane, Singapore Sling, Mudslide, Grasshopper, Kir Royale/Kir, Bramble, Boulevardier, Americano, Amaretto Sour, Lemon Drop, Appletini, Fuzzy Navel, Blue Lagoon, Sea Breeze, Cape Codder, Salty Dog, Harvey Wallbanger, Rusty Nail, Godfather, Rob Roy, Michelada, Caesar/Bloody Caesar, Hot Toddy, Eggnog, Pimm's Cup/Pimms, Painkiller, Bahama Mama, Blue Hawaiian, Kamikaze, B-52, Brandy Alexander/Alexander, Penicillin, Paper Plane, Last Word, Vesper, Gibson, Gin Fizz/Ramos Gin Fizz, Bee's Knees, Pornstar Martini/Passion Fruit Martini
4: Corpse Reviver, Clover Club, Hanky Panky, Southside, Jungle Bird, Naked and Famous, Gold Rush, Jack Rose, Mary Pickford, El Diablo, Vieux Carre/Vieux Carré, Stinger, Tuxedo, Martinez, Bijou, Brooklyn, Monkey Gland, Scofflaw, Hemingway Daiquiri, Blood and Sand, Ward Eight, Bay Breeze, Greyhound, Tom and Jerry, Sherry Cobbler, Bronx, Vieux Pontarlier, Garibaldi, Hugo, Black Velvet, Snowball, Pink Gin, Rum Punch, Planter's Punch, Navy Grog, Fog Cutter, Scorpion, Missionary's Downfall, Three Dots and a Dash, Saturn
5: Charlie Chaplin, Floradora, Toronto, Remember the Maine, Twentieth Century, Widow's Kiss, Pegu Club, Chrysanthemum, Jasmine, Oaxaca Old Fashioned, Trinidad Sour, Death in the Afternoon, Suffering Bastard, Chartreuse Swizzle, Pendennis Club, Fish House Punch, Clarified Milk Punch/Milk Punch`,
 no:{beer:'Not a cocktail.',wine:'Not a cocktail.',shandy:'Arguably a mixed drink, but not a cocktail. Arguably.'}},

{id:'bread',cat:'Food & Drink',q:'Name a type of bread',a:`
1: Baguette, Sourdough, Bagel, Croissant, Pita, Naan, Ciabatta, Brioche, Rye
2: Focaccia, Tortilla, Challah, Pretzel, Cornbread, Bun, Roll, English muffin, Pumpernickel, White bread, Whole wheat/Wholemeal, Garlic bread, Banana bread, Soda bread/Irish soda bread, Flatbread, Multigrain, Brown bread
3: Chapati/Roti, Paratha, Lavash, Matzo/Matzah, Injera, Arepa, Pandesal/Pan de sal, Bao, Panettone, Stollen, Pain de mie, Fougasse, Ficelle, Boule, Batard, Bialy, Crumpet, Scone, Biscuit, Hot cross bun, Kaiser roll, Milk bread/Shokupan/Hokkaido milk bread, Concha/Pan dulce, Bolillo, Pide, Simit, Khachapuri, Grissini/Breadsticks, Crispbread/Knackebrod/Knäckebröd, Damper, Puri, Bhatura, Kulcha, Pao de queijo/Cheese bread, Babka, Cottage loaf, Bloomer, Bap, Cob, Spelt bread, Ezekiel bread, Kugelhopf/Gugelhupf, Teacake, Fry bread, Johnnycake, Bannock
4: Sangak, Barbari, Taftoon, Mantou, Youtiao, Appam, Pane carasau, Zopf, Farl, Barmbrack, Bara brith, Lardy cake, Stottie, Pain d'epi/Epi, Kalach, Korovai, Borodinsky, Rugbrod/Rugbrød, Limpa, Pulla, Lefse, Tunnbrod, Piadina, Tigella, Pane di Altamura, Michetta, Laffa, Markook, Khubz, Taboon, Bammy, Coco bread, Hallulla, Marraqueta, Cemita, Telera, Pan de muerto, Rosca de reyes, Tsoureki, Lagana, Pogaca, Lepinja, Somun, Pogacha
5: Tortilla de rescoldo, Pan de yuca, Chipa, Kesra, Matlouh, Malawach, Jachnun, Kubaneh, Lahoh, Kitcha, Shoti, Tonis puri, Gyeongju bread, Kompyang, Roti john, Sheermal, Bakarkhani, Girda, Tchoureki, Pirozhki? `,
 no:{toast:'That\'s bread, cooked twice. Name the bread!',cake:'Different thing.',dosa:'A crepe/pancake.',pancake:'Not bread.'}},

// ───────────────────────── CULTURE ─────────────────────────
{id:'greek',cat:'Culture',q:'Name a Greek god, goddess or Titan',a:`
1: Zeus, Poseidon, Hades, Athena/Athene, Apollo, Aphrodite
2: Hera, Ares, Artemis, Hermes, Hephaestus/Hephaistos, Dionysus/Dionysos, Demeter, Persephone, Hestia, Eros, Nike, Cronus/Kronos/Cronos
3: Gaia/Gaea, Uranus/Ouranos, Rhea, Helios, Selene, Eos, Pan, Nemesis, Hecate/Hekate, Iris, Hypnos, Thanatos, Nyx, Chaos, Tyche, Asclepius/Asklepios, Morpheus, Atlas, Prometheus, Hebe, Themis, Mnemosyne, Oceanus/Okeanos, Tethys, Hyperion, Triton, Aeolus, Eris
4: Erebus, Tartarus, Aether, Hemera, Pontus, Ananke, Chronos, Phobos, Deimos, Harmonia, Hygieia, Panacea, Boreas, Zephyrus, Notus, Eurus, Proteus, Nereus, Amphitrite, Leto, Metis, Dione, Coeus, Phoebe, Crius, Iapetus, Theia, Epimetheus, Menoetius, Astraea, Enyo, Peitho, Plutus, Priapus, Hymenaeus/Hymen, Momus, Achelous, Thalassa, Styx, Lethe, Bia, Kratos, Zelus, Calliope, Clio, Erato, Euterpe, Melpomene, Polyhymnia, Terpsichore, Thalia, Urania, Clotho, Lachesis, Atropos, Psyche
5: Eileithyia, Asteria, Perses, Pallas, Palaemon, Leucothea, Glaucus, Brizo, Ceto, Phorcys, Thaumas, Eurybia, Hesperus, Eosphorus/Phosphorus, Aergia, Alastor, Algea, Amphillogiai, Apate, Dolos, Elpis, Eupheme, Geras, Hedone, Homonoia, Kakia, Koalemos, Lyssa, Moros, Oizys, Philotes, Pheme, Pseudologoi, Sophrosyne`,
 no:{hercules:'Heracles was a demigod hero (Hercules is the Roman name).',heracles:'A demigod hero, later deified — we\'ll call it a hero.',jupiter:'Roman — the Greek equivalent is Zeus.',mars:'Roman — the Greek equivalent is Ares.',venus:'Roman — the Greek equivalent is Aphrodite.',neptune:'Roman — the Greek equivalent is Poseidon.',medusa:'A gorgon, not a god.',achilles:'A mortal hero.',perseus:'A mortal (demigod) hero.',odysseus:'A mortal hero.'}},

{id:'norse',cat:'Culture',q:'Name a Norse god or goddess',a:`
1: Thor, Odin/Woden/Wotan, Loki
2: Freya/Freyja, Frigg/Frigga, Baldur/Balder/Baldr, Tyr/Týr, Heimdall/Heimdallr, Hel/Hela
3: Freyr/Frey, Bragi, Idun/Idunn/Iduna, Njord/Njörðr/Njordr, Vidar/Víðarr, Vali, Hodr/Hod/Hoder/Höðr, Sif, Skadi/Skaði, Ullr/Uller
4: Forseti, Aegir/Ægir, Ran, Mimir, Kvasir, Nanna, Eir, Saga, Gefjon/Gefion, Sigyn, Jord/Jörð, Hoenir, Lodurr, Vili, Ve, Bestla, Buri, Bor, Magni, Modi, Thrud, Hermod, Sol, Mani, Nott, Dagr
5: Lofn, Sjofn, Var, Vor, Syn, Hlin, Snotra, Gna, Fulla, Eostre/Ostara, Elli, Rind, Gerd/Gerðr, Gullveig, Hnoss, Gersemi, Hlodyn, Baduhenna`,
 no:{valhalla:'A hall, not a deity.',yggdrasil:'The world tree.',fenrir:'A wolf (monster), not a god.',jormungandr:'The world serpent.',ymir:'A primordial giant (jötunn).',valkyrie:'Choosers of the slain, not gods.',sleipnir:'Odin\'s horse.',surtr:'A fire giant.'}},

{id:'shakespeare',cat:'Culture',q:'Name a play by Shakespeare',a:`
1: Hamlet, Romeo and Juliet, Macbeth, Othello, King Lear, A Midsummer Night's Dream/Midsummer Night's Dream/Midsummer
2: Julius Caesar, The Tempest/Tempest, Much Ado About Nothing, Twelfth Night, The Merchant of Venice/Merchant of Venice, The Taming of the Shrew/Taming of the Shrew, As You Like It
3: Antony and Cleopatra, Richard III/Richard 3/Richard the Third, Henry V/Henry 5/Henry the Fifth, The Comedy of Errors/Comedy of Errors, The Winter's Tale/Winter's Tale, Measure for Measure, The Merry Wives of Windsor/Merry Wives of Windsor, Titus Andronicus, Coriolanus, Richard II/Richard 2/Richard the Second, All's Well That Ends Well, Love's Labour's Lost/Love's Labor's Lost/Loves Labours Lost, Henry IV/Henry 4/Henry the Fourth/Henry IV Part 1/Henry IV Part 2, Henry VIII/Henry 8/Henry the Eighth
4: Troilus and Cressida, Cymbeline, Pericles/Pericles Prince of Tyre, Timon of Athens, The Two Gentlemen of Verona/Two Gentlemen of Verona, King John, Henry VI/Henry 6/Henry the Sixth/Henry VI Part 1/Henry VI Part 2/Henry VI Part 3
5: The Two Noble Kinsmen/Two Noble Kinsmen, Edward III/Edward 3/Edward the Third, Sir Thomas More, Cardenio, Double Falsehood`,
 no:{doctorfaustus:'That\'s Marlowe.',faustus:'Marlowe.',thejewofmalta:'Marlowe.',volpone:'Ben Jonson.',sonnets:'Poems, not a play.',venusandadonis:'A poem, not a play.',westsidestory:'Inspired by Romeo and Juliet — not Shakespeare.'}},

{id:'instruments',cat:'Culture',q:'Name a musical instrument',a:`
1: Guitar, Piano, Drums/Drum/Drum kit, Violin, Flute, Trumpet, Saxophone/Sax
2: Cello, Bass guitar/Bass, Double bass/Upright bass/Contrabass, Clarinet, Trombone, Harp, Ukulele, Harmonica, Tuba, Oboe, Banjo, Accordion, Xylophone, Keyboard, Organ, Recorder, Viola, French horn/Horn, Tambourine, Triangle, Bagpipes, Synthesizer/Synth, Cymbal/Cymbals, Bongos/Bongo, Mandolin, Bassoon, Harpsichord, Electric guitar, Kazoo
3: Piccolo, Glockenspiel, Marimba, Vibraphone, Timpani/Kettle drum, Sitar, Didgeridoo, Bugle, Cornet, Euphonium, Sousaphone, Lute, Zither, Dulcimer, Steelpan/Steel drum, Maracas, Castanets, Cowbell, Djembe, Tabla, Conga, Cajon, Snare drum/Snare, Bass drum, Gong, Ocarina, Pan flute/Panpipes/Pan pipes, Theremin, Melodica, Concertina, Bodhran, Tin whistle/Penny whistle, Fiddle, Lyre, Harmonium, Celesta, Kalimba/Mbira/Thumb piano, Koto, Shamisen, Erhu, Balalaika, Bouzouki, Oud, Washboard, Jaw harp/Jew's harp/Mouth harp, Spoons, Handpan/Hang drum, Bagpipe, Hurdy-gurdy, English horn/Cor anglais, Flugelhorn, Tubular bells/Chimes, Wind chimes, Rainstick, Vuvuzela, Alphorn, Conch, Taiko, Clavichord, Keytar, Turntables
4: Mellotron, Pipa, Guzheng, Shakuhachi, Bansuri, Tanpura, Sarod, Santoor, Veena, Mridangam, Shehnai, Dhol, Darbuka/Doumbek, Riq, Qanun/Kanun, Ney, Duduk, Zurna, Uilleann pipes, Nyckelharpa, Hardanger fiddle, Kantele, Charango, Cuatro, Guiro, Claves, Agogo, Berimbau, Cuica, Surdo, Timbales, Contrabassoon, Alto horn, Baritone horn, Ophicleide, Serpent, Sackbut, Crumhorn, Shawm, Theorbo, Viola da gamba/Viol, Glass harmonica, Calliope, Carillon, Kaval, Gaida, Hulusi, Suona, Dizi, Sheng, Biwa, Gayageum, Morin khuur, Dombra, Kora, Ngoni, Balafon, Udu, Talking drum, Ondes Martenot, Waterphone, Clavinet, Sarangi
5: Valiha, Sansula, Haegeum, Daegeum, Kokyu, Sanxian, Yangqin, Ruan, Guqin, Bawu, Khene, Ranat, Saung, Kulintang, Gamelan, Angklung, Sasando, Tarogato, Bombarde, Cimbalom, Gusli, Domra, Bandura, Tambura, Saz, Kemenche, Tar, Kamancheh, Rebab, Rubab, Dutar, Komuz, Ektara, Dotara, Jal tarang, Nadaswaram, Thavil, Chenda, Pakhavaj, Ghatam, Kanjira, Morsing, Udukkai, Stroh violin, Octobass, Contrabass clarinet, Heckelphone, Sarrusophone, Tubax, Lituus, Cornamuse, Rackett, Gemshorn, Symphonium, Euphone, Cristal Baschet, Daxophone, Stylophone, Omnichord, Seaboard, Eigenharp, Laser harp`,
 no:{voice:'Technically your voice is an instrument… but name a built one.',microphone:'Records sound — doesn\'t make it.',speaker:'Plays sound back.'}},

{id:'painters',cat:'Culture',q:'Name a famous painter',person:true,a:`
1: Pablo Picasso/Picasso, Vincent van Gogh/Van Gogh, Leonardo da Vinci/Da Vinci/Leonardo, Michelangelo, Claude Monet/Monet, Rembrandt
2: Salvador Dali/Dali/Dalí, Frida Kahlo/Kahlo/Frida, Andy Warhol/Warhol, Henri Matisse/Matisse, Paul Cezanne/Cezanne/Cézanne, Pierre-Auguste Renoir/Renoir, Edgar Degas/Degas, Gustav Klimt/Klimt, Raphael, Johannes Vermeer/Vermeer, Sandro Botticelli/Botticelli, Caravaggio, Jackson Pollock/Pollock, Edvard Munch/Munch, Edouard Manet/Manet, Francisco Goya/Goya, Bob Ross, Banksy, Rene Magritte/Magritte, Jean-Michel Basquiat/Basquiat, Katsushika Hokusai/Hokusai, J M W Turner/Turner/William Turner, John Constable/Constable, Paul Gauguin/Gauguin, Wassily Kandinsky/Kandinsky, Mark Rothko/Rothko, Edward Hopper/Hopper, Georgia O'Keeffe/O'Keeffe/Okeeffe, Georges Seurat/Seurat, Titian, Peter Paul Rubens/Rubens
3: El Greco, Diego Velazquez/Velazquez/Velázquez, Hieronymus Bosch/Bosch, Pieter Bruegel/Bruegel/Brueghel, Albrecht Durer/Durer/Dürer, Hans Holbein/Holbein, Jan van Eyck/Van Eyck, Thomas Gainsborough/Gainsborough, Joshua Reynolds/Reynolds, David Hockney/Hockney, Francis Bacon, Lucian Freud, Roy Lichtenstein/Lichtenstein, Keith Haring/Haring, Piet Mondrian/Mondrian, Joan Miro/Miro/Miró, Marc Chagall/Chagall, Paul Klee/Klee, Amedeo Modigliani/Modigliani, Egon Schiele/Schiele, Henri de Toulouse-Lautrec/Toulouse-Lautrec, Camille Pissarro/Pissarro, Mary Cassatt/Cassatt, James McNeill Whistler/Whistler, John Singer Sargent/Sargent, Winslow Homer, Andrew Wyeth/Wyeth, Norman Rockwell/Rockwell, Willem de Kooning/De Kooning, Diego Rivera/Rivera, Fernando Botero/Botero, Yayoi Kusama/Kusama, Damien Hirst/Hirst, Gerhard Richter/Richter, Eugene Delacroix/Delacroix, Jacques-Louis David, Gustave Courbet/Courbet, Artemisia Gentileschi/Gentileschi, Canaletto, Giotto, William Blake/Blake, Caspar David Friedrich, Alfons Mucha/Alphonse Mucha/Mucha, Kazimir Malevich/Malevich, Rene?
4: Berthe Morisot/Morisot, Alfred Sisley/Sisley, Theodore Gericault/Gericault, Jean-Auguste-Dominique Ingres/Ingres, Jean-Francois Millet/Millet, Camille Corot/Corot, Antoine Watteau/Watteau, Jean-Honore Fragonard/Fragonard, Francois Boucher/Boucher, Nicolas Poussin/Poussin, Claude Lorrain/Lorrain, Tintoretto, Paolo Veronese/Veronese, Fra Angelico, Andrea Mantegna/Mantegna, Giovanni Bellini, Giorgione, Correggio, Parmigianino, Bronzino, Pontormo, Frans Hals/Hals, Jan Steen/Steen, Jacob van Ruisdael/Ruisdael, Giovanni Battista Tiepolo/Tiepolo, Dante Gabriel Rossetti/Rossetti, John Everett Millais/Millais, John William Waterhouse/Waterhouse, Edward Burne-Jones/Burne-Jones, Albert Bierstadt/Bierstadt, Thomas Cole, Frederic Edwin Church, Jose Clemente Orozco/Orozco, David Alfaro Siqueiros/Siqueiros, Rufino Tamayo/Tamayo, Anselm Kiefer/Kiefer, Takashi Murakami/Murakami, Tamara de Lempicka/Lempicka, Lucio Fontana/Fontana, Cy Twombly/Twombly, Helen Frankenthaler/Frankenthaler, Agnes Martin, Ilya Repin/Repin, Ivan Aivazovsky/Aivazovsky, Utagawa Hiroshige/Hiroshige, Hilma af Klint/Af Klint, Edvard? , Georges Braque/Braque, Fernand Leger/Leger/Léger, Juan Gris, Max Ernst/Ernst, Giorgio de Chirico/De Chirico, Francis Picabia/Picabia, Marcel Duchamp/Duchamp, Andre Derain/Derain, Maurice de Vlaminck/Vlaminck, Raoul Dufy/Dufy, Pierre Bonnard/Bonnard, Edouard Vuillard/Vuillard, Odilon Redon/Redon, Gustave Moreau/Moreau, Henri Rousseau/Rousseau, Amrita Sher-Gil/Sher-Gil, Raja Ravi Varma/Ravi Varma
5: Hans Memling/Memling, Rogier van der Weyden/Van der Weyden, Robert Campin/Campin, Petrus Christus, Duccio, Simone Martini, Cimabue, Masaccio, Piero della Francesca, Paolo Uccello/Uccello, Filippo Lippi, Domenico Ghirlandaio/Ghirlandaio, Perugino, Luca Signorelli/Signorelli, Lorenzo Lotto/Lotto, Sofonisba Anguissola/Anguissola, Lavinia Fontana, Judith Leyster/Leyster, Rachel Ruysch/Ruysch, Adriaen Brouwer/Brouwer, Elisabeth Vigee Le Brun/Vigee Le Brun, Angelica Kauffman/Kauffman, Rosa Bonheur/Bonheur, Arkhip Kuindzhi/Kuindzhi, Isaac Levitan/Levitan, Akseli Gallen-Kallela/Gallen-Kallela, Vilhelm Hammershoi/Hammershoi/Hammershøi, Peder Severin Kroyer/Kroyer, Joaquin Sorolla/Sorolla, Ito Jakuchu/Jakuchu, Sesshu, Xu Beihong, Qi Baishi, Zhang Daqian, Bhupen Khakhar, Tyeb Mehta, Leonora Carrington/Carrington, Remedios Varo/Varo, Wifredo Lam, Tarsila do Amaral/Tarsila`,
 no:{rodin:'A sculptor.',donatello:'A sculptor (and a turtle).',bernini:'Mostly a sculptor/architect.',michaelangelo:'Close — it\'s spelled Michelangelo!'}},

{id:'presidents',cat:'Culture',q:'Name a US president',a:`
1: George Washington/Washington, Abraham Lincoln/Lincoln/Abe Lincoln, Barack Obama/Obama, Donald Trump/Trump, Joe Biden/Biden, John F Kennedy/JFK/Kennedy, Franklin D Roosevelt/FDR/Franklin Roosevelt, Theodore Roosevelt/Teddy Roosevelt/Teddy
2: Thomas Jefferson/Jefferson, Ronald Reagan/Reagan, Bill Clinton/Clinton, George W Bush/Dubya/George Bush/W Bush, George H W Bush/Bush Sr/George Bush Sr, Richard Nixon/Nixon, Jimmy Carter/Carter, Dwight D Eisenhower/Eisenhower/Ike, Harry S Truman/Truman/Harry Truman, John Adams, Lyndon B Johnson/LBJ/Lyndon Johnson, Gerald Ford/Ford, Andrew Jackson/Jackson, James Madison/Madison, Ulysses S Grant/Grant/Ulysses Grant
3: James Monroe/Monroe, John Quincy Adams/JQA, Woodrow Wilson/Wilson, Herbert Hoover/Hoover, Calvin Coolidge/Coolidge, William Howard Taft/Taft, William McKinley/McKinley, Andrew Johnson, James K Polk/Polk/James Polk, Grover Cleveland/Cleveland, Warren G Harding/Harding/Warren Harding, Martin Van Buren/Van Buren
4: William Henry Harrison, Benjamin Harrison, John Tyler/Tyler, Zachary Taylor/Taylor, Millard Fillmore/Fillmore, Franklin Pierce/Pierce, James Buchanan/Buchanan, Rutherford B Hayes/Hayes, James A Garfield/Garfield, Chester A Arthur/Chester Arthur/Arthur`,
 amb:{adams:'Which Adams? John or John Quincy?',roosevelt:'Which Roosevelt — Theodore or Franklin?',harrison:'Which Harrison — William Henry or Benjamin?',johnson:'Which Johnson — Andrew or Lyndon?',bush:'Which Bush — George W. or George H. W.?'},
 no:{benjaminfranklin:'Never president!',franklin:'Benjamin Franklin was never president. (Franklin Roosevelt? Say the full name.)',hamilton:'Treasury Secretary, never president.',kamalaharris:'Vice President.',harris:'Vice President.',cheney:'Vice President.',alexanderhamilton:'Never president.'}},

{id:'currencies',cat:'Culture',q:'Name a currency (current or historic)',a:`
1: Dollar/US dollar, Euro, Pound/Pound sterling/British pound/Sterling, Yen
2: Peso, Rupee, Yuan/Renminbi/RMB, Franc/Swiss franc, Ruble/Rouble, Won, Canadian dollar, Australian dollar, Krona, Krone, Real, Rand, Lira, Bitcoin
3: Dirham, Dinar, Shekel/New shekel/Sheqel, Baht, Ringgit, Rupiah, Dong, Zloty, Forint, Koruna, Riyal/Rial, Lev, Leu, Kuna, Peseta, Drachma, Deutsche Mark/Mark/Deutschmark, Guilder, Escudo, Schilling, Taka, Naira, Shilling, Cedi, Kwacha, Birr, Ducat, Doubloon, Denarius, Sestertius, Florin
4: Hryvnia, Tenge, Som, Manat, Lari, Dram, Tugrik, Kip, Riel, Kyat, Afghani, Ngultrum, Rufiyaa, Pula, Loti, Lilangeni, Dalasi, Leone, Ariary, Ouguiya, Kwanza, Nakfa, Metical, Colon/Colón, Cordoba/Córdoba, Lempira, Quetzal, Balboa, Bolivar/Bolívar, Sol, Boliviano, Guarani, Gourde, Pataca, Denar, Convertible mark, Bezant, Thaler, Groat, Farthing, Sovereign, Livre, Reichsmark, Ecu
5: Paanga/Pa'anga, Tala, Vatu, Kina, Dobra, Ekwele, Sucre, Austral, Inti, Zaire, Cruzeiro, Cruzado, Karbovanets, Talonas, Kroon, Lats, Litas, Tolar, Markka, Punt, Scudo, Real de a ocho/Piece of eight, Tetradrachm, Obol, Stater, Solidus, Mon, Ryo, Wampum`,
 no:{cent:'A subunit — name the currency.',penny:'A coin/subunit.',gold:'A commodity, not a currency.',vbucks:'In-game currency…  we\'ll allow it in spirit, not in points.'}},

{id:'carbrands',cat:'Culture',q:'Name a car brand (current or defunct)',a:`
1: Toyota, Ford, BMW, Honda, Mercedes-Benz/Mercedes/Merc/Benz, Tesla, Ferrari, Chevrolet/Chevy, Audi, Volkswagen/VW
2: Nissan, Hyundai, Kia, Porsche, Lamborghini, Jeep, Dodge, Subaru, Mazda, Volvo, Lexus, Jaguar, Land Rover/Range Rover, Fiat, Peugeot, Renault, Mitsubishi, Cadillac, Bentley, Rolls-Royce/Rolls Royce, Aston Martin, Maserati, Bugatti, Mini, Buick, GMC, Chrysler, Lincoln, Acura, Infiniti, Suzuki, McLaren, Alfa Romeo, Citroen/Citroën, Skoda/Škoda, Seat, Opel, Vauxhall, Ram, Rivian, Lotus
3: Koenigsegg, Pagani, Genesis, Lucid, Polestar, BYD, Geely, Dacia, Lada, Tata, Mahindra, Proton, Holden, Saab, Pontiac, Oldsmobile, Plymouth, Saturn, Hummer, DeLorean, Smart, Daihatsu, Isuzu, Scion, Mercury, Cupra, Lancia, Abarth, Rover, MG, Morgan, Caterham, TVR, Trabant, Datsun, Maybach, Austin, Triumph, Daewoo, Fisker, Shelby, Rimac, NIO, Xpeng, Chery, Great Wall, SsangYong/KG Mobility, Studebaker, Packard, Tucker, Edsel, AMC, Yugo, Alpine, DS
4: Perodua, Spyker, Noble, Ariel, Bristol, Wartburg, Hispano-Suiza, Li Auto, Haval, Hongqi, Changan, Karma, Hudson, Nash, Duesenberg, Cord, Auburn, Pierce-Arrow, Vector, Saleen, SSC, Hennessey, Zenvo, W Motors, De Tomaso, Iso, Bizzarrini, Autobianchi, Innocenti, Simca, Talbot, Panhard, Facel Vega, Matra, Venturi, Borgward, NSU, Horch, Wiesmann, Morris, Riley, Wolseley, Hillman, Sunbeam, Humber, Jensen, Reliant, AC, Austin-Healey/Healey, Lagonda, Daimler, Zastava, Moskvitch, GAZ/Volga, ZIL, UAZ, Tatra, FSO, Aro, Holden, Lynk & Co, Zeekr, Aiways, Togg
5: Armstrong Siddeley, Alvis, Lanchester, Singer, Standard, Oltcit, Polski Fiat, Aero, Gumpert/Apollo, Artega, Melkus, Isdera, Monteverdi, Sbarro, Laraki, Arash, Keating, Vencer, Savage Rivale, Trion, Rezvani, Czinger, Puritalia, Ginetta, Marcos, Gilbern, Peel, Messerschmitt, Heinkel, Goggomobil, Glas, Lloyd, Steyr-Puch, Hotchkiss, Delahaye, Delage, Voisin, Bugatti? `,
 no:{harleydavidson:'Motorcycles.',ducati:'Motorcycles.',yamaha:'Motorcycles (and pianos).',kawasaki:'Motorcycles.',uber:'A ride-hailing app.',boeing:'Planes.'}},

// ───────────────────────── SPORTS & GAMES ─────────────────────────
{id:'olympics',cat:'Sports & Games',q:'Name an Olympic sport or discipline (past or present)',a:`
1: Swimming, Athletics/Track and field/Track/Running/Sprinting, Gymnastics, Basketball, Football/Soccer, Tennis
2: Boxing, Volleyball, Cycling, Diving, Wrestling, Rowing, Fencing, Judo, Archery, Weightlifting, Alpine skiing/Skiing, Figure skating/Skating, Ice hockey/Hockey, Snowboarding/Snowboard, Golf, Sailing, Table tennis/Ping pong, Badminton, Handball, Taekwondo, Equestrian/Dressage/Show jumping/Eventing, Shooting, Triathlon, Rugby/Rugby sevens, Water polo, Surfing, Skateboarding, Bobsleigh/Bobsled, Speed skating, Beach volleyball, Field hockey
3: Canoeing/Kayaking/Canoe/Kayak/Canoe sprint/Canoe slalom, Modern pentathlon/Pentathlon, Curling, Luge, Skeleton, Biathlon, Sport climbing/Climbing, Breaking/Breakdancing, Karate, Softball, Baseball, BMX, Mountain biking, Artistic swimming/Synchronized swimming, Trampoline, Rhythmic gymnastics, Ski jumping, Cross-country skiing, Nordic combined, Freestyle skiing, Short track, Marathon swimming, Decathlon, Heptathlon, Marathon, Hurdles, Pole vault, High jump, Long jump, Triple jump, Shot put, Discus, Javelin, Hammer throw, Steeplechase, Race walking, Lacrosse, Flag football, Cricket, Squash, Moguls, Halfpipe, Slopestyle, Big air, Keirin, Omnium
4: Tug of war, Polo, Croquet, Basque pelota/Pelota, Rackets, Jeu de paume/Real tennis, Powerboating/Motorboating, Roque, Live pigeon shooting, Rope climbing, Club swinging, Art competitions, Military patrol, Skijoring, Bandy, Ski ballet, Ski mountaineering, Ski cross, Snowboard cross, Mixed relay, Speed skiing, Kitesurfing/Kite foiling, Windsurfing, Madison
5: Plunge for distance, Standing high jump, Standing long jump, Underwater swimming, Obstacle swimming, Dueling pistol, Running deer shooting, Hot air ballooning, Ice stock sport, Sled dog racing, Pistol dueling, Two-handed shot put, Firefighting? , 200m obstacle, Swedish system gymnastics`,
 no:{chess:'Not (yet) an Olympic sport.',esports:'Not an Olympic medal sport.',darts:'Not Olympic.',bowling:'Only ever a demo.',americanfootball:'Flag football joins in 2028, but not tackle.',quidditch:'Fictional (well, mostly).'}},

{id:'martial',cat:'Sports & Games',q:'Name a martial art or combat sport',a:`
1: Karate, Kung fu, Judo, Taekwondo, Boxing, Jiu-jitsu/Jujitsu/Brazilian jiu-jitsu/BJJ
2: Muay Thai, Kickboxing, Aikido, Wrestling, MMA/Mixed martial arts, Krav Maga, Capoeira, Tai chi, Kendo, Sumo, Wing Chun, Fencing
3: Hapkido, Jeet Kune Do, Sambo, Savate, Silat/Pencak silat, Eskrima/Arnis/Kali, Kyokushin, Shotokan, Ninjutsu, Kenjutsu, Iaido, Kyudo, Sanda/Sanshou, Baguazhang, Xingyiquan, Shaolin, Lethwei, Kalaripayattu, Systema, Kempo/Kenpo, Tang Soo Do, Lucha libre, Catch wrestling, Pankration, Bartitsu, Sumo
4: Goju-ryu, Wado-ryu, Shito-ryu, Bokator, Gatka, Silambam, Glima, Combat sambo, Vale tudo, Luta livre, Shootfighting, Shooto, Kudo, Shorinji Kempo, Hwa Rang Do, Kuk Sool Won, Taekkyon, Ssireum, Kurash, Oil wrestling/Yagli gures, Bokh, Schwingen, Canne de combat, Jogo do pau, Krabi krabong, Hung Gar, Choy Li Fut, Bak Mei, Praying mantis, Eagle claw, Drunken boxing/Zui quan, Naginatajutsu, Bojutsu, Jodo, Sojutsu, Kobudo, Bajiquan, Tomoi, Bersilat
5: Musti yuddha, Varma kalai, Lerdrit, Kuntao, Zipota, Defendu, Sikaran, Dumog, Yaw-Yan, Kinomichi, Nippon kempo, Daito-ryu, Hojojutsu, Tessenjutsu, Kyusho, Kalarippayattu? , Gidigbo, Dambe, Laamb, Engolo, Mau rakau, Lua, Okichitaw, Sipa, Juego del palo, Bataireacht, Collar-and-elbow, Cumberland wrestling, Gouren, Lutte bretonne`,
 no:{yoga:'Not a combat art.',pilates:'No.',parkour:'Movement discipline, not combat.'}},

{id:'cardgames',cat:'Sports & Games',q:'Name a card game',a:`
1: Poker, Blackjack, Solitaire, Uno, Go Fish, Bridge, Rummy
2: Gin Rummy, Hearts, Spades, Crazy Eights, War, Snap, Cribbage, Baccarat, Canasta, Euchre, Old Maid, Speed, Spit, Texas Hold'em/Hold'em, Magic: The Gathering/Magic the Gathering/MTG/Magic, Pokemon TCG/Pokemon/Pokémon, Yu-Gi-Oh/Yugioh, Exploding Kittens, Cards Against Humanity, Klondike, FreeCell, Spider Solitaire, Pinochle, Whist, Slapjack, Egyptian Ratscrew/Egyptian Rat Screw/ERS, Cheat/BS/I Doubt It, Hand and Foot, President, Go Fish
3: Bezique, Piquet, Skat, Belote, Briscola, Scopa, Tarot, Durak, Mus, Truco, Shithead/Palace, Kemps, Spoons, Mao, Nertz, Pounce, Phase 10, Skip-Bo, Rook, Sheepshead, Pitch, Oh Hell, Bid Whist, Spite and Malice, Golf, Pyramid, Beggar My Neighbour, Hanafuda, Karuta, Big Two, Tien Len, Dou Dizhu, Tichu, Hanabi, Dominion, Sushi Go, The Mind, Love Letter, Coup, Bang, Munchkin, Hearthstone, Gwent, Lorcana, Flesh and Blood, Netrunner, Faro, Chemin de fer, Pai gow, Casino/Cassino, Omaha, Seven Card Stud/Stud, Napoleon, Ecarte, Brag, Euchre
4: Cuckoo, Loo, Jass, Doppelkopf, Schafkopf, Tute, Chinchon, Escoba, Sueca, Ombre, Quadrille, Klaverjas, Preferans, Marriage, Sixty-six, Gaigel, Watten, Bourre, Tarneeb, Trex, Baloot, Hokm, Ganjifa, Teen Patti, 29/Twenty-nine, Call Break, Kaiser, Pedro, Spit in the Ocean, Fan Tan, Sevens, Commerce, Speculation, Racing Demon, Russian Bank, Canfield, Forty Thieves, Golf solitaire, Patience, Gin
5: Karnöffel/Karnoffel, Primero, Triomphe, Piquet a ecrire, Tresette, Scopone, Ronda, Kasino, Mighty, Go-Stop, Oicho-Kabu, Kabufuda, Mekuri, Uta-garuta, Ganjapa, Shithead? , Cuarenta, Brisca, Bura, Tysiacha, Thousand, Zsirozas, Ulti, Snapszer, Zole, Bauernskat`,
 no:{chess:'A board game.',mahjong:'Played with tiles.',rummikub:'Tiles, not cards.',dominoes:'Tiles.',monopoly:'A board game.',scrabble:'A board game.'}},

{id:'zodiac',cat:'Culture',q:'Name a Western zodiac sign',a:`
1: Leo, Scorpio, Gemini, Aries
2: Taurus, Cancer, Virgo, Libra, Sagittarius, Capricorn, Aquarius, Pisces
5: Ophiuchus`,
 no:{dragon:'That\'s the Chinese zodiac.',rat:'Chinese zodiac.'}},

{id:'chinesezodiac',cat:'Culture',q:'Name an animal of the Chinese zodiac',a:`
1: Dragon, Rat, Tiger
2: Snake, Horse, Monkey, Rabbit, Dog, Pig/Boar
3: Ox/Buffalo, Rooster/Chicken, Goat/Sheep/Ram
5: Cat`,
 no:{cat:'Only in the Vietnamese zodiac — accepted as a bonus!',panda:'Not in the zodiac.',fish:'Not in the zodiac.'}},

{id:'dances',cat:'Culture',q:'Name a style of dance',a:`
1: Ballet, Salsa, Tango, Hip hop, Waltz, Breakdance/Breaking/Breakdancing
2: Tap, Jazz, Swing, Contemporary, Ballroom, Cha-cha/Cha cha cha, Rumba, Samba, Foxtrot, Flamenco, Line dancing, Belly dance/Belly dancing, Disco, Bachata, Merengue, Twerk/Twerking, Square dance, Irish dance/Irish dancing, Polka, Zumba
3: Lindy hop, Jive, Charleston, Quickstep, Paso doble, Mambo, Lambada, Hula, Bollywood, Kathak, Bharatanatyam, Krump, Popping, Locking, Voguing/Vogue, Can-can, Clogging, Morris dance/Morris, Highland dance, Kizomba, Zouk, Cumbia, Reggaeton, Dancehall, Shuffle, Electric slide, Macarena, Conga, Limbo, Pole dance, Burlesque, Haka, Polonaise, Mazurka, Minuet, Bolero, Fandango, Tarantella, Hora, Sirtaki, Bhangra, Garba, Calypso, Jitterbug, Twist, Hustle, Two-step, Modern dance, Lyrical, Folk dance, Lion dance, Dragon dance, Stepping, Tap dance, Waacking
4: Butoh, Gavotte, Sardana, Jota, Kalamatianos, Hopak, Kolo, Csardas, Schottische, Kuchipudi, Odissi, Kathakali, Manipuri, Mohiniyattam, Lavani, Ghoomar, Dabke, Raqs sharqi, Gumboot, Pantsula, Azonto, Kuduro, Soca, Forro/Forró, Frevo, Cueca, Marinera, Joropo, Danzon, Rueda, Pachanga, Boogaloo, Mashed potato, Balboa, Collegiate shag, West Coast Swing, East Coast Swing, Cotton-Eyed Joe, Jumpstyle, Tecktonik, Melbourne shuffle, House, Litefeet, Jerkin, Turfing, Bone breaking, Flexing, Tutting, Gloving, Contact improvisation, Acro, Sword dance, Maypole dance, Fan dance, Bon Odori, Tinikling, Kecak, Legong, Saman, Apsara, Sega, Maloya, Cachucha, Sevillanas, Fado? , Pasodoble
5: Ramwong, Carinosa/Cariñosa, Pangalay, Barong, Cumbia villera, Malambo, Chacarera, Zamba, Carnavalito, Huayno, Bomba, Plena, Palo de mayo, Garifuna punta/Punta, Mapouka, Coupé-décalé/Coupe decale, Ndombolo, Kwassa kwassa, Eskista, Adumu, Atilogwu, Indlamu, Domba, Muchongoyo, Tahtib, Zaouli, Yangge, Cham, Kagura, Nihon buyo, Talchum, Salpuri, Buchaechum, Pung, Raas, Chhau, Sattriya, Yakshagana, Bihu, Theyyam`,
 no:{moonwalk:'A move, not a style.',dab:'A move, not a style.',floss:'A move.',worm:'A move.'}},

{id:'gemstones',cat:'Nature',q:'Name a gemstone',a:`
1: Diamond, Ruby, Emerald, Sapphire
2: Amethyst, Pearl, Opal, Topaz, Jade, Garnet, Turquoise, Aquamarine, Onyx, Quartz, Amber, Peridot, Citrine
3: Tourmaline, Tanzanite, Moonstone, Lapis lazuli/Lapis, Jasper, Agate, Obsidian, Malachite, Coral, Zircon, Spinel, Alexandrite, Tiger's eye/Tigers eye/Tiger eye, Bloodstone, Morganite, Rose quartz, Carnelian, Labradorite, Jet, Beryl, Chrysoberyl, Kunzite, Iolite, Rhodochrosite, Sunstone, Hematite, Pyrite, Fluorite, Chalcedony, Aventurine, Smoky quartz, Kyanite, Larimar, Sodalite, Amazonite, Moissanite, Cubic zirconia
4: Benitoite, Painite, Grandidierite, Red beryl/Bixbite, Musgravite, Jeremejevite, Poudretteite, Serendibite, Tsavorite, Demantoid, Spessartine, Hiddenite, Heliodor, Goshenite, Andalusite, Sphene/Titanite, Diopside, Chrysoprase, Chrysocolla, Charoite, Sugilite, Ammolite, Seraphinite, Prehnite, Rhodonite, Howlite, Variscite, Ametrine, Apatite, Danburite, Euclase, Hauyne, Jadeite, Nephrite, Padparadscha, Paraiba, Rubellite, Scapolite, Sinhalite, Taaffeite, Zoisite, Rhodolite
5: Ekanite, Kornerupine, Cordierite, Hackmanite, Kammererite, Pezzottaite, Clinohumite, Jadarite, Tanzanite? , Fire opal, Black opal, Star sapphire, Cat's eye/Cats eye, Vesuvianite/Idocrase, Sapphirine, Taaffeite? , Bastnasite, Poudretteite? , Kyawthuite, Fura? , Petalite, Phenakite, Natrolite`,
 no:{gold:'A metal.',silver:'A metal.',platinum:'A metal.',crystal:'Too vague — which crystal?',glass:'Not a gemstone.',kryptonite:'Fictional.'}},

{id:'languages',cat:'Science',q:'Name a programming language',a:`
1: Python, JavaScript/JS, Java, C++/Cpp/C plus plus, C
2: C#/C Sharp/CSharp, Ruby, PHP, Swift, Go/Golang, Rust, TypeScript/TS, Kotlin, SQL, R, Perl, Scala, MATLAB, Visual Basic/VB/VB.NET, Assembly/ASM, Objective-C/ObjC, Dart, Bash/Shell, Lua
3: Haskell, Lisp/Common Lisp, Fortran, COBOL, Pascal, Scratch, Julia, Elixir, Erlang, Clojure, F#/F Sharp, OCaml, Prolog, Groovy, PowerShell, Delphi, Ada, Smalltalk, BASIC, Scheme, Racket, Zig, Nim, Crystal, Solidity, Elm, Logo, Apex, ABAP, VBA, Verilog, VHDL, Haxe, CoffeeScript, Mojo, Carbon, D, Processing
4: APL, Forth, Brainfuck/BF, Malbolge, Whitespace, Befunge, Simula, ALGOL, PL/I/PLI, Modula-2/Modula, Oberon, Eiffel, Tcl, Rexx, AWK, J, K, Q, Idris, Agda, Coq/Rocq, Lean, Standard ML/SML/ML, Miranda, Io, Factor, Red, Rebol, Self, Hack, Chapel, Pony, V, Odin, Gleam, Roc, Unison, Ballerina, Raku, Pike, Squirrel, AutoHotkey, LabVIEW, Datalog, Mercury, ChucK, SuperCollider, GDScript, Vala, Hare, Jai, Fennel, Janet
5: Piet, Shakespeare, LOLCODE, INTERCAL, Chef, Ook, Rockstar, JOSS, Plankalkul/Plankalkül, Short Code, Autocode, FLOW-MATIC, IPL, CLU, Sather, Cecil, Dylan, Curl, Joy, Cat, Kitten, Befunge-98, Unlambda, Thue, FALSE, Whenever, Emojicode, ArnoldC, Velato, Hexagony`,
 no:{html:'A markup language, not a programming language.',css:'A styling language — not a programming language (not Turing-complete by design).',json:'A data format.',xml:'A markup/data format.',markdown:'A markup language.',yaml:'A data format.',excel:'An app (though its formulas are arguably a language!)',react:'A library, not a language.',node:'A runtime.',nodejs:'A runtime.',django:'A framework.'}},

// ───────────────────────── WORDS ─────────────────────────
{id:'rhymelight',cat:'Words',q:'Name a word that rhymes with LIGHT',a:`
1: Night, Right, Fight, Kite, Bite, White, Sight, Tight, Might, Bright
2: Flight, Knight, Write, Height, Fright, Quite, Site, Slight, Spite, Delight, Invite, Polite, Tonight, Despite
3: Blight, Plight, Trite, Mite, Smite, Sprite, Cite, Rite, Ignite, Unite, Recite, Excite, Alight, Alright, Upright, Outright, Insight, Highlight, Daylight, Moonlight, Sunlight, Spotlight, Starlight, Twilight, Midnight, Termite, Dynamite, Appetite, Satellite, Parasite, Kryptonite, Overnight, Oversight, Copyright, Birthright, Airtight, Uptight, Downright, Bullfight, Gunfight, Playwright, Byte, Lite, Wight, Nite, White knight
4: Anthracite, Bauxite, Graphite, Erudite, Troglodyte, Acolyte, Neophyte, Luddite, Marmite, Vegemite, Fahrenheit, Contrite, Recondite, Expedite, Extradite, Reunite, Impolite, Incite, Indict, Israelite, Jacobite, Dolomite, Malachite, Meteorite, Stalactite, Stalagmite, Cellulite, Websites, Website, Campsite, Feelight? , Lamplight, Firelight, Candlelight, Torchlight, Gaslight, Backlight, Floodlight, Searchlight, Skylight, Stoplight, Headlight, Taillight, Nightlight, Limelight, Footlight, Flashlight, Lightweight? , Bight, Blite, Hight, Plebiscite, Overwrite, Underwrite, Rewrite, Ghostwrite, Handwrite, Typewrite, Shiite
5: Aconite, Bedight, Benight, Bipartite, Chromite, Cordite, Dendrite, Eremite, Expedite? , Hematite, Ilmenite, Lignite, Magnetite, Marcasite, Nephrite, Phosphite, Proselyte, Samnite, Sybarite, Tripartite, Vulcanite, Yosemite? , Zeolite, Calcite, Cryolite, Ammonite, Mesquite? `,
 no:{lite:'We\'ll allow it.',yosemite:'Yo-SEM-it-ee doesn\'t rhyme!',mesquite:'Mes-KEET — doesn\'t rhyme.',granite:'GRAN-it — doesn\'t rhyme.',infinite:'IN-fin-it — doesn\'t rhyme.',favourite:'Doesn\'t rhyme.',favorite:'Doesn\'t rhyme.',opposite:'Doesn\'t rhyme.',light:'That\'s the word itself!'}},

{id:'ology',cat:'Words',q:'Name a word ending in "-ology"',a:`
1: Biology, Psychology, Technology, Geology, Sociology, Ecology, Theology, Astrology, Archaeology/Archeology, Anthropology, Zoology
2: Criminology, Cardiology, Dermatology, Mythology, Ideology, Methodology, Terminology, Chronology, Apology, Anthology, Neurology, Oncology, Radiology, Pathology, Physiology, Meteorology, Etymology, Entomology, Ornithology, Paleontology/Palaeontology, Seismology, Toxicology, Virology, Immunology, Gerontology, Epidemiology, Ophthalmology, Urology, Gynecology/Gynaecology, Hematology/Haematology, Endocrinology, Pharmacology, Musicology, Egyptology, Scientology, Numerology, Cosmology
3: Morphology, Phonology, Ontology, Eschatology, Tautology, Doxology, Dendrology, Herpetology, Ichthyology, Mycology, Speleology, Vexillology, Campanology, Nephrology, Pulmonology, Rheumatology, Proctology, Graphology, Phrenology, Parapsychology, Cryptozoology, Ufology, Sinology, Penology, Deontology, Teleology, Epistemology, Phenomenology, Thanatology, Sexology, Kinesiology, Audiology, Embryology, Histology, Cytology, Bacteriology, Parasitology, Limnology, Oceanology, Hydrology, Volcanology/Vulcanology, Glaciology, Climatology, Petrology, Primatology, Mammalogy? , Microbiology, Astrobiology, Biotechnology, Nanotechnology, Neuropsychology, Gastroenterology, Otolaryngology, Anesthesiology/Anaesthesiology, Hepatology, Andrology, Odontology, Trichology, Serology, Osteology, Myrmecology, Oology, Otology, Rhinology, Laryngology
4: Hagiology, Axiology, Soteriology, Pneumatology, Ecclesiology, Christology, Angelology, Demonology, Malacology, Arachnology, Lepidopterology, Batology, Bryology, Lichenology, Phycology, Pteridology, Palynology, Pomology, Oenology/Enology, Zymology, Carpology, Agrostology, Conchology, Cetology, Helminthology, Nematology, Protozoology, Selenology, Areology, Planetology, Uranology, Nephology, Potamology, Pedology, Edaphology, Speleology? , Ethology, Ethnology, Museology, Philology, Dialectology, Lexicology, Semiology, Phraseology, Typology, Topology, Horology, Metrology, Tribology, Rheology, Futurology, Escapology, Deltiology, Numismatology? , Heortology
5: Arctophily? , Brontology, Ceraunology, Chirology, Dittology, Enigmatology, Garbology, Hippology, Kalology, Koniology, Nidology, Oneirology, Orology, Paremiology, Pogonology, Tsiganology, Vexillology? , Zoopsychology, Cacology, Dysteleology, Eccrinology, Gelotology, Hymnology, Ichnology, Kymatology, Lepidology? , Ophiology, Pyrgology, Scatology, Sitology, Stoichiology`,
 no:{mineralogy:'Sneaky — it ends in -alogy!',genealogy:'Ends in -alogy, not -ology.',analogy:'Ends in -alogy.',trilogy:'Ends in -logy (tri-logy), not -ology.',eulogy:'Eu-logy — no "o" before the "logy".',dermatologist:'That\'s a person — we need the -ology.',ology:'Just the suffix? Bold.'}},

{id:'qnou',cat:'Words',q:'Name a word containing Q not followed by U',a:`
1: Qatar, Iraq, Qi
2: Iraqi, Burqa, Niqab, Qatari, Qantas, Qigong
3: Qwerty, Qat, Qadi, Qaid, Qanat, Qibla, Qintar, Qoph, Sheqel/Shekel? , Tranq, Faqir, Qin, Qing, Qom, Qormi, Qawwali, Qaraqalpaq
4: Mbaqanga, Qindar, Qindarka, Qabalah, Qabbala, Qasida, Qiviut, Qorma, Tranqs, Inqilab, Waqf, Talaq, Muqaddam, Coq, Qasr, Qwertys, Suq, Qaimaqam
5: Nastaliq, Sheqalim, Qepiq, Umiaq, Yaqona, Qursh, Buqsha, Qinghaosu, Qanats, Pontiq? `,
 no:{queen:'Q is followed by U there!',quick:'Q followed by U.',quiz:'Q followed by U.',quran:'Q is followed by U.'}},

{id:'blue',cat:'Words',q:'Name a shade of blue',a:`
1: Navy/Navy blue, Sky blue, Royal blue, Light blue, Dark blue, Baby blue, Turquoise, Teal
2: Cyan, Aqua, Cobalt/Cobalt blue, Indigo, Azure, Sapphire, Denim, Powder blue, Midnight blue, Electric blue, Ice blue, Ocean blue
3: Cerulean, Ultramarine, Periwinkle, Prussian blue, Cornflower/Cornflower blue, Steel blue, Slate blue, Aquamarine, Robin's egg blue/Robin egg blue, Tiffany blue, Persian blue, Egyptian blue, Lapis/Lapis lazuli, Phthalo blue, International Klein Blue/Klein blue/IKB, Carolina blue, Columbia blue, Oxford blue, Yale blue, Air force blue, Alice blue, Dodger blue, Peacock blue, Petrol blue/Petrol, Duck egg blue/Duck egg, Cadet blue, Delft blue, Majorelle blue, Zaffre, Smalt, Teal blue, Sea blue, Marine blue, Space blue?
4: Glaucous, Bleu de France, Han blue, Maya blue, YInMn blue, Celeste, Uranian blue, Byzantine blue, Liberty blue, Picotee blue, Tufts blue, Medium blue, Ruddy blue, Savoy blue, Spanish blue, Trypan blue, Ultramarine? , Vista blue, Wedgwood blue, Indanthrone blue, Cambridge blue, Eton blue, Pantone Classic Blue/Classic blue, Morning blue, Starcommand blue, Polynesian blue, Sapphire blue? , Lavender blue, Turkish blue
5: Woad, Bice, Verditer, Mazarine, Watchet, Perse, Blue verditer, Chicory blue, Mountain blue, Fluorescent blue, Neon blue, Bleu celeste, Bluebonnet, Blue yonder, Liberty, Palatinate blue, Resolution blue, Sapphire? , Silver lake blue, Tiber blue, True blue, Turkish rose? `,
 no:{green:'Not blue.',purple:'Not blue. Mostly.',grey:'Not blue.'}},

{id:'fonts',cat:'Culture',q:'Name a font or typeface',a:`
1: Arial, Times New Roman/Times, Comic Sans/Comic Sans MS, Helvetica, Calibri
2: Verdana, Georgia, Garamond, Courier/Courier New, Futura, Papyrus, Impact, Tahoma, Trebuchet/Trebuchet MS, Roboto, Open Sans, Cambria, Gill Sans, Baskerville, Bodoni, Didot, Wingdings, Century Gothic, Lucida/Lucida Sans, Segoe UI/Segoe, Consolas, Palatino, Bookman, Avenir, Franklin Gothic, Rockwell, Brush Script, Aptos
3: Gotham, Frutiger, Univers, Myriad, Minion, Proxima Nova, Lato, Montserrat, Poppins, Inter, Source Sans, Noto, Ubuntu, Fira Sans/Fira Code/Fira, JetBrains Mono, Menlo, Monaco, San Francisco/SF Pro, Akzidenz-Grotesk, Avant Garde, Optima, Caslon, Clarendon, Cooper Black/Cooper, Copperplate, Bauhaus, Broadway, Chalkboard, Marker Felt, Zapfino, Zapf Dingbats, Trajan, Perpetua, Sabon, Janson, Bembo, Plantin, Goudy, Hoefler Text, Mrs Eaves, Mistral, Curlz, Jokerman, Chiller, Fraktur, Cascadia Code, Andale Mono, Lucida Console, Webdings, Candara, Corbel, Constantia, Gabriola, Neue Haas Grotesk, DIN, Eurostile, OCR-A, Souvenir, Benguiat, Arial Black, Book Antiqua, Century Schoolbook, Raleway, Nunito, Playfair Display/Playfair, Merriweather, Oswald, Bebas Neue/Bebas, Source Code Pro, IBM Plex/Plex, Helvetica Neue, Comic Neue, Lobster, Pacifico, Space Grotesk, Work Sans, Karla, Rubik, Manrope, Geist
4: Microgramma, Peignot, Kabel, Akzidenz? , Antique Olive, Avenir Next, Bell MT, Bernhard Modern, Bickham Script, Blackadder, Bradley Hand, Castellar, Centaur, Cochin, Didone? , Edwardian Script, Engravers MT, Felix Titling, Footlight, Gigi, Haettenschweiler, Harrington, Jazz LET, Kristen ITC, Lucida Handwriting, Magneto, Matura, Modern No 20, Niagara, Old English Text/Old English, Onyx, Parchment, Playbill, Poor Richard, Ravie, Showcard Gothic, Snap ITC, Stencil, Tempus Sans, Vivaldi, Vladimir Script, Wide Latin, Hobo, Herculanum, Skia, Charcoal, Chicago, Geneva, New York, Sathu, Tekton, Officina, Meta, Scala, Thesis, Whitney, Mercury, Chronicle, Archer, Sentinel, Knockout, Verlag, Gill Sans? , Galaxie Polaris, Graphik, Circular, Gilroy, Sofia Pro, Brandon Grotesque, Museo, Calluna, Fedra, Johnston, Transport, Clearview, Highway Gothic, Interstate, Frutiger? , Ocean Sans, Template Gothic, Dax, FF Meta, Lithos, Neuland, Hobo? , Data 70, Westminster, Countdown, Mona Lisa
5: Comic Papyrus? , Akkurat, Apercu, Atlas Grotesk, Founders Grotesk, GT America, GT Walsheim, Maison Neue, Neue Montreal, Pitch, Px Grotesk, Söhne/Sohne, Suisse Int'l/Suisse, Unica77/Unica, Lyon, Tiempos, Canela, Domaine, Ogg, Recoleta, Cooper Hewitt, Antwerp, Beatrice, Cardinal, Freight, Harriet, Mercury Text, Quadraat, Tisa, Arnhem, Fakt, Brown, Theinhardt, Grilli? , Calibre, Founders? `,
 no:{bold:'A weight, not a font.',italic:'A style, not a font.',serif:'A category, not a specific font.',sansserif:'A category, not a specific font.'}},
];
