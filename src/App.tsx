import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLayout } from './components/PublicLayout';
import { AuthProvider } from './context/AuthContext';
import { SiteDataProvider } from './context/SiteDataContext';
import { ThemeProvider } from './context/ThemeContext';
import { HomePage } from './pages/HomePage';

// Code-split secondary routes for fast initial load
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ServicesPage = lazy(() => import('./pages/ServicesPage').then((m) => ({ default: m.ServicesPage })));
const ServiceDetailPage = lazy(() =>
  import('./pages/ServiceDetailPage').then((m) => ({ default: m.ServiceDetailPage })),
);
const ProjectsPage = lazy(() => import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage })),
);
const GalleryPage = lazy(() => import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage })));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage').then((m) => ({ default: m.ReviewsPage })));
const ProcessPage = lazy(() => import('./pages/ProcessPage').then((m) => ({ default: m.ProcessPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const RequestQuotePage = lazy(() =>
  import('./pages/RequestQuotePage').then((m) => ({ default: m.RequestQuotePage })),
);
const FaqPage = lazy(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })));
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const TrackEnquiryPage = lazy(() =>
  import('./pages/TrackEnquiryPage').then((m) => ({ default: m.TrackEnquiryPage })),
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function RouteFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <SiteDataProvider>
            <BrowserRouter>
              <ScrollToTop />
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Completely separate protected Admin Dashboard */}
                  <Route path="/admin/*" element={<AdminDashboardPage />} />

                  {/* Public Website Routes */}
                  <Route
                    path="/"
                    element={
                      <PublicLayout>
                        <HomePage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/about"
                    element={
                      <PublicLayout>
                        <AboutPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/services"
                    element={
                      <PublicLayout>
                        <ServicesPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/services/:slug"
                    element={
                      <PublicLayout>
                        <ServiceDetailPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/projects"
                    element={
                      <PublicLayout>
                        <ProjectsPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/projects/:id"
                    element={
                      <PublicLayout>
                        <ProjectDetailPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/gallery"
                    element={
                      <PublicLayout>
                        <GalleryPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/reviews"
                    element={
                      <PublicLayout>
                        <ReviewsPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/process"
                    element={
                      <PublicLayout>
                        <ProcessPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/contact"
                    element={
                      <PublicLayout>
                        <ContactPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/request-quote"
                    element={
                      <PublicLayout>
                        <RequestQuotePage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/track-enquiry"
                    element={
                      <PublicLayout>
                        <TrackEnquiryPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/faq"
                    element={
                      <PublicLayout>
                        <FaqPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/privacy-policy"
                    element={
                      <PublicLayout>
                        <PrivacyPolicyPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/terms"
                    element={
                      <PublicLayout>
                        <TermsPage />
                      </PublicLayout>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </SiteDataProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
