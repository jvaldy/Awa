import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ShopStatus, UserRole, UserStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { extractBearerToken, verifyAccessToken } from '../common/auth/http-auth';
import { slugify } from '../common/utils/slugify';
import { PrismaService } from '../prisma/prisma.service';
import { OnboardDto } from './dto/onboard.dto';

@Injectable()
export class MerchantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async onboard(authorization?: string, dto?: OnboardDto) {
    const payload = verifyAccessToken(extractBearerToken(authorization));
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });

    if (!user) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Compte inactif');
    }

    const shopSlug = await this.ensureUniqueShopSlug(dto?.shopSlug ?? dto?.shopName ?? 'boutique');

    const result = await this.prisma.$transaction(async (transaction) => {
      const updatedUser = await transaction.user.update({
        where: { id: user.id },
        data: { role: UserRole.MERCHANT },
      });

      const merchantProfile = await transaction.merchantProfile.upsert({
        where: { userId: user.id },
        update: {
          displayName: dto?.displayName ?? user.email,
          bio: dto?.bio,
          logoUrl: dto?.logoUrl,
        },
        create: {
          userId: user.id,
          displayName: dto?.displayName ?? user.email,
          bio: dto?.bio,
          logoUrl: dto?.logoUrl,
        },
      });

      const shop = await transaction.shop.create({
        data: {
          ownerId: user.id,
          name: dto?.shopName ?? 'Boutique',
          slug: shopSlug,
          description: dto?.description,
          phone: dto?.phone,
          whatsapp: dto?.whatsapp,
          address: dto?.address,
          city: dto?.city,
          status: ShopStatus.ACTIVE,
        },
      });

      return { updatedUser, merchantProfile, shop };
    });

    await this.audit.log({
      actorId: user.id,
      action: 'merchant.onboard',
      entityType: 'merchant_profile',
      entityId: result.merchantProfile.id,
    });

    return result;
  }

  private async ensureUniqueShopSlug(base: string) {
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
