import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  Briefcase,
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquareQuote,
  RefreshCw,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSiteData } from '../../context/SiteDataContext';
import { RikzenLogo } from '../../components/RikzenLogo';
import {
  fetchAdminsList,
  fetchAllAiKnowledgeAdmin,
  fetchAllEnquiriesAdmin,
  fetchAllReviewsAdmin,
  fetchAllServicesAdmin,
  fetchGalleryItems,
  fetchPublicProjects,
  fetchSocialLinks,
  fetchWebsiteSettings,
} from '../../lib/firestoreService';
import { AdminEnquiriesPanel } from './AdminEnquiriesPanel';
import { AdminProjectsPanel } from './AdminProjectsPanel';
import { AdminServicesPanel } from './AdminServicesPanel';
import { AdminGalleryPanel } from './AdminGalleryPanel';
import { AdminReviewsPanel } from './AdminReviewsPanel';
import { AdminAiKnowledgePanel } from './AdminAiKnowledgePanel';
import { AdminSettingsPanel } from './AdminSettingsPanel';
import type {
  AdminRoleItem,
  AiKnowledgeItem,
  EnquiryItem,
  GalleryItem,
  ProjectItem,
  ReviewItem,
  ServiceItem,
  SocialLinkItem,
  WebsiteSettings,
} from '../../types/rikzen';

type AdminTab =
  | 'overview'
  | 'enquiries'
  | 'projects'
  | 'services'
  | 'gallery'
  | 'reviews'
  | 'ai'
  | 'settings';

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'services', label: 'Services', icon: Briefcase },
  { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  { id: 'reviews', label: 'Reviews', icon: MessageSquareQuote },
  { id: 'ai', label: 'AI & FAQs', icon: Bot },
  { id: 'settings', label: 'Settings & SEO', icon: Settings },
];

