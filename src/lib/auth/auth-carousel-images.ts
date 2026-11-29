import type { SlideshowSlide } from '@/components/auth/EducationPhotoSlideshow';

/**
 * Independent image collection for Sign In (/auth/login):
 * Focus: learning, reading, classroom study, mathematics, and student achievement.
 * Strictly zero overlap with joinImages.
 */
export const signinImages: SlideshowSlide[] = [
  {
    src: '/images/education.jpg',
    alt: 'Indian school students studying attentively together in a bright classroom',
    caption: 'Classroom study and focus',
  },
  {
    src: '/images/auth/signin-exam-prep.jpg',
    alt: 'Indian student reading a textbook and preparing revision notes in a quiet library',
    caption: 'Calm revision and exam readiness',
  },
  {
    src: '/images/hero.jpg',
    alt: 'Educator helping students individually with notebooks at a study desk',
    caption: 'Personalised learning guidance',
  },
  {
    src: '/images/stem-science.jpg',
    alt: 'Students collaborating together on a hands-on classroom science experiment',
    caption: 'Collaborative science discovery',
  },
  {
    src: '/images/auth/signin-math-learning.jpg',
    alt: 'Middle-school students practicing mathematics with compass and geometry tools',
    caption: 'Building strong mathematics foundations',
  },
];

/**
 * Independent image collection for Join ShikshaSetu (/auth/register):
 * Focus: volunteering, mentoring, creative learning activities, book distribution, and community impact.
 * Strictly zero overlap with signinImages.
 */
export const joinImages: SlideshowSlide[] = [
  {
    src: '/images/teaching.jpg',
    alt: 'Volunteer teacher explaining geometry concepts on a whiteboard to children',
    caption: 'Volunteer-led classroom sessions',
  },
  {
    src: '/images/library-reading.jpg',
    alt: 'Mentor reading storybooks and guiding a group of students in a library',
    caption: 'Guided group reading and mentorship',
  },
  {
    src: '/images/creative-craft.jpg',
    alt: 'Children participating enthusiastically in a hands-on art and craft learning session',
    caption: 'Engaging creative activities',
  },
  {
    src: '/images/donation.jpg',
    alt: 'Volunteer sharing textbooks, notebooks, and study kits with a smiling student',
    caption: 'Providing essential books and study kits',
  },
  {
    src: '/images/community.jpg',
    alt: 'Educator hosting an outdoor community reading and mentoring circle with children',
    caption: 'Accessible community-wide learning',
  },
];
