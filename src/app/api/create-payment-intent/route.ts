import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { getStripe } from '@/lib/stripe';
import Project from '@/models/Project';
import User from '@/models/User';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const { projectId } = await request.json();

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    // Find the project and populate user data
    const project = await Project.findById(projectId);
    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Verify project has cost prediction (security check)
    if (!project.costPrediction || !project.costPrediction.totalCost) {
      return NextResponse.json(
        { error: 'Project cost not estimated yet' },
        { status: 400 }
      );
    }

    // Use stored cost prediction instead of frontend amount (security fix)
    const amount = project.costPrediction.totalCost;

    // Get user information from the project
    const user = await User.findById(project.userId);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const metadata = {
      projectId: project._id.toString(),
      userId: project.userId.toString(),
      customerEmail: user.email,
      customerName: `${user.firstName} ${user.lastName}`,
      company: user.company,
    };

    // Create Stripe payment intent
    const paymentIntent = await getStripe().paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: 'usd',
      metadata,
      description: `Amoxt Automation Project: ${project.originalChallenge.substring(0, 100)}...`,
    });

    // Update project with payment info
    project.paymentInfo = {
      stripePaymentIntentId: paymentIntent.id,
      amount: amount,
      currency: 'usd',
      status: 'pending',
    };
    await project.save();

    // Create Stripe Checkout session for better UX
    const session = await getStripe().checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'AI Automation Project',
              description: project.originalChallenge,
            },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${request.headers.get('origin')}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${request.headers.get('origin')}/project-quote`,
      customer_email: user.email,
      metadata: {
        projectId: projectId,
        userId: project.userId.toString(),
      },
    });

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentUrl: session.url,
      sessionId: session.id,
    });

  } catch (error) {
    console.error('Error creating payment intent:', error);
    return NextResponse.json(
      { error: 'Failed to create payment intent' },
      { status: 500 }
    );
  }
}
