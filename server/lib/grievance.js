'use strict';
// Deterministic (no API key) civic grievance extraction for Tamil, Tanglish, Hindi and English input.
const { matches, has } = require('./text');

const CATEGORIES = [
  { key: 'garbage', en: 'Garbage & Sanitation', ta: 'குப்பை & துப்புரவு', base: 'Medium',
    deptEn: 'Solid Waste Management, Municipal Corporation', deptTa: 'திடக்கழிவு மேலாண்மைத் துறை, மாநகராட்சி',
    kw: ['garbage', 'trash', 'waste', 'dump', 'uncollected', 'kuppai', 'kuppa', 'குப்பை', 'कचरा', 'कूड़ा'] },
  { key: 'drainage', en: 'Drainage & Sewage', ta: 'வடிகால் & கழிவுநீர்', base: 'High',
    deptEn: 'Drainage & Sewerage Board', deptTa: 'வடிகால் மற்றும் கழிவுநீர் வாரியம்',
    kw: ['drain', 'sewage', 'sewer', 'manhole', 'overflow', 'gutter', 'kazhivu', 'kaluvu', 'கழிவுநீர்', 'வடிகால்', 'சாக்கடை', 'नाली', 'सीवर', 'गंदा पानी'] },
  { key: 'water', en: 'Drinking Water Supply', ta: 'குடிநீர் விநியோகம்', base: 'Medium',
    deptEn: 'Water Supply Department (TWAD / Municipal Water Board)', deptTa: 'குடிநீர் வழங்கல் துறை (TWAD / நகராட்சி குடிநீர் வாரியம்)',
    kw: ['water', 'thanni', 'thanneer', 'tanker', 'pipeline', 'tap', 'borewell', 'குடிநீர்', 'தண்ணீர்', 'தண்ணி', 'पानी', 'नल', 'पाइपलाइन'] },
  { key: 'roads', en: 'Road & Pothole', ta: 'சாலை & குழி', base: 'Medium',
    deptEn: 'Roads & Highways / Public Works Department', deptTa: 'சாலை மற்றும் நெடுஞ்சாலைத் துறை / பொதுப்பணித் துறை',
    kw: ['road', 'pothole', 'speed breaker', 'footpath', 'pavement', 'bridge', 'gadda', 'ரோடு', 'சாலை', 'குழி', 'பள்ளம்', 'सड़क', 'गड्ढा', 'फुटपाथ'] },
  { key: 'streetlight', en: 'Street Light & Electricity', ta: 'தெருவிளக்கு & மின்சாரம்', base: 'Medium',
    deptEn: 'TNPDCL / Street Lighting Section', deptTa: 'தமிழ்நாடு மின் பகிர்மானக் கழகம் / தெருவிளக்குப் பிரிவு',
    kw: ['street light', 'streetlight', 'lamp', 'power cut', 'transformer', 'electric pole', 'current', 'vilakku', 'மின்சாரம்', 'தெருவிளக்கு', 'விளக்கு', 'மின்கம்பம்', 'बत्ती', 'लाइट', 'बिजली', 'खंभा'] },
  { key: 'health', en: 'Public Health & Mosquito Control', ta: 'பொதுச் சுகாதாரம் & கொசு ஒழிப்பு', base: 'Medium',
    deptEn: 'Public Health Department, Municipal Corporation', deptTa: 'பொதுச் சுகாதாரத் துறை, மாநகராட்சி',
    kw: ['mosquito', 'dengue', 'fever', 'fogging', 'stray dog', 'dog bite', 'rats', 'கொசு', 'டெங்கு', 'நாய்', 'मच्छर', 'डेंगू', 'कुत्ता'] },
];
const GENERAL = { key: 'general', en: 'General Civic Issue', ta: 'பொது குடிமைப் பிரச்சினை', base: 'Medium',
  deptEn: "Municipal Commissioner's Office", deptTa: 'ஆணையர் அலுவலகம்' };

const SEV_HIGH = ['accident', 'danger', 'injur', 'emergency', 'open manhole', 'overflow', 'dengue', 'breeding', 'hospital', 'shock',
  'விபத்து', 'ஆபத்து', 'அவசர', 'டெங்கு', 'குழந்தை', 'முதியவர்', 'மூன்று நாள்', 'दुर्घटना', 'खतरा', 'बच्चे', 'डेंगू'];
const SEV_LOW = ['minor', 'small issue', 'slight', 'not urgent', 'konjam', 'சிறிய', 'छोटी'];
const SEV_TA = { High: 'உயர்', Medium: 'நடுத்தர', Low: 'குறைந்த' };

