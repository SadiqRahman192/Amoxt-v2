import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Project from '@/models/Project';
import User from '@/models/User';
import { estimateProjectCost } from '@/lib/openrouter';
import { extractUserTrackingData, getGeolocationFromIP, calculateDaysFromBusinessDays } from '@/lib/userTracking';
import { NETWORK } from '@/lib/constants';
import { trackServerEvent, identifyServerUser, generateDistinctId, formatUserProperties, trackServerException } from '@/lib/posthog-server';

interface AttachmentData {
  name: string;
  size: number;
  type: string;
  s3Key?: string;
  s3Url?: string;
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const { projectId, projectDescription, userInfo, attachments } = await request.json();

    if (!projectId || !projectDescription || !userInfo) {
      return NextResponse.json(
        { error: 'Project ID, description, and user info are required' },
        { status: 400 }
      );
    }

    // Extract user tracking data
    const trackingData = extractUserTrackingData(request);
    
    // Get enhanced geolocation if not available from headers
    let geolocation = trackingData.geolocation;
    if (!geolocation && trackingData.ipAddress !== NETWORK.LOCALHOST_IP) {
      geolocation = await getGeolocationFromIP(trackingData.ipAddress);
    }

    // Create or update user
    const user = await User.findOneAndUpdate(
      { email: userInfo.email },
      {
        firstName: userInfo.firstName,
        lastName: userInfo.lastName,
        email: userInfo.email,
        phone: userInfo.phone,
        jobTitle: userInfo.jobTitle,
        company: userInfo.company,
        linkedinProfile: userInfo.linkedinProfile || undefined,
        ipAddress: trackingData.ipAddress,
        geolocation,
        browserInfo: trackingData.browserInfo,
      },
      { upsert: true, new: true }
    );

    // Find the project
    const project = await Project.findById(projectId);
    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Get AI cost estimation
    const estimation = await estimateProjectCost(projectDescription);
    const estimatedHours = estimation.totalEstimatedHours;
    
    // Calculate costs
    const hourlyRate = parseInt(process.env.HOURLY_RATE || '20');
    const totalCost = estimatedHours * hourlyRate;
    
    // Calculate delivery date
    const graceDays = 2;
    const businessDays = Math.ceil(estimatedHours / 8) + graceDays;
    const deliveryDate = calculateDaysFromBusinessDays(new Date(), businessDays);

    const costPrediction = {
      estimatedHours,
      hourlyRate,
      totalCost,
      businessDays,
      deliveryDate,
      predictedAt: new Date(),
    };

    // Save the cost estimation tasks array
    project.costEstimationTasks = estimation.tasks.map(({ task, estimatedHours, complexity }) => ({ task, estimatedHours, complexity }));

    // Update project with user, cost prediction, and attachments
    project.userId = user._id;
    project.costPrediction = costPrediction;
    project.status = 'quoted';
    
    // Update attachments if provided
    if (attachments && Array.isArray(attachments) && attachments.length > 0) {
      project.attachments = (attachments as AttachmentData[]).map((attachment) => ({
        filename: attachment.s3Key || attachment.name,
        originalName: attachment.name,
        mimeType: attachment.type,
        size: attachment.size,
        s3Key: attachment.s3Key,
        s3Url: attachment.s3Url,
        uploadedAt: new Date(),
      }));
    }
    
    await project.save();

    // Server-side PostHog tracking
    const distinctId = generateDistinctId(userInfo.email);
    const userProperties = formatUserProperties(userInfo, { ...trackingData, geolocation });
    
    // Identify user on server-side
    await identifyServerUser(distinctId, userProperties);
    
    // Track cost estimate generated on server-side
    await trackServerEvent(distinctId, 'cost_estimate_generated', {
      projectId: project._id.toString(),
      estimatedHours,
      totalCost,
      businessDays,
      attachmentCount: attachments?.length || 0,
      company: userInfo.company,
      jobTitle: userInfo.jobTitle,
    });

    return NextResponse.json({
      costEstimate: {
        estimatedHours,
        hourlyRate,
        totalCost,
        businessDays,
        deliveryDate: deliveryDate.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        }),
      },
      userId: user._id.toString(),
    });

  } catch (error) {
    console.error('Error estimating cost:', error);
    
    // Try to get user info from request for error tracking
    let distinctId = 'anonymous';
    try {
      const body = await request.clone().json();
      if (body.userInfo?.email) {
        distinctId = generateDistinctId(body.userInfo.email);
      }
    } catch {
      // If we can't parse the request, use anonymous
    }
    
    // Track error to PostHog using generic function
    await trackServerException(error, {
      distinctId,
      apiEndpoint: '/api/estimate-cost',
      errorContext: 'cost_estimation',
    });
    
    return NextResponse.json(
      { error: 'Failed to estimate project cost' },
      { status: 500 }
    );
  }
}
