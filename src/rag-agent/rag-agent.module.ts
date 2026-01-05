import { Module } from '@nestjs/common';
import { RagAgentService } from './rag-agent.service';
import { QdrantModule } from '../qdrant/qdrant.module';

@Module({
  imports: [QdrantModule],
  providers: [RagAgentService],
  exports: [RagAgentService],
})
export class RagAgentModule {}

