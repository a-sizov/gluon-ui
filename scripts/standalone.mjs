import { cpSync, mkdirSync } from 'node:fs'

mkdirSync('storybook-static/app', { recursive: true })
cpSync('example/index.html', 'storybook-static/app/index.html')
cpSync('dist', 'storybook-static/dist', { recursive: true })
cpSync('example/preview', 'storybook-static/app/preview', { recursive: true })
