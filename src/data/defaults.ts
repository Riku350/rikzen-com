import type { AiKnowledgeItem, ServiceItem, SocialLinkItem, WebsiteSettings } from '../types/rikzen';

export const BRAND_ASSETS = {
  heroWorkspace: '/src/assets/images/rikzen_light_hero_workspace_1797330796855.jpg',
  studioOffice: '/src/assets/images/rikzen_light_studio_office_1797330809229.jpg',
} as const;

export const COMPANY_DEFAULTS = {
  companyName: 'RIKZEN',
  founder: 'Riku Kumar',
  tagline: 'Turning Ideas Into Powerful Digital Experiences.',
  email: 'godrikuop@gmail.com',
  whatsapp: '6299475970',
  location: 'Bettiah, Bihar, India',
} as const;

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  companyName: 'RIKZEN',
  tagline: 'Turning Ideas Into Powerful Digital Experiences.',
  heroHeadline: 'Websites & Software That Help Your Business Grow.',
  heroSubtitle:
    'RIKZEN builds professional business websites, hotel management systems, school and coaching software, and custom applications.',
  logoUrl: '',
  contactEmail: 'godrikuop@gmail.com',
  whatsappNumber: '6299475970',
  location: 'Bettiah, Bihar, India',
  seoTitle: 'RIKZEN — Websites & Software That Help Your Business Grow',
  seoDescription:
    'RIKZEN builds professional business websites, hotel management systems, school and coaching software, and custom applications.',
  seoKeywords:
    'RIKZEN, business websites, hotel room management, restaurant table management, school management, coaching management, e-commerce websites, custom applications, Bettiah Bihar',
};

/**
 * Only verified contact channels from the official brief are populated by default.
 * Social URLs (Instagram, Facebook, Telegram, Discord) remain empty until set in Admin.
 */
export const DEFAULT_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'whatsapp',
    platform: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://wa.me/916299475970',
    handle: '+91 6299475970',
    visible: true,
  },
  {
    id: 'email',
    platform: 'email',
    label: 'Email',
    url: 'mailto:godrikuop@gmail.com',
    handle: 'godrikuop@gmail.com',
    visible: true,
  },
  {
    id: 'instagram',
    platform: 'instagram',
    label: 'Instagram',
    url: '',
    handle: '',
    visible: true,
  },
  {
    id: 'facebook',
    platform: 'facebook',
    label: 'Facebook',
    url: '',
    handle: '',
    visible: true,
  },
  {
    id: 'telegram',
    platform: 'telegram',
    label: 'Telegram',
    url: '',
    handle: '',
    visible: true,
  },
  {
    id: 'discord',
    platform: 'discord',
    label: 'Discord',
    url: '',
    handle: '',
    visible: true,
  },
];

/**
 * First 8 services map directly to the primary homepage grid requested by the brief,
 * followed by 4 specialized capabilities so all 12 service detail routes stay active.
 */
