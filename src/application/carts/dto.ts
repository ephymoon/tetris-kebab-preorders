import { IsArray, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class AddCartItemDto {
  @IsString()
  menuItemId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsArray()
  @IsString({ each: true })
  modifierIds: string[] = [];

  @IsOptional()
  @IsString()
  comment?: string;
}
