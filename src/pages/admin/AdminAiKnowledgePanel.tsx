import { useState, type FormEvent } from 'react';
import { Bot, Download, Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  deleteAiKnowledgeAdmin,
  initializeDefaultAiKnowledgeAdmin,
  saveAiKnowledgeAdmin,
} from '../../lib/firestoreService';
import type { AiKnowledgeCategory, AiKnowledgeItem } from '../../types/rikzen';

interface Props {
  entries: AiKnowledgeItem[];
  onRefresh: () => Promise<void>;
}

const CATEGORIES: AiKnowledgeCategory[] = ['FAQ', 'Service', 'Process', 'Company', 'Policy'];

const EMPTY_FORM = {
  category: 'FAQ' as AiKnowledgeCategory,
  question: '',
  answer: '',
  displayOrder: 1,
  active: true,
};

export function AdminAiKnowledgePanel({ entries, onRefresh }: Props) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      displayOrder: entries.length + 1,
    });
    setFormOpen(true);
    setMessage(null);
  };

  const openEdit = (item: AiKnowledgeItem) => {
    setEditingId(item.id);
    setForm({
      category: item.category,
      question: item.question,
      answer: item.answer,
      displayOrder: item.displayOrder,
      active: item.active,
    });
    setFormOpen(true);
    setMessage(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await saveAiKnowledgeAdmin(form, editingId ?? undefined);
      await onRefresh();
      setFormOpen(false);
      setEditingId(null);
      setMessage('AI knowledge & FAQ entry saved.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await initializeDefaultAiKnowledgeAdmin();
      await onRefresh();
      setMessage('Starter RIKZEN FAQs loaded into Firestore.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to load starter FAQs.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    setMessage(null);
    try {
      await deleteAiKnowledgeAdmin(id);
      await onRefresh();
      setMessage('Entry deleted.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to delete entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            RIKZEN AI Knowledge &amp; FAQs ({entries.length})
          </h2>
          <p className="text-xs text-slate-500">
            Active entries here power both the public FAQ page and RIKZEN AI Assistant responses.
            The assistant only uses verified information you approve here.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {entries.length === 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSeedDefaults()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Load Starter FAQs</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Entry</span>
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
              {editingId ? 'Edit Knowledge Entry' : 'Add Approved FAQ / AI Knowledge'}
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
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as AiKnowledgeCategory })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Display Order
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={form.displayOrder}
                onChange={(e) =>
                  setForm({ ...form, displayOrder: Number(e.target.value) || 1 })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900"
              />
            </div>

            <label className="flex items-center gap-2 pt-5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="rounded border-slate-300"
              />
              Active (visible to FAQ &amp; RIKZEN AI)
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Question or Topic *
            </label>
            <input
              type="text"
              required
              minLength={5}
              maxLength={240}
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              placeholder="e.g., How do I track my project enquiry status?"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Approved Factual Answer *
            </label>
            <textarea
              required
              minLength={10}
              maxLength={1500}
              rows={4}
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              placeholder="Write a clear, accurate answer that RIKZEN AI and the FAQ page can share with customers..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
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
              {saving ? 'Saving...' : editingId ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <Bot className="w-8 h-8 text-blue-600 mx-auto" />
          <p className="text-sm font-medium text-slate-900">
            Using built-in baseline FAQs until you customize entries here
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click &ldquo;Load Starter FAQs&rdquo; to save the default FAQs to Firestore so you can
            edit them, or click &ldquo;Add Entry&rdquo; to publish new approved knowledge for RIKZEN AI.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row items-start justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs text-slate-500 tabular-nums">
                  <span className="font-semibold text-blue-600">{item.category}</span>
                  <span> · Order #{item.displayOrder}</span>
                  <span> · {item.active ? 'Active' : 'Hidden'}</span>
                </p>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  {item.question}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {item.answer}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  disabled={saving}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
