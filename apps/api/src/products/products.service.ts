import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ProductStatus, UserRole, UserStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { extractBearerToken, verifyAccessToken } from '../common/auth/http-auth';
import { slugify } from '../common/utils/slugify';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listPublic(query?: string, city?: string, categoryId?: string) {
    return this.prisma.product.findMany({
      where: {
        status: ProductStatus.ACTIVE,
        ...(categoryId ? { categoryId } : {}),
        ...(query
          ? {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { description: { contains: query, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(city ? { shop: { is: { city: { equals: city, mode: 'insensitive' } } } } : {}),
      },
      include: { shop: true, category: true, media: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPublicByShopAndSlug(shopSlug: string, slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, status: ProductStatus.ACTIVE, shop: { is: { slug: shopSlug, status: ProductStatus.ACTIVE } } },
      include: { shop: true, category: true, media: true },
    });

    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    return product;
  }

  async listByShop(authorization?: string, shopId?: string) {
    const user = await this.requireMerchant(authorization);
    await this.requireShopAccess(user.id, shopId);
    return this.prisma.product.findMany({
      where: { shopId },
      include: { category: true, media: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(authorization?: string, shopId?: string, dto?: CreateProductDto) {
    const user = await this.requireMerchant(authorization);
    await this.requireShopAccess(user.id, shopId);
    const slug = await this.ensureUniqueProductSlug(shopId!, dto?.slug ?? dto?.name ?? 'produit');

    const product = await this.prisma.product.create({
      data: {
        shopId: shopId!,
        creatorId: user.id,
        name: dto?.name ?? 'Produit',
        slug,
        description: dto?.description,
        price: dto?.price ?? 0,
        stock: dto?.stock ?? 0,
        isAvailable: dto?.isAvailable ?? true,
        categoryId: dto?.categoryId,
        status: ProductStatus.ACTIVE,
      },
    });

    await this.audit.log({
      actorId: user.id,
      action: 'product.create',
      entityType: 'product',
      entityId: product.id,
    });

    return product;
  }

  async update(authorization?: string, productId?: string, dto?: UpdateProductDto) {
    const user = await this.requireMerchant(authorization);
    const product = await this.requireOwnProduct(user.id, productId);
    return this.prisma.product.update({
      where: { id: product.id },
      data: {
        ...dto,
        ...(dto?.slug || dto?.name
          ? { slug: await this.ensureUniqueProductSlug(product.shopId, dto?.slug ?? dto?.name ?? product.slug, product.id) }
          : {}),
      },
    });
  }

  async remove(authorization?: string, productId?: string) {
    const user = await this.requireMerchant(authorization);
    const product = await this.requireOwnProduct(user.id, productId);
    return this.prisma.product.update({
      where: { id: product.id },
      data: { status: ProductStatus.ARCHIVED },
    });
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

  private async requireShopAccess(userId: string, shopId?: string) {
    const shop = await this.prisma.shop.findFirst({ where: { id: shopId, ownerId: userId } });
    if (!shop) {
      throw new NotFoundException('Boutique introuvable');
    }
    return shop;
  }

  private async requireOwnProduct(userId: string, productId?: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, shop: { is: { ownerId: userId } } },
    });
    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }
    return product;
  }

  private async ensureUniqueProductSlug(shopId: string, base: string, ignoreId?: string) {
    const normalized = slugify(base || 'produit');
    const existing = await this.prisma.product.findFirst({
      where: { shopId, slug: normalized, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
    });
    if (!existing) {
      return normalized;
    }

    let counter = 2;
    while (true) {
      const candidate = `${normalized}-${counter}`;
      const duplicate = await this.prisma.product.findFirst({
        where: { shopId, slug: candidate, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
      });
      if (!duplicate) {
        return candidate;
      }
      counter += 1;
    }
  }
}
