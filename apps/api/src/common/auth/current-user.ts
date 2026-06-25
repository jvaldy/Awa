import { UnauthorizedException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { extractBearerToken, verifyAccessToken } from './http-auth';

export function getCurrentUser(authorization?: string) {
  const payload = verifyAccessToken(extractBearerToken(authorization));
  if (!payload.sub) {
    throw new UnauthorizedException('Token invalide');
  }

  return {
    id: payload.sub,
    role: payload.role as UserRole,
    email: payload.email,
  };
}

