import {
    Controller,
    Post,
    UploadedFile,
    UseInterceptors,
    Body,
    Get,
    Query,
  } from '@nestjs/common';
  import { FileInterceptor } from '@nestjs/platform-express';
  import { DocumentsService } from './documents.service';
  import { RagAgentService } from '../rag-agent/rag-agent.service';
  @Controller('documents')
  export class DocumentsController {
    constructor(private readonly documentsService: DocumentsService,
       private readonly ragAgentService: RagAgentService) {}
    
    @Get('search')
    async search(
      @Query('q') query: string,
      @Query('category') category?: string,
    ) {
      return this.documentsService.search(query, category);
    }


    @Post('ask-agent')
async askAgent(
  @Body('question') question: string,
  @Body('category') category?: string,
) {
  console.log('======== question', question);
  return this.ragAgentService.ask(question, category);
}
    
    @Post('upload')
    @UseInterceptors(FileInterceptor('file'))
    async uploadPdf(
      @UploadedFile() file: Express.Multer.File,
      @Body('category') category?: string,
    ) {
      return this.documentsService.processPdf(
        file.buffer,
        file.originalname,
        category,
      );
    }

  }
  