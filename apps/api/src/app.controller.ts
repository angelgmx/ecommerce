import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
 getSubtotal(): { subtotal: number } {
  return { subtotal: this.appService.getSubtotal() };
}
}
