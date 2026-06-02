import { BadRequestException } from '@nestjs/common';

export class BusinessError extends BadRequestException {
  readonly publicMessage: string;

  constructor(message: string) {
    super({ message });
    this.publicMessage = message;
  }
}
