import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightVersions from 'starlight-versions';

// Released versions, newest first. Appended by scripts/snapshot.mjs at release time.
const versions = JSON.parse(readFileSync(new URL('./versions.json', import.meta.url), 'utf8'));

const group = (label, translations, items) => ({ label, translations, items });
const categories = ['pdf', 'images', 'audio', 'text', 'developer', 'calculators', 'student', 'utilities', 'file-conversion'];

export default defineConfig({
  base: '/docs',
  integrations: [
    starlight({
      title: 'JPXO Tools',
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        hi: { label: 'हिन्दी', lang: 'hi' },
        mr: { label: 'मराठी', lang: 'mr' },
        ta: { label: 'தமிழ்', lang: 'ta' },
        de: { label: 'Deutsch', lang: 'de' },
        es: { label: 'Español', lang: 'es' },
        ml: { label: 'മലയാളം', lang: 'ml' },
      },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/jepixo/tools' }],
      customCss: ['./src/styles/custom.css'],
      sidebar: [
        { slug: 'getting-started' },
        { slug: 'privacy' },
        group(
          'Tools',
          { hi: 'टूल्स', mr: 'टूल्स', ta: 'கருவிகள்', de: 'Tools', es: 'Herramientas', ml: 'ടൂളുകൾ' },
          categories.map((c) => ({ slug: `tools/${c}` })),
        ),
        { slug: 'studios' },
        { slug: 'contributing' },
        { slug: 'releases' },
      ],
      plugins: versions.length ? [starlightVersions({ versions })] : [],
    }),
  ],
});
