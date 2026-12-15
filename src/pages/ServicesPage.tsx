import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { ServiceIcon } from '../components/ServiceIcon';

const SECTORS = [
  'All',
  'Web & Commerce',
  'Hospitality',
  'Education',
  'Enterprise & Automation',
] as const;

export function ServicesPage() {
  const { services } = useSiteData();
  const [selectedSector, setSelectedSector] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((svc) => {
      const matchesSector = selectedSector === 'All' || svc.sector === selectedSector;
      const matchesQuery =
        !q ||
        svc.title.toLowerCase().includes(q) ||
        svc.shortDescription.toLowerCase().includes(q) ||
        svc.sector.toLowerCase().includes(q);
      return matchesSector && matchesQuery;
    });
  }, [services, selectedSector, searchQuery]);

  return (
    <div className="bg-white">
      {/* Page Header */}
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <p className="text-sm font-semibold text-[#E63946]">Services</p>
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-3xl">
            Websites, Management Systems &amp; Custom Software
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Practical, easy-to-use digital solutions built for local businesses, hotels, restaurants,
            schools, coaching institutes, and growing companies.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        {/* Sector Tabs + Search */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pb-8 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-100 border border-slate-200">
            {SECTORS.map((sector) => (
              <button
                key={sector}
                type="button"
                onClick={() => setSelectedSector(sector)}
                className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedSector === sector
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sector}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search services..."
              aria-label="Search services"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        {/* Services Grid */}
        {filteredServices.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => (
              <article
                key={service.id}
                className="group rounded-xl border border-slate-200 bg-white p-6 hover:border-[#F472B6] hover:-translate-y-0.5 transition-all duration-150 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] group-hover:bg-[#FDF2F8] group-hover:text-[#E63946] flex items-center justify-center transition-colors">
                    <ServiceIcon slug={service.slug} className="w-5 h-5" />
                  </div>
                  <p className="mt-4 text-xs font-medium text-slate-500">{service.sector}</p>
                  <h2 className="mt-1.5 text-lg font-semibold text-slate-900">
                    <Link
                      to={`/services/${service.slug}`}
                      className="hover:text-[#2563EB] transition-colors"
                    >
                      {service.title}
                    </Link>
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {service.shortDescription}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <Link
                    to={`/services/${service.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to={`/request-quote?category=${encodeURIComponent(service.title)}`}
                    className="text-sm font-semibold text-[#E63946] hover:text-[#D12C39] whitespace-nowrap"
                  >
                    Get a Quote
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-12 text-center">
            <p className="text-base font-semibold text-slate-900">
              No services match your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedSector('All');
                setSearchQuery('');
              }}
              className="mt-4 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
