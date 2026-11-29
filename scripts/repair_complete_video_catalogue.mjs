import fs from 'fs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/(^-|-$)/g, '');
}

// ============================================================================
// AUTHORITATIVE NCERT / CBSE 2026-27 SYLLABUS DEFINITIONS (CLASSES 6-10)
// ============================================================================
const SYLLABUS_SPEC = {
  // ------------------------ CLASS 6 ------------------------
  '6:MATH-6': {
    subjectName: 'Mathematics',
    bookName: 'Ganita Prakash',
    chapters: [
      { n: 1, title: 'Patterns in Mathematics', part: 'Part I', kw: [/patterns?\s+in\s+math/i] },
      { n: 2, title: 'Lines and Angles', part: 'Part I', kw: [/lines?\s+and\s+angles?/i] },
      { n: 3, title: 'Number Play', part: 'Part I', kw: [/number\s+play/i] },
      { n: 4, title: 'Data Handling and Presentation', part: 'Part I', kw: [/data\s+handling/i] },
      { n: 5, title: 'Prime Time', part: 'Part I', kw: [/prime\s+time/i] },
      { n: 6, title: 'Perimeter and Area', part: 'Part I', kw: [/perimeter\s+and\s+area/i] },
      { n: 7, title: 'Fractions', part: 'Part I', kw: [/\bfractions?\b/i] },
      { n: 8, title: 'Playing with Constructions', part: 'Part I', kw: [/playing\s+with\s+constructions?|constructions?\b/i] },
      { n: 9, title: 'Symmetry', part: 'Part I', kw: [/\bsymmetry\b/i] },
      { n: 10, title: 'The Other Side of Zero', part: 'Part I', kw: [/other\s+side\s+of\s+zero/i] },
    ],
  },
  '6:SCI-6': {
    subjectName: 'Science',
    bookName: 'Curiosity',
    chapters: [
      { n: 1, title: 'The Wonderful World of Science', kw: [/wonderful\s+world\s+of\s+science/i] },
      { n: 2, title: 'Diversity in the Living World', kw: [/diversity\s+in\s+the\s+living/i] },
      { n: 3, title: 'Mindful Eating: A Path to a Healthy Body', kw: [/mindful\s+eating/i] },
      { n: 4, title: 'Exploring Magnets', kw: [/exploring\s+magnets/i] },
      { n: 5, title: 'Measurement of Length and Motion', kw: [/measurement\s+of\s+length/i] },
      { n: 6, title: 'Materials Around Us', kw: [/materials?\s+around\s+us/i] },
      { n: 7, title: 'Temperature and its Measurement', kw: [/temperature\s+and\s+its/i] },
      { n: 8, title: 'A Journey through States of Water', kw: [/states?\s+of\s+water/i] },
      { n: 9, title: 'Methods of Separation in Everyday Life', kw: [/methods?\s+of\s+separation/i] },
      { n: 10, title: 'Living Creatures: Exploring their Characteristics', kw: [/living\s+creatures/i] },
      { n: 11, title: "Nature's Treasures", kw: [/nature.?s\s+treasures?/i] },
      { n: 12, title: 'Beyond Earth', kw: [/beyond\s+earth/i] },
    ],
  },
  '6:SST-6': {
    subjectName: 'Social Science',
    bookName: 'Exploring Society: India and Beyond',
    chapters: [
      { n: 1, title: 'Locating Places on the Earth', kw: [/locating\s+places/i] },
      { n: 2, title: 'Oceans and Continents', kw: [/oceans\s+and\s+continents/i] },
      { n: 3, title: 'Landforms and Life', kw: [/landforms?\s+and\s+life/i] },
      { n: 4, title: 'Timeline and Sources of History', kw: [/timeline.*history/i] },
      { n: 5, title: 'India, That Is Bharat', kw: [/india,?\s+that\s+is\s+bharat/i] },
      { n: 6, title: 'The Beginnings of Indian Civilisation', kw: [/beginnings?\s+of\s+indian\s+civili/i] },
      { n: 7, title: "India's Cultural Roots", kw: [/cultural\s+roots/i] },
      { n: 8, title: "Unity in Diversity, or 'Many in the One'", kw: [/unity\s+in\s+diversity/i] },
      { n: 9, title: 'Family and Community', kw: [/family\s+and\s+community/i] },
      { n: 10, title: 'Grassroots Democracy — Part 1: Governance', kw: [/\bgovernance\b/i, /part\s*1.*governance/i] },
      { n: 11, title: 'Grassroots Democracy — Part 2: Local Government in Rural Areas', kw: [/rural\s+areas/i, /panchayat/i] },
      { n: 12, title: 'Grassroots Democracy — Part 3: Local Government in Urban Areas', kw: [/urban\s+areas/i, /municipal/i] },
      { n: 13, title: 'The Value of Work', kw: [/value\s+of\s+work/i] },
      { n: 14, title: 'Economic Activities Around Us', kw: [/economic\s+activities\s+around\s+us/i] },
    ],
  },
  '6:ENG-6': {
    subjectName: 'English',
    bookName: 'Poorvi',
    chapters: [
      { n: 1, title: 'Unit 1: Fables and Folk Tales', kw: [/unit\s*1\b|fables|bottle\s+of\s+dew|raven\s+and\s+the\s+fox|rama\s+to\s+the\s+rescue/i] },
      { n: 2, title: 'Unit 2: Friendship', kw: [/unit\s*2\b|friendship|unlikely\s+best\s+friends|friend.?s\s+prayer|\bthe\s+chair\b/i] },
      { n: 3, title: 'Unit 3: Nurturing Nature', kw: [/unit\s*3\b|nurturing\s+nature|neem\s+baba|what\s+a\s+bird\s+thought|spices?\s+that\s+heal/i] },
      { n: 4, title: 'Unit 4: Sports and Wellness', kw: [/unit\s*4\b|sports\s+and\s+wellness|change\s+of\s+heart|\bthe\s+winner\b|\byoga\b/i] },
      { n: 5, title: 'Unit 5: Culture and Tradition', kw: [/unit\s*5\b|culture\s+and\s+tradition|hamara\s+bharat|\bthe\s+kites\b|ila\s+sachani|national\s+war\s+memorial/i] },
    ],
  },
  '6:HIN-6': {
    subjectName: 'Hindi',
    bookName: 'Malhar',
    chapters: [
      { n: 1, title: 'मातृभूमि', kw: [/मातृभूमि|matrubhumi|पुष्प\s+की\s+अभिलाषा|पाठ\s*1\b/i] },
      { n: 2, title: 'गोल', kw: [/गोल|एक\s+दौड़\s+ऐसी\s+भी|पाठ\s*2\b/i] },
      { n: 3, title: 'पहली बूँद', kw: [/पहली\s+बूँद|एक\s+बूँद|पाठ\s*3\b/i] },
      { n: 4, title: 'हार की जीत', kw: [/हार\s+की\s+जीत|वह\s+चली\s+हवा|पाठ\s*4\b/i] },
      { n: 5, title: 'रहीम के दोहे', kw: [/रहीम\s+के\s+दोहे|पाठ\s*5\b/i] },
      { n: 6, title: 'मेरी माँ', kw: [/मेरी\s+माँ|पाठ\s*6\b/i] },
      { n: 7, title: 'जलाते चलो', kw: [/जलाते\s+चलो|पाठ\s*7\b/i] },
      { n: 8, title: 'सत्रिया और बिहू नृत्य', kw: [/सत्रिया|बिहू\s+नृत्य|पाठ\s*8\b/i] },
      { n: 9, title: 'मैया मैं नहिं माखन खायो', kw: [/मैया\s+मैं\s+नहिं|पाठ\s*9\b/i] },
      { n: 10, title: 'परीक्षा', kw: [/परीक्षा|पाठ\s*10\b/i] },
      { n: 11, title: 'चेतक की वीरता', kw: [/चेतक\s+की\s+वीरता|पाठ\s*11\b/i] },
      { n: 12, title: 'हिंद महासागर में छोटा-सा हिंदुस्तान', kw: [/हिंद\s+महासागर|पाठ\s*12\b/i] },
      { n: 13, title: 'पेड़ की बात', kw: [/पेड़\s+की\s+बात|झाँकी\s+हिंदुस्तान|पाठ\s*13\b/i] },
    ],
  },
  '6:SKT-6': {
    subjectName: 'Sanskrit',
    bookName: 'Deepakam',
    chapters: [
      { n: 1, title: 'वयं वर्णमालां पठामः', kw: [/वर्णमाला|varnmalam|vyam\s+varnmalam/i] },
      { n: 2, title: 'संयुक्तव्यञ्जनानि', kw: [/संयुक्तव्यञ्जन|samyukt/i] },
      { n: 3, title: 'एषः कः ? एषा का ? एतत् किम् ?', kw: [/एषः\s+कः|esah\s+kah/i] },
      { n: 4, title: 'अहं च त्वं च', kw: [/अहं\s+च\s+त्वं|aham\s+cha\s+tvam/i] },
      { n: 5, title: 'सङ्ख्यागणना ननु सरला', kw: [/सङ्ख्यागणना|sankhyaganana/i] },
      { n: 6, title: 'अहं प्रातः उत्तिष्ठामि', kw: [/अहं\s+प्रातः|aham\s+pratha/i] },
      { n: 7, title: 'शूराः वयं धीराः वयम्', kw: [/शूराः\s+वयं|shura\s+vayam/i] },
      { n: 8, title: 'सः एव महान् चित्रकारः', kw: [/चित्रकारः|chitrakaar/i] },
      { n: 9, title: 'अतिथिदेवो भव', kw: [/अतिथिदेवो|atithi\s*devo/i] },
      { n: 10, title: 'बुद्धिः सर्वार्थसाधिका', kw: [/सर्वार्थसाधिका|buddhi\s*sarvarth/i] },
      { n: 11, title: 'यो जानाति सः पण्डितः', kw: [/पण्डितः|यो\s+जानाति|jaanati\s+sah/i] },
      { n: 12, title: 'त्वम् आपणं गच्छ', kw: [/आपणं\s+गच्छ|aapanam\s+gach/i] },
      { n: 13, title: 'पृथिव्यां त्रीणि रत्नानि', kw: [/त्रीणि\s+रत्नानि|trini\s+ratnani/i] },
      { n: 14, title: 'आलस्यं हि मनुष्याणां शरीरस्थो महान् रिपुः', kw: [/आलस्यं|alasya/i] },
      { n: 15, title: 'माधवस्य प्रियम् अङ्गम्', kw: [/माधवस्य|madhavasya/i] },
      { n: 16, title: 'वृक्षाः सत्पुरुषाः इव', kw: [/वृक्षाः\s+सत्पुरुषाः|vrikshah\s+satpurushah/i] },
    ],
  },

  // ------------------------ CLASS 7 ------------------------
  '7:MATH-7': {
    subjectName: 'Mathematics',
    bookName: 'Ganita Prakash (Parts I & II)',
    chapters: [
      { n: 1, title: 'Large Numbers Around Us', part: 'Part I', kw: [/large\s+numbers?\s+around\s+us|lakh\s+varieties/i] },
      { n: 2, title: 'Arithmetic Expressions', part: 'Part I', kw: [/arithmetic\s+expressions?/i] },
      { n: 3, title: 'A Peek Beyond the Point', part: 'Part I', kw: [/^a\s+peek\s+beyond\s+the\s+point|(?<!another\s)peek\s+beyond\s+the\s+point/i] },
      { n: 4, title: 'Expressions Using Letter-Numbers', part: 'Part I', kw: [/letter.?numbers?/i] },
      { n: 5, title: 'Parallel and Intersecting Lines', part: 'Part I', kw: [/parallel\s+and\s+intersecting/i] },
      { n: 6, title: 'Number Play', part: 'Part I', kw: [/number\s+play/i] },
      { n: 7, title: 'A Tale of Three Intersecting Lines', part: 'Part I', kw: [/three\s+intersecting\s+lines?/i] },
      { n: 8, title: 'Working with Fractions', part: 'Part I', kw: [/working\s+with\s+fractions?/i] },
      { n: 9, title: 'Geometric Twins', part: 'Part II', kw: [/geometric\s+twins/i] },
      { n: 10, title: 'Operations with Integers', part: 'Part II', kw: [/operations?\s+with\s+integers?|integers/i] },
      { n: 11, title: 'Finding Common Ground', part: 'Part II', kw: [/finding\s+common\s+ground/i] },
      { n: 12, title: 'Another Peek Beyond the Point', part: 'Part II', kw: [/another\s+peek\s+beyond\s+the\s+point/i] },
      { n: 13, title: 'Connecting the Dots…', part: 'Part II', kw: [/connecting\s+the\s+dots/i] },
      { n: 14, title: 'Constructions and Tilings', part: 'Part II', kw: [/constructions?\s+and\s+tilings?/i] },
      { n: 15, title: 'Finding the Unknown', part: 'Part II', kw: [/finding\s+the\s+unknown/i] },
    ],
  },
  '7:SCI-7': {
    subjectName: 'Science',
    bookName: 'Curiosity',
    chapters: [
      { n: 1, title: 'The Ever-Evolving World of Science', kw: [/ever.?evolving\s+world/i] },
      { n: 2, title: 'Exploring Substances: Acidic, Basic, and Neutral', kw: [/exploring\s+substances|acidic.*basic/i] },
      { n: 3, title: 'Electricity: Circuits and their Components', kw: [/electricity.*circuits?/i] },
      { n: 4, title: 'The World of Metals and Non-metals', kw: [/metals?\s+and\s+non.?metals?/i] },
      { n: 5, title: 'Changes Around Us: Physical and Chemical', kw: [/changes?\s+around\s+us/i] },
      { n: 6, title: 'Adolescence: A Stage of Growth and Change', kw: [/adolescence/i] },
      { n: 7, title: 'Heat Transfer in Nature', kw: [/heat\s+transfer/i] },
      { n: 8, title: 'Measurement of Time and Motion', kw: [/measurement\s+of\s+time/i] },
      { n: 9, title: 'Life Processes in Animals', kw: [/life\s+processes?\s+in\s+animals/i] },
      { n: 10, title: 'Life Processes in Plants', kw: [/life\s+processes?\s+in\s+plants/i] },
      { n: 11, title: 'Light: Shadows and Reflections', kw: [/light.*shadows?/i] },
      { n: 12, title: 'Earth, Moon, and the Sun', kw: [/earth,?\s*moon,?\s+and\s+the\s+sun/i] },
    ],
  },
  '7:SST-7': {
    subjectName: 'Social Science',
    bookName: 'Exploring Society: India and Beyond (Parts I & II)',
    chapters: [
      { n: 1, title: 'Geographical Diversity of India', part: 'Part I', kw: [/geographical\s+diversity/i] },
      { n: 2, title: 'Understanding the Weather', part: 'Part I', kw: [/understanding\s+the\s+weather/i] },
      { n: 3, title: 'Climates of India', part: 'Part I', kw: [/climates?\s+of\s+india/i] },
      { n: 4, title: 'New Beginnings: Cities and States', part: 'Part I', kw: [/new\s+beginnings/i] },
      { n: 5, title: 'The Rise of Empires', part: 'Part I', kw: [/rise\s+of\s+empires?/i] },
      { n: 6, title: 'The Age of Reorganisation', part: 'Part I', kw: [/age\s+of\s+reorgani/i] },
      { n: 7, title: 'The Gupta Era: An Age of Tireless Creativity', part: 'Part I', kw: [/gupta\s+era/i] },
      { n: 8, title: 'How the Land Becomes Sacred', part: 'Part I', kw: [/land\s+becomes\s+sacred/i] },
      { n: 9, title: 'From the Rulers to the Ruled: Types of Governments', part: 'Part I', kw: [/rulers\s+to\s+the\s+ruled/i] },
      { n: 10, title: 'The Constitution of India — An Introduction', part: 'Part I', kw: [/constitution\s+of\s+india/i] },
      { n: 11, title: 'From Barter to Money', part: 'Part I', kw: [/barter\s+to\s+money/i] },
      { n: 12, title: 'Understanding Markets', part: 'Part I', kw: [/understanding\s+markets/i] },
      { n: 13, title: 'The Story of Indian Farming', part: 'Part II', kw: [/story\s+of\s+indian\s+farming/i] },
      { n: 14, title: 'India and Her Neighbours', part: 'Part II', kw: [/india\s+and\s+her\s+neighbours/i] },
      { n: 15, title: 'Empires & Kingdoms: 6th to 10th Centuries', part: 'Part II', kw: [/empires?\s*&?\s*kingdoms/i] },
      { n: 16, title: 'Turning Tides: 11th and 12th Centuries', part: 'Part II', kw: [/turning\s+tides/i] },
      { n: 17, title: 'India, A Home To Many', part: 'Part II', kw: [/india,?\s+a\s+home\s+to\s+many/i] },
      { n: 18, title: 'The State, the Government, and You', part: 'Part II', kw: [/state,?\s+the\s+government/i] },
      { n: 19, title: 'Infrastructure: Engine of India’s Development', part: 'Part II', kw: [/infrastructure/i] },
      { n: 20, title: 'Banks and the Magic of Finance', part: 'Part II', kw: [/banks?\s+and\s+the\s+magic/i] },
    ],
  },
  '7:ENG-7': {
    subjectName: 'English',
    bookName: 'Poorvi',
    chapters: [
      { n: 1, title: 'Unit 1: Learning Together', kw: [/unit\s*1\b|learning\s+together|day\s+the\s+river\s+spoke|try\s+again|three\s+days\s+to\s+see/i] },
      { n: 2, title: 'Unit 2: Wit and Humour', kw: [/unit\s*2\b|wit\s+and\s+humour|dolittle|funny\s+man|say\s+the\s+right\s+thing/i] },
      { n: 3, title: 'Unit 3: Dreams and Discoveries', kw: [/unit\s*3\b|dreams\s+and\s+discoveries|brother.?s\s+great\s+invention|paper\s+boats|north,?\s*south,?\s*east/i] },
      { n: 4, title: 'Unit 4: Travel and Adventure', kw: [/unit\s*4\b|travel\s+and\s+adventure|the\s+tunnel|\btravel\s*\(poem\)|conquering\s+the\s+summit/i] },
      { n: 5, title: 'Unit 5: Bravehearts', kw: [/unit\s*5\b|bravehearts|homage\s+to\s+our\s+brave|my\s+dear\s+soldiers|rani\s+abbakka/i] },
    ],
    previousEditionChapters: [/expert\s+detectives|vita.?wonk|meadow\s+surprises/i],
  },
  '7:HIN-7': {
    subjectName: 'Hindi',
    bookName: 'Malhar',
    chapters: [
      { n: 1, title: 'माँ, कह एक कहानी', kw: [/माँ,?\s*कह\s+एक\s+कहानी|maa\s*keh\s*ek/i] },
      { n: 2, title: 'तीन बुद्धिमान', kw: [/तीन\s+बुद्धिमान|teen\s+budhiman/i] },
      { n: 3, title: 'फूल और काँटा', kw: [/फूल\s+और\s+काँटा|phool\s+aur\s+kaanta/i] },
      { n: 4, title: 'पानी रे पानी', kw: [/पानी\s+रे\s+पानी|paani\s+re\s+paani/i] },
      { n: 5, title: 'नहीं होना बीमार', kw: [/नहीं\s+होना\s+बीमार|nahi\s+hona\s+beemar/i] },
      { n: 6, title: 'गिरधर कविराय की कुंडलियाँ', kw: [/गिरधर|giridhar/i] },
      { n: 7, title: 'वर्षा-बहार', kw: [/वर्षा.?बहार|varsha\s*bahaar/i] },
      { n: 8, title: 'बिरजू महाराज से साक्षात्कार', kw: [/बिरजू\s+महाराज|birju\s+maharaj/i] },
      { n: 9, title: 'चिड़िया', kw: [/चिड़िया|chidiya/i] },
      { n: 10, title: 'मीरा के पद', kw: [/मीरा\s+के\s+पद|meera\s+ke\s+pad/i] },
    ],
  },
  '7:SKT-7': {
    subjectName: 'Sanskrit',
    bookName: 'Deepakam',
    chapters: [
      { n: 1, title: 'वन्दे भारतमातरम्', kw: [/वन्दे\s+भारतमातरम्|vande\s+bharat/i] },
      { n: 2, title: 'नित्यं पिबामः सुभाषितरसम्', kw: [/सुभाषितरसम्|subhashit\s*rasam|nityam\s+pibamah/i] },
      { n: 3, title: 'मित्राय नमः', kw: [/मित्राय\s+नमः|mitraya\s+namah/i] },
      { n: 4, title: 'न लभ्यते चेत् आम्लं द्राक्षाफलम्', kw: [/द्राक्षाफलम्|sour\s+grapes|labyate/i] },
      { n: 5, title: 'सेवा हि परमो धर्मः', kw: [/सेवा\s+हि\s+परमो|seva\s+hi\s+paramo/i] },
      { n: 6, title: 'क्रीडाम वयं श्लोकान्त्याक्षरीम्', kw: [/श्लोकान्त्याक्षरीम्|shloka\s*antakshari/i] },
      { n: 7, title: 'ईशावास्यम् इदं सर्वम्', kw: [/ईशावास्यम्|ishaavaasyam/i] },
      { n: 8, title: 'हितं मनोहारि च दुर्लभं वचः', kw: [/मनोहारि|manohari/i] },
      { n: 9, title: 'अन्नाद् भवन्ति भूतानि', kw: [/अन्.?नाद्\s+भवन्ति|annad\s+bhavanti/i] },
      { n: 10, title: 'दशमः कः?', kw: [/दशमः\s+कः|dashamah\s+kah/i] },
      { n: 11, title: 'द्वीपेषु रम्यः द्वीपोऽण्डमानः', kw: [/द्वीपोऽण्डमानः|andaman/i] },
      { n: 12, title: 'वीराङ्गना पन्नाधाया', kw: [/पन्.?नाधाया|pannadhaya/i] },
      { n: 13, title: 'अतिरिक्तम् अध्ययनम् (वर्णमात्रा परिचयः)', kw: [/वर्णमात्रा|अतिरिक्.?तम्/i] },
      { n: 14, title: 'परिशिष्टम् १ - शब्दरूपाणि (व्याकरणम्)', kw: [/शब्दरूपाणि/i] },
      { n: 15, title: 'परिशिष्टम् २ - धातुरूपाणि (व्याकरणम्)', kw: [/धातुरूपाणि/i] },
    ],
  },

  // ------------------------ CLASS 8 ------------------------
  '8:MATH-8': {
    subjectName: 'Mathematics',
    bookName: 'Ganita Prakash (Parts I & II)',
    chapters: [
      { n: 1, title: 'A Square and A Cube', part: 'Part I', kw: [/a?\s*square\s+and\s+a?\s*cube|square\s+roots?\s+and\s+cube\s+roots?|perfect\s+square/i] },
      { n: 2, title: 'Power Play', part: 'Part I', kw: [/power\s+play/i] },
      { n: 3, title: 'A Story of Numbers', part: 'Part I', kw: [/story\s+of\s+numbers/i] },
      { n: 4, title: 'Quadrilaterals', part: 'Part I', kw: [/quadrilaterals/i] },
      { n: 5, title: 'Number Play', part: 'Part I', kw: [/number\s+play/i] },
      { n: 6, title: 'We Distribute, Yet Things Multiply', part: 'Part I', kw: [/we\s+distribute|things\s+multiply/i] },
      { n: 7, title: 'Proportional Reasoning-1', part: 'Part I', kw: [/proportional\s+reasoning(?!.*2\b)/i] },
      { n: 8, title: 'Fractions in Disguise', part: 'Part II', kw: [/fractions?\s+in\s+disguise/i] },
      { n: 9, title: 'The Baudhayana-Pythagoras Theorem', part: 'Part II', kw: [/baudhayana|pythagoras/i] },
      { n: 10, title: 'Proportional Reasoning-2', part: 'Part II', kw: [/proportional\s+reasoning.?2/i] },
      { n: 11, title: 'Exploring Some Geometric Themes', part: 'Part II', kw: [/geometric\s+themes/i] },
      { n: 12, title: 'Tales by Dots and Lines', part: 'Part II', kw: [/tales?\s+by\s+dots/i] },
      { n: 13, title: 'Algebra Play', part: 'Part II', kw: [/algebra\s+play/i] },
      { n: 14, title: 'Area', part: 'Part II', kw: [/\barea\b|rectangles?\s+and\s+squares?/i] },
    ],
  },
  '8:SCI-8': {
    subjectName: 'Science',
    bookName: 'Curiosity',
    chapters: [
      { n: 1, title: 'Exploring the Investigative World of Science', kw: [/investigative\s+world/i] },
      { n: 2, title: 'The Invisible Living World: Beyond Our Naked Eye', kw: [/invisible\s+living\s+world/i] },
      { n: 3, title: 'Health: The Ultimate Treasure', kw: [/ultimate\s+treasure/i] },
      { n: 4, title: 'Electricity: Magnetic and Heating Effects', kw: [/magnetic\s*&?\s*(?:and\s+)?heating/i] },
      { n: 5, title: 'Exploring Forces', kw: [/exploring\s+forces?/i] },
      { n: 6, title: 'Pressure, Winds, Storms, and Cyclones', kw: [/pressure,?\s*winds/i] },
      { n: 7, title: 'Particulate Nature of Matter', kw: [/particulate\s+nature/i] },
      { n: 8, title: 'Nature of Matter: Elements, Compounds, and Mixtures', kw: [/elements?,?\s*compounds?/i] },
      { n: 9, title: 'The Amazing World of Solutes, Solvents, and Solutions', kw: [/solutes?,?\s*solvents?/i] },
      { n: 10, title: 'Light: Mirrors and Lenses', kw: [/light.*mirrors?\s+and\s+lenses?|\blight\b/i] },
      { n: 11, title: 'Keeping Time with the Skies', kw: [/keeping\s+time\s+with\s+the\s+skies|astronomical/i] },
      { n: 12, title: 'How Nature Works in Harmony', kw: [/nature\s+works?\s+in\s+harmony/i] },
      { n: 13, title: 'Our Home: Earth, a Unique Life Sustaining Planet', kw: [/unique\s+life\s+sustaining/i] },
    ],
  },
  '8:SST-8': {
    subjectName: 'Social Science',
    bookName: 'Exploring Society: India and Beyond (Parts I & II)',
    chapters: [
      { n: 1, title: 'Natural Resources and Their Use', part: 'Part I', kw: [/natural\s+resources?\s+and\s+their/i] },
      { n: 2, title: 'Reshaping India’s Political Map', part: 'Part I', kw: [/reshaping\s+india/i] },
      { n: 3, title: 'The Rise of the Marathas', part: 'Part I', kw: [/rise\s+of\s+the\s+marathas/i] },
      { n: 4, title: 'The Colonial Era in India', part: 'Part I', kw: [/colonial\s+era/i] },
      { n: 5, title: 'Universal Franchise and India’s Electoral System', part: 'Part I', kw: [/universal\s+franchise/i] },
      { n: 6, title: 'The Parliamentary System: Legislature and Executive', part: 'Part I', kw: [/parliamentary\s+system/i] },
      { n: 7, title: 'Factors of Production', part: 'Part I', kw: [/factors?\s+of\s+production/i] },
      { n: 8, title: 'World Geography: Some Glimpses', part: 'Part II', kw: [/world\s+geography/i] },
      { n: 9, title: 'India’s Long Road to Independence', part: 'Part II', kw: [/long\s+road\s+to\s+independence/i] },
      { n: 10, title: 'A Journey Through Indian Architecture', part: 'Part II', kw: [/indian\s+architecture/i] },
      { n: 11, title: 'The Role of the Judiciary in Our Society', part: 'Part II', kw: [/judiciary\s+in\s+our\s+society/i] },
      { n: 12, title: 'Citizenship: Rights and Duties', part: 'Part II', kw: [/citizenship/i] },
      { n: 13, title: 'Dynamics of Population', part: 'Part II', kw: [/dynamics\s+of\s+population/i] },
      { n: 14, title: 'India’s Urban Landscape', part: 'Part II', kw: [/urban\s+landscape/i] },
      { n: 15, title: 'Cultural Currents: 13th to 17th Centuries', part: 'Part II', kw: [/cultural\s+currents/i] },
    ],
    previousEditionChapters: [/parliament\s+and\s+the\s+making\s+of\s+laws|judiciary\s*&\s*legal\s+rights/i],
  },
  '8:ENG-8': {
    subjectName: 'English',
    bookName: 'Poorvi',
    chapters: [
      { n: 1, title: 'Unit 1: Wit and Wisdom', kw: [/unit\s*1\b|wit\s+that\s+won|concrete\s+example|wisdom\s+paves|king\s+lear/i] },
      { n: 2, title: 'Unit 2: Values and Dispositions', kw: [/unit\s*2\b|tale\s+of\s+valour|somebody.?s\s+mother|verghese\s+kurien/i] },
      { n: 3, title: 'Unit 3: Mystery and Magic', kw: [/unit\s*3\b|case\s+of\s+the\s+fifth\s+word|magic\s+brush|spectacular\s+wonder/i] },
      { n: 4, title: 'Unit 4: Environment', kw: [/unit\s*4\b|cherry\s+tree|harvest\s+hymn|waiting\s+for\s+the\s+rain/i] },
      { n: 5, title: 'Unit 5: Science and Curiosity', kw: [/unit\s*5\b|feathered\s+friend|magnifying\s+glass|bibha\s+chowdhuri/i] },
    ],
    previousEditionChapters: [/jody.?s\s+fawn|visit\s+to\s+cambridge|monsoon\s+diary/i],
  },
  '8:HIN-8': {
    subjectName: 'Hindi',
    bookName: 'Malhar',
    chapters: [
      { n: 1, title: 'स्वदेश', kw: [/स्वदेश|swadesh/i] },
      { n: 2, title: 'दो गौरैया', kw: [/दो\s+गौरैया|do\s+gauraiya/i] },
      { n: 3, title: 'एक आशीर्वाद', kw: [/एक\s+आशीर्वाद|aashirvaad/i] },
      { n: 4, title: 'हरिद्वार', kw: [/हरिद्वार|haridwar/i] },
      { n: 5, title: 'कबीर के दोहे', kw: [/कबीर\s+के\s+दोहे|kabir\s+ke\s+dohe/i] },
      { n: 6, title: 'एक टोकरी भर मिट्टी', kw: [/टोकरी\s+भर\s+मिट्टी|tokri\s+bhar\s+mitti/i] },
      { n: 7, title: 'मत बाँधो', kw: [/मत\s+बाँधो|mat\s+baandho/i] },
      { n: 8, title: 'नए मेहमान', kw: [/नए\s+मेहमान|naye\s+mehmaan/i] },
      { n: 9, title: 'आदमी का अनुपात', kw: [/आदमी\s+का\s+अनुपात|aadmi\s+ka\s+anupaat/i] },
      { n: 10, title: 'तरुण के स्वप्न', kw: [/तरुण\s+के\s+स्वप्न|तरूण\s+के\s+स्वप्न|tarun\s+ke\s+swapn/i] },
    ],
  },
  '8:SKT-8': {
    subjectName: 'Sanskrit',
    bookName: 'Deepakam',
    chapters: [
      { n: 1, title: 'संगच्छध्वं संवदध्वम्', kw: [/संगच्छध्वं|sangachchh/i] },
      { n: 2, title: 'अल्पानामपि वस्तूनां संहतिः कार्यसाधिका', kw: [/अल्पानामपि|alpaanaam/i] },
      { n: 3, title: 'सुभाषितरसं पीत्वा जीवनं सफलं कुरु', kw: [/सुभाषितरसं|subhashit/i] },
      { n: 4, title: 'प्रणम्यो देशभक्तोऽयं गोपबन्धुर्महामनाः', kw: [/गोपबन्धु|gopabandhu|pranamyo/i] },
      { n: 5, title: 'गीता सुगीता कर्तव्या', kw: [/गीता\s+सुगीता|geeta\s+sugeeta/i] },
      { n: 6, title: 'डिजिभारतम् (युगपरिवर्तनम्)', kw: [/डिजि.?भारतम्|digibharatam/i] },
      { n: 7, title: 'मञ्जुलमञ्जूषा सुन्दरसुरभाषा', kw: [/मञ्जुलमञ्जूषा|manjula/i] },
      { n: 8, title: 'पश्यत कोणमैशान्यं भारतस्य मनोहरम्', kw: [/कोणमैशान्यं|northeast\s+corner/i] },
      { n: 9, title: 'कोऽरुक्? कोऽरुक्? कोऽरुक्?', kw: [/कोऽरुक्|koruk/i] },
      { n: 10, title: 'सन्निमित्ते वरं त्यागः (क व ख भागौ)', kw: [/सन्निमित्ते|sannimitte/i] },
      { n: 11, title: 'सम्यग्वर्णप्रयोगेण ब्रह्मलोके महीयते', kw: [/सम्यग्वर्ण|samyagvarna/i] },
      { n: 12, title: 'वर्णोच्चारण-शिक्षा', kw: [/वर्णोच्चारण|varnoccharan/i] },
      { n: 13, title: 'परिशिष्टम् (व्याकरणम्, शब्दरूपाणि, धातुरूपाणि)', kw: [/परिशिष्ट|शब्दरूपाणि|धातुरूपाणि/i] },
    ],
  },

  // ------------------------ CLASS 9 (NEW NCERT 2026-27 NCF-SE TEXTBOOKS) ------------------------
  '9:MATH-9': {
    subjectName: 'Mathematics',
    bookName: 'Ganita Manjari (Parts I & II)',
    chapters: [
      { n: 1, title: 'Orienting Yourself: The Use of Coordinates', part: 'Part I', kw: [/orienting\s+yourself|use\s+of\s+coordinates/i] },
      { n: 2, title: 'Introduction to Linear Polynomials', part: 'Part I', kw: [/linear\s+polynomials/i] },
      { n: 3, title: 'The World of Numbers', part: 'Part I', kw: [/world\s+of\s+numbers/i] },
      { n: 4, title: 'Exploring Algebraic Identities', part: 'Part I', kw: [/algebraic\s+identities/i] },
      { n: 5, title: 'I’m Up and Down, and Round and Round (Circles)', part: 'Part I', kw: [/round\s*&\s*round|round\s+and\s+round|symmetries\s+of\s+a\s+circle/i] },
      { n: 6, title: 'Measuring Space: Perimeter and Area', part: 'Part I', kw: [/measuring\s+space/i] },
      { n: 7, title: 'Introduction to Probability', part: 'Part I', kw: [/introduction\s+to\s+probability|mathematics\s+of\s+maybe/i] },
      { n: 8, title: 'Exploring Sequences and Progressions', part: 'Part I', kw: [/sequences?\s+and\s+progressions?|what\s+comes\s+next/i] },
      { n: 9, title: 'Propositions and their Converses', part: 'Part II', kw: [/propositions?\s+and\s+their\s+converses?/i] },
      { n: 10, title: 'How Quantities Combine: Understanding Data', part: 'Part II', kw: [/how\s+quantities\s+combine/i] },
      { n: 11, title: 'The World of Algorithms', part: 'Part II', kw: [/world\s+of\s+algorithms/i] },
      { n: 12, title: 'Quadrilaterals', part: 'Part II', kw: [/quadrilaterals/i] },
      { n: 13, title: 'Two Variables, One Line', part: 'Part II', kw: [/two\s+variables?,?\s*one\s+line/i] },
      { n: 14, title: 'Math of Space: Surface Area and Volume', part: 'Part II', kw: [/math\s+of\s+space/i] },
    ],
  },
  '9:SCI-9': {
    subjectName: 'Science',
    bookName: 'Exploration',
    chapters: [
      { n: 1, title: 'Exploration: Entering the World of Secondary Science', kw: [/pause\s+and\s+ponder|entering\s+the\s+world\s+of\s+secondary/i] },
      { n: 2, title: 'Cell: The Building Block of Life', kw: [/cell.*building\s+block/i] },
      { n: 3, title: 'Tissues in Action', kw: [/tissues?\s+in\s+action/i] },
      { n: 4, title: 'Describing Motion Around Us', kw: [/describing\s+motion/i] },
      { n: 5, title: 'Exploring Mixtures & Their Separation', kw: [/exploring\s+mixtures/i] },
      { n: 6, title: 'How Forces Affect Motion', kw: [/how\s+forces?\s+affect\s+motion/i] },
      { n: 7, title: 'Work, Energy, and Simple Machines', kw: [/simple\s+machines|work,?\s*energy/i] },
      { n: 8, title: 'Journey Inside the Atom', kw: [/journey\s+inside\s+the\s+atom/i] },
      { n: 9, title: 'Atomic Foundations of Matter', kw: [/atomic\s+foundations/i] },
      { n: 10, title: 'Sound Waves: Characteristics & Applications', kw: [/sound\s+waves/i] },
      { n: 11, title: 'Reproduction: How Life Continues', kw: [/how\s+life\s+continues/i] },
      { n: 12, title: 'Patterns in Life: Diversity and Classification', kw: [/patterns?\s+in\s+life/i] },
      { n: 13, title: 'Earth as a System: Energy, Matter, and Life', kw: [/earth\s+as\s+a\s+system/i] },
    ],
  },
  '9:SST-9': {
    subjectName: 'Social Science',
    bookName: 'Understanding Society: India and Beyond (Parts I & II)',
    chapters: [
      { n: 1, title: 'Understanding Social Science', part: 'Part I', kw: [/understanding\s+social\s+science/i] },
      { n: 2, title: 'Shaping of the Earth’s Surface', part: 'Part I', kw: [/shaping\s+of\s+the\s+earth/i] },
      { n: 3, title: 'Atmosphere and Climate', part: 'Part I', kw: [/atmosphere\s+and\s+climate/i] },
      { n: 4, title: 'Early Humans & Beginning of Civilisation', part: 'Part I', kw: [/early\s+humans|beginning\s+of\s+civilis/i] },
      { n: 5, title: 'State and Society up to 1000 CE', part: 'Part I', kw: [/1000\s*ce/i] },
      { n: 6, title: 'Understanding Democracy', part: 'Part I', kw: [/\bdemocracy\b/i] },
      { n: 7, title: 'Elections', part: 'Part I', kw: [/\belections?\b/i] },
      { n: 8, title: 'Building Blocks in Economics', part: 'Part I', kw: [/building\s+blocks?\s+in\s+economics/i] },
      { n: 9, title: 'The Price Puzzle', part: 'Part I', kw: [/price\s+puzzle/i] },
      { n: 10, title: 'Oceans and Life', part: 'Part II', kw: [/oceans?\s+and\s+life/i] },
      { n: 11, title: 'Life on Earth', part: 'Part II', kw: [/life\s+on\s+earth/i] },
      { n: 12, title: 'Resistance and Resilience (1000–1700 CE)', part: 'Part II', kw: [/resistance\s+and\s+resilience/i] },
      { n: 13, title: 'Governance and Public Policy', part: 'Part II', kw: [/governance\s+and\s+public\s+policy/i] },
      { n: 14, title: 'Managing Your Personal Finances', part: 'Part II', kw: [/personal\s+finances/i] },
      { n: 15, title: 'From Ideas to Startups', part: 'Part II', kw: [/ideas\s+to\s+startups/i] },
    ],
  },
  '9:ENG-9': {
    subjectName: 'English',
    bookName: 'Kaveri',
    chapters: [
      { n: 1, title: 'Unit 1: How I Taught My Grandmother to Read / Bharat Our Land', kw: [/grandmother\s+to\s+read|bharat\s+our\s+land/i] },
      { n: 2, title: 'Unit 2: The Pot Maker / Gifts of Grace', kw: [/pot\s+maker|gifts?\s+of\s+grace/i] },
      { n: 3, title: 'Unit 3: Winds of Change / Canvas of Soil', kw: [/winds?\s+of\s+change|canvas\s+of\s+soil/i] },
      { n: 4, title: 'Unit 4: Vitamin M / I Cannot Remember My Mother', kw: [/vitamin.?m|cannot\s+remember\s+my\s+mother/i] },
      { n: 5, title: 'Unit 5: The World of Limitless Possibilities / Nine Gold Medals', kw: [/limitless\s+possibilities|nine\s+gold\s+medals/i] },
      { n: 6, title: 'Unit 6: Twin Melodies / A Friend Found in Music', kw: [/twin\s+melodies|friend\s+found\s+in\s+music/i] },
      { n: 7, title: 'Unit 7: Carrier of Words / Words', kw: [/carrier\s+of\s+words|\bwords\b.*kaveri/i] },
      { n: 8, title: 'Unit 8: Follow That Dream / Believe in Yourself', kw: [/follow\s+that\s+dream|believe\s+in\s+yourself/i] },
    ],
  },
  '9:HIN-9': {
    subjectName: 'Hindi',
    bookName: 'Ganga',
    chapters: [
      { n: 1, title: 'दो बैलों की कथा', kw: [/दो\s+बैलों|do\s+bailon/i] },
      { n: 2, title: 'क्या लिखूँ ?', kw: [/क्या\s+लिखूँ|kyu\s*likh|kya\s*likh/i] },
      { n: 3, title: 'संवादहीन', kw: [/संवादहीन|samvadheen/i] },
      { n: 4, title: 'ऐसी भी बातें होती हैं', kw: [/ऐसी\s+भी\s+बातें|aisi\s+bhi\s+baatein/i] },
      { n: 5, title: 'आखिरी चट्टान तक', kw: [/आखिरी\s+चट्टान|aakhiri\s+chattan/i] },
      { n: 6, title: 'रीढ़ की हड्डी', kw: [/रीढ़\s+की\s+हड्डी|reedh\s+ki\s+haddi/i] },
      { n: 7, title: 'मैं और मेरा देश', kw: [/मैं\s+और\s+मेरा\s+देश|main\s+aur\s+mera\s+desh/i] },
      { n: 8, title: 'पद', kw: [/\bपद\b|raidas/i] },
      { n: 9, title: 'राम-लक्ष्मण-परशुराम संवाद', kw: [/राम.?लक्ष्मण.?परशुराम/i] },
      { n: 10, title: 'भारति, जय, विजयकरे!', kw: [/विजयकरे|bharati.*vijay/i] },
      { n: 11, title: 'झाँसी की रानी', kw: [/झाँसी\s+की\s+रानी|jhansi\s+ki\s+rani/i] },
      { n: 12, title: 'घर की याद', kw: [/घर\s+की\s+याद|ghar\s+ki\s+yaad/i] },
    ],
  },
  '9:SKT-9': {
    subjectName: 'Sanskrit',
    bookName: 'Sharada (शारदा)',
    chapters: [
      { n: 1, title: 'सत्यं शिवं सुन्दरं संस्कृतम्', kw: [/सत्यं\s+शिवं|satyam\s+shivam/i] },
      { n: 2, title: 'सुखस्य मूलं धर्मः धर्मस्य मूलम् अर्थः', kw: [/सुखस्य\s+मूलं|sukhasya\s+mulam/i] },
      { n: 3, title: 'आत्मवत्सर्वभूतेषु यः पश्यति सः पण्डितः', kw: [/आत्मवत्सर्वभूतेषु|aatmavat/i] },
      { n: 4, title: 'न खलु वयस्तेजसो हेतुः', kw: [/वयस्तेजसो|vayastejaso/i] },
      { n: 5, title: 'एषा सा कृतकबुद्धिः मानवबुद्धेः सहकरी', kw: [/कृतकबुद्धिः|kritaka/i] },
      { n: 6, title: 'मनःपूतं समाचरेत्', kw: [/मनःपूतं|manahputam/i] },
      { n: 7, title: 'उपायं चिन्तयेत् प्राज्ञस्तथापायं च चिन्तयेत्', kw: [/उपायं\s+चिन्तयेत्|solution\s+before\s+acting|wise\s+advice/i] },
      { n: 8, title: 'अन्नाद् आनन्दं प्रति', kw: [/अन्नाद्\s+आनन्दं|annaad\s+aanandam/i] },
      { n: 9, title: 'कृतं प्रतिकृतं भूयादेष धर्मः सनातनः', kw: [/प्रतिकृतं|pratikutam/i] },
      { n: 10, title: 'णमो अरिहन्ताणम्', kw: [/अरिहन्ताणम्|arihantaanam/i] },
      { n: 11, title: 'वर्णोच्चारण-शिक्षा २', kw: [/वर्णोच्चारण|varnochcharan/i] },
    ],
  },

  // ------------------------ CLASS 10 (CBSE/NCERT 2026-27 RATIONALISED + COURSE B) ------------------------
  '10:MATH-10': {
    subjectName: 'Mathematics',
    bookName: 'NCERT Mathematics (Standard & Basic)',
    chapters: [
      { n: 1, title: 'Real Numbers', kw: [/real\s+numbers/i] },
      { n: 2, title: 'Polynomials', kw: [/polynomials/i] },
      { n: 3, title: 'Pair of Linear Equations in Two Variables', kw: [/linear\s+equations?/i] },
      { n: 4, title: 'Quadratic Equations', kw: [/quadratic\s+equations?/i] },
      { n: 5, title: 'Arithmetic Progressions', kw: [/arithmetic\s+progression/i] },
      { n: 6, title: 'Triangles', kw: [/triangles/i] },
      { n: 7, title: 'Coordinate Geometry', kw: [/coordinate\s+geometry/i] },
      { n: 8, title: 'Introduction to Trigonometry', kw: [/introduction\s+to\s+trigonometry|(?<!applications\s+of\s+)trigonometry/i] },
      { n: 9, title: 'Some Applications of Trigonometry', kw: [/applications?\s+of\s+trigonometry|height\s+and\s+distance|angle\s+of\s+elevation/i] },
      { n: 10, title: 'Circles', kw: [/(?<!areas?\s+related\s+to\s+)\bcircles?\b/i] },
      { n: 11, title: 'Areas Related to Circles', kw: [/areas?\s+related\s+to\s+circles?/i] },
      { n: 12, title: 'Surface Areas and Volumes', kw: [/surface\s+areas?\s+and\s+volumes?/i] },
      { n: 13, title: 'Statistics', kw: [/statistics/i] },
      { n: 14, title: 'Probability', kw: [/probability/i] },
    ],
  },
  '10:SCI-10': {
    subjectName: 'Science',
    bookName: 'NCERT Science',
    chapters: [
      { n: 1, title: 'Chemical Reactions and Equations', kw: [/chemical\s+reactions?/i] },
      { n: 2, title: 'Acids, Bases and Salts', kw: [/acids?,?\s*bases?/i] },
      { n: 3, title: 'Metals and Non-metals', kw: [/metals?\s+and\s+non.?metals?/i] },
      { n: 4, title: 'Carbon and its Compounds', kw: [/carbon\s+and\s+its/i] },
      { n: 5, title: 'Life Processes', kw: [/life\s+processes/i] },
      { n: 6, title: 'Control and Coordination', kw: [/control\s+and\s+coordination/i] },
      { n: 7, title: 'How do Organisms Reproduce?', kw: [/organisms?\s+reproduce|reproduction/i] },
      { n: 8, title: 'Heredity', kw: [/\bheredity\b/i] },
      { n: 9, title: 'Light – Reflection and Refraction', kw: [/reflection\s+and\s+refraction|\blight\b.*mirror|lens/i] },
      { n: 10, title: 'The Human Eye and Colourful World', kw: [/human\s+eye|colo.?rful\s+world/i] },
      { n: 11, title: 'Electricity', kw: [/\belectricity\b|ohm.?s\s+law|resistors/i] },
      { n: 12, title: 'Magnetic Effects of Electric Current', kw: [/magnetic\s+effects?/i] },
      { n: 13, title: 'Our Environment', kw: [/our\s+environment/i] },
    ],
  },
  '10:SST-10': {
    subjectName: 'Social Science',
    bookName: 'Contemporary India-II, India & Contemporary World-II, Democratic Politics-II, Economics',
    chapters: [
      { n: 1, title: 'The Rise of Nationalism in Europe', kw: [/nationalism\s+in\s+europe/i] },
      { n: 2, title: 'Nationalism in India', kw: [/nationalism\s+in\s+india/i] },
      { n: 3, title: 'The Making of a Global World', kw: [/making\s+of\s+a\s+global\s+world/i] },
      { n: 4, title: 'The Age of Industrialisation (Periodic Assessment)', kw: [/age\s+of\s+industriali/i] },
      { n: 5, title: 'Print Culture and the Modern World', kw: [/print\s+culture/i] },
      { n: 6, title: 'Resources and Development', kw: [/resources?\s+and\s+development/i] },
      { n: 7, title: 'Forest and Wildlife Resources', kw: [/forest\s+and\s+wildlife/i] },
      { n: 8, title: 'Water Resources', kw: [/water\s+resources/i] },
      { n: 9, title: 'Agriculture', kw: [/\bagriculture\b/i] },
      { n: 10, title: 'Minerals and Energy Resources', kw: [/minerals?\s+and\s+energy/i] },
      { n: 11, title: 'Manufacturing Industries', kw: [/manufacturing\s+industries/i] },
      { n: 12, title: 'Lifelines of National Economy (Map Work)', kw: [/lifelines?\s+of\s+national\s+economy/i] },
      { n: 13, title: 'Power Sharing', kw: [/power\s+sharing/i] },
      { n: 14, title: 'Federalism', kw: [/federalism/i] },
      { n: 15, title: 'Gender, Religion and Caste', kw: [/gender,?\s*religion\s+and\s+caste/i] },
      { n: 16, title: 'Political Parties', kw: [/political\s+parties/i] },
      { n: 17, title: 'Outcomes of Democracy', kw: [/outcomes?\s+of\s+democracy/i] },
      { n: 18, title: 'Development', kw: [/^\s*development|class\s+10.*economics.*development|introduction.*development/i] },
      { n: 19, title: 'Sectors of the Indian Economy', kw: [/sectors\s+of\s+the\s+indian\s+economy/i] },
      { n: 20, title: 'Money and Credit', kw: [/money\s+and\s+credit/i] },
      { n: 21, title: 'Globalisation and the Indian Economy', kw: [/globalisation/i] },
      { n: 22, title: 'Consumer Rights (Project Work)', kw: [/consumer\s+rights/i] },
    ],
  },
  '10:ENG-10': {
    subjectName: 'English',
    bookName: 'First Flight & Footprints without Feet',
    chapters: [
      { n: 1, title: 'A Letter to God / Dust of Snow / Fire and Ice', kw: [/letter\s+to\s+god|dust\s+of\s+snow|fire\s+and\s+ice/i] },
      { n: 2, title: 'Nelson Mandela: Long Walk to Freedom / A Tiger in the Zoo', kw: [/nelson\s+mandela|tiger\s+in\s+the\s+zoo/i] },
      { n: 3, title: 'Two Stories about Flying / How to Tell Wild Animals / The Ball Poem', kw: [/stories\s+about\s+flying|his\s+first\s+flight|black\s+aeroplane|wild\s+animals|ball\s+poem/i] },
      { n: 4, title: 'From the Diary of Anne Frank / Amanda!', kw: [/anne\s+frank|\bamanda\b/i] },
      { n: 5, title: 'Glimpses of India / The Trees', kw: [/glimpses?\s+of\s+india|baker\s+from\s+goa|\bcoorg\b|tea\s+from\s+assam|the\s+trees/i] },
      { n: 6, title: 'Mijbil the Otter / Fog', kw: [/mijbil|\bfog\b/i] },
      { n: 7, title: 'Madam Rides the Bus / Tale of Custard the Dragon', kw: [/madam\s+rides\s+the\s+bus|custard\s+the\s+dragon/i] },
      { n: 8, title: 'The Sermon at Benares / For Anne Gregory', kw: [/sermon\s+at\s+benares|anne\s+gregory/i] },
      { n: 9, title: 'The Proposal', kw: [/the\s+proposal/i] },
      { n: 10, title: 'Footprints: A Triumph of Surgery & The Thief’s Story', kw: [/triumph\s+of\s+surgery|thief.?s\s+story/i] },
      { n: 11, title: 'Footprints: The Midnight Visitor & A Question of Trust', kw: [/midnight\s+visitor|question\s+of\s+trust/i] },
      { n: 12, title: 'Footprints: Footprints without Feet & The Making of a Scientist', kw: [/footprints?\s+without\s+feet(?!.*overview)|making\s+of\s+a\s+scientist/i] },
      { n: 13, title: 'Footprints: The Necklace, Bholi & The Book That Saved the Earth', kw: [/the\s+necklace|\bbholi\b|book\s+that\s+saved/i] },
    ],
  },
  '10:HIN-10': {
    subjectName: 'Hindi (Course A)',
    bookName: 'Kshitij Part 2 & Kritika Part 2',
    chapters: [
      { n: 1, title: 'पद (सूरदास)', kw: [/सूरदास|surdas/i] },
      { n: 2, title: 'राम-लक्ष्मण-परशुराम संवाद (तुलसीदास)', kw: [/परशुराम|parshuram/i] },
      { n: 3, title: 'आत्मकथ्य (जयशंकर प्रसाद)', kw: [/आत्मकथ्य|aatmkathya/i] },
      { n: 4, title: 'उत्साह और अट नहीं रही (निराला)', kw: [/उत्साह|अट\s+नहीं\s+रही|utsah/i] },
      { n: 5, title: 'यह दंतुरित मुसकान और फसल (नागार्जुन)', kw: [/दंतुरित|फसल|danturit/i] },
      { n: 6, title: 'संगतकार (मंगलेश डबराल)', kw: [/संगतकार|sangatkar/i] },
      { n: 7, title: 'नेताजी का चश्मा (स्वयं प्रकाश)', kw: [/नेताजी\s+का\s+चश्मा|netaji\s+ka\s+chashma/i] },
      { n: 8, title: 'बालगोबिन भगत (रामवृक्ष बेनीपुरी)', kw: [/बालगोबिन\s+भगत|balgobin\s+bhagat/i] },
      { n: 9, title: 'लखनवी अंदाज़ (यशपाल)', kw: [/लखनवी\s+अंदाज़|lucknowi\s+andaaz|lakhnavi\s+andaaz/i] },
      { n: 10, title: 'एक कहानी यह भी (मन्नू भंडारी)', kw: [/एक\s+कहानी\s+यह\s+भी|ek\s+kahani\s+yeh\s+bhi/i] },
      { n: 11, title: 'नौबतखाने में इबादत (यतींद्र मिश्र)', kw: [/नौबतखाने|naubatkhane|naubat\s+khane/i] },
      { n: 12, title: 'संस्कृति (भदंत आनंद कौसल्यायन)', kw: [/संस्कृति|sanskriti\b/i] },
      { n: 13, title: 'कृतिका: माता का आँचल', kw: [/माता\s+का\s+आँचल|mata\s+ka\s+aanchal/i] },
      { n: 14, title: 'कृतिका: साना-साना हाथ जोड़ि', kw: [/साना.?साना|sana\s+sana/i] },
      { n: 15, title: 'कृतिका: मैं क्यों लिखता हूँ?', kw: [/मैं\s+क्यों\s+लिखता|main\s+kyon\s+likhta/i] },
    ],
  },
  '10:HIN-10B': {
    subjectName: 'Hindi (Course B)',
    bookName: 'Sparsh Part 2 & Sanchayan Part 2',
    chapters: [
      { n: 1, title: 'कबीर — साखी', kw: [/कबीर|kabir\s+ki\s+sakhi/i] },
      { n: 2, title: 'मीरा — पद', kw: [/मीरा|meera\s+ke\s+pad/i] },
      { n: 3, title: 'मनुष्यता (मैथिलीशरण गुप्त)', kw: [/मनुष्यता|manushyata/i] },
      { n: 4, title: 'पर्वत प्रदेश में पावस (सुमित्रानंदन पंत)', kw: [/पर्वत\s+प्रदेश|parvat\s+pradesh/i] },
      { n: 5, title: 'तोप (वीरेन डंगवाल)', kw: [/\btop\b|तोप/i] },
      { n: 6, title: 'कर चले हम फ़िदा (कैफ़ी आज़मी)', kw: [/कर\s+चले\s+हम|kar\s+chale\s+hum/i] },
      { n: 7, title: 'आत्मत्राण (रवींद्रनाथ ठाकुर)', kw: [/आत्मत्राण|a?\s*atamtran|aatmtran/i] },
      { n: 8, title: 'बड़े भाई साहब (प्रेमचंद)', kw: [/बड़े\s+भाई\s+साहब|bade\s+bhai\s+sahab/i] },
      { n: 9, title: 'डायरी का एक पन्ना (सीताराम सेकसरिया)', kw: [/डायरी\s+का\s+एक\s+पन्ना|diary\s+ka\s+ek\s+panna/i] },
      { n: 10, title: 'तताँरा-वामीरो कथा (लीलाधर मंडलोई)', kw: [/तताँरा|tantara/i] },
      { n: 11, title: 'तीसरी कसम के शिल्पकार शैलेंद्र', kw: [/शैलेंद्र|shailendra|teesri\s+kasam/i] },
      { n: 12, title: 'अब कहाँ दूसरे के दुख से दुखी होने वाले (निदा फ़ाज़ली)', kw: [/grieve\s+over\s+others|empathize|ab\s+kaha/i] },
      { n: 13, title: 'पतझर में टूटी पत्तियाँ (रवींद्र केलेकर)', kw: [/पतझर|पतझड़|patjhad/i] },
      { n: 14, title: 'कारतूस (हबीब तनवीर)', kw: [/कारतूस|kartoos/i] },
      { n: 15, title: 'संचयन: हरिहर काका, सपनों के से दिन, टोपी शुक्ला', kw: [/हरिहर\s+काका|harihar\s+kaka|सपनों\s+के\s+से\s+दिन|sapno\s+ke\s+se\s+din|टोपी\s+शुक्ला|topi\s+shukla/i] },
    ],
  },
  '10:SKT-10': {
    subjectName: 'Sanskrit',
    bookName: 'Shemushi Part 2 (शेमुषी द्वितीयो भागः)',
    chapters: [
      { n: 1, title: 'शुचिपर्यावरणम्', kw: [/शुचिपर्यावरणम्|shuchiparyavaranam/i] },
      { n: 2, title: 'बुद्धिर्बलवती सदा', kw: [/बुद्धिर्बलवती|buddh?i?r?balvati|budhi\s+balvati/i] },
      { n: 3, title: 'शिशुलालनम्', kw: [/शिशुलालनम्|shishulalanam/i] },
      { n: 4, title: 'जननी तुल्यवत्सला', kw: [/तुल्यवत्सला|tulyavatsala/i] },
      { n: 5, title: 'सुभाषितानि', kw: [/सुभाषितानि|subhashitani/i] },
      { n: 6, title: 'सौहार्दं प्रकृतेः शोभा', kw: [/सौहार्दं|sauhardam/i] },
      { n: 7, title: 'विचित्रः साक्षी', kw: [/विचित्रः\s+साक्षी|vichitrah?\s+sakshi/i] },
      { n: 8, title: 'सूक्तयः', kw: [/सूक्तयः|suktayah/i] },
      { n: 9, title: 'भूकम्पविभीषिका', kw: [/भूकम्प|bhukamp/i] },
      { n: 10, title: 'अन्योक्तयः', kw: [/अन्योक्तयः|anyoktayah/i] },
    ],
  },
};

