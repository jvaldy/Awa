import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client';
import { extractBearerToken, verifyAccessToken } from '../common/auth/http-auth';
import { slugify } from '../common/utils/slugify';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listShops(authorization?: string) {
    await this.requireAdmin(authorization);
    return this.prisma.shop.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async listUsers(authorization?: string) {
    await this.requireAdmin(authorization);
    return this.prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async setUserStatus(authorization?: string, userId?: string, status?: UserStatus) {
    await this.requireAdmin(authorization);
    return this.prisma.user.update({
      where: { id: userId },
      data: { status: status ?? UserStatus.ACTIVE },
    });
  }

  async listCategories(authorization?: string) {
    await this.requireAdmin(authorization);
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  async createCategory(authorization?: string, dto?: CreateCategoryDto) {
    await this.requireAdmin(authorization);
    const slug = await this.ensureUniqueCategorySlug(dto?.slug ?? dto?.name ?? 'categorie');
    return this.prisma.category.create({
      data: {
        name: dto?.name ?? 'Catégorie',
        slug,
        description: dto?.description,
      },
    });
  }

  async stats(authorization?: string) {
    await this.requireAdmin(authorization);
    const [users, shops, products, categories] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.shop.count(),
      this.prisma.product.count(),
      this.prisma.category.count(),
    ]);
    return { users, shops, products, categories };
  }

  private async requireAdmin(authorization?: string) {
    const payload = verifyAccessToken(extractBearerToken(authorization));
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Accès refusé');
    }
    const allowedRoles: UserRole[] = [UserRole.ADMIN_AWA, UserRole.AWA_TEAM];
    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }
    return user;
  }

  private async ensureUniqueCategorySlug(base: string) {
    const normalized = slugify(base || 'categorie');
    const existing = await this.prisma.category.findUnique({ where: { slug: normalized } });
    if (!existing) {
      return normalized;
    }

    let counter = 2;
    while (true) {
      const candidate = `${normalized}-${counter}`;
      const duplicate = await this.prisma.category.findUnique({ where: { slug: candidate } });
      if (!duplicate) {
        return candidate;
      }
      counter += 1;
    }
  }
}
