import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CheckoutDto } from '../../../application/orders/dto';
import { OrdersService } from '../../../application/orders/orders.service';

@Controller('customers/:customerId/orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@Param('customerId') customerId: string) {
    return this.orders.listCustomerOrders(customerId);
  }

  @Post('checkout')
  checkout(@Param('customerId') customerId: string, @Body() input: CheckoutDto) {
    return this.orders.checkout(customerId, input);
  }
}
