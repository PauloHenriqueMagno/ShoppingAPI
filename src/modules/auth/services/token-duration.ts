const UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

// Parse values such as 24h or 7d into a future Date.
export const expiresAtFromNow = (expiresIn: string, now = new Date()): Date => {
  const match = /^(\d+)([smhd])$/.exec(expiresIn.trim());

  if (!match) {
    throw new Error(`Unsupported duration: ${expiresIn}`);
  }

  const amount = Number(match[1]);
  const unit = match[2];
  return new Date(now.getTime() + amount * UNIT_MS[unit]);
};
