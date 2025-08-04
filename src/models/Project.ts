import mongoose, { Schema, Document } from 'mongoose';

export interface IProject extends Document {
  userId?: mongoose.Types.ObjectId;
  originalChallenge: string;
  refinedDescription: string;
  conversations: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
  }>;
  attachments: Array<{
    filename: string;
    originalName: string;
    mimeType: string;
    size: number;
    s3Key?: string;
    s3Url?: string;
    uploadedAt: Date;
  }>;
  costPrediction: {
    estimatedHours: number;
    hourlyRate: number;
    totalCost: number;
    businessDays: number;
    deliveryDate: Date;
    predictedAt: Date;
  };
  paymentInfo?: {
    stripePaymentIntentId: string;
    amount: number;
    currency: string;
    status: 'pending' | 'succeeded' | 'failed' | 'canceled';
    paidAt?: Date;
  };
  status: 'draft' | 'quoted' | 'paid' | 'in_progress' | 'completed' | 'canceled';
  createdAt: Date;
  updatedAt: Date;
  costEstimationTasks?: Array<{
    task: string;
    estimatedHours: number;
    complexity: string;
  }>;
}

const ProjectSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: false },
  originalChallenge: { type: String, required: true },
  refinedDescription: { type: String, required: true },
  conversations: [{
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  }],
  attachments: [{
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    s3Key: { type: String, required: false },
    s3Url: { type: String, required: false },
    uploadedAt: { type: Date, default: Date.now },
  }],
  costPrediction: {
    estimatedHours: { type: Number, required: true },
    hourlyRate: { type: Number, required: true },
    totalCost: { type: Number, required: true },
    businessDays: { type: Number, required: true },
    deliveryDate: { type: Date, required: true },
    predictedAt: { type: Date, default: Date.now },
  },
  paymentInfo: {
    stripePaymentIntentId: { type: String },
    amount: { type: Number },
    currency: { type: String, default: 'usd' },
    status: { 
      type: String, 
      enum: ['pending', 'succeeded', 'failed', 'canceled'],
      default: 'pending'
    },
    paidAt: { type: Date },
  },
  status: {
    type: String,
    enum: ['draft', 'quoted', 'paid', 'in_progress', 'completed', 'canceled'],
    default: 'draft',
  },
  costEstimationTasks: [
    {
      task: { type: String, required: true },
      estimatedHours: { type: Number, required: true },
      complexity: { type: String, required: true },
    }
  ],
}, {
  timestamps: true,
});

export default mongoose.models.Project || mongoose.model<IProject>('Project', ProjectSchema);
