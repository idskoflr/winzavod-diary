import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  reporter: 'list',
  use: {
    baseURL: process.env.SMOKE_BASE_URL || 'https://idskoflr.github.io/winzavod-diary/',
    trace: 'off',
  },
})
