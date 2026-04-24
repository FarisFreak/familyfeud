// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxtjs/color-mode',
    '@vueuse/nuxt',
    '@nuxt/fonts'
  ],

  devtools: {
    enabled: false
  },

  css: ['~/assets/css/main.css'],

  fonts: {
    defaults: {
      weights: [400, 500, 700],
      subsets: ['latin'],
      preload: true,
    },
    families: [
      {
        name: 'Bebas Neue',
        provider: 'google',
        weights: [400, 700],
        styles: ['normal'],
        subsets: ['latin'],
        // fallback: ['sans-serif'],
      },
      {
        name: 'Oswald',
        provider: 'google',
        weights: [400, 500, 700],
        styles: ['normal'],
        subsets: ['latin'],
      },
    ],
  },

  colorMode: {
    preference: 'light',
    storageKey: 'custom-key-color-mode'
  },

  routeRules: {
    '/': { prerender: true }
  },

  compatibilityDate: '2025-01-15',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },
  vite: {
    optimizeDeps: {
      include: [
        'jspdf',
        'html2canvas-pro',
        '@vueuse/integrations/useSortable',
      ]
    }
  }
})
