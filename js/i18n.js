/* Hindi and English. Hindi is written in the code; English is looked up here.
   {0}, {1} are the values in a sentence, in the order the Hindi uses them. */
(() => {
const KEY = 'safar-lang'; let lang = 'hi'; try { if (localStorage.getItem(KEY) === 'en') lang = 'en'; } catch (e) {}
const s = (n, w) => `${n} ${w}${+n === 1 ? '' : 's'}`;
const EN = {
  'भाषा / Language': 'Language',
  // screens
  'सफ़र': 'Safar', 'कहाँ चलना है?': 'Where to?', 'कौन सा लेवल?': 'Which level?', 'दुनिया बन रही है…': 'Building the world…', '{} बन रहा है…': 'Building {0}…', '{} बन रहा है… {}%': 'Building {0}… {1}%', 'चलो!': "Let's go!",
  'या तीर: चलाओ': 'or arrows: drive', 'हॉर्न': 'Horn', 'कैमरा': 'Camera', 'सड़क पर वापस': 'Back to road', 'संगीत': 'Music', 'रुको': 'Pause', 'समय': 'Time', 'पों': 'Horn', 'ब्रेक': 'Brake', 'गैस': 'Gas', 'बाएँ': 'Left', 'दाएँ': 'Right', 'किमी/घंटा': 'km/h', 'पेट्रोल': 'Petrol',
  'इंटरनेट चाहिए: 3D लाइब्रेरी नहीं मिली': 'Internet needed: the 3D library did not load', 'इस ब्राउज़र में 3D बंद है': '3D is switched off in this browser',
  'खुला सफ़र': 'Free ride', 'बंद': 'Locked', ', बंद': ', locked', '<b>खुला सफ़र</b><span>बिना घड़ी</span>': '<b>Free ride</b><span>No timer</span>', 'लेवल {}, {}': 'Level {0}, {1}', 'लेवल {}: {}': 'Level {0}: {1}', '।': '.', '। ': '. ',
  'सवारी बैठाओ, किराया कमाओ, जितनी दूर जा सको जाओ।': 'Pick up passengers, earn fares and go as far as you can.', ' सबसे अच्छी कमाई ₹{}।': ' Best earnings ₹{0}.', 'जहाँ मन करे चलो, कोई घड़ी नहीं': 'Go wherever you like, no timer',
  'चाय का ब्रेक': 'Tea break', 'लेवल {}: {}। {}।': 'Level {0}: {1}. {2}.', 'कमाई ₹{} • {} सवारी • {} किमी': (a, b, c) => `Earned ₹${a} • ${s(b, 'passenger')} • ${c} km`, 'आगे चलो': 'Keep going', 'फिर से खेलो': 'Play again', 'फिर से चलो': 'Start again', 'मेन्यू': 'Menu', 'अगला लेवल': 'Next level',
  // driving
  'सुबह': 'Morning', 'दोपहर': 'Midday', 'सुनहरी शाम': 'Golden evening', 'सूर्यास्त': 'Sunset', 'रात': 'Night', 'संगीत चालू': 'Music on', 'संगीत बंद': 'Music off',
  'ध्यान से!': 'Careful!', 'अरे, घर है!': "Hey, that's a house!", 'ट्रक वाले भैया!': 'Watch out for the truck!', 'ऑटो पानी में चला गया!': 'Your auto went into the water!',
  'सवारी उतारने के लिए रुको': 'Stop to drop off your passenger', '{} पहुँच गए! किराया ₹{} + बख़्शीश ₹{}': '{0} has arrived! Fare ₹{1} + tip ₹{2}', '{} पीछे छूट गया! सवारी नाराज़ होकर उतर गई': 'You missed {0}! Your passenger got off, annoyed', '{} आ गया, धीरे करो': '{0} is just ahead, slow down', 'सवारी बैठाने के लिए रुको': 'Stop to pick up the passenger', 'आगे सवारी खड़ी है': 'Passenger waiting ahead',
  'पेट्रोल भर रहा है…': 'Filling up…', 'पैसे ख़त्म! पहले सवारी बैठाओ': 'No money! Pick up a passenger first', 'पेट्रोल कम है, पंप {} मीटर आगे': 'Low petrol, pump in {0} m', 'रास्ता भटक गए? R दबाओ': 'Lost? Press R', 'चलो, सवारी आगे खड़ी है!': "Let's go, a passenger is waiting ahead!",
  '{} मीटर': '{0} m', 'पहुँच गए': 'Arrived', '{} मीटर पीछे': '{0} m behind', 'ख़ुश': 'Happy', 'ठीक-ठाक': 'Okay', 'नाराज़': 'Annoyed', 'ऑटो ख़ाली है': 'Your auto is empty', 'अगली सवारी: {}, {} मीटर': 'Next passenger: {0}, {1} m', ' मी': ' m',
  // goals
  '{} सवारी पहुँचाओ': a => `Drop off ${s(a, 'passenger')}`, '{} सिक्के जमा करो': 'Collect {0} coins', '{} किमी आगे पहुँचो': 'Get {0} km up the road', '₹{} कमाओ': 'Earn ₹{0}', ', {}:{} मिनट में': ' in {0}:{1}', ', एक भी टक्कर नहीं': ', with no bumps', ', ज़्यादा से ज़्यादा {} टक्कर': ', with at most {0} bumps',
  'सवारी {}/{}': 'Passengers {0}/{1}', 'सिक्के {}/{}': 'Coins {0}/{1}', '{}/{} मीटर': '{0}/{1} m', 'टक्कर {}/{}': 'Bumps {0}/{1}', 'टक्कर {}': 'Bumps {0}',
  'बहुत टक्कर हो गई!': 'Too many bumps!', 'इस लेवल में {} से ज़्यादा टक्कर नहीं चलेगी।': 'This level allows at most {0} bumps.', 'इस लेवल में एक भी टक्कर नहीं चलेगी।': 'This level allows no bumps at all.', 'समय ख़त्म!': "Time's up!", '{} तक पहुँचे।': 'You got to: {0}.', 'पेट्रोल ख़त्म!': 'Out of petrol!', 'पंप हर तीसरे गाँव में है, रुककर भर लो।': 'Every third village has a pump. Stop there to fill up.', 'कमाई ₹{} • {} सवारी • {} किमी। सबसे अच्छी कमाई ₹{}': (a, b, c, d) => `Earned ₹${a} • ${s(b, 'passenger')} • ${c} km. Best earnings ₹${d}`,
  'बिना टक्कर का सितारा मिला': 'You got the no-bump star', 'बिना टक्कर चलाओ तो एक सितारा और': 'Drive without a bump for another star', 'तेज़ी का सितारा मिला': 'You got the speed star', '{} सेकंड बचाओ तो एक सितारा और': 'Finish with {0} seconds left for another star', '{} पूरा!': '{0} complete!', 'लेवल पूरा!': 'Level complete!', '{}: {} सेकंड बाकी, {} टक्कर। {}।': (a, b, c, d) => `${a}: ${s(b, 'second')} left, ${s(c, 'bump')}. ${d}.`,
  // passengers
  'पिंकी': 'Pinky', 'भैया, जल्दी चलो, शादी में जाना है!': 'Hurry, bhaiya, I have a wedding to get to!', 'गुप्ता जी': 'Gupta ji', 'मीटर से चलोगे ना?': 'You do go by the meter, right?', 'शर्मा आंटी': 'Sharma Aunty', 'बेटा, आराम से चलाना।': 'Drive gently, beta.', 'बंटी': 'Bunty', 'भैया, थोड़ा तेज़!': 'A bit faster, bhaiya!', 'दादी माँ': 'Dadi Maa', 'मंदिर के दर्शन करने हैं।': 'I want to visit the temple.', 'मास्टर जी': 'Master ji', 'स्कूल की घंटी बजने वाली है!': 'The school bell is about to ring!', 'रिंकू': 'Rinku', 'खिड़की वाली सीट मेरी!': 'I get the window seat!', 'फ़ौजी साहब': 'Fauji Sahab', 'छुट्टी पर घर जा रहा हूँ।': "I'm going home on leave.", 'कमला दीदी': 'Kamla Didi', 'सेब की पेटी संभाल के!': 'Mind my box of apples!',
  // painted boards
  'फिर मिलेंगे': 'See you again', 'शुभ यात्रा': 'Happy Journey', 'हॉर्न ओके प्लीज़': 'Horn OK Please', 'बुरी नज़र वाले': 'To the evil eye:', 'तेरा भी भला हो': 'bless you too', 'जगह मिलने पर': 'When there is room', 'पास दिया जाएगा': 'you may pass', 'धीरे चलोगे तो': 'Drive slowly and', 'बार-बार मिलोगे': 'we meet again', 'शिव मंदिर': 'Shiv Mandir', 'पेट्रोल पंप': 'Petrol Pump', 'केसरगढ़ क़िला': 'Kesargarh Fort',
  // surprises
  'चाय टर्बो': 'Turbo chai', 'छतरी उड़ान': 'Umbrella flight', 'होली': 'Holi', 'येति': 'Yeti', 'रेत का बवंडर': 'Sand twister', 'नारियल की बारिश': 'Coconut storm', 'उड़न तश्तरी': 'Flying saucer', 'महा-ऑटो': 'Mega auto', 'अचानक दिवाली': 'Sudden Diwali', 'नोटों की बारिश': 'Raining money', 'एलियन सवारी': 'Alien passenger', 'भूतनी': 'Ghost', 'फ़िल्मी हीरो': 'Film star', 'चोर और पुलिस': 'Cops and robber',
  'अजूबे मिले {}/{}': 'Surprises found {0}/{1}', '। रास्ते में नज़र रखो!': '. Keep an eye on the road!', 'उड़ान': 'Take off', 'पुलिस': 'Police',
  'कड़क चाय! टर्बो!': 'Strong chai! Turbo!', 'उड़ चला ऑटो!': 'The auto can fly!', 'बुरा न मानो, होली है!': 'Happy Holi!', 'येति आ गया!': "It's a yeti!", 'हॉर्न बजाकर येति को भगाओ! {}/3': 'Honk to scare the yeti off! {0}/3', 'येति डरकर भाग गया! +₹100': 'You scared the yeti away! +₹100', 'येति थक गया और लौट गया': 'The yeti got tired and went home', 'छपाक! बर्फ़ का गोला': 'Splat! A snowball',
  'धम्म! नारियल गिरा': 'Thud! A coconut', 'रेत का बवंडर!': 'Sand twister!', 'ऑटो उड़ गया! पकड़ के बैठो!': 'Up you go! Hold on tight!', 'उड़न तश्तरी!': 'A flying saucer!', 'एलियन ऑटो उठा ले गए!': 'Aliens are taking your auto!', 'एलियन बोले: फिर मिलेंगे!': 'The aliens say: see you again!', 'तूफ़ान! सिर बचाओ, नारियल गिर रहे हैं!': 'Storm! Mind the falling coconuts!', 'लाल घेरे से बचो!': 'Stay out of the red circles!', 'तूफ़ान रुक गया! +₹{}': 'The storm has passed! +₹{0}', 'एक भी नारियल नहीं लगा! +₹{}': 'Not one coconut hit you! +₹{0}',
  'महा-ऑटो! ट्रक उड़ा दो!': 'Mega auto! Send the trucks flying!', 'महा-ऑटो: {}': 'Mega auto: {0}', 'ट्रक उड़ गया! +₹40': 'Truck launched! +₹40', 'नोटों की बारिश! लूट लो!': "It's raining money! Grab it!", 'अचानक दिवाली!': 'Sudden Diwali!',
  'ज़ूज़ू': 'Zuzu', 'पृथ्वी अच्छी है, पर मीटर बहुत महँगा है!': 'Nice planet, but your meter is too expensive!', 'सफ़ेद साड़ी वाली': 'Lady in white', 'भैया… शमशान घाट चलोगे?': 'Bhaiya… will you go to the cremation ground?', 'सुपरस्टार सितारा कुमार': 'Superstar Sitara Kumar', 'चलो! पब्लिक पीछे पड़ी है!': 'Drive! The fans are after me!', 'कल्लू चोर': 'Kallu the thief', 'भगाओ! पुलिस पीछे है!': 'Go, go! The police are behind us!',
  'सीट पर… कोई नहीं है?!': 'The seat… is empty?!', 'सीट खाली थी… बस ₹{} के सोने के सिक्के पड़े थे': 'The seat was empty… just ₹{0} in gold coins', 'पुलिस {} मीटर पीछे, भगाओ!': 'Police {0} m behind, step on it!', 'पकड़े गए! जुर्माना ₹{}': 'Caught! Fine ₹{0}',
  // Himachal
  'हिमाचल': 'Himachal', 'देवदार, बर्फ़ और झील': 'Cedars, snow and a lake', 'गौ माता को रास्ता दो! (H)': 'Make way for the cow! (H)', 'शेर-ए-पहाड़ ढाबा': 'Mountain Lion Dhaba', 'गरम चाय • मैगी': 'Hot Chai • Maggi', 'अपना ढाबा': 'Apna Dhaba',
  'देवदार गाँव': 'Devdar Village', 'चायपुर': 'Chaipur', 'नीलझील': 'Neeljheel', 'बुरांश खेड़ा': 'Buransh Kheda', 'घंटीधार': 'Ghantidhar', 'सेबबाग': 'Sebbagh', 'बर्फ़ीली चौकी': 'Snow Post', 'सरसों ताल': 'Sarson Tal', 'कोहरा मोड़': 'Foggy Bend', 'मालपुर': 'Malpur', 'झरनाघाट': 'Jharnaghat', 'ऊनवाला गाँव': 'Wool Village',
  'दुर्घटना से': 'Better late', 'देर भली': 'than never', 'पहाड़ सुंदर हैं': 'Hills are lovely', 'मोड़ अंधे हैं': 'bends are blind', 'घर पर कोई': 'Someone at home', 'राह देख रहा है': 'is waiting', 'रफ़्तार कम': 'Less speed', 'नज़ारे ज़्यादा': 'more views', 'आगे मोड़ है': 'Bend ahead', 'चाय भी है': 'and chai too', 'हॉर्न बजाओ': 'Sound horn', 'गाय हटाओ': 'move the cow',
  'पहली सवारी': 'First passenger', 'सिक्कों की सड़क': 'Road of coins', 'तीन गाँव, तीन सवारी': 'Three villages, three riders', 'रात का रास्ता': 'The night road', 'पहाड़ का उस्ताद': 'Master of the mountains',
  // Rajasthan
  'राजस्थान': 'Rajasthan', 'रेत के टीले और ऊँट': 'Sand dunes and camels', 'ऊँट जी को रास्ता दो! (H)': 'Make way for the camel! (H)', 'मरुधर ढाबा': 'Marudhar Dhaba', 'दाल बाटी चूरमा': 'Dal Baati Churma', 'ठंडी छाछ • चाय': 'Cold Chaas • Chai',
  'रेतपुर': 'Retpur', 'ऊँटवाला': 'Untwala', 'सोनाधोरा': 'Sonadhora', 'खेजड़ी गाँव': 'Khejri Village', 'मोरबाग': 'Morbagh', 'लाल हवेली': 'Lal Haveli', 'मीठा कुआँ': 'Sweet Well', 'घूमर ढाणी': 'Ghoomar Dhani', 'चाँदी टीला': 'Silver Dune', 'पगड़ीपुर': 'Pagdipur', 'केसरगढ़': 'Kesargarh', 'छाछवाली ढाणी': 'Chaas Dhani',
  'धीरे चलो': 'Go slow', 'रेत है, रेस नहीं': 'sand, not a race', 'पानी पीते रहो': 'Drink water', 'आगे धूप है': 'sun ahead', 'पधारो': 'Welcome', 'आराम से पधारो': 'take it easy', 'ऊँट हटाओ': 'move the camel', 'राम राम ज़्यादा': 'more hellos',
  'पधारो सा': 'Welcome, guest', 'रेगिस्तान की दौड़': 'Desert dash', 'सोने की रेत': 'Golden sand', 'चाँदनी रात': 'Moonlit night', 'मरुधर का राजा': 'King of the desert',
  // Kerala
  'केरल': 'Kerala', 'नारियल, बैकवॉटर और हाथी': 'Palms, backwaters and elephants', 'गजराज को रास्ता दो! (H)': 'Make way for the elephant! (H)', 'मलाबार चाय': 'Malabar Chai', 'केले के चिप्स': 'Banana Chips', 'नारियल पानी': 'Coconut Water',
  'नारियलपुर': 'Nariyalpur', 'नाव घाट': 'Boat Jetty', 'इलायची मोड़': 'Cardamom Bend', 'केलाबाग': 'Banana Grove', 'हाथीपुरम': 'Hathipuram', 'मोती तट': 'Pearl Shore', 'मसालापुर': 'Masalapur', 'कमल ताल': 'Lotus Lake', 'बारिशगाँव': 'Rain Village', 'शंख किनारा': 'Conch Shore', 'पानवाड़ी': 'Paanwadi', 'झींगा घाट': 'Prawn Jetty',
  'सड़क गीली है': 'Road is wet', 'हाथी हटाओ': 'move the elephant', 'सिर बचाओ': 'Mind your head', 'नारियल गिरते हैं': 'coconuts fall', 'हरियाली ज़्यादा': 'more green', 'आगे पुल नहीं': 'No bridge ahead', 'पानी है': 'just water',
  'नाव घाट की सवारी': 'Ride to the jetty', 'नारियल और सिक्के': 'Coconuts and coins', 'बिना खरोंच': 'Not a scratch', 'पानी किनारे की दौड़': 'Waterside dash', 'केरल का कप्तान': 'Captain of Kerala',
  // Ladakh
  'लद्दाख': 'Ladakh', 'नीली झील, भूरे पहाड़ और याक': 'Blue lake, brown peaks and yaks', 'याक भाई को रास्ता दो! (H)': 'Make way for the yak! (H)', 'थुकपा • मोमो': 'Thukpa • Momo', 'मक्खन वाली चाय': 'Butter Tea', 'आख़िरी ढाबा': 'The Last Dhaba',
  'नीलम झील': 'Neelam Lake', 'याकपुर': 'Yakpur', 'खुबानी गाँव': 'Apricot Village', 'हवा दर्रा': 'Windy Pass', 'स्तूप मोड़': 'Stupa Bend', 'चाँदघाटी': 'Moon Valley', 'पश्म गाँव': 'Pashm Village', 'बर्फ़ दर्रा': 'Snow Pass', 'ऊनी बस्ती': 'Wool Hamlet', 'तारा चौकी': 'Star Post', 'पत्थर नगर': 'Stone Town', 'मोमो मोड़': 'Momo Bend',
  'साँस लो': 'Take a breath', 'नज़ारा लो': 'take in the view', 'याक हटाओ': 'move the yak', 'ऊँचाई ज़्यादा': 'More height', 'जल्दी कम': 'less hurry', 'यहाँ मोड़ तेज़ हैं': 'Bends are sharp', 'आप मत बनो': "you needn't be",
  'पहला दर्रा': 'The first pass', 'तेज़ मोड़': 'Sharp bends', 'तारों के नीचे': 'Under the stars', 'चार सवारी, एक सड़क': 'Four riders, one road', 'हिमालय का बादशाह': 'Emperor of the Himalaya'
};
const HI = /[\u0900-\u097f]/, missing = new Set();
/* t('text') or t`text ${value}` */
const t = (q, ...v) => {
  const tag = Array.isArray(q), k = tag ? q.join('{}') : q; if (typeof k !== 'string') return k;
  if (lang === 'hi') { let i = 0; return tag ? k.replace(/\{\}/g, () => v[i++]) : k; }
  const e = EN[k]; if (e === undefined) { if (HI.test(k)) missing.add(k); let i = 0; return tag ? k.replace(/\{\}/g, () => v[i++]) : k; }
  return typeof e === 'function' ? e(...v) : tag ? e.replace(/\{(\d)\}/g, (_, i) => v[i]) : e;
};
/* translate every Hindi string inside the list of places */
const deep = o => { for (const k in o) { if (typeof o[k] === 'string') { if (HI.test(o[k])) o[k] = t(o[k]); } else if (o[k] && typeof o[k] === 'object') deep(o[k]); } };
const page = () => {
  document.documentElement.lang = lang; document.title = t(document.title);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, x = n.nodeValue.trim(); if (HI.test(x) && !n.parentElement.closest('#lang')) n.nodeValue = t(x); }
  document.querySelectorAll('[aria-label]').forEach(e => e.setAttribute('aria-label', t(e.getAttribute('aria-label'))));
  document.querySelectorAll('#lang button').forEach(b => { b.setAttribute('aria-pressed', b.lang === lang); b.onclick = () => { if (b.lang === lang) return; try { localStorage.setItem(KEY, b.lang); } catch (e) {} location.reload(); }; });
};
window.G = window.G || {}; Object.assign(G, { t, lang, missing }); deep(G.LOCS); page();
})();
