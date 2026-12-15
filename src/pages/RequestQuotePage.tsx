import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  MessageCircle,
  Paperclip,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteData } from '../context/SiteDataContext';
import { submitEnquiry } from '../lib/firestoreService';
import { uploadMediaFile } from '../lib/storageService';
import { formatWhatsAppUrl, LIMITS, PATTERNS } from '../lib/validation';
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

interface UploadedAttachment {
  url: string;
  storagePath: string;
  mimeType: string;
  originalName: string;
  size: number;
}

export function RequestQuotePage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { services, settings } = useSiteData();

  const initialCategory = searchParams.get('category') || services[0]?.title || 'Business Websites';

  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [whatsapp, setWhatsapp] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [projectCategory, setProjectCategory] = useState(initialCategory);
  const [projectDescription, setProjectDescription] = useState('');
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [deadline, setDeadline] = useState('');
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [challenge, setChallenge] = useState<SpamChallengeState>({
    question: '',
    token: '',
    answer: '',
    honeypot: '',
  });
  const [resetSignal, setResetSignal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedEnquiryId, setConfirmedEnquiryId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (attachments.length >= LIMITS.MAX_ATTACHMENTS) {
      setError(`Maximum ${LIMITS.MAX_ATTACHMENTS} reference attachments are allowed.`);
      return;
    }

    setError(null);
    setUploadingFile(true);
    try {
      const uploaded = await uploadMediaFile(file, 'enquiries');
      setAttachments((prev) => [
        ...prev,
        {
          url: uploaded.url,
          storagePath: uploaded.storagePath,
          mimeType: uploaded.mimeType,
          originalName: uploaded.originalName,
          size: uploaded.size,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (customerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!PATTERNS.EMAIL.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!PATTERNS.WHATSAPP.test(whatsapp.trim())) {
      setError('Please enter a valid WhatsApp number.');
      return;
    }
    if (projectDescription.trim().length < 10) {
      setError('Please describe your project requirements in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await verifyHumanChallenge(challenge);
      const enquiryId = await submitEnquiry({
        userId: user?.emailVerified ? user.uid : '',
        customerName,
        email,
        whatsapp,
        businessName,
        projectCategory,
        projectDescription,
        budget,
        deadline,
        attachmentUrls: attachments.map((a) => a.url),
        attachments: attachments.map((a) => ({
          fileName: a.originalName,
          fileUrl: a.url,
          storagePath: a.storagePath,
          mimeType: a.mimeType,
          fileSize: a.size,
        })),
      });
      setConfirmedEnquiryId(enquiryId);
      setResetSignal((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry. Please try again.');
      setResetSignal((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const copyId = async () => {
    if (!confirmedEnquiryId) return;
    try {
      await navigator.clipboard.writeText(confirmedEnquiryId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const resetForm = () => {
    setConfirmedEnquiryId(null);
    setCustomerName('');
    setEmail('');
    setWhatsapp('');
    setBusinessName('');
    setProjectDescription('');
    setDeadline('');
    setAttachments([]);
    setError(null);
  };

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 bg-slate-50/70">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <p className="text-sm font-medium text-blue-600">Get a Quote</p>
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
            Start Your Project With RIKZEN
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Tell us what you want to build, your estimated budget, and any helpful reference files.
            Every quote request receives a unique tracking ID immediately.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        {confirmedEnquiryId ? (
          <div className="rounded-xl border border-emerald-200 bg-white p-8 sm:p-10 space-y-6">
            <div className="flex items-center gap-3 text-emerald-700">
              <CheckCircle2 className="w-7 h-7 shrink-0" />
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Quote Request Received</h2>
                <p className="text-sm text-slate-600">
                  Your enquiry has been saved securely for review by the RIKZEN team.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Your Reference Enquiry ID</p>
                <p className="mt-1 text-2xl font-bold tabular-nums tracking-wide text-slate-900">
                  {confirmedEnquiryId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyId()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy ID'}</span>
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Save this ID for your records, or send it directly to RIKZEN on WhatsApp for a faster
              reply.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href={formatWhatsAppUrl(
                  settings.whatsappNumber,
                  `Hello RIKZEN, I submitted a quote request (${confirmedEnquiryId}) for ${projectCategory}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send ID on WhatsApp</span>
              </a>
              <Link
                to={`/track-enquiry?id=${encodeURIComponent(confirmedEnquiryId)}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>Track Enquiry Status</span>
              </Link>
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Submit Another Request
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-10 space-y-6"
          >
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="eq-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Your Name *
                </label>
                <input
                  id="eq-name"
                  type="text"
                  required
                  maxLength={LIMITS.CUSTOMER_NAME_MAX}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label htmlFor="eq-whatsapp" className="block text-sm font-medium text-slate-700 mb-1.5">
                  WhatsApp Number *
                </label>
                <input
                  id="eq-whatsapp"
                  type="tel"
                  required
                  maxLength={LIMITS.WHATSAPP_MAX}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+91 62994 75970"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label htmlFor="eq-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  id="eq-email"
                  type="email"
                  required
                  maxLength={LIMITS.EMAIL_MAX}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label htmlFor="eq-business" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Business / Organization (Optional)
                </label>
                <input
                  id="eq-business"
                  type="text"
                  maxLength={LIMITS.BUSINESS_NAME_MAX}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Company, Hotel, School, or Institute"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label htmlFor="eq-category" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Project Type *
                </label>
                <select
                  id="eq-category"
                  required
                  value={projectCategory}
                  onChange={(e) => setProjectCategory(e.target.value)}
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
                <label htmlFor="eq-budget" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Estimated Budget *
                </label>
                <select
                  id="eq-budget"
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
              <label htmlFor="eq-deadline" className="block text-sm font-medium text-slate-700 mb-1.5">
                Target Timeline (Optional)
              </label>
              <input
                id="eq-deadline"
                type="text"
                maxLength={80}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="e.g., Within 4 weeks or Flexible"
                className="w-full sm:w-80 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label htmlFor="eq-description" className="block text-sm font-medium text-slate-700 mb-1.5">
                Project Details *
              </label>
              <textarea
                id="eq-description"
                required
                rows={5}
                maxLength={LIMITS.DESCRIPTION_MAX}
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder="Tell us about your pages, features, or daily workflow you want to simplify..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 resize-y"
              />
            </div>

            {/* Reference Attachments */}
            <div>
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Reference Files (Optional · PNG, JPEG, WebP, PDF · Max 8 MB each)
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer">
                  <Paperclip className="w-4 h-4 text-slate-500" />
                  <span>{uploadingFile ? 'Uploading...' : 'Attach File'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    onChange={handleFileSelect}
                    disabled={uploadingFile || attachments.length >= LIMITS.MAX_ATTACHMENTS}
                    className="hidden"
                  />
                </label>
                <span className="text-xs text-slate-500 tabular-nums">
                  {attachments.length} / {LIMITS.MAX_ATTACHMENTS} attached
                </span>
              </div>

              {attachments.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {attachments.map((att, idx) => (
                    <li
                      key={att.url}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs"
                    >
                      <span className="inline-flex items-center gap-2 text-slate-700 truncate">
                        <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="truncate">{att.originalName}</span>
                        <span className="text-slate-500 tabular-nums">
                          ({Math.round(att.size / 1024)} KB)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove ${att.originalName}`}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <HumanVerification onChange={setChallenge} resetSignal={resetSignal} />

            <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                Your contact information stays confidential and is only visible to authorized RIKZEN
                staff.
              </p>
              <button
                type="submit"
                disabled={submitting || uploadingFile}
                className="w-full sm:w-auto px-7 py-3 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Quote Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
