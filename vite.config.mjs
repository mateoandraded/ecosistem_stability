import { defineConfig } from 'vite'
import { renderProject } from './scripts/project.mjs'

export default defineConfig({
  base: './',
  build: { rollupOptions: { input: ['index.html', 'proyecto.html'] } },
  plugins: [
    {
      name: 'ecovalle-project',
      transformIndexHtml: {
        order: 'pre',
        handler(html, context) {
          if (context.path !== '/proyecto.html') return html
          return html.replace('<!-- project -->', () => renderProject())
        },
      },
    },
  ],
})
