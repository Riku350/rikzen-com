import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageSquareQuote, Star } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { submitCustomerReview } from '../lib/firestoreService';
import { LIMITS, PATTERNS } from '../lib/validation';
import {
  HumanVerification,
  verifyHumanChallenge,
  type SpamChallengeState,
} from '../components/HumanVerification';

export function ReviewsPage() {
  const { reviews, loading } = useSiteData();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [projectName, setProjectName] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [challenge, setChallenge] = useState<SpamChallengeState>({
    question: '',
    token: '',
    answer: '',
    honeypot: '',
  });
  const [resetSignal, setResetSignal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!PATTERNS.EMAIL.test(email.trim())) {
      setError('Please enter a valid email address for verification.');
      return;
    }
    if (projectName.trim().length < 2) {
      setError('Please enter the project or service name.');
      return;
    }
    if (reviewText.trim().length < 10) {
      setError('Please write at least 10 characters describing your experience.');
      return;
    }

    setSubmitting(true);
    try {
      await verifyHumanChallenge(challenge);
      await submitCustomerReview({
        name,
        email,
        projectName,
        rating,
        reviewText,
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setProjectName('');
      setRating(5);
      setReviewText('');
      setResetSignal((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit review. Please try again.');
      setResetSignal((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <p className="text-sm font-semibold text-[#E63946]">Client Reviews</p>
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-3xl">
            Genuine Customer Feedback
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Every review is checked before publication. We never use fake testimonials, and a
            Verified Client label appears only after confirming a real project.
          </p>

          {avgRating && (
            <div className="mt-6 flex items-center gap-4 text-sm text-slate-600">
              <span className="text-2xl font-bold tabular-nums text-slate-900">
                {avgRating} / 5.0
              </span>
              <span>
                Based on <strong className="tabular-nums text-slate-900">{reviews.length}</strong>{' '}
                approved {reviews.length === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Approved Reviews */}
          <div className="lg:col-span-7 space-y-5">
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white p-6 animate-pulse space-y-3"
                  >
                    <div className="h-4 w-24 bg-slate-100 rounded" />
                    <div className="h-4 w-full bg-slate-100 rounded" />
                    <div className="h-4 w-2/3 bg-slate-100 rounded" />
                  </div>
                ))}
              </div>
            ) : reviews.length > 0 ? (
              reviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7 hover:border-[#F472B6] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-1"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    {review.verified && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified Client
                      </span>
                    )}
                  </div>

                  <p className="mt-4 text-base text-slate-700 leading-relaxed">
                    &ldquo;{review.reviewText}&rdquo;
                  </p>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="text-sm font-semibold text-slate-900">{review.name}</span>
                    <span>Project: {review.projectName}</span>
                  </div>
                </article>
              ))
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-10 text-center">
                <MessageSquareQuote className="w-8 h-8 text-blue-600 mx-auto" strokeWidth={1.6} />
                <h2 className="mt-3 text-lg font-semibold text-slate-900">
                  No Approved Reviews Published Yet
                </h2>
                <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                  RIKZEN never displays placeholder testimonials. If you have worked with us, use
                  the form to share your honest feedback.
                </p>
              </div>
            )}
          </div>

          {/* Right: Review Submission Form */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-xl border border-pink-200/70 rikzen-soft-band p-6 sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">Write a Review</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Your email is kept private for verification only and is never shown publicly.
            </p>

            {submitted ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Thank You — Review Received</span>
                </div>
                <p className="text-sm text-emerald-900/80 leading-relaxed">
                  Your feedback is waiting for quick admin approval before appearing on the site.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="text-sm font-medium text-blue-600 hover:underline cursor-pointer"
                >
                  Submit another review
                </button>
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

                <div>
                  <label htmlFor="rev-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Your Name *
                  </label>
                  <input
                    id="rev-name"
                    type="text"
                    required
                    maxLength={LIMITS.NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div>
                  <label htmlFor="rev-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="rev-email"
                    type="email"
                    required
                    maxLength={LIMITS.EMAIL_MAX}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div>
                  <label htmlFor="rev-project" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Project Name *
                  </label>
                  <input
                    id="rev-project"
                    type="text"
                    required
                    maxLength={140}
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="e.g., Hotel Room Booking Website"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div>
                  <span className="block text-sm font-medium text-slate-700 mb-1.5">Rating *</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        className="p-1.5 rounded-md hover:bg-slate-200/70 transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm tabular-nums text-slate-600">{rating}/5</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="rev-text" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Your Review *
                  </label>
                  <textarea
                    id="rev-text"
                    required
                    rows={4}
                    maxLength={LIMITS.REVIEW_TEXT_MAX}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share how RIKZEN helped your business..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 resize-y"
                  />
                </div>

                <HumanVerification onChange={setChallenge} resetSignal={resetSignal} />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Submitting Review...' : 'Submit Review'}
                </button>
              </form>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
