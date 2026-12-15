import { useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  Image as ImageIcon,
  Info,
  Maximize2,
  Monitor,
  Pencil,
  Plus,
  Send,
  Smartphone,
  Tablet,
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
import { formatAdminFriendlyError } from '../../lib/adminAuth';
import {
  BANNER_RECOMMENDATIONS,
  detectFormatFromMimeOrName,
  detectImageMetadataFromFile,
  detectImageMetadataFromUrl,
  formatAspectRatio,
  formatFileSize,
} from '../../lib/imageMetadata';
import {
  HomepageBannerCarousel,
  type BannerPreviewMode,
} from '../../components/HomepageBannerCarousel';
import { ResilientImage } from '../../components/ResilientImage';
import type {
  BannerImagePosition,
  BannerObjectFit,
  HomepageBannerItem,
} from '../../types/rikzen';

interface AdminBannerManagerPanelProps {
  banners: HomepageBannerItem[];
  onRefresh: () => Promise<void>;
}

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
    desktopImageUrl: '',
    mobileImageUrl: '',
    desktopWidth: 0,
    desktopHeight: 0,
    desktopFileSize: 0,
    desktopFormat: '',
    mobileWidth: 0,
    mobileHeight: 0,
    mobileFileSize: 0,
    mobileFormat: '',
    objectFit: 'contain',
    imagePosition: 'center',
    displayOrder: nextOrder,
    isActive: true,
    publicationStatus: 'draft',
  };
}

interface ImageSpecBadgeProps {
  width?: number;
  height?: number;
  fileSize?: number;
  format?: string;
  url?: string;
}

function ImageSpecGrid({ width = 0, height = 0, fileSize = 0, format = '', url = '' }: ImageSpecBadgeProps) {
  const resolvedFormat = format || (url ? detectFormatFromMimeOrName('', url) : '—');
  const dims = width > 0 && height > 0 ? `${width} × ${height} px` : 'Auto-detecting...';
  const ratio = width > 0 && height > 0 ? formatAspectRatio(width, height) : '—';
  const sizeLabel = fileSize > 0 ? formatFileSize(fileSize) : 'External URL';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs">
      <div>
        <p className="text-[11px] text-slate-500">Dimensions</p>
        <p className="mt-0.5 font-semibold tabular-nums text-slate-900">{dims}</p>
      </div>
      <div>
        <p className="text-[11px] text-slate-500">Aspect Ratio</p>
        <p className="mt-0.5 font-semibold tabular-nums text-slate-900">{ratio}</p>
      </div>
      <div>
        <p className="text-[11px] text-slate-500">File Size</p>
        <p className="mt-0.5 font-semibold tabular-nums text-slate-900">{sizeLabel}</p>
      </div>
      <div>
        <p className="text-[11px] text-slate-500">Format</p>
        <p className="mt-0.5 font-semibold text-[#2563EB]">{resolvedFormat}</p>
      </div>
    </div>
  );
}

