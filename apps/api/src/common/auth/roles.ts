import { UserRole } from '@prisma/client';

export { UserRole };

export const ROLE_ORDER: UserRole[] = [
  UserRole.CLIENT,
  UserRole.EMPLOYEE,
  UserRole.MERCHANT,
  UserRole.AWA_TEAM,
  UserRole.ADMIN_AWA,
  UserRole.PARTNER,
];

