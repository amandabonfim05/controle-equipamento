import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 2,
  reporter: 'list',
  use: { locale: 'pt-BR', viewport: { width: 1280, height: 850 } },
  projects: [
    {
      name: 'demonstracao',
      testMatch: 'demonstracao.spec.ts',
      use: { baseURL: 'http://localhost:4200' },
    },
    { name: 'protheus', testMatch: 'protheus.spec.ts', use: { baseURL: 'http://localhost:4201' } },
  ],
  webServer: [
    {
      command: 'npx vite preview --outDir dist/pages/browser --port 4200 --strictPort',
      url: 'http://localhost:4200',
      reuseExistingServer: false,
    },
    {
      command: 'npx vite preview --outDir dist/protheus/browser --port 4201 --strictPort',
      url: 'http://localhost:4201',
      reuseExistingServer: false,
    },
  ],
});
