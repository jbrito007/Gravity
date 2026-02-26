import { IsOptional, IsString } from 'class-validator';

export class FindReceivablesDto {
    @IsOptional()
    @IsString()
    customerId?: string;
}
