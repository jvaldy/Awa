import { Injectable, BadRequestException } from '@nestjs/common';
import { MediaStorage, UserRole, UserStatus } from '@prisma/client';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { mkdir, writeFile } from 'fs/promises';
import { basename, extname } from 'path';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { extractBearerToken, verifyAccessToken } from '../common/auth/http-auth';
import { UploadMediaDto } from './dto/upload-media.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async upload(authorization?: string, dto?: UploadMediaDto) {
    const currentUser = await this.requireWriteAccess(authorization, dto?.shopId);
    if (!dto?.sourceUrl) {
      throw new BadRequestException('sourceUrl requis');
    }

    const response = await fetch(dto.sourceUrl);
    if (!response.ok) {
      throw new BadRequestException('Impossible de télécharger le média');
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const mimeType = response.headers.get('content-type') ?? 'application/octet-stream';
    const originalName = basename(new URL(dto.sourceUrl).pathname) || 'media';
    const extension = extname(originalName) || this.mimeToExtension(mimeType);
    const key = `media/${Date.now()}-${randomUUID()}${extension}`;

    const storageDriver = process.env.MEDIA_STORAGE_DRIVER ?? 'local';
    let publicUrl = '';

    if (storageDriver === 'r2') {
      publicUrl = await this.uploadToR2(key, buffer, mimeType);
    } else {
      publicUrl = await this.uploadLocally(key, buffer);
    }

    const media = await this.prisma.mediaAsset.create({
      data: {
        storage: storageDriver === 'r2' ? MediaStorage.R2 : MediaStorage.LOCAL,
        url: publicUrl,
        key,
        mimeType,
        sizeBytes: buffer.length,
        altText: dto?.altText,
        shopId: dto?.shopId,
        productId: dto?.productId,
      },
    });

    await this.audit.log({
      actorId: currentUser.id,
      action: 'media.upload',
      entityType: 'media_asset',
      entityId: media.id,
    });

    return media;
  }

  private async uploadLocally(key: string, buffer: Buffer) {
    const baseDir = process.env.LOCAL_MEDIA_PATH ?? '/app/uploads';
    const filePath = `${baseDir}/${key}`;
    await mkdir(`${baseDir}/media`, { recursive: true });
    await writeFile(filePath, buffer);
    const publicBase = process.env.MEDIA_PUBLIC_URL ?? 'http://localhost:8080/uploads';
    return `${publicBase}/${key}`;
  }

  private async uploadToR2(key: string, buffer: Buffer, mimeType: string) {
    const bucket = process.env.R2_BUCKET;
    const endpoint = process.env.R2_ENDPOINT;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const region = process.env.R2_REGION ?? 'auto';

    if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) {
      throw new BadRequestException('Configuration R2 incomplète');
    }

    const client = new S3Client({
      region,
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    });

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      }),
    );

    const publicBase = process.env.MEDIA_PUBLIC_URL;
    if (!publicBase) {
      throw new BadRequestException('MEDIA_PUBLIC_URL manquant');
    }

    return `${publicBase}/${key}`;
  }

  private async requireWriteAccess(authorization?: string, shopId?: string) {
    const payload = verifyAccessToken(extractBearerToken(authorization));
    const currentUser = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!currentUser || currentUser.status !== UserStatus.ACTIVE) {
      throw new BadRequestException('Accès refusé');
    }

    const allowedRoles: UserRole[] = [UserRole.ADMIN_AWA, UserRole.AWA_TEAM];
    if (allowedRoles.includes(currentUser.role)) {
      return currentUser;
    }

    const shop = await this.prisma.shop.findFirst({ where: { id: shopId, ownerId: currentUser.id } });
    if (!shop) {
      throw new BadRequestException('Rôle insuffisant');
    }

    return currentUser;
  }

  private mimeToExtension(mimeType: string) {
    if (mimeType.includes('png')) return '.png';
    if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return '.jpg';
    if (mimeType.includes('webp')) return '.webp';
    if (mimeType.includes('gif')) return '.gif';
    return '.bin';
  }
}
