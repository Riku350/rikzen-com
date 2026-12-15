import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { PROCESS_STAGES } from '../data/defaults';

export function ProcessPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <p className="text-sm font-semibold text-[#E63946]">Our Process</p>
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-3xl">
            Clear Steps From First Call to Launch
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Every website and management system at RIKZEN follows four clear stages so you always
            know what is being built and when it will be ready.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-14">
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PROCESS_STAGES.map((stage) => (
            <article
              key={stage.step}
              className="rounded-xl border border-slate-200 bg-white p-7 flex flex-col justify-between hover:border-[#F472B6] transition-colors"
            >
              <div>
                <p className="text-sm font-semibold text-[#E63946] tabular-nums">
                  Step {stage.step}
                </p>
                <h2 className="mt-2 text-xl font-semibold text-slate-900">{stage.title}</h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  {stage.summary}
                </p>
              </div>
              <ul className="mt-6 pt-5 border-t border-slate-100 space-y-2.5">
                {stage.outcomes.map((outcome) => (
                  <li key={outcome} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-8 border-t border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Have a project in mind?</h2>
            <p className="mt-1 text-sm text-slate-600">
              Share your requirements and get a clear scope and timeline estimate.
            </p>
          </div>
          <Link
            to="/request-quote"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors whitespace-nowrap"
          >
            <span>Get a Quote</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
