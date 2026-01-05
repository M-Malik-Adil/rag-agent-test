import { Controller, Get } from '@nestjs/common';
import { QdrantService } from './qdrant.service';

@Controller('qdrant')
export class QdrantController {
  constructor(private readonly qdrantService: QdrantService) {}


  @Get('')
  async getCollections() {
    return { message: 'Qdrant Cloud initialized' };
  }

  @Get('init')
  async init() {
    await this.qdrantService.createCollection();
    await this.qdrantService.addDocuments();
    return { message: 'Qdrant Cloud initialized' };
  }

  @Get('search')
  async search() {
    return this.qdrantService.search([0.15, 0.25, 0.35]);
  }
}
