import { assertRequiredEnv } from './required-env';

const REQUIRED_ENV = {
  DB_HOST: 'localhost',
  DB_USERNAME: 'shopping',
  DB_PASSWORD: 'secret',
  DB_DATABASE: 'shopping_api',
  JWT_SECRET: 'jwt-secret',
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
