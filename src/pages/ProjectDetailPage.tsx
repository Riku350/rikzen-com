import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink, X } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { fetchProjectById, fetchProjectMedia } from '../lib/firestoreService';
import { ResilientImage } from '../components/ResilientImage';
import { WhatsAppBrandIcon } from '../components/SocialBrandIcons';
import { formatWhatsAppUrl, isSafeHttpUrl } from '../lib/validation';
import type { ProjectItem, ProjectMediaItem } from '../types/rikzen';

const STATUS_LABELS: Record<ProjectItem['status'], string> = {
  completed: 'Completed',
  in_progress: 'In Progress',
  maintenance: 'Active Maintenance',
};

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { projects, settings } = useSiteData();
  const [project, setProject] = useState<ProjectItem | null>(
    () => projects.find((p) => p.id === id || p.slug === id) ?? null,
  );
  const [extraMedia, setExtraMedia] = useState<ProjectMediaItem[]>([]);
  const [loading, setLoading] = useState(!project);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    const cached = projects.find((p) => p.id === id || p.slug === id);
    if (cached) {
      setProject(cached);
      setLoading(false);
      return;
    }
    if (!id) {
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    fetchProjectById(id)
      .then((res) => {
        if (mounted) setProject(res);
      })
      .catch(() => {
        if (mounted) setProject(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id, projects]);

  useEffect(() => {
    if (!project?.id) return;
    let mounted = true;
    fetchProjectMedia(project.id)
      .then((items) => {
        if (mounted) setExtraMedia(items);
      })
      .catch(() => {
        if (mounted) setExtraMedia([]);
      });
    return () => {
      mounted = false;
    };
  }, [project?.id]);

  const galleryImages = useMemo(() => {
    if (!project) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const url of project.screenshots) {
      if (url && !seen.has(url)) {
        seen.add(url);
        list.push(url);
      }
    }
    for (const m of extraMedia) {
      if (m.mediaType === 'image' && m.url && !seen.has(m.url)) {
        seen.add(m.url);
        list.push(m.url);
      }
    }
    return list;
  }, [project, extraMedia]);

  const demoVideos = useMemo(() => {
    if (!project) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const url of project.demoVideos) {
      if (url && isSafeHttpUrl(url) && !seen.has(url)) {
        seen.add(url);
        list.push(url);
      }
    }
    for (const m of extraMedia) {
      if (m.mediaType === 'video' && m.url && isSafeHttpUrl(m.url) && !seen.has(m.url)) {
        seen.add(m.url);
        list.push(m.url);
      }
    }
    return list;
  }, [project, extraMedia]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-16 animate-pulse space-y-6">
        <div className="h-4 w-32 bg-slate-100 rounded" />
        <div className="h-10 w-2/3 bg-slate-100 rounded" />
        <div className="aspect-[16/9] bg-slate-100 rounded-xl" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-24 text-center">
        <h1 className="text-3xl font-bold text-slate-900">Project Not Found</h1>
        <p className="mt-3 text-base text-slate-600">
          This project could not be found in the RIKZEN portfolio.
        </p>
        <Link
          to="/projects"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Projects</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-12">
        <div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Projects</span>
          </Link>

          <p className="mt-6 text-sm text-slate-500">
            <span className="font-medium text-blue-600">{project.category}</span>
            <span aria-hidden="true"> · </span>
            <span>{STATUS_LABELS[project.status]}</span>
            {project.completionDate && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{project.completionDate}</span>
              </>
            )}
          </p>

          <h1 className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
            {project.title}
          </h1>

          <div className="mt-6 flex flex-wrap items-center gap-3.5">
            {project.liveDemoUrl && isSafeHttpUrl(project.liveDemoUrl) && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <span>Open Live Demo</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <Link
              to={`/request-quote?category=${encodeURIComponent(project.category)}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <span>Request Similar Project</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={formatWhatsAppUrl(
                settings.whatsappNumber,
                `Hello RIKZEN, I saw your "${project.title}" project and would like to discuss a similar solution.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-900 hover:border-[#25D366] transition-colors whitespace-nowrap"
            >
              <WhatsAppBrandIcon className="w-5 h-5 shrink-0" />
              <span>Enquire on WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Cover Image */}
        <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[16/9] bg-slate-100">
          <ResilientImage
            src={project.coverImage}
            alt={project.title}
            fallbackTitle={project.title}
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Overview & Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Project Overview</h2>
            <p className="text-base text-slate-600 leading-relaxed whitespace-pre-line">
              {project.description}
            </p>
          </div>

          <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-slate-50 p-6 space-y-5 h-fit">
            <div>
              <p className="text-xs font-medium text-slate-500">Category</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{project.category}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Status</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {STATUS_LABELS[project.status]}
              </p>
            </div>
            {project.completionDate && (
              <div>
                <p className="text-xs font-medium text-slate-500">Completed</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
                  {project.completionDate}
                </p>
              </div>
            )}
            {project.techStack.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-500">Technologies Used</p>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed">
                  {project.techStack.join(' · ')}
                </p>
              </div>
            )}
          </aside>
        </div>

        {/* Screenshots */}
        {galleryImages.length > 0 && (
          <section className="space-y-5 pt-8 border-t border-slate-200">
            <h2 className="text-xl font-bold text-slate-900">Project Gallery</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {galleryImages.map((shot, i) => (
                <button
                  key={`${shot}-${i}`}
                  type="button"
                  onClick={() => setLightboxImage(shot)}
                  className="rounded-xl overflow-hidden border border-slate-200 aspect-[16/10] bg-slate-100 cursor-pointer text-left hover:border-blue-600/50 transition-colors"
                >
                  <ResilientImage
                    src={shot}
                    alt={`${project.title} screenshot ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Demo Videos */}
        {demoVideos.length > 0 && (
          <section className="space-y-5 pt-8 border-t border-slate-200">
            <h2 className="text-xl font-bold text-slate-900">Demo Videos</h2>
            <div className="grid grid-cols-1 gap-6">
              {demoVideos.map((videoUrl, idx) => (
                <div
                  key={`${videoUrl}-${idx}`}
                  className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950"
                >
                  <video
                    src={videoUrl}
                    controls
                    preload="none"
                    className="w-full max-h-[520px]"
                  >
                    Your browser does not support video playback.
                  </video>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Screenshot Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot preview"
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Close preview"
            className="absolute top-5 right-5 w-10 h-10 rounded-lg bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Full screen screenshot preview"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-lg object-contain"
          />
        </div>
      )}
    </div>
  );
}
