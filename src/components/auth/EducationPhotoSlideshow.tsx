'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';

export interface SlideshowSlide {
  src: string;
  alt: string;
  caption?: string;
}

interface EducationPhotoSlideshowProps {
  slides: SlideshowSlide[];
  ariaLabel?: string;
  className?: string;
  intervalMs?: number;
}

export function EducationPhotoSlideshow({
  slides,
  ariaLabel = 'Educational environment slideshow',
  className = '',
  intervalMs = 4000,
}: EducationPhotoSlideshowProps) {
  const slideCount = slides.length;
  const [activeIdx, setActiveIdx] = useState(0);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isHoveredRef = useRef(false);

  const clearAutoplayTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startAutoplayTimer = useCallback(() => {
    clearAutoplayTimer();
    if (slideCount <= 1 || isHoveredRef.current) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    timerRef.current = setInterval(() => {
      setActiveIdx((current) => (current + 1) % slideCount);
    }, intervalMs);
  }, [clearAutoplayTimer, slideCount, intervalMs]);

  useEffect(() => {
    if (slideCount <= 1) return;

    startAutoplayTimer();

    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearAutoplayTimer();
      } else {
        startAutoplayTimer();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearAutoplayTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [slideCount, startAutoplayTimer, clearAutoplayTimer]);

  const handleSelectSlide = (targetIndex: number) => {
    if (targetIndex < 0 || targetIndex >= slideCount) return;
    setActiveIdx(targetIndex);
    startAutoplayTimer();
  };

  if (slideCount === 0) return null;

  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none bg-[#18261E] ${className}`}
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      data-active-slide={activeIdx}
      onMouseEnter={() => {
        isHoveredRef.current = true;
        clearAutoplayTimer();
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        startAutoplayTimer();
      }}
    >
      {slides.map((slide, index) => {
        const isActive = index === activeIdx;
        const hasFailed = Boolean(failedSrcs[slide.src]);

        return (
          <div
            key={slide.src}
            aria-hidden={!isActive}
            className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {hasFailed ? (
              <div className="w-full h-full bg-gradient-to-br from-[#EEF7F0] via-[#E2EEE5] to-[#D4E6D9] flex items-center justify-center p-6 text-center">
                <span className="text-xs font-semibold text-[#1B4D2F]">{slide.alt}</span>
              </div>
            ) : (
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={index === 0}
                loading={index === 0 ? undefined : 'eager'}
                sizes="(max-width: 1024px) 100vw, 560px"
                onError={() => setFailedSrcs((prev) => ({ ...prev, [slide.src]: true }))}
                className={`object-cover object-center select-none transition-transform duration-1000 ease-out motion-reduce:transition-none ${
                  isActive ? 'scale-100' : 'scale-[1.02]'
                }`}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#18261E]/55 via-transparent to-transparent pointer-events-none" />
          </div>
        );
      })}

      {/* Slide Caption & Clickable Indicators */}
      <div className="absolute bottom-3 left-3.5 right-3.5 z-20 flex items-center justify-between gap-3">
        {slides[activeIdx]?.caption ? (
          <span className="text-[11px] font-medium text-white/95 bg-[#18261E]/55 backdrop-blur-xs px-2.5 py-1 rounded-lg truncate">
            {slides[activeIdx].caption}
          </span>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-1.5 bg-[#18261E]/45 backdrop-blur-xs px-2 py-1.5 rounded-full shrink-0">
          {slides.map((slide, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={slide.src}
                type="button"
                onClick={() => handleSelectSlide(idx)}
                aria-label={`View slide ${idx + 1}`}
                aria-current={active ? 'true' : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  active ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/85'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
