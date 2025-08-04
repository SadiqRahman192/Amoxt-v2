'use client';

import { useEffect, createContext, useContext, useCallback, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import posthog from 'posthog-js';
import { POSTHOG_EVENTS, initializeClientPostHog } from '@/lib/posthog-client';

// PostHog Context
const PostHogContext = createContext<typeof posthog | null>(null);

export function usePostHog() {
  return useContext(PostHogContext);
}

interface PostHogProviderProps {
  children: React.ReactNode;
}

export function PostHogProvider({ children }: PostHogProviderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPostHogInitialized, setIsPostHogInitialized] = useState(false);

  useEffect(() => {
    // Initialize PostHog only on client side
    if (typeof window !== 'undefined') {
      initializeClientPostHog().then((client) => {
        if (client) {
          // Enable debug mode in development
          if (process.env.NODE_ENV === 'development') {
            client.debug();
          }
          setIsPostHogInitialized(true);
        }
      }).catch((error) => {
        console.error('Failed to initialize PostHog:', error);
      });
    }
  }, []);

  useEffect(() => {
    // Track page views manually for better control, but only after PostHog is initialized
    if (typeof window !== 'undefined' && isPostHogInitialized && posthog.__loaded) {
      const url = pathname + (searchParams.toString() ? `?${searchParams.toString()}` : '');
      
      posthog.capture(POSTHOG_EVENTS.PAGE_VIEWED, {
        $current_url: url,
        pathname,
        search_params: searchParams.toString(),
      });
    }
  }, [pathname, searchParams, isPostHogInitialized]);

  return (
    <PostHogContext.Provider value={posthog}>
      {children}
    </PostHogContext.Provider>
  );
}

// Custom hook for tracking events with consistent patterns
export function usePostHogTracking() {
  const posthog = usePostHog();

  const trackEvent = useCallback(
    (event: string, properties?: Record<string, unknown>) => {
      if (posthog && typeof window !== 'undefined') {
        posthog.capture(event, {
          ...properties,
          timestamp: new Date().toISOString(),
          source: 'client',
        });
      }
    },
    [posthog]
  );

  const identifyUser = useCallback(
    (distinctId: string, properties?: Record<string, unknown>) => {
      if (posthog && typeof window !== 'undefined') {
        posthog.identify(distinctId, properties);
      }
    },
    [posthog]
  );

  const setUserProperties = useCallback(
    (properties: Record<string, unknown>) => {
      if (posthog && typeof window !== 'undefined') {
        posthog.setPersonProperties(properties);
      }
    },
    [posthog]
  );

  const isFeatureEnabled = useCallback(
    (flag: string): boolean => {
      if (posthog && typeof window !== 'undefined') {
        return posthog.isFeatureEnabled(flag) || false;
      }
      return false;
    },
    [posthog]
  );

  return {
    trackEvent,
    identifyUser,
    setUserProperties,
    isFeatureEnabled,
    posthog,
  };
}
