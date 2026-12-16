export type ProjectCategory = 'Web' | 'Software' | 'Mobile & PC';

export type ProjectArtworkVariant = 'la-tercera' | 'mecanica-maxi' | 'pulgapp';

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectItem {
  slug: string;
  serial: string;
  title: string;
  subtitle: string;
  category: ProjectCategory;
  year: string;
  role: string;
  summary: string;
  challenge: string;
  solution: string;
  metrics: [ProjectMetric, ProjectMetric, ProjectMetric];
  stack: string[];
  artworkVariant: ProjectArtworkVariant;
  imageUrl?: string;
  domainLabel: string;
  demoUrl: string;
  repoUrl: string;
  isPlaceholderLinks: boolean;
}

export interface CapabilityItem {
  index: string;
  code: string;
  title: string;
  description: string;
  deliverables: string[];
  stack: string[];
}

export interface ContactLink {
  id: 'whatsapp' | 'github' | 'linkedin' | 'instagram';
  label: string;
  href?: string;
}

export interface CollectibleStickerSpec {
  id: string;
  kind: 'full-stack' | 'freelance-exp' | 'mobile-pc' | 'hand-coded' | 'print-studio';
  label: string;
  initialX: number;
  initialY: number;
  initialRotate: number;
}

export interface PortfolioData {
  profile: {
    brand: string;
    fullName: string;
    studioName: string;
    tagline: string;
    thesisLine1: string;
    thesisLine2Prefix: string;
    thesisLine2Accent: string;
    bioLead: string;
    bioBody: string;
    studioNote: string;
    availability: string;
    coordinates: string;
    emailParts: {
      user: string;
      domain: string;
    };
    whatsappParts: {
      country: string;
      area: string;
      number: string;
    };
    year: string;
  };
  projects: ProjectItem[];
  capabilities: CapabilityItem[];
  contactLinks: ContactLink[];
  collectibleStickers: CollectibleStickerSpec[];
}

