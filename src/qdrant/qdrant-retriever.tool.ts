import { DynamicTool } from '@langchain/core/tools';
import { QdrantService } from '../qdrant/qdrant.service';

export function createQdrantRetrieverTool(
  qdrantService: QdrantService,
  category?: string,
) {
  return new DynamicTool({
    name: 'pdf_retriever',
    description:
      'Searches PDF documents to answer questions about their content',
    func: async (query: string) => {
      const docs = await qdrantService.similaritySearch(
        query,
        5,
        category,
      );

      return docs
        .map(
          (d, i) =>
            `Source ${i + 1}:\n${d.pageContent}`,
        )
        .join('\n\n');
    },
  });
}
