import { PrismaClient } from '@prisma/client';
import { startPgServer } from './pg-server.mjs';

/**
 * Curated CBSE Class 10 Official Previous Year Questions (2019-2024) strictly aligned
 * to rationalised NCERT 2026-27 chapters (excluding deleted topics).
 */
const CLASS_10_OFFICIAL_PYQS = [
  {
    subjectCode: 'MATH-10',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    examYear: 2023,
    setNumber: 'Set 1',
    mathVariant: 'Standard',
    questionText: 'If two positive integers $p$ and $q$ can be expressed as $p = ab^2$ and $q = a^3b$, where $a$ and $b$ are prime numbers, then $\\text{LCM}(p, q)$ is:',
    options: ['$ab$', '$a^2b^2$', '$a^3b^2$', '$a^3b^3$'],
    correctAnswer: '$a^3b^2$',
    explanation: 'The LCM of two prime-factorized expressions takes the highest power of each prime factor: $\\max(a^1, a^3) = a^3$ and $\\max(b^2, b^1) = b^2$, giving $a^3b^2$.',
  },
  {
    subjectCode: 'MATH-10',
    chapterNumber: 1,
    format: 'ASSERTION_REASON',
    difficulty: 'Medium',
    examYear: 2024,
    setNumber: 'Set 1',
    mathVariant: 'Basic',
    questionText: 'Assertion (A): The number $5^n$ cannot end with the digit $0$, where $n$ is a natural number.\nReason (R): Prime factorization of $5$ has only two factors, $1$ and $5$.',
    options: [
      'Both A and R are true and R is the correct explanation of A',
      'Both A and R are true but R is NOT the correct explanation of A',
      'A is true but R is false',
      'A is false but R is true',
    ],
    correctAnswer: 'Both A and R are true and R is the correct explanation of A',
    explanation: 'A number ends with $0$ only if its prime factorization contains both $2$ and $5$. Since $5^n$ has only $5$ as its prime factor, it can never end with $0$.',
  },
  {
    subjectCode: 'MATH-10',
    chapterNumber: 2,
    format: 'MCQ',
    difficulty: 'Easy',
    examYear: 2023,
    setNumber: 'Set 2',
    mathVariant: 'Basic',
    questionText: 'If one zero of the quadratic polynomial $x^2 + 3x + k$ is $2$, then the value of $k$ is:',
    options: ['$10$', '$-10$', '$5$', '$-5$'],
    correctAnswer: '$-10$',
    explanation: 'Substituting $x = 2$ into $p(x) = x^2 + 3x + k = 0$ gives $4 + 6 + k = 0 \\implies k = -10$.',
  },
  {
    subjectCode: 'MATH-10',
    chapterNumber: 4,
    format: 'NUMERICAL',
    difficulty: 'Medium',
    examYear: 2024,
    setNumber: 'Set 1',
    mathVariant: 'Standard',
    questionText: 'Find the non-zero value of $k$ for which the quadratic equation $kx(x - 2) + 6 = 0$ has two equal real roots.',
    options: [],
    correctAnswer: '6',
    acceptedAnswers: ['6', 'k=6', 'k = 6'],
    explanation: 'Expanding $kx^2 - 2kx + 6 = 0$, equal roots require $b^2 - 4ac = 0 \\implies (-2k)^2 - 4(k)(6) = 0 \\implies 4k(k - 6) = 0$. Since $k \\neq 0$, $k = 6$.',
  },
  {
    subjectCode: 'MATH-10',
    chapterNumber: 8,
    format: 'MCQ',
    difficulty: 'Medium',
    examYear: 2022,
    setNumber: 'Set 1',
    mathVariant: 'Standard',
    questionText: 'If $\\sin \\theta = \\cos \\theta$ ($0^\\circ < \\theta < 90^\\circ$), then the value of $\\sec \\theta \\cdot \\sin \\theta$ is:',
    options: ['$0$', '$1$', '$\\sqrt{2}$', '$\\frac{1}{\\sqrt{2}}$'],
    correctAnswer: '$1$',
    explanation: '$\\sec \\theta \\cdot \\sin \\theta = \\frac{1}{\\cos \\theta} \\cdot \\sin \\theta = \\tan \\theta$. Since $\\sin \\theta = \\cos \\theta$, $\\tan \\theta = 1$.',
  },
  {
    subjectCode: 'MATH-10',
    chapterNumber: 14,
    format: 'MCQ',
    difficulty: 'Easy',
    examYear: 2023,
    setNumber: 'Set 1',
    mathVariant: 'Basic',
    questionText: 'Two dice are thrown at the same time. What is the probability that the sum of the two numbers appearing on the top of the dice is $8$?',
    options: ['$\\frac{5}{36}$', '$\\frac{1}{6}$', '$\\frac{1}{9}$', '$\\frac{4}{36}$'],
    correctAnswer: '$\\frac{5}{36}$',
    explanation: 'Total outcomes $= 36$. Favourable pairs summing to $8$ are $(2,6), (3,5), (4,4), (5,3), (6,2)$, which is $5$ outcomes. Probability $= \\frac{5}{36}$.',
  },
  {
    subjectCode: 'SCI-10',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    examYear: 2023,
    setNumber: 'Set 1',
    questionText: 'In the reaction $\\text{MnO}_2 + 4\\text{HCl} \\rightarrow \\text{MnCl}_2 + 2\\text{H}_2\\text{O} + \\text{Cl}_2$, which substance is oxidized?',
    options: ['$\\text{MnO}_2$', '$\\text{HCl}$', '$\\text{MnCl}_2$', '$\\text{Cl}_2$'],
    correctAnswer: '$\\text{HCl}$',
    explanation: '$\\text{HCl}$ loses hydrogen (oxidation) to form $\\text{Cl}_2$, while $\\text{MnO}_2$ is reduced to $\\text{MnCl}_2$.',
  },
  {
    subjectCode: 'SCI-10',
    chapterNumber: 2,
    format: 'ASSERTION_REASON',
    difficulty: 'Medium',
    examYear: 2024,
    setNumber: 'Set 3',
    questionText: 'Assertion (A): Sodium hydrogen carbonate is used in fire extinguishers.\nReason (R): On heating or reacting with acid, sodium hydrogen carbonate releases carbon dioxide gas which does not support combustion.',
    options: [
      'Both A and R are true and R is the correct explanation of A',
      'Both A and R are true but R is NOT the correct explanation of A',
      'A is true but R is false',
      'A is false but R is true',
    ],
    correctAnswer: 'Both A and R are true and R is the correct explanation of A',
    explanation: '$2\\text{NaHCO}_3 + \\text{H}_2\\text{SO}_4 \\rightarrow \\text{Na}_2\\text{SO}_4 + 2\\text{H}_2\\text{O} + 2\\text{CO}_2\\uparrow$. The released $\\text{CO}_2$ cuts off oxygen supply to extinguish fire.',
  },
  {
    subjectCode: 'SCI-10',
    chapterNumber: 5,
    format: 'SHORT_ANSWER',
    difficulty: 'Medium',
    examYear: 2022,
    setNumber: 'Set 1',
    questionText: 'Name the enzyme present in human saliva and state the type of food component it breaks down.',
    options: [],
    correctAnswer: 'Salivary amylase; breaks down starch into simple sugars (maltose).',
    acceptedAnswers: ['salivary amylase', 'amylase', 'ptyalin'],
    markingRubric: '1 mark for naming salivary amylase/ptyalin + 1 mark for stating conversion of starch into maltose/simple sugars.',
    explanation: 'Saliva contains the enzyme salivary amylase, which hydrolyses complex starch molecules into simpler sugars such as maltose in the buccal cavity.',
  },
  {
    subjectCode: 'SCI-10',
    chapterNumber: 9,
    format: 'NUMERICAL',
    difficulty: 'Medium',
    examYear: 2023,
    setNumber: 'Set 1',
    questionText: 'An electric bulb is rated $220\\text{ V}$ and $100\\text{ W}$. When it is operated on $110\\text{ V}$, calculate the power consumed in watts.',
    options: [],
    correctAnswer: '25',
    acceptedAnswers: ['25', '25 W', '25W', '25 watts'],
    explanation: 'Resistance $R = \\frac{V^2}{P} = \\frac{220^2}{100} = 484\\ \\Omega$. At $110\\text{ V}$, power $P\' = \\frac{110^2}{484} = \\frac{12100}{484} = 25\\text{ W}$.',
  },
  {
    subjectCode: 'SST-10',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    examYear: 2023,
    setNumber: 'Set 1',
    questionText: 'Who among the following formed the secret society called "Young Italy"?',
    options: ['Otto von Bismarck', 'Giuseppe Mazzini', 'Metternich', 'Count Camillo de Cavour'],
    correctAnswer: 'Giuseppe Mazzini',
    explanation: 'Italian revolutionary Giuseppe Mazzini founded "Young Italy" in Marseilles in 1831 to work for a unified Italian republic.',
  },
  {
    subjectCode: 'SST-10',
    chapterNumber: 2,
    format: 'SHORT_ANSWER',
    difficulty: 'Medium',
    examYear: 2024,
    setNumber: 'Set 1',
    questionText: 'State any two reasons why Mahatma Gandhi decided to withdraw the Non-Cooperation Movement in February 1922.',
    options: [],
    correctAnswer: 'The movement turned violent at Chauri Chaura (Gorakhpur) where protesters set fire to a police station, and satyagrahis needed proper training in non-violence before mass struggles.',
    acceptedAnswers: ['chauri chaura', 'violence', 'violent'],
    markingRubric: 'Mention of the Chauri Chaura incident (Feb 1922) turning violent and Gandhiji feeling satyagrahis needed training in non-violent mass struggles.',
    explanation: 'In February 1922 at Chauri Chaura, a peaceful demonstration turned violent and clashed with police. Gandhiji believed the movement was turning violent in many places and people needed proper training for non-violent resistance.',
  },
  {
    subjectCode: 'ENG-10',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    examYear: 2023,
    setNumber: 'Set 1',
    courseVariant: 'Language & Literature',
    questionText: 'In "A Letter to God", why did Lencho call the post office employees a "bunch of crooks"?',
    options: [
      'They refused to deliver his letter to God',
      'He received only seventy pesos instead of the hundred pesos he asked for',
      'They laughed loudly at his crop loss',
      'They charged extra postage stamps',
    ],
    correctAnswer: 'He received only seventy pesos instead of the hundred pesos he asked for',
    explanation: 'Lencho believed God could neither make a mistake nor deny his request, so he assumed the post office staff had stolen the missing thirty pesos.',
  },
  {
    subjectCode: 'HIN-10',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    examYear: 2023,
    setNumber: 'Set 1',
    courseVariant: 'Course A',
    questionText: 'सूरदास के पदों में गोपियों ने उद्धव को "बड़भागी" किस भाव से कहा है?',
    options: ['प्रशंसा के भाव से', 'व्यंग्य के भाव से', 'भय के भाव से', 'आश्चर्य के भाव से'],
    correctAnswer: 'व्यंग्य के भाव से',
    explanation: 'गोपियाँ उद्धव के प्रेमहीन और निर्गुण ज्ञान-उपदेश पर व्यंग्य करते हुए उन्हें "बड़भागी" (अत्यंत भाग्यशाली) कहती हैं क्योंकि वे कृष्ण के पास रहकर भी प्रेम के बंधन में नहीं बँधे।',
  },
  {
    subjectCode: 'HIN-10B',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    examYear: 2023,
    setNumber: 'Set 1',
    courseVariant: 'Course B',
    questionText: 'कबीर की साखी के अनुसार "ऐसी बानी बोलिए" से क्या आशय है?',
    options: [
      'कठोर और स्पष्ट वाणी बोलनी चाहिए',
      'अहंकार छोड़कर मधुर व विनम्र वाणी बोलनी चाहिए',
      'कम से कम बोलना चाहिए',
      'केवल संस्कृत में बात करनी चाहिए',
    ],
    correctAnswer: 'अहंकार छोड़कर मधुर व विनम्र वाणी बोलनी चाहिए',
    explanation: 'कबीर कहते हैं कि मन का आपा (अहंकार) त्यागकर ऐसी मीठी वाणी बोलनी चाहिए जिससे बोलने वाले को भी शीतलता मिले और सुनने वाले को भी सुख प्राप्त हो।',
  },
  {
    subjectCode: 'SKT-10',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    examYear: 2023,
    setNumber: 'Set 1',
    courseVariant: 'Shemushi',
    questionText: '"शुचिपर्यावरणम्" पाठ के अनुसार महानगरों के मध्य दिन-रात क्या चलता है?',
    options: ['जलयन्त्रम्', 'कालायसचक्रम्', 'वायुयानम्', 'रथचक्रम्'],
    correctAnswer: 'कालायसचक्रम्',
    explanation: '"महानगरमध्ये चलदनिशं कालायसचक्रम्" — अर्थात् महानगरों के बीच दिन-रात लोहे का पहिया (कारखानों व वाहनों का चक्र) चलता रहता है।',
  },
];

