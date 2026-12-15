import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { RikzenLogo } from './RikzenLogo';
import { SocialPlatformIcon, WhatsAppBrandIcon } from './SocialBrandIcons';
import { useSiteData } from '../context/SiteDataContext';
import { COMPANY_DEFAULTS } from '../data/defaults';
import { formatWhatsAppUrl, isSafeSocialUrl } from '../lib/validation';

const RikzenAiAssistant = lazy(() =>
  import('./RikzenAiAssistant').then((m) => ({ default: m.RikzenAiAssistant })),
);

const PRIMARY_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services', end: false },
  { to: '/projects', label: 'Projects', end: false },
  { to: '/about', label: 'About', end: false },
  { to: '/gallery', label: 'Gallery', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

const MOBILE_SECONDARY_NAV = [
  { to: '/track-enquiry', label: 'Track Enquiry' },
  { to: '/reviews', label: 'Client Reviews' },
  { to: '/process', label: 'Our Process' },
  { to: '/faq', label: 'FAQ' },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const { settings, services, socialLinks } = useSiteData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const configuredSocials = socialLinks.filter(
    (s) => s.visible && s.url.trim().length > 0 && isSafeSocialUrl(s.url),
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Clean Sticky 3-Zone Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="h-0.5 w-full rikzen-accent-bar" aria-hidden="true" />
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Left: RIKZEN Logo */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md shrink-0"
          >
            <RikzenLogo
              logoUrl={settings.logoUrl}
              companyName={settings.companyName || 'RIKZEN'}
              size="md"
            />
          </Link>

          {/* Middle: Home, Services, Projects, About, Gallery, Contact */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
            {PRIMARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                    isActive
                      ? 'text-[#2563EB] border-[#2563EB]'
                      : 'text-slate-600 border-transparent hover:text-[#2563EB]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Get a Quote CTA (+ Mobile Hamburger Menu) */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/request-quote"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors whitespace-nowrap shrink-0"
            >
              Get a Quote
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Simple Mobile Navigation Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-5 py-4 space-y-1 shadow-lg"
          >
            {PRIMARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-3 rounded-lg text-base font-medium transition-colors ${
                    isActive ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="pt-2 mt-2 border-t border-slate-100 space-y-1">
              {MOBILE_SECONDARY_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>

            <div className="pt-3 grid grid-cols-1 gap-2.5">
              <Link
                to="/request-quote"
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center px-4 py-3 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors"
              >
                Get a Quote
              </Link>
              <a
                href={formatWhatsAppUrl(
                  settings.whatsappNumber,
                  'Hello RIKZEN, I would like to discuss a project.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-slate-900 border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <WhatsAppBrandIcon className="w-5 h-5 shrink-0" />
                <span>WhatsApp +91 {settings.whatsappNumber}</span>
              </a>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Clean Structured Light Footer */}
      <footer className="border-t border-slate-200 rikzen-soft-band">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* Company Info */}
            <div className="lg:col-span-4 space-y-4">
              <RikzenLogo
                logoUrl={settings.logoUrl}
                companyName={settings.companyName || 'RIKZEN'}
                size="md"
              />
              <p className="text-sm text-slate-600 leading-relaxed max-w-xs">
                {settings.tagline} Professional business websites, management systems, and custom
                software built with care.
              </p>
              <div className="text-xs text-slate-500 space-y-1">
                <p>Founded by {COMPANY_DEFAULTS.founder}</p>
                <p>{settings.location}</p>
              </div>
            </div>

            {/* Services */}
            <div className="lg:col-span-3 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Services</h2>
              <ul className="space-y-2.5 text-sm text-slate-600">
                {services.slice(0, 6).map((svc) => (
                  <li key={svc.id}>
                    <Link
                      to={`/services/${svc.slug}`}
                      className="hover:text-blue-600 transition-colors"
                    >
                      {svc.title}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/services" className="text-blue-600 font-medium hover:text-blue-700">
                    All Services
                  </Link>
                </li>
              </ul>
            </div>

            {/* Company & Explore */}
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Company</h2>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li><Link to="/about" className="hover:text-blue-600 transition-colors">About Us</Link></li>
                <li><Link to="/projects" className="hover:text-blue-600 transition-colors">Projects</Link></li>
                <li><Link to="/gallery" className="hover:text-blue-600 transition-colors">Gallery</Link></li>
                <li><Link to="/reviews" className="hover:text-blue-600 transition-colors">Reviews</Link></li>
                <li><Link to="/process" className="hover:text-blue-600 transition-colors">Process</Link></li>
                <li><Link to="/faq" className="hover:text-blue-600 transition-colors">FAQ</Link></li>
              </ul>
            </div>

            {/* Contact & Official Social Channels */}
            <div className="lg:col-span-3 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Contact</h2>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li>
                  <a
                    href={formatWhatsAppUrl(
                      settings.whatsappNumber,
                      'Hello RIKZEN, I would like to discuss a project.',
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-blue-600 transition-colors tabular-nums"
                  >
                    <WhatsAppBrandIcon className="w-4 h-4 shrink-0" />
                    <span>+91 {settings.whatsappNumber}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="hover:text-blue-600 transition-colors break-all"
                  >
                    {settings.contactEmail}
                  </a>
                </li>
                <li>
                  <Link to="/request-quote" className="hover:text-blue-600 transition-colors">
                    Start Smart Quote
                  </Link>
                </li>
                <li>
                  <Link to="/track-enquiry" className="hover:text-blue-600 transition-colors">
                    Track Enquiry Status
                  </Link>
                </li>
              </ul>

              {configuredSocials.length > 0 && (
                <div className="pt-3 flex flex-wrap items-center gap-2">
                  {configuredSocials.map((item) => (
                    <a
                      key={item.platform}
                      href={item.url}
                      target={item.platform === 'email' ? undefined : '_blank'}
                      rel={item.platform === 'email' ? undefined : 'noopener noreferrer'}
                      aria-label={item.label}
                      title={item.handle ? `${item.label}: ${item.handle}` : item.label}
                      className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:border-[#F472B6] hover:bg-[#FDF2F8]/60 inline-flex items-center justify-center transition-colors"
                    >
                      <SocialPlatformIcon platform={item.platform} className="w-4 h-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Legal Bar */}
          <div className="mt-12 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} {settings.companyName || 'RIKZEN'}. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/privacy-policy" className="hover:text-slate-900 transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-slate-900 transition-colors">
                Terms &amp; Conditions
              </Link>
              <Link to="/admin" className="hover:text-slate-900 transition-colors">
                Admin
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Lazy-Loaded Floating RIKZEN AI Assistant + Official WhatsApp Button */}
      <Suspense fallback={null}>
        <RikzenAiAssistant />
      </Suspense>
    </div>
  );
}
