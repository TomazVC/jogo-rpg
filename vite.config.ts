import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import vercel from './vercel.json' with { type: 'json' }

// O preview local usa os mesmos cabeçalhos de segurança da Vercel.
const headers = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]))
// Nos aplicativos não há servidor: a mesma política vai dentro da página.
const politica = headers['Content-Security-Policy'].replace(/; frame-ancestors[^;]*/, '')

export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'app' && {
    name: 'politica-no-aplicativo',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: politica }, injectTo: 'head-prepend' as const }],
  }],
  // Android e outras ferramentas têm cópias da página que não são testes.
  test: { include: ['src/**/*.test.ts'] },
  preview: { headers },
}))
