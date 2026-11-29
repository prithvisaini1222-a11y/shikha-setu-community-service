'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  AIDoubtContext,
  ChatMessageDTO,
  ContextMode,
  ConversationSummary,
  ImageAttachmentInput,
  SourceReference,
  TutorLanguage,
  VideoProcessingStatus,
} from '@/lib/ai/types';
import { buildAskSetuHref } from '@/lib/ai/active-context';
import { MarkdownMathRenderer } from './MarkdownMathRenderer';
import {
  MessageCircle,
  BookOpen,
  GraduationCap,
  Lightbulb,
  Send,
  Clock,
  Paperclip,
  ShieldCheck,
  Square,
  Trash2,
  X,
  Plus,
  ExternalLink,
  AlertCircle,
  Loader2,
  Check,
} from 'lucide-react';

export interface SubjectChapterOption {
  id: string;
  name: string;
  bookName?: string | null;
  chapters: {
    id: string;
    chapterNumber: number;
    title: string;
    videos?: {
      id: string;
      youtubeVideoId: string;
      title: string;
      order?: number;
    }[];
    lectures?: {
      id: string;
      youtubeVideoId: string;
      title: string;
      order?: number;
    }[];
  }[];
}

interface AITutorChatProps {
  initialContext: AIDoubtContext;
  availableSubjects?: SubjectChapterOption[];
  initialMessages?: ChatMessageDTO[];
  initialConversations?: ConversationSummary[];
  initialConversationId?: string;
  isConfiguredInitial?: boolean;
  prefilledPrompt?: string;
  allowContextPicker?: boolean;
  allowSubjectChapterPicker?: boolean;
  showFullPageLink?: boolean;
  openFullPageHref?: string;
  onContextChange?: (nextContext: AIDoubtContext) => void;
  className?: string;
}

const SUGGESTED_PROMPTS = [
  { label: 'Explain this lesson', icon: BookOpen },
  { label: 'Give an example', icon: Lightbulb },
  { label: 'Help me solve a question', icon: GraduationCap },
];

const LANGUAGES: { value: TutorLanguage; label: string }[] = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'हिंदी' },
  { value: 'Hinglish', label: 'Hinglish' },
];

