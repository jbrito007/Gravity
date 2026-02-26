import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCashMovementDto {
    @IsEnum(['IN', 'OUT'])
    @IsNotEmpty()
    type: string;

    @IsNumber()
    @Min(0.01)
    @Type(() => Number)
    amount: number;

    @IsString()
    @IsNotEmpty()
    reason: string;
}

export class OpenCashSessionDto {
    @IsNumber()
    @Min(0)
    @Type(() => Number)
    startingAmount: number;
}

export class CloseCashSessionDto {
    @IsNumber()
    @Min(0)
    @Type(() => Number)
    closingAmount: number;

    @IsOptional()
    @IsString()
    sessionId?: string;
}
