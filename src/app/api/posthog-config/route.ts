import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const posthogKey = process.env.POSTHOG_KEY;
    const posthogHost = process.env.POSTHOG_HOST || 'https://us.i.posthog.com';

    if (!posthogKey) {
      console.warn('PostHog API key not found in environment variables');
      return NextResponse.json(
        { error: 'PostHog configuration not available' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      key: posthogKey,
      host: posthogHost,
    });
  } catch (error) {
    console.error('Error fetching PostHog config:', error);
    return NextResponse.json(
      { error: 'Failed to fetch PostHog configuration' },
      { status: 500 }
    );
  }
}
