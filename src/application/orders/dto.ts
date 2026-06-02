import { IsOptional, IsString } from 'class-validator';

export class CheckoutDto {
  @IsString()
  slotId!: string;

  @IsOptional()
  @IsString()
  comment?: string;
}

export class ChangeOrderStatusDto {
  @IsString()
  status!: string;

  @IsOptional()
  @IsString()
  comment?: string;
}
