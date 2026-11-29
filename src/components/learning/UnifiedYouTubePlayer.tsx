'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Loader2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  Clock,
} from 'lucide-react';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
    __ytApiPromise?: Promise<void>;
  }
}

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (window.__ytApiPromise) return window.__ytApiPromise;

  window.__ytApiPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') prevCallback();
      resolve();
    };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });
  return window.__ytApiPromise;
}

export function extractYouTubeVideoId(urlOrId: string | null | undefined): string {
  if (!urlOrId) return '';
  if (/^[A-Za-z0-9_-]{11}$/.test(urlOrId.trim())) return urlOrId.trim();
  const match = urlOrId.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : '';
}

export interface UnifiedPlayerProgressEvent {
  videoId: string;
  youtubeVideoId: string;
  progressPercentage: number;
  watchTimeSeconds: number;
  lastPositionSeconds: number;
  completed: boolean;
}

interface UnifiedYouTubePlayerProps {
  videoId: string;
  youtubeIdOrUrl: string;
  title: string;
  duration?: string | null;
  resumeSeconds?: number;
  autoPlay?: boolean;
  onProgress?: (event: UnifiedPlayerProgressEvent) => void;
  onEnded?: () => void;
  className?: string;
}

export function UnifiedYouTubePlayer({
  videoId,
  youtubeIdOrUrl,
  title,
  duration,
  resumeSeconds = 0,
  autoPlay = false,
  onProgress,
  onEnded,
  className = '',
}: UnifiedYouTubePlayerProps) {
  const ytId = extractYouTubeVideoId(youtubeIdOrUrl);
  const [activated, setActivated] = useState<boolean>(autoPlay);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);
  const [retryNonce, setRetryNonce] = useState<number>(0);
  const [thumbFailed, setThumbFailed] = useState<boolean>(false);
  const [watchedSecondsDisplay, setWatchedSecondsDisplay] = useState<number>(Math.floor(resumeSeconds));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const totalWatchedRef = useRef<number>(Math.floor(resumeSeconds));
  const lastReportAtRef = useRef<number>(0);
  const completedSentRef = useRef<boolean>(false);

  // Sync activation immediately whenever user clicks a new lecture with autoPlay=true
  useEffect(() => {
    setThumbFailed(false);
    setHasError(false);
    completedSentRef.current = false;
    totalWatchedRef.current = Math.floor(resumeSeconds);
    setWatchedSecondsDisplay(Math.floor(resumeSeconds));
    if (autoPlay) {
      setActivated(true);
    } else {
      setActivated(false);
    }
  }, [ytId, autoPlay, resumeSeconds]);

  const emitProgress = useCallback(
    (player: any, forceCompleted = false) => {
      if (!onProgress || !ytId) return;
      try {
        const curTime = typeof player?.getCurrentTime === 'function' ? player.getCurrentTime() : 0;
        const dur = typeof player?.getDuration === 'function' ? player.getDuration() : 0;
        if (curTime > totalWatchedRef.current) {
          totalWatchedRef.current = Math.floor(curTime);
        }
        const pct = forceCompleted
          ? 100
          : dur > 0
            ? Math.min(100, Math.round((curTime / dur) * 100))
            : 0;
        const completed = forceCompleted || pct >= 85;
        if (completed && completedSentRef.current && !forceCompleted) return;
        if (completed) completedSentRef.current = true;

        setWatchedSecondsDisplay(Math.floor(curTime));
        onProgress({
          videoId: videoId || ytId,
          youtubeVideoId: ytId,
          progressPercentage: pct,
          watchTimeSeconds: Math.max(1, totalWatchedRef.current),
          lastPositionSeconds: Math.floor(curTime),
          completed,
        });
      } catch {
        // Ignore transient YT player bridge errors
      }
    },
    [onProgress, videoId, ytId]
  );

  useEffect(() => {
    if (!activated || !ytId || !containerRef.current) return;

    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    setIsLoading(true);
    setHasError(false);

    const mountNode = document.createElement('div');
    mountNode.className = 'w-full h-full';
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(mountNode);

    const loadTimeout = setTimeout(() => {
      if (!cancelled) {
        setIsLoading(false);
      }
    }, 5500);

    loadYouTubeIframeAPI().then(() => {
      if (cancelled || !window.YT || !window.YT.Player) {
        if (!cancelled) {
          setIsLoading(false);
          setHasError(true);
        }
        return;
      }

      try {
        playerRef.current = new window.YT.Player(mountNode, {
          videoId: ytId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            start: resumeSeconds > 5 ? Math.floor(resumeSeconds) : 0,
            origin: typeof window !== 'undefined' ? window.location.origin : undefined,
          },
          events: {
            onReady: () => {
              if (cancelled) return;
              clearTimeout(loadTimeout);
              setIsLoading(false);
              setHasError(false);
            },
            onStateChange: (event: any) => {
              if (cancelled) return;
              const YTState = window.YT?.PlayerState;
              if (event.data === YTState?.PLAYING) {
                setIsLoading(false);
                if (pollTimer) clearInterval(pollTimer);
                pollTimer = setInterval(() => {
                  const now = Date.now();
                  if (now - lastReportAtRef.current >= 5000) {
                    lastReportAtRef.current = now;
                    emitProgress(playerRef.current, false);
                  }
                }, 2500);
              } else if (event.data === YTState?.PAUSED) {
                if (pollTimer) {
                  clearInterval(pollTimer);
                  pollTimer = null;
                }
                emitProgress(playerRef.current, false);
              } else if (event.data === YTState?.ENDED) {
                if (pollTimer) {
                  clearInterval(pollTimer);
                  pollTimer = null;
                }
                emitProgress(playerRef.current, true);
                onEnded?.();
              }
            },
            onError: () => {
              if (cancelled) return;
              clearTimeout(loadTimeout);
              setIsLoading(false);
              setHasError(true);
            },
          },
        });
      } catch {
        setIsLoading(false);
        setHasError(true);
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(loadTimeout);
      if (pollTimer) clearInterval(pollTimer);
      try {
        playerRef.current?.destroy?.();
      } catch {
        // Ignore cleanup failure
      }
      playerRef.current = null;
    };
  }, [activated, ytId, retryNonce, resumeSeconds, emitProgress, onEnded]);

  if (!ytId) {
    return (
      <div className={`relative aspect-video w-full bg-[#131F18] text-white flex flex-col items-center justify-center p-6 text-center rounded-2xl ${className}`}>
        <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
        <p className="text-sm font-bold">Video ID unavailable for playback</p>
      </div>
    );
  }

  const thumbnailUrl = thumbFailed
    ? `https://i.ytimg.com/vi/${ytId}/mqdefault.jpg`
    : `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`relative aspect-video w-full bg-black overflow-hidden ${className}`}>
      {!activated ? (
        <button
          type="button"
          onClick={() => setActivated(true)}
          aria-label={`Play ${title}`}
          className="group relative w-full h-full flex items-center justify-center text-left cursor-pointer focus:outline-none"
        >
          {/* Poster Thumbnail */}
          <img
            src={thumbnailUrl}
            alt={title}
            onError={() => setThumbFailed(true)}
            className="w-full h-full object-cover opacity-85 group-hover:opacity-95 group-hover:scale-[1.01] transition-all duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/30" />

          {/* Center Play Action */}
          <div className="relative z-10 flex flex-col items-center gap-3">
            <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#2E7D4E] text-white flex items-center justify-center shadow-2xl ring-4 ring-white/30 group-hover:scale-105 group-hover:bg-[#1B4D2F] transition-all duration-200">
              <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1" />
            </span>
            <span className="px-3.5 py-1 rounded-full bg-black/70 backdrop-blur-xs text-white text-xs font-bold border border-white/20">
              {resumeSeconds > 10 ? `Resume from ${formatSec(Math.floor(resumeSeconds))}` : 'Play Lecture'}
            </span>
          </div>

          {/* Bottom Title & Duration Overlay */}
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
                <CheckCircle2 className="w-3 h-3" />
                Verified NCERT 2026-27 Lecture
              </span>
              <h3 className="text-sm sm:text-base font-bold text-white line-clamp-1">
                {title}
              </h3>
            </div>
            {duration && (
              <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/70 text-white text-xs font-semibold">
                <Clock className="w-3 h-3" />
                {duration}
              </span>
            )}
          </div>
        </button>
      ) : (
        <>
          <div ref={containerRef} className="w-full h-full" />

          {/* Loading Shimmer Overlay */}
          {isLoading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0F1B14]/90 text-white pointer-events-none">
              <Loader2 className="w-9 h-9 text-[#78B98A] animate-spin mb-2" />
              <p className="text-xs font-semibold text-white/90">Loading verified lecture...</p>
            </div>
          )}

          {/* Error Recovery Overlay */}
          {hasError && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#131F18]/95 text-white p-6 text-center gap-3">
              <AlertTriangle className="w-8 h-8 text-amber-400" />
              <div>
                <p className="text-sm font-bold">Playback could not start inline</p>
                <p className="text-xs text-white/75 mt-1">
                  This video embed was interrupted or restricted by the browser network.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
                <button
                  type="button"
                  onClick={() => setRetryNonce((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E7D4E] text-white text-xs font-bold hover:bg-[#1B4D2F] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Player
                </button>
                <a
                  href={`https://www.youtube.com/watch?v=${ytId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 text-white text-xs font-bold hover:bg-white/20 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Watch on YouTube
                </a>
              </div>
            </div>
          )}

          {/* Subtle status indicator when active */}
          {watchedSecondsDisplay > 0 && !hasError && !isLoading && (
            <span className="sr-only">Playback position {watchedSecondsDisplay}s</span>
          )}
        </>
      )}
    </div>
  );
}
