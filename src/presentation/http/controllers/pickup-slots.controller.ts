import { Controller, Get } from '@nestjs/common';
import { PickupSlotsService } from '../../../application/pickup-slots/pickup-slots.service';

@Controller('pickup-slots')
export class PickupSlotsController {
  constructor(private readonly slots: PickupSlotsService) {}

  @Get('available')
  available() {
    return this.slots.listAvailable();
  }
}
