/* Obscura topic bank, part 3: twisty prompts.
   Letter-rule topics are generated from base lists (keeping their rarity tiers),
   so every valid answer is accepted and near-misses get a helpful "why not". */
(function () {
  const T = window.OBSCURA_TOPICS;
  const byId = id => T.find(t => t.id === id);

  // base lists that aren't topics on their own
  const COUNTRIES = { a: `
1: USA/United States/America/US, China, India, Japan, Brazil, Russia, Canada, Australia, Mexico, France, Germany, Italy, Spain, United Kingdom/UK/Britain/Great Britain, Egypt
2: South Korea/Korea, North Korea, Argentina, Chile, Peru, Colombia, Cuba, Jamaica, Ireland, Portugal, Greece, Turkey/Turkiye/Türkiye, Sweden, Norway, Finland, Denmark, Iceland, Netherlands/Holland, Belgium, Switzerland, Austria, Poland, Ukraine, Israel, Iran, Iraq, Saudi Arabia, Pakistan, Afghanistan, Thailand, Vietnam, Philippines, Indonesia, Malaysia, Singapore, New Zealand, South Africa, Nigeria, Kenya, Ethiopia, Morocco, Greenland
3: Venezuela, Ecuador, Bolivia, Paraguay, Uruguay, Panama, Costa Rica, Guatemala, Honduras, Nicaragua, El Salvador, Haiti, Dominican Republic, Bahamas, Barbados, Trinidad and Tobago, Puerto Rico, Czech Republic/Czechia, Slovakia, Hungary, Romania, Bulgaria, Serbia, Croatia, Slovenia, Bosnia and Herzegovina/Bosnia, Montenegro, Albania, North Macedonia/Macedonia, Kosovo, Moldova, Belarus, Lithuania, Latvia, Estonia, Luxembourg, Monaco, Malta, Cyprus, Andorra, San Marino, Liechtenstein, Vatican City/Vatican/Holy See, Georgia, Armenia, Azerbaijan, Kazakhstan, Uzbekistan, Kyrgyzstan, Tajikistan, Turkmenistan, Mongolia, Nepal, Bhutan, Bangladesh, Sri Lanka, Maldives, Myanmar/Burma, Laos, Cambodia, Taiwan, Brunei, East Timor/Timor-Leste, Papua New Guinea, Fiji, Syria, Lebanon, Jordan, Kuwait, Qatar, Bahrain, United Arab Emirates/UAE, Oman, Yemen, Libya, Tunisia, Algeria, Sudan, South Sudan, Ghana, Senegal, Mali, Niger, Chad, Cameroon, Ivory Coast/Cote d'Ivoire/Côte d'Ivoire, Somalia, Uganda, Tanzania, Rwanda, Zambia, Zimbabwe, Mozambique, Madagascar, Angola, Namibia, Botswana, Democratic Republic of the Congo/DR Congo/DRC/Congo-Kinshasa, Palestine, Scotland, Wales, England
4: Belize, Guyana, Suriname, Grenada, Saint Lucia/St Lucia, Dominica, Antigua and Barbuda/Antigua, Saint Kitts and Nevis/St Kitts and Nevis, Saint Vincent and the Grenadines/St Vincent and the Grenadines, Mauritania, Western Sahara, Burkina Faso, Guinea, Guinea-Bissau, Sierra Leone, Liberia, Togo, Benin, Gabon, Republic of the Congo/Congo-Brazzaville/Congo, Central African Republic/CAR, Equatorial Guinea, Eritrea, Djibouti, Burundi, Malawi, Lesotho, Eswatini/Swaziland, Gambia/The Gambia, Cape Verde/Cabo Verde, Mauritius, Seychelles, Comoros, Samoa, Tonga, Vanuatu, Solomon Islands
5: Sao Tome and Principe/São Tomé and Príncipe, Kiribati, Tuvalu, Nauru, Palau, Marshall Islands, Micronesia, Transnistria, Abkhazia, Somaliland, Northern Cyprus` };
  const ANIMALS = { a: `
1: Dog, Cat, Lion, Tiger, Elephant, Giraffe, Monkey, Horse, Cow, Pig, Sheep, Bear, Wolf, Fox, Rabbit, Mouse, Shark, Dolphin, Whale, Eagle, Snake, Zebra, Kangaroo, Penguin, Owl, Frog, Duck, Chicken
2: Goat, Donkey, Camel, Deer, Moose, Squirrel, Hamster, Rat, Bat, Hedgehog, Raccoon, Skunk, Otter, Beaver, Badger, Gorilla, Chimpanzee, Orangutan, Panda, Koala, Leopard, Cheetah, Jaguar, Hippopotamus/Hippo, Rhinoceros/Rhino, Crocodile, Alligator, Turtle, Tortoise, Lizard, Octopus, Jellyfish, Crab, Lobster, Parrot, Flamingo, Peacock, Swan, Goose, Turkey, Pigeon, Crow, Butterfly, Bee, Ant, Spider, Hyena, Ostrich, Seal, Walrus, Llama, Alpaca, Buffalo, Bison, Reindeer, Ferret, Gerbil, Chipmunk, Porcupine, Sloth, Armadillo, Lemur, Toad, Salamander, Snail, Worm, Ladybug/Ladybird, Mosquito, Dragonfly, Scorpion, Starfish/Sea star, Seahorse, Squid, Pelican, Hummingbird, Woodpecker, Vulture, Falcon, Hawk, Toucan
3: Anteater, Aardvark, Mongoose, Meerkat, Wombat, Platypus, Opossum, Possum, Wolverine, Lynx, Bobcat, Cougar/Puma/Mountain lion, Ocelot, Antelope, Gazelle, Impala, Wildebeest/Gnu, Warthog, Tapir, Okapi, Yak, Ibex, Mole, Shrew, Vole, Weasel, Stoat, Mink, Marten, Chinchilla, Capybara, Iguana, Chameleon, Gecko, Komodo dragon, Python, Cobra, Rattlesnake, Anaconda, Newt, Axolotl, Manatee, Narwhal, Beluga, Porpoise, Humpback whale/Humpback, Sperm whale, Blue whale, Orca/Killer whale, Stingray, Eel, Pufferfish, Swordfish, Barracuda, Piranha, Salmon, Tuna, Cockroach, Grasshopper, Cricket, Beetle, Caterpillar, Centipede, Millipede, Termite, Wasp, Hornet, Moth, Flea, Tick, Albatross, Kingfisher, Heron, Stork, Crane, Puffin, Seagull/Gull, Magpie, Robin, Sparrow, Canary, Cockatoo, Emu, Kiwi, Condor, Raven, Kookaburra, Hyrax, Pangolin, Dingo, Jackal, Coyote, Elk, Caribou, Hare
4: Numbat, Quokka, Quoll, Bandicoot, Echidna, Tarsier, Marmoset, Gibbon, Baboon, Mandrill, Macaque, Tamarin, Capuchin, Binturong, Fossa, Civet, Genet, Serval, Caracal, Margay, Kinkajou, Coati, Dugong, Muskox, Pronghorn, Chamois, Bongo, Kudu, Springbok, Dik-dik, Gemsbok, Oryx, Nilgai, Takin, Saola, Babirusa, Peccary, Agouti, Paca, Jerboa, Dormouse, Lemming, Marmot, Pika, Muskrat, Nutria/Coypu, Salamander, Caecilian, Hellbender, Mudskipper, Lamprey, Hagfish, Cuttlefish, Nautilus, Barnacle, Krill, Mantis shrimp, Horseshoe crab, Earwig, Mayfly, Cicada, Lacewing, Silverfish, Weevil, Aphid, Hoatzin, Shoebill, Cassowary, Kakapo, Takahe, Booby, Frigatebird, Cormorant, Hoopoe, Lyrebird, Quetzal
5: Aye-aye, Solenodon, Tenrec, Colugo, Olinguito, Saiga, Gerenuk, Markhor, Zorilla, Ratel, Fennec, Dhole, Tuatara, Gharial, Olm, Pacu, Coelacanth, Tardigrade, Pygmy marmoset, Potoo, Kagu, Hamerkop, Bushbaby/Galago, Loris, Sifaka, Indri, Gaur, Banteng, Anoa, Gundi, Viscacha, Tayra, Grison, Linsang` };
  const FOODS = { a: `
1: Pizza, Burger/Hamburger, Pasta, Sushi, Taco, Burrito, Sandwich, Salad, Soup, Steak, Fries/French fries/Chips, Rice, Bread, Cheese, Egg, Chocolate, Cake, Cookie, Ice cream, Apple, Banana, Potato, Tomato, Avocado, Mango
2: Lasagna/Lasagne, Spaghetti, Ravioli, Risotto, Gnocchi, Ramen, Noodles, Dumpling, Curry, Kebab, Falafel, Hummus, Nachos, Quesadilla, Enchilada, Guacamole, Pancake, Waffle, Croissant, Bagel, Donut/Doughnut, Muffin, Brownie, Cupcake, Pie, Popcorn, Pretzel, Hot dog, Bacon, Sausage, Ham, Chicken, Turkey, Salmon, Tuna, Shrimp/Prawn, Lobster, Oyster, Tofu, Yogurt/Yoghurt, Butter, Honey, Cereal, Oatmeal/Porridge, Toast, Omelette/Omelet, Mushroom, Broccoli, Carrot, Onion, Garlic, Pepper, Cucumber, Lettuce, Spinach, Corn, Peas, Beans, Lemon, Orange, Grape, Strawberry, Watermelon, Pineapple, Peach, Cherry, Coconut, Kiwi, Pear, Melon, Olive, Peanut, Almond, Walnut, Jelly, Jam, Gelato, Tiramisu, Cheesecake, Mozzarella, Parmesan, Cheddar
3: Paella, Gazpacho, Tapas, Churros, Empanada, Tamale, Ceviche, Mole, Pho, Banh mi, Bibimbap, Kimchi, Bulgogi, Tempura, Teriyaki, Sashimi, Udon, Soba, Gyoza, Miso, Tikka masala, Biryani, Samosa, Naan, Dal/Dhal, Pakora, Couscous, Tagine, Shawarma, Gyro, Moussaka, Souvlaki, Baklava, Pierogi, Borscht, Goulash, Schnitzel, Bratwurst, Strudel, Fondue, Raclette, Quiche, Crepe/Crêpe, Baguette, Brioche, Ratatouille, Bouillabaisse, Escargot, Macaron, Eclair/Éclair, Souffle/Soufflé, Pesto, Carbonara, Bolognese, Calzone, Focaccia, Bruschetta, Prosciutto, Salami, Chorizo, Pepperoni, Polenta, Cannoli, Panettone, Biscotti, Haggis, Scone, Crumpet, Trifle, Pavlova, Lamington, Poutine, Jambalaya, Gumbo, Cornbread, Grits, Meatloaf, Coleslaw, Mango, Papaya, Guava, Lychee, Durian, Zucchini/Courgette, Aubergine/Eggplant, Artichoke, Asparagus, Avocado, Pistachio, Cashew, Hazelnut, Macadamia, Burrata, Ricotta, Mascarpone, Gorgonzola, Halloumi, Feta, Taro, Tapioca, Mochi, Matcha, Poke, Pozole, Burrito, Fajita, Chimichanga, Tostada, Torta, Elote, Arepa, Pupusa, Feijoada, Coxinha, Brigadeiro, Dulce de leche, Alfajor, Pastrami, Bagel, Knish, Latke, Challah, Matzo, Shakshuka, Tabbouleh, Fattoush, Kibbeh, Dolma, Pilaf/Pilau, Lahmacun, Pide, Kofta, Burek, Cevapi, Gnocchi, Orzo, Risotto, Frittata
4: Okonomiyaki, Takoyaki, Onigiri, Tonkatsu, Yakitori, Sukiyaki, Shabu-shabu, Natto, Laksa, Rendang, Satay, Nasi goreng, Adobo, Lumpia, Sinigang, Pad thai, Tom yum, Larb, Congee, Dim sum, Char siu, Baozi/Bao, Jiaozi, Mapo tofu, Kung pao chicken, Dosa, Idli, Vada, Uttapam, Vindaloo, Korma, Paneer, Gulab jamun, Jalebi, Injera, Jollof, Fufu, Bobotie, Bunny chow, Biltong, Piri piri, Pastel de nata, Bacalhau, Francesinha, Arancini, Ossobuco/Osso buco, Saltimbocca, Vitello tonnato, Panzanella, Ribollita, Minestrone, Tortellini, Cacciatore, Zabaglione, Affogato, Semifreddo, Sfogliatella, Zeppole, Kouign-amann, Cassoulet, Tartiflette, Coq au vin, Gratin, Clafoutis, Profiterole, Madeleine, Mille-feuille, Spanakopita, Tzatziki, Taramasalata, Kleftiko, Pastitsio, Halva, Kashk, Fesenjan, Tahdig, Pelmeni, Blini, Syrniki, Kvass, Pirozhki, Kartoffelsalat, Spaetzle/Spätzle, Sauerbraten, Lebkuchen, Stollen, Smorrebrod/Smørrebrød, Gravlax, Lutefisk, Kanelbulle, Pierogi, Bigos, Kielbasa, Langos, Paprikash, Mamaliga, Sarma, Ajvar, Kaymak, Khachapuri, Khinkali, Plov, Manti, Lagman, Pulao, Nihari, Haleem, Momo, Thukpa, Tteokbokki, Japchae, Galbi, Sundubu, Banh xeo, Bun cha, Mohinga, Kaya, Roti canai, Nasi lemak, Gado-gado, Bakso, Sate, Martabak, Pempek, Poffertjes, Stroopwafel, Bitterballen, Speculoos, Waterzooi, Rosti/Rösti, Bircher muesli, Zopf, Fondant, Kedgeree, Bubble and squeak, Toad in the hole, Spotted dick, Cranachan, Cullen skink, Bara brith, Colcannon, Boxty, Tourtiere/Tourtière, Bannock, Nanaimo bar, Pemmican, Succotash, Hushpuppy/Hush puppies, Etouffee/Étouffée, Beignet, Po' boy, Muffuletta, Tamago, Chilaquiles, Huevos rancheros, Menudo, Birria, Cochinita pibil, Sopapilla, Tres leches, Chiles en nogada, Picanha, Pao de queijo/Pão de queijo, Acaraje/Acarajé, Moqueca, Anticucho, Lomo saltado, Causa, Chupe, Asado, Choripan/Choripán, Milanesa, Locro, Sancocho, Mofongo, Tostones, Ackee, Jerk chicken, Roti, Doubles, Callaloo
5: Hakarl/Hákarl, Surstromming/Surströmming, Casu marzu, Balut, Escamoles, Huitlacoche, Chapulines, Sannakji, Hongeo, Kiviak, Sago, Poi, Kalua pig, Lomi lomi, Loco moco, Spam musubi, Balmain bug, Bunya nut, Witchetty grub, Pavlova, Hangi, Rewena, Pikelet, Anzac biscuit, Lamington, Kumara, Poutine, Ployes, Fiddlehead, Tostilocos, Tlayuda, Memela, Sope, Gordita, Tlacoyo, Huarache, Molote, Panucho, Salbute, Papadzules, Zacahuil` };

  // alias-level split: keep aliases passing the rule; whole entries failing become helpful "no" notes
  function tokens(src) {
    const out = [];
    for (const line of String(src.a).split('\n')) {
      const m = /^\s*([1-5])\s*:(.*)$/.exec(line);
      if (!m) continue;
      for (let tok of m[2].split(',')) {
        tok = tok.trim();
        if (!tok || tok.includes('?')) continue;
        out.push({ tier: +m[1], al: tok.split('/').map(s => s.trim()).filter(Boolean) });
      }
    }
    return out;
  }
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const letters = s => norm(s).replace(/[^a-z]/g, '');
  function derive(o) {
    const seen = new Set(), keep = [], no = Object.assign({}, o.no || {});
    for (const src of o.from) {
      const base = typeof src === 'string' ? byId(src) : src;
      if (!base) continue;
      for (const t of tokens(base)) {
        const k = letters(t.al[0]);
        if (seen.has(k)) continue;
        seen.add(k);
        // drop shorthand aliases like "Killer" for "Killer whale" (the base list strips "whale")
        const strip = base.strip || [];
        const full = t.al.filter(a => !t.al.some(b => strip.some(w => norm(b) === norm(a) + ' ' + w || norm(b) === w + ' ' + norm(a))));
        const ok = full.filter(a => o.test(a, norm(a), letters(a)));
        if (ok.length) keep.push({ tier: t.tier, al: ok });
        else if (o.why) for (const a of t.al) { const key = letters(a); if (key.length > 2 && !no[key]) no[key] = o.why(a); }
      }
    }
    // rarity is relative to the prompt: the best-known survivor becomes Common
    const lo = Math.min(...keep.map(x => x.tier));
    const by = {};
    for (const x of keep) { const tr = Math.min(5, x.tier - lo + 1 + (o.shift || 0)); (by[tr] = by[tr] || []).push(x.al.join('/')); }
    const a = Object.keys(by).sort().map(tr => tr + ': ' + by[tr].join(', ')).join('\n');
    const t = { id: o.id, cat: o.cat, q: o.q, a, no };
    for (const k of ['strip', 'person', 'noPartial']) if (o[k]) t[k] = o[k];
    return t;
  }
  const oneWord = (a, n) => !/[\s-]/.test(n);
  const countryRule = (id, q, test, why) => derive({ id, cat: 'Geography', q, from: [COUNTRIES, 'africa', 'europe', 'asia', 'samerica'], test, why: why && (n => n + ' ' + why) });
  const animalPool = [ANIMALS, 'cats', 'birds', 'insects', 'snakes', 'fish', 'primates', 'marsupials', 'sharks', 'flightless'];
  const foodPool = [FOODS, 'fruit', 'vegetables', 'pasta', 'cheese', 'bread', 'desserts', 'soups', 'japanese', 'nuts'];
  const ANIMAL_NO = { animal: 'Any specific animal will do — but not the word "animal"!' };

  T.push(
    countryRule('c_enda', 'Name a country whose name ends in the letter A', (a, n, l) => l.endsWith('a'), "doesn't end in A."),
    countryRule('c_z', 'Name a country with a Z in its name', (a, n, l) => l.includes('z'), 'has no Z in it.'),
    countryRule('c_noa', 'Name a country with no letter A anywhere in its name', (a, n, l) => !l.includes('a') && l.length > 2, 'has an A in it!'),
    countryRule('c_same', 'Name a country that starts and ends with the same letter', (a, n, l) => l.length > 2 && l !== 'america' && l[0] === l[l.length - 1], "starts and ends with different letters."),
    countryRule('c_short', 'Name a country whose name has five letters or fewer', (a, n, l) => l.length <= 5 && l.length > 2 && !/\s/.test(n), 'is longer than five letters.'),
    countryRule('c_multi', 'Name a country whose name is more than one word', (a, n) => /\s/.test(n.replace(/^the\s+/, '')) && !/^(us|uk|uae|drc|car)$/.test(letters(a)), 'is a single word.'),
    countryRule('c_dbl', 'Name a country with a double letter in its name (like the SS in Russia)', (a, n, l) => /([a-z])\1/.test(l), 'has no double letter.'),
    countryRule('c_k', 'Name a country with a K in its name', (a, n, l) => l.includes('k'), 'has no K in it.'),
    derive({ id: 'st_two', cat: 'Geography', q: 'Name a US state whose name is two words', from: ['states'], test: (a, n) => /\s/.test(n), why: n => n + ' is one word.' }),
    derive({ id: 'st_k', cat: 'Geography', q: 'Name a US state with the letter K in it', from: ['states'], test: (a, n, l) => l.length > 2 && l.includes('k'), why: n => n + ' has no K.' }),
    derive({ id: 'cap_b', cat: 'Geography', q: 'Name a capital city that starts with B', from: ['eucaps', 'capitals'], test: (a, n, l) => l[0] === 'b', why: n => n + " doesn't start with B." }),
    derive({ id: 'us_ton', cat: 'Geography', q: 'Name a US city whose name ends in -TON', from: ['uscities'], test: (a, n, l) => l.endsWith('ton'), why: n => n + " doesn't end in -ton." }),
    derive({ id: 'an_long', cat: 'Nature', q: 'Name an animal with a one-word name of 9 or more letters', from: animalPool, test: (a, n, l) => oneWord(a, n) && l.length >= 9, why: n => n + (/\s/.test(n) ? ' is more than one word.' : ' is shorter than 9 letters.'), no: ANIMAL_NO }),
    derive({ id: 'an_dbl', cat: 'Nature', q: 'Name an animal with a one-word name that has a double letter (like the FF in giraffe)', from: animalPool, test: (a, n, l) => oneWord(a, n) && /([a-z])\1/.test(l), why: n => n + (/\s/.test(n) ? ' is more than one word.' : ' has no double letter.'), no: ANIMAL_NO }),
    derive({ id: 'an_p', cat: 'Nature', q: 'Name an animal that starts with P', from: animalPool, test: (a, n, l) => l[0] === 'p', why: n => n + " doesn't start with P.", no: ANIMAL_NO }),
    derive({ id: 'an_ends', cat: 'Nature', q: 'Name an animal with a one-word name ending in a vowel', from: animalPool, test: (a, n, l) => oneWord(a, n) && /[aeiou]$/.test(l), why: n => n + (/\s/.test(n) ? ' is more than one word.' : " doesn't end in a vowel."), no: ANIMAL_NO }),
    derive({ id: 'bird_col', cat: 'Nature', q: 'Name a bird with a colour in its name', from: ['birds', ANIMALS, 'flightless'], test: (a, n) => /(red|blue|black|white|green|gold|yellow|grey|gray|pink|purple|scarlet|crimson|orange|brown|ruby|indigo|vermilion|violet|azure|cerulean|silver|rose|snow|lilac|chestnut|ash|cinnamon|olive)/.test(n), why: n => n + ' has no colour in its name.' }),
    derive({ id: 'food_o', cat: 'Food & Drink', q: 'Name a one-word food or dish that ends in O', from: foodPool, test: (a, n, l) => oneWord(a, n) && l.endsWith('o'), why: n => n + (/\s/.test(n) ? ' is more than one word.' : " doesn't end in O.") }),
    derive({ id: 'food_z', cat: 'Food & Drink', q: 'Name a food or dish with a Z in its name', from: foodPool, test: (a, n, l) => l.includes('z'), why: n => n + ' has no Z.' }),
    derive({ id: 'berry', cat: 'Food & Drink', q: 'Name a fruit with "berry" in its name', from: ['fruit'], test: (a, n) => n.includes('berry'), why: n => n + ' isn\'t a "-berry".' }),
    derive({ id: 'el_noium', cat: 'Science', q: "Name a chemical element whose name doesn't end in -IUM", from: ['elements'], test: (a, n, l) => !l.endsWith('ium'), why: n => n + ' ends in -ium.' }),
    derive({ id: 'greek_a', cat: 'Culture', q: 'Name a Greek god, goddess or Titan whose name starts with A', from: ['greek'], test: (a, n, l) => l[0] === 'a', why: n => n + " doesn't start with A." }),
  );
  // later topic files reuse these to build more rule-based prompts
  window.OBSCURA_DERIVE = { derive, oneWord, COUNTRIES, ANIMALS, FOODS, animalPool, foodPool, ANIMAL_NO };
})();
