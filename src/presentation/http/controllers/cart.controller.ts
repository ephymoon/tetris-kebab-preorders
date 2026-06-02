import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { AddCartItemDto } from '../../../application/carts/dto';
import { CartsService } from '../../../application/carts/carts.service';

@Controller('customers/:customerId/cart')
export class CartController {
  constructor(private readonly carts: CartsService) {}

  @Get()
  get(@Param('customerId') customerId: string) {
    return this.carts.getOrCreateActiveCart(customerId);
  }

  @Post('items')
  add(@Param('customerId') customerId: string, @Body() input: AddCartItemDto) {
    return this.carts.addItem(customerId, input);
  }

  @Delete('items/:cartItemId')
  remove(@Param('customerId') customerId: string, @Param('cartItemId') cartItemId: string) {
    return this.carts.removeItem(customerId, cartItemId);
  }
}
