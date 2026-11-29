'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Code,
  Compass,
  Cpu,
  ExternalLink,
  Filter,
  GitCompare,
  GraduationCap,
  Info,
  Lightbulb,
  Microscope,
  Palette,
  Rocket,
  Scale,
  Search,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  CAREER_PATHWAYS,
  CareerAudienceMode,
  CareerItem,
  INTEREST_DISCOVERY_PROMPTS,
} from '@/lib/career/career-data';

interface CareerExplorerClientProps {
  classNumber: number;
  isLearnerSession: boolean;
  studentName?: string | null;
}

const ICON_MAP: Record<CareerItem['iconName'], React.ComponentType<{ className?: string }>> = {
  Cpu,
  Stethoscope,
  Code,
  Briefcase,
  Scale,
  Palette,
  Microscope,
  Rocket,
};

const STORAGE_KEY_SAVED = 'shikshasetu_saved_careers_v1';

const SUBJECT_FILTERS = [
  'All Subjects',
  'Mathematics',
  'Science',
  'Social Science',
  'English',
  'Information Technology / AI',
  'Art / Kaushal Bodh',
];

const SKILL_FILTERS = [
  'All Skills',
  'Problem Solving',
  'Logical Thinking',
  'Communication',
  'Creativity',
  'Observation',
  'Mathematics',
];

function matchesSubjectFilter(career: CareerItem, filterVal: string): boolean {
  if (filterVal === 'All Subjects') return true;
  const joined = career.subjectsThatHelp.join(' ').toLowerCase();
  if (filterVal === 'Mathematics') return joined.includes('math');
  if (filterVal === 'Science') return joined.includes('science') || joined.includes('biology') || joined.includes('physics');
  if (filterVal === 'Social Science') return joined.includes('social') || joined.includes('economics') || joined.includes('civics');
  if (filterVal === 'English') return joined.includes('english');
  if (filterVal === 'Information Technology / AI')
    return joined.includes('information technology') || joined.includes('artificial intelligence') || joined.includes('computer');
  if (filterVal === 'Art / Kaushal Bodh') return joined.includes('art') || joined.includes('kaushal');
  return true;
}

function matchesSkillFilter(career: CareerItem, filterVal: string): boolean {
  if (filterVal === 'All Skills') return true;
  const target = filterVal.toLowerCase();
  return career.skills.some((s) => s.toLowerCase().includes(target));
}

