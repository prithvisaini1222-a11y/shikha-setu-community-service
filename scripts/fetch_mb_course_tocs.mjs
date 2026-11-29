import fs from 'node:fs';

// Updated 2026-27 Magnet Brains course pages (plus Class 10 & Class 10 PYQ)
const COURSES_TO_FETCH = [
  // Class 6
  { cls: 6, sub: 'Mathematics', book: 'Ganita Prakash', url: 'https://www.magnetbrains.com/course/class-6th-maths-ncert-ganita-prakash-cbse-updated-course/' },
  { cls: 6, sub: 'Science', book: 'Curiosity', url: 'https://www.magnetbrains.com/course/class-6th-science-ncert-curiosity-book-cbse-updated-course/' },
  { cls: 6, sub: 'Social Science', book: 'Exploring Society: India and Beyond', url: 'https://www.magnetbrains.com/course/class-6-social-science-ncert-exploring-society-cbse-updated-course/' },
  { cls: 6, sub: 'English', book: 'Poorvi', url: 'https://www.magnetbrains.com/course/class-6th-english-ncert-poorvi-book-cbse-updated-course/' },
  { cls: 6, sub: 'Hindi', book: 'Malhar', url: 'https://www.magnetbrains.com/course/class-6th-hindi-ncert-malhar-book-cbse-updated-course-copy/' },
  { cls: 6, sub: 'Sanskrit', book: 'Deepakam', url: 'https://www.magnetbrains.com/course/class-6th-sanskrit-ncert-deepakam-cbse-updated-course-copy/' },

  // Class 7
  { cls: 7, sub: 'Mathematics', book: 'Ganita Prakash (Part 1)', url: 'https://www.magnetbrains.com/course/class-7th-mathematics-ganita-prakash-part-1-book-ncert-full-video-course/' },
  { cls: 7, sub: 'Mathematics', book: 'Ganita Prakash (Part 2)', url: 'https://www.magnetbrains.com/course/class-7th-mathematics-ganita-prakash-part-2-book-ncert-full-video-course/' },
  { cls: 7, sub: 'Science', book: 'Curiosity', url: 'https://www.magnetbrains.com/course/class-7th-science-ncert-curiosity-book-cbse-updated-course/' },
  { cls: 7, sub: 'Social Science', book: 'Exploring Society: India and Beyond (Part 1)', url: 'https://www.magnetbrains.com/course/class-7th-social-science-ncert-exploring-society-india-and-beyond-book-cbse-updated-course-magnet-brains/' },
  { cls: 7, sub: 'Social Science', book: 'Exploring Society: India and Beyond (Part 2)', url: 'https://www.magnetbrains.com/course/class-7th-social-science-part-2-ncert-exploring-society-india-and-beyond-book-cbse-updated-course-magnet-brains/' },
  { cls: 7, sub: 'English', book: 'Poorvi', url: 'https://www.magnetbrains.com/course/class-7th-english-poorvi-book-ncert-update-course/' },
  { cls: 7, sub: 'Hindi', book: 'Malhar', url: 'https://www.magnetbrains.com/course/class-7th-malhar-book-ncert-full-video-course/' },
  { cls: 7, sub: 'Sanskrit', book: 'Deepakam', url: 'https://www.magnetbrains.com/course/class-7-sanskrit-deepakam-book-updated-course/' },

  // Class 8
  { cls: 8, sub: 'Mathematics', book: 'Ganita Prakash (Part 1)', url: 'https://www.magnetbrains.com/course/class-8th-mathematics-ganita-prakash-part-1-book-ncert-full-video-course/' },
  { cls: 8, sub: 'Mathematics', book: 'Ganita Prakash (Part 2)', url: 'https://www.magnetbrains.com/course/class-8th-mathematics-ganita-prakash-part-2-book-ncert-full-video-course/' },
  { cls: 8, sub: 'Science', book: 'Curiosity', url: 'https://www.magnetbrains.com/course/class-8th-science-curiosity-book-ncert-updated-course/' },
  { cls: 8, sub: 'Social Science', book: 'Exploring Society: India and Beyond', url: 'https://www.magnetbrains.com/course/class-8th-social-science-ncert-exploring-society-india-and-beyond-book-cbse-updated-course-magnet-brains/' },
  { cls: 8, sub: 'English', book: 'Poorvi', url: 'https://www.magnetbrains.com/course/class-8-english-poorvi-book-ncert-course-2025/' },
  { cls: 8, sub: 'Hindi', book: 'Malhar', url: 'https://www.magnetbrains.com/course/class-8th-hindi-malhar-book-ncert-updated-course/' },
  { cls: 8, sub: 'Sanskrit', book: 'Deepakam', url: 'https://www.magnetbrains.com/course/class-8-sanskrit-deepakam-book-updated-course/' },

  // Class 9 (2026-27 Updated Books!)
  { cls: 9, sub: 'Mathematics', book: 'Ganita Manjari', url: 'https://www.magnetbrains.com/course/class-9th-mathematics-ganita-manjari-book-ncert-full-video-course/' },
  { cls: 9, sub: 'Science', book: 'Exploration', url: 'https://www.magnetbrains.com/course/class-9th-science-exploration-book-ncert-updated-course/' },
  { cls: 9, sub: 'Social Science', book: 'Understanding Society: India and Beyond', url: 'https://www.magnetbrains.com/course/class-8th-social-science-ncert-understanding-socity-india-beyond-book-cbse-updated-course-magnet-brains/' },
  { cls: 9, sub: 'English', book: 'Kaveri', url: 'https://www.magnetbrains.com/course/class-9-english-kaveri-book-ncert-course-2026-2/' },
  { cls: 9, sub: 'Hindi', book: 'Ganga', url: 'https://www.magnetbrains.com/course/class-9th-hindi-ganga-book-ncert-updated-course/' },
  { cls: 9, sub: 'Sanskrit', book: 'Sharada', url: 'https://www.magnetbrains.com/course/class-9th-sanskrit-sharda-book-updated-course/' },

  // Class 10 PYQ
  { cls: 10, sub: 'PYQ', book: 'Previous Year Questions', url: 'https://www.magnetbrains.com/course/class-10th-previous-year-question-paper-solutions-full-video-course/' },
];

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&#038;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseCourseToc(html) {
  const sections = [];
  const parts = html.split('<div class="accordion_custom"');
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i];
    const titleMatch = p.match(/<span class="acc-left"[^>]*>(?:<span[^>]*><\/span>)?([\s\S]*?)<\/span>/);
    const countMatch = p.match(/<span class="nol acc-right"[^>]*>([\s\S]*?)<\/span>/);
    const sectionTitle = titleMatch ? decodeHtml(titleMatch[1]) : 'Unknown';
    const declaredCount = countMatch ? parseInt(countMatch[1], 10) || 0 : 0;

    // Extract visible lessons & durations
    const liMatches = [...p.matchAll(/<li class="lesson_link">([\s\S]*?)<\/li>/g)];
    const visibleLessons = liMatches.map((m) => {
      const lm = m[1].match(/class="lesson-left"[^>]*>([\s\S]*?)<\/span>/);
      const dm = m[1].match(/class="lesson-right video-duration"[^>]*>([\s\S]*?)<\/span>/);
      return {
        title: lm ? decodeHtml(lm[1]) : '',
        duration: dm ? decodeHtml(dm[1]).replace(/\s*Duration/i, '').trim() : '',
      };
    });

    sections.push({
      sectionTitle,
      declaredCount,
      visibleLessons,
    });
  }
  return sections;
}

async function run() {
  const catalog = [];
  for (const c of COURSES_TO_FETCH) {
    try {
      const res = await fetch(c.url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36' }
      });
      const html = await res.text();
      const sections = parseCourseToc(html);
      const totalDeclared = sections.reduce((a, s) => a + s.declaredCount, 0);
      catalog.push({ ...c, httpStatus: res.status, totalDeclared, sectionsCount: sections.length, sections });
      console.log(`✓ Class ${c.cls} | ${c.sub} (${c.book}) => ${sections.length} chapters, ${totalDeclared} lectures`);
    } catch (e) {
      console.log(`✗ Class ${c.cls} | ${c.sub}: ${e.message}`);
    }
  }
  fs.writeFileSync('scripts/mb_course_tocs.json', JSON.stringify(catalog, null, 2));
  console.log('\nSaved scripts/mb_course_tocs.json');
}

run();