export const PORTFOLIO_DATA: PortfolioData = {
  profile: {
    brand: 'LG',
    fullName: 'Leandro Gonzalez',
    studioName: 'LG Print Studio',
    tagline: 'WEB · SOFTWARE · APPS MÓVILES · 4 AÑOS FREELANCE',
    thesisLine1: 'Desarrollo Web, Software',
    thesisLine2Prefix: 'y Apps listas para ',
    thesisLine2Accent: 'producción.',
    bioLead:
      'Soy Desarrollador de Páginas Web, Software y Apps para celular con 4 años de experiencia como Freelance. Además cuento con un emprendimiento de papelería creativa donde uní la programación y el diseño para trabajar de forma eficiente y eficaz.',
    bioBody:
      'Diseño y construyo productos digitales completos de punta a punta: plataformas e-commerce con pasarelas de pago, sistemas administrativos a medida con firma digital, aplicaciones móviles y software de escritorio. Priorizo la arquitectura limpia, la seguridad en servidor y la velocidad real en cada proyecto.',
    studioNote: 'Integrando ingeniería de software con procesos productivos y diseño aplicado.',
    availability: 'DISPONIBLE FREELANCE',
    coordinates: 'LA RIOJA, AR · UTC-3',
    emailParts: {
      user: 'Jesuusgonzalees',
      domain: 'gmail.com',
    },
    whatsappParts: {
      country: '549',
      area: '380',
      number: '4228659',
    },
    year: '2026',
  },
  projects: [
    {
      slug: 'la-tercera',
      serial: 'PROYECTO 01',
      title: 'La Tercera',
      subtitle: 'E-Commerce & Portfolio de Fotografía Deportiva y Eventos con Mercado Pago',
      category: 'Web',
      year: '2026',
      role: 'Full-Stack Developer',
      summary:
        'Plataforma web mobile-first para la venta y entrega automatizada de fotografías de eventos deportivos y sociales, con cobro integrado mediante Mercado Pago y descarga protegida.',
      challenge:
        'Distribuir cientos de fotos en alta resolución tras cada evento requería coordinación manual, demoras en los envíos y riesgo de exponer archivos originales sin marca de agua.',
      solution:
        'Desarrollé una arquitectura Angular 21 + Node.js/Express con procesamiento Sharp (WebP y marcas de agua al vuelo), almacenamiento privado en Supabase con RLS, webhooks verificados HMAC-SHA256 de Mercado Pago y empaquetado ZIP en streaming.',
      metrics: [
        { label: 'Tests automatizados', value: '426 PASS' },
        { label: 'Cobro & entrega', value: '100% Auto' },
        { label: 'Webhooks seguros', value: 'HMAC-256' },
      ],
      stack: ['Angular 21', 'TypeScript', 'Node.js', 'Supabase', 'Mercado Pago', 'Docker'],
      artworkVariant: 'la-tercera',
      imageUrl: '/projects/la-tercera.png',
      domainLabel: 'la-tercera.vercel.app',
      demoUrl: 'https://la-tercera.vercel.app/',
      repoUrl: 'https://github.com/Leandro96JG/LaTercera',
      isPlaceholderLinks: false,
    },
    {
      slug: 'mecanica-maxi',
      serial: 'PROYECTO 02',
      title: 'Mecánica Maxi',
      subtitle: 'Web Comercial & Dashboard Administrativo PWA con Firma Digital de Contratos',
      category: 'Software',
      year: '2026',
      role: 'Full-Stack Architect',
      summary:
        'Sitio de presentación de taller mecánico conectado a un dashboard administrativo PWA para gestionar órdenes de trabajo, seguimiento de reparaciones de autos y firma digital de contratos.',
      challenge:
        'El taller llevaba presupuestos, ingresos de vehículos y conformidades de clientes en papel, dificultando el seguimiento histórico de reparaciones y su respaldo.',
      solution:
        'Construí un monorepo con frontend Angular 21 PWA y backend NestJS + Prisma + PostgreSQL, autenticación JWT, gestión de comprobantes en Cloudinary y firma digital por orden.',
      metrics: [
        { label: 'Operación móvil/web', value: 'PWA Ready' },
        { label: 'Contratos de taller', value: 'Firma Digital' },
        { label: 'API & ORM tipados', value: 'NestJS + Prisma' },
      ],
      stack: ['Angular 21', 'NestJS', 'TypeScript', 'Prisma', 'PostgreSQL', 'PWA'],
      artworkVariant: 'mecanica-maxi',
      imageUrl: '/projects/mecanica-maxi.png',
      domainLabel: 'mecanica-maxi.vercel.app',
      demoUrl: 'https://mecanica-maxi.vercel.app/',
      repoUrl: 'https://github.com/Leandro96JG/Mecanica-Maxi',
      isPlaceholderLinks: false,
    },
    {
      slug: 'pulgapp',
      serial: 'PROYECTO 03',
      title: 'PulgApp',
      subtitle: 'Software Windows + App Android: hasta 8 celulares como mandos de PC por Wi-Fi',
      category: 'Mobile & PC',
      year: '2026',
      role: 'Desktop & Mobile Developer',
      summary:
        'Sistema multiplataforma compuesto por servidor host para Windows y app Android que convierte hasta 8 teléfonos en mandos virtuales de Xbox 360 o PS4 en la misma red Wi-Fi.',
      challenge:
        'Jugar party games y emuladores locales entre amigos exigía múltiples joysticks físicos y chocaba con el límite clásico de 4 controles XInput en Windows.',
      solution:
        'Implementé un servidor en .NET 10 / C# WPF integrado con ViGEmBus (Slots 1–4 Xbox 360 XInput y Slots 5–8 DualShock 4) sincronizado por red LAN con la app Flutter mediante escaneo de código QR.',
      metrics: [
        { label: 'Jugadores locales', value: 'Hasta 8' },
        { label: 'Tests de protocolo', value: '160 PASS' },
        { label: 'Emparejamiento', value: 'QR Wi-Fi' },
      ],
      stack: ['Flutter', 'Dart', '.NET 10 / C#', 'WPF', 'ViGEmBus', 'Wi-Fi LAN'],
      artworkVariant: 'pulgapp',
      domainLabel: 'github.com/Leandro96JG/PulgApp',
      demoUrl: 'https://github.com/Leandro96JG/PulgApp/releases',
      repoUrl: 'https://github.com/Leandro96JG/PulgApp',
      isPlaceholderLinks: false,
    },
  ],
  capabilities: [
    {
      index: '01',
      code: 'WEB // FULL-STACK',
      title: 'Páginas Web & E-Commerce',
      description:
        'Sitios de alto impacto visual y plataformas comerciales completas con cobros automatizados, SEO sólido y experiencia rápida en móvil y desktop.',
      deliverables: [
        'Aplicaciones Angular, Next.js y React con tipado estricto de extremo a extremo',
        'Integración segura de pasarelas de pago (Mercado Pago) y webhooks verificados',
        'Optimización de carga, almacenamiento en CDN y despliegues en producción',
      ],
      stack: ['Next.js', 'Angular', 'TypeScript', 'Node.js', 'Mercado Pago'],
    },
    {
      index: '02',
      code: 'SYS // SOFTWARE A MEDIDA',
      title: 'Software de Gestión & Dashboards',
      description:
        'Sistemas internos pensados para ordenar la operación diaria de negocios: seguimiento de órdenes, permisos por rol, reportes y automatización.',
      deliverables: [
        'APIs REST robustas con NestJS / Express, validación estricta y arquitectura en capas',
        'Modelado relacional con PostgreSQL / Prisma / Supabase y políticas Zero-Trust',
        'PWAs administrativas con firma digital, historial auditable y exportables',
      ],
      stack: ['NestJS', 'PostgreSQL', 'Prisma', 'Supabase', 'Docker'],
    },
    {
      index: '03',
      code: 'APP // MOBILE & DESKTOP',
      title: 'Apps Android & Software de Escritorio',
      description:
        'Aplicaciones móviles y herramientas nativas para PC conectadas en tiempo real, diseñadas para responder con baja latencia y uso cómodo.',
      deliverables: [
        'Apps móviles multiplataforma con Flutter / Dart y nativas para Android',
        'Software de escritorio en Windows (.NET / C# WPF) y comunicación por red local',
        'Sincronización fluida por WebSockets/UDP, emparejamiento QR y testing automatizado',
      ],
      stack: ['Flutter', 'Dart', 'Android', '.NET / C#', 'WebSockets'],
    },
  ],
  contactLinks: [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
    },
    {
      id: 'github',
      label: 'GitHub',
      href: 'https://github.com/Leandro96JG',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/leandro-gonzalez-8415a22b3/',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      href: 'https://www.instagram.com/lgprint_lr/',
    },
  ],
  collectibleStickers: [
    {
      id: 'st-full-stack',
      kind: 'full-stack',
      label: 'Full-Stack Dev',
      initialX: 16,
      initialY: 18,
      initialRotate: -4,
    },
    {
      id: 'st-hand-coded',
      kind: 'hand-coded',
      label: '100% Hand-Coded',
      initialX: 218,
      initialY: 24,
      initialRotate: 6,
    },
    {
      id: 'st-freelance-exp',
      kind: 'freelance-exp',
      label: '4+ Años Freelance',
      initialX: 38,
      initialY: 168,
      initialRotate: 3,
    },
    {
      id: 'st-mobile-pc',
      kind: 'mobile-pc',
      label: 'Web + Software + Apps',
      initialX: 175,
      initialY: 176,
      initialRotate: -5,
    },
    {
      id: 'st-print-studio',
      kind: 'print-studio',
      label: 'LG Print Studio',
      initialX: 112,
      initialY: 102,
      initialRotate: -2,
    },
  ],
};
