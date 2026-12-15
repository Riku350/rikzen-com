import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { isInternalRoute, isSafeBannerButtonUrl, isSafeHttpUrl } from '../lib/validation';
import type {
  BannerImagePosition,
  BannerTextAlignment,
  HomepageBannerItem,
} from '../types/rikzen';

export type BannerPreviewMode = 'responsive' | 'desktop' | 'mobile';

export interface BannerSlideData {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  buttonText: string;
  buttonUrl: string;
  textAlignment: BannerTextAlignment;
  imagePosition: BannerImagePosition;
  overlayOpacity: number;
}

interface HomepageBannerCarouselProps {
  banners: BannerSlideData[] | HomepageBannerItem[];
  previewMode?: BannerPreviewMode;
  autoPlay?: boolean;
  autoPlayIntervalMs?: number;
  disableLinks?: boolean;
}

const IMAGE_POSITION_CLASS: Record<BannerImagePosition, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};

const TEXT_ALIGN_WRAPPER: Record<BannerTextAlignment, string> = {
  left: 'items-start text-left',
  center: 'items-center text-center mx-auto',
  right: 'items-end text-right ml-auto',
};

const TEXT_ALIGN_ACTIONS: Record<BannerTextAlignment, string> = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
};

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

function useIsMobileViewport(enabled: boolean): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    setIsMobile(mq.matches);
    const handler = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [enabled]);

  return isMobile;
}

