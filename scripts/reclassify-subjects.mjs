import { PrismaClient } from '@prisma/client';
import { startPgServer } from './pg-server.mjs';

const OFFICIAL_SKILL_CONFIG = {
  6: {
    reclassifyFrom: 'COMP-6',
    reclassifyTo: {
      code: 'KB-6',
      name: 'Kaushal Bodh — Vocational Education',
      bookName: 'Kaushal Bodh (NCERT Class VI)',
      subjectGroup: 'SKILL_VOCATIONAL',
      isMandatory: true,
      isOptional: false,
      order: 7,
      description: 'Mandatory NCF-SE 2023 / NCERT 2026–27 activity-based vocational projects across Life Forms, Machines & Materials, and Human Services.',
      chapters: [
        { num: 1, title: 'School Kitchen Garden', theme: 'Work with Life Forms', desc: 'Soil preparation, composting, seed sowing, watering, and growing vegetables sustainably.' },
        { num: 2, title: 'Biodiversity Register', theme: 'Work with Life Forms', desc: 'Observing, documenting, and classifying local plants, insects, birds, and biodiversity.' },
        { num: 3, title: 'Maker Skills', theme: 'Work with Machines and Materials', desc: 'Designing and building functional everyday models using simple tools and recycled materials.' },
        { num: 4, title: 'Animation and Games', theme: 'Work with Machines and Materials', desc: 'Algorithmic thinking, storytelling logic, and creating simple block-coded animations and games.' },
        { num: 5, title: 'School Museum', theme: 'Work in Human Services', desc: 'Collecting, cataloguing, labelling, and curating historical and local cultural artefacts.' },
        { num: 6, title: 'Cooking Without Fire', theme: 'Work in Human Services', desc: 'Preparing nutritious no-fire recipes while practising food hygiene and kitchen safety.' },
      ],
    },
    additional: [
      {
        code: 'ART-6',
        name: 'Art Education',
        bookName: 'Kriti — Textbook of Arts (Class VI)',
        subjectGroup: 'SKILL_VOCATIONAL',
        isMandatory: true,
        isOptional: false,
        order: 8,
        description: 'NCERT Kriti curriculum integrating Visual Arts, Music, Dance, and Theatre with Indian cultural heritage.',
        chapters: [
          { num: 1, title: 'Objects and Still Life Drawing', theme: 'Visual Arts', desc: 'Observational drawing, lines, shapes, shading, and colour harmony.' },
          { num: 2, title: 'Folk Crafts and Clay Modelling', theme: 'Visual Arts', desc: 'Hands-on exploration of regional crafts, motifs, and three-dimensional forms.' },
          { num: 3, title: 'Rhythm, Melody and Folk Songs', theme: 'Music', desc: 'Understanding swara, taal, and regional musical traditions.' },
          { num: 4, title: 'Movement, Expression and Theatre', theme: 'Dance & Theatre', desc: 'Creative body movement, mudras, storytelling, and dramatic role-play.' },
        ],
      },
      {
        code: 'PE-6',
        name: 'Physical Education and Well-being',
        bookName: 'Khel Yatra (Class VI)',
        subjectGroup: 'SKILL_VOCATIONAL',
        isMandatory: true,
        isOptional: false,
        order: 9,
        description: 'NCERT Khel Yatra focusing on motor fitness, foundational games, teamwork, and age-appropriate yoga.',
        chapters: [
          { num: 1, title: 'Importance of Physical Activity and Fitness', theme: 'Motor Fitness', desc: 'Warm-up, posture, agility, balance, and daily active habits.' },
          { num: 2, title: 'Foundational Games & Kho-Kho', theme: 'Indigenous & Team Games', desc: 'Rules, spatial awareness, chasing skills, and fair play in Kho-Kho and relay games.' },
          { num: 3, title: 'Handball and Athletics Basics', theme: 'Sports Skills', desc: 'Passing, catching, running technique, and sportsmanship.' },
          { num: 4, title: 'Yoga for Focus and Well-being', theme: 'Yoga & Mindfulness', desc: 'Sukshma Vyayama, basic asanas, breathing awareness, and relaxation.' },
        ],
      },
    ],
  },
  7: {
    reclassifyFrom: 'COMP-7',
    reclassifyTo: {
      code: 'KB-7',
      name: 'Kaushal Bodh — Vocational Education',
      bookName: 'Kaushal Bodh (NCERT Class VII)',
      subjectGroup: 'SKILL_VOCATIONAL',
      isMandatory: true,
      isOptional: false,
      order: 7,
      description: 'Mandatory NCERT 2026–27 Class VII vocational projects spanning plant nurseries, textile dyeing, responsible digital tools, and community health.',
      chapters: [
        { num: 1, title: 'Plant Nursery', theme: 'Work with Life Forms', desc: 'Seedling propagation, nursery beds, grafting basics, and sustainable plant care.' },
        { num: 2, title: 'School Habitat Garden', theme: 'Work with Life Forms', desc: 'Creating pollinator-friendly habitats for birds, butterflies, and beneficial insects.' },
        { num: 3, title: 'Tie and Dye', theme: 'Work with Machines and Materials', desc: 'Traditional resist-dyeing methods, natural dyes, and geometric fabric patterns.' },
        { num: 4, title: 'AI Assistant and Digital Tools', theme: 'Work with Machines and Materials', desc: 'Exploring responsible digital tools, pattern recognition, and classification workflows.' },
        { num: 5, title: 'Story Time with Puppets', theme: 'Work in Human Services', desc: 'Designing hand/stick puppets and presenting educational community stories.' },
        { num: 6, title: 'Family Health Handbook', theme: 'Work in Human Services', desc: 'Documenting first aid, preventive hygiene, nutrition, and basic health trackers.' },
      ],
    },
    additional: [
      {
        code: 'ART-7',
        name: 'Art Education',
        bookName: 'Kriti — Textbook of Arts (Class VII)',
        subjectGroup: 'SKILL_VOCATIONAL',
        isMandatory: true,
        isOptional: false,
        order: 8,
        description: 'Middle stage Art Education covering composition, colour theory, folk music, and stagecraft.',
        chapters: [
          { num: 1, title: 'Nature Study and Perspective', theme: 'Visual Arts', desc: 'Foreground, background, natural textures, and watercolour techniques.' },
          { num: 2, title: 'Traditional Textile & Motif Design', theme: 'Visual Arts', desc: 'Symmetry, regional Indian art styles, and pattern design.' },
          { num: 3, title: 'Classical & Regional Ragas', theme: 'Music', desc: 'Swara patterns, rhythm cycles, and ensemble singing.' },
          { num: 4, title: 'Dramatization and Classical Movement', theme: 'Dance & Theatre', desc: 'Dialogue delivery, expression, and choreography.' },
        ],
      },
      {
        code: 'PE-7',
        name: 'Physical Education and Well-being',
        bookName: 'Khel Yatra (Class VII)',
        subjectGroup: 'SKILL_VOCATIONAL',
        isMandatory: true,
        isOptional: false,
        order: 9,
        description: 'Physical fitness, team sports rules, safety, nutrition, and Surya Namaskara/asanas.',
        chapters: [
          { num: 1, title: 'Endurance, Speed and Strength', theme: 'Physical Fitness', desc: 'Measuring stamina, flexibility, and balanced nutrition for adolescents.' },
          { num: 2, title: 'Volleyball and Kabaddi Fundamentals', theme: 'Team Sports', desc: 'Serving, underarm passing, defensive formations, and team strategy.' },
          { num: 3, title: 'Track Events and Sports Safety', theme: 'Athletics', desc: 'Sprint starts, baton exchange, hydration, and injury prevention.' },
          { num: 4, title: 'Surya Namaskara and Pranayama', theme: 'Yoga & Mindfulness', desc: 'Coordinated breathing and postural balance through yoga sequences.' },
        ],
      },
    ],
  },
  8: {
    reclassifyFrom: 'COMP-8',
    reclassifyTo: {
      code: 'KB-8',
      name: 'Kaushal Bodh — Vocational Education',
      bookName: 'Kaushal Bodh (NCERT Class VIII)',
      subjectGroup: 'SKILL_VOCATIONAL',
      isMandatory: true,
      isOptional: false,
      order: 7,
      description: 'Mandatory NCERT 2026–27 Class VIII vocational projects including hydroponics, animal care, woodworking, home automation, and Kaushal Mela.',
      chapters: [
        { num: 1, title: 'Hydroponics: Growing Plants without Soil', theme: 'Work with Life Forms', desc: 'Nutrient solutions, water pH management, and soil-less microgreen cultivation.' },
        { num: 2, title: 'Feeding and Caring for Farm Animals', theme: 'Work with Life Forms', desc: 'Balanced fodder, shelter hygiene, and humane care of domestic animals.' },
        { num: 3, title: 'Working with Wood and Bamboo', theme: 'Work with Machines and Materials', desc: 'Precision measurement, safe hand-tool usage, joinery, and utility crafting.' },
        { num: 4, title: 'Home Automation', theme: 'Work with Machines and Materials', desc: 'Simple electric circuits, sensors, switches, and energy-saving automated models.' },
        { num: 5, title: 'Planning for a Kaushal Mela', theme: 'Work in Human Services', desc: 'Organizing exhibitions, budgeting, stall logistics, and teamwork.' },
        { num: 6, title: 'Creating Advertisements', theme: 'Work in Human Services', desc: 'Media literacy, ethical messaging, poster design, and community outreach.' },
      ],
    },
    additional: [
      {
        code: 'ART-8',
        name: 'Art Education',
        bookName: 'Kriti — Textbook of Arts (Class VIII)',
        subjectGroup: 'SKILL_VOCATIONAL',
        isMandatory: true,
        isOptional: false,
        order: 8,
        description: 'Class VIII Visual Arts, Printmaking, Indian Music Heritage, and Theatre Production.',
        chapters: [
          { num: 1, title: 'Printmaking and Poster Composition', theme: 'Visual Arts', desc: 'Block printing, visual hierarchy, and socially meaningful posters.' },
          { num: 2, title: 'Sculpture and Sustainable Craft', theme: 'Visual Arts', desc: 'Relief work, papier-mache, and heritage architecture appreciation.' },
          { num: 3, title: 'Indian Musical Instruments and Taal', theme: 'Music', desc: 'Classification of vadya instruments and rhythmic improvisation.' },
          { num: 4, title: 'Script, Stagecraft and Performance', theme: 'Dance & Theatre', desc: 'Ensemble coordination, lighting/prop basics, and expressive storytelling.' },
        ],
      },
      {
        code: 'PE-8',
        name: 'Physical Education and Well-being',
        bookName: 'Khel Yatra (Class VIII)',
        subjectGroup: 'SKILL_VOCATIONAL',
        isMandatory: true,
        isOptional: false,
        order: 9,
        description: 'Physical literacy, basketball/badminton basics, first aid, stress management, and yoga.',
        chapters: [
          { num: 1, title: 'Components of Health-Related Fitness', theme: 'Physical Fitness', desc: 'Cardiovascular endurance, muscular fitness, and posture evaluation.' },
          { num: 2, title: 'Basketball, Football & Racket Games', theme: 'Sports Skills', desc: 'Dribbling, court movement, footwork, and tactical teamwork.' },
          { num: 3, title: 'Sports First Aid and Mental Well-being', theme: 'Health & Safety', desc: 'RICE protocol, emotional resilience, and healthy digital habits.' },
          { num: 4, title: 'Asanas and Breathing for Concentration', theme: 'Yoga & Mindfulness', desc: 'Balancing postures, pranayama, and exam stress reduction.' },
        ],
      },
    ],
  },
  9: {
    reclassifyFrom: 'COMP-9',
    reclassifyTo: {
      code: 'KV-9',
      name: 'Kaushal Vikas — Vocational Education',
      bookName: 'Kaushal Vikas (CBSE Vocational Education Class IX)',
      subjectGroup: 'SKILL_VOCATIONAL',
      isMandatory: true,
      isOptional: false,
      order: 7,
      description: 'Mandatory CBSE 2026–27 Class IX foundational vocational education course under NCF-SE 2023.',
      chapters: [
        { num: 1, title: 'Communication & Self-Management Skills', theme: 'Employability Skills', desc: 'Effective verbal/non-verbal communication, time management, and self-confidence.' },
        { num: 2, title: 'ICT Skills and Workplace Digital Fluency', theme: 'Employability Skills', desc: 'Operating systems, file management, digital safety, and spreadsheet essentials.' },
        { num: 3, title: 'Entrepreneurial Mindset & Green Skills', theme: 'Employability Skills', desc: 'Identifying community needs, resource conservation, and sustainable practices.' },
        { num: 4, title: 'Applied Vocational Workshop Practice', theme: 'Vocational Exposure', desc: 'Hands-on tool handling, safety standards, and structured project execution.' },
      ],
    },
    additional: [
      {
        code: 'IT-9',
        name: 'Information Technology (402)',
        bookName: 'CBSE Information Technology (Code 402 — Class IX)',
        subjectGroup: 'OPTIONAL_ELECTIVE',
        isMandatory: false,
        isOptional: true,
        order: 8,
        description: 'CBSE optional Skill Subject (Code 402) covering Digital Documentation, Electronic Spreadsheets, and Digital Presentations.',
        chapters: [
          { num: 1, title: 'Introduction to IT-ITeS Industry', theme: 'Subject Specific Skills', desc: 'Applications of IT in education, healthcare, banking, and BPO services.' },
          { num: 2, title: 'Data Entry and Keyboarding Skills', theme: 'Subject Specific Skills', desc: 'Touch typing ergonomics, typing speed, and accuracy metrics.' },
          { num: 3, title: 'Digital Documentation (Word Processing)', theme: 'Subject Specific Skills', desc: 'Formatting, tables, mail merge, headers, and document review tools.' },
          { num: 4, title: 'Electronic Spreadsheet Basics', theme: 'Subject Specific Skills', desc: 'Formulas, functions (SUM, AVERAGE, COUNT), cell referencing, and charts.' },
          { num: 5, title: 'Digital Presentation', theme: 'Subject Specific Skills', desc: 'Slide design, master layouts, transitions, and visual communication.' },
        ],
      },
    ],
  },
  10: {
    reclassifyFrom: 'COMP-10',
    reclassifyTo: {
      code: 'CA-10',
      name: 'Computer Applications (165)',
      bookName: 'CBSE Computer Applications (Code 165 — Class X)',
      subjectGroup: 'OPTIONAL_ELECTIVE',
      isMandatory: false,
      isOptional: true,
      order: 8,
      description: 'CBSE optional academic elective (Code 165) covering Networking, HTML, and Cyber Ethics.',
      chapters: [
        { num: 1, title: 'Networking and Internet Protocols', theme: 'Networking', desc: 'TCP/IP, HTTP, HTTPS, FTP, DNS, URLs, and web services.' },
        { num: 2, title: 'HTML Lists, Tables and Links', theme: 'HTML', desc: 'Ordered/unordered lists, hyperlinks, images, and structured HTML tables.' },
        { num: 3, title: 'HTML Forms and CSS Basics', theme: 'HTML & CSS', desc: 'Input elements, form attributes, selectors, font, and colour styling.' },
        { num: 4, title: 'Cyber Ethics and Netiquettes', theme: 'Cyber Ethics', desc: 'Privacy, software licensing, plagiarism, open-source, and safe online conduct.' },
      ],
    },
    additional: [
      {
        code: 'IT-10',
        name: 'Information Technology (402)',
        bookName: 'CBSE Information Technology (Code 402 — Class X)',
        subjectGroup: 'OPTIONAL_ELECTIVE',
        isMandatory: false,
        isOptional: true,
        order: 9,
        description: 'CBSE optional Board Skill Subject (Code 402) covering Advanced Documentation, Spreadsheets, RDBMS (SQL), and Workplace Safety.',
        chapters: [
          { num: 1, title: 'Digital Documentation (Advanced)', theme: 'Documentation', desc: 'Styles, templates, table of contents, image cropping, and mail merge.' },
          { num: 2, title: 'Electronic Spreadsheet (Advanced)', theme: 'Spreadsheets', desc: 'Data consolidation, subtotals, goal seek, macros, and linking sheets.' },
          { num: 3, title: 'Database Management System & SQL', theme: 'DBMS', desc: 'Primary/foreign keys, relational tables, forms, reports, and basic SQL queries.' },
          { num: 4, title: 'Maintain Healthy, Safe & Secure Working Environment', theme: 'Workplace Safety', desc: 'Ergonomics, fire/electrical safety, and hazard prevention.' },
        ],
      },
      {
        code: 'AI-10',
        name: 'Artificial Intelligence (417)',
        bookName: 'CBSE Artificial Intelligence (Code 417 — Class X)',
        subjectGroup: 'OPTIONAL_ELECTIVE',
        isMandatory: false,
        isOptional: true,
        order: 10,
        description: 'CBSE optional Board Skill Subject (Code 417) covering AI Project Cycle, Modelling, Evaluation, NLP, and Computer Vision.',
        chapters: [
          { num: 1, title: 'Revisiting AI Project Cycle & Ethical Frameworks', theme: 'AI Core', desc: 'Problem scoping, data acquisition, exploration, modelling, evaluation, and AI ethics.' },
          { num: 2, title: 'Advanced Concepts of Modelling in AI', theme: 'AI Core', desc: 'Rule-based vs learning-based approaches, supervised, unsupervised, and neural networks.' },
          { num: 3, title: 'Evaluating Models', theme: 'AI Evaluation', desc: 'Confusion matrix, accuracy, precision, recall, F1 score, and train-test split.' },
          { num: 4, title: 'Statistical Data, Computer Vision & Natural Language Processing', theme: 'AI Domains', desc: 'Image pixels/convolution basics, bag of words, TF-IDF, and text normalization.' },
        ],
      },
    ],
  },
};

