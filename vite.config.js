import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 3000
  },
  build: {
    rollupOptions: {
      input: {
        main:      'index.html',
        clientes:  'pages/clientes/index.html',
        productos: 'pages/productos/index.html',
        ventas:    'pages/ventas/index.html',
        reportes:  'pages/reportes/index.html',
        dashboard: 'pages/dashboard/index.html',
      }
    }
  }
})