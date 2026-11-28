'use strict';
// Prototype welfare scheme dataset + deterministic profile extraction (Tamil / Tanglish / Hindi / English).
// IMPORTANT: indicative guidance only — benefits and eligibility change; always verify on official portals.
const { has } = require('./text');

const DOCS = {
  aadhaar: { en: 'Aadhaar card', ta: 'ஆதார் அட்டை' },
  ration: { en: 'Ration card', ta: 'குடும்ப அட்டை (ரேஷன் கார்டு)' },
  income: { en: 'Income certificate', ta: 'வருமானச் சான்றிதழ்' },
  bank: { en: 'Bank passbook (Aadhaar-linked)', ta: 'வங்கி passbook (ஆதார் இணைப்புடன்)' },
  photo: { en: 'Passport-size photo', ta: 'பாஸ்போர்ட் அளவு புகைப்படம்' },
  age: { en: 'Age proof (birth certificate / school certificate)', ta: 'வயதுச் சான்று' },
  land: { en: 'Land records (patta / chitta)', ta: 'நில ஆவணங்கள் (பட்டா / சிட்டா)' },
  community: { en: 'Community certificate', ta: 'சாதிச் சான்றிதழ்' },
  school: { en: 'School / college ID or bonafide certificate', ta: 'பள்ளி / கல்லூரி அடையாள அட்டை அல்லது படிப்புச் சான்று' },
  medical: { en: 'Medical records / hospital estimate', ta: 'மருத்துவ ஆவணங்கள் / மருத்துவமனை மதிப்பீடு' },
  residence: { en: 'Address / residence proof', ta: 'இருப்பிடச் சான்று' },
  vendor: { en: 'Vending certificate or shop licence / letter from ULB', ta: 'வியாபாரச் சான்று அல்லது கடை உரிமம் / நகராட்சி கடிதம்' },
  mobile: { en: 'Mobile number linked to Aadhaar', ta: 'ஆதாருடன் இணைந்த மொபைல் எண்' },
  mcp: { en: 'Pregnancy registration (RCH / Mother-Child Protection card)', ta: 'கர்ப்பப் பதிவு (RCH / தாய்-சேய் நல அட்டை)' },
  death: { en: "Husband's death certificate", ta: 'கணவரின் இறப்புச் சான்றிதழ்' },
  work: { en: 'Proof of work (employer letter / union certificate)', ta: 'வேலைச் சான்று (முதலாளி கடிதம் / சங்கச் சான்று)' },
  trade: { en: 'Trade / artisan proof', ta: 'தொழில் / கைவினைஞர் சான்று' },
};

