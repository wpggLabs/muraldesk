import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Pure logic (linkType, backup helpers, validateItems) runs in Node.
    // No DOM is needed for the current suite; switch to 'jsdom' if a
    // component test is added later.
    environment: 'node',
    include: ['src/**/*.test.{js,jsx}'],
  },
})
