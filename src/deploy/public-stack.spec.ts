import { readFileSync } from 'fs';
import { resolve } from 'path';

const repoRoot = resolve(__dirname, '../..');

describe('public stack secrets and recovery', () => {
  const compose = readFileSync(resolve(repoRoot, 'docker-compose.public.yml'), 'utf8');
  const deployScript = readFileSync(resolve(repoRoot, 'scripts/deploy-public.sh'), 'utf8');

  it('keeps the Redis password out of command and healthcheck arguments', () => {
    const redisEntrypoint = readFileSync(
      resolve(repoRoot, 'deploy/public/redis-entrypoint.sh'),
      'utf8',
    );

    expect(compose).not.toMatch(/--requirepass/);
    expect(compose).not.toMatch(/redis-cli["',\s]+-a/);
    expect(compose).toContain('REDISCLI_AUTH');
    expect(compose).toContain('redis-entrypoint.sh');
    expect(redisEntrypoint).toContain('requirepass "%s"');
    expect(redisEntrypoint).toContain('s/"/\\\\"/g');
  });

  it('does not require TUNNEL_TOKEN when the tunnel profile is off', () => {
    expect(compose).toContain('TUNNEL_TOKEN: ${TUNNEL_TOKEN:-}');
    expect(compose).not.toContain('TUNNEL_TOKEN:?');
  });

  it('recovers the live container name if recreation fails', () => {
    expect(deployScript).toContain('restore_next_as_live');
    expect(deployScript).toContain('recreate_live_from_next');
    expect(deployScript).toMatch(/if container_exists "\$NEXT_NAME"/);
  });

  it('keeps the replacement container when a proxy reload fails', () => {
    expect(deployScript).toMatch(/if ! reload_proxy; then/);
    expect(deployScript).not.toMatch(/reload_proxy \|\| true/);
    expect(deployScript).toContain('Traffic remains on $NEXT_NAME');
  });
});
