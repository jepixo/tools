import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { docsVersionsLoader } from 'starlight-versions/loader';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema({
    // Version-switcher strings for the languages starlight-versions does not ship.
    extend: z.object(
      Object.fromEntries(
        [
          'link.latest',
          'outdated.label',
          'outdated.slug',
          'search.link.latest',
          'search.outdated.label',
          'search.outdated.slug',
          'select.accessibleLabel',
        ].map((key) => [`starlightVersions.${key}`, z.string().optional()]),
      ),
    ),
  }) }),
  versions: defineCollection({ loader: docsVersionsLoader() }),
};
