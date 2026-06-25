import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ProductStatus, ShopStatus, UserRole, UserStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { extractBearerToken, verifyAccessToken } from '../common/auth/http-auth';
import { slugify } from '../common/utils/slugify';
import { PrismaService } from '../prisma/prisma.service';
import { CreateShopDto } from './dto/create-shop.dto';
import { UpdateShopDto } from './dto/update-shop.dto';

@Injectable()
export class ShopsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(authorization?: string, dto?: CreateShopDto) {
    const user = await this.requireMerchant(authorization);
    const slug = await this.ensureUniqueSlug(dto?.slug ?? dto?.name ?? 'boutique');

    const shop = await this.prisma.shop.create({
      data: {
        ownerId: user.id,
        name: dto?.name ?? 'Boutique',
        slug,
        description: dto?.description,
        phone: dto?.phone,
        whatsapp: dto?.whatsapp,
        address: dto?.address,
        city: dto?.city,
        status: ShopStatus.ACTIVE,
      },
    });

    await this.audit.log({
      actorId: user.id,
      action: 'shop.create',
      entityType: 'shop',
      entityId: shop.id,
    });

    return shop;
  }

  async mine(authorization?: string) {
    const user = await this.requireMerchant(authorization);
    return this.prisma.shop.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listPublic() {
    return this.prisma.shop.findMany({
      where: { status: ShopStatus.ACTIVE },
      orderBy: { createdAt: 'desc' },
      include: { products: { where: { status: ProductStatus.ACTIVE }, take: 4 } },
    });
  }

  async getPublicBySlug(slug: string) {
    const shop = await this.prisma.shop.findFirst({
      where: { slug, status: ShopStatus.ACTIVE },
      include: {
        products: { where: { status: ProductStatus.ACTIVE }, orderBy: { createdAt: 'desc' } },
        media: true,
      },
    });

    if (!shop) {
      throw new NotFoundException('Boutique introuvable');
    }

    return {
      ...shop,
      contactUrl: shop.whatsapp
        ? `https://wa.me/${shop.whatsapp.replace(/\D/g, '')}`
        : shop.phone
          ? `tel:${shop.phone}`
          : null,
    };
  }

  async update(authorization?: string, shopId?: string, dto?: UpdateShopDto) {
    const user = await this.requireMerchant(authorization);
    const shop = await this.requireOwnShop(user.id, shopId);
    return this.prisma.shop.update({
      where: { id: shop.id },
      data: dto ? { ...dto } : {},
    });
  }

  async status(authorization?: string, shopId?: string, status?: ShopStatus) {
    const user = await this.requireAdmin(authorization);
    const shop = await this.prisma.shop.update({
      where: { id: shopId },
      data: { status: status ?? ShopStatus.ACTIVE },
    });
    await this.audit.log({
      actorId: user.id,
      action: 'shop.status',
      entityType: 'shop',
      entityId: shop.id,
      metadata: { status },
    });
    return shop;
  }

  private async requireMerchant(authorization?: string) {
    const payload = verifyAccessToken(extractBearerToken(authorization));
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Accès refusé');
    }
    const allowedRoles: UserRole[] = [UserRole.MERCHANT, UserRole.ADMIN_AWA, UserRole.AWA_TEAM];
    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }
    return user;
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

  private async requireOwnShop(ownerId: string, shopId?: string) {
    const shop = await this.prisma.shop.findFirst({ where: { id: shopId, ownerId } });
    if (!shop) {
      throw new NotFoundException('Boutique introuvable');
    }
    return shop;
  }

  private async ensureUniqueSlug(base: string) {
    const normalized = slugify(base || 'boutique');
    const existing = await this.prisma.shop.findUnique({ where: { slug: normalized } });
    if (!existing) {
      return normalized;
    }

    let counter = 2;
    while (true) {
      const candidate = `${normalized}-${counter}`;
      const duplicate = await this.prisma.shop.findUnique({ where: { slug: candidate } });
      if (!duplicate) {
        return candidate;
      }
      counter += 1;
    }
  }
}
