import { defineConfig } from 'vite'
export default defineConfig(({ mode }) =>
  mode === 'library'
    ? {
        build: {
          lib: {
            entry: 'src/index.ts',
            formats: ['es'],
            fileName: 'gluon-ui',
            cssFileName: 'gluon-ui',
          },
        },
      }
    : {},
)