function isOldEditionVideo(cls, subCode, title, playlistBook = '') {
  const t = `${title} ${playlistBook}`.toLowerCase();
  if (/honeycomb|an\s+alien\s+hand|expert\s+detectives|vita.?wonk|meadow\s+surprises/i.test(t) && cls === 7) return true;
  if (/honeydew|it\s+so\s+happened|jody.?s\s+fawn|visit\s+to\s+cambridge|monsoon\s+diary/i.test(t) && cls === 8) return true;
  if (subCode === 'MATH-8' && !/ganita\s+prakash/i.test(t) && /linear\s+equation|rational\s+numbers|visualising\s+solid|direct\s+and\s+inverse|factorisation/i.test(t)) return true;
  if (subCode === 'SST-8' && /parliament\s+and\s+the\s+making\s+of\s+laws|judiciary\s*&\s*legal\s+rights/i.test(t)) return true;
  if (cls === 9) {
    // Old pre-2026 Class 9 NCERT books are ONLY flagged if they belong to the pre-2026 books
    if (subCode === 'MATH-9' && !/ganita\s+manjari|orienting|linear\s+polynomials|world\s+of\s+numbers|algebraic\s+identities|round\s*&\s*round|measuring\s+space|probability|sequences/i.test(t) && /number\s+system|euclid|heron|triangle|quadrilateral|polynomial(?!.*linear)|lines\s+and\s+angles|coordinate\s+geometry(?!.*orienting)|surface\s+area|statistics/i.test(t)) return true;
    if (subCode === 'SCI-9' && !/exploration|pause\s+and\s+ponder|tissues\s+in\s+action|describing\s+motion|exploring\s+mixtures|how\s+forces\s+affect|simple\s+machines|journey\s+inside|atomic\s+foundations|sound\s+waves|how\s+life\s+continues|patterns\s+in\s+life/i.test(t) && /matter\s+in\s+our\s+surroundings|is\s+matter\s+around|fundamental\s+unit\s+of\s+life|gravitation|improvement\s+in\s+food|atoms?\s+and\s+molecules?/i.test(t)) return true;
    if (subCode === 'SST-9' && !/understanding\s+society|understanding\s+social\s+science|shaping\s+of\s+the\s+earth|atmosphere\s+and\s+climate|early\s+humans|1000\s*ce|price\s+puzzle|building\s+blocks/i.test(t) && /french\s+revolution|russian\s+revolution|nazism|palampur|drainage|electoral\s+politics|constitutional\s+design|food\s+security|people\s+as\s+resource|poverty\s+as\s+a\s+challenge/i.test(t)) return true;
    if (subCode === 'ENG-9' && !/kaveri|grandmother\s+to\s+read|pot\s+maker|winds?\s+of\s+change|vitamin|limitless\s+possibilities|twin\s+melodies|carrier\s+of\s+words|follow\s+that\s+dream/i.test(t)) return true;
    if ((subCode === 'HIN-9' || subCode === 'HIN-9B') && /kshitij|kritika|sparsh|sanchayan|ल्हासा|साँवले\s+सपनों|प्रेमचंद\s+के\s+फटे|वाख|सवैये|कैदी\s+और\s+कोकिला|ग्राम\s+श्री|मेघ\s+आए|दुःख\s+का\s+अधिकार|एवरेस्ट|रैदास|अग्नि\s+पथ|कल्लू\s+कुम्हार/i.test(t)) return true;
    if (subCode === 'SKT-9' && /shemushi|भारतीवसन्त|स्वर्णकाक|गोदोहन|कल्पतरु|सूक्तिमौक्तिक|भ्रान्तो|प्रत्यभिज्ञान|सिकतासेतु|जटायोः/i.test(t)) return true;
  }
  if (cls === 10) {
    if (subCode === 'MATH-10' && /\bconstruction|euclid.?s?\s+division\s+lemma|frustum|cross.?multiplication|decimal\s+expansions?/i.test(t)) return true;
    if (subCode === 'SCI-10' && /periodic\s+classification|sources\s+of\s+energy|sustainable\s+management|management\s+of\s+natural\s+resources/i.test(t)) return true;
    if (subCode === 'ENG-10' && /hundred\s+dresses|hack\s+driver|\banimals\b.*(?:poem|walt\s+whitman)/i.test(t)) return true;
    if (subCode === 'HIN-10' && /kanyadaan|कन्यादान|\bdev\b|देव.*savaiya|chhaya\s+mat\s+chhuna|छाया\s+मत\s+छूना|manviya\s+karuna|मानवीय\s+करुणा|stri\s+shiksha|स्त्री\s+शिक्षा|george\s+pancham|जॉर्ज\s+पंचम|ehi\s+thaiyan|ahi\s+thaiya/i.test(t)) return true;
    if (subCode === 'HIN-10B' && /bihari|बिहारी|madhur\s*madhur|मधुर.?मधुर|girgit|गिरगिट/i.test(t)) return true;
    if (subCode === 'SKT-10' && /vyayam\s+sarvada|व्यायामः|pranebhyo|प्राणेभ्यो/i.test(t)) return true;
  }
  return false;
}

