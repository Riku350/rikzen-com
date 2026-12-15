import { Link } from 'react-router-dom';
import { ArrowRight, Check, Code2, Database, Layers, Shield } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { BRAND_ASSETS, COMPANY_DEFAULTS, PROCESS_STAGES } from '../data/defaults';
import { ResilientImage } from '../components/ResilientImage';

const PRINCIPLES = [
  {
    icon: Layers,
    title: 'Clear, Easy-to-Use Software',
    description:
      'We build clean screens that business owners and staff can learn quickly without complex training.',
  },
  {
    icon: Database,
    title: 'Organized Business Data',
    description:
      'Bookings, student fees, orders, and customer records stay accurate and easy to find in structured databases.',
  },
  {
    icon: Shield,
    title: 'Practical Security Built In',
    description:
      'Role-based logins, validated forms, and separated private data protect your business and customers.',
  },
  {
    icon: Code2,
    title: 'Direct Founder Support',
    description:
      'You work directly with our team from initial planning through launch and ongoing updates.',
  },
];

export function AboutPage() {
  const { services, projects, reviews, settings } = useSiteData();

  return (
    <div className="bg-white">
      {/* Intro Split */}
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-[#E63946]">About RIKZEN</p>
            <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
              Simple, Dependable Software Built for Growing Businesses
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed">
              Founded by <strong className="font-semibold text-slate-900">{COMPANY_DEFAULTS.founder}</strong>{' '}
              in <strong className="font-semibold text-slate-900">{settings.location}</strong>,{' '}
              {settings.companyName || 'RIKZEN'} builds business websites, hotel and restaurant
              management systems, school and coaching software, e-commerce stores, and custom web
              applications.
            </p>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Our mission is straightforward: replace messy manual paperwork and slow websites with
              clean, reliable software that saves time every day and helps organizations grow with
              confidence.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/request-quote"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors whitespace-nowrap"
              >
                <span>Start Your Project</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border border-[#2563EB]/30 bg-white text-[#2563EB] hover:bg-[#EFF6FF] transition-colors whitespace-nowrap"
              >
                Explore Services
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white aspect-[4/3]">
              <ResilientImage
                src={BRAND_ASSETS.studioOffice}
                alt="RIKZEN software workspace"
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Metrics Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="text-3xl font-bold tabular-nums text-slate-900">{services.length}</p>
            <p className="mt-1 text-sm text-slate-600">Service Categories</p>
          </div>
          <div>
            <p className="text-3xl font-bold tabular-nums text-slate-900">{projects.length}</p>
            <p className="mt-1 text-sm text-slate-600">Published Projects</p>
          </div>
          <div>
            <p className="text-3xl font-bold tabular-nums text-slate-900">{reviews.length}</p>
            <p className="mt-1 text-sm text-slate-600">Approved Client Reviews</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{COMPANY_DEFAULTS.founder}</p>
            <p className="mt-1 text-sm text-slate-600">Founder · {settings.location}</p>
          </div>
        </div>
      </section>

      {/* Mission & Principles */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-blue-600">Our Mission</p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            How We Approach Every Project
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Whether you run a hotel, a school, a coaching institute, a retail shop, or a growing
            company, we focus on practical results over complicated buzzwords.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {PRINCIPLES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7 hover:border-[#F472B6] transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center border border-[#F472B6]/25">
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Development Process */}
      <section className="border-t border-slate-200 rikzen-soft-band">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#E63946]">Development Process</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Four Simple Steps From Idea to Launch
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              You stay informed at every stage with clear timelines and working previews.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROCESS_STAGES.map((stage) => (
              <div
                key={stage.step}
                className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-blue-600 tabular-nums">
                    Step {stage.step}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-slate-900">{stage.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{stage.summary}</p>
                </div>
                <ul className="mt-5 pt-4 border-t border-slate-100 space-y-2">
                  {stage.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2 text-xs text-slate-700">
                      <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
