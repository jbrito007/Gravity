import { Type } from 'class-transformer';
import { ValidateNested, IsString, IsNotEmpty, IsNumber, Min, IsOptional, IsUUID, IsArray, IsDateString } from 'class-validator';

export class CreatePurchaseOrderDetailDto {
    @IsUUID()
    @IsNotEmpty()
    productId: string;

    @IsNumber()
    @Min(0.01)
    quantity: number;

    @IsNumber()
    @Min(0)
    unitCost: number;
}

export class CreatePurchaseOrderDto {
    @IsUUID()
    @IsOptional()
    supplierId?: string;

    @IsUUID()
    @IsOptional()
    warehouseId?: string;

    @IsOptional()
    @IsDateString()
    expectedDate?: string;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreatePurchaseOrderDetailDto)
    details: CreatePurchaseOrderDetailDto[];
}
