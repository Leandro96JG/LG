# Portfolio — Leandro Gonzalez

Portfolio profesional de **Leandro Gonzalez** enfocado en desarrollo **Web**, **Software a medida** y **Aplicaciones Móviles & PC**, con 4 años de experiencia freelance desde La Rioja, Argentina.

## Stack técnico

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Estilos:** Tailwind CSS v4
- **Gráficos & Animación:** Three.js / React Three Fiber, GSAP, Motion, Lenis
- **Testing:** Vitest

## Scripts disponibles

```bash
npm run dev        # Inicia el servidor de desarrollo en http://localhost:3000
npm run build      # Genera el build de producción
npm run start      # Sirve el build de producción
npm run typecheck  # Verificación de tipos con TypeScript (tsc --noEmit)
npm run lint       # Verificación estática de tipos (tsc --noEmit)
npm run test       # Ejecuta la suite de pruebas con Vitest
```

## Variables de entorno

Configura la URL pública del sitio para `metadataBase`, `robots.txt` y `sitemap.xml`:

```env
NEXT_PUBLIC_SITE_URL=https://leandro-gonzalez.vercel.app
```

Si no se define, el proyecto utiliza `https://leandro-gonzalez.vercel.app` como valor por defecto.

## Inicializar Git y subir a GitHub

> Nota: mantener `AGENTS.md` versionado en el repositorio según las reglas del proyecto.

```bash
git init
git add .
git commit -m "feat: portfolio web, software y apps móviles listo para producción"
git branch -M main
git remote add origin https://github.com/<tu-usuario>/<tu-repo>.git
git push -u origin main
```

## Despliegue en Vercel

1. Ingresa a [Vercel](https://vercel.com) e importa el repositorio desde GitHub (**Add New... > Project**).
2. Deja el framework preset en **Next.js** (comandos por defecto `npm run build`).
3. En **Environment Variables**, agrega `NEXT_PUBLIC_SITE_URL` con tu dominio final (por ejemplo, `https://tu-dominio.vercel.app`).
4. Haz clic en **Deploy**. Cada push posterior a `main` generará un nuevo despliegue automático.
