import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { AdminService } from '../../../application/admin/admin.service';
import { ChangeOrderStatusDto } from '../../../application/orders/dto';

class UpdateMenuItemDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  basePrice?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class UpdateSlotDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  capacity?: number;

  @IsOptional()
  @IsBoolean()
  isClosedManually?: boolean;
}

class AdminActorDto extends ChangeOrderStatusDto {
  @IsString()
  adminId!: string;
}

@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('orders')
  orders() {
    return this.admin.listActiveOrders();
  }

  @Patch('orders/:id/status')
  status(@Param('id') id: string, @Body() input: AdminActorDto) {
    return this.admin.changeOrderStatus(id, input.status as OrderStatus, input.adminId, input.comment);
  }

  @Patch('menu/items/:id')
  menuItem(@Param('id') id: string, @Body() input: UpdateMenuItemDto) {
    return this.admin.updateMenuItem(id, input);
  }

  @Patch('pickup-slots/:id')
  slot(@Param('id') id: string, @Body() input: UpdateSlotDto) {
    return this.admin.updateSlot(id, input);
  }

  @Get('support-messages')
  support() {
    return this.admin.listSupportMessages();
  }
}
