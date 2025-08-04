import posthog from 'posthog-js';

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

// Client-side PostHog instance
let clientPostHog: typeof posthog | null = null;
let posthogConfig: { key: string; host: string } | null = null;

// Fetch PostHog configuration from API
async function fetchPostHogConfig(): Promise<{ key: string; host: string } | null> {
  if (posthogConfig) {
    return posthogConfig;
  }

  try {
    const response = await fetch('/api/posthog-config');
    if (!response.ok) {
      console.warn('Failed to fetch PostHog configuration');
      return null;
    }
    
    posthogConfig = await response.json();
    return posthogConfig;
  } catch (error) {
    console.error('Error fetching PostHog config:', error);
    return null;
  }
}

// Initialize client-side PostHog
export async function initializeClientPostHog() {
  if (typeof window !== 'undefined' && !clientPostHog) {
    const config = await fetchPostHogConfig();
    
    if (config) {
      posthog.init(config.key, {
        api_host: config.host,
        person_profiles: 'identified_only',
        capture_pageview: false, // We'll handle this manually
        capture_pageleave: true,
      });
      clientPostHog = posthog;
    }
  }
  return clientPostHog;
}

// Get client PostHog instance
export function getClientPostHog() {
  return clientPostHog || initializeClientPostHog();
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
