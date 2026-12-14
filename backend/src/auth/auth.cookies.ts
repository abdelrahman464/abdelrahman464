import type { CookieOptions } from 'express';
import type { ConfigService } from '@nestjs/config';

export const ACCESS_TOKEN_COOKIE = 'access_token';

const UNITS: Record<string, number> = {
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

export function expiresInToMs(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) {
    return UNITS.d;
  }
  return Number(match[1]) * UNITS[match[2]];
}

export function authCookieOptions(config: ConfigService): CookieOptions {
  return {
    httpOnly: true,
    secure: config.get<string>('COOKIE_SECURE') === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: expiresInToMs(config.get<string>('JWT_EXPIRES_IN') ?? '1d'),
  };
}
