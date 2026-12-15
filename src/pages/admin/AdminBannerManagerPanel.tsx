import { useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  Image as ImageIcon,
  Monitor,
  Pencil,
  Plus,
  Send,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteHomepageBannerAdmin,
  publishHomepageBannerAdmin,
  reorderHomepageBannersAdmin,
  revertHomepageBannerAdmin,
  saveHomepageBannerAdmin,
  toggleHomepageBannerActiveAdmin,
  validateHomepageBanner,
  type HomepageBannerInput,
} from '../../lib/firestoreService';
import { uploadMediaFile } from '../../lib/storageService';
import { HomepageBannerCarousel } from '../../components/HomepageBannerCarousel';
import { ResilientImage } from '../../components/ResilientImage';
import type {
  BannerImagePosition,
  BannerTextAlignment,
  HomepageBannerItem,
} from '../../types/rikzen';

interface AdminBannerManagerPanelProps {
  banners: HomepageBannerItem[];
  onRefresh: () => Promise<void>;
}

const INTERNAL_PAGE_PRESETS: { label: string; value: string }[] = [
  { label: 'Request a Quote (/request-quote)', value: '/request-quote' },
  { label: 'Services (/services)', value: '/services' },
  { label: 'Our Projects (/projects)', value: '/projects' },
  { label: 'Gallery (/gallery)', value: '/gallery' },
  { label: 'About RIKZEN (/about)', value: '/about' },
  { label: 'Contact Us (/contact)', value: '/contact' },
  { label: 'Client Reviews (/reviews)', value: '/reviews' },
  { label: 'Track Enquiry (/track-enquiry)', value: '/track-enquiry' },
];

const IMAGE_POSITIONS: { value: BannerImagePosition; label: string }[] = [
  { value: 'center', label: 'Center' },
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];

function createEmptyForm(nextOrder: number): HomepageBannerInput {
  return {
    title: '',
    subtitle: 'RIKZEN Digital Solutions',
    description: '',
    desktopImageUrl: '',
    mobileImageUrl: '',
    buttonText: 'Start Your Project',
    buttonUrl: '/request-quote',
    textAlignment: 'left',
    imagePosition: 'center',
    overlayOpacity: 48,
    displayOrder: nextOrder,
    isActive: true,
    publicationStatus: 'draft',
  };
}

