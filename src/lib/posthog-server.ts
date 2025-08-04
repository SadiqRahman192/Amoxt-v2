import { PostHog } from 'posthog-node';

// Server-side PostHog client
let posthogServerClient: PostHog | null = null;

export function getPostHogServerClient(): PostHog | null {
  if (!process.env.POSTHOG_KEY) {
    console.warn('PostHog API key not found in environment variables');
    return null;
  }

  if (!posthogServerClient) {
    posthogServerClient = new PostHog(
      process.env.POSTHOG_KEY,
      {
        host: process.env.POSTHOG_HOST || 'https://us.i.posthog.com',
        flushAt: 1, // Send events immediately in development
        flushInterval: 0, // Don't batch events
      }
    );
  }

  return posthogServerClient;
}

// Server-side event tracking utility
export async function trackServerEvent(
  distinctId: string,
  event: string,
  properties?: Record<string, unknown>
) {
  const client = getPostHogServerClient();
  if (!client) {
    console.warn('PostHog server client not available');
    return;
  }

  try {
    client.capture({
      distinctId,
      event,
      properties: {
        ...properties,
        $timestamp: new Date().toISOString(),
        source: 'server',
      },
    });
    
    // Ensure events are sent immediately
    await client.flush();
  } catch (error) {
    console.error('Error tracking server event:', error);
  }
}

// Server-side user identification utility
export async function identifyServerUser(
  distinctId: string,
  properties: Record<string, unknown>
) {
  const client = getPostHogServerClient();
  if (!client) {
    console.warn('PostHog server client not available');
    return;
  }

  try {
    client.identify({
      distinctId,
      properties: {
        ...properties,
        $timestamp: new Date().toISOString(),
      },
    });
    
    // Ensure identification is sent immediately
    await client.flush();
  } catch (error) {
    console.error('Error identifying server user:', error);
  }
}

// Generic exception tracking utility
export async function trackServerException(
  error: unknown,
  context: {
    distinctId?: string;
    apiEndpoint?: string;
    errorContext?: string;
    additionalProperties?: Record<string, unknown>;
  }
) {
  const client = getPostHogServerClient();
  if (!client) {
    console.warn('PostHog server client not available for exception tracking');
    return;
  }

  try {
    const distinctId = context.distinctId || 'anonymous';
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorType = error instanceof Error ? error.constructor.name : 'UnknownError';
    const errorStack = error instanceof Error ? error.stack : undefined;

    client.captureException({
      distinctId,
      event: '$exception',
      properties: {
        $exception_message: errorMessage,
        $exception_type: errorType,
        $exception_stack: errorStack,
        api_endpoint: context.apiEndpoint,
        error_context: context.errorContext,
        timestamp: new Date().toISOString(),
        source: 'server',
        ...context.additionalProperties,
      },
    });
    
    // Ensure exception is sent immediately
    await client.flush();
  } catch (trackingError) {
    console.error('Error tracking exception to PostHog:', trackingError);
  }
}

// Re-export utilities from client for consistency
export { generateDistinctId, formatUserProperties } from './posthog-client';
