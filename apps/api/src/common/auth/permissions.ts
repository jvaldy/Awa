import { UserRole } from '@prisma/client';

export type ShopPermission =
  | 'shop.manage'
  | 'product.manage'
  | 'product.price'
  | 'product.stock'
  | 'product.media'
  | 'client.reply';

export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, ShopPermission[]> = {
  CLIENT: ['shop.manage'],
  MERCHANT: ['shop.manage', 'product.manage', 'product.price', 'product.stock', 'product.media', 'client.reply'],
  EMPLOYEE: ['product.manage', 'product.price', 'product.stock', 'product.media', 'client.reply'],
  ADMIN_AWA: ['shop.manage', 'product.manage', 'product.price', 'product.stock', 'product.media', 'client.reply'],
  AWA_TEAM: ['shop.manage', 'product.manage', 'product.price', 'product.stock', 'product.media', 'client.reply'],
  PARTNER: [],
};

