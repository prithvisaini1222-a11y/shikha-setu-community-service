export type CareerAudienceMode = 'EXPLORATION' | 'PATHWAY';

export interface PathwayStage {
  stageLabel: string;
  title: string;
  description: string;
  routeKind: 'Suggested route' | 'Optional route' | 'Required for specific courses';
}

export interface EntranceRouteInfo {
  name: string;
  appliesTo: string;
  requirementType: 'Required for specific courses' | 'University / Programme dependent' | 'Optional / Alternative route';
  officialUrl: string;
  officialLabel: string;
}

export interface CareerItem {
  id: string;
  title: string;
  category: string;
  iconName: 'Cpu' | 'Stethoscope' | 'Code' | 'Briefcase' | 'Scale' | 'Palette' | 'Microscope' | 'Rocket';
  image: string;
  imageAlt: string;
  summary: string;
  whatProfessionalsDo: string[];
  skills: string[];
  interests: string[];
  subjectsThatHelp: string[];
  middleSchoolActivities: string[];
  class11And12Options: {
    label: string;
    note: string;
  }[];
  studyOptions: string[];
  shortCardPath: {
    step: string;
    tag: 'Suggested' | 'Optional' | 'Exam note';
  }[];
  fullRoadmap: PathwayStage[];
  entranceRoutes: EntranceRouteInfo[];
  careerOpportunities: string[];
  importantNote: string;
  officialSources: {
    label: string;
    url: string;
    note: string;
  }[];
}

