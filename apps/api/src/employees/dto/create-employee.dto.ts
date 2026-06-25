import { IsBoolean, IsEmail, IsOptional } from 'class-validator';

export class CreateEmployeeDto {
  @IsEmail()
  email!: string;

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