export function AdminBannerManagerPanel({
  banners,
  onRefresh,
}: AdminBannerManagerPanelProps) {
  const [editingBanner, setEditingBanner] = useState<HomepageBannerItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<HomepageBannerInput>(() => createEmptyForm(1));

  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [modalPreviewBanner, setModalPreviewBanner] = useState<HomepageBannerItem | null>(null);
  const [modalPreviewMode, setModalPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [savingAction, setSavingAction] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const publishedActiveCount = banners.filter(
    (b) => b.publicationStatus === 'published' && b.isActive,
  ).length;
  const draftCount = banners.filter((b) => b.publicationStatus === 'draft').length;

  const openNewBannerEditor = () => {
    setError(null);
    setNotice(null);
    setEditingBanner(null);
    setForm(createEmptyForm(banners.length + 1));
    setPreviewViewport('desktop');
    setEditorOpen(true);
  };

  const openEditBannerEditor = (banner: HomepageBannerItem) => {
    setError(null);
    setNotice(null);
    setEditingBanner(banner);
    setForm({
      title: banner.title,
      subtitle: banner.subtitle,
      description: banner.description,
      desktopImageUrl: banner.desktopImageUrl,
      mobileImageUrl: banner.mobileImageUrl,
      buttonText: banner.buttonText,
      buttonUrl: banner.buttonUrl,
      textAlignment: banner.textAlignment || 'left',
      imagePosition: banner.imagePosition || 'center',
      overlayOpacity: banner.overlayOpacity ?? 48,
      displayOrder: banner.displayOrder ?? 1,
      isActive: banner.isActive,
      publicationStatus: banner.publicationStatus,
    });
    setPreviewViewport('desktop');
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditingBanner(null);
    setError(null);
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    variant: 'desktop' | 'mobile',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    if (variant === 'desktop') {
      setUploadingDesktop(true);
    } else {
      setUploadingMobile(true);
    }

    try {
      const uploaded = await uploadMediaFile(file, 'banners', variant);
      setForm((prev) =>
        variant === 'desktop'
          ? { ...prev, desktopImageUrl: uploaded.url }
          : { ...prev, mobileImageUrl: uploaded.url },
      );
      setNotice(
        variant === 'desktop'
          ? 'Desktop banner image uploaded. Preview updated below.'
          : 'Mobile banner image uploaded. Switch preview to Mobile to inspect.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Banner image upload failed.');
    } finally {
      if (variant === 'desktop') {
        setUploadingDesktop(false);
      } else {
        setUploadingMobile(false);
      }
    }
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    setError(null);
    setNotice(null);

    const candidate: HomepageBannerInput = {
      ...form,
      publicationStatus: targetStatus,
    };

    const issues = validateHomepageBanner(candidate);
    if (issues.length > 0) {
      setError(issues.join(' '));
      return;
    }

    setSavingAction(targetStatus);
    try {
      await saveHomepageBannerAdmin(candidate, editingBanner);
      await onRefresh();
      setEditorOpen(false);
      setEditingBanner(null);
      setNotice(
        targetStatus === 'published'
          ? 'Banner published live to the RIKZEN homepage.'
          : 'Banner saved as draft. Only published active banners appear on the homepage.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save banner.');
    } finally {
      setSavingAction(null);
    }
  };

  const handleQuickPublish = async (banner: HomepageBannerItem) => {
    setError(null);
    setNotice(null);
    const issues = validateHomepageBanner({
      ...banner,
      publicationStatus: 'published',
    });
    if (issues.length > 0) {
      setError(`Cannot publish "${banner.title || 'Untitled'}": ${issues.join(' ')}`);
      return;
    }
    setSavingAction(`publish-${banner.id}`);
    try {
      await publishHomepageBannerAdmin(banner);
      await onRefresh();
      setNotice(`"${banner.title}" is now published.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish banner.');
    } finally {
      setSavingAction(null);
    }
  };

  const handleRevert = async (banner: HomepageBannerItem) => {
    setError(null);
    setNotice(null);
    setSavingAction(`revert-${banner.id}`);
    try {
      await revertHomepageBannerAdmin(banner);
      await onRefresh();
      if (editingBanner?.id === banner.id) {
        setEditorOpen(false);
        setEditingBanner(null);
      }
      setNotice(`Reverted "${banner.title}" to its previous published version.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to revert banner.');
    } finally {
      setSavingAction(null);
    }
  };

  const handleToggleActive = async (banner: HomepageBannerItem) => {
    setError(null);
    setNotice(null);
    setSavingAction(`toggle-${banner.id}`);
    try {
      await toggleHomepageBannerActiveAdmin(banner.id, !banner.isActive);
      await onRefresh();
      setNotice(
        !banner.isActive
          ? `"${banner.title}" activated.`
          : `"${banner.title}" deactivated and hidden from public visitors.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update active status.');
    } finally {
      setSavingAction(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= banners.length) return;
    setError(null);
    setNotice(null);

    const reordered = [...banners];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setSavingAction('reorder');
    try {
      await reorderHomepageBannersAdmin(reordered.map((b) => b.id));
      await onRefresh();
      setNotice('Banner display order updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reorder banners.');
    } finally {
      setSavingAction(null);
    }
  };

  const handleDelete = async (banner: HomepageBannerItem) => {
    setError(null);
    setNotice(null);
    setSavingAction(`delete-${banner.id}`);
    try {
      await deleteHomepageBannerAdmin(banner.id);
      setConfirmDeleteId(null);
      await onRefresh();
      setNotice(`Banner "${banner.title}" deleted.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete banner.');
    } finally {
      setSavingAction(null);
    }
  };

  const publishReadinessIssues = validateHomepageBanner({
    ...form,
    publicationStatus: 'published',
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-xl border border-pink-200/70 rikzen-soft-band p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#E63946]">
            Homepage Management · Banner Manager
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Homepage Banners</h2>
          <p className="mt-1 text-sm text-slate-600">
            Upload desktop &amp; mobile banners, customize text and overlay contrast, preview live,
            and publish only when ready.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 tabular-nums">
            <span>
              <strong className="text-slate-900">{publishedActiveCount}</strong> live on homepage
            </span>
            <span>·</span>
            <span>
              <strong className="text-slate-900">{draftCount}</strong> drafts
            </span>
            <span>·</span>
            <span>
              <strong className="text-slate-900">{banners.length}</strong> total banners
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {editorOpen ? (
            <button
              type="button"
              onClick={closeEditor}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Close Editor</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openNewBannerEditor}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Banner</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* VISUAL EDITOR + LIVE PREVIEW */}
      {editorOpen && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {editingBanner ? `Edit Banner: ${editingBanner.title || 'Untitled'}` : 'Create Homepage Banner'}
              </h3>
              <p className="text-xs text-slate-500">
                Changes are only visible to public visitors after clicking Publish Changes.
              </p>
            </div>
            {editingBanner?.previousPublishedVersion && (
              <button
                type="button"
                disabled={savingAction !== null}
                onClick={() => void handleRevert(editingBanner)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-50 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>Revert to Previous Published Version</span>
              </button>
            )}
          </div>

          <div className="p-6 space-y-8">
            {/* LIVE INTERACTIVE PREVIEW */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#2563EB]" />
                  <span className="text-sm font-semibold text-slate-900">Live Preview</span>
                  <span className="text-xs text-slate-500">
                    (Exact homepage rendering)
                  </span>
                </div>

                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      previewViewport === 'desktop'
                        ? 'bg-white text-[#2563EB] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      previewViewport === 'mobile'
                        ? 'bg-white text-[#2563EB] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-100/80 p-3 sm:p-4 flex justify-center">
                <div
                  className={`rounded-xl overflow-hidden border border-slate-300/70 shadow-sm transition-all ${
                    previewViewport === 'mobile' ? 'w-full max-w-[380px]' : 'w-full'
                  }`}
                >
                  <HomepageBannerCarousel
                    banners={[
                      {
                        id: editingBanner?.id || 'preview',
                        title: form.title || 'Your Banner Heading Appears Here',
                        subtitle: form.subtitle,
                        description:
                          form.description ||
                          'Add a clear description to introduce your featured service, offer, or portfolio highlight.',
                        desktopImageUrl: form.desktopImageUrl,
                        mobileImageUrl: form.mobileImageUrl,
                        buttonText: form.buttonText,
                        buttonUrl: form.buttonUrl,
                        textAlignment: form.textAlignment,
                        imagePosition: form.imagePosition,
                        overlayOpacity: form.overlayOpacity,
                      },
                    ]}
                    previewMode={previewViewport}
                    autoPlay={false}
                    disableLinks
                  />
                </div>
              </div>
            </div>

            {/* FORM CONTROLS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Column 1: Images & Visual Styling */}
              <div className="space-y-5">
                <h4 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  1. Banner Images (Desktop &amp; Mobile)
                </h4>

                {/* Desktop Image */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Monitor className="w-4 h-4 text-[#2563EB]" />
                      Desktop Banner Image *
                    </span>
                    <span className="text-xs text-slate-500">Recommended 1920×800px</span>
                  </div>

                  {form.desktopImageUrl && (
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-900 h-28">
                      <ResilientImage
                        src={form.desktopImageUrl}
                        alt="Desktop banner preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, desktopImageUrl: '' }))}
                        aria-label="Remove desktop image"
                        className="absolute top-2 right-2 p-1.5 rounded-md bg-slate-900/80 text-white hover:bg-[#E63946] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingDesktop
                          ? 'Uploading...'
                          : form.desktopImageUrl
                            ? 'Replace Desktop Image'
                            : 'Upload Desktop Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={uploadingDesktop}
                        onChange={(e) => void handleImageUpload(e, 'desktop')}
                        className="hidden"
                      />
                    </label>
                    <span className="text-xs text-slate-500">PNG, JPG, WebP (max 8 MB)</span>
                  </div>

                  <input
                    type="url"
                    value={form.desktopImageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, desktopImageUrl: e.target.value }))}
                    placeholder="Or paste an HTTPS image URL..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                {/* Mobile Image */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Smartphone className="w-4 h-4 text-[#E63946]" />
                      Mobile Banner Image (Optional)
                    </span>
                    <span className="text-xs text-slate-500">Recommended 800×900px</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    If left empty, mobile screens cleanly adapt the desktop banner image.
                  </p>

                  {form.mobileImageUrl && (
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-900 h-28 w-40">
                      <ResilientImage
                        src={form.mobileImageUrl}
                        alt="Mobile banner preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, mobileImageUrl: '' }))}
                        aria-label="Remove mobile image"
                        className="absolute top-2 right-2 p-1.5 rounded-md bg-slate-900/80 text-white hover:bg-[#E63946] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-800 border border-slate-300 bg-white hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingMobile
                          ? 'Uploading...'
                          : form.mobileImageUrl
                            ? 'Replace Mobile Image'
                            : 'Upload Mobile Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={uploadingMobile}
                        onChange={(e) => void handleImageUpload(e, 'mobile')}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <input
                    type="url"
                    value={form.mobileImageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, mobileImageUrl: e.target.value }))}
                    placeholder="Or paste an optional mobile HTTPS image URL..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                {/* Layout & Overlay Controls */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Layout, Alignment &amp; Overlay
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Text Alignment */}
                    <div>
                      <span className="block text-xs font-medium text-slate-700 mb-1.5">
                        Text Alignment
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'left', label: 'Left', Icon: AlignLeft },
                            { id: 'center', label: 'Center', Icon: AlignCenter },
                            { id: 'right', label: 'Right', Icon: AlignRight },
                          ] as {
                            id: BannerTextAlignment;
                            label: string;
                            Icon: typeof AlignLeft;
                          }[]
                        ).map(({ id, label, Icon }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, textAlignment: id }))}
                            className={`flex items-center justify-center gap-1 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                              form.textAlignment === id
                                ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Image Position */}
                    <div>
                      <label
                        htmlFor="bnr-img-pos"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Image Positioning
                      </label>
                      <select
                        id="bnr-img-pos"
                        value={form.imagePosition}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            imagePosition: e.target.value as BannerImagePosition,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#2563EB]"
                      >
                        {IMAGE_POSITIONS.map((pos) => (
                          <option key={pos.value} value={pos.value}>
                            {pos.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Overlay Intensity Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <label htmlFor="bnr-overlay" className="font-medium text-slate-700">
                        Overlay Intensity (Text Readability Scrim)
                      </label>
                      <span className="font-semibold tabular-nums text-[#2563EB]">
                        {form.overlayOpacity}%
                      </span>
                    </div>
                    <input
                      id="bnr-overlay"
                      type="range"
                      min={0}
                      max={85}
                      step={5}
                      value={form.overlayOpacity}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, overlayOpacity: Number(e.target.value) }))
                      }
                      className="w-full accent-[#2563EB] cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>0% Clear</span>
                      <span>45% Balanced</span>
                      <span>85% Deep Contrast</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Column 2: Copy, CTA Button & Visibility */}
              <div className="space-y-5">
                <h4 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  2. Banner Content &amp; Call-To-Action
                </h4>

                <div>
                  <label htmlFor="bnr-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Banner Heading *
                  </label>
                  <input
                    id="bnr-title"
                    type="text"
                    maxLength={140}
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g., Websites & Software That Help Your Business Grow."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label htmlFor="bnr-subtitle" className="block text-xs font-medium text-slate-700 mb-1">
                    Banner Subtitle (Optional Kicker)
                  </label>
                  <input
                    id="bnr-subtitle"
                    type="text"
                    maxLength={160}
                    value={form.subtitle}
                    onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                    placeholder="e.g., RIKZEN · Bettiah, Bihar"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label htmlFor="bnr-desc" className="block text-xs font-medium text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    id="bnr-desc"
                    rows={3}
                    maxLength={500}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Short, clear description of what visitors should know..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB] resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bnr-btn-text" className="block text-xs font-medium text-slate-700 mb-1">
                      Button Text
                    </label>
                    <input
                      id="bnr-btn-text"
                      type="text"
                      maxLength={60}
                      value={form.buttonText}
                      onChange={(e) => setForm((p) => ({ ...p, buttonText: e.target.value }))}
                      placeholder="e.g., Start Your Project"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label htmlFor="bnr-btn-url" className="block text-xs font-medium text-slate-700 mb-1">
                      Button Destination (Internal Page or URL)
                    </label>
                    <input
                      id="bnr-btn-url"
                      type="text"
                      maxLength={500}
                      value={form.buttonUrl}
                      onChange={(e) => setForm((p) => ({ ...p, buttonUrl: e.target.value }))}
                      placeholder="/request-quote or https://..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                {/* Quick-pick Internal Page Selector */}
                <div>
                  <label htmlFor="bnr-preset-url" className="block text-xs font-medium text-slate-600 mb-1">
                    Quick-Pick Internal Page
                  </label>
                  <select
                    id="bnr-preset-url"
                    value={
                      INTERNAL_PAGE_PRESETS.some((p) => p.value === form.buttonUrl)
                        ? form.buttonUrl
                        : ''
                    }
                    onChange={(e) => {
                      if (e.target.value) {
                        setForm((p) => ({ ...p, buttonUrl: e.target.value }));
                      }
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="">Choose a RIKZEN page...</option>
                    {INTERNAL_PAGE_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Order & Active Toggle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label htmlFor="bnr-order" className="block text-xs font-medium text-slate-700 mb-1">
                      Display Order
                    </label>
                    <input
                      id="bnr-order"
                      type="number"
                      min={1}
                      max={100}
                      value={form.displayOrder}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          displayOrder: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="flex items-end pb-1">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 accent-[#2563EB]"
                      />
                      <span className="text-sm font-medium text-slate-800">
                        Active on Homepage
                      </span>
                    </label>
                  </div>
                </div>

                {/* Publish Validation Checklist */}
                {publishReadinessIssues.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1">
                    <p className="font-semibold">Before publishing live:</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {publishReadinessIssues.map((msg) => (
                        <li key={msg}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Editor Action Bar */}
            <div className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={closeEditor}
                disabled={savingAction !== null}
                className="px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={savingAction !== null || uploadingDesktop || uploadingMobile}
                  onClick={() => void handleSave('draft')}
                  className="px-5 py-2.5 rounded-lg text-sm font-semibold border border-[#2563EB] text-[#2563EB] bg-white hover:bg-blue-50 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {savingAction === 'draft' ? 'Saving Draft...' : 'Save as Draft'}
                </button>
                <button
                  type="button"
                  disabled={
                    savingAction !== null ||
                    uploadingDesktop ||
                    uploadingMobile ||
                    publishReadinessIssues.length > 0
                  }
                  onClick={() => void handleSave('published')}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{savingAction === 'published' ? 'Publishing...' : 'Publish Changes'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BANNER LIST VIEW */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-base font-bold text-slate-900">All Homepage Banners</h3>
          <span className="text-xs text-slate-500">
            Ordered top to bottom on the homepage
          </span>
        </div>

        {banners.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <ImageIcon className="w-9 h-9 text-[#2563EB] mx-auto" strokeWidth={1.6} />
            <h4 className="text-base font-semibold text-slate-900">No Custom Banners Added Yet</h4>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Right now the homepage displays the clean default RIKZEN hero section. Add a banner to
              manage custom imagery, messaging, and slides live from Firebase.
            </p>
            <button
              type="button"
              onClick={openNewBannerEditor}
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Banner</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {banners.map((banner, index) => {
              const isPublished = banner.publicationStatus === 'published';
              const isConfirmingDelete = confirmDeleteId === banner.id;

              return (
                <div
                  key={banner.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-slate-50/60 transition-colors"
                >
                  {/* Left: Order + Thumbnail + Info */}
                  <div className="flex items-start gap-4 min-w-0">
                    {/* Reorder Controls */}
                    <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
                      <button
                        type="button"
                        disabled={index === 0 || savingAction !== null}
                        onClick={() => void handleMove(index, -1)}
                        aria-label={`Move ${banner.title} up`}
                        className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold tabular-nums text-slate-500">
                        #{index + 1}
                      </span>
                      <button
                        type="button"
                        disabled={index === banners.length - 1 || savingAction !== null}
                        onClick={() => void handleMove(index, 1)}
                        aria-label={`Move ${banner.title} down`}
                        className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Thumbnail */}
                    <div className="w-32 sm:w-40 h-20 sm:h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-900 shrink-0">
                      <ResilientImage
                        src={banner.desktopImageUrl}
                        alt={banner.title}
                        fallbackTitle={banner.title || 'Banner'}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Details */}
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                            isPublished
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {isPublished ? 'Published' : 'Draft'}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                            banner.isActive
                              ? 'bg-blue-50 text-[#2563EB] border border-blue-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {banner.isActive ? 'Active' : 'Inactive'}
                        </span>
                        {banner.mobileImageUrl && (
                          <span className="text-[11px] font-medium text-slate-500">
                            · Mobile image set
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                        {banner.title || 'Untitled Banner'}
                      </h4>

                      {banner.description && (
                        <p className="text-xs text-slate-600 line-clamp-1">{banner.description}</p>
                      )}

                      <p className="text-xs text-slate-500">
                        Align: <span className="capitalize">{banner.textAlignment}</span> · Overlay:{' '}
                        <span className="tabular-nums">{banner.overlayOpacity}%</span>
                        {banner.buttonText ? ` · CTA: "${banner.buttonText}"` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Right: Quick Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setModalPreviewBanner(banner);
                        setModalPreviewMode('desktop');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditBannerEditor(banner)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {!isPublished && (
                      <button
                        type="button"
                        disabled={savingAction !== null}
                        onClick={() => void handleQuickPublish(banner)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Publish</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={savingAction !== null}
                      onClick={() => void handleToggleActive(banner)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      {banner.isActive ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Deactivate</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Activate</span>
                        </>
                      )}
                    </button>

                    {banner.previousPublishedVersion && (
                      <button
                        type="button"
                        disabled={savingAction !== null}
                        onClick={() => void handleRevert(banner)}
                        title="Revert to previous published version"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-[#F472B6] hover:text-slate-900 disabled:opacity-50 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>Revert</span>
                      </button>
                    )}

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={savingAction !== null}
                          onClick={() => void handleDelete(banner)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(banner.id)}
                        aria-label={`Delete ${banner.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:border-red-300 hover:text-[#E63946] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* LIVE PREVIEW MODAL */}
      {modalPreviewBanner && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${modalPreviewBanner.title}`}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setModalPreviewBanner(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Preview: {modalPreviewBanner.title}
                </h3>
                <p className="text-xs text-slate-500">
                  Status: {modalPreviewBanner.publicationStatus} ·{' '}
                  {modalPreviewBanner.isActive ? 'Active' : 'Inactive'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setModalPreviewMode('desktop')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      modalPreviewMode === 'desktop'
                        ? 'bg-white text-[#2563EB]'
                        : 'text-slate-600'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalPreviewMode('mobile')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      modalPreviewMode === 'mobile'
                        ? 'bg-white text-[#2563EB]'
                        : 'text-slate-600'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Mobile</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setModalPreviewBanner(null)}
                  aria-label="Close preview"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 bg-slate-100 flex justify-center">
              <div
                className={`rounded-xl overflow-hidden border border-slate-300/70 shadow-sm ${
                  modalPreviewMode === 'mobile' ? 'w-full max-w-[380px]' : 'w-full'
                }`}
              >
                <HomepageBannerCarousel
                  banners={[modalPreviewBanner]}
                  previewMode={modalPreviewMode}
                  autoPlay={false}
                  disableLinks
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
