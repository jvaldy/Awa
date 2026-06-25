import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateEmployeeDto {
  @IsOptional()
  @IsBoolean()
  canManageProducts?: boolean;

  @IsOptional()
  @IsBoolean()
  canUpdatePrices?: boolean;

  @IsOptional()
  @IsBoolean()
  canUpdateStock?: boolean;

  @IsOptional()
  @IsBoolean()
  canManageMedia?: boolean;

  @IsOptional()
  @IsBoolean()
  canRespondToClients?: boolean;
}

