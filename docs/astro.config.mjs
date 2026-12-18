import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { sizes } from '../plugins/video-studio/lib/project.mjs';

const site = process.env.DOCS_SITE ? new URL(process.env.DOCS_SITE) : undefined;

export default defineConfig({
  site: site?.origin,
  base: site?.pathname ?? '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  vite: {
    // Read the size map before bundling relocates the plugin's file-based preset loader.
    define: { STUDIO_SIZES: JSON.stringify(sizes) },
    server: {
      fs: {
        allow: ['.', '../examples/between-stations/frames.jpg', '../examples/video-studio-promo/poster.jpg'],
      },
    },
  },
  integrations: [
    starlight({
      title: 'Video Studio',
      description: 'Documentation for Video Studio, the local video production plugin for Codex.',
      favicon: '/mark.svg',
      expressiveCode: {
        defaultProps: { wrap: true },
        styleOverrides: { borderRadius: '0.65rem' },
      },
      customCss: ['./src/styles/studio.css'],
      components: {
        SiteTitle: './src/components/SiteTitle.astro',
        Sidebar: './src/components/Sidebar.astro',
        Hero: './src/components/Hero.astro',
      },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/sequenzia/video-studio' },
      ],
      sidebar: [
        {
          label: 'Getting started',
          items: [
            { slug: 'index', label: 'Overview' },
            'installation',
            'first-video',
            'codex',
          ],
        },
        {
          label: 'Production guides',
          items: [
            'guides/storyboarding',
            'guides/motion',
            'guides/3d',
            'guides/audio',
            'guides/rendering',
          ],
        },
        {
          label: 'Reference',
          items: ['reference/cli', 'reference/project', 'reference/presets', 'reference/troubleshooting'],
        },
        {
          label: 'Examples',
          items: ['examples/between-stations', 'examples/pulse'],
        },
      ],
    }),
  ],
});
