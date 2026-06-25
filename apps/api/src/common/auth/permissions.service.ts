import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async getShopEmployeePermissions(shopId: string, userId: string) {
    return this.prisma.shopEmployee.findUnique({
      where: { shopId_userId: { shopId, userId } },
    });
  }
}

