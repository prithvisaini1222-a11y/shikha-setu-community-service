'use client';

import React, { useState, useEffect } from 'react';
import { ImportantPointItem } from '@/lib/ai/types';
import {
  getChapterImportantPointsAction,
  toggleBookmarkPointAction,
} from '@/actions/ai';
import {
  Lightbulb,
  Bookmark,
  Sparkles,
  BookOpen,
  Search,
  Filter,
  MessageCircle,
  AlertTriangle,
  FileCheck,
  Check,
  Loader2,
} from 'lucide-react';

interface ImportantPointsViewProps {
  chapterId: string;
  chapterTitle: string;
  classNumber: number;
  subjectName: string;
  onAskAI?: (prompt: string) => void;
}

export function ImportantPointsView({
  chapterId,
  chapterTitle,
  classNumber,
  subjectName,
  onAskAI,
}: ImportantPointsViewProps) {
  const [points, setPoints] = useState<ImportantPointItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  // Load points
  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoading(true);
      const res = await getChapterImportantPointsAction(
        chapterId,
        category === 'ALL' || category === 'BOOKMARKED' ? undefined : category
      );
      if (isMounted && res.success) {
        setPoints(res.points);
      }
      if (isMounted) setLoading(false);
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [chapterId, category]);

  // Handle bookmark toggle
  const handleToggleBookmark = async (pointId: string) => {
    const target = points.find((p) => p.id === pointId);
    if (!target) return;

    // Optimistic toggle
    setPoints((prev) =>
      prev.map((p) => (p.id === pointId ? { ...p, isBookmarked: !p.isBookmarked } : p))
    );

    await toggleBookmarkPointAction(pointId);
  };

  // Filtered list
  const filteredPoints = points.filter((p) => {
    if (onlyBookmarked && !p.isBookmarked) return false;
    if (category !== 'ALL' && category !== 'BOOKMARKED' && p.category !== category) return false;
    if (category === 'BOOKMARKED' && !p.isBookmarked) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        (p.examTip && p.examTip.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'KEY_CONCEPT':
        return { label: 'Key Concept', bg: 'bg-[#EBF5EE]', text: 'text-[#2E7D4E]' };
      case 'DEFINITION':
        return { label: 'Definition', bg: 'bg-[#EFF6FF]', text: 'text-[#1E40AF]' };
      case 'FORMULA':
        return { label: 'Formula & Rule', bg: 'bg-[#F3E8FF]', text: 'text-[#6B21A8]' };
      case 'COMMON_MISTAKE':
        return { label: 'Common Pitfall', bg: 'bg-[#FEF3C7]', text: 'text-[#92400E]' };
      case 'EXAM_POINT':
        return { label: 'Exam Focus Tip', bg: 'bg-[#FEE2E2]', text: 'text-[#991B1B]' };
      default:
        return { label: cat, bg: 'bg-[#F4F7F4]', text: 'text-[#4E5C53]' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#E2E8E0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#EBF5EE] text-[#2E7D4E]">
              NCERT Revision Hub
            </span>
            <span className="text-xs text-[#4E5C53]">CBSE Class {classNumber}</span>
          </div>
          <h2 className="text-xl font-bold text-[#18261E] mt-1">Important Points & Revision Notes</h2>
          <p className="text-xs text-[#4E5C53] mt-0.5">
            Key concepts, definitions, formulas, and examiner tips for {chapterTitle}.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="flex items-center gap-3 bg-[#FAF8F5] p-3 rounded-[16px] border border-[#E2E8E0]">
          <div className="text-center px-2">
            <span className="text-[11px] text-[#4E5C53] block">Total Points</span>
            <span className="text-lg font-bold text-[#18261E]">{points.length}</span>
          </div>
          <div className="h-8 w-px bg-[#E2E8E0]" />
          <div className="text-center px-2">
            <span className="text-[11px] text-[#4E5C53] block">Bookmarked</span>
            <span className="text-lg font-bold text-[#2E7D4E]">
              {points.filter((p) => p.isBookmarked).length}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-[16px] border border-[#E2E8E0] space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4E5C53] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search points by keyword, definition, or formula..."
              className="w-full bg-[#F4F7F4] border border-[#E2E8E0] rounded-[12px] pl-9 pr-3.5 py-2 text-xs text-[#18261E] placeholder-[#4E5C53] focus:outline-none focus:ring-1 focus:ring-[#2E7D4E] focus:bg-white"
            />
          </div>

          {/* Bookmarked Filter Pill */}
          <button
            onClick={() => setOnlyBookmarked(!onlyBookmarked)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] text-xs font-semibold transition-colors shrink-0 ${
              onlyBookmarked
                ? 'bg-[#2E7D4E] text-white shadow-2xs'
                : 'bg-[#F4F7F4] text-[#4E5C53] hover:text-[#18261E]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved ({points.filter((p) => p.isBookmarked).length})</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#E2E8E0]">
          {[
            { id: 'ALL', label: 'All Categories' },
            { id: 'KEY_CONCEPT', label: 'Key Concepts' },
            { id: 'DEFINITION', label: 'Definitions' },
            { id: 'FORMULA', label: 'Formulas & Rules' },
            { id: 'COMMON_MISTAKE', label: 'Common Pitfalls' },
            { id: 'EXAM_POINT', label: 'Exam Focus' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setCategory(cat.id);
                setOnlyBookmarked(false);
              }}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                category === cat.id && !onlyBookmarked
                  ? 'bg-[#18261E] text-white'
                  : 'bg-[#F4F7F4] text-[#4E5C53] hover:text-[#18261E]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Points Cards */}
      {loading ? (
        <div className="bg-white p-12 rounded-[20px] border border-[#E2E8E0] text-center space-y-3">
          <Loader2 className="w-6 h-6 text-[#2E7D4E] animate-spin mx-auto" />
          <p className="text-xs text-[#4E5C53]">Loading NCERT chapter points...</p>
        </div>
      ) : filteredPoints.length === 0 ? (
        <div className="bg-white p-12 rounded-[20px] border border-[#E2E8E0] text-center space-y-3">
          <Lightbulb className="w-8 h-8 text-[#4E5C53] mx-auto opacity-50" />
          <p className="text-sm font-semibold text-[#18261E]">No points found for current filter.</p>
          <button
            onClick={() => {
              setCategory('ALL');
              setSearchQuery('');
              setOnlyBookmarked(false);
            }}
            className="text-xs text-[#2E7D4E] font-medium hover:underline"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPoints.map((pt) => {
            const badge = getCategoryBadge(pt.category);

            return (
              <div
                key={pt.id}
                className="bg-white rounded-[20px] border border-[#E2E8E0] p-5 sm:p-6 shadow-2xs space-y-3.5 transition-all hover:border-[#2E7D4E]/40"
              >
                {/* Point Top Bar */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${badge.bg} ${badge.text}`}
                    >
                      {badge.label}
                    </span>
                    {pt.sourceReference && (
                      <span className="text-[11px] text-[#4E5C53] hidden sm:inline">
                        • {pt.sourceReference}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Ask AI Tutor about this point */}
                    {onAskAI && (
                      <button
                        onClick={() =>
                          onAskAI(
                            `Can you explain this important concept from ${chapterTitle}: "${pt.title}"? Context: ${pt.content}`
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E7D4E] hover:text-[#18261E] px-2.5 py-1 rounded-lg bg-[#EBF5EE] hover:bg-[#d6ecde] transition-colors"
                        title="Consult Setu AI Tutor"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Ask Setu</span>
                      </button>
                    )}

                    {/* Bookmark Toggle Button */}
                    <button
                      onClick={() => handleToggleBookmark(pt.id)}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        pt.isBookmarked
                          ? 'bg-[#EBF5EE] border-[#2E7D4E] text-[#2E7D4E]'
                          : 'bg-[#F4F7F4] border-[#E2E8E0] text-[#4E5C53] hover:text-[#18261E]'
                      }`}
                      title={pt.isBookmarked ? 'Remove Bookmark' : 'Bookmark Point'}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${pt.isBookmarked ? 'fill-[#2E7D4E]' : ''}`}
                      />
                    </button>
                  </div>
                </div>

                {/* Point Title */}
                <h3 className="text-base font-bold text-[#18261E] leading-snug">{pt.title}</h3>

                {/* Point Content */}
                <p className="text-xs sm:text-sm text-[#334138] leading-relaxed whitespace-pre-line">
                  {pt.content}
                </p>

                {/* Exam Tip Callout */}
                {pt.examTip && (
                  <div className="bg-[#FAF8F5] border-l-3 border-[#2E7D4E] p-3 rounded-r-xl text-xs text-[#4E5C53] flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-[#2E7D4E] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#18261E] mr-1">CBSE Exam Tip:</span>
                      <span>{pt.examTip}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

