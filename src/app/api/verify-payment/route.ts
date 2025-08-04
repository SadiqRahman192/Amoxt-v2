import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { getStripe } from '@/lib/stripe';
import Project from '@/models/Project';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const { sessionId } = await request.json();

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      );
    }

    // Retrieve the checkout session from Stripe
    const session = await getStripe().checkout.sessions.retrieve(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    // Find the project using metadata
    const projectId = session.metadata?.projectId;
    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID not found in session metadata' },
        { status: 400 }
      );
    }

    const project = await Project.findById(projectId).populate('userId');
    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Update project payment status if payment was successful
    if (session.payment_status === 'paid') {
      project.paymentInfo.status = 'succeeded';
      project.status = 'paid';
      await project.save();
    }

    return NextResponse.json({
      projectId: project._id.toString(),
      amount: project.costPrediction.totalCost,
      deliveryDate: project.costPrediction.deliveryDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      paymentStatus: session.payment_status,
      customerEmail: session.customer_email,
    });

  } catch (error) {
    console.error('Error verifying payment:', error);
    return NextResponse.json(
      { error: 'Failed to verify payment' },
      { status: 500 }
    );
  }
}
