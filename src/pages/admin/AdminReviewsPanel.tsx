import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Star, Trash2, X } from 'lucide-react';
import { deleteReviewAdmin, moderateReviewAdmin } from '../../lib/firestoreService';
import type { ReviewItem, ReviewStatus } from '../../types/rikzen';

interface Props {
  reviews: ReviewItem[];
  onRefresh: () => Promise<void>;
}

export function AdminReviewsPanel({ reviews, onRefresh }: Props) {
  const [filter, setFilter] = useState<'all' | ReviewStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(
    () => reviews.filter((r) => filter === 'all' || r.status === filter),
    [reviews, filter],
  );

  const handleModerate = async (review: ReviewItem, status: ReviewStatus, verified: boolean) => {
    setBusyId(review.id);
    setMessage(null);
    try {
      await moderateReviewAdmin(review.id, status, verified);
      await onRefresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to update review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteReviewAdmin(id);
      await onRefresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to delete review.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Review Moderation ({reviews.length})
          </h2>
          <p className="text-xs text-slate-500">
            Verify submitter email privately before enabling Verified Client. Only approved reviews
            appear publicly.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                filter === tab
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {message}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No customer reviews in this status queue.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((review) => {
            const busy = busyId === review.id;
            return (
              <div
                key={review.id}
                className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-base font-semibold text-slate-900">{review.name}</h3>
                      <span className="text-xs font-medium capitalize text-slate-500">
                        Status: {review.status}
                      </span>
                      {review.verified && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Project: {review.projectName}
                      {review.privateEmail ? ` · Private Email: ${review.privateEmail}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  &ldquo;{review.reviewText}&rdquo;
                </p>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={busy}
                      checked={review.verified}
                      onChange={(e) =>
                        void handleModerate(review, review.status, e.target.checked)
                      }
                    />
                    Mark as Verified Client (only after confirming client identity)
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy || review.status === 'approved'}
                      onClick={() => void handleModerate(review, 'approved', review.verified)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busy || review.status === 'rejected'}
                      onClick={() => void handleModerate(review, 'rejected', false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(review.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
