import { Type } from 'class-transformer';
import { ValidateNested, IsString, IsNotEmpty, IsNumber, Min, IsOptional, IsUUID, IsArray, IsEnum } from 'class-validator';

export class CreatePurchaseDetailDto {
    @IsUUID()
    @IsNotEmpty()
    productId: string;

    @IsNumber()
    @Min(0.01)
    @Type(() => Number)
    quantity: number;

    @IsNumber()
    @Min(0)
    @Type(() => Number)
    unitCost: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    @Type(() => Number)
    taxRate?: number;
}

export class CreatePurchaseDto {
    @IsUUID()
    @IsOptional() // Optional if generic purchase
    supplierId?: string;

    @IsUUID()
    @IsOptional()
    warehouseId?: string;

    @IsString()
    @IsOptional()
    invoiceNumber?: string;

    @IsUUID()
    @IsOptional()
    purchaseOrderId?: string;

    @IsEnum(['DRAFT', 'CONFIRMED'])
    @IsOptional()
    status?: string; // Default CONFIRMED for simplicity?

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreatePurchaseDetailDto)
    details: CreatePurchaseDetailDto[];
}
