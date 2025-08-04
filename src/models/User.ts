import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  company: string;
  linkedinProfile?: string;
  ipAddress: string;
  geolocation?: {
    country?: string;
    city?: string;
    region?: string;
    latitude?: number;
    longitude?: number;
  };
  browserInfo?: {
    userAgent: string;
    browser?: string;
    os?: string;
    device?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  jobTitle: { type: String, required: true },
  company: { type: String, required: true },
  linkedinProfile: { type: String },
  ipAddress: { type: String, required: true },
  geolocation: {
    country: String,
    city: String,
    region: String,
    latitude: Number,
    longitude: Number,
  },
  browserInfo: {
    userAgent: String,
    browser: String,
    os: String,
    device: String,
  },
}, {
  timestamps: true,
});

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
