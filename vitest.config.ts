import { defineConfig } from 'vitest/config'

// Unit tests run without the app's Vite plugins (TanStack Start, Nitro),
// which start servers that keep Vitest from exiting.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.ts', 'prisma/**/*.test.ts'],
    environment: 'node',
  },
})
