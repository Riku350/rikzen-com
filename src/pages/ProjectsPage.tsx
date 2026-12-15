import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, FolderOpen, Search } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { ResilientImage } from '../components/ResilientImage';
import { isSafeHttpUrl } from '../lib/validation';

const PAGE_SIZE = 9;

export function ProjectsPage() {
  const { projects, loading } = useSiteData();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const categories = useMemo(() => {
    const unique = new Set<string>(['All']);
    for (const p of projects) {
      if (p.category) unique.add(p.category);
    }
    return Array.from(unique);
  }, [projects]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const catOk = selectedCategory === 'All' || p.category === selectedCategory;
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.techStack.some((t) => t.toLowerCase().includes(q));
      return catOk && searchOk;
    });
  }, [projects, selectedCategory, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <p className="text-sm font-semibold text-[#E63946]">Projects</p>
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-3xl">
            Our Work
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Real websites, management systems, and custom applications published directly by RIKZEN.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        {/* Category Filter + Search */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pb-8 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-100 border border-slate-200">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search projects..."
              aria-label="Search projects"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        {/* Loading / Populated / Genuine Empty State */}
        {loading ? (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden animate-pulse"
              >
                <div className="aspect-[16/10] bg-slate-100" />
                <div className="p-6 space-y-3">
                  <div className="h-3 w-24 bg-slate-100 rounded" />
                  <div className="h-5 w-3/4 bg-slate-100 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : paginated.length > 0 ? (
          <>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginated.map((project) => (
                <article
                  key={project.id}
                  className="rounded-xl overflow-hidden border border-slate-200 bg-white hover:border-[#F472B6] transition-colors flex flex-col"
                >
                  <Link
                    to={`/projects/${project.id}`}
                    className="block aspect-[16/10] overflow-hidden bg-slate-100 border-b border-slate-100"
                  >
                    <ResilientImage
                      src={project.coverImage}
                      alt={project.title}
                      fallbackTitle={project.title}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-medium text-blue-600">
                        {project.category}
                        {project.completionDate ? ` · ${project.completionDate}` : ''}
                      </p>
                      <h2 className="mt-2 text-lg font-semibold text-slate-900">
                        <Link
                          to={`/projects/${project.id}`}
                          className="hover:text-blue-600 transition-colors"
                        >
                          {project.title}
                        </Link>
                      </h2>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                        {project.description}
                      </p>
                      {project.techStack.length > 0 && (
                        <p className="mt-3 text-xs text-slate-500 truncate">
                          {project.techStack.slice(0, 5).join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <Link
                        to={`/projects/${project.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      {project.liveDemoUrl && isSafeHttpUrl(project.liveDemoUrl) && (
                        <a
                          href={project.liveDemoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                        >
                          <span>Live Demo</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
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
            <FolderOpen className="w-8 h-8 text-blue-600 mx-auto" strokeWidth={1.6} />
            <h2 className="mt-4 text-xl font-semibold text-slate-900">
              {projects.length === 0
                ? 'No Published Projects Yet'
                : 'No Projects Match Your Search'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {projects.length === 0
                ? 'RIKZEN only displays genuine client projects published through our Admin Panel. Start your project with us or explore our services.'
                : 'Try clearing your search term or selecting All categories.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {projects.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                  className="px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
                >
                  Clear Filters
                </button>
              ) : (
                <>
                  <Link
                    to="/request-quote"
                    className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors"
                  >
                    Start Your Project
                  </Link>
                  <Link
                    to="/services"
                    className="px-5 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                  >
                    View Services
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
