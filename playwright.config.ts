import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // 每個 worker 都用 SwiftShader 以 CPU 算繪 3D 模型；預設的 worker 數量會讓 CPU 滿載而逾時
  workers: 2,
  use: { baseURL: 'http://localhost:5173' },
  projects: [
    {
      name: 'edge',
      use: {
        ...devices['Desktop Edge'],
        channel: 'msedge',
        // headless 沒有 GPU，用 SwiftShader 軟體算圖確保 WebGL 可用
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
