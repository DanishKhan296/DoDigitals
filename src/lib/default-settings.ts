// ─────────────────────────────────────────────────────────────────────────────
// Do Digitals — Default CMS settings (client-safe: pure data, no server deps)
// ─────────────────────────────────────────────────────────────────────────────

import type { AppSettings } from './types'

export function defaultSettings(): AppSettings {
  return {
    branding: {
      siteName: 'Do Digitals',
      tagline: 'Design. Develop. Dominate.',
      logoLight: '/logo-light.svg',
      logoDark: '/logo-dark.svg',
      favicon: '/favicon.svg',
    },
    theme: {
      primary: '#0d9488',
      fontHeading: 'space',
      radius: 0.75,
    },
    seo: {
      title: 'Do Digitals — Digital Agency & Learning Academy',
      description:
        'Do Digitals is a premium digital agency and learning academy. Web development, design, marketing, and expert-led courses that turn skills into careers.',
      keywords: 'do digitals, digital agency, web development, graphic design, digital marketing, online courses, freelancing',
      ogImage: '/seed/og.png',
    },
    nav: {
      links: [
        { id: 'n1', label: 'Home', href: '/', visible: true },
        { id: 'n2', label: 'About', href: '/about', visible: true },
        { id: 'n3', label: 'Services', href: '/services', visible: true },
        { id: 'n4', label: 'Courses', href: '/courses', visible: true },
        { id: 'n5', label: 'Software', href: '/software', visible: true },
        { id: 'n7', label: 'AI Automation', href: '/ai-automation', visible: true },
        { id: 'n8', label: 'Tools', href: '/tools', visible: true },
        { id: 'n6', label: 'Contact', href: '/contact', visible: true },
      ],
      cta: { label: 'Get Started', href: '/contact' },
      visible: true,
    },
    social: [
      { id: 's1', platform: 'facebook', url: 'https://facebook.com/dodigitals', visible: true },
      { id: 's2', platform: 'instagram', url: 'https://instagram.com/dodigitals', visible: true },
      { id: 's3', platform: 'youtube', url: 'https://youtube.com/@dodigitals', visible: true },
      { id: 's4', platform: 'linkedin', url: 'https://linkedin.com/company/dodigitals', visible: true },
      { id: 's5', platform: 'whatsapp', url: 'https://wa.me/923001234567', visible: true },
    ],
    hero: {
      badge: 'Digital Agency & Learning Academy',
      title: 'We Build Digital',
      highlight: 'Excellence',
      subtitle:
        'From stunning websites to results-driven marketing — and from beginner to job-ready professional, our courses help you learn real skills that pay.',
      primaryCta: { label: 'Explore Courses', href: '/courses' },
      secondaryCta: { label: 'Our Services', href: '/services' },
      image: '/seed/hero.png',
      stats: [
        { id: 'st1', value: '250+', label: 'Projects Delivered' },
        { id: 'st2', value: '1,200+', label: 'Students Trained' },
        { id: 'st3', value: '40+', label: 'Happy Clients' },
        { id: 'st4', value: '98%', label: 'Satisfaction Rate' },
      ],
      visible: true,
    },
    marquee: {
      items: [
        'Web Development',
        'UI/UX Design',
        'Digital Marketing',
        'SEO Growth',
        'Brand Identity',
        'Video Editing',
        'AI Solutions',
        'Social Media',
      ],
      visible: true,
    },
    homeServices: {
      eyebrow: 'What We Do',
      title: 'Services That Drive Real Growth',
      subtitle: 'End-to-end digital services under one roof — strategy, design, development and marketing that actually moves the needle.',
      visible: true,
    },
    homeAbout: {
      eyebrow: 'Why Do Digitals',
      title: 'A Studio That Teaches. An Academy That Delivers.',
      subtitle:
        'We are a team of designers, developers and marketers who work with real clients every day — and we teach exactly what we practice.',
      image: '/seed/about.png',
      points: [
        'Practical, project-based learning from working professionals',
        'Transparent pricing with free and premium courses',
        'Dedicated support from enrollment to completion',
        'Certificates, portfolio reviews and career guidance',
      ],
      visible: true,
    },
    homeCourses: {
      eyebrow: 'Academy',
      title: 'Learn Skills That Actually Pay',
      subtitle: 'Free and premium courses crafted by industry practitioners — learn at your own pace, on any device.',
      visible: true,
    },
    homeWhy: {
      eyebrow: 'Why Choose Us',
      title: 'The Do Digitals Advantage',
      subtitle: 'We obsess over quality, clarity and outcomes — for our clients and our students.',
      items: [
        { id: 'w1', icon: 'Code2', title: 'Production-Grade Work', description: 'Clean, scalable and secure builds — no shortcuts, ever.' },
        { id: 'w2', icon: 'Palette', title: 'Design That Converts', description: 'Beautiful is the baseline; everything we ship is built to perform.' },
        { id: 'w3', icon: 'TrendingUp', title: 'Growth Obsessed', description: 'SEO, ads and content strategies measured in real business results.' },
        { id: 'w4', icon: 'ShieldCheck', title: 'Trust & Security', description: 'Your data, content and payments are protected with best practices.' },
        { id: 'w5', icon: 'Clock', title: 'Always On Time', description: 'Clear timelines, proactive updates and delivery you can plan around.' },
        { id: 'w6', icon: 'Award', title: 'Recognized Quality', description: 'Work featured by clients across 6+ countries and counting.' },
      ],
      visible: true,
    },
    homeTestimonials: {
      eyebrow: 'Testimonials',
      title: 'Loved by Clients & Students',
      subtitle: 'Real words from the people who trust Do Digitals with their brands and careers.',
      visible: true,
    },
    homeFaq: {
      eyebrow: 'FAQ',
      title: 'Frequently Asked Questions',
      subtitle: 'Everything you need to know before getting started.',
      visible: true,
    },
    homeSoftware: {
      eyebrow: 'Software Store',
      title: 'Premium Tools & Digital Products',
      subtitle: 'Ready-made software, templates and kits built by our team — download free tools instantly or unlock premium products after a quick manual approval.',
      visible: true,
    },
    homeAi: {
      eyebrow: 'AI Automation',
      title: 'Put Your Business on Autopilot',
      subtitle: 'WhatsApp chatbots, AI lead generation and automated customer support — intelligent systems that work for you around the clock.',
      visible: true,
    },
    homeCta: {
      title: 'Ready to start your digital journey?',
      subtitle: 'Whether you need a team to build your brand or a mentor to build your skills — Do Digitals is ready.',
      primaryCta: { label: 'Start Learning Today', href: '/courses' },
      secondaryCta: { label: 'Hire Our Team', href: '/contact' },
      image: '/seed/about.png',
      visible: true,
    },
    about: {
      heroTitle: 'About Do Digitals',
      heroSubtitle: 'A digital agency and learning academy on a mission to make quality digital skills and services accessible to everyone.',
      intro:
        'Do Digitals started with a simple belief: great digital work and great digital education should go hand in hand. Our agency builds brands, websites and campaigns for clients worldwide — and our academy turns that daily practice into structured, practical courses.',
      story:
        'What began as a small freelance team has grown into a full-service studio and academy. We have delivered hundreds of projects across web development, branding, marketing and content — and trained more than a thousand students through hands-on, mentor-led courses. Every service we sell, we teach. Every course we teach, we practice daily on real client work.',
      image: '/seed/about.png',
      mission: {
        title: 'Our Mission',
        text: 'To empower businesses and individuals with world-class digital services and practical education that creates measurable, lasting impact.',
        icon: 'Target',
      },
      vision: {
        title: 'Our Vision',
        text: 'To become the most trusted name in digital services and skill education — where every student becomes a professional and every client becomes a success story.',
        icon: 'Eye',
      },
      values: [
        { id: 'v1', icon: 'HeartHandshake', title: 'Dedication', description: 'We treat every project and every student like our only one.' },
        { id: 'v2', icon: 'Lightbulb', title: 'Innovation', description: 'We experiment, iterate and adopt what genuinely works.' },
        { id: 'v3', icon: 'Target', title: 'Results', description: 'Vanity metrics are not outcomes. We measure what matters.' },
        { id: 'v4', icon: 'ShieldCheck', title: 'Integrity', description: 'Honest pricing, honest timelines, honest advice — always.' },
      ],
      team: [
        { id: 't1', name: 'Ahmed Raza', role: 'Founder & CEO', bio: 'Full-stack developer and agency builder with a decade of client work.' },
        { id: 't2', name: 'Sara Khan', role: 'Head of Design', bio: 'Brand systems specialist leading our design studio and design courses.' },
        { id: 't3', name: 'Bilal Ahmed', role: 'Lead Developer', bio: 'Web architect shipping fast, secure and scalable products.' },
        { id: 't4', name: 'Fatima Noor', role: 'Marketing Director', bio: 'Growth strategist running campaigns that actually convert.' },
      ],
    },
    servicesPage: {
      eyebrow: 'Services',
      title: 'Everything Your Brand Needs to Win Online',
      subtitle: 'Pick a single service or hand us the whole growth engine — we have specialists for every layer of your digital presence.',
      visible: true,
    },
    coursesPage: {
      eyebrow: 'Academy',
      title: 'Courses That Take You From Zero to Skilled',
      subtitle: 'Structured modules, real projects and mentor support — free courses to get started, premium courses to go professional.',
      visible: true,
    },
    softwarePage: {
      eyebrow: 'Software Store',
      title: 'Software That Supercharges Your Work',
      subtitle: 'Hand-built tools, templates and kits from the Do Digitals team — free downloads and premium products, all in one store.',
      visible: true,
    },
    contact: {
      intro: 'Have a project in mind, a question about a course, or just want to say hello? Send us a message — we reply within one business day.',
      email: 'hello@dodigitals.com',
      phone: '+92 300 1234567',
      whatsapp: '+92 300 1234567',
      address: 'Office 21, 2nd Floor, Tech Plaza, Main Boulevard, Gulberg III, Lahore, Pakistan',
      hours: 'Monday – Saturday, 10:00 AM – 8:00 PM (PKT)',
      mapUrl: 'https://www.google.com/maps?q=Gulberg+III+Lahore&output=embed',
    },
    footer: {
      about: 'Do Digitals is a premium digital agency and learning academy helping brands grow and students build careers with practical digital skills.',
      copyright: 'Do Digitals. All rights reserved.',
      bottomNote: 'Built with care by the Do Digitals team.',
    },
    payments: {
      methods: ['EasyPaisa', 'JazzCash', 'Bank Transfer', 'PayPal', 'Binance (USDT)'],
      instructions:
        'Send the course fee to your preferred method, then submit this form with your transaction reference and a screenshot of the receipt. Our team reviews payments within 24 hours — once approved, your course unlocks automatically.',
    },
    aiAssistant: {
      name: 'Digital AI',
      welcome:
        'Hi there! I am Digital AI, your assistant at Do Digitals. Ask me about our services, courses, software store, pricing, or how enrollment works — I am happy to help!',
      quickQuestions: [
        'What services do you offer?',
        'Which courses are free?',
        'How does the Software Store work?',
        'How can I contact you?',
      ],
      visible: true,
    },
    aiAutomation: {
      eyebrow: 'AI Automation',
      title: 'AI Automation That Works While You Sleep',
      subtitle:
        'We design, build and run intelligent automations for WhatsApp, lead generation and customer support — so your business responds instantly, qualifies leads automatically and never misses a customer.',
      visible: true,
      items: [
        {
          id: 'ai1',
          title: 'WhatsApp AI Chatbots',
          slug: 'whatsapp-ai-chatbots',
          icon: 'Bot',
          tagline: 'Smart conversations that sell, qualify and support on autopilot.',
          description:
            'A custom AI chatbot living inside your WhatsApp Business number. It answers customer questions instantly in any language, recommends products, qualifies leads and hands over to a human exactly when needed — 24 hours a day, 7 days a week.',
          features: [
            'GPT-powered natural conversations in English, Urdu and more',
            'Product catalog awareness with smart recommendations',
            'Automatic lead qualification and CRM handoff',
            'Seamless human takeover for complex queries',
            'Broadcast-ready with opt-in campaign support',
          ],
        },
        {
          id: 'ai2',
          title: 'WhatsApp Business Automation',
          slug: 'whatsapp-business-automation',
          icon: 'MessageSquare',
          tagline: 'Order updates, reminders and follow-ups sent automatically.',
          description:
            'Automate the repetitive parts of your WhatsApp Business workflow: order confirmations, payment reminders, delivery updates, review requests and abandoned-cart follow-ups — triggered from your store, CRM or spreadsheets without anyone lifting a finger.',
          features: [
            'Automated order, payment and delivery notifications',
            'Abandoned cart and re-engagement follow-up flows',
            'Appointment booking and reminder sequences',
            'Integration with Shopify, WooCommerce, Sheets and CRMs',
            'Full analytics on delivery, reads and replies',
          ],
        },
        {
          id: 'ai3',
          title: 'AI Lead Generation',
          slug: 'ai-lead-generation',
          icon: 'Target',
          tagline: 'A predictable pipeline of qualified leads — scored automatically.',
          description:
            'AI agents that capture, enrich and score leads from your website, ads and social channels, then route hot prospects straight to your sales team with a ready-made conversation starter. Stop paying for raw contact lists and start paying for conversations.',
          features: [
            'Multi-channel lead capture (web, ads, social, WhatsApp)',
            'AI scoring and qualification against your ideal profile',
            'Automatic enrichment with business context',
            'Instant routing to sales with conversation summaries',
            'Daily digest and pipeline reporting dashboard',
          ],
        },
        {
          id: 'ai4',
          title: 'Automated Customer Support',
          slug: 'automated-customer-support',
          icon: 'ShieldCheck',
          tagline: 'Resolve up to 80% of tickets before a human ever sees them.',
          description:
            'A support brain trained on your actual policies, products and FAQs. It resolves the repetitive tickets across WhatsApp, email and your website chat, escalates the edge cases with full context, and never sleeps — cutting response times from hours to seconds.',
          features: [
            'Trained on your policies, products and past tickets',
            'WhatsApp, email and website chat in one brain',
            'Context-rich escalation to your support team',
            'Multilingual answers with a consistent brand voice',
            'CSAT tracking and continuous improvement loop',
          ],
        },
        {
          id: 'ai5',
          title: 'Custom Business Automation',
          slug: 'custom-business-automation',
          icon: 'Wand2',
          tagline: 'Bespoke AI workflows for the way YOUR business runs.',
          description:
            'Have a unique process? We map it, automate it and monitor it: invoice generation, report drafting, inventory alerts, social content pipelines, internal AI copilots — anything repetitive becomes a reliable, monitored AI workflow built around your tools.',
          features: [
            'Process mapping and automation blueprint workshop',
            'Custom AI workflows around your existing tools',
            'Document generation, reporting and data entry bots',
            'Internal AI copilots for your team',
            'Monitoring, alerting and monthly optimization',
          ],
        },
      ],
      process: [
        {
          id: 'p1',
          title: 'Free discovery call',
          description: 'We map your current workflow, find the bottlenecks and identify exactly where AI saves you the most time and money.',
        },
        {
          id: 'p2',
          title: 'Design & build',
          description: 'Within days you get a tailored automation — trained on your data, integrated with your tools and tested against real scenarios.',
        },
        {
          id: 'p3',
          title: 'Launch & optimize',
          description: 'We deploy, monitor performance and continuously tune the system — with monthly reports you can actually understand.',
        },
      ],
    },
  }
}