/**
 * Curated CBSE Class 10 Case-Based & Competency questions + Skill/Vocational (Kaushal Bodh, Art, PE, KV, IT, CA, AI)
 * verified starter questions.
 */
const CURATED_QUESTIONS = [
  // Class 10 Board-style Competency & Case-Based (clearly distinct from OFFICIAL_PYQ)
  {
    subjectCode: 'MATH-10',
    chapterNumber: 4,
    format: 'CASE_BASED',
    difficulty: 'Hard',
    mathVariant: 'Standard',
    questionText: 'Case Study: A school plans a rectangular garden of area $300\\ \\text{m}^2$ where the length is $5\\text{ m}$ more than its breadth. Taking breadth as $x\\text{ m}$, form the quadratic equation representing the area and determine the breadth.',
    options: ['$x = 12\\text{ m}$', '$x = 15\\text{ m}$', '$x = 20\\text{ m}$', '$x = 10\\text{ m}$'],
    correctAnswer: '$x = 15\\text{ m}$',
    explanation: 'Area $= x(x + 5) = 300 \\implies x^2 + 5x - 300 = 0 \\implies (x + 20)(x - 15) = 0$. Since breadth cannot be negative, $x = 15\\text{ m}$.',
  },
  {
    subjectCode: 'MATH-10',
    chapterNumber: 8,
    format: 'COMPETENCY_BASED',
    difficulty: 'Medium',
    mathVariant: 'Basic',
    questionText: 'In a right-angled triangle $\\triangle ABC$ right-angled at $B$, if $AB = 5\\text{ cm}$ and $BC = 12\\text{ cm}$, what is the value of $\\tan A$?',
    options: ['$\\frac{5}{12}$', '$\\frac{12}{5}$', '$\\frac{5}{13}$', '$\\frac{12}{13}$'],
    correctAnswer: '$\\frac{12}{5}$',
    explanation: 'For angle $A$, the opposite side is $BC = 12\\text{ cm}$ and the adjacent side is $AB = 5\\text{ cm}$. Therefore $\\tan A = \\frac{BC}{AB} = \\frac{12}{5}$.',
  },
  {
    subjectCode: 'SCI-10',
    chapterNumber: 1,
    format: 'CASE_BASED',
    difficulty: 'Medium',
    questionText: 'Case Study: A student adds water slowly to a beaker containing calcium oxide ($\\text{CaO}$) and touches the outer wall of the beaker. She notices the beaker becomes warm and a white suspension forms. Identify the type of reaction and the product formed.',
    options: [
      'Endothermic decomposition forming calcium carbonate',
      'Exothermic combination forming calcium hydroxide',
      'Displacement reaction forming hydrogen gas',
      'Double displacement forming calcium chloride',
    ],
    correctAnswer: 'Exothermic combination forming calcium hydroxide',
    explanation: '$\\text{CaO}(s) + \\text{H}_2\\text{O}(l) \\rightarrow \\text{Ca(OH)}_2(aq) + \\text{Heat}$. Two reactants combine into a single product with release of heat.',
  },
  {
    subjectCode: 'SST-10',
    chapterNumber: 1,
    format: 'COMPETENCY_BASED',
    difficulty: 'Medium',
    questionText: 'Why did the Napoleonic Code (Civil Code of 1804) initially win support in conquered European territories before later facing opposition?',
    options: [
      'It abolished feudal privileges and established equality before law, though later increased taxation and forced conscription caused resentment',
      'It restored absolute monarchy and feudal dues immediately',
      'It banned all trade guilds without improving transport',
      'It granted universal adult women suffrage immediately',
    ],
    correctAnswer: 'It abolished feudal privileges and established equality before law, though later increased taxation and forced conscription caused resentment',
    explanation: 'The Civil Code of 1804 removed birth privileges, secured property rights, and standardized weights and measures, yet heavier taxes, censorship, and forced army recruitment turned local populations against French rule.',
  },
  // Class 8 curated samples across Mathematics & Science
  {
    subjectCode: 'MATH-8',
    chapterNumber: 1,
    format: 'NUMERICAL',
    difficulty: 'Easy',
    questionText: 'Find the smallest natural number by which $72$ should be multiplied so that the product becomes a perfect cube.',
    options: [],
    correctAnswer: '3',
    acceptedAnswers: ['3'],
    explanation: '$72 = 2^3 \\times 3^2$. To complete the triplet for prime factor $3$, multiply by $3$: $72 \\times 3 = 216 = 6^3$.',
  },
  {
    subjectCode: 'MATH-8',
    chapterNumber: 1,
    format: 'TRUE_FALSE',
    difficulty: 'Easy',
    questionText: 'True or False: The square of any odd integer is always an odd integer.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    explanation: 'If $n = 2k + 1$, then $n^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1$, which is always odd.',
  },
  {
    subjectCode: 'SCI-8',
    chapterNumber: 1,
    format: 'MATCH_FOLLOWING',
    difficulty: 'Medium',
    questionText: 'Match the investigative science concept with its correct description:\n1. Hypothesis | 2. Observation | 3. Variable\nSelect the accurately matched sequence.',
    options: [
      '1-Proposed testable explanation, 2-Careful noticing using senses/tools, 3-Factor that can change in an experiment',
      '1-Final proven law, 2-Guess without testing, 3-Fixed constant unit',
      '1-Laboratory apparatus, 2-Mathematical proof, 3-Graph title',
      '1-Unrelated assumption, 2-Result summary, 3-Notebook page',
    ],
    correctAnswer: '1-Proposed testable explanation, 2-Careful noticing using senses/tools, 3-Factor that can change in an experiment',
    explanation: 'Scientific inquiry starts from careful observation, formulates a testable hypothesis, and tests controlled variables fairly.',
  },
  // Skill & Vocational Subjects (Kaushal Bodh / Art / PE / Kaushal Vikas / Electives)
  {
    subjectCode: 'KB-6',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    questionText: 'In the Kaushal Bodh "School Kitchen Garden" project, why is vermicompost added to garden soil?',
    options: [
      'It enriches soil with organic nutrients and improves water retention naturally',
      'It replaces sunlight completely for photosynthesis',
      'It sterilizes soil by killing all earthworms',
      'It makes the soil completely waterproof',
    ],
    correctAnswer: 'It enriches soil with organic nutrients and improves water retention naturally',
    explanation: 'Organic compost improves soil structure, aeration, microbial activity, and nutrient availability for healthy vegetable growth.',
  },
  {
    subjectCode: 'KB-6',
    chapterNumber: 4,
    format: 'MCQ',
    difficulty: 'Easy',
    questionText: 'In the "Animation and Games" project of Kaushal Bodh, what does a loop block allow your sprite to do?',
    options: [
      'Repeat a set of instructions automatically without rewriting them',
      'Shut down the computer monitor safely',
      'Print paper photographs automatically',
      'Delete all project costumes permanently',
    ],
    correctAnswer: 'Repeat a set of instructions automatically without rewriting them',
    explanation: 'Loops automate repeated actions such as walking steps or bouncing animations in block-based programming.',
  },
  {
    subjectCode: 'KB-7',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    questionText: 'When preparing a "Plant Nursery" under Kaushal Bodh, why is partial shade provided for delicate young seedlings?',
    options: [
      'To protect tender seedlings from intense afternoon heat and excessive moisture loss',
      'Because plants never require sunlight at any stage',
      'To prevent roots from growing downward',
      'To stop soil drainage completely',
    ],
    correctAnswer: 'To protect tender seedlings from intense afternoon heat and excessive moisture loss',
    explanation: 'Nursery shade nets moderate temperature and transpiration stress until saplings are hardy enough for transplanting.',
  },
  {
    subjectCode: 'KB-8',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Medium',
    questionText: 'In Kaushal Bodh Class 8, what distinguishes hydroponics from traditional agriculture?',
    options: [
      'Plants grow without soil using a balanced mineral nutrient water solution',
      'Crops are grown exclusively in dark underground caves',
      'Only plastic artificial plants are used',
      'Water is never needed in hydroponic trays',
    ],
    correctAnswer: 'Plants grow without soil using a balanced mineral nutrient water solution',
    explanation: 'Hydroponics delivers dissolved essential macro- and micronutrients directly to plant roots suspended in water or an inert medium.',
  },
  {
    subjectCode: 'KB-8',
    chapterNumber: 4,
    format: 'MCQ',
    difficulty: 'Medium',
    questionText: 'In the Class 8 Kaushal Bodh "Home Automation" project, why is a light-dependent resistor (LDR) sensor useful in outdoor corridor lighting?',
    options: [
      'It automatically switches lights ON at dusk and OFF at dawn to save electricity',
      'It increases electrical voltage indefinitely',
      'It replaces batteries inside every appliance',
      'It blocks Wi-Fi signals cleanly',
    ],
    correctAnswer: 'It automatically switches lights ON at dusk and OFF at dawn to save electricity',
    explanation: 'An LDR changes electrical resistance based on ambient light intensity, enabling automatic energy-efficient lighting control.',
  },
  {
    subjectCode: 'KV-9',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    questionText: 'Under CBSE Kaushal Vikas Employability Skills, which practice reflects effective active listening in a team workshop?',
    options: [
      'Maintaining eye contact, avoiding interruptions, and summarizing key points to confirm understanding',
      'Checking phone notifications while teammates explain safety steps',
      'Interrupting immediately before the speaker finishes',
      'Ignoring written task checklists',
    ],
    correctAnswer: 'Maintaining eye contact, avoiding interruptions, and summarizing key points to confirm understanding',
    explanation: 'Active listening reduces workplace errors and fosters respectful, clear collaboration.',
  },
  {
    subjectCode: 'IT-10',
    chapterNumber: 3,
    format: 'MCQ',
    difficulty: 'Medium',
    questionText: 'In CBSE Information Technology (402) Relational DBMS, which constraint uniquely identifies every row in a database table and cannot contain NULL values?',
    options: ['Foreign Key', 'Primary Key', 'Default Value', 'Alternate Label'],
    correctAnswer: 'Primary Key',
    explanation: 'A Primary Key uniquely identifies each record in a relational table and enforces uniqueness and NOT NULL integrity.',
  },
  {
    subjectCode: 'CA-10',
    chapterNumber: 1,
    format: 'MCQ',
    difficulty: 'Easy',
    questionText: 'In CBSE Computer Applications (165), what is the primary role of HTTPS compared to HTTP?',
    options: [
      'It encrypts data exchanged between browser and server using TLS/SSL for secure transmission',
      'It disables all HTML CSS stylesheets automatically',
      'It converts local files into audio streams',
      'It increases image pixel resolution automatically',
    ],
    correctAnswer: 'It encrypts data exchanged between browser and server using TLS/SSL for secure transmission',
    explanation: 'HTTPS adds cryptographic transport security (TLS/SSL) on top of HTTP to protect confidentiality and integrity.',
  },
  {
    subjectCode: 'AI-10',
    chapterNumber: 3,
    format: 'MCQ',
    difficulty: 'Medium',
    questionText: 'In CBSE Artificial Intelligence (417) Model Evaluation, why should a machine learning model NOT be evaluated solely on its training dataset?',
    options: [
      'It could memorize training examples (overfitting) and fail to generalize to unseen real-world data',
      'Training datasets never contain numeric labels',
      'Evaluation metrics cannot run on training splits',
      'Testing data deletes the neural network weights',
    ],
    correctAnswer: 'It could memorize training examples (overfitting) and fail to generalize to unseen real-world data',
    explanation: 'Evaluating on an unseen test split measures genuine generalization rather than memorization (overfitting).',
  },
];

