import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { formatWhatsAppUrl } from '../lib/validation';
import { WhatsAppBrandIcon } from '../components/SocialBrandIcons';

export function FaqPage() {
  const { aiKnowledge, settings } = useSiteData();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const item of aiKnowledge) {
      set.add(item.category);
    }
    return Array.from(set);
  }, [aiKnowledge]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return aiKnowledge;
    return aiKnowledge.filter((item) => item.category === selectedCategory);
  }, [aiKnowledge, selectedCategory]);

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <p className="text-sm font-semibold text-[#E63946]">FAQ</p>
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Clear answers about working with RIKZEN, timelines, data security, and post-launch
            support.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-10">
        {categories.length > 2 && (
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-100 border border-slate-200 w-fit">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setOpenIndex(0);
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
        )}

        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {filtered.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.id} className="py-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer py-1"
                >
                  <span className="text-base sm:text-lg font-semibold text-slate-900">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-blue-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 pr-8 text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-pink-200/70 rikzen-soft-band p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Still have a question?</h2>
            <p className="mt-1 text-sm text-slate-600">
              Ask RIKZEN AI anytime, message us on WhatsApp, or start your project enquiry.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={formatWhatsAppUrl(
                settings.whatsappNumber,
                'Hello RIKZEN, I have a question about your services.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-900 hover:border-[#25D366] transition-colors whitespace-nowrap"
            >
              <WhatsAppBrandIcon className="w-5 h-5 shrink-0" />
              <span>WhatsApp</span>
            </a>
            <Link
              to="/request-quote"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors whitespace-nowrap"
            >
              <span>Start Quote</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