function classifyLectureType(title) {
  const t = title || '';
  if (/previous\s*year|\bpyq\b|question\s*paper\s*(?:solutions?|20\d{2})/i.test(t)) {
    return { mappingStatus: 'VERIFIED', lectureType: 'PYQ' };
  }
  if (/\bmcq\b|multiple\s+choice|most\s+important\s+questions?|\bmiq\b|sample\s+question\s+paper|picture\s+based\s+questions?|extract\s+based|menti\s*quiz|live\s*quiz|practice\s+problems/i.test(t)) {
    return { mappingStatus: 'SUPPLEMENTARY', lectureType: /\bmcq|multiple\s+choice/i.test(t) ? 'MCQ' : 'MIQ' };
  }
  if (/one\s*shot|quick\s+revision|revision\s+series|complete\s+chapter\s+revision|in\s+one\s+shot/i.test(t)) {
    return { mappingStatus: 'SUPPLEMENTARY', lectureType: 'One-Shot' };
  }
  if (/ncert\s+solutions?|figure\s+it\s+out|intext\s+questions?|intext\s+solutions?|question\s*(?:&|and)\s*answers?|back\s+exercise|chapter\s+exercises?|end-of-chapter\s+exercise|\bexercise\s+\d|ques\.?\s*(?:&|and)?\s*ans|solved\s*examples?|ncert\s+activit/i.test(t)) {
    return { mappingStatus: 'VERIFIED', lectureType: 'NCERT Solutions' };
  }
  return { mappingStatus: 'VERIFIED', lectureType: 'Lecture' };
}

