import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // Split heavy 3D deps so each uploaded asset stays small
        manualChunks(id: string) {
          if (id.includes('rapier')) return 'rapier'
          if (id.includes('node_modules/three/')) return 'three'
          if (id.includes('@react-three/drei') || id.includes('three-stdlib') || id.includes('troika')) return 'drei'
          if (id.includes('@react-three/fiber')) return 'fiber'
        },
      },
    },
  },
})