const CORE_SUBJECT_ORDER = {
  MATH: 1,
  SCI: 2,
  SST: 3,
  ENG: 4,
  HIN: 5,
  SKT: 6,
};

async function upsertSkillSubject(prisma, classId, spec) {
  const existing = await prisma.subject.findFirst({
    where: { classId, code: spec.code },
  });

  const subject = existing
    ? await prisma.subject.update({
        where: { id: existing.id },
        data: {
          name: spec.name,
          bookName: spec.bookName,
          subjectGroup: spec.subjectGroup,
          isMandatory: spec.isMandatory,
          isOptional: spec.isOptional,
          order: spec.order,
          description: spec.description,
          academicSession: '2026-27',
          textbookEdition: '2026-27',
        },
      })
    : await prisma.subject.create({
        data: {
          classId,
          code: spec.code,
          name: spec.name,
          bookName: spec.bookName,
          subjectGroup: spec.subjectGroup,
          isMandatory: spec.isMandatory,
          isOptional: spec.isOptional,
          order: spec.order,
          description: spec.description,
          academicSession: '2026-27',
          textbookEdition: '2026-27',
        },
      });

  // Sync official chapters (non-destructive if extra chapters with videos existed)
  for (const ch of spec.chapters) {
    const existingCh = await prisma.chapter.findFirst({
      where: { subjectId: subject.id, chapterNumber: ch.num },
    });
    if (existingCh) {
      await prisma.chapter.update({
        where: { id: existingCh.id },
        data: {
          title: ch.title,
          theme: ch.theme,
          description: ch.desc,
          textbookName: spec.bookName,
          textbookEdition: '2026-27',
          academicSession: '2026-27',
          syllabusStatus: 'CURRENT_2026_27',
          order: ch.num,
        },
      });
    } else {
      await prisma.chapter.create({
        data: {
          subjectId: subject.id,
          chapterNumber: ch.num,
          title: ch.title,
          theme: ch.theme,
          description: ch.desc,
          textbookName: spec.bookName,
          textbookEdition: '2026-27',
          academicSession: '2026-27',
          syllabusStatus: 'CURRENT_2026_27',
          order: ch.num,
        },
      });
    }
  }
  return subject;
}

