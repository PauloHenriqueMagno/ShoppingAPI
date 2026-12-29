import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

export const REQUIRED_ENV_VARS = [
  'DB_HOST',
  'DB_USERNAME',
  'DB_PASSWORD',
  'DB_DATABASE',
  'JWT_SECRET',
] as const;

export type RequiredEnvVar = (typeof REQUIRED_ENV_VARS)[number];

let envFilesLoaded = false;

// ConfigModule loads these files during NestFactory.create. Required-env runs
// before that, so the same files are applied here without overriding process.env.
const loadEnvFiles = (): void => {
  if (envFilesLoaded) {
    return;
  }

  envFilesLoaded = true;

  for (const fileName of ['.env.local', '.env']) {
    const filePath = resolve(process.cwd(), fileName);

    if (!existsSync(filePath)) {
      continue;
    }

    const content = readFileSync(filePath, 'utf8');

    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();

      if (!line || line.startsWith('#')) {
        continue;
      }

      const separatorIndex = line.indexOf('=');

      if (separatorIndex <= 0) {
        continue;
      }

      const key = line.slice(0, separatorIndex).trim();
      let value = line.slice(separatorIndex + 1).trim();

      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
};

const isMissingOrEmpty = (value: string | undefined): boolean =>
  value === undefined || value.trim() === '';

export const requireEnv = (name: string): string => {
  loadEnvFiles();

  const value = process.env[name];

  if (isMissingOrEmpty(value)) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

export const assertRequiredEnv = (): void => {
  loadEnvFiles();

  const missing = REQUIRED_ENV_VARS.filter((name) =>
    isMissingOrEmpty(process.env[name]),
  );

  if (missing.length === 0) {
    return;
  }

  const label =
    missing.length === 1
      ? 'Missing required environment variable'
      : 'Missing required environment variables';

  throw new Error(`${label}: ${missing.join(', ')}`);
};