// Tag detection keywords
const TAGS = {
  widow: ['widow', 'vidhava', 'husband passed', 'husband died', 'husband expired', 'விதவை', 'கணவர் இல்லை', 'கணவனை இழந்த', 'கணவர் இறந்', 'विधवा'],
  women: ['woman', 'women', 'lady', 'female', 'wife', 'mother', 'amma', 'magalir', 'single mother', 'பெண்', 'மகளிர்', 'அம்மா', 'महिला', 'औरत'],
  farmer: ['farmer', 'farming', 'agricultur', 'vivasayi', 'vivasaya', 'acre', 'paddy', 'விவசாய', 'ஏக்கர்', 'किसान', 'खेती', 'एकड़'],
  vendor: ['shop', 'kadai', 'vendor', 'hawker', 'thallu vandi', 'tea stall', 'street vendor', 'business', 'கடை', 'தள்ளுவண்டி', 'வியாபார', 'दुकान', 'ठेला', 'रेहड़ी'],
  labour: ['daily wage', 'coolie', 'kooli', 'labour', 'laborer', 'labourer', 'helper', 'driver', 'dihadi', 'தினக்கூலி', 'கூலி', 'தொழிலாளி', 'मजदूर', 'दिहाड़ी'],
  construction: ['construction', 'mason', 'building work', 'kattida', 'கட்டுமான', 'மேஸ்திரி', 'निर्माण', 'राजमिस्त्री'],
  artisan: ['weaver', 'potter', 'carpenter', 'tailor', 'blacksmith', 'goldsmith', 'cobbler', 'barber', 'artisan', 'நெசவு', 'தச்சர்', 'கைவினை', 'தையல்', 'बुनकर', 'कारीगर', 'दर्जी'],
  elder: ['elderly', 'senior citizen', 'old age', 'paati', 'thatha', 'முதியவர்', 'வயதான', 'முதியோர்', 'बुज़ुर्ग', 'बुजुर्ग'],
  student: ['student', 'college', 'school', 'scholarship', 'studying', 'படிக்க', 'மாணவ', 'மாணவி', 'छात्र', 'पढ़'],
  girl: ['girl', 'daughter', 'மகள்', 'மாணவி', 'बेटी', 'छात्रा', 'लड़की'],
  pregnant: ['pregnant', 'pregnancy', 'expecting', 'delivery', 'கர்ப்ப', 'गर्भवती', 'गर्भ'],
  lowIncome: ['low income', 'poor', 'no income', 'no regular income', 'bpl', 'below poverty', 'financial problem', 'no money', 'வறுமை', 'வருமானம் குறைவு', 'வருமானம் இல்லை', 'पैसे नहीं', 'गरीब', 'आय नहीं'],
  rationCard: ['ration card', 'ration', 'ரேஷன்', 'குடும்ப அட்டை', 'राशन'],
  noHouse: ['no house', 'rented house', 'rent house', 'kutcha', 'hut', 'thatched', 'homeless', 'வீடு இல்லை', 'குடிசை', 'வாடகை வீடு', 'घर नहीं', 'झोपड़ी', 'किराए'],
  health: ['hospital', 'surgery', 'treatment', 'medical', 'operation', 'illness', 'disease', 'cancer', 'dialysis', 'மருத்துவ', 'அறுவை', 'சிகிச்சை', 'इलाज', 'अस्पताल', 'बीमारी'],
};
const TAG_LABEL = {
  widow: ['widow', 'விதவை'], women: ['woman', 'பெண்'], farmer: ['farmer', 'விவசாயி'], vendor: ['shop / street vendor', 'கடை / தெரு வியாபாரி'],
  labour: ['daily-wage worker', 'தினக்கூலி'], construction: ['construction worker', 'கட்டுமானத் தொழிலாளி'], artisan: ['artisan', 'கைவினைஞர்'],
  elder: ['senior citizen (60+)', 'மூத்த குடிமகன் (60+)'], student: ['student', 'மாணவர்'], girl: ['girl / daughter', 'பெண் குழந்தை'],
  pregnant: ['pregnancy', 'கர்ப்பம்'], lowIncome: ['low income', 'குறைந்த வருமானம்'], rationCard: ['ration card holder', 'ரேஷன் அட்டை'],
  noHouse: ['no pucca house', 'நிரந்தர வீடு இல்லை'], health: ['health / treatment need', 'மருத்துவத் தேவை'],
};

function extractProfile(text) {
  const tags = new Set();
  for (const [tag, kws] of Object.entries(TAGS)) if (has(text, kws)) tags.add(tag);
  if (tags.has('widow')) tags.add('women');
  if (tags.has('student') && tags.has('girl')) tags.add('girlStudent');

  let age = null;
  const am = text.match(/(\d{1,2})\s*(?:years?|yrs?|vayasu|vayadhu|வயது|வயசு|साल|वर्ष)|(?:age|vayasu|வயது|उम्र)\s*(?:is|:)?\s*(\d{1,2})/i);
  if (am) age = parseInt(am[1] || am[2], 10);
  if (age !== null && age >= 60) tags.add('elder');

  let incomeLakh = null;
  const im = text.match(/(\d+(?:\.\d+)?|one|ஒரு|ek|एक)\s*(?:lakh|lakhs|லட்சம்|இலட்சம்|लाख)/i);
  if (im) incomeLakh = /^\d/.test(im[1]) ? parseFloat(im[1]) : 1;
  if (incomeLakh !== null && incomeLakh <= 1.2) tags.add('lowIncome');
  if (tags.has('rationCard')) tags.add('lowIncome');

  return { tags: [...tags], age, incomeLakh };
}

