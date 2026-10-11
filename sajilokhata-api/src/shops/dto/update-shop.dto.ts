import { IsOptional, IsString } from 'class-validator';

export class UpdateShopDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  ddaRegNo?: string;

  @IsString()
  @IsOptional()
  pharmacistName?: string;

  @IsString()
  @IsOptional()
  pharmacistRegNo?: string;

  @IsString()
  @IsOptional()
  panNo?: string;

  @IsString()
  @IsOptional()
  receiptWidth?: string;
}
