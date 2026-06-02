import { Controller, Get, Param } from '@nestjs/common';
import { MenuService } from '../../../application/menu/menu.service';

@Controller('menu')
export class MenuController {
  constructor(private readonly menu: MenuService) {}

  @Get()
  list() {
    return this.menu.getPublicMenu();
  }

  @Get('items/:id')
  item(@Param('id') id: string) {
    return this.menu.getItem(id);
  }
}
