import { useSiteData } from '../context/SiteDataContext';

export function PrivacyPolicyPage() {
  const { settings } = useSiteData();

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 bg-slate-50/70">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-14 lg:py-16">
          <p className="text-sm font-medium text-blue-600">Legal</p>
          <h1 className="mt-2.5 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Privacy Policy
          </h1>
          <p className="mt-2.5 text-sm text-slate-500">
            Effective Date: December 2026 · {settings.companyName || 'RIKZEN'} ({settings.location})
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-8 text-sm sm:text-base text-slate-600 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">1. Information We Collect</h2>
          <p>
            When you submit a project enquiry, request a quote, or submit a client review on the
            RIKZEN website, we collect only the details you voluntarily provide—such as your name,
            email address, WhatsApp/phone number, business name, project details, and optional
            reference files.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">2. How We Use Your Information</h2>
          <p>
            Enquiry details are used solely to review your project requirements, prepare an
            estimate, and follow up with you. Email addresses submitted with customer reviews are
            kept in a private admin-only collection for verification and are never displayed
            publicly.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">3. Data Access &amp; Security</h2>
          <p>
            Customer enquiries, uploaded reference files, and private review records are accessible
            only to authorized RIKZEN administrators through authenticated role-based access control
            and database security rules. We use HTTPS transport, input validation, rate limiting,
            and file checks to protect submitted information. As with all internet-connected
            systems, no platform can guarantee absolute immunity against every risk.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">
            4. Data Retention &amp; Removal Requests
          </h2>
          <p>
            We keep enquiries and approved review records only as long as needed for client
            communication and portfolio records. To update or delete your personal data, email us at{' '}
            <a href={`mailto:${settings.contactEmail}`} className="text-blue-600 hover:underline">
              {settings.contactEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
