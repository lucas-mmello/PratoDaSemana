import { defineConfig } from 'vitest/config'

const sourcePath = new URL('./src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:\/)/, '$1')

export default defineConfig({
  resolve: {
    alias: {
      '@backend': `${sourcePath}backend`,
      '@frontend': `${sourcePath}frontend`,
      '@shared': `${sourcePath}shared`
    }
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx,mjs}'],
    environment: 'node',
    clearMocks: true,
    restoreMocks: true,
    fileParallelism: false
  }
})
