import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

export const REQUIRED_ENV_VARS = [
  'DB_HOST',
  'DB_USERNAME',
  'DB_PASSWORD',
  'DB_DATABASE',
  'JWT_SECRET',
  'GOOGLE_CLIENT_IDS',
  'APPLE_CLIENT_IDS',
] as const;

export type RequiredEnvVar = (typeof REQUIRED_ENV_VARS)[number];

let envFilesLoaded = false;

// ConfigModule loads these files during NestFactory.create. Required-env runs
// before that, so the same files are applied here. A present process.env value
// is kept. An empty value is treated as missing and can be filled from .env.
const loadEnvFiles = (): void => {
  if (envFilesLoaded) {
    return;
  }

  for (const fileName of ['.env.local', '.env']) {
    const filePath = resolve(process.cwd(), fileName);

    if (!existsSync(filePath)) {
      continue;
    }

    const content = readFileSync(filePath, 'utf8');
    const lines = content.split(/\r?\n/);

    for (let index = 0; index < lines.length; index += 1) {
      const rawLine = lines[index];
      const line = rawLine.trim();

      if (!line || line.startsWith('#')) {
        continue;
      }

      const separatorIndex = line.indexOf('=');

      if (separatorIndex <= 0) {
        continue;
      }

      const key = line
        .slice(0, separatorIndex)
        .trim()
        .replace(/^export\s+/, '');
      let rawValue = rawLine.slice(rawLine.indexOf('=') + 1);
      const started = rawValue.trim();
      const quote = started[0];

      if ((quote === '"' || quote === "'") && findClosingQuote(started, quote) < 0) {
        while (index + 1 < lines.length && findClosingQuote(rawValue.trim(), quote) < 0) {
          index += 1;
          rawValue += `\n${lines[index]}`;
        }

        if (findClosingQuote(rawValue.trim(), quote) < 0) {
          throw new Error(`Unclosed quoted value for environment variable: ${key}`);
        }
      }

      const value = parseEnvValue(rawValue);

      if (!isPresentEnv(process.env[key])) {
        process.env[key] = value;
      }
    }
  }

  envFilesLoaded = true;
};

const findClosingQuote = (value: string, quote: string): number => {
  for (let index = 1; index < value.length; index += 1) {
    if (value[index] === '\\') {
      index += 1;
      continue;
    }

    if (value[index] === quote) {
      return index;
    }
  }

  return -1;
};

const unescapeQuotedValue = (value: string): string =>
  value.replace(/\\([\\'"nrt])/g, (_match, escaped: string) => {
    if (escaped === 'n') {
      return '\n';
    }

    if (escaped === 'r') {
      return '\r';
    }

    if (escaped === 't') {
      return '\t';
    }

    return escaped;
  });

const parseEnvValue = (rawValue: string): string => {
  const value = rawValue.trim();
  const quote = value[0];

  if (quote === '"' || quote === "'") {
    const closingQuoteIndex = findClosingQuote(value, quote);

    if (closingQuoteIndex >= 0) {
      const remainder = value.slice(closingQuoteIndex + 1).trim();

      // Quoted values may be followed by an inline comment.
      if (remainder === '' || remainder.startsWith('#')) {
        return unescapeQuotedValue(value.slice(1, closingQuoteIndex));
      }
    }
  }

  const commentIndex = value.search(/[ \t]#/);

  if (commentIndex >= 0) {
    return value.slice(0, commentIndex).trim();
  }

  return value;
};

const isPresentEnv = (value: string | undefined): value is string =>
  value !== undefined && value.trim() !== '';

export const resetLoadedEnvFiles = (): void => {
  envFilesLoaded = false;
};

export const requireEnv = (name: string): string => {
  loadEnvFiles();

  const value = process.env[name];

  if (!isPresentEnv(value)) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

export const assertRequiredEnv = (): void => {
  loadEnvFiles();

  const missing = REQUIRED_ENV_VARS.filter(name => !isPresentEnv(process.env[name]));

  if (missing.length === 0) {
    return;
  }

  const label =
    missing.length === 1
      ? 'Missing required environment variable'
      : 'Missing required environment variables';

  throw new Error(`${label}: ${missing.join(', ')}`);
};
