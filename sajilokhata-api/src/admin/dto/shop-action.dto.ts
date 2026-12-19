import { IsIn, IsNumber, IsOptional, IsString } from 'class-validator';
import type { Shop } from '../../shops/entities/shop.entity';

export class ExtendShopDto {
    @IsNumber()
    durationDays: number;

    @IsOptional()
    @IsIn(['trial', 'pro'])
    plan?: Shop['plan'];
}

export class ToggleShopDto {
    @IsNumber()
    shopId: number;

    @IsOptional()
    @IsString()
    status?: string;
}
