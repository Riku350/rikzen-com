import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { formatWhatsAppUrl } from '../lib/validation';
import { ServiceIcon } from '../components/ServiceIcon';
import { WhatsAppBrandIcon } from '../components/SocialBrandIcons';

export function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { services, settings } = useSiteData();

  const service = services.find((s) => s.slug === slug || s.id === slug);

  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-24 text-center">
        <h1 className="text-3xl font-bold text-slate-900">Service Not Found</h1>
        <p className="mt-3 text-base text-slate-600">
          The service you are looking for could not be found. Browse all RIKZEN services below.
        </p>
        <Link
          to="/services"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Services</span>
        </Link>
      </div>
    );
  }

  const related = services
    .filter((s) => s.id !== service.id && s.sector === service.sector)
    .slice(0, 3);

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Services</span>
          </Link>

          <div className="mt-6 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center border border-[#F472B6]/30">
              <ServiceIcon slug={service.slug} className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#E63946]">{service.sector}</p>
          </div>

          <h1 className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
            {service.title}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
            {service.shortDescription}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              to={`/request-quote?category=${encodeURIComponent(service.title)}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors whitespace-nowrap"
            >
              <span>Request a Quote</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={formatWhatsAppUrl(
                settings.whatsappNumber,
                `Hello RIKZEN, I am interested in ${service.title}. Please share more details.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-900 hover:border-[#25D366] transition-colors whitespace-nowrap"
            >
              <WhatsAppBrandIcon className="w-5 h-5 shrink-0" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-12">
        {/* Overview */}
        <section>
          <h2 className="text-2xl font-bold text-slate-900">How It Helps Your Business</h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            {service.fullDescription}
          </p>
        </section>

        {/* Benefits & Deliverables */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
            <h2 className="text-lg font-semibold text-slate-900">Key Benefits</h2>
            <ul className="mt-4 space-y-3">
              {service.benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm text-slate-700">
                  <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
            <h2 className="text-lg font-semibold text-slate-900">What Is Included</h2>
            <ul className="mt-4 space-y-3">
              {service.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
                  <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Related Services */}
        {related.length > 0 && (
          <section className="pt-10 border-t border-slate-200">
            <h2 className="text-xl font-bold text-slate-900">
              More in {service.sector}
            </h2>
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
              {related.map((rel) => (
                <Link
                  key={rel.id}
                  to={`/services/${rel.slug}`}
                  className="rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-600/50 transition-colors"
                >
                  <h3 className="text-base font-semibold text-slate-900">{rel.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2">
                    {rel.shortDescription}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
