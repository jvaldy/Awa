import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { TokenService } from '../common/auth/token.service';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';
import { AuthUser } from './auth.types';

type Tokens = {
  accessToken: string;
  refreshToken: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existingUser) {
      throw new ConflictException('Email déjà utilisé');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        role: UserRole.CLIENT,
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        firstName: true,
        lastName: true,
      },
    });

    return this.issueAuthBundle(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      throw new UnauthorizedException('Identifiants invalides');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Identifiants invalides');
    }

    return this.issueAuthBundle(user);
  }

  async refresh(dto: RefreshDto) {
    const payload = this.verifyRefreshToken(dto.refreshToken);
    const session = await this.prisma.refreshTokenSession.findUnique({
      where: { id: payload.jti },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Session expirée');
    }

    if (session.tokenHash !== this.tokenService.hashToken(dto.refreshToken)) {
      throw new UnauthorizedException('Token invalide');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        firstName: true,
        lastName: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }

    const refreshed = await this.rotateSession(user, session.id);
    return refreshed;
  }

  async logout(refreshToken: string) {
    const payload = this.verifyRefreshToken(refreshToken);
    await this.prisma.refreshTokenSession.updateMany({
      where: { id: payload.jti, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { success: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        firstName: true,
        lastName: true,
        phone: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }

    return user;
  }

  private async issueAuthBundle(user: AuthUser) {
    const tokens = await this.createTokensAndSession(user);
    return {
      user,
      ...tokens,
    };
  }

  private async createTokensAndSession(user: AuthUser): Promise<Tokens> {
    const accessSecret = process.env.JWT_ACCESS_SECRET;
    const refreshSecret = process.env.JWT_REFRESH_SECRET;
    if (!accessSecret) {
      throw new Error('JWT_ACCESS_SECRET manquant');
    }
    if (!refreshSecret) {
      throw new Error('JWT_REFRESH_SECRET manquant');
    }

    const sessionId = this.tokenService.createSessionId();
    const refreshToken = jwt.sign(
      { sub: user.id, email: user.email, role: user.role, jti: sessionId },
      refreshSecret as jwt.Secret,
      { expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN ?? '30d') as jwt.SignOptions['expiresIn'] },
    );

    const accessToken = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      accessSecret as jwt.Secret,
      { expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN ?? '15m') as jwt.SignOptions['expiresIn'] },
    );

    await this.prisma.refreshTokenSession.create({
      data: {
        id: sessionId,
        userId: user.id,
        tokenHash: this.tokenService.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + this.parseDurationMs(process.env.JWT_REFRESH_EXPIRES_IN ?? '30d')),
      },
    });

    return { accessToken, refreshToken };
  }

  private async rotateSession(user: AuthUser, sessionId: string) {
    await this.prisma.refreshTokenSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return this.issueAuthBundle(user);
  }

  private verifyRefreshToken(refreshToken: string) {
    const secret = process.env.JWT_REFRESH_SECRET;
    if (!secret) {
      throw new Error('JWT_REFRESH_SECRET manquant');
    }

    return jwt.verify(refreshToken, secret) as { sub: string; email: string; role: UserRole; jti: string };
  }

  private parseDurationMs(value: string) {
    const match = /^(\d+)([smhd])$/.exec(value.trim());
    if (!match) {
      return 30 * 24 * 60 * 60 * 1000;
    }
    const amount = Number(match[1]);
    const unit = match[2];
    const multiplier = unit === 's' ? 1000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
    return amount * multiplier;
  }
}
