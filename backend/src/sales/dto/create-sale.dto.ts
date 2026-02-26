import { Type } from 'class-transformer';
import { ValidateNested, IsString, IsNotEmpty, IsNumber, Min, IsEnum, IsOptional, IsUUID, IsArray } from 'class-validator';

export class CreateSaleDetailDto {
    @IsUUID()
    @IsNotEmpty()
    productId: string;

    @IsNumber()
    @Min(0.01)
    quantity: number;

    @IsNumber()
    @Min(0)
    unitPrice: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    subtotal?: number; // Can be calculated
}

export class CreatePaymentDto {
    @IsEnum(['CASH', 'CARD', 'TRANSFER', 'CHECK', 'CREDIT'])
    method: string;

    @IsNumber()
    @Min(0.01)
    amount: number;

    @IsString()
    @IsOptional()
    reference?: string;
}

export class CreateSaleDto {
    @IsUUID()
    @IsOptional()
    customerId?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateSaleDetailDto)
    details: CreateSaleDetailDto[];

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreatePaymentDto)
    payments: CreatePaymentDto[];
}
