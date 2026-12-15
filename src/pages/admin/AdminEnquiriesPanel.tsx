import { useMemo, useState } from 'react';
import { ExternalLink, MessageCircle, Save, Search, Trash2 } from 'lucide-react';
import { deleteEnquiryAdmin, updateEnquiryAdmin } from '../../lib/firestoreService';
import { formatWhatsAppUrl, isSafeHttpUrl } from '../../lib/validation';
import type { EnquiryItem, EnquiryStatus } from '../../types/rikzen';

const STATUS_OPTIONS: EnquiryStatus[] = [
  'new',
  'reviewing',
  'quoted',
  'in_progress',
  'completed',
  'archived',
];

const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: 'New',
  reviewing: 'Reviewing',
  quoted: 'Quoted',
  in_progress: 'In Progress',
  completed: 'Completed',
  archived: 'Archived',
};

interface Props {
  enquiries: EnquiryItem[];
  onRefresh: () => Promise<void>;
}

export function AdminEnquiriesPanel({ enquiries, onRefresh }: Props) {
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(enquiries[0]?.id ?? null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>(enquiries[0]?.status ?? 'new');
  const [editStatusNote, setEditStatusNote] = useState(enquiries[0]?.statusNote ?? '');
  const [editNotes, setEditNotes] = useState(enquiries[0]?.internalNotes ?? '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      const statusOk = statusFilter === 'all' || item.status === statusFilter;
      const queryOk =
        !q ||
        item.enquiryId.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.projectCategory.toLowerCase().includes(q) ||
        item.businessName.toLowerCase().includes(q);
      return statusOk && queryOk;
    });
  }, [enquiries, statusFilter, search]);

  const selected = enquiries.find((e) => e.id === selectedId) ?? null;

  const selectEnquiry = (item: EnquiryItem) => {
    setSelectedId(item.id);
    setEditStatus(item.status);
    setEditStatusNote(item.statusNote || '');
    setEditNotes(item.internalNotes || '');
    setFeedback(null);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      await updateEnquiryAdmin(selected, editStatus, editNotes, editStatusNote);
      await onRefresh();
      setFeedback('Enquiry status and notes saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update enquiry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await deleteEnquiryAdmin(id);
      if (selectedId === id) setSelectedId(null);
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to delete enquiry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-white text-slate-900 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({enquiries.length})
          </button>
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {STATUS_LABELS[st]}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, client, category..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No customer enquiries match this filter yet. Submissions from Contact and Quote pages
          appear here automatically.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Table List */}
          <div className="xl:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50">
                    <th className="py-3 px-4">Enquiry ID</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Project Type</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((item) => {
                    const isSelected = selected?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => selectEnquiry(item)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4 text-xs font-semibold tabular-nums text-blue-600 whitespace-nowrap">
                          {item.enquiryId}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{item.customerName}</p>
                          <p className="text-xs text-slate-500 truncate max-w-[180px]">
                            {item.businessName || item.email}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">{item.projectCategory}</td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {STATUS_LABELS[item.status]}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Selected Enquiry Inspector */}
          <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            {selected ? (
              <>
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-semibold tabular-nums text-blue-600">
                      {selected.enquiryId}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">
                      {selected.customerName}
                    </h3>
                    {selected.businessName && (
                      <p className="text-xs text-slate-500">{selected.businessName}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(selected.id)}
                    disabled={saving}
                    aria-label="Delete enquiry"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="mt-0.5 font-medium text-slate-900 break-all">
                      <a href={`mailto:${selected.email}`} className="hover:text-blue-600">
                        {selected.email}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">WhatsApp</dt>
                    <dd className="mt-0.5 tabular-nums text-slate-900 flex items-center gap-2">
                      <span>{selected.whatsapp}</span>
                      <a
                        href={formatWhatsAppUrl(
                          selected.whatsapp,
                          `Hello ${selected.customerName}, this is RIKZEN regarding your enquiry ${selected.enquiryId}.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Chat
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Project Type</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {selected.projectCategory}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Budget / Timeline</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {selected.budget}
                      {selected.deadline ? ` · ${selected.deadline}` : ''}
                    </dd>
                  </div>
                </dl>

                <div>
                  <p className="text-xs font-medium text-slate-500">Project Description</p>
                  <p className="mt-1.5 text-sm text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 rounded-lg p-3.5 border border-slate-200">
                    {selected.projectDescription}
                  </p>
                </div>

                {selected.attachmentUrls.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-2">
                      Reference Attachments ({selected.attachmentUrls.length})
                    </p>
                    <div className="space-y-1.5">
                      {selected.attachmentUrls
                        .filter((u) => isSafeHttpUrl(u))
                        .map((url, idx) => (
                          <a
                            key={`${url}-${idx}`}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 text-xs text-blue-600 hover:bg-slate-50"
                          >
                            <span className="truncate">Attachment {idx + 1}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                        ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div>
                    <label
                      htmlFor="admin-eq-status"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Enquiry Status
                    </label>
                    <select
                      id="admin-eq-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-eq-status-note"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Customer-Visible Status Note (shown on Track Enquiry)
                    </label>
                    <textarea
                      id="admin-eq-status-note"
                      rows={2}
                      maxLength={500}
                      value={editStatusNote}
                      onChange={(e) => setEditStatusNote(e.target.value)}
                      placeholder="e.g., Proposal sent via WhatsApp. Reviewing scope details."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-eq-notes"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Internal Admin Notes (Private)
                    </label>
                    <textarea
                      id="admin-eq-notes"
                      rows={3}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Private quote figures, call notes, follow-up reminders..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  {feedback && <p className="text-xs text-blue-600">{feedback}</p>}

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Status & Notes'}</span>
                  </button>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Select an enquiry row to view details, attachments, and update status.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
