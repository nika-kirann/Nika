import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    // Neon: use the pooled or direct connection string. Migrations work best with the DIRECT url.
    url: process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL,
  },
});
