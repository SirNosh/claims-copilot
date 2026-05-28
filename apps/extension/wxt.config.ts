import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifestVersion: 3,
  dev: {
    server: {
      port: 3001,
    },
  },
  manifest: {
    name: 'SMTG Claim Copilot',
    description: 'Internal claim copilot side panel for supported claim filing hosts.',
    permissions: ['activeTab', 'sidePanel', 'tabs'],
    host_permissions: [
      'https://claims.example.test/*',
      'https://*.claims.example.test/*',
      'http://localhost:3000/*',
    ],
    side_panel: {
      default_path: 'sidepanel.html',
    },
  },
});