export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'business-website-development',
    slug: 'business-website-development',
    title: 'Business Websites',
    sector: 'Web & Commerce',
    shortDescription:
      'Clean, fast websites that showcase your company clearly and turn visitors into enquiries.',
    fullDescription:
      'We design and build reliable websites tailored to your business goals. Every site loads quickly on phones and computers, ranks cleanly on search engines, and makes it easy for customers to reach you by form, email, or WhatsApp.',
    benefits: [
      'Clean mobile-friendly design built around your brand',
      'Fast page loads and clear Google search structure',
      'Built-in contact, quote request, and WhatsApp links',
      'Simple admin tools to update text and photos anytime',
    ],
    deliverables: [
      'Complete responsive website for desktop, tablet, and mobile',
      'Lead capture and direct WhatsApp contact setup',
      'SEO titles, descriptions, and clean page structure',
      'Production launch and easy handover guide',
    ],
    displayOrder: 1,
    active: true,
  },
  {
    id: 'hotel-room-booking-systems',
    slug: 'hotel-room-booking-systems',
    title: 'Hotel Room Management',
    sector: 'Hospitality',
    shortDescription:
      'Track room availability, direct guest bookings, check-ins, and bills from one simple dashboard.',
    fullDescription:
      'Replace paper registers and messy spreadsheets with straightforward hotel room management software. Monitor vacant and occupied rooms in real time, take direct commission-free bookings, generate guest invoices, and review daily revenue easily.',
    benefits: [
      'Live room status board to prevent double bookings',
      'Direct online room reservations with zero commission fees',
      'Quick guest check-in, check-out, and bill printing',
      'Clear daily occupancy and income summaries for owners',
    ],
    deliverables: [
      'Room inventory and live booking calendar',
      'Front-desk check-in, guest records, and billing module',
      'Seasonal pricing and room category controls',
      'Role-based logins for reception staff and management',
    ],
    displayOrder: 2,
    active: true,
  },
  {
    id: 'restaurant-table-management',
    slug: 'restaurant-table-management',
    title: 'Restaurant Table Management',
    sector: 'Hospitality',
    shortDescription:
      'Organize table bookings, floor seating, waitlists, and dining shifts smoothly during busy hours.',
    fullDescription:
      'Keep your restaurant floor running smoothly without confusion. Staff can see open, reserved, and occupied tables at a glance, accept online table reservations, manage walk-in guests, and keep service moving efficiently.',
    benefits: [
      'Clear floor overview showing open and occupied tables',
      'Simple online table reservation form for diners',
      'Shorter wait times and smoother host-to-server flow',
      'Daily reservation logs and peak-hour insights',
    ],
    deliverables: [
      'Interactive restaurant table layout and status board',
      'Customer table booking form with confirmation IDs',
      'Walk-in waitlist and time-slot controls',
      'Manager view of daily covers and booking history',
    ],
    displayOrder: 3,
    active: true,
  },
  {
    id: 'school-management-systems',
    slug: 'school-management-systems',
    title: 'School Management',
    sector: 'Education',
    shortDescription:
      'Manage student records, attendance, fees, exam results, and parent notices in one secure place.',
    fullDescription:
      'Give principals, teachers, and office staff a dependable daily system. Manage admissions, class rosters, daily attendance, fee receipts, exam marks, and school announcements with clear role permissions for every department.',
    benefits: [
      'All student and class records organized across sessions',
      'Clear fee tracking with printable receipts and due lists',
      'Simple attendance marking and report card preparation',
      'Separate secure access for admin, accounts, and teachers',
    ],
    deliverables: [
      'Student admission and class directory portal',
      'Fee collection ledger and automated receipt records',
      'Teacher attendance and exam grade entry tools',
      'School announcements and notice management board',
    ],
    displayOrder: 4,
    active: true,
  },
  {
    id: 'coaching-institute-management',
    slug: 'coaching-institute-management',
    title: 'Coaching Management',
    sector: 'Education',
    shortDescription:
      'Handle student admissions, batch schedules, fee installments, attendance, and test scores effortlessly.',
    fullDescription:
      'Built for academic and competitive exam coaching centers, our software keeps every batch organized. Track new enquiries, assign students to batches, monitor fee installments, record daily attendance, and publish test results cleanly.',
    benefits: [
      'Clear batch-wise student rosters and class timetables',
      'Automatic fee installment tracking and payment history',
      'Fast test score publishing and attendance monitoring',
      'Instant overview of collected and pending fees',
    ],
    deliverables: [
      'Admissions and batch management dashboard',
      'Installment fee tracker and printable receipts',
      'Attendance and test performance module',
      'Faculty and administrator control panels',
    ],
    displayOrder: 5,
    active: true,
  },
  {
    id: 'e-commerce-development',
    slug: 'e-commerce-development',
    title: 'E-commerce Websites',
    sector: 'Web & Commerce',
    shortDescription:
      'Sell products online with clean catalogs, simple checkout, inventory tracking, and order management.',
    fullDescription:
      'Launch a dependable online store designed to make browsing and buying effortless on mobile and desktop. Organize categories, track stock automatically, manage customer orders from dispatch to delivery, and grow online sales cleanly.',
    benefits: [
      'Clear product pages with fast search and category filters',
      'Simple, trustworthy checkout flow built for phone shoppers',
      'Real-time stock tracking and easy product updates',
      'Central order dashboard for fulfillment and invoicing',
    ],
    deliverables: [
      'Custom online storefront, product search, and cart',
      'Merchant product, stock, and order dashboard',
      'Customer order history and tracking views',
      'Payment integration setup and invoice records',
    ],
    displayOrder: 6,
    active: true,
  },
  {
    id: 'custom-web-applications',
    slug: 'custom-web-applications',
    title: 'Custom Applications',
    sector: 'Web & Commerce',
    shortDescription:
      'Tailor-made web apps built specifically around your unique business process and user roles.',
    fullDescription:
      'When standard software does not fit the way your team works, RIKZEN builds custom browser-based applications from scratch. We design clean screens, structured databases, and secure user logins that work seamlessly across laptops, tablets, and phones.',
    benefits: [
      'Built around your exact rules instead of rigid workarounds',
      'Secure sign-in and custom role permissions for staff',
      'Accessible from any modern browser with no installs',
      'Clean codebase you own and can expand over time',
    ],
    deliverables: [
      'Full UI design and database architecture',
      'Authenticated backend and validated data workflows',
      'Responsive testing across desktop and mobile devices',
      'Live deployment and technical documentation',
    ],
    displayOrder: 7,
    active: true,
  },
  {
    id: 'custom-software-development',
    slug: 'custom-software-development',
    title: 'Business Software',
    sector: 'Enterprise & Automation',
    shortDescription:
      'Reliable internal software that automates daily paperwork, reporting, billing, and team workflows.',
    fullDescription:
      'Save hours of repetitive manual work every week with dedicated business software. From enquiry pipelines and internal billing tools to multi-branch dashboards and automated reports, we build practical tools your team will actually enjoy using.',
    benefits: [
      'Cuts down repetitive data entry and manual mistakes',
      'Brings enquiries, records, and reports into one system',
      'Clean layouts designed for fast daily staff productivity',
      'Dedicated ongoing support as your business expands',
    ],
    deliverables: [
      'Operational workflow review and clear system plan',
      'Custom internal software and reporting dashboard',
      'Role-based data security and backup guidance',
      'Team onboarding and post-launch support options',
    ],
    displayOrder: 8,
    active: true,
  },
  {
    id: 'hotel-management-systems',
    slug: 'hotel-management-systems',
    title: 'Full Hotel ERP Systems',
    sector: 'Hospitality',
    shortDescription:
      'Complete hotel software connecting reception, housekeeping, room service, billing, and financial reports.',
    fullDescription:
      'For multi-floor hotels and resorts needing deeper operational control, our complete Hotel ERP connects front-desk bookings, housekeeping schedules, guest billing, expense tracking, and owner revenue dashboards.',
    benefits: [
      'Connects reception, housekeeping, and billing in real time',
      'Reduces billing discrepancies with structured tax invoices',
      'Multi-role logins for owners, managers, and front desk',
      'Exportable monthly occupancy and revenue summaries',
    ],
    deliverables: [
      'Front-desk and housekeeping coordination dashboard',
      'Guest history, ID logs, and GST billing module',
      'Expense and revenue reporting suite',
      'Cloud deployment with staff training guide',
    ],
    displayOrder: 9,
    active: true,
  },
  {
    id: 'admin-dashboard-development',
    slug: 'admin-dashboard-development',
    title: 'Admin Dashboards',
    sector: 'Enterprise & Automation',
    shortDescription:
      'Clear control panels for managing users, enquiries, approvals, content, and live business numbers.',
    fullDescription:
      'Monitor your entire business from a fast, uncluttered admin panel. Search records instantly, update statuses, review submissions, and manage content securely with role-based login protection.',
    benefits: [
      'Clear summary numbers and searchable tables',
      'Strict role permissions protecting private customer data',
      'Easy content, project, and enquiry updates without code',
      'Works cleanly on both office monitors and phones',
    ],
    deliverables: [
      'Protected administrator login and access controls',
      'Searchable tables, filters, and approval queues',
      'Live KPI overview cards',
      'Editable site settings and media manager',
    ],
    displayOrder: 10,
    active: true,
  },
  {
    id: 'business-automation',
    slug: 'business-automation',
    title: 'Business Automation',
    sector: 'Enterprise & Automation',
    shortDescription:
      'Automate lead tracking, receipts, alerts, and repetitive office tasks to save time every day.',
    fullDescription:
      'Stop copying data between forms, WhatsApp chats, and spreadsheets. We connect your enquiries, databases, and reporting steps into dependable automated workflows that keep your team fast and accurate.',
    benefits: [
      'Instant enquiry IDs and organized lead follow-up',
      'Fewer manual copy-paste errors across records',
      'Automated daily or weekly summaries for owners',
      'Consistent processes across staff and branches',
    ],
    deliverables: [
      'Workflow audit and practical automation plan',
      'Automated form, database, and alert pipelines',
      'Custom report generation tools',
      'Simple operational handbook for staff',
    ],
    displayOrder: 11,
    active: true,
  },
  {
    id: 'database-solutions',
    slug: 'database-solutions',
    title: 'Database Solutions',
    sector: 'Enterprise & Automation',
    shortDescription:
      'Well-structured Cloud Firestore and cloud databases built for speed, accuracy, and data security.',
    fullDescription:
      'Every dependable software product rests on a clean database. RIKZEN designs structured collections, composite indexes, and strict security rules so your business data stays fast, organized, and protected.',
    benefits: [
      'Clean document and collection structure that prevents duplicate records',
      'Strict security rules separating public content from private customer data',
      'Fast indexed queries and pagination even as records grow',
      'Clear schema blueprints and cloud backup guidelines',
    ],
    deliverables: [
      'Cloud Firestore schema and index design',
      'Hardened database and storage security rules',
      'Query indexing and performance optimization',
      'Migration and backup documentation',
    ],
    displayOrder: 12,
    active: true,
  },
];

