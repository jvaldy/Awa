import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { extractBearerToken, verifyAccessToken } from '../common/auth/http-auth';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(authorization?: string, shopId?: string) {
    const user = await this.requireShopOwnerOrAdmin(authorization, shopId);
    return this.prisma.shopEmployee.findMany({
      where: { shopId },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(authorization?: string, shopId?: string, dto?: CreateEmployeeDto) {
    const user = await this.requireShopOwnerOrAdmin(authorization, shopId);
    const employeeUser = await this.prisma.user.findUnique({ where: { email: dto?.email } });

    if (!employeeUser) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    const record = await this.prisma.shopEmployee.upsert({
      where: { shopId_userId: { shopId: shopId!, userId: employeeUser.id } },
      update: {
        canManageProducts: dto?.canManageProducts ?? false,
        canUpdatePrices: dto?.canUpdatePrices ?? false,
        canUpdateStock: dto?.canUpdateStock ?? false,
        canManageMedia: dto?.canManageMedia ?? false,
        canRespondToClients: dto?.canRespondToClients ?? false,
      },
      create: {
        shopId: shopId!,
        userId: employeeUser.id,
        canManageProducts: dto?.canManageProducts ?? false,
        canUpdatePrices: dto?.canUpdatePrices ?? false,
        canUpdateStock: dto?.canUpdateStock ?? false,
        canManageMedia: dto?.canManageMedia ?? false,
        canRespondToClients: dto?.canRespondToClients ?? false,
      },
    });

    await this.prisma.user.update({
      where: { id: employeeUser.id },
      data: { role: UserRole.EMPLOYEE },
    });

    await this.audit.log({
      actorId: user.id,
      action: 'employee.assign',
      entityType: 'shop_employee',
      entityId: record.id,
    });

    return record;
  }

  async update(authorization?: string, shopId?: string, userId?: string, dto?: UpdateEmployeeDto) {
    const user = await this.requireShopOwnerOrAdmin(authorization, shopId);
    const record = await this.prisma.shopEmployee.findUnique({
      where: { shopId_userId: { shopId: shopId!, userId: userId! } },
    });

    if (!record) {
      throw new NotFoundException('Employé introuvable');
    }

    const updated = await this.prisma.shopEmployee.update({
      where: { shopId_userId: { shopId: shopId!, userId: userId! } },
      data: { ...dto },
    });

    await this.audit.log({
      actorId: user.id,
      action: 'employee.update',
      entityType: 'shop_employee',
      entityId: updated.id,
    });

    return updated;
  }

  async remove(authorization?: string, shopId?: string, userId?: string) {
    const user = await this.requireShopOwnerOrAdmin(authorization, shopId);
    const record = await this.prisma.shopEmployee.delete({
      where: { shopId_userId: { shopId: shopId!, userId: userId! } },
    });

    await this.audit.log({
      actorId: user.id,
      action: 'employee.remove',
      entityType: 'shop_employee',
      entityId: record.id,
    });

    return { success: true };
  }

  private async requireShopOwnerOrAdmin(authorization?: string, shopId?: string) {
    const payload = verifyAccessToken(extractBearerToken(authorization));
    const currentUser = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!currentUser || currentUser.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Accès refusé');
    }

    const allowedRoles: UserRole[] = [UserRole.ADMIN_AWA, UserRole.AWA_TEAM];
    if (allowedRoles.includes(currentUser.role)) {
      return currentUser;
    }

    const shop = await this.prisma.shop.findFirst({ where: { id: shopId, ownerId: currentUser.id } });
    if (!shop) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    return currentUser;
  }
}