function parsePyqMeta(title, subCode) {
  const years = [...(title.matchAll(/\b(201\d|202\d)\b/g))].map(m => parseInt(m[1], 10));
  const examYear = years.length ? Math.max(...years) : null;
  const setMatch = title.match(/\bSet\s*[-–]?\s*(\d+)\b/i);
  const setNumber = setMatch ? `Set ${setMatch[1]}` : /term\s*[-–]?\s*i+\b/i.test(title) ? title.match(/term\s*[-–]?\s*i+\b/i)[0] : null;
  let mathVariant = null;
  if (subCode === 'MATH-10') {
    if (/\bstandard\b/i.test(title)) mathVariant = 'Standard';
    else if (/\bbasic\b/i.test(title)) mathVariant = 'Basic';
    else mathVariant = 'Combined';
  }
  let courseVariant = null;
  if (subCode === 'HIN-10' || subCode === 'HIN-10B' || /hindi/i.test(title)) {
    if (/course\s*b/i.test(title)) courseVariant = 'Course B';
    else if (/course\s*a/i.test(title)) courseVariant = 'Course A';
  }
  const pyqSyllabusStatus =
    examYear && examYear <= 2022
      ? 'CONTAINS_OLD_SYLLABUS_QUESTIONS'
      : 'ALIGNED_2026_27_PATTERN';
  return { examYear, setNumber, mathVariant, courseVariant, pyqSyllabusStatus };
}