export function HomepageBannerCarousel({
  banners,
  previewMode = 'responsive',
  autoPlay = true,
  autoPlayIntervalMs = 6000,
  disableLinks = false,
}: HomepageBannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const prefersReducedMotion = useReducedMotion();
  const isMobileViewport = useIsMobileViewport(previewMode === 'responsive');

  const safeIndex = banners.length > 0 ? activeIndex % banners.length : 0;

  useEffect(() => {
    if (activeIndex >= banners.length && banners.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, banners.length]);

  useEffect(() => {
    if (
      !autoPlay ||
      banners.length <= 1 ||
      isPaused ||
      userPaused ||
      prefersReducedMotion
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % banners.length);
    }, autoPlayIntervalMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, autoPlayIntervalMs, banners.length, isPaused, userPaused, prefersReducedMotion]);

  if (banners.length === 0) return null;

  const isMobileRender =
    previewMode === 'mobile' || (previewMode === 'responsive' && isMobileViewport);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % banners.length);
  };

  const markUrlFailed = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const heightClass =
    previewMode === 'mobile'
      ? 'min-h-[420px]'
      : previewMode === 'desktop'
        ? 'min-h-[380px]'
        : 'min-h-[440px] sm:min-h-[480px] lg:min-h-[540px]';

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="RIKZEN Featured Banners"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className={`relative w-full overflow-hidden bg-slate-900 select-none ${heightClass}`}
    >
      {banners.map((banner, idx) => {
        const isCurrent = idx === safeIndex;
        const rawMobile = banner.mobileImageUrl?.trim() || '';
        const rawDesktop = banner.desktopImageUrl?.trim() || '';

        const preferredUrl =
          isMobileRender && rawMobile && isSafeHttpUrl(rawMobile) && !failedUrls[rawMobile]
            ? rawMobile
            : rawDesktop && isSafeHttpUrl(rawDesktop) && !failedUrls[rawDesktop]
              ? rawDesktop
              : '';

        const overlayFraction = Math.max(0, Math.min(85, banner.overlayOpacity ?? 45)) / 100;
        const posClass = IMAGE_POSITION_CLASS[banner.imagePosition] || 'object-center';
        const alignWrapper = TEXT_ALIGN_WRAPPER[banner.textAlignment] || TEXT_ALIGN_WRAPPER.left;
        const alignActions = TEXT_ALIGN_ACTIONS[banner.textAlignment] || TEXT_ALIGN_ACTIONS.left;

        const hasValidButton =
          banner.buttonText.trim().length > 0 &&
          banner.buttonUrl.trim().length > 0 &&
          isSafeBannerButtonUrl(banner.buttonUrl.trim());

        const buttonIsInternal = hasValidButton && isInternalRoute(banner.buttonUrl.trim());

        return (
          <div
            key={banner.id || idx}
            aria-hidden={!isCurrent}
            className={`inset-0 transition-opacity duration-500 ease-out ${
              isCurrent
                ? 'relative opacity-100 z-10'
                : 'absolute opacity-0 z-0 pointer-events-none'
            } ${heightClass} flex items-center`}
          >
            {/* Background Media or Clean Brand Fallback */}
            {preferredUrl ? (
              <img
                src={preferredUrl}
                alt={banner.title || 'RIKZEN Banner'}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                onError={() => markUrlFailed(preferredUrl)}
                className={`absolute inset-0 w-full h-full object-cover ${posClass}`}
              />
            ) : (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#9D174D]"
              />
            )}

            {/* Measured Contrast Overlay Scrim */}
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background: `linear-gradient(115deg, rgba(15, 23, 42, ${Math.min(
                  0.92,
                  overlayFraction + 0.14,
                )}) 0%, rgba(15, 23, 42, ${overlayFraction}) 55%, rgba(37, 99, 235, ${
                  overlayFraction * 0.6
                }) 100%)`,
              }}
            />

            {/* Foreground Typography & CTA */}
            <div
              className={`relative z-10 w-full max-w-6xl mx-auto ${
                previewMode === 'mobile'
                  ? 'px-5 py-12'
                  : 'px-5 sm:px-8 py-16 sm:py-20 lg:py-24'
              }`}
            >
              <div className={`max-w-2xl flex flex-col ${alignWrapper}`}>
                {banner.subtitle.trim() && (
                  <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold tracking-wide text-[#F472B6] uppercase">
                    <span className="w-2 h-2 rounded-full bg-[#E63946] shrink-0" />
                    <span>{banner.subtitle}</span>
                  </p>
                )}

                <h1
                  className={`mt-3 font-bold tracking-tight text-white leading-[1.1] ${
                    previewMode === 'mobile'
                      ? 'text-2xl'
                      : 'text-3xl sm:text-5xl lg:text-[3.25rem]'
                  }`}
                >
                  {banner.title || 'Banner Heading'}
                </h1>

                {banner.description.trim() && (
                  <p
                    className={`mt-4 text-slate-100/95 leading-relaxed max-w-xl ${
                      previewMode === 'mobile' ? 'text-sm' : 'text-base sm:text-lg'
                    }`}
                  >
                    {banner.description}
                  </p>
                )}

                {hasValidButton && (
                  <div className={`mt-7 flex flex-wrap items-center gap-3 w-full ${alignActions}`}>
                    {disableLinks ? (
                      <span className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-[#E63946] shadow-sm">
                        <span>{banner.buttonText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    ) : buttonIsInternal ? (
                      <Link
                        to={banner.buttonUrl.trim()}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors shadow-sm"
                      >
                        <span>{banner.buttonText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    ) : (
                      <a
                        href={banner.buttonUrl.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors shadow-sm"
                      >
                        <span>{banner.buttonText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Carousel Controls (Only when multiple banners exist) */}
      {banners.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous banner"
            className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white backdrop-blur-sm transition-colors absolute left-4 top-1/2 -translate-y-1/2 z-20 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next banner"
            className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white backdrop-blur-sm transition-colors absolute right-4 top-1/2 -translate-y-1/2 z-20 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="absolute bottom-4 inset-x-0 z-20">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2" role="tablist" aria-label="Banner slides">
                {banners.map((b, i) => {
                  const selected = i === safeIndex;
                  return (
                    <button
                      key={b.id || i}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`Show banner ${i + 1}: ${b.title}`}
                      onClick={() => setActiveIndex(i)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        selected
                          ? 'w-7 bg-[#E63946]'
                          : 'w-2 bg-white/50 hover:bg-white/80'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous banner"
                  className="sm:hidden inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next banner"
                  className="sm:hidden inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                {autoPlay && !prefersReducedMotion && (
                  <button
                    type="button"
                    onClick={() => setUserPaused((p) => !p)}
                    aria-label={userPaused ? 'Resume automatic banner rotation' : 'Pause automatic banner rotation'}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white transition-colors cursor-pointer"
                  >
                    {userPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
