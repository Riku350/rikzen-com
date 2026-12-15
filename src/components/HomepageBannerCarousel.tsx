import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Pause, Play } from 'lucide-react';
import { isSafeHttpUrl } from '../lib/validation';
import type {
  BannerImagePosition,
  BannerObjectFit,
  HomepageBannerItem,
} from '../types/rikzen';

export type BannerPreviewMode = 'responsive' | 'desktop' | 'tablet' | 'mobile';

export interface ImageOnlyBannerSlide {
  id: string;
  title?: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  desktopWidth?: number;
  desktopHeight?: number;
  mobileWidth?: number;
  mobileHeight?: number;
  objectFit?: BannerObjectFit;
  imagePosition?: BannerImagePosition;
}

interface HomepageBannerCarouselProps {
  banners: ImageOnlyBannerSlide[] | HomepageBannerItem[];
  previewMode?: BannerPreviewMode;
  autoPlay?: boolean;
  autoPlayIntervalMs?: number;
}

const IMAGE_POSITION_CLASS: Record<BannerImagePosition, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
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

function useViewportKind(enabled: boolean): 'desktop' | 'tablet' | 'mobile' {
  const [kind, setKind] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const evaluate = () => {
      const w = window.innerWidth;
      if (w < 768) {
        setKind('mobile');
      } else if (w < 1024) {
        setKind('tablet');
      } else {
        setKind('desktop');
      }
    };
    evaluate();
    window.addEventListener('resize', evaluate);
    return () => window.removeEventListener('resize', evaluate);
  }, [enabled]);

  return kind;
}

export function HomepageBannerCarousel({
  banners,
  previewMode = 'responsive',
  autoPlay = true,
  autoPlayIntervalMs = 5500,
}: HomepageBannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [measuredDims, setMeasuredDims] = useState<
    Record<string, { width: number; height: number }>
  >({});

  const prefersReducedMotion = useReducedMotion();
  const viewportKind = useViewportKind(previewMode === 'responsive');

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

  const activeDevice: 'desktop' | 'tablet' | 'mobile' =
    previewMode === 'responsive' ? viewportKind : previewMode;
  const isMobileRender = activeDevice === 'mobile';

  const resolveSlideMedia = (banner: ImageOnlyBannerSlide) => {
    const rawMobile = (banner.mobileImageUrl || '').trim();
    const rawDesktop = (banner.desktopImageUrl || '').trim();
    const useMobile =
      isMobileRender && rawMobile.length > 0 && isSafeHttpUrl(rawMobile) && !failedUrls[rawMobile];

    const url = useMobile
      ? rawMobile
      : rawDesktop.length > 0 && isSafeHttpUrl(rawDesktop) && !failedUrls[rawDesktop]
        ? rawDesktop
        : '';

    const storedW = useMobile ? banner.mobileWidth : banner.desktopWidth;
    const storedH = useMobile ? banner.mobileHeight : banner.desktopHeight;
    const measured = url ? measuredDims[url] : undefined;

    const width = measured?.width || (storedW && storedW > 0 ? storedW : 0);
    const height = measured?.height || (storedH && storedH > 0 ? storedH : 0);

    return { url, width, height };
  };

  const activeBanner = banners[safeIndex];
  const activeMedia = resolveSlideMedia(activeBanner);

  // Automatic responsive height derived from the active image's natural aspect ratio & device
  const fallbackRatio = isMobileRender ? 4 / 3 : 16 / 7;
  const effectiveRatio =
    activeMedia.width > 0 && activeMedia.height > 0
      ? activeMedia.width / activeMedia.height
      : fallbackRatio;

  const maxHeightClass =
    previewMode === 'mobile'
      ? 'max-h-[460px]'
      : previewMode === 'tablet'
        ? 'max-h-[420px]'
        : previewMode === 'desktop'
          ? 'max-h-[460px]'
          : activeDevice === 'mobile'
            ? 'max-h-[75vh]'
            : activeDevice === 'tablet'
              ? 'max-h-[68vh]'
              : 'max-h-[82vh]';

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % banners.length);
  };

  const markUrlFailed = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const recordDimensions = (url: string, width: number, height: number) => {
    if (!url || width <= 0 || height <= 0) return;
    setMeasuredDims((prev) => {
      const existing = prev[url];
      if (existing && existing.width === width && existing.height === height) return prev;
      return { ...prev, [url]: { width, height } };
    });
  };

  return (
    <div
      role="region"
      aria-roledescription={banners.length > 1 ? 'carousel' : undefined}
      aria-label="RIKZEN Homepage Banner"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="w-full bg-white select-none"
    >
      {/* Pure Image-Only Full-Width Frame — Zero Text, Zero Buttons, Zero Overlays */}
      <div
        className={`relative w-full overflow-hidden bg-slate-50 transition-[aspect-ratio] duration-300 ${maxHeightClass}`}
        style={{ aspectRatio: `${effectiveRatio}` }}
      >
        {banners.map((banner, idx) => {
          const isCurrent = idx === safeIndex;
          const { url } = resolveSlideMedia(banner);
          const fitClass = banner.objectFit === 'cover' ? 'object-cover' : 'object-contain';
          const posClass = IMAGE_POSITION_CLASS[banner.imagePosition || 'center'] || 'object-center';

          return (
            <div
              key={banner.id || idx}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 w-full h-full transition-opacity duration-500 ease-out flex items-center justify-center ${
                isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {url ? (
                <img
                  src={url}
                  alt={banner.title?.trim() || `RIKZEN banner ${idx + 1}`}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  onLoad={(e) =>
                    recordDimensions(
                      url,
                      e.currentTarget.naturalWidth,
                      e.currentTarget.naturalHeight,
                    )
                  }
                  onError={() => markUrlFailed(url)}
                  className={`w-full h-full block ${fitClass} ${posClass}`}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-300"
                >
                  <ImageIcon className="w-10 h-10" strokeWidth={1.4} />
                </div>
              )}
            </div>
          );
        })}

        {/* Icon-Only Prev / Next Arrows (Only when multiple banners exist — zero text over image) */}
        {banners.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/85 hover:bg-white border border-slate-200/80 text-slate-800 shadow-sm transition-colors absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/85 hover:bg-white border border-slate-200/80 text-slate-800 shadow-sm transition-colors absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Minimal External Pagination Bar Below Image (Only when multiple banners exist) */}
      {banners.length > 1 && (
        <div className="bg-white border-t border-slate-100 px-4 py-2.5">
          <div className="max-w-6xl mx-auto flex items-center justify-center gap-3">
            <div className="flex items-center gap-2" role="tablist" aria-label="Banner slides">
              {banners.map((b, i) => {
                const selected = i === safeIndex;
                return (
                  <button
                    key={b.id || i}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`Show banner ${i + 1}`}
                    onClick={() => setActiveIndex(i)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      selected
                        ? 'w-7 bg-[#E63946]'
                        : 'w-2 bg-slate-300 hover:bg-[#F472B6]'
                    }`}
                  />
                );
              })}
            </div>

            {autoPlay && !prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                aria-label={userPaused ? 'Resume automatic carousel' : 'Pause automatic carousel'}
                className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-slate-200 bg-white text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
              >
                {userPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