// core: all required | anyOf: at least one (if non-empty) | optional: boosts fit | maxIncomeLakh / ageRange: hard limits when known
const SCHEMES = [
  { id: 'kmut', nameEn: 'Kalaignar Magalir Urimai Thogai', nameTa: 'கலைஞர் மகளிர் உரிமைத் தொகை', catEn: 'Women', catTa: 'மகளிர்',
    benefitEn: 'Monthly cash assistance (about ₹1,000) for eligible women heads of family in Tamil Nadu.', benefitTa: 'தகுதியுள்ள குடும்பத் தலைவியான பெண்களுக்கு மாதம் சுமார் ₹1,000 உதவித்தொகை.',
    core: ['women'], anyOf: [], optional: ['lowIncome', 'rationCard', 'widow'], maxIncomeLakh: 2.5, docs: ['aadhaar', 'ration', 'bank', 'income', 'mobile'] },
  { id: 'cmchis', nameEn: "Chief Minister's Comprehensive Health Insurance (CMCHIS)", nameTa: 'முதலமைச்சரின் விரிவான மருத்துவக் காப்பீட்டுத் திட்டம்', catEn: 'Health', catTa: 'சுகாதாரம்',
    benefitEn: 'Cashless treatment cover up to about ₹5 lakh per family per year at empanelled hospitals.', benefitTa: 'பட்டியலிடப்பட்ட மருத்துவமனைகளில் குடும்பத்திற்கு ஆண்டுக்கு சுமார் ₹5 லட்சம் வரை பணமில்லா சிகிச்சை.',
    core: [], anyOf: ['lowIncome', 'health', 'rationCard', 'labour'], optional: ['elder'], maxIncomeLakh: 1.2, docs: ['aadhaar', 'ration', 'income', 'photo'] },
  { id: 'pmjay', nameEn: 'Ayushman Bharat – PM-JAY', nameTa: 'ஆயுஷ்மான் பாரத் – PM-JAY', catEn: 'Health', catTa: 'சுகாதாரம்',
    benefitEn: 'Health cover of up to about ₹5 lakh per family per year for eligible (SECC-listed) families.', benefitTa: 'தகுதியுள்ள குடும்பங்களுக்கு ஆண்டுக்கு சுமார் ₹5 லட்சம் வரை மருத்துவக் காப்பீடு.',
    core: [], anyOf: ['lowIncome', 'health', 'labour', 'rationCard'], optional: ['elder'], docs: ['aadhaar', 'ration', 'mobile'] },
  { id: 'pmkisan', nameEn: 'PM-KISAN Samman Nidhi', nameTa: 'பிரதமர் கிசான் சம்மான் நிதி', catEn: 'Farmers', catTa: 'விவசாயிகள்',
    benefitEn: '₹6,000 per year in three instalments to landholding farmer families.', benefitTa: 'நிலம் உள்ள விவசாயக் குடும்பங்களுக்கு ஆண்டுக்கு ₹6,000 (மூன்று தவணைகளில்).',
    core: ['farmer'], anyOf: [], optional: ['lowIncome'], docs: ['aadhaar', 'land', 'bank', 'mobile'] },
  { id: 'ujjwala', nameEn: 'PM Ujjwala Yojana', nameTa: 'பிரதமர் உஜ்வலா யோஜனா', catEn: 'Social Security', catTa: 'சமூகப் பாதுகாப்பு',
    benefitEn: 'Free LPG connection for women from poor households.', benefitTa: 'ஏழைக் குடும்பப் பெண்களுக்கு இலவச LPG இணைப்பு.',
    core: ['women'], anyOf: ['lowIncome', 'rationCard', 'labour', 'noHouse'], optional: [], docs: ['aadhaar', 'ration', 'bank', 'photo'] },
  { id: 'widowpension', nameEn: 'Destitute Widow Pension (Tamil Nadu)', nameTa: 'ஆதரவற்ற விதவை உதவித்தொகை (தமிழ்நாடு)', catEn: 'Social Security', catTa: 'சமூகப் பாதுகாப்பு',
    benefitEn: 'Monthly pension for destitute widows with no other means of support.', benefitTa: 'வேறு ஆதரவு இல்லாத ஆதரவற்ற விதவைகளுக்கு மாத உதவித்தொகை.',
    core: ['widow'], anyOf: [], optional: ['lowIncome', 'rationCard'], docs: ['aadhaar', 'death', 'ration', 'bank', 'residence'] },
  { id: 'oldage', nameEn: 'Old Age Pension (IGNOAPS / State)', nameTa: 'முதியோர் உதவித்தொகை', catEn: 'Social Security', catTa: 'சமூகப் பாதுகாப்பு',
    benefitEn: 'Monthly pension for senior citizens (60+) from low-income households.', benefitTa: 'குறைந்த வருமானக் குடும்பங்களைச் சேர்ந்த 60+ வயது முதியோருக்கு மாத உதவித்தொகை.',
    core: ['elder'], anyOf: [], optional: ['lowIncome', 'rationCard', 'widow'], docs: ['aadhaar', 'age', 'ration', 'bank', 'residence', 'photo'] },
  { id: 'pudhumai', nameEn: 'Pudhumai Penn', nameTa: 'புதுமைப் பெண்', catEn: 'Education', catTa: 'கல்வி',
    benefitEn: 'About ₹1,000 per month for girls from government schools pursuing higher education.', benefitTa: 'அரசுப் பள்ளியில் படித்து உயர்கல்வி பயிலும் மாணவிகளுக்கு மாதம் சுமார் ₹1,000.',
    core: ['girlStudent'], anyOf: [], optional: ['lowIncome'], docs: ['aadhaar', 'school', 'bank', 'residence'] },
  { id: 'scholar', nameEn: 'Post-Matric Scholarships (central / state)', nameTa: 'மேல்நிலைக்குப் பிந்தைய கல்வி உதவித்தொகை', catEn: 'Education', catTa: 'கல்வி',
    benefitEn: 'Tuition and maintenance support for eligible students; category and income rules vary.', benefitTa: 'தகுதியுள்ள மாணவர்களுக்கு கல்விக் கட்டணம் மற்றும் பராமரிப்பு உதவி; விதிகள் மாறுபடும்.',
    core: ['student'], anyOf: [], optional: ['lowIncome', 'rationCard'], docs: ['aadhaar', 'school', 'community', 'income', 'bank'] },
  { id: 'svanidhi', nameEn: 'PM SVANidhi (Street Vendor Loan)', nameTa: 'பிரதமர் SVANidhi (தெருவோர வியாபாரி கடன்)', catEn: 'Livelihood', catTa: 'வாழ்வாதாரம்',
    benefitEn: 'Collateral-free working-capital loan starting at ₹10,000, with interest subsidy on timely repayment.', benefitTa: 'அடமானம் இல்லாத ₹10,000 முதல் தொடங்கும் மூலதனக் கடன்; சரியாகத் திருப்பினால் வட்டி மானியம்.',
    core: ['vendor'], anyOf: [], optional: ['lowIncome'], docs: ['aadhaar', 'vendor', 'bank', 'mobile'] },
  { id: 'mudra', nameEn: 'PM MUDRA Loan', nameTa: 'பிரதமர் முத்ரா கடன்', catEn: 'Livelihood', catTa: 'வாழ்வாதாரம்',
    benefitEn: 'Collateral-free loans for small businesses and shops (Shishu tier up to ₹50,000).', benefitTa: 'சிறு கடை / தொழிலுக்கு அடமானம் இல்லாத கடன் (சிசு பிரிவு ₹50,000 வரை).',
    core: ['vendor'], anyOf: [], optional: [], docs: ['aadhaar', 'vendor', 'bank', 'photo', 'residence'] },
  { id: 'vishwakarma', nameEn: 'PM Vishwakarma', nameTa: 'பிரதமர் விஸ்வகர்மா', catEn: 'Livelihood', catTa: 'வாழ்வாதாரம்',
    benefitEn: 'Skill training, toolkit incentive and low-interest credit for traditional artisans.', benefitTa: 'பாரம்பரியக் கைவினைஞர்களுக்கு பயிற்சி, கருவித் தொகுப்பு ஊக்கத்தொகை, குறைந்த வட்டிக் கடன்.',
    core: ['artisan'], anyOf: [], optional: [], docs: ['aadhaar', 'trade', 'bank', 'mobile'] },
  { id: 'tncwwb', nameEn: 'TN Construction Workers Welfare Board', nameTa: 'தமிழ்நாடு கட்டுமானத் தொழிலாளர் நல வாரியம்', catEn: 'Labour', catTa: 'தொழிலாளர் நலம்',
    benefitEn: 'Registered workers get education, marriage, maternity, accident and pension assistance.', benefitTa: 'பதிவு பெற்ற தொழிலாளர்களுக்கு கல்வி, திருமணம், மகப்பேறு, விபத்து, ஓய்வூதிய உதவிகள்.',
    core: ['construction'], anyOf: [], optional: ['lowIncome'], ageRange: [18, 60], docs: ['aadhaar', 'work', 'bank', 'photo', 'age'] },
  { id: 'eshram', nameEn: 'e-Shram (Unorganised Workers Card)', nameTa: 'இ-ஷ்ரம் (அமைப்புசாரா தொழிலாளர் அட்டை)', catEn: 'Labour', catTa: 'தொழிலாளர் நலம்',
    benefitEn: 'Free registration with accident insurance cover (about ₹2 lakh) and access to other labour schemes.', benefitTa: 'இலவசப் பதிவு; விபத்துக் காப்பீடு (சுமார் ₹2 லட்சம்) மற்றும் பிற தொழிலாளர் திட்டங்களுக்கான அணுகல்.',
    core: [], anyOf: ['labour', 'construction', 'vendor', 'artisan'], optional: [], ageRange: [16, 59], docs: ['aadhaar', 'bank', 'mobile'] },
  { id: 'apy', nameEn: 'Atal Pension Yojana', nameTa: 'அடல் ஓய்வூதியத் திட்டம்', catEn: 'Social Security', catTa: 'சமூகப் பாதுகாப்பு',
    benefitEn: 'Guaranteed monthly pension of ₹1,000–₹5,000 after age 60 for a small monthly contribution (age 18–40 to join).', benefitTa: '60 வயதுக்குப் பிறகு மாதம் ₹1,000–₹5,000 உறுதியான ஓய்வூதியம் (சேர 18–40 வயது).',
    core: [], anyOf: ['labour', 'vendor', 'artisan', 'farmer', 'construction'], optional: [], ageRange: [18, 40], docs: ['aadhaar', 'bank', 'mobile'] },
  { id: 'pmay', nameEn: 'PM Awas Yojana (Housing)', nameTa: 'பிரதமர் அவாஸ் யோஜனா (வீட்டுவசதி)', catEn: 'Housing', catTa: 'வீட்டுவசதி',
    benefitEn: 'Financial assistance to build or buy a pucca house for eligible families without one.', benefitTa: 'நிரந்தர வீடு இல்லாத தகுதியுள்ள குடும்பங்களுக்கு வீடு கட்ட / வாங்க நிதி உதவி.',
    core: ['noHouse'], anyOf: [], optional: ['lowIncome', 'rationCard'], docs: ['aadhaar', 'income', 'residence', 'bank', 'ration'] },
  { id: 'maternity', nameEn: 'Maternity Benefit (Dr. Muthulakshmi Reddy / PMMVY)', nameTa: 'மகப்பேறு உதவித்தொகை (டாக்டர் முத்துலட்சுமி ரெட்டி / PMMVY)', catEn: 'Women', catTa: 'மகளிர்',
    benefitEn: 'Cash assistance and nutrition support during pregnancy and after delivery; amounts vary by scheme.', benefitTa: 'கர்ப்ப காலத்திலும் பிரசவத்திற்குப் பின்னும் நிதி மற்றும் ஊட்டச்சத்து உதவி; தொகை திட்டத்திற்கு ஏற்ப மாறும்.',
    core: ['pregnant'], anyOf: [], optional: ['lowIncome', 'rationCard'], docs: ['aadhaar', 'mcp', 'bank', 'income'] },
];