const GENERIC_LOC = ['my area', 'our area', 'this area', 'here', 'nearby', 'enga area', 'en area', 'ingae', 'somewhere',
  'இங்கே', 'என் ஏரியா', 'எங்கள் பகுதி', 'यहाँ', 'हमारे इलाके'];
const isSpecificLocation = (loc) => {
  const l = String(loc || '').trim().toLowerCase();
  if (!l || GENERIC_LOC.includes(l)) return false;
  return /ward\s*\d/i.test(l) || l.length >= 4;
};

// ---- Location extraction: ward numbers + landmark / street patterns in 3 scripts ----
const STOP_EN = new Set(['the', 'in', 'at', 'near', 'on', 'from', 'of', 'a', 'an', 'our', 'my', 'this', 'that', 'your', 'their', 'opposite', 'beside', 'behind', 'next', 'to', 'and', 'is', 'there']);
const STOP_TA = new Set(['எங்கள்', 'எங்க', 'என்', 'என்னுடைய', 'இந்த', 'அந்த', 'நம்ம', 'நம்']);
const STOP_HI = new Set(['हमारे', 'मेरे', 'इस', 'उस', 'हमारी']);
const RE_TA = /(?<![\u0B80-\u0BFF])([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+)?)\s*(தெரு|நகர்|காலனி|பேருந்து நிலையம்|பஸ் ஸ்டாண்ட்|கோவில்|சந்தை|மார்க்கெட்|பள்ளி|மருத்துவமனை)/g;
const RE_EN = /\b([a-z]{3,}(?:\s[a-z]{3,})?)\s+(street|nagar|colony|main road|bus stand|market|temple|school|salai|theru|kovil|layout|park|junction|circle|chowk)\b/gi;
const RE_NEAR = /(?:near|opposite|beside|behind|next to|adjacent to)\s+(?:the\s+)?([a-z][a-z0-9 .'-]{2,40}?)(?=\s*[,.;]|\s+(?:in|at|there|is|are|has|have|since|from|and|but|because|where|which|la|pakkathula)\b|$)/i;
const RE_HI = /(?<![\u0900-\u097F])([\u0900-\u097F]+(?:\s+[\u0900-\u097F]+)?)\s*(चौक|मोहल्ला|कॉलोनी|नगर|बाज़ार|बाजार|मंडी|स्टैंड)/g;
const RE_HI_NEAR = /(?<![\u0900-\u097F])([\u0900-\u097F]+(?:\s+[\u0900-\u097F]+)?)\s+के (?:पास|सामने|पीछे)/;
const RE_TA_NEAR = /(?<![\u0B80-\u0BFF])([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+)?)\s*(?:அருகில்|அருகே|எதிரில்)/;

function landmarkFrom(text, re, stop) {
  for (const m of text.matchAll(re)) {
    const words = m[1].trim().split(/\s+/);
    while (words.length && stop.has(words[0].toLowerCase())) words.shift();
    if (words.length) return `${words.join(' ')} ${m[2]}`.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  }
  return '';
}

function extractLocation(text) {
  const parts = [];
  const ward = text.match(/(?:ward|வார்டு|वार्ड)\s*(?:no\.?|number|எண்)?\s*[-:#]?\s*(\d{1,3})/i);
  if (ward) parts.push(`Ward ${ward[1]}`);
  let lm = landmarkFrom(text, RE_TA, STOP_TA) || landmarkFrom(text, RE_EN, STOP_EN) || landmarkFrom(text, RE_HI, STOP_HI);
  if (!lm) {
    const near = text.match(RE_NEAR) || text.match(RE_HI_NEAR) || text.match(RE_TA_NEAR);
    if (near) lm = near[1].trim().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  }
  if (lm) parts.push(lm);
  return parts.join(', ');
}

function pickCategory(text) {
  let best = GENERAL, bestScore = 0;
  for (const c of CATEGORIES) {
    const s = matches(text, c.kw).length;
    if (s > bestScore) { best = c; bestScore = s; }
  }
  return best;
}

function pickSeverity(text, cat) {
  if (has(text, SEV_HIGH)) return 'High';
  if (has(text, SEV_LOW)) return cat.base === 'High' ? 'Medium' : 'Low';
  return cat.base;
}

// ---- Bilingual summaries and formal complaint letters ----
function buildLetters({ text, cat, severity, location }) {
  const loc = location || 'location to be confirmed';
  const locTa = location || 'இடம் உறுதிசெய்யப்படவில்லை';
  const now = new Date();
  const dateEn = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const dateTa = now.toLocaleDateString('ta-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const short = text.length > 140 ? text.slice(0, 137) + '…' : text;

  const summaryEn = `${severity} priority — ${cat.en} issue reported at ${loc}. Citizen said: "${short}"`;
  const summaryTa = `${SEV_TA[severity]} முன்னுரிமை — ${locTa} பகுதியில் ${cat.ta} தொடர்பான புகார்.`;

  const formalLetterEn = `Date: ${dateEn}

To,
The Municipal Commissioner,
${cat.deptEn},
${loc}.

Subject: Complaint regarding ${cat.en} — ${loc}

Respected Sir/Madam,

I wish to bring to your kind attention a ${severity.toLowerCase()}-priority civic issue (${cat.en}) at ${loc}.

As reported by the resident: "${text}"

I kindly request you to arrange an inspection, take early corrective action, and inform me of the status of this complaint.

Thank you.

Yours faithfully,
A concerned resident
(Filed through KuralCivic voice complaint)`;

  const formalLetterTa = `நாள்: ${dateTa}

பெறுநர்,
ஆணையர் அவர்கள்,
${cat.deptTa},
${locTa}.

பொருள்: ${locTa} — ${cat.ta} தொடர்பான புகார்

மதிப்பிற்குரிய ஐயா / அம்மா,

${locTa} பகுதியில் ${SEV_TA[severity]} முன்னுரிமையுள்ள ${cat.ta} பிரச்சினை உள்ளது என்பதைத் தங்கள் கவனத்திற்குக் கொண்டு வருகிறேன்.

குடிமகனின் கூற்று: "${text}"

தயவுசெய்து விரைந்து ஆய்வு செய்து, தேவையான நடவடிக்கை எடுத்து, புகாரின் நிலையை எனக்குத் தெரிவிக்குமாறு கேட்டுக்கொள்கிறேன்.

நன்றி.

இப்படிக்கு,
ஒரு அக்கறையுள்ள குடிமகன்
(KuralCivic குரல் புகார் மூலம் சமர்ப்பிக்கப்பட்டது)`;

  return { summaryEn, summaryTa, formalLetterEn, formalLetterTa };
}

function extractGrievance(rawText, locationOverride) {
  const text = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!text) { const e = new Error('Please speak or type your issue first.'); e.status = 400; throw e; }

  const cat = pickCategory(text);
  const severity = pickSeverity(text, cat);
  const override = String(locationOverride || '').trim();
  let location = isSpecificLocation(override) ? override : extractLocation(text);
  const needsLocation = !isSpecificLocation(location);
  if (needsLocation) location = '';

  return {
    transcript: text,
    category: cat.en, categoryTa: cat.ta,
    department: cat.deptEn, departmentTa: cat.deptTa,
    severity, location, needsLocation,
    locationPromptEn: needsLocation ? 'Which ward number or landmark is this near? (e.g. "Ward 12, Anna Nagar bus stop")' : '',
    locationPromptTa: needsLocation ? 'இது எந்த வார்டு அல்லது அடையாள இடத்தின் அருகில் உள்ளது? (எ.கா. "வார்டு 12, அண்ணா நகர் பேருந்து நிலையம்")' : '',
    ...buildLetters({ text, cat, severity, location }),
    engine: 'local',
  };
}

// Optional: polish wording with OpenAI when OPENAI_API_KEY is set. Always falls back to local output.
async function refineWithAI(base) {
  if (!process.env.OPENAI_API_KEY) return base;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You polish civic complaint text for Indian municipal offices. Return JSON with keys summaryEn, summaryTa, formalLetterEn, formalLetterTa. Keep all facts, location and tone polite and formal. Do not invent details.' },
          { role: 'user', content: JSON.stringify({ transcript: base.transcript, category: base.category, location: base.location, severity: base.severity, summaryEn: base.summaryEn, summaryTa: base.summaryTa, formalLetterEn: base.formalLetterEn, formalLetterTa: base.formalLetterTa }) },
        ],
      }),
    });
    if (!r.ok) throw new Error(`OpenAI ${r.status}`);
    const out = JSON.parse((await r.json()).choices[0].message.content);
    const merged = { ...base, engine: 'openai' };
    for (const k of ['summaryEn', 'summaryTa', 'formalLetterEn', 'formalLetterTa']) if (typeof out[k] === 'string' && out[k].trim()) merged[k] = out[k];
    return merged;
  } catch (err) {
    return { ...base, engine: 'local', aiNote: 'AI refinement failed; used local extraction.' };
  } finally { clearTimeout(timer); }
}

module.exports = { extractGrievance, refineWithAI, isSpecificLocation, CATEGORIES };
