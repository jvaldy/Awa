import { IsOptional, IsString, IsUrl } from 'class-validator';

export class UploadMediaDto {
  @IsUrl()
  sourceUrl!: string;

  @IsOptional()
  @IsString()
  altText?: string;

  @IsOptional()
  @IsString()
  shopId?: string;

  @IsOptional()
  @IsString()
  productId?: string;
}