function resolveSubjectCode(cls, rawSub, title = '', courseVariant = null) {
  const s = `${rawSub} ${title}`.toLowerCase();
  if (/math/i.test(s)) return `MATH-${cls}`;
  if (/science/i.test(s) && !/social/i.test(s)) return `SCI-${cls}`;
  if (/physics|chemistry|biology/i.test(s)) return `SCI-${cls}`;
  if (/social|geography|history|civics|economics|democratic|contemporary/i.test(s)) return `SST-${cls}`;
  if (/english|poorvi|kaveri|first flight|footprints/i.test(s)) return `ENG-${cls}`;
  if (/sanskrit|deepakam|sharada|sharda|shemushi/i.test(s)) return `SKT-${cls}`;
  if (/hindi|malhar|ganga|kshitij|kritika|sparsh|sanchayan/i.test(s)) {
    if (cls === 10 && (/course\s*b|sparsh|sanchayan/i.test(s) || courseVariant === 'Course B')) return 'HIN-10B';
    return `HIN-${cls}`;
  }
  return null;
}

async function main() {
  console.log('=== SHIKSHASETU COMPLETE 2026-27 SYLLABUS & VIDEO REPAIR ===');
  const cat = JSON.parse(fs.readFileSync('scripts/mb_complete_2026_catalogue.json', 'utf8'));
  const classes = await prisma.class.findMany({ orderBy: { classNumber: 'asc' } });
  const classByNum = new Map(classes.map(c => [c.classNumber, c]));

  // 1. Ensure HIN-10B exists for Class 10 Hindi Course B, and update all subject bookNames
  const subjectByCode = new Map();
  const existingSubjects = await prisma.subject.findMany();
  for (const s of existingSubjects) subjectByCode.set(s.code, s);

  if (!subjectByCode.has('HIN-10B')) {
    const c10 = classByNum.get(10);
    const created = await prisma.subject.create({
      data: {
        classId: c10.id,
        name: 'Hindi (Course B)',
        code: 'HIN-10B',
        bookName: 'Sparsh Part 2 & Sanchayan Part 2',
        description: 'CBSE Class 10 Hindi Course B rationalised NCERT curriculum 2026-27.',
        order: 6,
      },
    });
    subjectByCode.set('HIN-10B', created);
    console.log('Created subject HIN-10B');
  }

  // Update bookName & archive pre-2026 HIN-9B cleanly (Class 9 uses unified Ganga in 2026-27)
  if (subjectByCode.has('HIN-9B')) {
    await prisma.subject.update({
      where: { id: subjectByCode.get('HIN-9B').id },
      data: {
        description: 'Pre-2026 Course B archive (replaced by unified NCERT Ganga 2026-27).',
      },
    });
    await prisma.chapter.updateMany({
      where: { subjectId: subjectByCode.get('HIN-9B').id },
      data: { syllabusStatus: 'PREVIOUS_EDITION', textbookEdition: 'Pre-2026 Rationalised' },
    });
  }

  // 2. Sync Syllabus Chapters across all specs in SYLLABUS_SPEC
  // Map of key ("CLS:SUBCODE") -> Map(chapterNumber -> dbChapter)
  const chapterMapBySub = new Map();
  for (const [specKey, spec] of Object.entries(SYLLABUS_SPEC)) {
    const [clsStr, subCode] = specKey.split(':');
    const sub = subjectByCode.get(subCode);
    if (!sub) { console.warn('Missing subject in DB:', subCode); continue; }

    await prisma.subject.update({
      where: { id: sub.id },
      data: { name: spec.subjectName, bookName: spec.bookName },
    });

    const existingChs = await prisma.chapter.findMany({
      where: { subjectId: sub.id },
      orderBy: [{ chapterNumber: 'asc' }, { createdAt: 'asc' }],
    });

    // For Class 9 core academic subjects, mark all pre-2026 chapters PREVIOUS_EDITION first
    if (clsStr === '9') {
      for (const ec of existingChs) {
        const matchesNew = spec.chapters.some(nc => ec.title.toLowerCase() === nc.title.toLowerCase());
        if (!matchesNew) {
          await prisma.chapter.update({
            where: { id: ec.id },
            data: { syllabusStatus: 'PREVIOUS_EDITION', textbookEdition: 'Pre-2026 Rationalised' },
          });
        }
      }
    }

    // Mark explicit previous-edition chapters on Class 7, 8, 10
    if (spec.previousEditionChapters) {
      for (const ec of existingChs) {
        if (spec.previousEditionChapters.some(rx => rx.test(ec.title))) {
          await prisma.chapter.update({
            where: { id: ec.id },
            data: { syllabusStatus: 'PREVIOUS_EDITION', textbookEdition: 'Pre-2025 Rationalised' },
          });
        }
      }
    }
    if (clsStr === '10') {
      for (const ec of existingChs) {
        if (ec.syllabusStatus === 'PREVIOUS_EDITION') continue;
        if (subCode === 'HIN-10' && /मानवीय करुणा|स्त्री शिक्षा/i.test(ec.title)) {
          await prisma.chapter.update({ where: { id: ec.id }, data: { syllabusStatus: 'PREVIOUS_EDITION' } });
        }
        if (subCode === 'SKT-10' && /प्राणेभ्यो/i.test(ec.title)) {
          await prisma.chapter.update({ where: { id: ec.id }, data: { syllabusStatus: 'PREVIOUS_EDITION' } });
        }
      }
    }

    const refreshed = await prisma.chapter.findMany({ where: { subjectId: sub.id } });
    const numToCh = new Map();

    for (const def of spec.chapters) {
      const textbookFull = def.part ? `${spec.bookName.replace(/\s*\(Parts?.*?\)/i, '')} (${def.part})` : spec.bookName;
      // Find existing chapter by exact normalized title first, else by same chapterNumber when NOT Class 9 old
      let match = refreshed.find(c => slugify(c.title) === slugify(def.title));
      if (!match) {
        match = refreshed.find(c => c.syllabusStatus !== 'PREVIOUS_EDITION' && def.kw.some(rx => rx.test(c.title)));
      }
      if (!match && clsStr !== '9' && subCode !== 'MATH-7' && subCode !== 'HIN-10') {
        match = refreshed.find(c => c.syllabusStatus !== 'PREVIOUS_EDITION' && c.chapterNumber === def.n);
      }

      if (match) {
        const updated = await prisma.chapter.update({
          where: { id: match.id },
          data: {
            chapterNumber: def.n,
            title: def.title,
            textbookName: textbookFull,
            textbookEdition: '2026-27',
            academicSession: '2026-27',
            syllabusStatus: 'CURRENT_2026_27',
            theme: def.part || match.theme || null,
          },
        });
        numToCh.set(def.n, updated);
      } else {
        const created = await prisma.chapter.create({
          data: {
            subjectId: sub.id,
            chapterNumber: def.n,
            title: def.title,
            textbookName: textbookFull,
            textbookEdition: '2026-27',
            academicSession: '2026-27',
            syllabusStatus: 'CURRENT_2026_27',
            theme: def.part || null,
            description: `NCERT 2026-27 Class ${clsStr} ${spec.subjectName} — Chapter ${def.n}: ${def.title}.`,
          },
        });
        numToCh.set(def.n, created);
      }
    }
    chapterMapBySub.set(subCode, { spec, sub, numToCh });
  }

  // 3. Reclassify ALL existing DB LearningVideos first based on their actual content & chapter
  console.log('Auditing & reclassifying existing DB videos...');
  const existingDbVideos = await prisma.learningVideo.findMany({
    include: { chapter: { include: { subject: { include: { class: true } } } } },
  });

  // Track canonical owner of every youtubeVideoId across DB + collected catalogue
  const processedYtIds = new Set();
  const auditStats = {
    existingUpdated: 0,
    catalogueInserted: 0,
    catalogueUpdated: 0,
    byStatus: { VERIFIED: 0, SUPPLEMENTARY: 0, 'PREVIOUS EDITION': 0, DUPLICATE: 0, UNMATCHED: 0 },
    pyqCount: 0,
    unmatchedSamples: [],
    previousEditionSamples: [],
  };

  function matchChapterDef(specKey, title, bookHint = '') {
    const spec = SYLLABUS_SPEC[specKey];
    if (!spec) return null;
    // Detect textbook Part restriction ONLY for multi-part textbooks (never for lecture "(Part 1)" / "(Part 2)" video parts!)
    const hasParts = spec.chapters.some((c) => Boolean(c.part));
    let partFilter = null;
    if (hasParts) {
      if (/\bpart\s*[-–]?\s*(?:1|i)\b(?!i)/i.test(bookHint) || /(?:maths?|social\s*science|ganita|exploring\s*society|understanding\s*society)\s*\(\s*part\s*[-–]?\s*(?:1|i)\b/i.test(title)) {
        partFilter = 'Part I';
      } else if (/\bpart\s*[-–]?\s*(?:2|ii)\b/i.test(bookHint) || /(?:maths?|social\s*science|ganita|exploring\s*society|understanding\s*society)\s*\(\s*part\s*[-–]?\s*(?:2|ii)\b/i.test(title)) {
        partFilter = 'Part II';
      }
    }

    const candidates = partFilter ? spec.chapters.filter(c => c.part === partFilter) : spec.chapters;
    // First pass: strong keyword match across filtered candidates
    for (const c of candidates) {
      if (c.kw.some(rx => rx.test(title))) return c;
    }
    // Second pass: keyword match across all chapters in subject (in case partFilter wasn't labeled accurately on video title)
    if (partFilter) {
      for (const c of spec.chapters) {
        if (c.kw.some(rx => rx.test(title))) return c;
      }
    }
    // Third pass: explicit chapter number fallback ONLY where playlist numbering aligns 1:1
    const noNumberFallback = ['6:SKT-6', '7:ENG-7', '8:ENG-8', '8:SKT-8', '10:HIN-10', '10:HIN-10B', '10:SKT-10', '10:SST-10', '10:SCI-10', '10:ENG-10'];
    if (!noNumberFallback.includes(specKey)) {
      const m = title.match(/\b(?:Ch(?:apter)?\.?\s*|पाठ\s*|Unit\s*)(\d+)\b/i);
      if (m) {
        const rawN = parseInt(m[1], 10);
        if (partFilter === 'Part II' && specKey === '7:MATH-7') return candidates.find(c => c.n === rawN + 8) || spec.chapters.find(c => c.n === rawN + 8) || null;
        if (partFilter === 'Part II' && specKey === '7:SST-7') return candidates.find(c => c.n === rawN + 12) || spec.chapters.find(c => c.n === rawN + 12) || null;
        if (partFilter === 'Part II' && specKey === '8:MATH-8') return candidates.find(c => c.n === rawN + 7) || spec.chapters.find(c => c.n === rawN + 7) || null;
        return candidates.find(c => c.n === rawN) || spec.chapters.find(c => c.n === rawN) || null;
      }
    }
    return null;
  }

  function isSubjectOverviewOrPromo(title, durationSeconds = 0) {
    if (/\b(book\s+overview|full\s+book\s+overview|syllabus\s+overview|complete\s+syllabus|syllabus\s+202\d)\b/i.test(title)) {
      return { kind: 'BOOK_OVERVIEW' };
    }
    if ((durationSeconds > 0 && durationSeconds < 90) || /#shorts|launching|get\s+ready|is\s+here!|coming\s+soon|big\s+update|hidden\s+secret/i.test(title)) {
      if (!/\bchapter\b.*\boverview\b|\bexplanation\b|\bsolutions?\b/i.test(title)) {
        return { kind: 'PROMO' };
      }
    }
    return null;
  }

  // First process collected authoritative 2026-27 catalogue (in playlist priority order so full concept courses win deduplication)
  const catalogueMap = new Map();
  const duplicateEntries = [];
  const playlistOrder = new Map(cat.playlistsMeta.map((m, idx) => [m.id, idx]));
  const combinedCatalogue = [...cat.allVideos, ...cat.pyqChannelHits];

  for (const item of combinedCatalogue) {
    if (!item.youtubeVideoId) continue;
    const prev = catalogueMap.get(item.youtubeVideoId);
    if (!prev) {
      catalogueMap.set(item.youtubeVideoId, item);
    } else {
      duplicateEntries.push({
        youtubeVideoId: item.youtubeVideoId,
        title: item.title,
        keptSource: prev.sourceCourse || prev.book || prev.playlistId,
        skippedDuplicateSource: item.sourceCourse || item.book || item.playlistId,
      });
      const prevRank = prev.playlistId ? (playlistOrder.get(prev.playlistId) ?? 999) : 999;
      const curRank = item.playlistId ? (playlistOrder.get(item.playlistId) ?? 999) : 999;
      if (curRank < prevRank) catalogueMap.set(item.youtubeVideoId, item);
    }
  }
  auditStats.duplicatesLogged = duplicateEntries.length;
  auditStats.duplicateSamples = duplicateEntries.slice(0, 120);

  async function upsertClassifiedVideo(params) {
    const {
      ytId,
      title,
      youtubeUrl,
      duration,
      durationSeconds,
      thumbnailUrl,
      subId,
      cls,
      chapterId,
      textbookName,
      textbookPart,
      textbookEdition,
      syllabusStatus,
      lectureType,
      mappingStatus,
      mappingNotes,
      isApproved,
      isRecommended,
      order,
      sourceCourse,
      isPyq,
      examYear,
      setNumber,
      mathVariant,
      courseVariant,
      pyqSyllabusStatus,
    } = params;

    const createPayload = {
      youtubeVideoId: ytId,
      youtubeUrl: youtubeUrl || `https://www.youtube.com/watch?v=${ytId}`,
      title,
      channelName: 'Magnet Brains',
      duration: duration || '18m',
      durationSeconds: durationSeconds || 1080,
      thumbnailUrl: thumbnailUrl || `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      subjectId: subId || null,
      classNumber: cls,
      chapterId: chapterId || null,
      topicId: null,
      textbookName: textbookName || 'NCERT',
      textbookPart: textbookPart || null,
      textbookEdition: textbookEdition || '2026-27',
      academicYear: '2026-27',
      syllabusStatus: syllabusStatus || 'CURRENT_2026_27',
      lectureType: lectureType || 'Lecture',
      mappingStatus,
      mappingNotes: mappingNotes || null,
      isApproved: Boolean(isApproved),
      isRecommended: Boolean(isRecommended),
      order: order || 1,
      sourceCourse: sourceCourse || null,
      sourceVerifiedAt: new Date(),
      isPyq: Boolean(isPyq),
      examYear: examYear || null,
      setNumber: setNumber || null,
      mathVariant: mathVariant || null,
      courseVariant: courseVariant || null,
      pyqSyllabusStatus: pyqSyllabusStatus || null,
    };

    const { youtubeVideoId: _skip, ...updatePayload } = createPayload;
    if (!duration) delete updatePayload.duration;
    if (!durationSeconds) delete updatePayload.durationSeconds;

    await prisma.learningVideo.upsert({
      where: { youtubeVideoId: ytId },
      create: createPayload,
      update: updatePayload,
    });
  }

  for (const item of catalogueMap.values()) {
    const ytId = item.youtubeVideoId;
    processedYtIds.add(ytId);

    const cls = item.cls || 10;
    const isPromoShort = (item.durationSeconds > 0 && item.durationSeconds < 90 && /#shorts|stay tuned|launching|get ready/i.test(item.title || '')) || /#shorts/i.test(item.title || '');
    const isPyqItem = !isPromoShort && Boolean(item.isPyq || /previous\s*year|\bpyq\b/i.test(item.title || ''));

    const subCode = resolveSubjectCode(cls, item.sub || '', item.title || '', null);
    if (!subCode || !subjectByCode.has(subCode)) {
      auditStats.byStatus.UNMATCHED++;
      auditStats.unmatchedSamples.push({ ytId, title: item.title, reason: 'Unknown subject' });
      continue;
    }
    const sub = subjectByCode.get(subCode);

    if (isPyqItem) {
      const pyqMeta = parsePyqMeta(item.title, subCode);
      const finalSubCode = pyqMeta.courseVariant === 'Course B' ? 'HIN-10B' : subCode;
      const finalSub = subjectByCode.get(finalSubCode) || sub;
      const specKey = `${cls}:${finalSubCode}`;
      const matchedCh = matchChapterDef(specKey, item.title, '');
      const chEntry = matchedCh ? chapterMapBySub.get(finalSubCode)?.numToCh.get(matchedCh.n) : null;

      await upsertClassifiedVideo({
        ytId,
        title: item.title,
        youtubeUrl: item.youtubeUrl,
        duration: item.duration || '60m',
        durationSeconds: item.durationSeconds || 3600,
        thumbnailUrl: item.thumbnailUrl,
        subId: finalSub.id,
        cls,
        chapterId: chEntry ? chEntry.id : null,
        textbookName: finalSub.bookName || 'NCERT',
        textbookPart: 'PYQ Archive',
        textbookEdition: '2026-27',
        syllabusStatus: 'CURRENT_2026_27',
        lectureType: 'PYQ',
        mappingStatus: 'VERIFIED',
        mappingNotes: 'Verified Class 10 CBSE Previous Year Question Paper solution',
        isApproved: true,
        isRecommended: Boolean(pyqMeta.examYear && pyqMeta.examYear >= 2023),
        order: 500 + (pyqMeta.examYear || 2020),
        sourceCourse: item.sourceCourse || 'Class 10 Previous Year Question Papers',
        isPyq: true,
        ...pyqMeta,
      });
      auditStats.pyqCount++;
      auditStats.byStatus.VERIFIED++;
      continue;
    }

    if (isOldEditionVideo(cls, subCode, item.title, item.book || '')) {
      await upsertClassifiedVideo({
        ytId,
        title: item.title,
        youtubeUrl: item.youtubeUrl,
        duration: item.duration,
        durationSeconds: item.durationSeconds,
        thumbnailUrl: item.thumbnailUrl,
        subId: sub.id,
        cls,
        chapterId: null,
        textbookName: item.book || sub.bookName || 'NCERT',
        textbookEdition: 'Pre-2026 Rationalised',
        syllabusStatus: 'PREVIOUS_EDITION',
        lectureType: 'Lecture',
        mappingStatus: 'PREVIOUS EDITION',
        mappingNotes: 'Dropped/rationalised or pre-2026 edition content; excluded from current lessons.',
        isApproved: false,
        sourceCourse: item.sourceCourse || item.book,
      });
      auditStats.byStatus['PREVIOUS EDITION']++;
      auditStats.previousEditionSamples.push({ ytId, cls, subCode, title: item.title });
      continue;
    }

    const special = isSubjectOverviewOrPromo(item.title, item.durationSeconds || 0);
    if (special) {
      const isOverview = special.kind === 'BOOK_OVERVIEW';
      await upsertClassifiedVideo({
        ytId,
        title: item.title,
        youtubeUrl: item.youtubeUrl,
        duration: item.duration,
        durationSeconds: item.durationSeconds,
        thumbnailUrl: item.thumbnailUrl,
        subId: sub.id,
        cls,
        chapterId: null,
        textbookName: item.book || sub.bookName || 'NCERT',
        syllabusStatus: 'CURRENT_2026_27',
        lectureType: isOverview ? 'Overview' : 'Promo',
        mappingStatus: isOverview ? 'SUPPLEMENTARY' : 'UNMATCHED',
        mappingNotes: isOverview ? 'Subject-level Book Overview & Strategy (kept out of Chapter 1)' : 'Short announcement / promo teaser (<90s)',
        isApproved: isOverview,
        sourceCourse: item.sourceCourse || item.book,
      });
      auditStats.byStatus[isOverview ? 'SUPPLEMENTARY' : 'UNMATCHED']++;
      continue;
    }

    const specKey = `${cls}:${subCode}`;
    const chDef = matchChapterDef(specKey, item.title, item.book || '');
    if (!chDef) {
      await upsertClassifiedVideo({
        ytId,
        title: item.title,
        youtubeUrl: item.youtubeUrl,
        duration: item.duration,
        durationSeconds: item.durationSeconds,
        thumbnailUrl: item.thumbnailUrl,
        subId: sub.id,
        cls,
        chapterId: null,
        textbookName: item.book || sub.bookName || 'NCERT',
        syllabusStatus: 'CURRENT_2026_27',
        lectureType: 'Lecture',
        mappingStatus: 'UNMATCHED',
        mappingNotes: `Could not unambiguously verify exact chapter inside ${subCode}`,
        isApproved: false,
        sourceCourse: item.sourceCourse || item.book,
      });
      auditStats.byStatus.UNMATCHED++;
      if (auditStats.unmatchedSamples.length < 150) {
        auditStats.unmatchedSamples.push({ ytId, cls, subCode, title: item.title });
      }
      continue;
    }

    const dbChapter = chapterMapBySub.get(subCode)?.numToCh.get(chDef.n);
    if (!dbChapter) continue;

    const { mappingStatus, lectureType } = classifyLectureType(item.title);
    await upsertClassifiedVideo({
      ytId,
      title: item.title,
      youtubeUrl: item.youtubeUrl,
      duration: item.duration,
      durationSeconds: item.durationSeconds,
      thumbnailUrl: item.thumbnailUrl,
      subId: sub.id,
      cls,
      chapterId: dbChapter.id,
      textbookName: dbChapter.textbookName,
      textbookPart: chDef.part || null,
      syllabusStatus: 'CURRENT_2026_27',
      lectureType,
      mappingStatus,
      mappingNotes: `Matched via course "${item.book || item.sourceCourse}" & chapter keywords for Ch ${chDef.n}: ${chDef.title}`,
      isApproved: true,
      isRecommended: mappingStatus === 'VERIFIED' && lectureType === 'Lecture' && /overview|introduction/i.test(item.title),
      order: item.playlistPosition || 1,
      sourceCourse: item.sourceCourse || item.book,
    });
    auditStats.catalogueInserted++;
    auditStats.byStatus[mappingStatus]++;
  }

  console.log('Reconciling existing DB videos not in fresh 2026-27 MB catalogue...');
  for (const v of existingDbVideos) {
    if (processedYtIds.has(v.youtubeVideoId)) continue;
    const ch = v.chapter;
    const sub = ch?.subject;
    const cls = sub?.class?.classNumber || v.classNumber || 8;
    const subCode = sub?.code || '';

    // Legacy synthetic seed placeholders (youtubeUrl null & known unplayable IDs) -> flag BROKEN
    const SYNTHETIC_SEED_IDS = new Set([
      'k8L1v7n3m9w', 'w2v8k3m1n5p', 'X3jO7vK9f2s', 'dK8pQ0wY4nE',
      'm5R7v2L8k1w', 'j4N6p9w8k3v', 's2v3Nl0rLpE', 'bAerID24QJg', 'P3bY5qT6v0k',
    ]);
    if (!v.youtubeUrl || SYNTHETIC_SEED_IDS.has(v.youtubeVideoId)) {
      await prisma.learningVideo.update({
        where: { id: v.id },
        data: {
          subjectId: sub?.id || null,
          classNumber: cls,
          chapterId: null,
          topicId: null,
          videoStatus: 'UNAVAILABLE',
          mappingStatus: 'BROKEN',
          syllabusStatus: 'PREVIOUS_EDITION',
          mappingNotes: 'Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN.',
          isApproved: false,
          sourceVerifiedAt: new Date(),
        },
      });
      auditStats.byStatus.BROKEN = (auditStats.byStatus.BROKEN || 0) + 1;
      auditStats.brokenSamples = auditStats.brokenSamples || [];
      auditStats.brokenSamples.push({ ytId: v.youtubeVideoId, cls, subCode, title: v.title });
      continue;
    }

    const isPrev = ch?.syllabusStatus === 'PREVIOUS_EDITION' || isOldEditionVideo(cls, subCode, v.title, v.sourceCourse || '');
    if (isPrev) {
      await prisma.learningVideo.update({
        where: { id: v.id },
        data: {
          subjectId: sub?.id || null,
          classNumber: cls,
          syllabusStatus: 'PREVIOUS_EDITION',
          mappingStatus: 'PREVIOUS EDITION',
          mappingNotes: 'Pre-2026 / rationalised chapter video archived strictly out of current lessons.',
          isApproved: false,
          sourceVerifiedAt: new Date(),
        },
      });
      auditStats.byStatus['PREVIOUS EDITION']++;
      continue;
    }

    const specKey = `${cls}:${subCode}`;
    const special = isSubjectOverviewOrPromo(v.title, v.durationSeconds || 0);
    if (special) {
      await prisma.learningVideo.update({
        where: { id: v.id },
        data: {
          subjectId: sub?.id || null,
          classNumber: cls,
          chapterId: null,
          topicId: null,
          mappingStatus: special.kind === 'BOOK_OVERVIEW' ? 'SUPPLEMENTARY' : 'UNMATCHED',
          lectureType: special.kind === 'BOOK_OVERVIEW' ? 'Overview' : 'Promo',
          isApproved: special.kind === 'BOOK_OVERVIEW',
          sourceVerifiedAt: new Date(),
        },
      });
      auditStats.byStatus[special.kind === 'BOOK_OVERVIEW' ? 'SUPPLEMENTARY' : 'UNMATCHED']++;
      continue;
    }

    const chDef = matchChapterDef(specKey, v.title, v.sourceCourse || '');
    const dbCh = chDef ? chapterMapBySub.get(subCode)?.numToCh.get(chDef.n) : null;
    if (dbCh && sub) {
      const { mappingStatus, lectureType } = classifyLectureType(v.title);
      await prisma.learningVideo.update({
        where: { id: v.id },
        data: {
          subjectId: sub.id,
          classNumber: cls,
          chapterId: dbCh.id,
          syllabusStatus: 'CURRENT_2026_27',
          mappingStatus,
          lectureType,
          isApproved: true,
          mappingNotes: `Legacy DB record verified & aligned to Ch ${chDef.n}: ${chDef.title}`,
          sourceVerifiedAt: new Date(),
        },
      });
      auditStats.byStatus[mappingStatus]++;
    } else {
      await prisma.learningVideo.update({
        where: { id: v.id },
        data: {
          subjectId: sub?.id || null,
          classNumber: cls,
          chapterId: null,
          topicId: null,
          mappingStatus: 'UNMATCHED',
          mappingNotes: 'Legacy DB record failed strict 2026-27 chapter-keyword validation.',
          isApproved: false,
          sourceVerifiedAt: new Date(),
        },
      });
      auditStats.byStatus.UNMATCHED++;
      if (auditStats.unmatchedSamples.length < 150) {
        auditStats.unmatchedSamples.push({ ytId: v.youtubeVideoId, cls, subCode, title: v.title });
      }
    }
    auditStats.existingUpdated++;
  }

  // 5. Sync Lesson rows cleanly for Class 8 Math Ch 1 + keep existing progress-linked Lesson untouched
  console.log('Checking Lesson rows linked to LearnerProgress...');
  const usedLessonIds = new Set((await prisma.learningProgress.findMany({ select: { lessonId: true } })).map(x => x.lessonId));
  // Mark Lesson rows whose chapter is CURRENT_2026_27 to match verified videos cleanly without breaking progress
  const staleLessonsRemoved = await prisma.lesson.deleteMany({
    where: {
      id: { notIn: Array.from(usedLessonIds) },
      chapter: { syllabusStatus: 'CURRENT_2026_27' },
    },
  });
  console.log('Cleared stale generated current-chapter Lessons (preserving used progress rows):', staleLessonsRemoved.count);

  const verifiedVideos = await prisma.learningVideo.findMany({
    where: { mappingStatus: 'VERIFIED', isPyq: false, chapterId: { not: null } },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  const byCh = new Map();
  for (const v of verifiedVideos) {
    if (!byCh.has(v.chapterId)) byCh.set(v.chapterId, []);
    byCh.get(v.chapterId).push(v);
  }
  const lessonCreates = [];
  for (const [chId, vids] of byCh) {
    vids.forEach((v, idx) => {
      const safeUrl = v.youtubeUrl || `https://www.youtube.com/watch?v=${v.youtubeVideoId}`;
      lessonCreates.push({
        chapterId: chId,
        lessonNumber: idx + 1,
        title: v.title,
        videoUrl: safeUrl,
        durationMinutes: Math.max(1, Math.round((v.durationSeconds || 900) / 60)),
        videoSource: 'Magnet Brains',
        lectureType: v.lectureType || 'Lecture',
        mappingStatus: 'VERIFIED',
        isPublished: true,
      });
    });
  }
  for (let i = 0; i < lessonCreates.length; i += 200) {
    await prisma.lesson.createMany({ data: lessonCreates.slice(i, i + 200) });
  }
  console.log('Recreated verified Lessons synced 1:1 with VERIFIED LearningVideos:', lessonCreates.length);

  // 6. Generate exact post-repair summary snapshot
  const finalClasses = await prisma.class.findMany({
    orderBy: { classNumber: 'asc' },
    include: {
      subjects: {
        orderBy: { order: 'asc' },
        include: {
          chapters: {
            where: { syllabusStatus: 'CURRENT_2026_27' },
            orderBy: { chapterNumber: 'asc' },
            include: {
              videos: { orderBy: { order: 'asc' } },
            },
          },
          videos: true,
        },
      },
    },
  });

  const reportSummary = {
    generatedAt: new Date().toISOString(),
    auditStats,
    classes: finalClasses.map(c => ({
      classNumber: c.classNumber,
      subjects: c.subjects.map(s => {
        const chs = s.chapters.map(ch => {
          const verifiedIds = new Set(ch.videos.filter(v => v.mappingStatus === 'VERIFIED' && !v.isPyq).map(v => v.youtubeVideoId));
          const suppIds = new Set(ch.videos.filter(v => v.mappingStatus === 'SUPPLEMENTARY' && !v.isPyq).map(v => v.youtubeVideoId));
          return {
            chapterNumber: ch.chapterNumber,
            title: ch.title,
            textbookName: ch.textbookName,
            theme: ch.theme,
            verifiedCount: verifiedIds.size,
            supplementaryCount: suppIds.size,
            verifiedSampleTitles: ch.videos.filter(v => v.mappingStatus === 'VERIFIED' && !v.isPyq).slice(0, 4).map(v => `[${v.youtubeVideoId}] (${v.lectureType}) ${v.title}`),
          };
        });
        const subVerified = new Set(s.chapters.flatMap(ch => ch.videos.filter(v => v.mappingStatus === 'VERIFIED' && !v.isPyq).map(v => v.youtubeVideoId)));
        const subSupp = new Set(s.videos.filter(v => v.mappingStatus === 'SUPPLEMENTARY' && !v.isPyq).map(v => v.youtubeVideoId));
        const subPyq = new Set(s.videos.filter(v => v.isPyq).map(v => v.youtubeVideoId));
        return {
          code: s.code,
          name: s.name,
          bookName: s.bookName,
          currentChapters: s.chapters.length,
          verifiedVideos: subVerified.size,
          supplementaryVideos: subSupp.size,
          pyqVideos: subPyq.size,
          chapters: chs,
        };
      }),
    })),
  };

  fs.writeFileSync('scripts/repair_catalogue_summary.json', JSON.stringify(reportSummary, null, 2));

  console.log('\n=== CLASS 8 MATH CH 1 VERIFICATION ===');
  const c8m = reportSummary.classes.find(c => c.classNumber === 8)?.subjects.find(s => s.code === 'MATH-8');
  console.log('MATH-8 book:', c8m?.bookName, '| total current ch:', c8m?.currentChapters, '| verified total:', c8m?.verifiedVideos);
  console.log('Ch 1:', JSON.stringify(c8m?.chapters[0], null, 2));

  console.log('\n=== SUMMARY PER CLASS ===');
  for (const cl of reportSummary.classes) {
    console.log(`Class ${cl.classNumber}:`);
    for (const sb of cl.subjects) {
      if (sb.currentChapters === 0) continue;
      console.log(`  ${sb.code} (${sb.name} | ${sb.bookName}): ch=${sb.currentChapters}, verified=${sb.verifiedVideos}, supp=${sb.supplementaryVideos}, pyq=${sb.pyqVideos}`);
    }
  }

  await prisma['$disconnect']();
}

main().catch(async e => {
  console.error('REPAIR FAILED:', e);
  await prisma['$disconnect']();
  process.exit(1);
});