export function CareerExplorerClient({
  classNumber,
  isLearnerSession,
  studentName,
}: CareerExplorerClientProps) {
  const initialAudience: CareerAudienceMode = classNumber <= 8 ? 'EXPLORATION' : 'PATHWAY';
  const [audienceMode, setAudienceMode] = useState<CareerAudienceMode>(initialAudience);
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All Subjects');
  const [skillFilter, setSkillFilter] = useState('All Skills');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [showInterestQuiz, setShowInterestQuiz] = useState(false);

  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const [activeCareerId, setActiveCareerId] = useState<string | null>(null);
  const [showMiddleSchoolLookAhead, setShowMiddleSchoolLookAhead] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_SAVED);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed.map(String));
      }
    } catch {}
  }, []);

  const toggleSaveCareer = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleCompareCareer = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const interestMatchedIds = useMemo(() => {
    if (selectedInterests.length === 0) return new Set<string>();
    const ids = new Set<string>();
    for (const prompt of INTEREST_DISCOVERY_PROMPTS) {
      if (selectedInterests.includes(prompt.id)) {
        for (const m of prompt.matches) ids.add(m);
      }
    }
    return ids;
  }, [selectedInterests]);

  const filteredCareers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CAREER_PATHWAYS.filter((c) => {
      if (showSavedOnly && !savedIds.includes(c.id)) return false;
      if (!matchesSubjectFilter(c, subjectFilter)) return false;
      if (!matchesSkillFilter(c, skillFilter)) return false;
      if (interestMatchedIds.size > 0 && !interestMatchedIds.has(c.id)) return false;
      if (q) {
        const haystack = [
          c.title,
          c.category,
          c.summary,
          ...c.skills,
          ...c.subjectsThatHelp,
          ...c.careerOpportunities,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, showSavedOnly, savedIds, subjectFilter, skillFilter, interestMatchedIds]);

  const activeCareer = useMemo(
    () => CAREER_PATHWAYS.find((c) => c.id === activeCareerId) || null,
    [activeCareerId]
  );

  const comparedCareers = useMemo(
    () => CAREER_PATHWAYS.filter((c) => compareIds.includes(c.id)),
    [compareIds]
  );

  const openCareerDrawer = (id: string) => {
    setActiveCareerId(id);
    setShowMiddleSchoolLookAhead(audienceMode === 'PATHWAY');
  };

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#18261E] pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* Class-Adaptive Header */}
        <section className="bg-white rounded-2xl border border-[#E2E8E0] p-6 sm:p-8 shadow-xs page-entrance">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="max-w-3xl space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF7F0] border border-[#C6E6CD] text-xs font-semibold text-[#1B4D2F]">
                  <Compass className="w-3.5 h-3.5 text-[#2E7D4E]" />
                  {isLearnerSession
                    ? audienceMode === 'EXPLORATION'
                      ? `Class ${classNumber} · Career Discovery & Exploration`
                      : `Class ${classNumber} · Subject & Pathway Guidance`
                    : audienceMode === 'EXPLORATION'
                    ? 'Classes 6–8 · Career Discovery & Exploration'
                    : 'Classes 9–10 · Subject & Pathway Guidance'}
                </span>

                {studentName && isLearnerSession && (
                  <span className="text-xs text-[#4E5C53] font-medium">
                    Personalised for {studentName}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl font-bold text-[#18261E] tracking-tight">
                {audienceMode === 'EXPLORATION'
                  ? 'Discover what different professions do.'
                  : 'Explore subject pathways and what comes next.'}
              </h1>

              <p className="text-xs sm:text-sm text-[#4E5C53] leading-relaxed">
                {audienceMode === 'EXPLORATION'
                  ? 'Start with curiosity, everyday skills, and school subjects you enjoy. You do not need to lock in an entrance exam or stream right now — focus on discovering what excites you.'
                  : 'Understand how your school subjects connect to college degrees, diplomas, skill tracks, and applicable entrance routes — presented clearly without forcing a single rigid path.'}
              </p>
            </div>

            {/* Guest/Teacher View Switcher (authenticated learners stay matched to their class, with optional preview toggle) */}
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
              <div className="inline-flex rounded-xl border border-[#E2E8E0] bg-[#FAFBF9] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setAudienceMode('EXPLORATION')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                    audienceMode === 'EXPLORATION'
                      ? 'bg-[#2E7D4E] text-white'
                      : 'text-[#4E5C53] hover:text-[#18261E]'
                  }`}
                >
                  Classes 6–8 View
                </button>
                <button
                  type="button"
                  onClick={() => setAudienceMode('PATHWAY')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                    audienceMode === 'PATHWAY'
                      ? 'bg-[#2E7D4E] text-white'
                      : 'text-[#4E5C53] hover:text-[#18261E]'
                  }`}
                >
                  Classes 9–10 View
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Exploration Filters & Interactive Controls */}
        <section className="bg-white rounded-2xl border border-[#E2E8E0] p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="relative">
              <Search className="w-4 h-4 text-[#647067] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search careers, skills or degrees..."
                aria-label="Search careers"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] placeholder-[#647067] focus:outline-none focus:border-[#2E7D4E]"
              />
            </div>

            <label className="flex items-center gap-2">
              <span className="sr-only">Filter by subject</span>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Explore by School Subject"
                className="w-full px-3 py-2.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] font-medium"
              >
                {SUBJECT_FILTERS.map((subj) => (
                  <option key={subj} value={subj}>
                    Subject: {subj}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2">
              <span className="sr-only">Filter by skill</span>
              <select
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                aria-label="Explore by Core Skill"
                className="w-full px-3 py-2.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] font-medium"
              >
                {SKILL_FILTERS.map((sk) => (
                  <option key={sk} value={sk}>
                    Skill: {sk}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowInterestQuiz((p) => !p)}
                className={`flex-1 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  showInterestQuiz || selectedInterests.length > 0
                    ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]'
                    : 'bg-[#FAFBF9] border-[#D4DFD5] text-[#25352B] hover:border-[#78B98A]'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                Which Match My Interests?
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#E2E8E0]/60 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSavedOnly((p) => !p)}
                className={`px-3 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showSavedOnly
                    ? 'bg-[#EEF7F0] border-[#2E7D4E] text-[#1B4D2F]'
                    : 'bg-[#FAFBF9] border-[#E2E8E0] text-[#4E5C53] hover:text-[#18261E]'
                }`}
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                Saved Careers ({savedIds.length})
              </button>

              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCompareModal(true)}
                  disabled={compareIds.length < 2}
                  className="px-3 py-1.5 rounded-lg bg-[#3765BC] hover:bg-[#2c539e] disabled:opacity-60 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  Compare Paths ({compareIds.length}/3)
                </button>
              )}

              {(searchQuery ||
                subjectFilter !== 'All Subjects' ||
                skillFilter !== 'All Skills' ||
                selectedInterests.length > 0 ||
                showSavedOnly) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSubjectFilter('All Subjects');
                    setSkillFilter('All Skills');
                    setSelectedInterests([]);
                    setShowSavedOnly(false);
                  }}
                  className="text-xs font-semibold text-[#3765BC] hover:underline cursor-pointer px-2"
                >
                  Reset Filters
                </button>
              )}
            </div>

            <span className="text-[11px] text-[#647067] inline-flex items-center gap-1">
              <Filter className="w-3 h-3" />
              Showing {filteredCareers.length} of {CAREER_PATHWAYS.length} career fields
            </span>
          </div>

          {/* Exploratory "Which careers match my interests?" Panel */}
          {showInterestQuiz && (
            <div className="pt-3 border-t border-[#E2E8E0] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#18261E]">
                    Which careers match my interests?
                  </h2>
                  <p className="text-[11px] text-[#5B6B60]">
                    Pick activities you enjoy to highlight fields worth exploring first. This is an exploratory guide, not a formal aptitude test.
                  </p>
                </div>
                {selectedInterests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedInterests([])}
                    className="text-xs font-semibold text-[#3765BC] hover:underline self-start cursor-pointer"
                  >
                    Clear Selections
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {INTEREST_DISCOVERY_PROMPTS.map((item) => {
                  const checked = selectedInterests.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setSelectedInterests((prev) =>
                          prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                        )
                      }
                      className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors flex items-start gap-2.5 cursor-pointer ${
                        checked
                          ? 'bg-[#EEF7F0] border-[#2E7D4E] text-[#14532D] font-semibold'
                          : 'bg-[#FAFBF9] border-[#E2E8E0] text-[#25352B] hover:border-[#81C784]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                          checked ? 'bg-[#2E7D4E] border-[#2E7D4E] text-white' : 'border-[#C5D1C7] bg-white'
                        }`}
                      >
                        {checked && <CheckCircle2 className="w-3 h-3" />}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Career Cards Grid */}
        {filteredCareers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8E0] p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#18261E]">
              No career cards match your current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSubjectFilter('All Subjects');
                setSkillFilter('All Skills');
                setSelectedInterests([]);
                setShowSavedOnly(false);
              }}
              className="px-4 py-2 rounded-xl bg-[#2E7D4E] text-white text-xs font-semibold cursor-pointer"
            >
              Show All Career Fields
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredCareers.map((career, index) => {
              const Icon = ICON_MAP[career.iconName];
              const isSaved = savedIds.includes(career.id);
              const isCompared = compareIds.includes(career.id);

              return (
                <article
                  key={career.id}
                  className={`bg-white rounded-[16px] border border-[#E2E8E0] shadow-xs flex flex-col justify-between overflow-hidden card-interactive group page-entrance stagger-${
                    (index % 4) + 1
                  }`}
                >
                  <div>
                    {/* 1. Relevant Career Image (160-176px clean cover crop) */}
                    <div className="relative h-44 w-full overflow-hidden bg-[#EEF2EE]">
                      <img
                        src={career.image}
                        alt={career.imageAlt}
                        loading={index < 4 ? 'eager' : 'lazy'}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />

                      {/* Corner Save & Compare Controls */}
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleCompareCareer(career.id)}
                          aria-label={isCompared ? `Remove ${career.title} from compare` : `Compare ${career.title}`}
                          title={isCompared ? 'Selected for comparison' : 'Compare path'}
                          className={`px-2 py-1 rounded-lg text-[10px] font-semibold backdrop-blur-xs border transition-colors cursor-pointer ${
                            isCompared
                              ? 'bg-[#3765BC] text-white border-[#3765BC]'
                              : 'bg-white/90 text-[#18261E] border-[#E2E8E0] hover:bg-white'
                          }`}
                        >
                          {isCompared ? 'Comparing' : 'Compare'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaveCareer(career.id)}
                          aria-label={isSaved ? `Unsave ${career.title}` : `Save ${career.title}`}
                          className={`p-1.5 rounded-lg backdrop-blur-xs border transition-colors cursor-pointer ${
                            isSaved
                              ? 'bg-[#2E7D4E] text-white border-[#2E7D4E]'
                              : 'bg-white/90 text-[#18261E] border-[#E2E8E0] hover:bg-white'
                          }`}
                        >
                          {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div className="p-5 space-y-3.5">
                      {/* 2. Category Label & 3. Career Title */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-[#EEF7F0] border border-[#C6E6CD] flex items-center justify-center text-[#2E7D4E] shrink-0">
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#4E5C53]">
                            {career.category}
                          </span>
                        </div>

                        <h2 className="text-base font-bold text-[#18261E] group-hover:text-[#2E7D4E] transition-colors pt-0.5">
                          {career.title}
                        </h2>

                        {/* 4. Short Student-Friendly Description */}
                        <p className="text-xs text-[#4E5C53] leading-relaxed line-clamp-3">
                          {career.summary}
                        </p>
                      </div>

                      {/* 5. Important Skills */}
                      <div className="pt-2.5 border-t border-[#E2E8E0]/70 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#4E5C53] block">
                          Important Skills
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {career.skills.slice(0, 4).map((skill) => (
                            <span
                              key={skill}
                              className="text-[10px] px-2 py-0.5 rounded-[6px] bg-[#F4F7F4] text-[#35463B] border border-[#E2E8E0] transition-colors group-hover:border-[#C6E6CD]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* 6. Class-Aware Possible Education Pathway / Discovery Preview */}
                      <div className="pt-2.5 border-t border-[#E2E8E0]/70 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#4E5C53] block">
                          {audienceMode === 'EXPLORATION'
                            ? 'Subjects & Ideas to Explore'
                            : 'Possible Pathway'}
                        </span>

                        {audienceMode === 'EXPLORATION' ? (
                          <div className="space-y-1.5 text-[11px] text-[#4E5C53]">
                            <div className="flex items-start gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0 mt-0.5" />
                              <span className="line-clamp-1">
                                <strong>Helpful subjects:</strong> {career.subjectsThatHelp.slice(0, 2).join(', ')}
                              </span>
                            </div>
                            <div className="flex items-start gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-[#3765BC] shrink-0 mt-0.5" />
                              <span className="line-clamp-2">{career.middleSchoolActivities[0]}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5 text-xs text-[#4E5C53]">
                            {career.shortCardPath.map((item, idx) => (
                              <div key={idx} className="flex items-start gap-1.5">
                                <span className="w-4 h-4 rounded-full bg-[#EEF7F0] text-[#1B4D2F] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">
                                  {idx + 1}
                                </span>
                                <span className="text-[11px] leading-snug">{item.step}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 7. Functional View Roadmap Action */}
                  <div className="px-5 pb-5 pt-2">
                    <button
                      type="button"
                      onClick={() => openCareerDrawer(career.id)}
                      className="w-full py-2.5 px-3.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] hover:bg-[#2E7D4E] hover:border-[#2E7D4E] text-[#18261E] hover:text-white text-xs font-semibold transition-all duration-200 inline-flex items-center justify-center gap-1.5 cursor-pointer group/btn"
                    >
                      <span>View Roadmap</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Official Sources & Life Skills Footer Strip */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-[16px] border border-[#E2E8E0] p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8E0]/60 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#18261E]">
                  Digital Literacy, Vocational &amp; Life Skills
                </h2>
                <p className="text-xs text-[#4E5C53]">
                  Practical abilities aligned with CBSE Skill Education for every career path
                </p>
              </div>
              <a
                href="https://cbseacademic.nic.in/skill-education.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#2E7D4E] hover:underline inline-flex items-center gap-1"
              >
                CBSE Skill Education
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                {
                  title: 'Cyber Safety & Digital Basics',
                  desc: 'Internet hygiene, strong passwords, digital communication tools, and evaluating sources.',
                },
                {
                  title: 'Communication & Teamwork',
                  desc: 'Active listening, clear speaking, collaborative school projects, and confident presentations.',
                },
                {
                  title: 'Financial Literacy',
                  desc: 'Saving habits, simple budgeting, formal banking, and avoiding online fraud.',
                },
                {
                  title: 'Critical Thinking & Design Mindset',
                  desc: 'Observing local problems carefully, breaking tasks into small steps, and testing ideas.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] space-y-1"
                >
                  <span className="font-semibold text-[#18261E] block">{item.title}</span>
                  <p className="text-[11px] text-[#4E5C53] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-[16px] border border-[#E2E8E0] p-6 space-y-3 shadow-xs">
            <h2 className="text-base font-bold text-[#18261E] flex items-center gap-2">
              <Info className="w-4 h-4 text-[#3765BC]" />
              Check Official Sources
            </h2>
            <p className="text-xs text-[#4E5C53] leading-relaxed">
              Eligibility rules and subject criteria can update each academic cycle. Always verify details directly on official portals:
            </p>
            <ul className="space-y-2 text-xs">
              {[
                { label: 'NTA JEE (Engineering / Architecture)', url: 'https://www.nta.gov.in/exams/jee/' },
                { label: 'NTA NEET-UG (Medical / Dental / AYUSH)', url: 'https://www.nta.gov.in/exams/neet/' },
                { label: 'NTA CUET-UG (Central Universities)', url: 'https://www.nta.gov.in/exams/cuet/' },
                { label: 'CBSE Skill Education Portal', url: 'https://cbseacademic.nic.in/skill-education.html' },
              ].map((src) => (
                <li key={src.url}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] hover:border-[#78B98A] text-[#18261E] font-medium transition-colors"
                  >
                    <span>{src.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* EXPANDABLE INTERACTIVE ROADMAP DETAIL DRAWER */}
      {activeCareer && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex justify-end transition-opacity duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="roadmap-drawer-title"
          onClick={() => setActiveCareerId(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#F8FAF8] h-full overflow-y-auto shadow-2xl border-l border-[#E2E8E0] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Drawer Header with Career Image */}
            <div className="relative h-48 w-full shrink-0 overflow-hidden bg-[#18261E]">
              <img
                src={activeCareer.image}
                alt={activeCareer.imageAlt}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/15" />

              <button
                type="button"
                onClick={() => setActiveCareerId(null)}
                aria-label="Close roadmap"
                className="absolute top-4 right-4 p-2 rounded-xl bg-white/90 hover:bg-white text-[#18261E] shadow-xs cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="absolute bottom-4 left-5 right-5 text-white space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs">
                  {activeCareer.category}
                </span>
                <h2 id="roadmap-drawer-title" className="text-xl sm:text-2xl font-bold">
                  {activeCareer.title}
                </h2>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-6 flex-1">
              {/* Career Overview & Quick Actions */}
              <div className="bg-white rounded-2xl border border-[#E2E8E0] p-4 sm:p-5 space-y-3">
                <p className="text-xs sm:text-sm text-[#25352B] leading-relaxed">{activeCareer.summary}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/career/${activeCareer.id}`}
                    className="px-3.5 py-2 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>Open Full Roadmap Page</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleSaveCareer(activeCareer.id)}
                    className="px-3.5 py-2 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] hover:bg-white text-xs font-semibold text-[#18261E] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {savedIds.includes(activeCareer.id) ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#2E7D4E]" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        Save Career
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* What Professionals Do */}
              <section className="bg-white rounded-2xl border border-[#E2E8E0] p-4 sm:p-5 space-y-2.5">
                <h3 className="text-sm font-bold text-[#18261E]">What Professionals Actually Do</h3>
                <ul className="space-y-1.5 text-xs text-[#4E5C53]">
                  {activeCareer.whatProfessionalsDo.map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Separated Concepts: Subjects, Skills & Discovery Activities */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <section className="bg-white rounded-2xl border border-[#E2E8E0] p-4 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#2E7D4E]">
                    School Subjects That May Help
                  </h3>
                  <ul className="space-y-1 text-xs text-[#25352B]">
                    {activeCareer.subjectsThatHelp.map((s) => (
                      <li key={s}>• {s}</li>
                    ))}
                  </ul>
                </section>

                <section className="bg-white rounded-2xl border border-[#E2E8E0] p-4 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#3765BC]">
                    Skills Required
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {activeCareer.skills.map((s) => (
                      <span
                        key={s}
                        className="text-[11px] px-2.5 py-0.5 rounded-lg bg-[#FAFBF9] border border-[#E2E8E0] text-[#25352B]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </section>
              </div>

              {/* Classes 6-8 Fun Discovery Activities */}
              <section className="bg-[#EEF7F0] rounded-2xl border border-[#C6E6CD] p-4 sm:p-5 space-y-2">
                <h3 className="text-sm font-bold text-[#14532D] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#2E7D4E]" />
                  {audienceMode === 'EXPLORATION'
                    ? `Try These Activities in Class ${classNumber}`
                    : 'Hands-on Activities to Test Your Interest'}
                </h3>
                <ul className="space-y-1.5 text-xs text-[#1B4D2F]">
                  {activeCareer.middleSchoolActivities.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-bold">{idx + 1}.</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Step-by-Step Vertical Roadmap (Collapsible look-ahead for Classes 6-8, open by default for Classes 9-10) */}
              <section className="bg-white rounded-2xl border border-[#E2E8E0] p-4 sm:p-5 space-y-4">
                <button
                  type="button"
                  onClick={() => setShowMiddleSchoolLookAhead((p) => !p)}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div>
                    <h3 className="text-sm font-bold text-[#18261E] flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#2E7D4E]" />
                      {audienceMode === 'EXPLORATION'
                        ? 'Look Ahead: High School & College Pathways (Optional)'
                        : 'Step-by-Step Education & Career Roadmap'}
                    </h3>
                    <p className="text-[11px] text-[#5B6B60]">
                      Shows suggested routes, course-specific requirements, and optional alternatives
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#4E5C53] transition-transform duration-200 ${
                      showMiddleSchoolLookAhead ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showMiddleSchoolLookAhead && (
                  <div className="space-y-4 pt-2 border-t border-[#E2E8E0]">
                    <div className="space-y-3">
                      {activeCareer.fullRoadmap.map((step, i) => (
                        <div key={i} className="relative pl-6 pb-3 border-l-2 border-[#C6E6CD] last:pb-0">
                          <span className="absolute -left-[9px] top-0.5 w-4 h-4 rounded-full bg-[#2E7D4E] text-white text-[9px] font-bold flex items-center justify-center">
                            {i + 1}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#2E7D4E]">
                              {step.stageLabel}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                                step.routeKind === 'Required for specific courses'
                                  ? 'bg-[#FEF3C7] text-[#92400E]'
                                  : step.routeKind === 'Optional route'
                                  ? 'bg-[#EFF6FF] text-[#1E40AF]'
                                  : 'bg-[#EEF7F0] text-[#1B4D2F]'
                              }`}
                            >
                              {step.routeKind}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[#18261E] mt-1">{step.title}</div>
                          <p className="text-xs text-[#4E5C53] mt-0.5 leading-relaxed">
                            {step.description}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Class 11-12 & Degree/Diploma Options */}
                    <div className="grid grid-cols-1 gap-3 pt-2 border-t border-[#E2E8E0]/70 text-xs">
                      <div className="space-y-1.5">
                        <span className="font-bold text-[#18261E] block">Possible Class 11–12 Options</span>
                        {activeCareer.class11And12Options.map((opt) => (
                          <div key={opt.label} className="p-2.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0]">
                            <div className="font-semibold text-[#18261E]">{opt.label}</div>
                            <div className="text-[11px] text-[#5B6B60]">{opt.note}</div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1.5">
                        <span className="font-bold text-[#18261E] block">Possible Study Options After School</span>
                        <ul className="space-y-1 text-[#4E5C53]">
                          {activeCareer.studyOptions.map((st) => (
                            <li key={st}>• {st}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <span className="font-bold text-[#18261E] block">Applicable Entrance Routes</span>
                        {activeCareer.entranceRoutes.map((er) => (
                          <div key={er.name} className="p-3 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-[#18261E]">{er.name}</span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#E2E8E0] text-[#4E5C53]">
                                {er.requirementType}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5B6B60]">{er.appliesTo}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Important Accuracy Note */}
                    <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
                      <strong>Important:</strong> {activeCareer.importantNote}
                    </div>
                  </div>
                )}
              </section>

              {/* Career Specialisations & Official Sources */}
              <section className="bg-white rounded-2xl border border-[#E2E8E0] p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#18261E]">Possible Career Opportunities</h3>
                <div className="flex flex-wrap gap-1.5">
                  {activeCareer.careerOpportunities.map((role) => (
                    <span
                      key={role}
                      className="text-xs px-2.5 py-1 rounded-lg bg-[#FAFBF9] border border-[#E2E8E0] text-[#25352B]"
                    >
                      {role}
                    </span>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#E2E8E0]/70 space-y-2">
                  <h4 className="text-xs font-bold text-[#18261E]">Official Information Links</h4>
                  {activeCareer.officialSources.map((src) => (
                    <a
                      key={src.url + src.label}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] hover:border-[#2E7D4E] text-xs transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-[#2E7D4E]">{src.label}</div>
                        <div className="text-[11px] text-[#5B6B60]">{src.note}</div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0" />
                    </a>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* SIDE-BY-SIDE COMPARE MODAL */}
      {showCompareModal && comparedCareers.length >= 2 && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowCompareModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E2E8E0] max-w-5xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E2E8E0] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#18261E]">Compare Career Paths</h2>
                <p className="text-xs text-[#5B6B60]">
                  Side-by-side comparison of subjects, skills, study options, and entrance notes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="p-2 rounded-xl border border-[#E2E8E0] hover:bg-[#FAFBF9] cursor-pointer"
                aria-label="Close comparison"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#E2E8E0]">
                    <th className="py-2.5 pr-4 font-bold text-[#4E5C53] w-40">Area</th>
                    {comparedCareers.map((c) => (
                      <th key={c.id} className="py-2.5 px-3 font-bold text-[#18261E] text-sm">
                        {c.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E0]">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#4E5C53]">Helpful School Subjects</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-[#25352B]">
                        {c.subjectsThatHelp.join(', ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#4E5C53]">Core Skills</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-[#25352B]">
                        {c.skills.join(', ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#4E5C53]">Class 11–12 Options</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-[#25352B]">
                        {c.class11And12Options.map((o) => o.label).join(' OR ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#4E5C53]">Study Options</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-[#25352B]">
                        <ul className="space-y-1">
                          {c.studyOptions.map((st) => (
                            <li key={st}>• {st}</li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#4E5C53]">Entrance Reality Check</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-[#92400E]">
                        {c.importantNote}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