async function main() {
  const pg = await startPgServer(5432);
  const prisma = new PrismaClient();

  try {
    console.log('[Reclassify] Starting CBSE/NCERT 2026-27 subject taxonomy correction...');

    // 1. Audit existing COMP-* videos & lessons before touching any record
    const compVideos = await prisma.learningVideo.findMany({
      where: { OR: [{ subject: { code: { startsWith: 'COMP' } } }, { chapter: { subject: { code: { startsWith: 'COMP' } } } }] },
    });
    const compLessons = await prisma.lesson.findMany({
      where: { chapter: { subject: { code: { startsWith: 'COMP' } } } },
    });
    console.log(`[Audit] COMP-* existing videos=${compVideos.length}, lessons=${compLessons.length}`);

    const classes = await prisma.class.findMany({
      orderBy: { classNumber: 'asc' },
      include: { subjects: true },
    });

    for (const cls of classes) {
      const cfg = OFFICIAL_SKILL_CONFIG[cls.classNumber];

      // Mark Core Academic subjects cleanly
      for (const s of cls.subjects) {
        const prefix = s.code.split('-')[0].toUpperCase();
        if (CORE_SUBJECT_ORDER[prefix] !== undefined) {
          const isHindiB = s.code.toUpperCase().endsWith('B');
          await prisma.subject.update({
            where: { id: s.id },
            data: {
              subjectGroup: isHindiB ? 'OPTIONAL_ELECTIVE' : 'ACADEMIC',
              isMandatory: !isHindiB,
              isOptional: isHindiB,
              order: isHindiB ? 7 : CORE_SUBJECT_ORDER[prefix],
            },
          });
        }
      }

      if (!cfg) continue;

      // Reclassify legacy COMP-* subject to official Skill / Vocational / Elective subject
      const legacyComp = cls.subjects.find((s) => s.code === cfg.reclassifyFrom);
      if (legacyComp) {
        const target = cfg.reclassifyTo;
        await prisma.subject.update({
          where: { id: legacyComp.id },
          data: {
            code: target.code,
            name: target.name,
            bookName: target.bookName,
            subjectGroup: target.subjectGroup,
            isMandatory: target.isMandatory,
            isOptional: target.isOptional,
            order: target.order,
            description: target.description,
          },
        });

        // Remove only empty generic COMP chapters beyond target chapter count (0 videos/lessons/questions verified)
        const existingCompChapters = await prisma.chapter.findMany({
          where: { subjectId: legacyComp.id },
          include: { _count: { select: { videos: true, lessons: true, questions: true } } },
        });
        for (const ch of existingCompChapters) {
          const hasContent = ch._count.videos > 0 || ch._count.lessons > 0 || ch._count.questions > 0;
          if (!hasContent && ch.chapterNumber > target.chapters.length) {
            await prisma.chapter.delete({ where: { id: ch.id } });
          }
        }
        await upsertSkillSubject(prisma, cls.id, target);
        console.log(`[Class ${cls.classNumber}] Reclassified ${cfg.reclassifyFrom} -> ${target.code} (${target.name})`);
      } else {
        await upsertSkillSubject(prisma, cls.id, cfg.reclassifyTo);
      }

      // Upsert additional official Skill & Optional subjects
      for (const addSpec of cfg.additional) {
        await upsertSkillSubject(prisma, cls.id, addSpec);
        console.log(`[Class ${cls.classNumber}] Configured ${addSpec.code} (${addSpec.name}) [${addSpec.subjectGroup}]`);
      }
    }

    // Print verification summary
    const updatedClasses = await prisma.class.findMany({
      orderBy: { classNumber: 'asc' },
      include: {
        subjects: {
          orderBy: { order: 'asc' },
          include: {
            _count: { select: { chapters: true } },
          },
        },
      },
    });
    console.log('\n=== RECLASSIFIED SUBJECT STRUCTURE (CLASSES 6-10) ===');
    for (const c of updatedClasses) {
      console.log(`Class ${c.classNumber}:`);
      for (const s of c.subjects) {
        console.log(`  [${s.subjectGroup}] ${s.code} | ${s.name} | book="${s.bookName || ''}" | chapters=${s._count.chapters} | optional=${s.isOptional}`);
      }
    }
  } finally {
    await prisma.$disconnect();
    await new Promise((r) => pg.server.close(r));
    await pg.db.close();
  }
}

main().catch((err) => {
  console.error('[Reclassify Error]', err);
  process.exit(1);
});
