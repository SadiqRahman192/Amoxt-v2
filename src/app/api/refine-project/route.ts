import { NextRequest } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Project from '@/models/Project';
import { refineProjectDescriptionStream } from '@/lib/openrouter';
import { extractUserTrackingData, getGeolocationFromIP } from '@/lib/userTracking';
import { NETWORK } from '@/lib/constants';
import { generateDistinctId, trackServerException } from '@/lib/posthog-server';

interface SSEEventData {
  content?: string;
  message?: string;
  projectId?: string;
  refinedDescription?: string;
  sessionData?: {
    projectId: string;
    trackingData: Record<string, unknown>;
  };
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const { challenge } = await request.json();

    if (!challenge || typeof challenge !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Challenge is required and must be a string' }),
        { 
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Extract user tracking data
    const trackingData = extractUserTrackingData(request);
    
    // Get enhanced geolocation if not available from headers
    let geolocation = trackingData.geolocation;
    if (!geolocation && trackingData.ipAddress !== NETWORK.LOCALHOST_IP) {
      geolocation = await getGeolocationFromIP(trackingData.ipAddress);
    }

    // Create a readable stream for Server-Sent Events
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        
        // Helper function to send SSE data
        const sendEvent = (type: string, data: SSEEventData) => {
          const message = `data: ${JSON.stringify({ type, ...data })}\n\n`;
          controller.enqueue(encoder.encode(message));
        };

        try {
          // Signal that we're starting the AI response
          sendEvent('response_start', { content: '' });

          let fullResponse = '';
          
          // Stream the AI response
          for await (const chunk of refineProjectDescriptionStream(challenge)) {
            fullResponse += chunk;
            sendEvent('response_chunk', { content: chunk });
          }

          // Extract markdown content from AI response
          const mdMatch = fullResponse.match(/<md>([\s\S]*?)<\/md>/);
          const extractedMarkdown = mdMatch ? mdMatch[1].trim() : fullResponse;

          // Create a new project document
          const project = new Project({
            userId: null, // Will be set when user provides details
            originalChallenge: challenge,
            refinedDescription: extractedMarkdown,
            conversations: [],
            attachments: [],
            costPrediction: {
              estimatedHours: 0,
              hourlyRate: 0,
              totalCost: 0,
              businessDays: 0,
              deliveryDate: new Date(),
              predictedAt: new Date(),
            },
            status: 'draft',
          });

          await project.save();

          // Store tracking data temporarily (will be associated with user later)
          const sessionData = {
            projectId: project._id.toString(),
            trackingData: {
              ...trackingData,
              geolocation,
            },
          };

          // Send final event with project data
          sendEvent('response_end', {
            projectId: project._id.toString(),
            refinedDescription: fullResponse,
            sessionData
          });

        } catch (error) {
          console.error('Error refining project:', error);
          
          // Track error to PostHog using generic function
          await trackServerException(error, {
            distinctId: generateDistinctId('anonymous'),
            apiEndpoint: '/api/refine-project',
            errorContext: 'project_refinement_stream',
            additionalProperties: {
              challenge_length: challenge?.length || 0,
            },
          });
          
          sendEvent('error', { message: 'Failed to refine project description' });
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
    console.error('Error refining project:', error);
    
    // Track error to PostHog using generic function
    await trackServerException(error, {
      distinctId: generateDistinctId('anonymous'),
      apiEndpoint: '/api/refine-project',
      errorContext: 'project_refinement_main',
    });
    
    return new Response(
      JSON.stringify({ error: 'Failed to refine project description' }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