export function AdminDashboardPage() {
  const { user, authReady, isAdmin, adminChecking, loginWithGoogle, logout } = useAuth();
  const { settings: publicSettings, socialLinks: publicSocials, refreshSiteData } = useSiteData();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [socials, setSocials] = useState<SocialLinkItem[]>(publicSocials);
  const [siteSettings, setSiteSettings] = useState<WebsiteSettings>(publicSettings);
  const [admins, setAdmins] = useState<AdminRoleItem[]>([]);
  const [aiEntries, setAiEntries] = useState<AiKnowledgeItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [eq, pr, sv, gl, rv, sc, st, ad, kb] = await Promise.all([
        fetchAllEnquiriesAdmin(),
        fetchPublicProjects(),
        fetchAllServicesAdmin(),
        fetchGalleryItems(),
        fetchAllReviewsAdmin(),
        fetchSocialLinks(),
        fetchWebsiteSettings(),
        fetchAdminsList(),
        fetchAllAiKnowledgeAdmin(),
      ]);
      setEnquiries(eq);
      setProjects(pr);
      setServices(sv);
      setGallery(gl);
      setReviews(rv);
      setSocials(sc);
      setSiteSettings(st);
      setAdmins(ad);
      setAiEntries(kb);
      await refreshSiteData();
    } catch (err) {
      console.error('Failed loading admin datasets:', err);
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, refreshSiteData]);

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  const handleLogin = async () => {
    setAuthError(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    }
  };

  if (!authReady || adminChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        <div className="text-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600" />
          <p className="text-sm font-medium">Verifying administrator credentials...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-5 py-12">
        <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 space-y-6">
          <div className="flex items-center justify-between">
            <RikzenLogo logoUrl={publicSettings.logoUrl} companyName={publicSettings.companyName} />
            <Lock className="w-5 h-5 text-blue-600" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Sign In</h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Restricted to authorized RIKZEN administrators. Public visitors cannot register admin
              accounts.
            </p>
          </div>

          {authError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleLogin()}
            className="w-full py-3 px-4 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
          >
            Sign In with Authorized Google Account
          </button>

          <div className="pt-4 border-t border-slate-200 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to RIKZEN Website</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-5 py-12">
        <div className="max-w-md w-full rounded-xl border border-red-200 bg-white p-8 space-y-5 text-center">
          <ShieldAlert className="w-9 h-9 text-red-600 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">Access Restricted</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            The signed-in account (<span className="font-medium text-slate-900">{user.email}</span>)
            does not have RIKZEN administrator authorization. All administrative queries and writes
            are enforced server-side by database security rules.
          </p>
          <p className="text-xs text-slate-500 break-all">Account UID: {user.uid}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 cursor-pointer"
            >
              Sign Out
            </button>
            <Link
              to="/"
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            >
              Back to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const newEnquiriesCount = enquiries.filter((e) => e.status === 'new').length;
  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar Navigation */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 bg-white">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <RikzenLogo
            logoUrl={siteSettings.logoUrl}
            companyName={siteSettings.companyName}
            size="sm"
          />
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const count =
              item.id === 'enquiries'
                ? newEnquiriesCount
                : item.id === 'reviews'
                  ? pendingReviewsCount
                  : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {count > 0 && (
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      active ? 'text-blue-100' : 'text-blue-600'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-slate-900 truncate">
              {user.displayName || 'Administrator'}
            </p>
            <p className="text-slate-500 truncate">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 text-center px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              View Site
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-5 sm:px-8 border-b border-slate-200 bg-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xs text-slate-500 hidden sm:inline">Admin /</span>
            <h1 className="text-base font-bold text-slate-900 truncate">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadAdminData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              to="/"
              className="lg:hidden px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
            >
              Site
            </Link>
          </div>
        </header>

        {/* Mobile Tab Selector */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto px-4 py-2.5 border-b border-slate-200 bg-white">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Viewport Content */}
        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Total Enquiries</p>
                  <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                    {enquiries.length}
                  </p>
                  <p className="mt-1 text-xs text-blue-600 tabular-nums">
                    {newEnquiriesCount} new awaiting review
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Published Projects</p>
                  <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                    {projects.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {projects.filter((p) => p.featured).length} featured
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Client Reviews</p>
                  <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                    {reviews.length}
                  </p>
                  <p className="mt-1 text-xs text-amber-600 tabular-nums">
                    {pendingReviewsCount} pending moderation
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Services &amp; Gallery</p>
                  <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                    {services.length} / {gallery.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">DB services / media items</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <h2 className="text-base font-bold text-slate-900">Recent Enquiries</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('enquiries')}
                    className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                  >
                    Manage all enquiries
                  </button>
                </div>

                {enquiries.length === 0 ? (
                  <p className="py-8 text-sm text-slate-500 text-center">
                    No customer enquiries submitted yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {enquiries.slice(0, 6).map((eq) => (
                      <div
                        key={eq.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <span className="text-xs font-semibold tabular-nums text-blue-600 mr-3">
                            {eq.enquiryId}
                          </span>
                          <span className="font-medium text-slate-900">{eq.customerName}</span>
                          <span className="text-xs text-slate-500 ml-2">
                            · {eq.projectCategory}
                          </span>
                        </div>
                        <span className="text-xs font-medium capitalize text-slate-600">
                          {eq.status.replace('_', ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'enquiries' && (
            <AdminEnquiriesPanel enquiries={enquiries} onRefresh={loadAdminData} />
          )}

          {activeTab === 'projects' && (
            <AdminProjectsPanel projects={projects} onRefresh={loadAdminData} />
          )}

          {activeTab === 'services' && (
            <AdminServicesPanel services={services} onRefresh={loadAdminData} />
          )}

          {activeTab === 'gallery' && (
            <AdminGalleryPanel items={gallery} onRefresh={loadAdminData} />
          )}

          {activeTab === 'reviews' && (
            <AdminReviewsPanel reviews={reviews} onRefresh={loadAdminData} />
          )}

          {activeTab === 'ai' && (
            <AdminAiKnowledgePanel entries={aiEntries} onRefresh={loadAdminData} />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsPanel
              initialSettings={siteSettings}
              initialSocials={socials}
              admins={admins}
              currentAdminEmail={user.email || ''}
              onRefresh={loadAdminData}
            />
          )}
        </main>
      </div>
    </div>
  );
}
