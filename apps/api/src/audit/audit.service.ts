import { Injectable } from '@nestjs/common';
import { AuditLevel } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    actorId?: string;
    action: string;
    entityType?: string;
    entityId?: string;
    level?: AuditLevel;
    metadata?: Record<string, unknown>;
  }) {
    await this.prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        level: params.level ?? AuditLevel.INFO,
        metadata: (params.metadata ?? undefined) as never,
      },
    });
  }
}
