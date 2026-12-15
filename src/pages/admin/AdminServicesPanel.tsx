import { useState, type FormEvent } from 'react';
import { Database, Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  deleteServiceAdmin,
  initializeDefaultServicesAdmin,
  saveServiceAdmin,
} from '../../lib/firestoreService';
import { toSlug } from '../../lib/validation';
import type { ServiceItem, ServiceSector } from '../../types/rikzen';

const SECTORS: ServiceSector[] = [
  'Web & Commerce',
  'Hospitality',
  'Education',
  'Enterprise & Automation',
];

const EMPTY_FORM = {
  title: '',
  slug: '',
  sector: 'Web & Commerce' as ServiceSector,
  shortDescription: '',
  fullDescription: '',
  benefitsText: '',
  deliverablesText: '',
  displayOrder: 1,
  active: true,
};

interface Props {
  services: ServiceItem[];
  onRefresh: () => Promise<void>;
}

export function AdminServicesPanel({ services, onRefresh }: Props) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: services.length + 1 });
    setFormOpen(true);
    setMessage(null);
  };

  const openEdit = (svc: ServiceItem) => {
    setEditingId(svc.id);
    setForm({
      title: svc.title,
      slug: svc.slug,
      sector: svc.sector,
      shortDescription: svc.shortDescription,
      fullDescription: svc.fullDescription,
      benefitsText: svc.benefits.join('\n'),
      deliverablesText: svc.deliverables.join('\n'),
      displayOrder: svc.displayOrder,
      active: svc.active,
    });
    setFormOpen(true);
    setMessage(null);
  };

  const handleInitDefaults = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await initializeDefaultServicesAdmin();
      await onRefresh();
      setMessage('All 12 official RIKZEN services synced to Firestore.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to initialize services.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await saveServiceAdmin(
        {
          title: form.title,
          slug: toSlug(form.slug || form.title),
          sector: form.sector,
          shortDescription: form.shortDescription,
          fullDescription: form.fullDescription,
          benefits: form.benefitsText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean),
          deliverables: form.deliverablesText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean),
          displayOrder: Number(form.displayOrder) || 1,
          active: form.active,
        },
        editingId ?? undefined,
      );
      await onRefresh();
      setFormOpen(false);
      setEditingId(null);
      setMessage('Service saved successfully.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      await deleteServiceAdmin(id);
      await onRefresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to delete service.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Services Catalog ({services.length})</h2>
          <p className="text-xs text-slate-500">
            Manage RIKZEN service titles, descriptions, benefits, and display order.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {services.length === 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleInitDefaults()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>Sync Default 12 Services</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-700">
          {message}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Service' : 'Create Service'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Service Title *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sector *</label>
              <select
                value={form.sector}
                onChange={(e) => setForm({ ...form, sector: e.target.value as ServiceSector })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Short Summary (10–320 chars) *
            </label>
            <input
              type="text"
              required
              maxLength={320}
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Detailed Description *
            </label>
            <textarea
              required
              rows={3}
              maxLength={4000}
              value={form.fullDescription}
              onChange={(e) => setForm({ ...form, fullDescription: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Key Benefits (one per line)
              </label>
              <textarea
                rows={4}
                value={form.benefitsText}
                onChange={(e) => setForm({ ...form, benefitsText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Typical Deliverables (one per line)
              </label>
              <textarea
                rows={4}
                value={form.deliverablesText}
                onChange={(e) => setForm({ ...form, deliverablesText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-5">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <span>Order:</span>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={form.displayOrder}
                  onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
                  className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm tabular-nums text-slate-900"
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                Visible on public website
              </label>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Service'}
              </button>
            </div>
          </div>
        </form>
      )}

      {services.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Services collection is currently using built-in defaults. Click &ldquo;Sync Default 12
          Services&rdquo; to populate Firestore for live editing.
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Sector</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {services.map((svc) => (
                  <tr key={svc.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-xs tabular-nums text-slate-500">
                      {svc.displayOrder}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{svc.title}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{svc.sector}</td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={svc.active ? 'text-emerald-700 font-medium' : 'text-slate-400'}
                      >
                        {svc.active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(svc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer mr-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(svc.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