export const PROCESS_STAGES = [
  {
    step: '01',
    title: 'Understand Your Business',
    summary:
      'We discuss your goals, daily workflows, and requirements in plain language so everyone is aligned on scope, timeline, and budget.',
    outcomes: ['Clear feature list', 'Timeline & cost estimate', 'Defined user roles'],
  },
  {
    step: '02',
    title: 'Plan & Design',
    summary:
      'We create clean, easy-to-use layouts and plan the database structure so your website or software feels natural from day one.',
    outcomes: ['Simple screen layouts', 'Organized database plan', 'Mobile-first structure'],
  },
  {
    step: '03',
    title: 'Build & Review',
    summary:
      'Our team develops the frontend, backend, and admin controls cleanly—sharing working previews so you can review progress along the way.',
    outcomes: ['Clean modern code', 'Working preview links', 'Built-in input validation'],
  },
  {
    step: '04',
    title: 'Test & Launch',
    summary:
      'We test every form, button, and page on desktop, tablet, and mobile, then deploy securely and walk your team through using it.',
    outcomes: ['Multi-device testing', 'Secure HTTPS launch', 'Ongoing support options'],
  },
] as const;

export const FAQ_ITEMS = [
  {
    question: 'What types of websites and software does RIKZEN build?',
    answer:
      'RIKZEN builds business websites, hotel room management and booking systems, restaurant table management software, school and coaching institute management platforms, e-commerce websites, custom web applications, and internal business software.',
  },
  {
    question: 'How do I start a project with RIKZEN?',
    answer:
      'Fill out the simple enquiry form on our Contact or Request a Quote page, or message us directly on WhatsApp (+91 6299475970). You receive a tracking Enquiry ID immediately, and Riku Kumar will follow up with clear next steps.',
  },
  {
    question: 'Do you work with businesses outside Bettiah and Bihar?',
    answer:
      'Yes. RIKZEN is based in Bettiah, Bihar, India, and works smoothly with clients across India and internationally through video calls, live preview links, WhatsApp, and email.',
  },
  {
    question: 'How long does a typical project take?',
    answer:
      'A business website usually takes 1 to 3 weeks. Custom management software for hotels, schools, or coaching institutes typically takes 3 to 8 weeks depending on the modules you need. We agree on a clear schedule before starting.',
  },
  {
    question: 'Will I be able to update content and view enquiries myself?',
    answer:
      'Yes. We include a clean, protected Admin Panel whenever needed so authorized staff can update services, publish projects, manage gallery media, approve reviews, and track customer enquiries easily.',
  },
  {
    question: 'How does RIKZEN protect customer and business data?',
    answer:
      'We use authenticated role-based access, database security rules, server-side input validation, rate limiting, and safe file upload checks. While no internet-connected system can claim to be 100% immune to all risks, we follow practical industry safeguards on every project.',
  },
  {
    question: 'Do you offer support after launch?',
    answer:
      'Yes. We provide handover guidance after launch and offer flexible ongoing maintenance for updates, backups, and new features as your business grows.',
  },
] as const;

export const DEFAULT_AI_KNOWLEDGE: AiKnowledgeItem[] = FAQ_ITEMS.map((item, idx) => ({
  id: `faq-${idx + 1}`,
  category: 'FAQ',
  question: item.question,
  answer: item.answer,
  active: true,
  displayOrder: idx + 1,
}));

