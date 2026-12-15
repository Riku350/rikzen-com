import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronDown, ExternalLink, Search, Star } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { BRAND_ASSETS, COMPANY_DEFAULTS, PROCESS_STAGES } from '../data/defaults';
import { formatWhatsAppUrl, isSafeHttpUrl } from '../lib/validation';
import { HomepageBannerCarousel } from '../components/HomepageBannerCarousel';
import { ResilientImage } from '../components/ResilientImage';
import { ServiceIcon } from '../components/ServiceIcon';
import { WhatsAppBrandIcon } from '../components/SocialBrandIcons';

export function HomePage() {
  const { services, projects, reviews, settings, aiKnowledge, homepageBanners } = useSiteData();
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const homeServices = services.slice(0, 8);
  const featuredProjects = projects.filter((p) => p.featured).slice(0, 3);
  const displayedProjects = featuredProjects.length > 0 ? featuredProjects : projects.slice(0, 3);
  const previewReviews = reviews.slice(0, 3);
  const previewFaqs = aiKnowledge.slice(0, 4);
  const hasPublishedBanners = homepageBanners.length > 0;

  return (
    <div className="bg-white">
      {/* 1. DYNAMIC HOMEPAGE BANNER OR CLEAN FALLBACK HERO */}
      {hasPublishedBanners ? (
        <section className="bg-white border-b border-slate-200">
          <HomepageBannerCarousel banners={homepageBanners} />

          {/* Quiet Live Database Summary Strip */}
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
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
                <p className="mt-1 text-xs sm:text-sm text-slate-500">Verified Reviews</p>
              </div>
              <div>
                <p className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                  {COMPANY_DEFAULTS.founder}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  Founder · {settings.location}
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="rikzen-soft-header border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#E63946]">
                  <span className="w-2 h-2 rounded-full bg-[#F472B6]" />
                  <span>
                    {settings.companyName || 'RIKZEN'} · {settings.location}
                  </span>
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
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Start Your Project</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/projects"
                    className="inline-flex items-center justify-center px-6 py-3 rounded-lg text-sm font-semibold text-[#2563EB] bg-white border border-blue-200 hover:border-[#2563EB] hover:bg-blue-50/50 transition-colors whitespace-nowrap shrink-0"
                  >
                    View Our Projects
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-pink-200/70 bg-white aspect-[16/10] shadow-sm">
                  <ResilientImage
                    src={BRAND_ASSETS.heroWorkspace}
                    alt="RIKZEN clean modern software workspace"
                    loading="eager"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Quiet Real Database Summary */}
            <div className="mt-14 pt-8 border-t border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-6">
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
                <p className="mt-1 text-xs sm:text-sm text-slate-500">Verified Reviews</p>
              </div>
              <div>
                <p className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                  {COMPANY_DEFAULTS.founder}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  Founder · {settings.location}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. SERVICES SECTION (8 Clean Simple Cards) */}
      <section className="rikzen-soft-band border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#E63946]">Services</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Practical Software Solutions for Everyday Business
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600">
                Clear, dependable websites and management systems built around how your business actually operates.
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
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
                className="group rounded-xl border border-slate-200 bg-white p-6 hover:border-[#F472B6] hover:-translate-y-0.5 transition-all duration-150 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
                    <ServiceIcon slug={service.slug} className="w-5 h-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-[#2563EB] transition-colors">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {service.shortDescription}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-[#2563EB]">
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
              <p className="text-sm font-semibold text-[#E63946]">Portfolio</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Selected Work
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Real websites and software systems delivered by RIKZEN.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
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
                  className="rounded-xl border border-slate-200 bg-white hover:border-[#F472B6] transition-colors overflow-hidden flex flex-col"
                >
                  <Link
                    to={`/projects/${project.id}`}
                    className="block aspect-[16/10] bg-slate-100 border-b border-slate-100 overflow-hidden"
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
                      <p className="text-xs font-medium text-slate-500">
                        <span className="text-[#2563EB] font-semibold">{project.category}</span>
                        {project.completionDate ? ` · ${project.completionDate}` : ''}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold text-slate-900">
                        <Link
                          to={`/projects/${project.id}`}
                          className="hover:text-[#2563EB] transition-colors"
                        >
                          {project.title}
                        </Link>
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>
                      {project.techStack.length > 0 && (
                        <p className="mt-3 text-xs text-slate-500 truncate">
                          {project.techStack.slice(0, 4).join(' · ')}
                        </p>
                      )}
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <Link
                        to={`/projects/${project.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      {project.liveDemoUrl && isSafeHttpUrl(project.liveDemoUrl) && (
                        <a
                          href={project.liveDemoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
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
          ) : (
            <div className="mt-10 rounded-xl border border-pink-200/70 rikzen-soft-band p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="max-w-xl">
                <h3 className="text-base font-semibold text-slate-900">
                  Only genuine client projects are displayed here
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Projects added through the RIKZEN Admin Panel appear automatically with screenshots,
                  technologies, and live previews.
                </p>
              </div>
              <Link
                to="/request-quote"
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors whitespace-nowrap shrink-0"
              >
                Start Your Project
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 4. ABOUT & SIMPLE PROCESS OVERVIEW */}
      <section className="rikzen-soft-band border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-sm font-semibold text-[#E63946]">About RIKZEN</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Straightforward Engineering You Can Count On
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Founded by {COMPANY_DEFAULTS.founder} in {settings.location}, RIKZEN helps local
                businesses, hotels, restaurants, schools, coaching institutes, and startups replace
                manual work with clean, reliable digital tools.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-5 text-sm font-medium">
                <Link
                  to="/about"
                  className="text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1"
                >
                  <span>More about us</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/process" className="text-slate-700 hover:text-slate-900">
                  See how we work
                </Link>
                <Link
                  to="/track-enquiry"
                  className="text-slate-700 hover:text-[#2563EB] inline-flex items-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Track an enquiry</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-pink-200/70 bg-white aspect-[4/3]">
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
              <div
                key={stage.step}
                className="rounded-xl border border-slate-200 bg-white p-5 hover:border-[#F472B6] transition-colors"
              >
                <p className="text-xs font-semibold text-[#E63946] tabular-nums">{stage.step}.</p>
                <h3 className="mt-2 text-base font-semibold text-slate-900">{stage.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{stage.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. GENUINE CLIENT REVIEWS */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#E63946]">Client Reviews</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                What Clients Say
              </h2>
            </div>
            <Link
              to="/reviews"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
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
                  className="rounded-xl border border-slate-200 bg-white p-6 hover:border-[#F472B6] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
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
            <div className="mt-8 rounded-xl border border-pink-200/70 rikzen-soft-band p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <div className="max-w-xl">
                <p className="text-base font-semibold text-slate-900">No published reviews yet</p>
                <p className="mt-1 text-sm text-slate-600">
                  We publish only genuine client reviews after verification—never fabricated testimonials.
                </p>
              </div>
              <Link
                to="/reviews"
                className="px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-900 hover:border-[#F472B6] transition-colors whitespace-nowrap shrink-0"
              >
                Write a Review
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 6. QUICK FAQ ACCORDION & DIRECT CONTACT SHORTCUTS */}
      <section className="rikzen-soft-band">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-sm font-semibold text-[#E63946]">Common Questions</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Answers Before You Start
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Need a quick recommendation in English or हिन्दी? Use RIKZEN AI in the bottom-right
                corner, message us on WhatsApp, or start our guided project enquiry.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href={formatWhatsAppUrl(
                    settings.whatsappNumber,
                    'Hello RIKZEN, I have a question about starting a website or software project.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:border-[#25D366] transition-colors whitespace-nowrap"
                >
                  <WhatsAppBrandIcon className="w-5 h-5 shrink-0" />
                  <span>WhatsApp Us</span>
                </a>
                <Link
                  to="/request-quote"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors whitespace-nowrap"
                >
                  <span>Get a Quote</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/faq"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] px-2 py-2"
                >
                  <span>All FAQs</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white divide-y divide-slate-200 px-6">
              {previewFaqs.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.id} className="py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-semibold text-slate-900">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                          isOpen ? 'rotate-180 text-[#2563EB]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 pr-6 text-sm text-slate-600 leading-relaxed">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
