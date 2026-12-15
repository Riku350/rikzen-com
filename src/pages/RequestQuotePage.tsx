import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Mail,
  Paperclip,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteData } from '../context/SiteDataContext';
import { submitEnquiry } from '../lib/firestoreService';
import { uploadMediaFile } from '../lib/storageService';
import { formatWhatsAppUrl, LIMITS, PATTERNS } from '../lib/validation';
import { ServiceIcon } from '../components/ServiceIcon';
import { WhatsAppBrandIcon } from '../components/SocialBrandIcons';
import {
  HumanVerification,
  verifyHumanChallenge,
  type SpamChallengeState,
} from '../components/HumanVerification';

const STEPS = [
  { num: 1, label: 'Select Service' },
  { num: 2, label: 'Requirements' },
  { num: 3, label: 'Contact Details' },
  { num: 4, label: 'Budget & Timeline' },
  { num: 5, label: 'Review & Submit' },
] as const;

const BUDGET_OPTIONS = [
  'Under ₹15,000 ($200)',
  '₹15,000 – ₹40,000 ($200 – $500)',
  '₹40,000 – ₹1,00,000 ($500 – $1,200)',
  '₹1,00,000 – ₹2,50,000 ($1,200 – $3,000)',
  '₹2,50,000+ ($3,000+)',
  'To be discussed',
];

