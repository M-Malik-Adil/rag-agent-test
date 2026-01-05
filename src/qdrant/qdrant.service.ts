import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QdrantClient } from '@qdrant/js-client-rest';
import { EmbeddingsService } from 'src/embeddings/embeddings.service';
import { QdrantVectorStore } from "@langchain/qdrant"
import { OpenAIEmbeddings } from '@langchain/openai';
import { Document } from '@langchain/core/documents';

@Injectable()
export class QdrantService implements OnModuleInit {
  private client: QdrantClient;
  private vectorStore: QdrantVectorStore;
  private embeddings: OpenAIEmbeddings;
  constructor(
    private readonly configService: ConfigService,
    private readonly embeddingsService: EmbeddingsService,
  ) {}

  onModuleInit() {
    this.client = new QdrantClient({
      url: this.configService.get<string>('QDRANT_URL'),
      apiKey: this.configService.get<string>('QDRANT_API_KEY'),
    });
    this.embeddings = new OpenAIEmbeddings({
      apiKey: process.env.OPENAI_API_KEY!,
    });
   
  }

  
  getClient() {
    return this.client;
  }

  private async getVectorStore() {
    if (!this.vectorStore) {
      this.vectorStore = await QdrantVectorStore.fromExistingCollection(
        this.embeddings,
        {
          client: this.client,
          collectionName: 'documents',
        },
      );
    }
    
    return this.vectorStore;
  }

  async similaritySearch(
    query: string,
    k = 5,
    filter?: any,
  ) {
    const store = await this.getVectorStore();
    console.log('======== store', JSON.stringify(filter));
    return store.similaritySearch(query, k);
  }

  
  async getCollections() {
    return this.client.getCollections();
  }

  async createCollection(collectionName: string = 'documents') {
    return this.client.createCollection(collectionName, {
      vectors: {
        size: 1536,
        distance: 'Cosine',
      },
    });
  }

  async collectionExists(collectionName: string): Promise<boolean> {
    try {
      await this.client.getCollection(collectionName);
      return true;
    } catch (error: any) {
      if (error?.status === 404) {
        return false;
      }
      throw error;
    }
  }

  async ensureCollectionExists(collectionName: string = 'documents'): Promise<void> {
    const exists = await this.collectionExists(collectionName);
    if (!exists) {
      await this.createCollection(collectionName);
      await this.createPayloadIndexes(collectionName);
    }
  }

  async addDocuments() {
    return this.client.upsert('documents', {
      points: [
        {
          id: 1,
          vector: [0.1, 0.2, 0.3],
          payload: {
            title: 'NestJS tutorial',
            category: 'backend',
          },
        },
        {
          id: 2,
          vector: [0.15, 0.25, 0.35],
          payload: {
            title: 'Node.js guide',
            category: 'backend',
          },
        },
        {
          id: 3,
          vector: [0.9, 0.1, 0.2],
          payload: {
            title: 'Python basics',
            category: 'programming',
          },
        },
      ],
    });
  }


  
  async search(vector: number[]) {
    return this.client.search('documents', {
      vector,
      limit: 3,
    });
  }

  async upsertChunks(points: Array<{ id: string | number; vector: number[]; payload: Record<string, any> }>) {
    return this.client.upsert('documents', {
      points,
    });
  }

  async addDocumentsLC(docs: {
    id: string;
    text: string;
    payload: any;
  }[], collectionName: string = 'documents') {
    const store = await this.getVectorStore();
  
    const documents = docs.map(
      d =>
        new Document({
          pageContent: d.text,
          metadata: d.payload,
        }),
    );
    await this.ensureCollectionExists(collectionName);
    await store.addDocuments(documents);
  }

  async createPayloadIndexes(collectionName: string = 'documents') {
    await this.client.createPayloadIndex(collectionName, {
      field_name: 'category',
      field_schema: 'keyword',
    });
  
    // Optional but recommended
    await this.client.createPayloadIndex(collectionName, {
      field_name: 'source',
      field_schema: 'keyword',
    });
  }
}
