import { PostHog } from 'posthog-node';

// PostHog Event Names - Using enum for type safety and consistency
export const POSTHOG_EVENTS = {
  // Landing Page Events
  PAGE_VIEWED: 'page_viewed',
  CHALLENGE_SUBMITTED: 'challenge_submitted',
  EXAMPLE_CLICKED: 'example_clicked',
  
  // Project Editor Events
  PROJECT_EDITOR_LOADED: 'project_editor_loaded',
  AI_CHAT_MESSAGE_SENT: 'ai_chat_message_sent',
  FILE_UPLOADED: 'file_uploaded',
  PROJECT_REFINED: 'project_refined',
  PROCEED_TO_QUOTE_CLICKED: 'proceed_to_quote_clicked',
  
  // Project Quote Events
  USER_INFO_SUBMITTED: 'user_info_submitted',
  COST_ESTIMATE_GENERATED: 'cost_estimate_generated',
  PAYMENT_INITIATED: 'payment_initiated',
  DISCOUNT_TIMER_VIEWED: 'discount_timer_viewed',
  
  // Payment Success Events
  PAYMENT_COMPLETED: 'payment_completed',
  PROJECT_CREATED: 'project_created',
} as const;

// PostHog User Properties
export const POSTHOG_USER_PROPERTIES = {
  EMAIL: 'email',
  FIRST_NAME: 'firstName',
  LAST_NAME: 'lastName',
  PHONE: 'phone',
  COMPANY: 'company',
  JOB_TITLE: 'jobTitle',
  LINKEDIN_PROFILE: 'linkedinProfile',
  GEOLOCATION: 'geolocation',
  IP_ADDRESS: 'ipAddress',
  BROWSER_INFO: 'browserInfo',
} as const;

// PostHog Feature Flags
export const POSTHOG_FEATURE_FLAGS = {
  DISCOUNT_RATE_EXPERIMENT: 'discount_rate_experiment',
  AI_CHAT_ENABLED: 'ai_chat_enabled',
  FILE_UPLOAD_ENABLED: 'file_upload_enabled',
  PROGRESSIVE_FORM_ENABLED: 'progressive_form_enabled',
} as const;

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

// Utility to generate consistent distinct ID from email
export function generateDistinctId(email: string): string {
  return email.toLowerCase().trim();
}

// Utility to clean and format user properties
export function formatUserProperties(userInfo: Record<string, unknown>, trackingData?: Record<string, unknown>) {
  return {
    [POSTHOG_USER_PROPERTIES.EMAIL]: userInfo.email,
    [POSTHOG_USER_PROPERTIES.FIRST_NAME]: userInfo.firstName,
    [POSTHOG_USER_PROPERTIES.LAST_NAME]: userInfo.lastName,
    [POSTHOG_USER_PROPERTIES.PHONE]: userInfo.phone,
    [POSTHOG_USER_PROPERTIES.COMPANY]: userInfo.company,
    [POSTHOG_USER_PROPERTIES.JOB_TITLE]: userInfo.jobTitle,
    [POSTHOG_USER_PROPERTIES.LINKEDIN_PROFILE]: userInfo.linkedinProfile || undefined,
    ...(trackingData && {
      [POSTHOG_USER_PROPERTIES.GEOLOCATION]: trackingData.geolocation,
      [POSTHOG_USER_PROPERTIES.IP_ADDRESS]: trackingData.ipAddress,
      [POSTHOG_USER_PROPERTIES.BROWSER_INFO]: trackingData.browserInfo,
    }),
  };
}
