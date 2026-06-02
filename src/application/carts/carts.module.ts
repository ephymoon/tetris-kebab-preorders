import { Module } from '@nestjs/common';
import { CartsService } from './carts.service';
import { MenuModule } from '../menu/menu.module';

@Module({
  imports: [MenuModule],
  providers: [CartsService],
  exports: [CartsService],
})
export class CartsModule {}
