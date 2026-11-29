import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { CAREER_PATHWAYS } from '@/lib/career/career-data';

export const dynamic = 'force-dynamic';

export default async function CareerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const career = CAREER_PATHWAYS.find((c) => c.id === id);
  if (!career) {
    notFound();
  }

  const user = await getCurrentUser();
  const classNumber = user?.classLevel || 8;
  const isExploration = classNumber <= 8;

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#18261E] pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/career"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8E0] hover:border-[#78B98A] text-xs font-semibold text-[#18261E] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to All Careers
          </Link>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EEF7F0] text-[#1B4D2F] border border-[#C6E6CD]">
            Class {classNumber} · {isExploration ? 'Career Discovery' : 'Pathway Guide'}
          </span>
        </div>

        {/* Hero Banner */}
        <section className="bg-white rounded-2xl border border-[#E2E8E0] overflow-hidden shadow-xs">
          <div className="relative h-56 sm:h-64 w-full bg-[#EEF2EE]">
            <img
              src={career.image}
              alt={career.imageAlt}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 text-white space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20">
                {career.category}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold">{career.title}</h1>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <p className="text-sm text-[#25352B] leading-relaxed">{career.summary}</p>
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#18261E]">What Professionals Actually Do</h2>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#4E5C53]">
                {career.whatProfessionalsDo.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2E7D4E] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Skills, Subjects & Class 6-8 Activities */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-[#E2E8E0] p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-bold text-[#18261E] flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#2E7D4E]" />
              School Subjects That May Help
            </h2>
            <ul className="space-y-1.5 text-xs text-[#4E5C53]">
              {career.subjectsThatHelp.map((s) => (
                <li key={s}>• {s}</li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8E0] p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-bold text-[#18261E]">Skills to Explore</h2>
            <div className="flex flex-wrap gap-1.5">
              {career.skills.map((s) => (
                <span
                  key={s}
                  className="text-xs px-2.5 py-1 rounded-lg bg-[#FAFBF9] border border-[#E2E8E0] text-[#25352B]"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#EEF7F0] rounded-2xl border border-[#C6E6CD] p-5 space-y-2.5">
          <h2 className="text-sm font-bold text-[#14532D] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#2E7D4E]" />
            {isExploration
              ? `Explore in Class ${classNumber}: Simple Activities`
              : 'Hands-On Exploration Activities'}
          </h2>
          <ul className="space-y-1.5 text-xs text-[#1B4D2F]">
            {career.middleSchoolActivities.map((act, i) => (
              <li key={i}>
                {i + 1}. {act}
              </li>
            ))}
          </ul>
        </section>

        {/* Step-by-Step Pathway */}
        <section className="bg-white rounded-2xl border border-[#E2E8E0] p-6 space-y-5 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-[#18261E] flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#2E7D4E]" />
              Step-by-Step Education &amp; Career Roadmap
            </h2>
            <p className="text-xs text-[#5B6B60] mt-0.5">
              Clearly separates suggested steps, course-specific requirements, and alternative routes.
            </p>
          </div>

          <div className="space-y-4">
            {career.fullRoadmap.map((step, i) => (
              <div key={i} className="relative pl-6 pb-3 border-l-2 border-[#C6E6CD] last:pb-0">
                <span className="absolute -left-[9px] top-0.5 w-4 h-4 rounded-full bg-[#2E7D4E] text-white text-[9px] font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2E7D4E]">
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
                <div className="text-sm font-bold text-[#18261E] mt-1">{step.title}</div>
                <p className="text-xs text-[#4E5C53] mt-0.5 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8E0]">
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4E5C53]">
                Class 11–12 Options
              </h3>
              {career.class11And12Options.map((opt) => (
                <div key={opt.label} className="p-3 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0]">
                  <div className="text-xs font-bold text-[#18261E]">{opt.label}</div>
                  <div className="text-[11px] text-[#5B6B60] mt-0.5">{opt.note}</div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4E5C53]">
                Degree &amp; Diploma Options
              </h3>
              <ul className="space-y-1.5 text-xs text-[#4E5C53] p-3 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0]">
                {career.studyOptions.map((st) => (
                  <li key={st}>• {st}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4E5C53]">
              Applicable Entrance Examinations
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {career.entranceRoutes.map((er) => (
                <div key={er.name} className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#18261E]">{er.name}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#E2E8E0] text-[#4E5C53]">
                      {er.requirementType}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5B6B60]">{er.appliesTo}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
            <strong>Important:</strong> {career.importantNote}
          </div>
        </section>

        {/* Opportunities & Official Links */}
        <section className="bg-white rounded-2xl border border-[#E2E8E0] p-6 space-y-4 shadow-xs">
          <div className="space-y-2">
            <h2 className="text-sm font-bold text-[#18261E]">Possible Career Specialisations</h2>
            <div className="flex flex-wrap gap-2">
              {career.careerOpportunities.map((role) => (
                <span
                  key={role}
                  className="text-xs px-3 py-1 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] text-[#25352B]"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2E8E0] space-y-2">
            <h2 className="text-sm font-bold text-[#18261E]">Official Information Links</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {career.officialSources.map((src) => (
                <a
                  key={src.url + src.label}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] hover:border-[#2E7D4E] text-xs transition-colors"
                >
                  <div>
                    <div className="font-semibold text-[#2E7D4E]">{src.label}</div>
                    <div className="text-[11px] text-[#5B6B60]">{src.note}</div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#2E7D4E] shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
