import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

import { QdrantService } from '../qdrant/qdrant.service';

@Injectable()
export class DocumentsService {
  constructor(private readonly qdrantService: QdrantService) {}

  async processPdf(
    pdfBuffer: Buffer,
    filename: string,
    category?: string,
  ) {
    // 1️⃣ Extract text
    try {
      const pdfParse = require('pdf-parse');
      const pdfData = await pdfParse(pdfBuffer);
      const rawText = pdfData.text;

      if (!rawText || rawText.length < 50) {
        throw new Error('PDF contains no readable text');
      }

      // 2️⃣ Split into chunks
      const chunks = this.chunkText(rawText);

      // 3️⃣ Prepare records
      const documents = chunks.map(chunk => ({
        id: randomUUID(),
        text: chunk,
        payload: {
          source: filename,
          category,
          type: 'pdf',
        },
      }));

      // 4️⃣ Embed & store
      await this.qdrantService.addDocumentsLC(documents, 'documents');

      return {
        message: 'PDF processed successfully',
        chunks: documents.length,
      };
    } catch (error) {
      console.error('Error processing PDF:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Error processing PDF: ${errorMessage}`);
    }
  }

  async search(query: string, category?: string) {
    if (!query) {
      throw new Error('Query is required');
    }

    const filter = category
      ? {
          must: [{ key: 'category', match: { value: category } }],
        }
      : undefined;

    const results = await this.qdrantService.similaritySearch(
      query,
      5,
      filter,
    );

    return results.map(r => ({
      text: r.pageContent,
      metadata: r.metadata,
    }));
  }

  private chunkText(
    text: string,
    chunkSize = 1000,
    overlap = 200,
  ): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      const end = start + chunkSize;
      chunks.push(text.slice(start, end));
      start += chunkSize - overlap;
    }

    return chunks;
  }


  
}
