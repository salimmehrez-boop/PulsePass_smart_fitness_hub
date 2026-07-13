import { defineConfig } from 'vitest/config';
import { config } from 'dotenv';

config({ path: '.env.example' });

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    env: {
      ALLOW_PUBLIC_REGISTRATION: 'true',
    },
  },
});
