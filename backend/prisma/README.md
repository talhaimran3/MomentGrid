# Database

PostgreSQL via Prisma. The initial schema contains a minimal Channel record for later expansion. It is not the final business data model. Do not migrate or seed production data until the schema has been reviewed.

After setting DATABASE_URL, use npm run prisma:validate, npm run prisma:generate, and npm run prisma:migrate in backend/. Migration execution is not part of the initial scaffold.
