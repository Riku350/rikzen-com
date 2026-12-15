import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import { deleteProjectAdmin, saveProjectAdmin } from '../../lib/firestoreService';
import { LIMITS, toSlug } from '../../lib/validation';
import { uploadMediaFile } from '../../lib/storageService';
import { ResilientImage } from '../../components/ResilientImage';
import type { ProjectItem, ProjectStatus } from '../../types/rikzen';

interface Props {
  projects: ProjectItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM = {
  title: '',
  slug: '',
  category: 'Business Websites',
  description: '',
  coverImage: '',
  screenshots: [] as string[],
  demoVideos: [] as string[],
  techStackInput: '',
  completionDate: '',
  liveDemoUrl: '',
  status: 'completed' as ProjectStatus,
  featured: false,
};

export function AdminProjectsPanel({ projects, onRefresh }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setMessage(null);
  };

  const openEdit = (p: ProjectItem) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      slug: p.slug,
      category: p.category,
      description: p.description,
      coverImage: p.coverImage,
      screenshots: [...p.screenshots],
      demoVideos: [...p.demoVideos],
      techStackInput: p.techStack.join(', '),
      completionDate: p.completionDate,
      liveDemoUrl: p.liveDemoUrl,
      status: p.status,
      featured: p.featured,
    });
    setFormOpen(true);
    setMessage(null);
  };

  const handleUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'cover' | 'screenshot' | 'video',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setMessage(null);
    try {
      const res = await uploadMediaFile(file, 'projects');
      if (target === 'cover') {
        setForm((prev) => ({ ...prev, coverImage: res.url }));
      } else if (target === 'screenshot') {
        setForm((prev) => ({
          ...prev,
          screenshots: [...prev.screenshots, res.url].slice(0, LIMITS.MAX_SCREENSHOTS),
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          demoVideos: [...prev.demoVideos, res.url].slice(0, LIMITS.MAX_VIDEOS),
        }));
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const techStack = form.techStackInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, LIMITS.MAX_TECH_STACK);

      await saveProjectAdmin(
        {
          title: form.title,
          slug: toSlug(form.slug || form.title),
          category: form.category,
          description: form.description,
          coverImage: form.coverImage,
          screenshots: form.screenshots,
          demoVideos: form.demoVideos,
          techStack,
          completionDate: form.completionDate,
          liveDemoUrl: form.liveDemoUrl,
          status: form.status,
          featured: form.featured,
        },
        editingId ?? undefined,
      );
      await onRefresh();
      setFormOpen(false);
      setEditingId(null);
      setMessage('Project saved successfully.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      await deleteProjectAdmin(id);
      await onRefresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to delete project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Portfolio Projects ({projects.length})
          </h2>
          <p className="text-xs text-slate-500">
            Only projects published here appear on the public RIKZEN portfolio.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Project</span>
        </button>
      </div>

      {message && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-700">
          {message}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Project' : 'Publish New Project'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Project Title *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.TITLE_MAX}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
              <input
                type="text"
                required
                maxLength={100}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g., Hotel Room Management"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Completion Date
              </label>
              <input
                type="text"
                maxLength={40}
                value={form.completionDate}
                onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
                placeholder="e.g., December 2026"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Live Demo URL (https://...)
              </label>
              <input
                type="url"
                maxLength={500}
                value={form.liveDemoUrl}
                onChange={(e) => setForm({ ...form, liveDemoUrl: e.target.value })}
                placeholder="https://example.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Technology Stack (comma-separated)
              </label>
              <input
                type="text"
                value={form.techStackInput}
                onChange={(e) => setForm({ ...form, techStackInput: e.target.value })}
                placeholder="React, TypeScript, PostgreSQL, Tailwind CSS"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="completed">Completed</option>
                  <option value="in_progress">In Progress</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
              <label className="flex items-center gap-2 pt-5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Featured Project
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Project Description *
            </label>
            <textarea
              required
              rows={4}
              maxLength={LIMITS.PROJECT_DESC_MAX}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          {/* Media Uploads */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Cover Image URL or Upload
              </label>
              <input
                type="text"
                value={form.coverImage}
                onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                placeholder="/uploads/... or https://..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Cover'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleUpload(e, 'cover')}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Screenshots ({form.screenshots.length}/{LIMITS.MAX_SCREENSHOTS})
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                <span>Add Screenshot</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleUpload(e, 'screenshot')}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
              {form.screenshots.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.screenshots.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          screenshots: prev.screenshots.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-[11px] px-2 py-1 rounded border border-slate-300 text-slate-600 hover:border-red-500 cursor-pointer"
                    >
                      Shot #{idx + 1} ×
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Demo Videos ({form.demoVideos.length}/{LIMITS.MAX_VIDEOS})
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload MP4 / WebM</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={(e) => void handleUpload(e, 'video')}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
              {form.demoVideos.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.demoVideos.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          demoVideos: prev.demoVideos.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-[11px] px-2 py-1 rounded border border-slate-300 text-slate-600 hover:border-red-500 cursor-pointer"
                    >
                      Video #{idx + 1} ×
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-5 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Update Project' : 'Publish Project'}
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No projects published yet. Click &ldquo;Add Project&rdquo; to publish your first genuine
          RIKZEN project.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => (
            <div
              key={project.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-slate-100 border-b border-slate-100">
                <ResilientImage
                  src={project.coverImage}
                  alt={project.title}
                  fallbackTitle={project.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-blue-600">
                    {project.category}
                    {project.featured ? ' · Featured' : ''}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{project.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                    {project.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(project)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(project.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
