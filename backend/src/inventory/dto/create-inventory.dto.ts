import { Type } from 'class-transformer';
import { ValidateNested, IsString, IsNotEmpty, IsNumber, Min, IsEnum, IsOptional, IsUUID } from 'class-validator';

export class CreateInventoryMovementDetailDto {
    @IsUUID()
    @IsNotEmpty()
    productId: string;

    @IsNumber()
    @Min(0.01)
    quantity: number;
}

export class CreateInventoryDto {
    @IsString()
    @IsNotEmpty()
    @IsEnum(['IN', 'OUT', 'ADJUSTMENT'])
    type: string;

    @IsUUID()
    @IsNotEmpty()
    warehouseId: string;

    @IsString()
    @IsOptional()
    notes?: string;

    @ValidateNested({ each: true })
    @Type(() => CreateInventoryMovementDetailDto)
    details: CreateInventoryMovementDetailDto[];
}
