import { NextRequest } from 'next/server';
import { NETWORK } from './constants';

export interface UserTrackingData {
  ipAddress: string;
  geolocation?: {
    country?: string;
    city?: string;
    region?: string;
    latitude?: number;
    longitude?: number;
  };
  browserInfo: {
    userAgent: string;
    browser?: string;
    os?: string;
    device?: string;
  };
}

export function extractUserTrackingData(request: NextRequest): UserTrackingData {
  // Extract IP address
  const ipAddress = 
    request.headers.get('x-forwarded-for')?.split(',')[0] ||
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    NETWORK.LOCALHOST_IP;

  // Extract user agent
  const userAgent = request.headers.get('user-agent') || '';

  // Parse browser info from user agent
  const browserInfo = parseBrowserInfo(userAgent);

  // Extract geolocation from headers (if available from CDN/proxy)
  const geolocation = extractGeolocation(request);

  return {
    ipAddress,
    geolocation,
    browserInfo: {
      userAgent,
      ...browserInfo,
    },
  };
}

function parseBrowserInfo(userAgent: string) {
  const browser = getBrowser(userAgent);
  const os = getOS(userAgent);
  const device = getDevice(userAgent);

  return { browser, os, device };
}

function getBrowser(userAgent: string): string {
  if (userAgent.includes('Chrome')) return 'Chrome';
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('Safari')) return 'Safari';
  if (userAgent.includes('Edge')) return 'Edge';
  if (userAgent.includes('Opera')) return 'Opera';
  return 'Unknown';
}

function getOS(userAgent: string): string {
  if (userAgent.includes('Windows')) return 'Windows';
  if (userAgent.includes('Mac OS')) return 'macOS';
  if (userAgent.includes('Linux')) return 'Linux';
  if (userAgent.includes('Android')) return 'Android';
  if (userAgent.includes('iOS')) return 'iOS';
  return 'Unknown';
}

function getDevice(userAgent: string): string {
  if (userAgent.includes('Mobile')) return 'Mobile';
  if (userAgent.includes('Tablet')) return 'Tablet';
  return 'Desktop';
}

function extractGeolocation(request: NextRequest) {
  // Extract geolocation from Cloudflare headers (if available)
  const country = request.headers.get('cf-ipcountry');
  const city = request.headers.get('cf-ipcity');
  const region = request.headers.get('cf-ipcontinent');
  const latitude = request.headers.get('cf-iplatitude');
  const longitude = request.headers.get('cf-iplongitude');

  if (country || city || region) {
    return {
      country: country || undefined,
      city: city || undefined,
      region: region || undefined,
      latitude: latitude ? parseFloat(latitude) : undefined,
      longitude: longitude ? parseFloat(longitude) : undefined,
    };
  }

  return undefined;
}

export async function getGeolocationFromIP(ipAddress: string) {
  try {
    // Using a free IP geolocation service
    const response = await fetch(`http://ip-api.com/json/${ipAddress}`);
    const data = await response.json();

    if (data.status === 'success') {
      return {
        country: data.country,
        city: data.city,
        region: data.regionName,
        latitude: data.lat,
        longitude: data.lon,
      };
    }
  } catch (error) {
    console.error('Error fetching geolocation:', error);
  }

  return undefined;
}

export function calculateDaysFromBusinessDays(startDate: Date, businessDays: number): Date {
  const result = new Date(startDate);
  let daysAdded = 0;

  while (daysAdded < businessDays) {
    result.setDate(result.getDate() + 1);
    
    // Skip weekends (Saturday = 6, Sunday = 0)
    if (result.getDay() !== 0 && result.getDay() !== 6) {
      daysAdded++;
    }
  }

  return result;
}
