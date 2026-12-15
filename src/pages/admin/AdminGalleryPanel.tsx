import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Film, Plus, Trash2, Upload, X } from 'lucide-react';
import { deleteGalleryItemAdmin, saveGalleryItemAdmin } from '../../lib/firestoreService';
import { uploadMediaFile } from '../../lib/storageService';
import { ResilientImage } from '../../components/ResilientImage';
import type { GalleryItem, GalleryMediaType } from '../../types/rikzen';

interface Props {
  items: GalleryItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY = {
  title: '',
  category: 'Web Applications',
  mediaType: 'image' as GalleryMediaType,
  mediaUrl: '',
  thumbnailUrl: '',
  description: '',
};

export function AdminGalleryPanel({ items, onRefresh }: Props) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field: 'mediaUrl' | 'thumbnailUrl',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setMessage(null);
    try {
      const res = await uploadMediaFile(file, 'gallery');
      const isVideo = res.mimeType.startsWith('video/');
      setForm((prev) => ({
        ...prev,
        [field]: res.url,
        mediaType: field === 'mediaUrl' ? (isVideo ? 'video' : 'image') : prev.mediaType,
      }));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.mediaUrl.trim()) {
      setMessage('Please upload a file or enter a valid media URL.');
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await saveGalleryItemAdmin(form);
      await onRefresh();
      setForm(EMPTY);
      setFormOpen(false);
      setMessage('Gallery media published.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save media.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      await deleteGalleryItemAdmin(id);
      await onRefresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to delete item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Media Gallery ({items.length})</h2>
          <p className="text-xs text-slate-500">
            Upload photos and walkthrough videos displayed on the public Gallery page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Media</span>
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
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Add Gallery Media</h3>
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
              <input
                type="text"
                required
                maxLength={160}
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
                maxLength={80}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Media Type</label>
              <select
                value={form.mediaType}
                onChange={(e) =>
                  setForm({ ...form, mediaType: e.target.value as GalleryMediaType })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="image">Photo (Image)</option>
                <option value="video">Video (MP4 / WebM)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Media File or URL *
              </label>
              <input
                type="text"
                required
                value={form.mediaUrl}
                onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
                placeholder="/uploads/... or https://..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Photo or Video'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
                  onChange={(e) => void handleUpload(e, 'mediaUrl')}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Optional Video Poster / Thumbnail
              </label>
              <input
                type="text"
                value={form.thumbnailUrl}
                onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                placeholder="Optional thumbnail URL"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Thumbnail</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleUpload(e, 'thumbnailUrl')}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Caption / Description
            </label>
            <textarea
              rows={2}
              maxLength={800}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2.5">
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
              {saving ? 'Publishing...' : 'Publish to Gallery'}
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No gallery photos or videos uploaded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
              <div className="aspect-[16/10] bg-slate-100 border-b border-slate-100 flex items-center justify-center">
                {item.mediaType === 'video' ? (
                  item.thumbnailUrl ? (
                    <ResilientImage src={item.thumbnailUrl} alt={item.title} />
                  ) : (
                    <Film className="w-8 h-8 text-blue-600" />
                  )
                ) : (
                  <ResilientImage src={item.mediaUrl} alt={item.title} />
                )}
              </div>
              <div className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-blue-600">
                    {item.category} · {item.mediaType}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 truncate">
                    {item.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
