import { useSiteData } from '../context/SiteDataContext';

export function TermsPage() {
  const { settings } = useSiteData();

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 bg-slate-50/70">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-14 lg:py-16">
          <p className="text-sm font-medium text-blue-600">Legal</p>
          <h1 className="mt-2.5 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Terms &amp; Conditions
          </h1>
          <p className="mt-2.5 text-sm text-slate-500">
            Effective Date: December 2026 · {settings.companyName || 'RIKZEN'} ({settings.location})
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-8 text-sm sm:text-base text-slate-600 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">1. Scope of Services</h2>
          <p>
            RIKZEN provides website development, hotel and restaurant management systems, school and
            coaching software, e-commerce websites, custom applications, and business software. Exact
            deliverables, timelines, and pricing for each client project are confirmed in a written
            proposal or agreement before work begins.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">
            2. Project Enquiries &amp; Estimates
          </h2>
          <p>
            Submitting a contact or quote form generates a reference Enquiry ID for consultation and
            does not form a binding contract until both parties confirm scope, milestones, and
            pricing in writing.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">3. Intellectual Property</h2>
          <p>
            Once agreed project invoices are paid in full, clients receive ownership or licensed
            rights to their custom deliverables as described in their agreement. RIKZEN retains
            rights to reusable open-source libraries, general engineering utilities, and the RIKZEN
            brand identity.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">
            4. Acceptable Use &amp; Security
          </h2>
          <p>
            Visitors agree not to submit spam, fraudulent enquiries, or unsafe files, and not to
            attempt unauthorized access to administrative areas. While RIKZEN applies practical
            security controls across authentication, validation, and data access, no online system
            is 100% immune to all risks.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">5. Contact</h2>
          <p>
            For questions regarding these Terms &amp; Conditions, contact Riku Kumar at{' '}
            <a href={`mailto:${settings.contactEmail}`} className="text-blue-600 hover:underline">
              {settings.contactEmail}
            </a>{' '}
            or WhatsApp +91 {settings.whatsappNumber}.
          </p>
        </section>
      </div>
    </div>
  );
}