const TIMELINE_PRESETS = [
  'Within 2 weeks',
  '2 – 4 weeks',
  '1 – 2 months',
  '2 – 3 months',
  'Flexible',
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
  const initialDetails = searchParams.get('details') || '';

  const [step, setStep] = useState<number>(1);
  const [projectCategory, setProjectCategory] = useState(initialCategory);
  const [projectDescription, setProjectDescription] = useState(initialDetails);
  const [businessName, setBusinessName] = useState('');
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [budget, setBudget] = useState('To be discussed');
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

  // Sync query params if navigated from RIKZEN AI or service detail page
  useEffect(() => {
    const cat = searchParams.get('category');
    const det = searchParams.get('details');
    if (cat) setProjectCategory(cat);
    if (det) setProjectDescription(det);
  }, [searchParams]);

  // Auto-populate verified Firebase Auth user info when available
  useEffect(() => {
    if (user?.displayName && !customerName) setCustomerName(user.displayName);
    if (user?.email && !email) setEmail(user.email);
  }, [user, customerName, email]);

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

  const validateStep = (currentStep: number): string | null => {
    if (currentStep === 1) {
      if (!projectCategory.trim()) return 'Please select a service for your project.';
    }
    if (currentStep === 2) {
      if (projectDescription.trim().length < 10) {
        return 'Please describe your project requirements in at least 10 characters.';
      }
    }
    if (currentStep === 3) {
      if (customerName.trim().length < 2) return 'Please enter your full name.';
      if (!PATTERNS.WHATSAPP.test(whatsapp.trim())) {
        return 'Please enter a valid WhatsApp or phone number.';
      }
      if (!PATTERNS.EMAIL.test(email.trim())) {
        return 'Please enter a valid email address.';
      }
    }
    return null;
  };

  const handleNext = () => {
    const stepErr = validateStep(step);
    if (stepErr) {
      setError(stepErr);
      return;
    }
    setError(null);
    setStep((prev) => Math.min(5, prev + 1));
  };

  const handleBack = () => {
    setError(null);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const jumpToStep = (target: number) => {
    if (target < step) {
      setError(null);
      setStep(target);
      return;
    }
    // Validate intermediate steps before advancing
    for (let s = 1; s < target; s += 1) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
    }
    setError(null);
    setStep(target);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    for (const s of [1, 2, 3]) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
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
        budget: budget || 'To be discussed',
        deadline: deadline || 'Flexible',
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
    setStep(1);
    setProjectDescription('');
    setBusinessName('');
    setBudget('To be discussed');
    setDeadline('');
    setAttachments([]);
    setError(null);
  };

  const progressPercent = Math.round((step / STEPS.length) * 100);

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
          <p className="text-sm font-semibold text-[#E63946]">Smart Project Enquiry</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
            Start Your Project With RIKZEN
          </h1>
          <p className="mt-3.5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Complete five quick steps to share your project requirements. You will receive an
            instant tracking Reference ID and direct WhatsApp confirmation shortcut.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10 lg:py-14">
        {confirmedEnquiryId ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-8 sm:p-10 space-y-6">
            <div className="flex items-start gap-3.5 text-emerald-700">
              <CheckCircle2 className="w-7 h-7 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Project Enquiry Submitted</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Your enquiry has been saved securely in Firebase for review by Riku Kumar and the
                  RIKZEN team.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Your Enquiry Reference ID</p>
                <p className="mt-1 text-2xl font-bold tabular-nums tracking-wide text-slate-900">
                  {confirmedEnquiryId}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Service: {projectCategory} · Status: Received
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
              Send your Reference ID directly to RIKZEN on WhatsApp or Email for an instant
              conversation, or track your enquiry status anytime online.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={formatWhatsAppUrl(
                  settings.whatsappNumber,
                  `Hello RIKZEN, I submitted a project enquiry (${confirmedEnquiryId}) for ${projectCategory}. My name is ${customerName}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#25D366] hover:bg-[#1fb958] transition-colors"
              >
                <WhatsAppBrandIcon className="w-5 h-5 shrink-0" monochrome />
                <span>Send Confirmation on WhatsApp</span>
              </a>
              <a
                href={`mailto:${settings.contactEmail}?subject=${encodeURIComponent(
                  `RIKZEN Project Enquiry ${confirmedEnquiryId} — ${projectCategory}`,
                )}&body=${encodeURIComponent(
                  `Hello RIKZEN,\n\nI submitted enquiry ${confirmedEnquiryId} for ${projectCategory}.\nName: ${customerName}\nWhatsApp: ${whatsapp}\n\nThank you.`,
                )}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Email Confirmation</span>
              </a>
              <Link
                to={`/track-enquiry?id=${encodeURIComponent(confirmedEnquiryId)}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>Track Enquiry</span>
              </Link>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Submit Another
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Step Progress Header */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-semibold text-slate-900">
                  Step {step} of {STEPS.length}: {STEPS[step - 1].label}
                </p>
                <span className="text-xs font-semibold tabular-nums text-blue-600">
                  {progressPercent}%
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rikzen-accent-bar transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <ol className="grid grid-cols-5 gap-2 pt-1">
                {STEPS.map((s) => {
                  const completed = s.num < step;
                  const active = s.num === step;
                  return (
                    <li key={s.num}>
                      <button
                        type="button"
                        onClick={() => jumpToStep(s.num)}
                        className={`w-full text-left flex items-center gap-2 py-1.5 px-2 rounded-lg transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-50 text-blue-700'
                            : completed
                              ? 'text-slate-800 hover:bg-slate-50'
                              : 'text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-semibold tabular-nums inline-flex items-center justify-center shrink-0 ${
                            completed
                              ? 'bg-emerald-600 text-white'
                              : active
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {completed ? <Check className="w-3.5 h-3.5" /> : s.num}
                        </span>
                        <span className="hidden sm:inline text-xs font-medium truncate">
                          {s.label}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Active Step Form Container */}
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-9 space-y-6"
            >
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {/* STEP 1: Select Service */}
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      What would you like RIKZEN to build?
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Choose the service that best matches your project.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {services.map((svc) => {
                      const selected = projectCategory === svc.title;
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => {
                            setProjectCategory(svc.title);
                            setError(null);
                          }}
                          className={`text-left rounded-xl border p-4 transition-colors cursor-pointer flex items-start gap-3.5 ${
                            selected
                              ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600'
                              : 'border-slate-200 bg-white hover:border-blue-300'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                              selected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <ServiceIcon slug={svc.slug} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900">{svc.title}</p>
                            <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                              {svc.shortDescription}
                            </p>
                          </div>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setProjectCategory('Other Custom Solution');
                        setError(null);
                      }}
                      className={`text-left rounded-xl border p-4 transition-colors cursor-pointer flex items-start gap-3.5 ${
                        projectCategory === 'Other Custom Solution'
                          ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600'
                          : 'border-slate-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          projectCategory === 'Other Custom Solution'
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Other Custom Solution</p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Have a unique workflow, portal, or custom software idea? Select this.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: Project Requirements */}
              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Explain your project requirements
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Selected service: <span className="font-semibold text-slate-900">{projectCategory}</span>
                    </p>
                  </div>

                  <div>
                    <label htmlFor="eq-description" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Project Requirements *
                    </label>
                    <textarea
                      id="eq-description"
                      required
                      rows={5}
                      maxLength={LIMITS.DESCRIPTION_MAX}
                      value={projectDescription}
                      onChange={(e) => setProjectDescription(e.target.value)}
                      placeholder="Describe the pages, features, user roles, or daily workflow you want to build or simplify..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 resize-y"
                    />
                    <p className="mt-1 text-xs text-slate-500 tabular-nums">
                      {projectDescription.length} / {LIMITS.DESCRIPTION_MAX} characters
                    </p>
                  </div>

                  <div>
                    <label htmlFor="eq-business" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Business / Organization Name (Optional)
                    </label>
                    <input
                      id="eq-business"
                      type="text"
                      maxLength={LIMITS.BUSINESS_NAME_MAX}
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Company, Hotel, Restaurant, School, or Coaching Institute"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                    />
                  </div>

                  {/* Optional Reference Attachments */}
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
                </div>
              )}

              {/* STEP 3: Name & Contact Details */}
              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      How should we contact you?
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Your details stay strictly private and are only visible to authorized RIKZEN staff.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="md:col-span-2">
                      <label htmlFor="eq-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Your Full Name *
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
                        placeholder="+91 98765 43210"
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
                  </div>
                </div>
              )}

              {/* STEP 4: Optional Budget & Deadline */}
              {step === 4 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Optional budget &amp; target timeline
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Not sure yet? Leave budget as &ldquo;To be discussed&rdquo; and we will guide you
                      honestly based on your scope.
                    </p>
                  </div>

                  <div>
                    <span className="block text-sm font-medium text-slate-700 mb-2.5">
                      Estimated Budget (Optional)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {BUDGET_OPTIONS.map((opt) => {
                        const active = budget === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setBudget(opt)}
                            className={`text-left px-4 py-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                              active
                                ? 'border-blue-600 bg-blue-50 text-blue-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="eq-deadline" className="block text-sm font-medium text-slate-700 mb-2">
                      Target Deadline / Timeline (Optional)
                    </label>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {TIMELINE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setDeadline(preset)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            deadline === preset
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <input
                      id="eq-deadline"
                      type="text"
                      maxLength={80}
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      placeholder="Or enter a specific date / milestone..."
                      className="w-full sm:w-96 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                    />
                  </div>
                </div>
              )}

              {/* STEP 5: Review & Submit */}
              {step === 5 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Review your enquiry</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Confirm your project details below, complete the quick check, and submit.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 divide-y divide-slate-200">
                    <div className="p-4 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500">Service</p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">
                          {projectCategory}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="p-4 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500">Requirements</p>
                        <p className="mt-1 text-sm text-slate-800 whitespace-pre-line">
                          {projectDescription}
                        </p>
                        {businessName && (
                          <p className="mt-1.5 text-xs text-slate-500">
                            Organization: {businessName}
                          </p>
                        )}
                        {attachments.length > 0 && (
                          <p className="mt-1 text-xs text-slate-500 tabular-nums">
                            {attachments.length} reference file(s) attached
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="text-xs font-medium text-blue-600 hover:underline cursor-pointer shrink-0"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="p-4 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500">Contact</p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">{customerName}</p>
                        <p className="text-xs text-slate-600 tabular-nums">
                          WhatsApp: {whatsapp} · Email: {email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="text-xs font-medium text-blue-600 hover:underline cursor-pointer shrink-0"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="p-4 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500">Budget &amp; Timeline</p>
                        <p className="mt-0.5 text-sm text-slate-800">
                          {budget || 'To be discussed'} · {deadline || 'Flexible'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className="text-xs font-medium text-blue-600 hover:underline cursor-pointer shrink-0"
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  <HumanVerification onChange={setChallenge} resetSignal={resetSignal} />
                </div>
              )}

              {/* Step Navigation Footer */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={handleBack}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <a
                      href={formatWhatsAppUrl(
                        settings.whatsappNumber,
                        `Hello RIKZEN, I would like to discuss a ${projectCategory} project.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      <WhatsAppBrandIcon className="w-5 h-5 shrink-0" />
                      <span>Prefer chatting directly on WhatsApp?</span>
                    </a>
                  )}
                </div>

                {step < 5 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={uploadingFile}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting || uploadingFile}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <span>{submitting ? 'Submitting...' : 'Submit Project Enquiry'}</span>
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
