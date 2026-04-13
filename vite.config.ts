import { defineConfig, loadEnv } from 'vite'
import type { ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  const whoisProxy: ProxyOptions = {
    target: 'https://whoisjson.com/api/v1',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/whoisjson/, ''),
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        const token = env.WHOISJSON_TOKEN || env.VITE_WHOISJSON_TOKEN
        if (token) {
          proxyReq.setHeader('Authorization', `TOKEN=${token}`)
        }
      })
    },
  }

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api/whoisjson': whoisProxy,
      },
    },
    preview: {
      proxy: {
        '/api/whoisjson': whoisProxy,
      },
    },
  }
})
