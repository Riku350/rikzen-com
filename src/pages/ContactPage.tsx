import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, Mail, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteData } from '../context/SiteDataContext';
import { submitEnquiry } from '../lib/firestoreService';
import { formatWhatsAppUrl, isSafeSocialUrl, LIMITS, PATTERNS } from '../lib/validation';
import { SocialPlatformIcon, WhatsAppBrandIcon } from '../components/SocialBrandIcons';
import {
  HumanVerification,
  verifyHumanChallenge,
  type SpamChallengeState,
} from '../components/HumanVerification';

const BUDGET_OPTIONS = [
  'Under ₹15,000 ($200)',
  '₹15,000 – ₹40,000 ($200 – $500)',
  '₹40,000 – ₹1,00,000 ($500 – $1,200)',
  '₹1,00,000 – ₹2,50,000 ($1,200 – $3,000)',
  '₹2,50,000+ ($3,000+)',
  'To be discussed',
];

export function ContactPage() {
  const { user } = useAuth();
  const { services, settings, socialLinks } = useSiteData();
  const [name, setName] = useState(user?.displayName || '');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [projectType, setProjectType] = useState(
    services[0]?.title || 'Business Websites',
  );
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [message, setMessage] = useState('');
  const [challenge, setChallenge] = useState<SpamChallengeState>({
    question: '',
    token: '',
    answer: '',
    honeypot: '',
  });
  const [resetSignal, setResetSignal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const configuredSocials = socialLinks.filter(
    (s) => s.visible && s.url.trim().length > 0 && isSafeSocialUrl(s.url),
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!PATTERNS.WHATSAPP.test(whatsapp.trim())) {
      setError('Please enter a valid WhatsApp or phone number.');
      return;
    }
    if (!PATTERNS.EMAIL.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please enter at least 10 characters describing your project.');
      return;
    }

    setSubmitting(true);
    try {
      await verifyHumanChallenge(challenge);
      const id = await submitEnquiry({
        userId: user?.emailVerified ? user.uid : '',
        customerName: name,
        email,
        whatsapp,
        businessName: '',
        projectCategory: projectType,
        projectDescription: message,
        budget,
        deadline: 'Flexible',
        attachmentUrls: [],
      });
      setCreatedId(id);
      setName('');
      setWhatsapp('');
      setEmail('');
      setMessage('');
      setResetSignal((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry. Please try again.');
      setResetSignal((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <p className="text-sm font-semibold text-[#E63946]">Contact</p>
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-3xl">
            Get in Touch With RIKZEN
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Tell us about your website or software needs using the enquiry form below, or reach us
            directly on WhatsApp and email.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Direct Contact Options */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#25D366]/10 flex items-center justify-center shrink-0">
                  <WhatsAppBrandIcon className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">WhatsApp</h2>
                  <p className="mt-1 text-sm tabular-nums text-slate-600">
                    +91 {settings.whatsappNumber}
                  </p>
                  <a
                    href={formatWhatsAppUrl(
                      settings.whatsappNumber,
                      'Hello RIKZEN, I would like to discuss a project.',
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#25D366] hover:bg-[#1fb958] transition-colors"
                  >
                    <WhatsAppBrandIcon className="w-4 h-4 shrink-0" monochrome />
                    <span>Message on WhatsApp</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100 flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Email</h2>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="mt-1 block text-sm text-slate-600 hover:text-blue-600 transition-colors"
                  >
                    {settings.contactEmail}
                  </a>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100 flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Office Location</h2>
                  <p className="mt-1 text-sm text-slate-600">{settings.location}</p>
                </div>
              </div>
            </div>

            {/* Official Social Links */}
            <div className="rounded-xl border border-pink-200/70 rikzen-soft-band p-6 sm:p-7">
              <h2 className="text-base font-semibold text-slate-900">Official Channels</h2>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {configuredSocials.map((link) => (
                  <a
                    key={link.platform}
                    href={link.url}
                    target={link.platform === 'email' ? undefined : '_blank'}
                    rel={link.platform === 'email' ? undefined : 'noopener noreferrer'}
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-slate-200 bg-white hover:border-[#F472B6] text-sm text-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SocialPlatformIcon platform={link.platform} className="w-5 h-5 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{link.label}</p>
                        {link.handle && (
                          <p className="text-xs text-slate-500 truncate">{link.handle}</p>
                        )}
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </a>
                ))}
              </div>
              <p className="mt-5 pt-4 border-t border-slate-200 text-xs text-slate-600">
                Want to walk through our guided 5-step project scope form?{' '}
                <Link to="/request-quote" className="text-blue-600 font-medium hover:underline">
                  Start Smart Project Enquiry
                </Link>
                .
              </p>
            </div>
          </div>

          {/* Right: Simple Enquiry Form */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 sm:p-9">
            <h2 className="text-xl font-bold text-slate-900">Send an Enquiry</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Fill out the details below and receive an instant reference ID.
            </p>

            {createdId ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-4">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Enquiry Sent Successfully</span>
                </div>
                <p className="text-sm text-emerald-900/80">
                  Thank you for reaching out to RIKZEN. Your reference ID is:
                </p>
                <p className="text-xl font-bold tabular-nums text-slate-900">{createdId}</p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={formatWhatsAppUrl(
                      settings.whatsappNumber,
                      `Hello RIKZEN, I just sent an enquiry (${createdId}) for ${projectType}.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-[#25D366] hover:bg-[#1fb958] transition-colors"
                  >
                    <WhatsAppBrandIcon className="w-4 h-4 shrink-0" monochrome />
                    <span>Chat on WhatsApp</span>
                  </a>
                  <Link
                    to={`/track-enquiry?id=${encodeURIComponent(createdId)}`}
                    className="px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors"
                  >
                    Track Status
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCreatedId(null)}
                    className="px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      maxLength={LIMITS.CUSTOMER_NAME_MAX}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-whatsapp" className="block text-sm font-medium text-slate-700 mb-1.5">
                      WhatsApp *
                    </label>
                    <input
                      id="contact-whatsapp"
                      type="tel"
                      required
                      maxLength={LIMITS.WHATSAPP_MAX}
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Email *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={LIMITS.EMAIL_MAX}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-type" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Project Type *
                    </label>
                    <select
                      id="contact-type"
                      required
                      value={projectType}
                      onChange={(e) => setProjectType(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                    >
                      {services.map((svc) => (
                        <option key={svc.id} value={svc.title}>
                          {svc.title}
                        </option>
                      ))}
                      <option value="Other Custom Solution">Other Custom Solution</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="contact-budget" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Budget *
                    </label>
                    <select
                      id="contact-budget"
                      required
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                    >
                      {BUDGET_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-msg" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Message *
                  </label>
                  <textarea
                    id="contact-msg"
                    required
                    rows={4}
                    maxLength={LIMITS.DESCRIPTION_MAX}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Briefly describe what you want to build..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 resize-y"
                  />
                </div>

                <HumanVerification onChange={setChallenge} resetSignal={resetSignal} />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Sending Enquiry...' : 'Send Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