const fitTa = { 'Strong fit': 'அதிக பொருத்தம்', 'Possible fit': 'பொருத்தம் இருக்கலாம்' };

function matchSchemes(rawText) {
  const text = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!text) { const e = new Error('Please describe your household or situation first.'); e.status = 400; throw e; }
  const profile = extractProfile(text);
  const tags = new Set(profile.tags);

  const results = [];
  for (const s of SCHEMES) {
    if (!s.core.every((t) => tags.has(t))) continue;
    if (s.anyOf.length && !s.anyOf.some((t) => tags.has(t))) continue;
    if (s.maxIncomeLakh && profile.incomeLakh !== null && profile.incomeLakh > s.maxIncomeLakh) continue;
    if (s.ageRange && profile.age !== null && (profile.age < s.ageRange[0] || profile.age > s.ageRange[1])) continue;

    const hit = [...new Set([...s.core, ...s.anyOf, ...s.optional])].filter((t) => tags.has(t));
    const incomeOk = s.maxIncomeLakh && profile.incomeLakh !== null ? 1 : 0;
    const score = hit.length + incomeOk;
    const fit = score >= 2 ? 'Strong fit' : 'Possible fit';
    const labels = hit.map((t) => TAG_LABEL[t]).filter(Boolean);
    results.push({
      id: s.id, nameEn: s.nameEn, nameTa: s.nameTa, category: s.catEn, categoryTa: s.catTa,
      benefitEn: s.benefitEn, benefitTa: s.benefitTa, fit, fitTa: fitTa[fit], score,
      whyEn: labels.length ? `Matches: ${labels.map((l) => l[0]).join(', ')}` : 'General eligibility — confirm details',
      whyTa: labels.length ? `பொருந்துவது: ${labels.map((l) => l[1]).join(', ')}` : 'பொது தகுதி — விவரங்களை உறுதிசெய்யவும்',
      documents: s.docs.map((d) => DOCS[d]),
      verifyAt: 'https://www.myscheme.gov.in',
    });
  }
  results.sort((a, b) => (b.fit === 'Strong fit') - (a.fit === 'Strong fit') || b.score - a.score);
  const schemes = results.slice(0, 6);

  // Follow-up questions for missing key details
  const missing = [];
  const hasWork = ['farmer', 'vendor', 'labour', 'construction', 'artisan', 'student'].some((t) => tags.has(t));
  if (!hasWork && !tags.has('elder')) missing.push({ key: 'occupation',
    en: 'What work does your family do? (for example farming, a small shop, daily wage, construction, studying)', ta: 'உங்கள் குடும்பம் என்ன தொழில் செய்கிறது? (எ.கா. விவசாயம், சிறு கடை, தினக்கூலி, கட்டுமானம், படிப்பு)' });
  if (profile.incomeLakh === null && !tags.has('lowIncome')) missing.push({ key: 'income',
    en: 'What is your approximate yearly household income, and do you have a ration card?', ta: 'உங்கள் குடும்பத்தின் தோராயமான ஆண்டு வருமானம் எவ்வளவு? ரேஷன் அட்டை உள்ளதா?' });
  if (profile.age === null) missing.push({ key: 'age',
    en: 'What is your age (or the age of the person who needs help)?', ta: 'உங்கள் வயது என்ன? (அல்லது உதவி தேவைப்படுபவரின் வயது)' });

  const names = schemes.map((s) => s.nameEn).join(', ');
  const namesTa = schemes.map((s) => s.nameTa).join(', ');
  const profEn = profile.tags.map((t) => TAG_LABEL[t] && TAG_LABEL[t][0]).filter(Boolean).join(', ');
  const profTa = profile.tags.map((t) => TAG_LABEL[t] && TAG_LABEL[t][1]).filter(Boolean).join(', ');
  const summaryEn = schemes.length
    ? `From what you shared${profEn ? ` (${profEn})` : ''}, ${schemes.length} scheme(s) may help: ${names}. This is prototype guidance — please verify on official portals.`
    : 'I could not find a clear match yet. Please share a little more about your work, age and household income.';
  const summaryTa = schemes.length
    ? `நீங்கள் சொன்னதன்படி${profTa ? ` (${profTa})` : ''}, ${schemes.length} திட்டம்/திட்டங்கள் உதவக்கூடும்: ${namesTa}. இது மாதிரி வழிகாட்டுதல் மட்டுமே — அதிகாரப்பூர்வ இணையதளங்களில் உறுதிசெய்யவும்.`
    : 'தெளிவான பொருத்தம் இன்னும் கிடைக்கவில்லை. உங்கள் தொழில், வயது, குடும்ப வருமானம் பற்றி இன்னும் சிறிது சொல்லுங்கள்.';

  return {
    transcript: text, profile: { ...profile, labelsEn: profEn, labelsTa: profTa }, schemes, summaryEn, summaryTa,
    followUp: missing[0] || null, missing,
    disclaimerEn: 'Prototype guidance only. Amounts and eligibility change — verify with the official scheme portal or your local office.',
    disclaimerTa: 'இது மாதிரி வழிகாட்டுதல் மட்டுமே. தொகை, தகுதி மாறக்கூடும் — அதிகாரப்பூர்வ இணையதளம் / உள்ளூர் அலுவலகத்தில் உறுதிசெய்யவும்.',
  };
}

module.exports = { matchSchemes, extractProfile, SCHEMES };
