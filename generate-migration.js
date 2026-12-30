const { execSync } = require('child_process');

// Read the migration name from the command arguments.
const migrationName = process.argv[2];

if (!migrationName) {
  console.error('Please provide a migration name.');
  process.exit(1);
}

// Generate the migration from the current entities and database schema.
try {
  execSync(
    `npx ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js migration:generate -d src/database/connection.ts src/database/migrations/${migrationName}`,
    { stdio: 'inherit' },
  );
} catch (error) {
  console.error('Failed to generate the migration:', error.message);
  process.exit(1);
}