async function main() {
  const pg = await startPgServer(5432);
  const prisma = new PrismaClient();

  try {
    console.log('[Seed Practice] Inserting curated NCERT 2026-27 & Official CBSE Class 10 PYQs...');

    const allSubjects = await prisma.subject.findMany({
      include: {
        class: true,
        chapters: {
          where: { syllabusStatus: 'CURRENT_2026_27' },
          include: { topics: { orderBy: { order: 'asc' }, take: 1 } },
        },
      },
    });

    const subjectByCode = new Map(allSubjects.map((s) => [s.code.toUpperCase(), s]));

    let pyqInserted = 0;
    let curatedInserted = 0;

    async function insertQuestionIfAbsent(item, isPyqFlag) {
      const subj = subjectByCode.get(item.subjectCode.toUpperCase());
      if (!subj) return false;
      const ch = subj.chapters.find((c) => c.chapterNumber === item.chapterNumber) || subj.chapters[0];
      if (!ch) return false;

      const existing = await prisma.question.findFirst({
        where: {
          chapterId: ch.id,
          questionText: item.questionText,
        },
      });
      if (existing) return false;

      const legacyType =
        item.format === 'TRUE_FALSE'
          ? 'TRUE_FALSE'
          : item.format === 'NUMERICAL'
          ? 'NUMERICAL'
          : 'MCQ';

      await prisma.question.create({
        data: {
          classId: subj.classId,
          subjectId: subj.id,
          chapterId: ch.id,
          topicId: ch.topics[0]?.id || null,
          academicSession: '2026-27',
          textbookEdition: subj.textbookEdition || 'NCERT 2026-27',
          type: legacyType,
          questionFormat: item.format,
          questionText: item.questionText,
          optionsJson: JSON.stringify(item.options || []),
          correctAnswer: item.correctAnswer,
          acceptedAnswersJson: item.acceptedAnswers ? JSON.stringify(item.acceptedAnswers) : null,
          markingRubric: item.markingRubric || null,
          explanation: item.explanation,
          difficulty: item.difficulty,
          source: isPyqFlag ? `CBSE Class 10 Board Exam Paper (${item.examYear})` : `NCERT ${subj.bookName || subj.name} 2026-27`,
          sourceReference: `${subj.name} Ch ${ch.chapterNumber}: ${ch.title}`,
          verificationStatus: isPyqFlag ? 'OFFICIAL_PYQ' : 'CURATED_NCERT',
          isPyq: isPyqFlag,
          examYear: item.examYear || null,
          setNumber: item.setNumber || null,
          mathVariant: item.mathVariant || null,
          courseVariant: item.courseVariant || null,
        },
      });
      return true;
    }

    for (const q of CLASS_10_OFFICIAL_PYQS) {
      if (await insertQuestionIfAbsent(q, true)) pyqInserted++;
    }

    for (const q of CURATED_QUESTIONS) {
      if (await insertQuestionIfAbsent(q, false)) curatedInserted++;
    }

    console.log(`[Seed Practice] Inserted ${pyqInserted} official CBSE Class 10 PYQs and ${curatedInserted} curated NCERT/Skill questions.`);
  } finally {
    await prisma.$disconnect();
    await new Promise((r) => pg.server.close(r));
    await pg.db.close();
  }
}

main().catch((err) => {
  console.error('[Seed Practice Error]', err);
  process.exit(1);
});