export const CAREER_PATHWAYS: CareerItem[] = [
  {
    id: 'eng',
    title: 'Engineering',
    category: 'Design & Building Systems',
    iconName: 'Cpu',
    image: '/images/career/engineering.jpg',
    imageAlt: 'Indian engineers collaborating over blueprints and a robotics prototype in a sunlit workshop',
    summary:
      'Design and build things people use — from machines and buildings to electronics, robotics and transport.',
    whatProfessionalsDo: [
      'Solve practical everyday problems using science, maths, and careful testing.',
      'Design bridges, clean-water systems, solar panels, electric motors, or robotics.',
      'Work in teams to plan, test prototypes, and keep machines and structures safe.',
    ],
    skills: ['Mathematics', 'Problem Solving', 'Physics', 'Logical Thinking', 'Design'],
    interests: ['Building & Fixing Things', 'Machines & Robotics', 'How Things Work'],
    subjectsThatHelp: ['Mathematics', 'Science (Physics & Chemistry)', 'Kaushal Bodh / Maker Skills'],
    middleSchoolActivities: [
      'Build simple bridges, circuits, or cardboard/wood models using household tools.',
      'Observe how bicycles, ceiling fans, or water pumps work and repair simple parts safely.',
      'Explore CBSE Skill Modules like Robotics, Design Thinking, or Rockets & Satellites.',
    ],
    class11And12Options: [
      {
        label: 'Physics, Chemistry & Mathematics (PCM)',
        note: 'Required for most 4-year B.Tech / B.E. engineering degrees.',
      },
      {
        label: 'Class 10 + 3-Year Engineering Diploma (Polytechnic)',
        note: 'Hands-on technical pathway available even directly after Class 10.',
      },
    ],
    studyOptions: [
      '3-Year Polytechnic / Engineering Diploma (after Class 10 or Class 12)',
      'B.E. or B.Tech Degree (4 Years across Civil, Mechanical, Electrical, Computer, Electronics)',
      'B.Arch (5 Years for Architecture) or B.Voc Technical Programmes',
    ],
    shortCardPath: [
      { step: 'Build strong Maths & Science basics in Classes 9–10', tag: 'Suggested' },
      { step: 'Choose suitable subjects in Classes 11–12 (often PCM)', tag: 'Suggested' },
      { step: 'Explore Polytechnic Diploma, B.E. or B.Tech', tag: 'Optional' },
      { step: 'Pick a branch: Civil, Mechanical, Electrical or Computer', tag: 'Suggested' },
    ],
    fullRoadmap: [
      {
        stageLabel: 'Classes 9–10',
        title: 'Explore interests and build foundational skills',
        description:
          'Focus on understanding core concepts in Mathematics and Science. Try hands-on projects or CBSE Skill Modules.',
        routeKind: 'Suggested route',
      },
      {
        stageLabel: 'Classes 11–12',
        title: 'Choose subjects that fit your chosen programme',
        description:
          'Most engineering degree programmes require Physics, Chemistry, and Mathematics (PCM). Alternatively, Polytechnic diplomas start directly after Class 10.',
        routeKind: 'Required for specific courses',
      },
      {
        stageLabel: 'After Class 12',
        title: 'Explore Diploma, B.E., B.Tech or Architecture programmes',
        description:
          'Apply through JEE Main, state-level engineering entrances, or university-specific admissions depending on the institute.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'Future Career',
        title: 'Specialise and gain practical field experience',
        description:
          'Work as a Civil, Mechanical, Electrical, Robotics, Renewable Energy, or Aerospace Engineer through internships and real projects.',
        routeKind: 'Suggested route',
      },
    ],
    entranceRoutes: [
      {
        name: 'JEE Main',
        appliesTo: 'Many NITs, IIITs, centrally funded institutes, and B.E./B.Tech/B.Arch programmes.',
        requirementType: 'Required for specific courses',
        officialUrl: 'https://www.nta.gov.in/exams/jee/',
        officialLabel: 'NTA JEE Portal',
      },
      {
        name: 'JEE Advanced',
        appliesTo: 'Separate stage specifically for admission to IITs after qualifying JEE Main.',
        requirementType: 'Required for specific courses',
        officialUrl: 'https://www.nta.gov.in/exams/jee/',
        officialLabel: 'NTA JEE Information',
      },
      {
        name: 'State Polytechnic / State Engineering Entrances',
        appliesTo: 'State engineering colleges and 3-year Diploma programmes (eligibility varies by state).',
        requirementType: 'University / Programme dependent',
        officialUrl: 'https://cbseacademic.nic.in/skill-education.html',
        officialLabel: 'CBSE Skill & Technical Pathways',
      },
    ],
    careerOpportunities: [
      'Civil & Infrastructure Engineer',
      'Mechanical & Automotive Engineer',
      'Electrical & Renewable Energy Engineer',
      'Robotics & Mechatronics Engineer',
    ],
    importantNote:
      'JEE Main is used for relevant engineering, architecture and planning admissions, while JEE Advanced is a separate route for IIT admission. Diploma and university-specific admissions provide other valid pathways.',
    officialSources: [
      {
        label: 'NTA JEE Official Portal — Check current eligibility',
        url: 'https://www.nta.gov.in/exams/jee/',
        note: 'Official eligibility, syllabus, and exam updates for JEE Main.',
      },
      {
        label: 'CBSE Skill Education Portal',
        url: 'https://cbseacademic.nic.in/skill-education.html',
        note: 'Middle & secondary skill courses including Electronics & Design.',
      },
    ],
  },
  {
    id: 'med',
    title: 'Medicine & Healthcare',
    category: 'Healthcare & Life Sciences',
    iconName: 'Stethoscope',
    image: '/images/career/medicine.jpg',
    imageAlt: 'Indian woman doctor in white coat reviewing clinical charts alongside healthcare equipment',
    summary:
      'Help people stay healthy through medical treatment, healthcare, diagnosis and patient care.',
    whatProfessionalsDo: [
      'Examine patients, understand symptoms, and recommend safe treatments or medicines.',
      'Work in hospitals, clinics, diagnostic labs, or community public-health programmes.',
      'Support recovery through surgery, nursing, physiotherapy, pharmacy, or nutrition.',
    ],
    skills: ['Biology', 'Chemistry', 'Observation', 'Communication', 'Problem Solving'],
    interests: ['Helping People & Health', 'Biology & Human Body', 'Care & Wellness'],
    subjectsThatHelp: ['Science (Biology & Chemistry)', 'Physical Education & Health', 'English'],
    middleSchoolActivities: [
      'Learn basic first-aid steps and how nutrition, hygiene, and exercise protect health.',
      'Observe how plants, micro-organisms, and human organ systems work in Science class.',
      'Keep a small observation journal tracking pulse rate before and after exercise.',
    ],
    class11And12Options: [
      {
        label: 'Physics, Chemistry & Biology (PCB)',
        note: 'Required for MBBS, BDS, AYUSH, Pharmacy, and most nursing & allied health degrees.',
      },
      {
        label: 'Vocational Health Care / Science with Biology',
        note: 'Helpful for paramedical, lab technology, and allied community health diplomas.',
      },
    ],
    studyOptions: [
      'MBBS / BDS / AYUSH (BAMS, BHMS, BUMS) — Undergraduate Clinical Medical Programmes',
      'B.Sc. Nursing / GNM (General Nursing & Midwifery)',
      'B.Pharm (Pharmacy) / BPT (Physiotherapy) / Allied Health & Lab Technology',
    ],
    shortCardPath: [
      { step: 'Build strong Science & observation skills', tag: 'Suggested' },
      { step: 'Select suitable Science/Biology subjects in Classes 11–12', tag: 'Suggested' },
      { step: 'Explore MBBS/BDS (NEET-UG) or Nursing & Allied Health', tag: 'Exam note' },
      { step: 'Complete clinical training & specialisations', tag: 'Suggested' },
    ],
    fullRoadmap: [
      {
        stageLabel: 'Classes 9–10',
        title: 'Strengthen Science curiosity and clear communication',
        description:
          'Build comfort with Life Processes, Chemistry, and clear empathetic communication with people.',
        routeKind: 'Suggested route',
      },
      {
        stageLabel: 'Classes 11–12',
        title: 'Take Physics, Chemistry, and Biology (PCB) where needed',
        description:
          'Medical, dental, AYUSH, nursing, and pharmacy programmes commonly require PCB in Class 12.',
        routeKind: 'Required for specific courses',
      },
      {
        stageLabel: 'After Class 12',
        title: 'Choose Medical, Nursing, Pharmacy or Allied Health courses',
        description:
          'NEET-UG is required for applicable undergraduate medical programmes such as MBBS and BDS. Nursing, pharmacy, and allied healthcare courses follow their own institutional or state admission rules.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'Future Career',
        title: 'Clinical practice, specialisation, or community public health',
        description:
          'Work as a physician, dentist, nurse, pharmacist, physiotherapist, or medical lab specialist.',
        routeKind: 'Suggested route',
      },
    ],
    entranceRoutes: [
      {
        name: 'NEET-UG',
        appliesTo: 'Applicable undergraduate medical programmes such as MBBS, BDS, and AYUSH.',
        requirementType: 'Required for specific courses',
        officialUrl: 'https://www.nta.gov.in/exams/neet/',
        officialLabel: 'NTA NEET Portal',
      },
      {
        name: 'CUET-UG / State Nursing & Paramedical Admissions',
        appliesTo: 'B.Sc. Nursing, B.Pharm, Physiotherapy, and Allied Health programmes (rules vary by university/state).',
        requirementType: 'University / Programme dependent',
        officialUrl: 'https://www.nta.gov.in/exams/cuet/',
        officialLabel: 'NTA CUET Portal',
      },
    ],
    careerOpportunities: [
      'Doctor (Physician / Surgeon)',
      'Dentist (BDS) or AYUSH Practitioner',
      'Registered Nurse & Midwife',
      'Pharmacist, Physiotherapist or Diagnostic Lab Specialist',
    ],
    importantNote:
      'NEET-UG is required for applicable undergraduate medical programmes such as MBBS and BDS. Do not assume every healthcare profession follows the same NEET admission route — always verify specific university criteria.',
    officialSources: [
      {
        label: 'NTA NEET-UG Official Portal — Check current eligibility',
        url: 'https://www.nta.gov.in/exams/neet/',
        note: 'Official eligibility and information bulletin for medical admissions.',
      },
      {
        label: 'NTA CUET-UG Official Portal — Check current eligibility',
        url: 'https://www.nta.gov.in/exams/cuet/',
        note: 'For participating university science, pharmacy & nursing degrees.',
      },
    ],
  },
  {
    id: 'tech',
    title: 'Technology',
    category: 'Software & Digital Systems',
    iconName: 'Code',
    image: '/images/career/technology.jpg',
    imageAlt: 'Indian software developers collaborating at a bright wooden desk with laptops and clean workspace',
    summary:
      'Create software, apps and digital solutions. Explore artificial intelligence, cybersecurity, data and computer systems.',
    whatProfessionalsDo: [
      'Write clean code to build mobile apps, learning tools, websites, and helpful digital services.',
      'Organise data safely and build artificial intelligence tools that understand language or patterns.',
      'Protect school, hospital, and banking networks from online threats and cyber attacks.',
    ],
    skills: ['Logical Thinking', 'Mathematics', 'Programming', 'Creativity', 'Problem Solving'],
    interests: ['Coding & Puzzles', 'Building Apps & Websites', 'AI & Digital Safety'],
    subjectsThatHelp: ['Mathematics', 'Information Technology (402)', 'Artificial Intelligence (417) / Computer Applications (165)'],
    middleSchoolActivities: [
      'Create simple animations, quizzes, or web pages using block coding or HTML/CSS.',
      'Practice step-by-step puzzle solving and logical thinking games.',
      'Learn how strong passwords, privacy settings, and safe browsing protect digital users.',
    ],
    class11And12Options: [
      {
        label: 'Science with Mathematics (PCM) or Computer Science',
        note: 'Required by most B.Tech Computer Science & Engineering colleges.',
      },
      {
        label: 'Commerce or Humanities + Computer / IT / Applied Maths',
        note: 'Accepted by many universities for BCA, B.Sc. IT, Data Analytics, or Web Design courses.',
      },
    ],
    studyOptions: [
      'BCA (Bachelor of Computer Applications) or B.Sc. Computer Science / Data Science',
      'B.Tech / B.E. in Computer Science, Information Technology, or AI',
      'Polytechnic Diploma in Computer Engineering / Vocational IT & Software Certifications',
    ],
    shortCardPath: [
      { step: 'Explore coding, logic & safe digital habits', tag: 'Suggested' },
      { step: 'Build strong Maths & school IT/Computer basics', tag: 'Suggested' },
      { step: 'Consider B.Tech, BCA, B.Sc. CS, IT or Diploma', tag: 'Optional' },
      { step: 'Build real projects & choose a tech specialisation', tag: 'Suggested' },
    ],
    fullRoadmap: [
      {
        stageLabel: 'Classes 9–10',
        title: 'Explore coding and digital literacy',
        description:
          'Try CBSE subjects like Information Technology (402), Computer Applications (165), or Artificial Intelligence (417) alongside Maths.',
        routeKind: 'Suggested route',
      },
      {
        stageLabel: 'Classes 11–12',
        title: 'Match school subjects to your target tech degree',
        description:
          'B.Tech CS usually requires PCM, while several BCA and B.Sc. IT programmes accept Mathematics, Informatics Practices, or other combinations depending on university rules.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'After Class 12',
        title: 'Choose B.Tech, BCA, B.Sc. CS/IT or Diploma',
        description:
          'Admission routes vary: CUET-UG, state tests, university entrances, or JEE Main for relevant B.Tech institutes. JEE is NOT compulsory for every software or technology career.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'Future Career',
        title: 'Build practical projects and specialise',
        description:
          'Grow into Software Development, Web & Mobile Apps, Cybersecurity, Data Science, or Cloud Support.',
        routeKind: 'Suggested route',
      },
    ],
    entranceRoutes: [
      {
        name: 'CUET-UG / University Entrances',
        appliesTo: 'Many BCA, B.Sc. Computer Science, IT, and integrated digital technology degrees.',
        requirementType: 'University / Programme dependent',
        officialUrl: 'https://www.nta.gov.in/exams/cuet/',
        officialLabel: 'NTA CUET Portal',
      },
      {
        name: 'JEE Main (only for specific B.Tech institutes)',
        appliesTo: 'Required by NITs/IIITs and participating B.Tech engineering colleges, not all software careers.',
        requirementType: 'Optional / Alternative route',
        officialUrl: 'https://www.nta.gov.in/exams/jee/',
        officialLabel: 'NTA JEE Information',
      },
    ],
    careerOpportunities: [
      'Software & Mobile App Developer',
      'Cybersecurity Analyst',
      'Data Analyst / AI Engineer',
      'Cloud & Network Administrator',
    ],
    importantNote:
      'JEE is NOT compulsory for every technology or software career. Admission requirements depend entirely on whether you choose B.Tech, BCA, B.Sc. Computer Science, IT, or a practical diploma.',
    officialSources: [
      {
        label: 'NTA CUET-UG Official Portal — Check current eligibility',
        url: 'https://www.nta.gov.in/exams/cuet/',
        note: 'Programme-wise subject requirements vary by participating university.',
      },
      {
        label: 'CBSE Skill Education (IT 402 & AI 417)',
        url: 'https://cbseacademic.nic.in/skill-education.html',
        note: 'Official school skill curricula for Information Technology & AI.',
      },
    ],
  },
  {
    id: 'com',
    title: 'Commerce & Business',
    category: 'Finance, Accounting & Management',
    iconName: 'Briefcase',
    image: '/images/career/commerce.jpg',
    imageAlt: 'Indian finance and business team reviewing ledgers, charts, and planning notebooks at a table',
    summary:
      'Understand money, businesses and markets. Explore accounting, finance, management and entrepreneurship.',
    whatProfessionalsDo: [
      'Track income, expenses, budgets, and taxes accurately for organisations and families.',
      'Help businesses decide fair prices, manage operations, and serve customers responsibly.',
      'Support banking, auditing, financial planning, and sustainable economic growth.',
    ],
    skills: ['Mathematics', 'Communication', 'Economics', 'Analytical Thinking', 'Business Understanding'],
    interests: ['Money & Budgeting', 'Organising Teams', 'How Businesses Work'],
    subjectsThatHelp: ['Mathematics', 'Social Science (Economics)', 'English', 'Financial Literacy'],
    middleSchoolActivities: [
      'Plan a simple budget for a school picnic, classroom event, or home grocery list.',
      'Learn how savings accounts, simple interest, and safe digital payments (UPI) work.',
      'Explore CBSE Financial Literacy (904) middle-school concepts.',
    ],
    class11And12Options: [
      {
        label: 'Commerce (Accountancy, Business Studies, Economics, Maths/Applied Maths)',
        note: 'Direct preparation for B.Com, Chartered Accountancy, and Finance programmes.',
      },
      {
        label: 'Humanities or Science + Economics / Mathematics',
        note: 'Many BBA, Economics, and Management universities welcome applicants from multiple streams.',
      },
    ],
    studyOptions: [
      'B.Com (General / Honours), BBA, or B.A./B.Sc. Economics',
      'Professional Qualifications: CA (Chartered Accountant), CMA (Cost Accountant), CS (Company Secretary)',
      'Banking, Retail Operations & Financial Markets Diplomas',
    ],
    shortCardPath: [
      { step: 'Explore saving, budgeting & everyday Economics', tag: 'Suggested' },
      { step: 'Choose Commerce or suitable subjects in Classes 11–12', tag: 'Suggested' },
      { step: 'Consider B.Com, BBA, Economics or Finance degrees', tag: 'Optional' },
      { step: 'Explore CA, CMA, CS or MBA where interested', tag: 'Optional' },
    ],
    fullRoadmap: [
      {
        stageLabel: 'Classes 9–10',
        title: 'Build numeracy, clarity, and economic awareness',
        description:
          'Pay attention to percentages, data interpretation in Maths, and Economics topics in Social Science.',
        routeKind: 'Suggested route',
      },
      {
        stageLabel: 'Classes 11–12',
        title: 'Explore Commerce, Economics, and Mathematics',
        description:
          'Accountancy, Business Studies, and Economics build strong basics, though BBA and Management courses are open to students from other streams too.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'After Class 12',
        title: 'Pursue B.Com, BBA, Economics or professional finance exams',
        description:
          'Consider CUET-UG / university entrances for degrees, or register for CA/CMA/CS foundation tracks if aiming for statutory accounting/corporate governance.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'Future Career',
        title: 'Specialise in Finance, Auditing, Banking or Management',
        description:
          'Work as an Accountant, Financial Analyst, Bank Officer, Business Operations Lead, or Tax Advisor.',
        routeKind: 'Suggested route',
      },
    ],
    entranceRoutes: [
      {
        name: 'CUET-UG / University Management Entrances',
        appliesTo: 'B.Com (Hons), BBA, BMS, and B.A. Economics admissions across central & state universities.',
        requirementType: 'University / Programme dependent',
        officialUrl: 'https://www.nta.gov.in/exams/cuet/',
        officialLabel: 'NTA CUET Portal',
      },
      {
        name: 'CA / CMA / CS Foundation Stages',
        appliesTo: 'Optional professional certifications after Class 12 (conducted by ICAI, ICMAI, and ICSI).',
        requirementType: 'Optional / Alternative route',
        officialUrl: 'https://cbseacademic.nic.in/skill-education.html',
        officialLabel: 'CBSE Financial & Retail Skills',
      },
    ],
    careerOpportunities: [
      'Chartered Accountant (CA) or Auditor',
      'Financial & Investment Analyst',
      'Business Manager or Banking Officer',
      'Economist & Policy Analyst',
    ],
    importantNote:
      'There is no single mandatory stream or qualification for every business career — many management and finance leaders come from Commerce, Economics, Mathematics, or even Technology backgrounds.',
    officialSources: [
      {
        label: 'NTA CUET-UG Official Portal — Check current eligibility',
        url: 'https://www.nta.gov.in/exams/cuet/',
        note: 'Verify subject mapping requirements for B.Com, BBA & Economics.',
      },
      {
        label: 'CBSE Skill Education (Financial Markets & Banking)',
        url: 'https://cbseacademic.nic.in/skill-education.html',
        note: 'Explore secondary skill options in Finance, Banking & Marketing.',
      },
    ],
  },
  {
    id: 'law',
    title: 'Law & Public Service',
    category: 'Legal Studies & Civic Justice',
    iconName: 'Scale',
    image: '/images/career/law.jpg',
    imageAlt: 'Law books, study notebook, and fountain pen on a sunlit wooden desk in a legal study',
    summary:
      'Understand rules, rights and fairness. Help citizens solve disputes, draft agreements and serve public institutions.',
    whatProfessionalsDo: [
      'Explain constitutional rights, laws, and contracts clearly to citizens and organisations.',
      'Research legal cases, write logical arguments, and represent people fairly in courts or mediation.',
      'Work in public policy, civil services, environmental protection, and corporate compliance.',
    ],
    skills: ['Reading & Comprehension', 'Logical Reasoning', 'Public Speaking', 'Writing', 'Empathy'],
    interests: ['Fairness & Justice', 'Reading & Debating', 'Civics & Society'],
    subjectsThatHelp: ['Social Science (Civics & History)', 'English / Hindi', 'General Awareness'],
    middleSchoolActivities: [
      'Participate in school debates, Model Parliament, or reading clubs.',
      'Read about Fundamental Rights and Duties in the Indian Constitution.',
      'Practice listening to both sides of a school topic and summarising points clearly.',
    ],
    class11And12Options: [
      {
        label: 'Any Stream (Humanities, Commerce, or Science)',
        note: 'Law programmes in India accept students from ANY Class 12 stream.',
      },
      {
        label: 'Legal Studies / Political Science / Economics (Optional helpful electives)',
        note: 'Great preparation for reading comprehension and constitutional understanding.',
      },
    ],
    studyOptions: [
      '5-Year Integrated Law Degrees after Class 12: B.A. LL.B, B.B.A. LL.B, or B.Com. LL.B',
      '3-Year LL.B Degree (completed after any bachelor’s degree in Arts, Commerce, or Science)',
      'Public Policy, Governance, or Civil Services preparation after graduation',
    ],
    shortCardPath: [
      { step: 'Build strong reading, Civics & debate habits', tag: 'Suggested' },
      { step: 'Complete Class 12 in ANY stream of your choice', tag: 'Suggested' },
      { step: 'Explore 5-year Integrated LL.B (CLAT/CUET/State) or 3-year LL.B', tag: 'Optional' },
      { step: 'Specialise in Litigation, Public Policy or Legal Aid', tag: 'Suggested' },
    ],
    fullRoadmap: [
      {
        stageLabel: 'Classes 9–10',
        title: 'Develop clear reading, speaking, and civic understanding',
        description:
          'Focus on Democratic Politics (Civics), comprehension skills, and writing structured arguments.',
        routeKind: 'Suggested route',
      },
      {
        stageLabel: 'Classes 11–12',
        title: 'Choose ANY stream you enjoy',
        description:
          'Unlike certain engineering or medical tracks, Law welcomes students equally from Humanities, Commerce, and Science.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'After Class 12',
        title: 'Consider 5-Year Integrated Law or Graduation + 3-Year LL.B',
        description:
          'Students can enter via CLAT / AILET / CUET-UG / State Law CETs right after Class 12, or pursue law after completing any 3-year bachelor’s degree.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'Future Career',
        title: 'Practise Law, Advocacy, Judicial or Public Service',
        description:
          'Work as an Advocate, Legal Advisor, Mediator, Policy Researcher, or prepare for Civil/Judicial Services.',
        routeKind: 'Suggested route',
      },
    ],
    entranceRoutes: [
      {
        name: 'CUET-UG / State Law Entrances',
        appliesTo: 'Central & state universities offering B.A. LL.B / B.B.A. LL.B or graduation leading to 3-year LL.B.',
        requirementType: 'University / Programme dependent',
        officialUrl: 'https://www.nta.gov.in/exams/cuet/',
        officialLabel: 'NTA CUET Portal',
      },
      {
        name: 'National & University Law Entrance Tests (e.g., CLAT)',
        appliesTo: 'National Law Universities (NLUs) and participating law schools (check current NLU rules).',
        requirementType: 'Required for specific courses',
        officialUrl: 'https://www.nta.gov.in/exams/cuet/',
        officialLabel: 'University Admission Guidance',
      },
    ],
    careerOpportunities: [
      'Advocate & Courtroom Litigator',
      'Legal Aid & Human Rights Counsel',
      'Corporate / Technology Law Advisor',
      'Public Policy Analyst & Civil Servant',
    ],
    importantNote:
      'You do not have to choose Humanities to study Law — Science and Commerce students are equally eligible. Multiple routes exist including 5-year law after Class 12 and 3-year law after graduation.',
    officialSources: [
      {
        label: 'NTA CUET-UG Official Portal — Check current eligibility',
        url: 'https://www.nta.gov.in/exams/cuet/',
        note: 'Participating central & state universities offering B.A. LL.B & Social Sciences.',
      },
    ],
  },
  {
    id: 'des',
    title: 'Design & Creative Arts',
    category: 'Visual & Product Design',
    iconName: 'Palette',
    image: '/images/career/design.jpg',
    imageAlt: 'Indian designer sketching concepts and colour palettes on a wooden studio desk',
    summary:
      'Combine imagination and practical thinking to create posters, websites, everyday products, textiles and spaces.',
    whatProfessionalsDo: [
      'Observe how people interact with books, apps, classrooms, or everyday tools to make them easier and joyful to use.',
      'Create illustrations, packaging, educational visuals, textile patterns, and clean digital interfaces.',
      'Build models and test prototypes before producing finished objects or digital experiences.',
    ],
    skills: ['Creativity', 'Visual Observation', 'Sketching', 'Empathy for Users', 'Digital Design'],
    interests: ['Art & Drawing', 'Crafting & Colours', 'Making Easy-to-Use Apps'],
    subjectsThatHelp: ['Art Education (Kriti)', 'Kaushal Bodh', 'English', 'Mathematics (Geometry)'],
    middleSchoolActivities: [
      'Keep a sketchbook of everyday objects, nature shapes, and poster layouts.',
      'Explore traditional Indian crafts like pottery, block printing, and clay work in Art Education.',
      'Redesign your school timetable or notebook cover so it is cleaner and easier to read.',
    ],
    class11And12Options: [
      {
        label: 'Any Stream (Art, Humanities, Commerce, or Science)',
        note: 'Most Graphic, UI/UX, Fashion, and Communication Design programmes accept ANY Class 12 stream.',
      },
      {
        label: 'Science (PCM) — Needed mainly for B.Arch / specific Industrial B.Des tracks',
        note: 'Check individual institute eligibility if interested in Architecture or engineering-linked product design.',
      },
    ],
    studyOptions: [
      'B.Des (Bachelor of Design) in Product, Communication, Textile, or UI/UX Design',
      'B.F.A. (Bachelor of Fine Arts) or B.Voc in Handicrafts, Animation & Multimedia',
      'Certificate & Diploma programmes in Graphic Design and User Experience (UX)',
    ],
    shortCardPath: [
      { step: 'Sketch, craft & notice how everyday objects work', tag: 'Suggested' },
      { step: 'Build a small creative portfolio across Classes 9–12', tag: 'Suggested' },
      { step: 'Choose B.Des, B.F.A., B.Voc or Diploma after Class 12', tag: 'Optional' },
      { step: 'Specialise in UI/UX, Product, Animation or Textile Design', tag: 'Suggested' },
    ],
    fullRoadmap: [
      {
        stageLabel: 'Classes 9–10',
        title: 'Practice drawing, visual curiosity, and craft projects',
        description:
          'Save your best sketches, posters, crafts, and digital layouts as an early creative portfolio.',
        routeKind: 'Suggested route',
      },
      {
        stageLabel: 'Classes 11–12',
        title: 'Select any stream (check PCM only if aiming for Architecture/certain B.Des)',
        description:
          'Most design institutes look for creative observation and portfolio skills regardless of stream.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'After Class 12',
        title: 'Explore B.Des, Fine Arts, or Design Diplomas',
        description:
          'National design institutes use exams like UCEED / NID DAT, while many universities use CUET-UG or portfolio reviews.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'Future Career',
        title: 'Specialise in Digital Product, Craft, Media or Architecture',
        description:
          'Work as a UI/UX Designer, Illustrator, Industrial Product Designer, Animator, or Sustainable Craft Entrepreneur.',
        routeKind: 'Suggested route',
      },
    ],
    entranceRoutes: [
      {
        name: 'CUET-UG (Fine Arts / Design Programmes)',
        appliesTo: 'Central & state universities offering B.F.A., B.Voc Multi-Media, and Visual Arts degrees.',
        requirementType: 'University / Programme dependent',
        officialUrl: 'https://www.nta.gov.in/exams/cuet/',
        officialLabel: 'NTA CUET Portal',
      },
      {
        name: 'CBSE Design Thinking & Handicraft Skill Modules',
        appliesTo: 'Early school exploration in Design Thinking (903 / 422) and Multi-Media (415).',
        requirementType: 'Optional / Alternative route',
        officialUrl: 'https://cbseacademic.nic.in/skill-education.html',
        officialLabel: 'CBSE Skill Education Portal',
      },
    ],
    careerOpportunities: [
      'UI / UX (App & Web) Designer',
      'Graphic & Educational Book Illustrator',
      'Industrial & Sustainable Product Designer',
      'Textile, Fashion & Craft Innovator',
    ],
    importantNote:
      'Design careers blend creativity with real problem-solving for users. Check individual design college eligibility early only if you specifically plan for Architecture or IIT-linked B.Des programmes.',
    officialSources: [
      {
        label: 'CBSE Skill Education (Design Thinking & Multi-Media)',
        url: 'https://cbseacademic.nic.in/skill-education.html',
        note: 'Explore Design Thinking & Innovation and Traditional Crafts curricula.',
      },
      {
        label: 'NTA CUET-UG Official Portal — Check current eligibility',
        url: 'https://www.nta.gov.in/exams/cuet/',
        note: 'Check university subject mapping for Fine Arts and B.Voc Design.',
      },
    ],
  },
  {
    id: 'res',
    title: 'Pure Sciences & Research',
    category: 'Discovery, Nature & Laboratories',
    iconName: 'Microscope',
    image: '/images/career/research.jpg',
    imageAlt: 'Indian scientist observing samples with a microscope and glass flasks in a bright lab',
    summary:
      'Ask deep questions about nature, atoms, space, plants and climate through experiments and scientific discovery.',
    whatProfessionalsDo: [
      'Design careful experiments in physics, chemistry, biology, environmental science, or astronomy.',
      'Study climate patterns, sustainable farming, clean water chemistry, or new medicines.',
      'Publish findings, teach at universities, and advise government science missions (such as ISRO or CSIR labs).',
    ],
    skills: ['Curiosity', 'Observation', 'Scientific Method', 'Data Analysis', 'Patience'],
    interests: ['Experiments & Nature', 'Space & Physics', 'Environment & Agriculture'],
    subjectsThatHelp: ['Science', 'Mathematics', 'Geography / Environmental Studies', 'English'],
    middleSchoolActivities: [
      'Test simple hypotheses at home safely (seed germination, water filtration, magnet fields).',
      'Notice local plants, birds, soil types, and weather patterns for a Biodiversity Register.',
      'Ask "why" and record measurements carefully rather than guessing answers.',
    ],
    class11And12Options: [
      {
        label: 'Science Stream (PCM, PCB, or PCMB)',
        note: 'Pick combinations matching your interest — Physics/Maths for Astronomy & Physics, or Biology/Chemistry for Ecology, Biotech & Agriculture.',
      },
    ],
    studyOptions: [
      'B.Sc. / B.Sc. (Hons) in Physics, Chemistry, Mathematics, Biology, Environmental Science, or Agriculture',
      '5-Year Integrated BS-MS Programmes at research institutes (IISERs, NISER, Central Universities)',
      'Postgraduate M.Sc. and Ph.D. research fellowships',
    ],
    shortCardPath: [
      { step: 'Stay curious with school experiments & observations', tag: 'Suggested' },
      { step: 'Choose relevant Science subjects in Classes 11–12', tag: 'Suggested' },
      { step: 'Explore B.Sc. (Hons), BS-MS or Agricultural Sciences', tag: 'Optional' },
      { step: 'Advance to M.Sc., Research Labs or Teaching', tag: 'Suggested' },
    ],
    fullRoadmap: [
      {
        stageLabel: 'Classes 9–10',
        title: 'Master the habit of questioning and observing',
        description:
          'Understand why scientific rules work, not just formulas. Join science exhibitions or eco-clubs.',
        routeKind: 'Suggested route',
      },
      {
        stageLabel: 'Classes 11–12',
        title: 'Take Science subjects aligned with your focus area',
        description:
          'Combine Maths and Physics for physical sciences, or Biology and Chemistry for life sciences, biotechnology, and sustainable agriculture.',
        routeKind: 'Required for specific courses',
      },
      {
        stageLabel: 'After Class 12',
        title: 'Explore B.Sc. Honours, Agriculture, or Integrated BS-MS',
        description:
          'Admissions are offered via CUET-UG for central universities, as well as IISER Aptitude Test (IAT) or NEST for dedicated research institutes.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'Future Career',
        title: 'Work in Research Institutes, Space, Climate or Education',
        description:
          'Contribute as a Scientist, Climate Researcher, Biotechnologist, Soil Scientist, or Professor.',
        routeKind: 'Suggested route',
      },
    ],
    entranceRoutes: [
      {
        name: 'CUET-UG (Central Universities Science & Agriculture)',
        appliesTo: 'B.Sc. (Hons) in Physics, Chemistry, Botany, Zoology, Environmental Studies & Agriculture.',
        requirementType: 'University / Programme dependent',
        officialUrl: 'https://www.nta.gov.in/exams/cuet/',
        officialLabel: 'NTA CUET Portal',
      },
      {
        name: 'Research Institute Aptitude Tests (e.g., IISER IAT / NEST)',
        appliesTo: 'Integrated 5-year BS-MS science research programmes (optional specialised route).',
        requirementType: 'Optional / Alternative route',
        officialUrl: 'https://www.nta.gov.in/exams/cuet/',
        officialLabel: 'Science Degree Information',
      },
    ],
    careerOpportunities: [
      'Physicist, Chemist or Space Researcher',
      'Environmental & Climate Scientist',
      'Biotechnologist or Microbiologist',
      'Agricultural Scientist & Educator',
    ],
    importantNote:
      'Pure science careers do not require a single exam — B.Sc. (Hons) via CUET-UG and state universities is just as valuable as specialised research institute admissions.',
    officialSources: [
      {
        label: 'NTA CUET-UG Official Portal — Check current eligibility',
        url: 'https://www.nta.gov.in/exams/cuet/',
        note: 'Verify domain subject tests for B.Sc. and Agricultural Science programmes.',
      },
      {
        label: 'CBSE Skill Education (Biotech & Agriculture)',
        url: 'https://cbseacademic.nic.in/skill-education.html',
        note: 'School-level modules in Science Foundations (421) and Agriculture (408).',
      },
    ],
  },
  {
    id: 'ent',
    title: 'Entrepreneurship & Social Ventures',
    category: 'Innovation & Community Leadership',
    iconName: 'Rocket',
    image: '/images/career/entrepreneurship.jpg',
    imageAlt: 'Young Indian founders collaborating around product samples and notebooks in a sunlit workspace',
    summary:
      'Spot real community needs, start small practical projects, build teams and create useful products or social enterprises.',
    whatProfessionalsDo: [
      'Listen to neighbours, farmers, students, or small businesses to spot problems worth solving.',
      'Test a small sample solution first, gather honest feedback, and improve step by step.',
      'Manage budgets, guide teams fairly, and grow ethical businesses or community initiatives.',
    ],
    skills: ['Communication', 'Teamwork', 'Financial Basics', 'Resilience', 'Problem Solving'],
    interests: ['Leading Projects', 'Solving Community Needs', 'Working with People'],
    subjectsThatHelp: ['Kaushal Bodh / Kaushal Vikas', 'Mathematics', 'Social Science', 'English'],
    middleSchoolActivities: [
      'Organise a small school craft stall, book-swap club, or eco-recycling project with friends.',
      'Learn to track cost, selling price, and honest customer feedback.',
      'Explore Entrepreneurship Mindset and Communication sections in Kaushal Bodh / Kaushal Vikas.',
    ],
    class11And12Options: [
      {
        label: 'Any Stream (Commerce, Science, Humanities, or Vocational)',
        note: 'Entrepreneurs emerge from every discipline — what matters is understanding people, value, and execution.',
      },
    ],
    studyOptions: [
      'Any Undergraduate Degree (BBA, B.Com, B.Tech, B.Des, B.A. Social Work / Economics, or B.Voc)',
      'College Incubation Cells, Skill India & Entrepreneurship Development Workshops',
      'Hands-on Apprenticeships and Community Enterprise Projects',
    ],
    shortCardPath: [
      { step: 'Practice small school/community problem-solving projects', tag: 'Suggested' },
      { step: 'Finish Class 12 in ANY field that excites you', tag: 'Suggested' },
      { step: 'Combine practical skills with college or vocational study', tag: 'Optional' },
      { step: 'Start a venture, social enterprise or join an incubator', tag: 'Optional' },
    ],
    fullRoadmap: [
      {
        stageLabel: 'Classes 9–10',
        title: 'Observe real problems and practice teamwork',
        description:
          'Take part in Kaushal Vikas, school clubs, or local craft/digital projects to learn communication and planning.',
        routeKind: 'Suggested route',
      },
      {
        stageLabel: 'Classes 11–12',
        title: 'Learn how products, money, and people work together',
        description:
          'Every stream works cleanly here. Pairing domain skills (technology, design, agriculture, or commerce) with financial literacy is especially useful.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'After Class 12',
        title: 'Build domain expertise and join campus/community incubators',
        description:
          'There is NO single compulsory entrance exam to become an entrepreneur. Study any degree or diploma that deepens your craft.',
        routeKind: 'Optional route',
      },
      {
        stageLabel: 'Future Career',
        title: 'Launch a sustainable venture or lead social impact initiatives',
        description:
          'Build clean-tech startups, rural craft cooperatives, ed-tech projects, or community organisations.',
        routeKind: 'Suggested route',
      },
    ],
    entranceRoutes: [
      {
        name: 'No Single Compulsory Exam (Domain-Based Admissions)',
        appliesTo: 'Choose admissions only according to the underlying undergraduate degree you wish to study (BBA, B.Tech, B.Des, B.A., etc.).',
        requirementType: 'Optional / Alternative route',
        officialUrl: 'https://cbseacademic.nic.in/skill-education.html',
        officialLabel: 'CBSE Employability & Skill Modules',
      },
      {
        name: 'CUET-UG (For BBA / Economics / Humanities / Vocational Degrees)',
        appliesTo: 'Helpful if applying to central or state university undergraduate programmes.',
        requirementType: 'University / Programme dependent',
        officialUrl: 'https://www.nta.gov.in/exams/cuet/',
        officialLabel: 'NTA CUET Portal',
      },
    ],
    careerOpportunities: [
      'Small Business or Startup Founder',
      'Social Enterprise & NGO Programme Lead',
      'Agri-Tech or Sustainable Craft Entrepreneur',
      'Product & Community Operations Manager',
    ],
    importantNote:
      'No entrance exam guarantees business success — steady ethics, financial understanding, real problem-solving, and domain skill matter most.',
    officialSources: [
      {
        label: 'CBSE Skill Education (Employability & Entrepreneurship)',
        url: 'https://cbseacademic.nic.in/skill-education.html',
        note: 'Official CBSE secondary modules covering Employability & Entrepreneurship Mindset.',
      },
      {
        label: 'NTA CUET-UG Official Portal — Check current eligibility',
        url: 'https://www.nta.gov.in/exams/cuet/',
        note: 'For undergraduate degrees in Business, Social Work, and Humanities.',
      },
    ],
  },
];

export const INTEREST_DISCOVERY_PROMPTS = [
  {
    id: 'int-build',
    label: 'I enjoy fixing gadgets, building models, or understanding machines',
    matches: ['eng', 'tech'],
  },
  {
    id: 'int-health',
    label: 'I want to care for people, learn about the body, and support community health',
    matches: ['med', 'res'],
  },
  {
    id: 'int-code',
    label: 'I like logical puzzles, computers, websites, or teaching technology cleanly',
    matches: ['tech', 'eng'],
  },
  {
    id: 'int-money',
    label: 'I like budgeting, analysing numbers, or understanding markets and leadership',
    matches: ['com', 'ent'],
  },
  {
    id: 'int-justice',
    label: 'I enjoy reading, debating fairness, rules, and solving public problems',
    matches: ['law', 'ent'],
  },
  {
    id: 'int-art',
    label: 'I love sketching, colours, storytelling, and making products user-friendly',
    matches: ['des', 'tech'],
  },
  {
    id: 'int-nature',
    label: 'I am curious about nature, space, agriculture, or lab experiments',
    matches: ['res', 'med'],
  },
];
