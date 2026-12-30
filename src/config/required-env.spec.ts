import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { assertRequiredEnv, resetLoadedEnvFiles } from './required-env';

const REQUIRED_ENV = {
  DB_HOST: 'localhost',
  DB_USERNAME: 'shopping',
  DB_PASSWORD: 'secret',
  DB_DATABASE: 'shopping_api',
  JWT_SECRET: 'jwt-secret',
  GOOGLE_CLIENT_IDS: 'google-client-id',
  APPLE_CLIENT_IDS: 'apple-client-id',
} as const;

describe('assertRequiredEnv', () => {
  const previousEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of Object.keys(REQUIRED_ENV)) {
      previousEnv[key] = process.env[key];
    }

    Object.assign(process.env, REQUIRED_ENV);
  });

  afterEach(() => {
    for (const key of Object.keys(REQUIRED_ENV)) {
      const previous = previousEnv[key];
      if (previous === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previous;
      }
    }
  });

  it('does not throw when required env is present', () => {
    expect(() => assertRequiredEnv()).not.toThrow();
  });

  it('throws when DB_PASSWORD is missing', () => {
    delete process.env.DB_PASSWORD;

    expect(() => assertRequiredEnv()).toThrow(/DB_PASSWORD/);
  });

  it('throws when DB_PASSWORD is empty', () => {
    process.env.DB_PASSWORD = '';

    expect(() => assertRequiredEnv()).toThrow(/DB_PASSWORD/);
  });

  it('throws when JWT_SECRET is missing', () => {
    delete process.env.JWT_SECRET;

    expect(() => assertRequiredEnv()).toThrow(/JWT_SECRET/);
  });

  it('throws when JWT_SECRET is empty', () => {
    process.env.JWT_SECRET = '';

    expect(() => assertRequiredEnv()).toThrow(/JWT_SECRET/);
  });
});

describe('env file loading', () => {
  const previousCwd = process.cwd();
  const previousEnv: Record<string, string | undefined> = {};
  let tempDir: string;

  beforeEach(() => {
    for (const key of Object.keys(REQUIRED_ENV)) {
      previousEnv[key] = process.env[key];
    }

    tempDir = mkdtempSync(join(tmpdir(), 'shopping-api-env-'));
    process.chdir(tempDir);
    resetLoadedEnvFiles();
    Object.assign(process.env, REQUIRED_ENV);
  });

  afterEach(() => {
    process.chdir(previousCwd);
    resetLoadedEnvFiles();
    rmSync(tempDir, { recursive: true, force: true });

    for (const key of Object.keys(REQUIRED_ENV)) {
      const previous = previousEnv[key];
      if (previous === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previous;
      }
    }
  });

  it('reads keys written with an export prefix', () => {
    delete process.env.DB_PASSWORD;
    writeFileSync(join(tempDir, '.env'), 'export DB_PASSWORD=from-file\n');

    expect(() => assertRequiredEnv()).not.toThrow();
    expect(process.env.DB_PASSWORD).toBe('from-file');
  });

  it('fills an empty process.env value from the env file', () => {
    process.env.DB_PASSWORD = '';
    writeFileSync(join(tempDir, '.env'), 'DB_PASSWORD=from-file\n');

    expect(() => assertRequiredEnv()).not.toThrow();
    expect(process.env.DB_PASSWORD).toBe('from-file');
  });

  it('retries loading after a failed read', () => {
    delete process.env.DB_PASSWORD;
    mkdirSync(join(tempDir, '.env'));

    expect(() => assertRequiredEnv()).toThrow(/EISDIR/);

    rmSync(join(tempDir, '.env'), { recursive: true, force: true });
    writeFileSync(join(tempDir, '.env'), 'DB_PASSWORD=from-file\n');

    expect(() => assertRequiredEnv()).not.toThrow();
    expect(process.env.DB_PASSWORD).toBe('from-file');
  });

  it('strips quotes from a value followed by an inline comment', () => {
    delete process.env.DB_PASSWORD;
    writeFileSync(join(tempDir, '.env'), 'DB_PASSWORD="s3cret" # local dev\n');

    expect(() => assertRequiredEnv()).not.toThrow();
    expect(process.env.DB_PASSWORD).toBe('s3cret');
  });

  it('strips an inline comment separated by a tab', () => {
    delete process.env.DB_HOST;
    writeFileSync(
      join(tempDir, '.env'),
      'DB_HOST=db\t# primary\nDB_PASSWORD=secret\nDB_USERNAME=shopping\nDB_DATABASE=shopping_api\nJWT_SECRET=jwt-secret\nGOOGLE_CLIENT_IDS=google-client-id\nAPPLE_CLIENT_IDS=apple-client-id\n',
    );

    expect(() => assertRequiredEnv()).not.toThrow();
    expect(process.env.DB_HOST).toBe('db');
  });

  it('joins a quoted value that continues onto the next line', () => {
    delete process.env.DB_PASSWORD;
    writeFileSync(join(tempDir, '.env'), 'DB_PASSWORD="line-one\nline-two"\n');

    expect(() => assertRequiredEnv()).not.toThrow();
    expect(process.env.DB_PASSWORD).toBe('line-one\nline-two');
  });

  it('unescapes quotes inside a quoted value', () => {
    delete process.env.DB_PASSWORD;
    writeFileSync(join(tempDir, '.env'), 'DB_PASSWORD="s3\\"cret"\n');

    expect(() => assertRequiredEnv()).not.toThrow();
    expect(process.env.DB_PASSWORD).toBe('s3"cret');
  });

  it('throws when a quoted value never closes', () => {
    delete process.env.DB_PASSWORD;
    writeFileSync(join(tempDir, '.env'), 'DB_PASSWORD="unclosed\n');

    expect(() => assertRequiredEnv()).toThrow(/Unclosed quoted value/);
  });
});
