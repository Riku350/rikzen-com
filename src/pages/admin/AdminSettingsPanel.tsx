import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Save, Shield, Trash2, Upload, UserPlus } from 'lucide-react';
import {
  addAdminRole,
  removeAdminRole,
  saveSocialLinksAdmin,
  saveWebsiteSettingsAdmin,
} from '../../lib/firestoreService';
import { isSafeSocialUrl, PATTERNS } from '../../lib/validation';
import { uploadMediaFile } from '../../lib/storageService';
import { SocialPlatformIcon } from '../../components/SocialBrandIcons';
import type { AdminRoleItem, SocialLinkItem, WebsiteSettings } from '../../types/rikzen';

interface Props {
  initialSettings: WebsiteSettings;
  initialSocials: SocialLinkItem[];
  admins: AdminRoleItem[];
  currentAdminEmail: string;
  onRefresh: () => Promise<void>;
}

export function AdminSettingsPanel({
  initialSettings,
  initialSocials,
  admins,
  currentAdminEmail,
  onRefresh,
}: Props) {
  const [settings, setSettings] = useState<WebsiteSettings>(initialSettings);
  const [socials, setSocials] = useState<SocialLinkItem[]>(initialSocials);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'admin' | 'super_admin'>('admin');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    setStatusMsg(null);
    try {
      const res = await uploadMediaFile(file, 'branding');
      setSettings((prev) => ({ ...prev, logoUrl: res.url }));
      setStatusMsg('Logo uploaded. Click "Save Website & SEO Settings" to publish.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await saveWebsiteSettingsAdmin(settings);
      await onRefresh();
      setStatusMsg('Website branding, homepage content, and SEO metadata saved.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSocials = async (e: FormEvent) => {
    e.preventDefault();
    for (const link of socials) {
      if (link.url.trim() && !isSafeSocialUrl(link.url)) {
        setStatusMsg(`Invalid URL for ${link.label}. Use https:// or mailto: format.`);
        return;
      }
    }
    setSaving(true);
    setStatusMsg(null);
    try {
      await saveSocialLinksAdmin(socials);
      await onRefresh();
      setStatusMsg('Official social media links updated.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to save social links.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!PATTERNS.DOC_ID.test(newAdminUid.trim())) {
      setStatusMsg('Enter a valid Firebase Auth UID (letters, digits, hyphens, underscores).');
      return;
    }
    if (!PATTERNS.EMAIL.test(newAdminEmail.trim())) {
      setStatusMsg('Enter a valid verified Google email address.');
      return;
    }
    setSaving(true);
    setStatusMsg(null);
    try {
      await addAdminRole(newAdminUid, newAdminEmail, newAdminRole, currentAdminEmail);
      setNewAdminUid('');
      setNewAdminEmail('');
      await onRefresh();
      setStatusMsg('Authorized administrator added.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to add administrator.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    setSaving(true);
    try {
      await removeAdminRole(uid);
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to remove administrator.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {statusMsg && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-700">
          {statusMsg}
        </div>
      )}

      {/* 1. Website Branding, Homepage Content & SEO */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Homepage Content, Branding &amp; SEO Metadata
          </h2>
          <p className="text-xs text-slate-500">
            Update RIKZEN hero messaging, custom logo, contact info, and search engine tags.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
            <input
              type="text"
              required
              maxLength={80}
              value={settings.companyName}
              onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Brand Tagline</label>
            <input
              type="text"
              required
              maxLength={200}
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Hero Headline</label>
            <input
              type="text"
              required
              maxLength={220}
              value={settings.heroHeadline}
              onChange={(e) => setSettings({ ...settings, heroHeadline: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Hero Subtitle</label>
            <textarea
              rows={2}
              required
              maxLength={500}
              value={settings.heroSubtitle}
              onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="md:col-span-2 space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Custom Logo URL (leave empty to use the built-in RIKZEN mark)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                maxLength={600}
                value={settings.logoUrl}
                onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                placeholder="Optional custom logo URL"
                className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  disabled={uploadingLogo}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Official Contact Email
            </label>
            <input
              type="email"
              required
              value={settings.contactEmail}
              onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              WhatsApp Number
            </label>
            <input
              type="text"
              required
              value={settings.whatsappNumber}
              onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Office Location
            </label>
            <input
              type="text"
              required
              value={settings.location}
              onChange={(e) => setSettings({ ...settings, location: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">SEO Title</label>
            <input
              type="text"
              required
              maxLength={120}
              value={settings.seoTitle}
              onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              SEO Meta Description
            </label>
            <textarea
              rows={2}
              required
              maxLength={320}
              value={settings.seoDescription}
              onChange={(e) => setSettings({ ...settings, seoDescription: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">SEO Keywords</label>
            <input
              type="text"
              maxLength={400}
              value={settings.seoKeywords}
              onChange={(e) => setSettings({ ...settings, seoKeywords: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Website &amp; SEO Settings</span>
          </button>
        </div>
      </form>

      {/* 2. Official Social Media Links */}
      <form
        onSubmit={handleSaveSocials}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900">Official Social Media URLs</h2>
          <p className="text-xs text-slate-500">
            Platforms with blank URLs stay hidden on the public site until you add a genuine link.
          </p>
        </div>

        <div className="space-y-3">
          {socials.map((item, idx) => (
            <div
              key={item.platform}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center py-3 border-b border-slate-100 last:border-0"
            >
              <div className="md:col-span-2 flex items-center gap-2.5 text-sm font-semibold text-slate-900">
                <SocialPlatformIcon platform={item.platform} className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </div>
              <div className="md:col-span-5">
                <input
                  type="text"
                  value={item.url}
                  onChange={(e) =>
                    setSocials((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, url: e.target.value } : s)),
                    )
                  }
                  placeholder={`Official ${item.label} URL (https://...)`}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="md:col-span-3">
                <input
                  type="text"
                  value={item.handle}
                  onChange={(e) =>
                    setSocials((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, handle: e.target.value } : s)),
                    )
                  }
                  placeholder="Display handle"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="md:col-span-2 flex items-center md:justify-end">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.visible}
                    onChange={(e) =>
                      setSocials((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, visible: e.target.checked } : s)),
                      )
                    }
                  />
                  Visible
                </label>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Social Links</span>
          </button>
        </div>
      </form>

      {/* 3. Admin Role Access Control */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Authorized Administrators</h2>
            <p className="text-xs text-slate-500">
              Public visitors can never create admin accounts. Only existing verified
              administrators can grant or revoke delegated admin access.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddAdmin} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            required
            value={newAdminUid}
            onChange={(e) => setNewAdminUid(e.target.value)}
            placeholder="Firebase Auth UID"
            className="md:col-span-4 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          />
          <input
            type="email"
            required
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            placeholder="Verified Google Email"
            className="md:col-span-4 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          />
          <select
            value={newAdminRole}
            onChange={(e) => setNewAdminRole(e.target.value as 'admin' | 'super_admin')}
            className="md:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          >
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
          </select>
          <button
            type="submit"
            disabled={saving}
            className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {admins.length > 0 && (
          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
            {admins.map((adm) => (
              <div key={adm.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">
                    {adm.email} · {adm.role}
                  </p>
                  <p className="text-slate-500">UID: {adm.uid}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveAdmin(adm.uid)}
                  className="inline-flex items-center gap-1 text-red-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
