# LG — Portfolio de Leandro Gonzalez

Portfolio web interactivo de **Leandro Gonzalez**, desarrollador Full-Stack enfocado en **desarrollo web, software a medida y aplicaciones móviles & PC** (La Rioja, Argentina). Combina ingeniería frontend moderna con una estética táctil inspirada en imprenta y papelería creativa (**LG Print Studio**).

## Características principales

- **Intro "Sticker Peel" interactiva:** pantalla de entrada con shader WebGL personalizado que se despega al arrastrar o tocar.
- **Hero 3D / 2.5D adaptativo:** escultura interactiva del logo **LG** en React Three Fiber para desktop y variante optimizada 2.5D para mobile, con fallback automático sin WebGL y respeto por `prefers-reduced-motion`.
- **Proyectos con ficha detallada:** filtrado por categoría (`Web`, `Software`, `Mobile & PC`) y vista expandida con métricas, reto, solución y enlaces (*La Tercera*, *Mecánica Maxi*, *PulgApp*).
- **Microinteracciones y navegación fluida:** scroll suave con Lenis, transiciones con GSAP y Motion, cursor de estudio, dock flotante y stickers coleccionables interactivos.
- **Listo para producción:** tipado estricto con TypeScript, metadatos Open Graph, `robots.ts`, `sitemap.ts` y tests unitarios con Vitest.

## Stack tecnológico

| Área | Tecnologías |
| :--- | :--- |
| **Core** | Next.js 16 (App Router), React 19, TypeScript |
| **Estilos & UI** | Tailwind CSS v4, Lucide React |
| **3D & Animación** | Three.js, React Three Fiber, Drei, GSAP, Motion, Lenis |
| **Testing** | Vitest |

## Inicio rápido

```bash
git clone https://github.com/Leandro96JG/LG.git
cd LG
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

### Scripts disponibles

```bash
npm run dev        # Servidor de desarrollo (Turbopack)
npm run build      # Build de producción
npm run start      # Sirve el build de producción
npm run typecheck  # Verificación de tipos (tsc --noEmit)
npm run test       # Suite de tests unitarios (Vitest)
```

## Variables de entorno y despliegue

Configura la URL pública del sitio (usada en `metadataBase`, `robots.txt` y `sitemap.xml`):

```env
NEXT_PUBLIC_SITE_URL=https://leandro-gonzalez.vercel.app
```

El proyecto está listo para desplegarse en **Vercel** conectando este repositorio con el preset por defecto de **Next.js**.

## Contacto

- **GitHub:** [@Leandro96JG](https://github.com/Leandro96JG)
- **LinkedIn:** [Leandro Gonzalez](https://www.linkedin.com/in/leandro-gonzalez-8415a22b3/)
