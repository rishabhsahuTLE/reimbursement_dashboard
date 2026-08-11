import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // WSL watching a Windows-mounted path (/mnt/c/...) doesn't get real inotify
    // events, so the dev server silently misses file changes without polling.
    watch: { usePolling: true, interval: 300 },
  },
})
