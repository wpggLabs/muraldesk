import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Pure logic (linkType, backup helpers, validateItems) runs in Node.
    // Hook specs opt into jsdom via `@vitest-environment jsdom`.
    environment: 'node',
    setupFiles: ['./vitest.setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
  },
})
