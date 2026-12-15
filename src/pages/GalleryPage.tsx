import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Image as ImageIcon, Play, X } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { ResilientImage } from '../components/ResilientImage';
import { isSafeHttpUrl } from '../lib/validation';
import type { GalleryItem } from '../types/rikzen';

const PAGE_SIZE = 12;

export function GalleryPage() {
  const { gallery, loading } = useSiteData();
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [activeMedia, setActiveMedia] = useState<GalleryItem | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const item of gallery) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set);
  }, [gallery]);

  const filtered = useMemo(() => {
    return gallery.filter((item) => {
      const typeOk = mediaFilter === 'all' || item.mediaType === mediaFilter;
      const catOk = categoryFilter === 'All' || item.category === categoryFilter;
      return typeOk && catOk;
    });
  }, [gallery, mediaFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <p className="text-sm font-semibold text-[#E63946]">Gallery</p>
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-3xl">
            Photos &amp; Demo Videos
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Lightweight showcase of screenshots and demo walkthroughs. Videos load only when you open
            them.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        {/* Filters */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-8 border-b border-slate-200">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
            {(
              [
                { key: 'all', label: 'All Media' },
                { key: 'image', label: 'Photos' },
                { key: 'video', label: 'Videos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setMediaFilter(tab.key);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mediaFilter === tab.key
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    categoryFilter === cat
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Media Grid */}
        {loading ? (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[16/10] rounded-xl bg-slate-100 border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : paginated.length > 0 ? (
          <>
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginated.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMedia(item)}
                  className="group text-left rounded-xl overflow-hidden border border-slate-200 bg-white hover:border-[#F472B6] transition-colors cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
                    {item.mediaType === 'video' ? (
                      <>
                        {item.thumbnailUrl ? (
                          <ResilientImage
                            src={item.thumbnailUrl}
                            alt={item.title}
                            fallbackTitle={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-300">
                            <Film className="w-9 h-9 opacity-80" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center">
                          <span className="w-11 h-11 rounded-full bg-[#E63946] text-white flex items-center justify-center shadow-md">
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          </span>
                        </div>
                      </>
                    ) : (
                      <ResilientImage
                        src={item.mediaUrl}
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-medium text-blue-600">
                      {item.category} · {item.mediaType === 'video' ? 'Video' : 'Photo'}
                    </p>
                    <h2 className="mt-1.5 text-base font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {item.title}
                    </h2>
                    {item.description && (
                      <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  Previous
                </button>
                <span className="px-3 text-sm tabular-nums text-slate-600">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-12 text-center max-w-2xl mx-auto">
            <ImageIcon className="w-8 h-8 text-blue-600 mx-auto" strokeWidth={1.6} />
            <h2 className="mt-4 text-xl font-semibold text-slate-900">
              {gallery.length === 0 ? 'Gallery Media Coming Soon' : 'No Matching Media Items'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {gallery.length === 0
                ? 'Photos and demo videos added in the RIKZEN Admin Panel will appear here automatically.'
                : 'Adjust your filter settings to view available photos and videos.'}
            </p>
            <div className="mt-6">
              {gallery.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setMediaFilter('all');
                    setCategoryFilter('All');
                  }}
                  className="px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
                >
                  Show All Media
                </button>
              ) : (
                <Link
                  to="/services"
                  className="inline-flex px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                >
                  View Services
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Full-Screen Media Lightbox — videos mount only on click */}
      {activeMedia && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeMedia.title}
          className="fixed inset-0 z-50 bg-slate-950/92 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setActiveMedia(null)}
        >
          <button
            type="button"
            onClick={() => setActiveMedia(null)}
            aria-label="Close media preview"
            className="absolute top-5 right-5 w-10 h-10 rounded-lg bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="max-w-5xl w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-xl overflow-hidden bg-black flex items-center justify-center max-h-[78vh]">
              {activeMedia.mediaType === 'video' && isSafeHttpUrl(activeMedia.mediaUrl) ? (
                <video
                  src={activeMedia.mediaUrl}
                  controls
                  preload="metadata"
                  className="max-w-full max-h-[78vh]"
                />
              ) : (
                <img
                  src={activeMedia.mediaUrl}
                  alt={activeMedia.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[78vh] object-contain"
                />
              )}
            </div>
            <div className="text-white">
              <p className="text-xs text-slate-300">
                {activeMedia.category} · {activeMedia.mediaType === 'video' ? 'Video' : 'Photo'}
              </p>
              <h3 className="mt-1 text-lg font-semibold">{activeMedia.title}</h3>
              {activeMedia.description && (
                <p className="mt-1 text-sm text-slate-300">{activeMedia.description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
