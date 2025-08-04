import { NextRequest } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Project from '@/models/Project';
import { chatWithProjectStream } from '@/lib/openrouter';
import { generateDistinctId, trackServerException } from '@/lib/posthog-server';

interface ChatSSEEventData {
  content?: string;
  message?: string;
  conversationId?: number;
}

const LAST_CONVERSATION_LIMIT = 6;

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const { projectId, projectDescription, conversationHistory, userMessage } = await request.json();

    if (!projectId || !userMessage) {
      return new Response(
        JSON.stringify({ error: 'Project ID and user message are required' }),
        { 
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Find the project
    const project = await Project.findById(projectId);
    if (!project) {
      return new Response(
        JSON.stringify({ error: 'Project not found' }),
        { 
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Create a readable stream for Server-Sent Events
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        
        // Helper function to send SSE data
        const sendEvent = (type: string, data: ChatSSEEventData) => {
          const message = `data: ${JSON.stringify({ type, ...data })}\n\n`;
          controller.enqueue(encoder.encode(message));
        };

        try {
          // Limit conversation history to last 6 messages (3 exchanges)
          const limitedHistory = conversationHistory ? conversationHistory.slice(-LAST_CONVERSATION_LIMIT) : [];

          // Signal that we're starting the AI response
          sendEvent('response_start', { content: '' });

          let fullResponse = '';
          
          // Stream the AI response
          for await (const chunk of chatWithProjectStream(
            projectDescription || project.refinedDescription,
            limitedHistory,
            userMessage
          )) {
            fullResponse += chunk;
            sendEvent('response_chunk', { content: chunk });
          }

          // Update project with new conversation
          const newConversation = [
            { role: 'user' as const, content: userMessage, timestamp: new Date() },
            { role: 'assistant' as const, content: fullResponse, timestamp: new Date() }
          ];

          // Keep only the last 6 messages in the database
          const updatedConversations = [...project.conversations, ...newConversation].slice(-6);
          project.conversations = updatedConversations;
          await project.save();

          // Send final event with conversation data
          sendEvent('response_end', {
            conversationId: project.conversations.length - 1
          });

        } catch (error) {
          console.error('Error in chat:', error);
          
          // Track error to PostHog using generic function
          await trackServerException(error, {
            distinctId: generateDistinctId('anonymous'),
            apiEndpoint: '/api/chat-project',
            errorContext: 'chat_stream',
            additionalProperties: {
              projectId,
              message_length: userMessage?.length || 0,
            },
          });
          
          sendEvent('error', { message: 'Failed to process chat message' });
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });

  } catch (error) {
    console.error('Error in chat:', error);
    
    // Track error to PostHog using generic function
    await trackServerException(error, {
      distinctId: generateDistinctId('anonymous'),
      apiEndpoint: '/api/chat-project',
      errorContext: 'chat_main',
    });
    
    return new Response(
      JSON.stringify({ error: 'Failed to process chat message' }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
