import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Star } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { BRAND_ASSETS, COMPANY_DEFAULTS, PROCESS_STAGES } from '../data/defaults';
import { ResilientImage } from '../components/ResilientImage';
import { ServiceIcon } from '../components/ServiceIcon';

export function HomePage() {
  const { services, projects, reviews, settings } = useSiteData();

  const homeServices = services.slice(0, 8);
  const featuredProjects = projects.filter((p) => p.featured).slice(0, 3);
  const displayedProjects = featuredProjects.length > 0 ? featuredProjects : projects.slice(0, 3);
  const previewReviews = reviews.slice(0, 3);

  return (
    <div>
      {/* 1. SINGLE MAIN HERO SECTION */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-sm font-medium text-blue-600">
                {settings.companyName || 'RIKZEN'} · {settings.location}
              </p>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
                {settings.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {settings.heroSubtitle}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/request-quote"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Start Your Project</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/projects"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-lg text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  View Our Projects
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-[16/10]">
                <ResilientImage
                  src={BRAND_ASSETS.heroWorkspace}
                  alt="RIKZEN clean modern software workspace"
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Quiet Real Database Summary Row */}
          <div className="mt-14 pt-8 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">{services.length}</p>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">Software Services</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">{projects.length}</p>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">Published Projects</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">{reviews.length}</p>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">Client Reviews</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                {COMPANY_DEFAULTS.founder}
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">Founder · {settings.location}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SERVICES SECTION (8 Clean Simple Cards) */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-blue-600">Services</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Practical Software Solutions for Everyday Business
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600">
                Clear, dependable websites and management systems built around how your business actually operates.
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              <span>All services</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {homeServices.map((service) => (
              <Link
                key={service.id}
                to={`/services/${service.slug}`}
                className="group rounded-xl border border-slate-200 bg-white p-6 hover:border-blue-300 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <ServiceIcon slug={service.slug} className="w-5 h-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {service.shortDescription}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-blue-600">
                  Learn more
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. PROJECTS SECTION */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-blue-600">Portfolio</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Selected Work
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Real websites and software systems delivered by RIKZEN.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              <span>View all projects</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {displayedProjects.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {displayedProjects.map((project) => (
                <article
                  key={project.id}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-slate-100 border-b border-slate-100">
                    <ResilientImage
                      src={project.coverImage}
                      alt={project.title}
                      fallbackTitle={project.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {project.category}
                        {project.completionDate ? ` · ${project.completionDate}` : ''}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold text-slate-900">
                        {project.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100">
                      <Link
                        to={`/projects/${project.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="max-w-xl">
                <h3 className="text-base font-semibold text-slate-900">
                  Only genuine client projects are displayed here
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Projects added through the RIKZEN Admin Panel appear automatically with screenshots,
                  categories, and live previews.
                </p>
              </div>
              <Link
                to="/request-quote"
                className="px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                Start Your Project
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 4. ABOUT & SIMPLE PROCESS OVERVIEW */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-sm font-medium text-blue-600">About RIKZEN</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Straightforward Engineering You Can Count On
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Founded by {COMPANY_DEFAULTS.founder} in {settings.location}, RIKZEN helps local
                businesses, hotels, restaurants, schools, coaching institutes, and startups replace
                manual work with clean, reliable digital tools.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-5 text-sm font-medium">
                <Link to="/about" className="text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
                  <span>More about us</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/process" className="text-slate-700 hover:text-slate-900">
                  See how we work
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-white aspect-[4/3]">
                <ResilientImage
                  src={BRAND_ASSETS.studioOffice}
                  alt="RIKZEN bright minimalist office"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-4">
            {PROCESS_STAGES.map((stage) => (
              <div key={stage.step} className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold text-blue-600 tabular-nums">{stage.step}.</p>
                <h3 className="mt-2 text-base font-semibold text-slate-900">{stage.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{stage.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. GENUINE CLIENT REVIEWS */}
      <section className="bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-blue-600">Client Reviews</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                What Clients Say
              </h2>
            </div>
            <Link
              to="/reviews"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              <span>Read &amp; submit reviews</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {previewReviews.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {previewReviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-4 text-sm text-slate-700 leading-relaxed">
                      &ldquo;{review.reviewText}&rdquo;
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{review.name}</p>
                      {review.verified && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{review.projectName}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <div className="max-w-xl">
                <p className="text-base font-semibold text-slate-900">No published reviews yet</p>
                <p className="mt-1 text-sm text-slate-600">
                  We publish only genuine client reviews after verification—never fabricated testimonials.
                </p>
              </div>
              <Link
                to="/reviews"
                className="px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                Write a Review
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
