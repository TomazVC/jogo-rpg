import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import vercel from './vercel.json' with { type: 'json' }

// O preview local usa os mesmos cabeçalhos de segurança da Vercel.
const headers = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]))
export default defineConfig({ plugins: [react()], preview: { headers } })