export function AdminBannerManagerPanel({
  banners,
  onRefresh,
}: AdminBannerManagerPanelProps) {
  const [editingBanner, setEditingBanner] = useState<HomepageBannerItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<HomepageBannerInput>(() => createEmptyForm(1));

  const [previewViewport, setPreviewViewport] = useState<Exclude<BannerPreviewMode, 'responsive'>>('desktop');
  const [modalPreviewBanner, setModalPreviewBanner] = useState<HomepageBannerItem | null>(null);
  const [modalPreviewMode, setModalPreviewMode] =
    useState<Exclude<BannerPreviewMode, 'responsive'>>('desktop');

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
      title: banner.title || '',
      desktopImageUrl: banner.desktopImageUrl,
      mobileImageUrl: banner.mobileImageUrl || '',
      desktopWidth: banner.desktopWidth || 0,
      desktopHeight: banner.desktopHeight || 0,
      desktopFileSize: banner.desktopFileSize || 0,
      desktopFormat:
        banner.desktopFormat ||
        (banner.desktopImageUrl ? detectFormatFromMimeOrName('', banner.desktopImageUrl) : ''),
      mobileWidth: banner.mobileWidth || 0,
      mobileHeight: banner.mobileHeight || 0,
      mobileFileSize: banner.mobileFileSize || 0,
      mobileFormat:
        banner.mobileFormat ||
        (banner.mobileImageUrl ? detectFormatFromMimeOrName('', banner.mobileImageUrl) : ''),
      objectFit: banner.objectFit === 'cover' ? 'cover' : 'contain',
      imagePosition: banner.imagePosition || 'center',
      displayOrder: banner.displayOrder ?? 1,
      isActive: banner.isActive,
      publicationStatus: banner.publicationStatus,
    });
    setPreviewViewport('desktop');
    setEditorOpen(true);

    // Backfill dimensions for older banners that were saved before metadata detection
    if (banner.desktopImageUrl && (!banner.desktopWidth || !banner.desktopHeight)) {
      void detectImageMetadataFromUrl(banner.desktopImageUrl)
        .then((meta) => {
          setForm((prev) => ({
            ...prev,
            desktopWidth: meta.width,
            desktopHeight: meta.height,
            desktopFormat: prev.desktopFormat || meta.format,
          }));
        })
        .catch(() => undefined);
    }
    if (banner.mobileImageUrl && (!banner.mobileWidth || !banner.mobileHeight)) {
      void detectImageMetadataFromUrl(banner.mobileImageUrl)
        .then((meta) => {
          setForm((prev) => ({
            ...prev,
            mobileWidth: meta.width,
            mobileHeight: meta.height,
            mobileFormat: prev.mobileFormat || meta.format,
          }));
        })
        .catch(() => undefined);
    }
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
    setNotice(null);
    if (variant === 'desktop') {
      setUploadingDesktop(true);
    } else {
      setUploadingMobile(true);
    }

    try {
      // 1. Automatically detect width, height, aspect ratio, file size, and format
      const detected = await detectImageMetadataFromFile(file);

      // 2. Upload image to Firebase Storage
      const uploaded = await uploadMediaFile(file, 'banners', variant);

      setForm((prev) =>
        variant === 'desktop'
          ? {
              ...prev,
              desktopImageUrl: uploaded.url,
              desktopWidth: detected.width,
              desktopHeight: detected.height,
              desktopFileSize: detected.fileSize,
              desktopFormat: detected.format,
              title: prev.title || file.name.replace(/\.[^.]+$/, '').slice(0, 80),
            }
          : {
              ...prev,
              mobileImageUrl: uploaded.url,
              mobileWidth: detected.width,
              mobileHeight: detected.height,
              mobileFileSize: detected.fileSize,
              mobileFormat: detected.format,
            },
      );

      setNotice(
        `${variant === 'desktop' ? 'Desktop' : 'Mobile'} banner uploaded (${detected.width} × ${
          detected.height
        } px · ${formatFileSize(detected.fileSize)} · ${detected.format}).`,
      );
    } catch (err) {
      setError(
        formatAdminFriendlyError(
          err,
          'Banner image upload failed. Please check your permissions or try again.',
        ),
      );
    } finally {
      if (variant === 'desktop') {
        setUploadingDesktop(false);
      } else {
        setUploadingMobile(false);
      }
    }
  };

  const handleUrlBlurDetect = async (variant: 'desktop' | 'mobile', url: string) => {
    const clean = url.trim();
    if (!clean) return;
    try {
      const detected = await detectImageMetadataFromUrl(clean);
      setForm((prev) =>
        variant === 'desktop'
          ? {
              ...prev,
              desktopWidth: detected.width,
              desktopHeight: detected.height,
              desktopFormat: detected.format,
            }
          : {
              ...prev,
              mobileWidth: detected.width,
              mobileHeight: detected.height,
              mobileFormat: detected.format,
            },
      );
    } catch {
      // Ignore if remote host blocks image probe; preview still renders cleanly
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
          ? 'Image-only banner published live to the RIKZEN homepage.'
          : 'Banner saved as draft. Only published enabled banners appear on the homepage.',
      );
    } catch (err) {
      setError(
        formatAdminFriendlyError(
          err,
          'Banner update failed. Please check your permissions or try again.',
        ),
      );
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
      setError(issues.join(' '));
      return;
    }
    setSavingAction(`publish-${banner.id}`);
    try {
      await publishHomepageBannerAdmin(banner);
      await onRefresh();
      setNotice('Banner published live to the homepage.');
    } catch (err) {
      setError(
        formatAdminFriendlyError(
          err,
          'Banner publish failed. Please check your permissions or try again.',
        ),
      );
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
      setNotice('Banner reverted to its previous published image version.');
    } catch (err) {
      setError(
        formatAdminFriendlyError(
          err,
          'Banner revert failed. Please check your permissions or try again.',
        ),
      );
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
          ? 'Banner enabled.'
          : 'Banner disabled and hidden from the public homepage.',
      );
    } catch (err) {
      setError(
        formatAdminFriendlyError(
          err,
          'Banner status update failed. Please check your permissions or try again.',
        ),
      );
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
      setError(
        formatAdminFriendlyError(
          err,
          'Banner reorder failed. Please check your permissions or try again.',
        ),
      );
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
      setNotice('Banner deleted.');
    } catch (err) {
      setError(
        formatAdminFriendlyError(
          err,
          'Banner deletion failed. Please check your permissions or try again.',
        ),
      );
    } finally {
      setSavingAction(null);
    }
  };

  const publishReadinessIssues = validateHomepageBanner({
    ...form,
    publicationStatus: 'published',
  });

  const lowResDesktopWarning =
    (form.desktopWidth || 0) > 0 && (form.desktopWidth || 0) < 960;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-xl border border-pink-200/70 rikzen-soft-band p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#E63946]">
            Homepage Management · Image-Only Banner Manager
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Image-Only Homepage Banners</h2>
          <p className="mt-1 text-sm text-slate-600">
            Upload crisp full-width banner images with automatic size &amp; aspect-ratio detection.
            No headings, text overlays, or buttons are placed over your artwork.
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
              <span>Upload New Banner</span>
            </button>
          )}
        </div>
      </div>

      {/* Recommended Banner Dimensions Guide */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Info className="w-4 h-4 text-[#2563EB]" />
          <span>Recommended Banner Dimensions</span>
        </div>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
            <p className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-[#2563EB]" />
              {BANNER_RECOMMENDATIONS.desktop.label}
            </p>
            <p className="font-medium text-slate-800">{BANNER_RECOMMENDATIONS.desktop.dimensions}</p>
            <p className="text-slate-500">{BANNER_RECOMMENDATIONS.desktop.ratio}</p>
            <p className="text-slate-500">{BANNER_RECOMMENDATIONS.desktop.formats}</p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
            <p className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Tablet className="w-3.5 h-3.5 text-[#2563EB]" />
              {BANNER_RECOMMENDATIONS.tablet.label}
            </p>
            <p className="font-medium text-slate-800">{BANNER_RECOMMENDATIONS.tablet.dimensions}</p>
            <p className="text-slate-500">{BANNER_RECOMMENDATIONS.tablet.ratio}</p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
            <p className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-[#E63946]" />
              {BANNER_RECOMMENDATIONS.mobile.label}
            </p>
            <p className="font-medium text-slate-800">{BANNER_RECOMMENDATIONS.mobile.dimensions}</p>
            <p className="text-slate-500">{BANNER_RECOMMENDATIONS.mobile.ratio}</p>
            <p className="text-slate-500">{BANNER_RECOMMENDATIONS.mobile.formats}</p>
          </div>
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

      {/* IMAGE-ONLY BANNER EDITOR + LIVE RESPONSIVE PREVIEW */}
      {editorOpen && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {editingBanner ? 'Edit / Replace Banner Image' : 'Upload New Image-Only Banner'}
              </h3>
              <p className="text-xs text-slate-500">
                Displays strictly the uploaded image — zero headings, zero buttons, zero overlays.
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
                <span>Revert to Previous Published Image</span>
              </button>
            )}
          </div>

          <div className="p-6 space-y-8">
            {/* LIVE IMAGE-ONLY PREVIEW (Desktop / Tablet / Mobile) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#2563EB]" />
                  <span className="text-sm font-semibold text-slate-900">Live Image Preview</span>
                  <span className="text-xs text-slate-500">
                    (Automatic height from uploaded image proportions)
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
                    onClick={() => setPreviewViewport('tablet')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      previewViewport === 'tablet'
                        ? 'bg-white text-[#2563EB] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                    <span>Tablet</span>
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
                {form.desktopImageUrl || form.mobileImageUrl ? (
                  <div
                    className={`rounded-lg overflow-hidden border border-slate-300/70 shadow-sm bg-white transition-all ${
                      previewViewport === 'mobile'
                        ? 'w-full max-w-[375px]'
                        : previewViewport === 'tablet'
                          ? 'w-full max-w-[720px]'
                          : 'w-full'
                    }`}
                  >
                    <HomepageBannerCarousel
                      banners={[
                        {
                          id: editingBanner?.id || 'preview',
                          title: form.title,
                          desktopImageUrl: form.desktopImageUrl,
                          mobileImageUrl: form.mobileImageUrl,
                          desktopWidth: form.desktopWidth,
                          desktopHeight: form.desktopHeight,
                          mobileWidth: form.mobileWidth,
                          mobileHeight: form.mobileHeight,
                          objectFit: form.objectFit,
                          imagePosition: form.imagePosition,
                        },
                      ]}
                      previewMode={previewViewport}
                      autoPlay={false}
                    />
                  </div>
                ) : (
                  <div className="w-full py-16 text-center text-slate-500 space-y-2">
                    <ImageIcon className="w-9 h-9 mx-auto text-slate-300" strokeWidth={1.5} />
                    <p className="text-sm font-medium text-slate-700">
                      Upload a desktop banner image below to preview it here
                    </p>
                    <p className="text-xs text-slate-500">
                      Dimensions, aspect ratio, file size, and format are detected automatically.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* DESKTOP & MOBILE UPLOAD CARDS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Desktop Upload Card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Monitor className="w-4 h-4 text-[#2563EB]" />
                    Desktop Banner Image *
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">1920 × 700 px ideal</span>
                </div>

                {form.desktopImageUrl && (
                  <div className="space-y-3">
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-white h-36 flex items-center justify-center">
                      <ResilientImage
                        src={form.desktopImageUrl}
                        alt="Desktop banner preview"
                        className="w-full h-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            desktopImageUrl: '',
                            desktopWidth: 0,
                            desktopHeight: 0,
                            desktopFileSize: 0,
                            desktopFormat: '',
                          }))
                        }
                        aria-label="Remove desktop banner image"
                        className="absolute top-2 right-2 p-1.5 rounded-md bg-slate-900/80 text-white hover:bg-[#E63946] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <ImageSpecGrid
                      width={form.desktopWidth}
                      height={form.desktopHeight}
                      fileSize={form.desktopFileSize}
                      format={form.desktopFormat}
                      url={form.desktopImageUrl}
                    />

                    {lowResDesktopWarning && (
                      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        Heads up: This image is {form.desktopWidth}px wide. For crisp full-width
                        desktop screens, 1440px–1920px wide images look sharpest.
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingDesktop
                        ? 'Uploading & Detecting...'
                        : form.desktopImageUrl
                          ? 'Replace Desktop Image'
                          : 'Upload Desktop Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      disabled={uploadingDesktop}
                      onChange={(e) => void handleImageUpload(e, 'desktop')}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs text-slate-500">WebP, PNG, JPEG, GIF (max 8 MB)</span>
                </div>

                <input
                  type="url"
                  value={form.desktopImageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, desktopImageUrl: e.target.value }))}
                  onBlur={(e) => void handleUrlBlurDetect('desktop', e.target.value)}
                  placeholder="Or paste an HTTPS desktop image URL..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {/* Mobile Upload Card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Smartphone className="w-4 h-4 text-[#E63946]" />
                    Mobile Banner Image (Optional)
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">1080 × 1080 / 720 px</span>
                </div>

                <p className="text-xs text-slate-500">
                  Upload a dedicated mobile banner if you want a taller composition on phones. If
                  left empty, mobile screens automatically scale your desktop image without distortion.
                </p>

                {form.mobileImageUrl && (
                  <div className="space-y-3">
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-white h-36 flex items-center justify-center">
                      <ResilientImage
                        src={form.mobileImageUrl}
                        alt="Mobile banner preview"
                        className="w-full h-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            mobileImageUrl: '',
                            mobileWidth: 0,
                            mobileHeight: 0,
                            mobileFileSize: 0,
                            mobileFormat: '',
                          }))
                        }
                        aria-label="Remove mobile banner image"
                        className="absolute top-2 right-2 p-1.5 rounded-md bg-slate-900/80 text-white hover:bg-[#E63946] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <ImageSpecGrid
                      width={form.mobileWidth}
                      height={form.mobileHeight}
                      fileSize={form.mobileFileSize}
                      format={form.mobileFormat}
                      url={form.mobileImageUrl}
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-slate-800 border border-slate-300 bg-white hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingMobile
                        ? 'Uploading & Detecting...'
                        : form.mobileImageUrl
                          ? 'Replace Mobile Image'
                          : 'Upload Mobile Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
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
                  onBlur={(e) => void handleUrlBlurDetect('mobile', e.target.value)}
                  placeholder="Or paste an optional mobile HTTPS image URL..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            {/* DISPLAY SETTINGS (Image Scaling, Position, Order, Enable/Disable) */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Maximize2 className="w-4 h-4 text-[#2563EB]" />
                <h4 className="text-sm font-bold text-slate-900">Display &amp; Proportion Settings</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="bnr-fit" className="block text-xs font-medium text-slate-700 mb-1">
                    Image Fit Mode
                  </label>
                  <select
                    id="bnr-fit"
                    value={form.objectFit || 'contain'}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        objectFit: e.target.value as BannerObjectFit,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="contain">Preserve Full Image (No Crop)</option>
                    <option value="cover">Edge-to-Edge Fill (Cover)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="bnr-pos" className="block text-xs font-medium text-slate-700 mb-1">
                    Focal Alignment
                  </label>
                  <select
                    id="bnr-pos"
                    value={form.imagePosition || 'center'}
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
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs tabular-nums text-slate-900 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label htmlFor="bnr-label" className="block text-xs font-medium text-slate-700 mb-1">
                    Internal Label (Admin Only)
                  </label>
                  <input
                    id="bnr-label"
                    type="text"
                    maxLength={140}
                    value={form.title || ''}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Optional name (never shown publicly)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="w-4 h-4 rounded border-slate-300 accent-[#2563EB]"
                />
                <span className="text-sm font-medium text-slate-800">
                  Enabled on Homepage (uncheck to keep hidden)
                </span>
              </label>
            </div>

            {/* Publish Validation Notice */}
            {publishReadinessIssues.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                {publishReadinessIssues.join(' ')}
              </div>
            )}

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
                  disabled={
                    savingAction !== null ||
                    uploadingDesktop ||
                    uploadingMobile ||
                    (!form.desktopImageUrl.trim() && !form.mobileImageUrl.trim())
                  }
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
                  <span>{savingAction === 'published' ? 'Publishing...' : 'Publish Banner'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BANNER LIST VIEW */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-base font-bold text-slate-900">Uploaded Homepage Banners</h3>
          <span className="text-xs text-slate-500">
            Multiple published banners automatically form a lightweight carousel
          </span>
        </div>

        {banners.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <ImageIcon className="w-9 h-9 text-[#2563EB] mx-auto" strokeWidth={1.6} />
            <h4 className="text-base font-semibold text-slate-900">No Banner Images Uploaded Yet</h4>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Upload your first banner image to showcase it full-width at the top of the RIKZEN
              homepage with zero text overlays.
            </p>
            <button
              type="button"
              onClick={openNewBannerEditor}
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload First Banner</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {banners.map((banner, index) => {
              const isPublished = banner.publicationStatus === 'published';
              const isConfirmingDelete = confirmDeleteId === banner.id;
              const label = banner.title?.trim() || `Banner #${index + 1}`;
              const dimText =
                banner.desktopWidth && banner.desktopHeight
                  ? `${banner.desktopWidth} × ${banner.desktopHeight} px`
                  : 'Auto size';
              const ratioText =
                banner.desktopWidth && banner.desktopHeight
                  ? formatAspectRatio(banner.desktopWidth, banner.desktopHeight)
                  : null;
              const sizeText =
                banner.desktopFileSize && banner.desktopFileSize > 0
                  ? formatFileSize(banner.desktopFileSize)
                  : null;
              const fmtText =
                banner.desktopFormat ||
                (banner.desktopImageUrl
                  ? detectFormatFromMimeOrName('', banner.desktopImageUrl)
                  : '');

              return (
                <div
                  key={banner.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-slate-50/60 transition-colors"
                >
                  {/* Left: Reorder + Thumbnail + Detected Image Specs */}
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
                      <button
                        type="button"
                        disabled={index === 0 || savingAction !== null}
                        onClick={() => void handleMove(index, -1)}
                        aria-label={`Move ${label} up`}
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
                        aria-label={`Move ${label} down`}
                        className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Clean Thumbnail */}
                    <div className="w-36 sm:w-44 h-20 sm:h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0 flex items-center justify-center">
                      <ResilientImage
                        src={banner.desktopImageUrl}
                        alt={label}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {/* Status & Auto-Detected Metadata */}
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
                          {banner.isActive ? 'Enabled' : 'Disabled'}
                        </span>
                        {banner.mobileImageUrl && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                            <Smartphone className="w-3 h-3 text-[#E63946]" />
                            Mobile image
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                        {label}
                      </h4>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                        <span>{dimText}</span>
                        {ratioText && <span>· {ratioText}</span>}
                        {sizeText && <span>· {sizeText}</span>}
                        {fmtText && <span className="font-semibold text-[#2563EB]">· {fmtText}</span>}
                      </div>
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
                      <span>Replace / Edit</span>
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
                          <span>Disable</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Enable</span>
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
                        aria-label={`Delete ${label}`}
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

      {/* LIVE IMAGE-ONLY PREVIEW MODAL */}
      {modalPreviewBanner && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${modalPreviewBanner.title || 'Banner'}`}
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
                  Preview: {modalPreviewBanner.title || 'Image-Only Banner'}
                </h3>
                <p className="text-xs text-slate-500">
                  {modalPreviewBanner.desktopWidth && modalPreviewBanner.desktopHeight
                    ? `${modalPreviewBanner.desktopWidth} × ${modalPreviewBanner.desktopHeight} px · `
                    : ''}
                  {modalPreviewBanner.desktopFileSize
                    ? `${formatFileSize(modalPreviewBanner.desktopFileSize)} · `
                    : ''}
                  {modalPreviewBanner.publicationStatus} ·{' '}
                  {modalPreviewBanner.isActive ? 'Enabled' : 'Disabled'}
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
                    onClick={() => setModalPreviewMode('tablet')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      modalPreviewMode === 'tablet'
                        ? 'bg-white text-[#2563EB]'
                        : 'text-slate-600'
                    }`}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                    <span>Tablet</span>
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
                className={`rounded-lg overflow-hidden border border-slate-300/70 shadow-sm bg-white ${
                  modalPreviewMode === 'mobile'
                    ? 'w-full max-w-[375px]'
                    : modalPreviewMode === 'tablet'
                      ? 'w-full max-w-[720px]'
                      : 'w-full'
                }`}
              >
                <HomepageBannerCarousel
                  banners={[modalPreviewBanner]}
                  previewMode={modalPreviewMode}
                  autoPlay={false}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
