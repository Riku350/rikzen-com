import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  DEFAULT_AI_KNOWLEDGE,
  DEFAULT_SERVICES,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_WEBSITE_SETTINGS,
} from '../data/defaults';
import {
  fetchApprovedReviews,
  fetchGalleryItems,
  fetchPublicAiKnowledge,
  fetchPublishedHomepageBanners,
  fetchPublicProjects,
  fetchPublicServices,
  fetchSocialLinks,
  fetchWebsiteSettings,
} from '../lib/firestoreService';
import type {
  AiKnowledgeItem,
  GalleryItem,
  HomepageBannerItem,
  ProjectItem,
  ReviewItem,
  ServiceItem,
  SocialLinkItem,
  WebsiteSettings,
} from '../types/rikzen';

interface SiteDataContextValue {
  services: ServiceItem[];
  projects: ProjectItem[];
  gallery: GalleryItem[];
  reviews: ReviewItem[];
  socialLinks: SocialLinkItem[];
  settings: WebsiteSettings;
  aiKnowledge: AiKnowledgeItem[];
  homepageBanners: HomepageBannerItem[];
  loading: boolean;
  error: string | null;
  refreshSiteData: () => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue | null>(null);

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(DEFAULT_SOCIAL_LINKS);
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [aiKnowledge, setAiKnowledge] = useState<AiKnowledgeItem[]>(DEFAULT_AI_KNOWLEDGE);
  const [homepageBanners, setHomepageBanners] = useState<HomepageBannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshSiteData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [svcRes, projRes, galRes, revRes, socRes, setRes, kbRes, bnrRes] =
        await Promise.allSettled([
          fetchPublicServices(),
          fetchPublicProjects(),
          fetchGalleryItems(),
          fetchApprovedReviews(),
          fetchSocialLinks(),
          fetchWebsiteSettings(),
          fetchPublicAiKnowledge(),
          fetchPublishedHomepageBanners(),
        ]);

      if (svcRes.status === 'fulfilled') {
        setServices(svcRes.value.filter((s) => s.active));
      }
      if (projRes.status === 'fulfilled') setProjects(projRes.value);
      if (galRes.status === 'fulfilled') setGallery(galRes.value);
      if (revRes.status === 'fulfilled') setReviews(revRes.value);
      if (socRes.status === 'fulfilled') setSocialLinks(socRes.value);
      if (setRes.status === 'fulfilled') setSettings(setRes.value);
      if (kbRes.status === 'fulfilled') setAiKnowledge(kbRes.value);
      if (bnrRes.status === 'fulfilled') setHomepageBanners(bnrRes.value);
    } catch (err) {
      console.error('Failed loading RIKZEN site data:', err);
      setError('Some live content could not be loaded. Please refresh to try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSiteData();
  }, [refreshSiteData]);

  // Keep SEO document metadata synchronized with websiteSettings
  useEffect(() => {
    if (settings.seoTitle) {
      document.title = settings.seoTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && settings.seoDescription) {
      metaDesc.setAttribute('content', settings.seoDescription);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle && settings.seoTitle) {
      ogTitle.setAttribute('content', settings.seoTitle);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && settings.seoDescription) {
      ogDesc.setAttribute('content', settings.seoDescription);
    }
  }, [settings]);

  return (
    <SiteDataContext.Provider
      value={{
        services,
        projects,
        gallery,
        reviews,
        socialLinks,
        settings,
        aiKnowledge,
        homepageBanners,
        loading,
        error,
        refreshSiteData,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error('useSiteData must be used inside SiteDataProvider');
  return ctx;
}