export function AITutorChat({
  initialContext,
  availableSubjects = [],
  initialMessages = [],
  initialConversations = [],
  initialConversationId,
  isConfiguredInitial = true,
  prefilledPrompt = '',
  allowContextPicker = false,
  allowSubjectChapterPicker = false,
  showFullPageLink = false,
  openFullPageHref,
  onContextChange,
  className = '',
}: AITutorChatProps) {
  const [context, setContext] = useState<AIDoubtContext>({
    ...initialContext,
    conversationId: initialConversationId || initialContext.conversationId,
  });
  const [messages, setMessages] = useState<ChatMessageDTO[]>(initialMessages);
  const [conversations, setConversations] = useState<ConversationSummary[]>(initialConversations);
  const [inputValue, setInputValue] = useState<string>(prefilledPrompt);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<{ code?: string; message: string } | null>(
    isConfiguredInitial
      ? null
      : {
          code: 'AI_NOT_CONFIGURED',
          message:
            'Setu AI Tutor needs a valid GEMINI_API_KEY configured on the server before it can answer questions.',
        }
  );
  const [videoNotice, setVideoNotice] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<ImageAttachmentInput | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Sync context if parent navigates chapters/lectures
  useEffect(() => {
    setContext((prev) => ({
      ...initialContext,
      language: prev.language || initialContext.language || 'English',
      conversationId:
        initialContext.chapterId === prev.chapterId &&
        initialContext.lectureVideoId === prev.lectureVideoId
          ? prev.conversationId || initialContext.conversationId
          : initialContext.conversationId,
    }));
  }, [
    initialContext.chapterId,
    initialContext.lectureVideoId,
    initialContext.contextMode,
    initialContext.practiceQuestion?.questionText,
  ]);

  // Apply new prefilled prompt when student clicks "Ask Setu about this question"
  useEffect(() => {
    if (prefilledPrompt) {
      setInputValue(prefilledPrompt);
    }
  }, [prefilledPrompt]);

  // Auto-load conversation history for active chapter/lecture when no initial messages were SSR-provided
  useEffect(() => {
    if (initialMessages.length > 0 && context.chapterId === initialContext.chapterId) {
      return;
    }
    let active = true;
    async function loadHistory() {
      if (!context.chapterId) return;
      setIsLoadingHistory(true);
      try {
        const params = new URLSearchParams();
        if (context.conversationId) params.set('conversationId', context.conversationId);
        else {
          params.set('chapterId', context.chapterId);
          if (context.lectureVideoId) params.set('lectureVideoId', context.lectureVideoId);
          params.set('contextMode', context.contextMode);
        }

        const res = await fetch(`/api/ai/conversations?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          if (active) setIsLoadingHistory(false);
          return;
        }
        const data = await res.json();
        if (active && data.success) {
          setConversations(data.conversations || []);
          setMessages(data.messages || []);
          if (data.activeConversationId) {
            setContext((prev) => ({ ...prev, conversationId: data.activeConversationId }));
          }
        }
      } catch {
        // Silent background fetch fail for unauthenticated viewers
      } finally {
        if (active) setIsLoadingHistory(false);
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, [context.chapterId, context.lectureVideoId, context.contextMode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isThinking]);

  const updateContextState = (next: AIDoubtContext) => {
    setContext(next);
    if (onContextChange) onContextChange(next);
  };

  const handleModeSwitch = (mode: ContextMode) => {
    if (mode === 'CURRENT_LECTURE' && !context.lectureVideoId && !context.lectureTitle) return;
    if (mode === context.contextMode) return;
    setVideoNotice(null);
    updateContextState({
      ...context,
      contextMode: mode,
      conversationId: undefined,
    });
  };

  const handleLanguageChange = (lang: TutorLanguage) => {
    // Switching language updates preference cleanly without resetting conversation messages
    updateContextState({
      ...context,
      language: lang,
    });
  };

  const handleSubjectSelect = (subjectId: string) => {
    const subj = availableSubjects.find((s) => s.id === subjectId);
    if (!subj) return;
    const firstCh = subj.chapters[0];
    setVideoNotice(null);
    setMessages([]);
    updateContextState({
      ...context,
      subjectId: subj.id,
      subject: subj.name,
      bookName: subj.bookName || undefined,
      chapterId: firstCh?.id || 'global-doubt',
      chapterNumber: firstCh?.chapterNumber || 1,
      chapterTitle: firstCh?.title || `${subj.name} Curriculum`,
      lectureVideoId: undefined,
      youtubeVideoId: undefined,
      lectureTitle: undefined,
      lectureNumber: undefined,
      contextMode: 'ENTIRE_CHAPTER',
      conversationId: undefined,
      practiceQuestion: undefined,
    });
  };

  const handleChapterSelect = (chapterId: string) => {
    const subj = availableSubjects.find(
      (s) => s.id === context.subjectId || s.name === context.subject
    );
    const ch = subj?.chapters.find((c) => c.id === chapterId);
    if (!ch) return;
    setVideoNotice(null);
    setMessages([]);
    updateContextState({
      ...context,
      chapterId: ch.id,
      chapterNumber: ch.chapterNumber,
      chapterTitle: ch.title,
      lectureVideoId: undefined,
      youtubeVideoId: undefined,
      lectureTitle: undefined,
      lectureNumber: undefined,
      contextMode: 'ENTIRE_CHAPTER',
      conversationId: undefined,
      practiceQuestion: undefined,
    });
  };

  const handleLectureSelect = (videoId: string) => {
    const subj = availableSubjects.find(
      (s) => s.id === context.subjectId || s.name === context.subject
    );
    const ch = subj?.chapters.find((c) => c.id === context.chapterId);
    if (!videoId) {
      updateContextState({
        ...context,
        lectureVideoId: undefined,
        youtubeVideoId: undefined,
        lectureTitle: undefined,
        lectureNumber: undefined,
        contextMode: 'ENTIRE_CHAPTER',
        conversationId: undefined,
      });
      return;
    }
    const vid = (ch?.videos || ch?.lectures)?.find((v) => v.id === videoId);
    if (!vid) return;
    setVideoNotice(null);
    setMessages([]);
    updateContextState({
      ...context,
      lectureVideoId: vid.id,
      youtubeVideoId: vid.youtubeVideoId,
      lectureTitle: vid.title,
      lectureNumber: vid.order || 1,
      contextMode: 'CURRENT_LECTURE',
      conversationId: undefined,
    });
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorBanner({
        code: 'INVALID_ATTACHMENT',
        message: 'Please attach a PNG, JPEG, or WEBP image.',
      });
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrorBanner({
        code: 'INVALID_ATTACHMENT',
        message: 'Image size must be 4 MB or smaller.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1] || '';
      if (!base64) return;
      setErrorBanner(null);
      setAttachment({
        fileName: file.name,
        mimeType: file.type as ImageAttachmentInput['mimeType'],
        dataBase64: base64,
        sizeBytes: file.size,
      });
    };
    reader.readAsDataURL(file);
  };

  const refreshConversationList = async () => {
    try {
      const res = await fetch('/api/ai/conversations', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setConversations(data.conversations || []);
      }
    } catch {}
  };

  const handleResumeConversation = async (summary: ConversationSummary) => {
    setHistoryOpen(false);
    setIsLoadingHistory(true);
    setErrorBanner(null);
    setVideoNotice(null);

    try {
      const res = await fetch(`/api/ai/conversations/${encodeURIComponent(summary.id)}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        setIsLoadingHistory(false);
        return;
      }
      const data = await res.json();
      if (data.success) {
        setMessages(data.messages || []);
        updateContextState({
          ...context,
          subjectId: summary.subjectId || context.subjectId,
          subject: summary.subjectName || context.subject,
          chapterId: summary.chapterId,
          chapterNumber: summary.chapterNumber ?? context.chapterNumber,
          chapterTitle: summary.chapterTitle || context.chapterTitle,
          lectureVideoId: summary.lectureVideoId || undefined,
          lectureTitle: summary.lectureTitle || undefined,
          contextMode: summary.contextMode,
          language: summary.language,
          conversationId: summary.id,
        });
      }
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/ai/conversations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (context.conversationId === id) {
          setMessages([]);
          updateContextState({ ...context, conversationId: undefined });
        }
        setDeleteConfirmId(null);
      }
    } catch {}
  };

  const handleNewChat = () => {
    if (isStreaming) abortRef.current?.abort();
    setMessages([]);
    setErrorBanner(null);
    setVideoNotice(null);
    setDeleteConfirmId(null);
    updateContextState({
      ...context,
      conversationId: undefined,
    });
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setIsThinking(false);
  };

  const handleSend = async (customText?: string) => {
    const text = (customText ?? inputValue).trim();
    if (!text || isStreaming) return;

    setErrorBanner(null);
    setVideoNotice(null);
    if (!customText) setInputValue('');

    const currentAttachment = attachment;
    setAttachment(null);

    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `assistant-${Date.now() + 1}`;

    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        role: 'user',
        content: text,
        contextMode: context.contextMode,
        language: context.language,
        hasAttachment: Boolean(currentAttachment),
        attachmentName: currentAttachment?.fileName || null,
        sourceReferences: [],
        createdAt: new Date().toISOString(),
      },
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        sourceReferences: [],
        createdAt: new Date().toISOString(),
      },
    ]);

    setIsStreaming(true);
    setIsThinking(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          context,
          message: text,
          imageAttachment: currentAttachment,
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok || !contentType.includes('text/event-stream')) {
        const errData = await response.json().catch(() => ({}));
        const errMsg =
          errData?.error ||
          (response.status === 401
            ? 'Please sign in to ask Setu AI Tutor.'
            : 'Setu AI Tutor is temporarily unavailable. Please try again.');

        setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
        setErrorBanner({ code: errData?.errorCode, message: errMsg });
        setIsStreaming(false);
        setIsThinking(false);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Unable to read AI stream.');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let receivedAnyToken = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const rawEvent of events) {
          const line = rawEvent
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;

          let evt: any;
          try {
            evt = JSON.parse(line.slice(6));
          } catch {
            continue;
          }

          if (evt.type === 'meta') {
            if (evt.conversationId) {
              setContext((prev) => ({
                ...prev,
                conversationId: evt.conversationId,
                ...(evt.resolvedContext || {}),
              }));
            }
            if (evt.videoAccessStatus === 'VIDEO_INACCESSIBLE') {
              setVideoNotice(
                'Video could not be accessed publicly — answering from NCERT chapter notes and textbook context.'
              );
            }
          } else if (evt.type === 'delta' && evt.text) {
            if (!receivedAnyToken) {
              receivedAnyToken = true;
              setIsThinking(false);
            }
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: m.content + evt.text } : m
              )
            );
          } else if (evt.type === 'done') {
            setIsThinking(false);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      id: evt.messageId || m.id,
                      content: evt.answer || m.content,
                      sourceReferences: evt.sourceReferences || [],
                    }
                  : m
              )
            );
            void refreshConversationList();
          } else if (evt.type === 'error') {
            setIsThinking(false);
            if (!receivedAnyToken) {
              setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
            }
            setErrorBanner({
              code: evt.errorCode,
              message: evt.error || 'Unable to generate response right now. Please try again.',
            });
          }
        }
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId || m.content.trim()));
        setErrorBanner({
          code: 'API_ERROR',
          message: 'Connection interrupted while streaming response. Please try again.',
        });
      }
    } finally {
      setIsStreaming(false);
      setIsThinking(false);
      abortRef.current = null;
    }
  };

  // Compact context parts
  const contextParts: string[] = [];
  if (context.studentClass) contextParts.push(`Class ${context.studentClass}`);
  if (context.subject) contextParts.push(context.subject);
  if (context.chapterNumber && context.chapterId !== 'global-doubt') {
    contextParts.push(`Chapter ${context.chapterNumber}`);
  }
  if (context.lectureTitle && context.contextMode === 'CURRENT_LECTURE') {
    const shortTitle =
      context.lectureTitle.length > 34
        ? `${context.lectureTitle.slice(0, 34)}...`
        : context.lectureTitle;
    contextParts.push(
      context.lectureNumber ? `Lecture ${context.lectureNumber}: ${shortTitle}` : shortTitle
    );
  }

  const activeSubjectObj = availableSubjects.find(
    (s) => s.id === context.subjectId || s.name === context.subject
  );
  const activeChapterObj = activeSubjectObj?.chapters.find((c) => c.id === context.chapterId);
  const activeChapterVideos = activeChapterObj?.videos || activeChapterObj?.lectures || [];
  const showPickers =
    (allowContextPicker || allowSubjectChapterPicker) && availableSubjects.length > 0;
  const hasLecture = Boolean(context.lectureVideoId || context.lectureTitle);
  const computedFullPageHref =
    openFullPageHref ||
    (showFullPageLink
      ? buildAskSetuHref({
          chapterId: context.chapterId !== 'global-doubt' && context.chapterId !== 'dashboard-doubt' ? context.chapterId : undefined,
          subjectId: context.subjectId,
          videoId: context.lectureVideoId,
          lessonId: context.lessonId,
          mode: context.contextMode,
        })
      : undefined);

  return (
    <div
      className={`flex flex-col bg-white rounded-2xl border border-[#E2E8E0] shadow-xs overflow-hidden relative ${className}`}
    >
      {/* 1. Calm Top Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8E0] bg-[#FAFBF9] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#EEF7F0] text-[#2E7D4E] border border-[#C8E6C9] flex items-center justify-center shrink-0">
            <MessageCircle className="w-4.5 h-4.5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[#18261E] leading-tight">
              Ask Setu
            </h2>
            <p className="text-[11px] sm:text-xs text-[#647067] truncate">
              Your learning companion. Ask anything about your lesson.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setHistoryOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              historyOpen
                ? 'bg-[#EEF7F0] text-[#2E7D4E] border-[#C8E6C9]'
                : 'bg-white text-[#4E5C53] border-[#E2E8E0] hover:text-[#18261E]'
            }`}
            title="Recent doubt history"
          >
            <Clock className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span className="hidden sm:inline">History</span>
            {conversations.length > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#F4F7F4] text-[#4E5C53]">
                {conversations.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E2E8E0] text-[#4E5C53] hover:text-[#18261E] transition-colors cursor-pointer"
            title="Start a new question thread"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span className="hidden sm:inline">New</span>
          </button>

          {computedFullPageHref && (
            <Link
              href={computedFullPageHref}
              className="p-1.5 rounded-lg bg-white border border-[#E2E8E0] text-[#4E5C53] hover:text-[#2E7D4E] transition-colors"
              title="Open full Ask Setu view"
            >
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.9} />
            </Link>
          )}
        </div>
      </div>

      {/* 2. Subtle Compact Context Strip + Two Learning Modes */}
      <div className="px-4 sm:px-5 py-2.5 border-b border-[#E2E8E0] bg-white flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0 text-xs text-[#4E5C53]">
          <BookOpen className="w-3.5 h-3.5 text-[#4F9D69] shrink-0" strokeWidth={1.9} />
          <span className="font-medium text-[#25352B] truncate">
            {contextParts.join(' · ')}
          </span>

          {showPickers && (
            <div className="flex flex-wrap items-center gap-1.5 pl-1">
              <select
                aria-label="Select Subject"
                value={activeSubjectObj?.id || ''}
                onChange={(e) => handleSubjectSelect(e.target.value)}
                className="px-2 py-1 rounded-lg border border-[#E2E8E0] bg-[#FAFBF9] text-xs font-medium text-[#18261E] focus:outline-none focus:border-[#4F9D69]"
              >
                {availableSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              {activeSubjectObj && activeSubjectObj.chapters.length > 0 && (
                <select
                  aria-label="Select Chapter"
                  value={context.chapterId}
                  onChange={(e) => handleChapterSelect(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-[#E2E8E0] bg-[#FAFBF9] text-xs font-medium text-[#18261E] focus:outline-none focus:border-[#4F9D69] max-w-[200px] truncate"
                >
                  {activeSubjectObj.chapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      Ch {ch.chapterNumber}: {ch.title}
                    </option>
                  ))}
                </select>
              )}

              {activeChapterVideos.length > 0 && (
                <select
                  aria-label="Select Lecture"
                  value={context.lectureVideoId || ''}
                  onChange={(e) => handleLectureSelect(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-[#E2E8E0] bg-[#FAFBF9] text-xs font-medium text-[#18261E] focus:outline-none focus:border-[#4F9D69] max-w-[190px] truncate"
                >
                  <option value="">All Lectures in Chapter</option>
                  {activeChapterVideos.map((v, idx) => (
                    <option key={v.id} value={v.id}>
                      Lec {v.order || idx + 1}: {v.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {/* Compact Two-Mode Selector */}
        <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F4F7F4] border border-[#E2E8E0] shrink-0">
          {hasLecture && (
            <button
              type="button"
              onClick={() => handleModeSwitch('CURRENT_LECTURE')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                context.contextMode === 'CURRENT_LECTURE'
                  ? 'bg-white text-[#2E7D4E] shadow-2xs'
                  : 'text-[#647067] hover:text-[#18261E]'
              }`}
            >
              Current Lecture
            </button>
          )}
          <button
            type="button"
            onClick={() => handleModeSwitch('ENTIRE_CHAPTER')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              context.contextMode === 'ENTIRE_CHAPTER'
                ? 'bg-white text-[#2E7D4E] shadow-2xs'
                : 'text-[#647067] hover:text-[#18261E]'
            }`}
          >
            Entire Chapter
          </button>
        </div>
      </div>

      {/* Collapsible Compact History Drawer */}
      {historyOpen && (
        <div className="border-b border-[#E2E8E0] bg-[#FAFBF9] px-4 py-3 max-h-64 overflow-y-auto shrink-0 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#18261E]">Recent doubt sessions</span>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="p-1 text-[#647067] hover:text-[#18261E] cursor-pointer"
              aria-label="Close history"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {conversations.length === 0 ? (
            <p className="text-xs text-[#647067] py-2">
              Your previous questions and explanations will appear here automatically.
            </p>
          ) : (
            <div className="space-y-1.5">
              {conversations.map((c) => {
                const isActive = c.id === context.conversationId;
                const confirming = deleteConfirmId === c.id;

                return (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition-colors ${
                      isActive
                        ? 'bg-[#EEF7F0] border-[#C8E6C9]'
                        : 'bg-white border-[#E2E8E0] hover:border-[#78B98A]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleResumeConversation(c)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="font-semibold text-[#18261E] truncate">
                        {c.subjectName || 'Study'} ·{' '}
                        {c.chapterTitle || c.title}
                      </div>
                      <div className="text-[11px] text-[#647067] truncate">
                        {c.lastMessagePreview || 'Open conversation'} ·{' '}
                        {new Date(c.updatedAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </div>
                    </button>

                    {confirming ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDeleteConversation(c.id)}
                          className="px-2 py-1 rounded-md bg-red-600 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(null)}
                          className="px-2 py-1 rounded-md bg-[#F4F7F4] text-[#4E5C53] text-[10px] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(c.id)}
                        className="p-1.5 rounded-md text-[#647067] hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                        title="Delete conversation"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. Readable Chat Area */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-5 bg-[#FAFBF9]"
      >
        {videoNotice && (
          <div className="rounded-xl bg-[#FEF9E7] border border-[#F5E0A3] px-3.5 py-2.5 text-xs text-[#7C5B12] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{videoNotice}</span>
          </div>
        )}

        {errorBanner && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-xs text-red-800 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <div className="space-y-1">
                <p className="font-medium">{errorBanner.message}</p>
                {errorBanner.code === 'UNAUTHORIZED' && (
                  <Link
                    href="/auth/login"
                    className="inline-block font-semibold underline text-red-900"
                  >
                    Sign in to continue
                  </Link>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-red-500 hover:text-red-800 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {isLoadingHistory ? (
          <div className="flex items-center justify-center py-10 text-xs text-[#647067] gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#4F9D69]" />
            <span>Loading conversation...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="max-w-xl mx-auto py-8 sm:py-10 text-center space-y-5">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF7F0] text-[#2E7D4E] border border-[#C8E6C9] flex items-center justify-center mx-auto">
              <GraduationCap className="w-5.5 h-5.5" strokeWidth={1.8} />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-semibold text-[#18261E]">
                Namaste! What would you like to understand today?
              </h3>
              <p className="text-xs sm:text-[13px] text-[#647067] max-w-md mx-auto">
                Ask any doubt from your NCERT textbook or current lecture step-by-step in English, हिंदी, or Hinglish.
              </p>
            </div>

            {/* Practice question preview pill when redirected from Practice */}
            {context.practiceQuestion && (
              <div className="text-left bg-white border border-[#E2E8E0] rounded-xl p-3.5 text-xs space-y-1 max-w-lg mx-auto">
                <span className="font-semibold text-[#2E7D4E] block">Selected Practice Question</span>
                <p className="text-[#18261E]">{context.practiceQuestion.questionText}</p>
                {context.practiceQuestion.attemptedAnswer && (
                  <p className="text-[#647067]">
                    Your attempt: <span className="font-medium text-[#18261E]">{context.practiceQuestion.attemptedAnswer}</span>
                  </p>
                )}
              </div>
            )}

            {/* Exactly 3 Clean Suggested Actions */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {SUGGESTED_PROMPTS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    disabled={isStreaming || !isConfiguredInitial}
                    onClick={() => handleSend(item.label)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8E0] hover:border-[#4F9D69] hover:bg-[#EEF7F0]/50 text-xs font-medium text-[#25352B] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#4F9D69]" strokeWidth={1.9} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              if (isUser) {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-[#EEF7F0] border border-[#C8E6C9] px-4 py-2.5 text-[13.5px] sm:text-sm text-[#18261E] leading-relaxed space-y-1">
                      {msg.hasAttachment && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E7D4E] bg-white/80 px-2 py-0.5 rounded-md border border-[#C8E6C9]">
                          <Paperclip className="w-3 h-3" />
                          <span>{msg.attachmentName || 'Question image attached'}</span>
                        </div>
                      )}
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                );
              }

              const isCurrentlyGeneratingThis = isStreaming && msg.id === messages[messages.length - 1]?.id;

              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[92%] sm:max-w-[85%] bg-white rounded-2xl rounded-tl-sm border border-[#E2E8E0] px-4 sm:px-5 py-3.5 space-y-2.5 shadow-2xs">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#2E7D4E]">
                      <GraduationCap className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Setu</span>
                    </div>

                    {isCurrentlyGeneratingThis && isThinking && !msg.content ? (
                      <div className="flex items-center gap-2 text-xs text-[#647067] py-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F9D69]" />
                        <span>Setu is thinking...</span>
                      </div>
                    ) : (
                      <MarkdownMathRenderer content={msg.content} />
                    )}

                    {msg.sourceReferences && msg.sourceReferences.length > 0 && !isCurrentlyGeneratingThis && (
                      <div className="pt-2 border-t border-[#F0F4F0] flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#647067]">
                        <span className="font-medium text-[#4E5C53]">Reference:</span>
                        {msg.sourceReferences.map((sr, idx) => (
                          <span
                            key={`${sr.title}-${idx}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F4F7F4] text-[#4E5C53]"
                          >
                            <Check className="w-2.5 h-2.5 text-[#4F9D69]" />
                            <span>{sr.title}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 4. Pinned Bottom Message Composer */}
      <div className="border-t border-[#E2E8E0] bg-white px-4 sm:px-5 py-3 space-y-2.5 shrink-0">
        {attachment && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EEF7F0] border border-[#C8E6C9] text-xs text-[#18261E]">
            <Paperclip className="w-3.5 h-3.5 text-[#2E7D4E]" />
            <span className="font-medium max-w-[200px] truncate">{attachment.fileName}</span>
            <span className="text-[10px] text-[#647067]">
              ({Math.round(attachment.sizeBytes / 1024)} KB)
            </span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="p-0.5 text-[#4E5C53] hover:text-red-600 cursor-pointer"
              aria-label="Remove attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="rounded-xl border border-[#E2E8E0] focus-within:border-[#4F9D69] focus-within:ring-2 focus-within:ring-[#4F9D69]/15 bg-[#FAFBF9] px-3 py-2 transition-all">
          <textarea
            rows={2}
            value={inputValue}
            maxLength={2000}
            disabled={isStreaming}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Ask your doubt here..."
            className="w-full resize-none bg-transparent text-xs sm:text-sm text-[#18261E] placeholder-[#8A968E] focus:outline-none leading-relaxed max-h-32"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8E0]/60">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleFileAttach}
              />
              <button
                type="button"
                disabled={isStreaming}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[#4E5C53] hover:text-[#18261E] hover:bg-[#EEF7F0] transition-colors cursor-pointer disabled:opacity-50"
                title="Attach photo of your question or notebook work"
              >
                <Paperclip className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span className="hidden sm:inline">Image</span>
              </button>

              {/* Seamless 3-Language Switcher */}
              <div className="inline-flex items-center rounded-lg bg-white border border-[#E2E8E0] p-0.5">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.value}
                    type="button"
                    onClick={() => handleLanguageChange(lang.value)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      context.language === lang.value
                        ? 'bg-[#2E7D4E] text-white'
                        : 'text-[#647067] hover:text-[#18261E]'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden md:inline-flex items-center gap-1 text-[10.5px] text-[#647067]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#4F9D69]" strokeWidth={1.9} />
                <span>NCERT 2026-27</span>
              </span>

              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18261E] hover:bg-[#25352B] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!inputValue.trim() || !isConfiguredInitial}
                  onClick={() => void handleSend()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <span>Ask</span>
                  <Send className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
