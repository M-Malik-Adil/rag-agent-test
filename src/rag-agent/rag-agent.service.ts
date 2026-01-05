import { Injectable } from '@nestjs/common';
import { createAgent } from 'langchain';
import { ChatOpenAI } from '@langchain/openai';
import { QdrantService } from '../qdrant/qdrant.service';
import { createQdrantRetrieverTool } from '../qdrant/qdrant-retriever.tool';

@Injectable()
export class RagAgentService {
  private agent: any = null;
  private currentCategory: string | undefined = undefined;

  constructor(private readonly qdrantService: QdrantService) {}

  private async getAgent(category?: string) {
    // Create a new agent if category changes or agent doesn't exist
    if (!this.agent || this.currentCategory !== category) {
      // Create the retriever tool
      const retrieverTool = createQdrantRetrieverTool(
        this.qdrantService,
        category,
      );

      // Initialize the LLM explicitly to avoid dynamic import issues
      const llm = new ChatOpenAI({
        modelName: 'gpt-4o-mini',
        temperature: 0,
        apiKey: process.env.OPENAI_API_KEY,
      });

      // Create the agent with a system prompt
      const systemPrompt = `You are a helpful assistant that answers questions based on retrieved documents.
When you need information to answer a question, use the pdf_retriever tool to search for relevant documents.
Always provide accurate answers based on the retrieved information.
If the retrieved information doesn't contain the answer, say so clearly.`;

      this.agent = createAgent({
        model: llm,
        tools: [retrieverTool],
        systemPrompt: systemPrompt,
      });

      this.currentCategory = category;
    }

    return this.agent;
  }

  async ask(
    question: string,
    category?: string,
  ): Promise<{ answer: string; messages?: any[] }> {
    try {
      // Get or create agent
      const agent = await this.getAgent(category);

      // Execute the agent
      const result = await agent.invoke({
        messages: [{ role: 'human', content: question }],
      });

      // Extract the final answer from messages
      const lastMessage = result.messages[result.messages.length - 1];
      const answer =
        typeof lastMessage.content === 'string'
          ? lastMessage.content
          : JSON.stringify(lastMessage.content);

      return {
        answer,
        messages: result.messages,
      };
    } catch (error) {
      console.error('Error in RAG agent query:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`RAG agent query failed: ${errorMessage}`);
    }
  }

  async resetAgent(): Promise<void> {
    this.agent = null;
    this.currentCategory = undefined;
  }
}

