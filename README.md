# Amoxt Website v2 - AI Automation Agency Platform

A modern Next.js website for Amoxt, an AI automation agency that helps businesses automate their workflows. The platform features a Google-search-like interface where users can describe their automation challenges and get AI-powered solutions with cost estimates and payment processing.

## Features

### 🎯 Core Functionality
- **Google-style Search Interface**: Clean, intuitive landing page where users describe automation challenges
- **AI-Powered Project Refinement**: Uses OpenRouter AI to expand and refine project descriptions
- **Interactive Document Editor**: Google Docs-like editor using ReactQuill for project refinement
- **Real-time AI Chat**: Chat interface for project clarification and improvements
- **Automated Cost Estimation**: AI calculates project hours, timeline, and costs
- **Stripe Payment Integration**: Secure payment processing with Stripe Checkout
- **User Tracking**: Comprehensive tracking of user data, geolocation, and browser info

### 🎨 Design & UX
- **Modern Aesthetic**: Greenish theme with glassy effects and smooth animations
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **Animated Backgrounds**: Blurry, gas-like gradient structures with smooth animations
- **Framer Motion**: Smooth page transitions and micro-interactions

### 🔧 Technical Stack
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API routes, MongoDB with Mongoose
- **AI Integration**: OpenRouter API with Claude 3.5 Sonnet
- **Payment**: Stripe integration with Checkout sessions
- **Editor**: ReactQuill for rich text editing
- **Animations**: Framer Motion for smooth animations
- **Icons**: Lucide React for consistent iconography

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat-project/          # AI chat functionality
│   │   ├── create-payment-intent/ # Stripe payment creation
│   │   ├── estimate-cost/         # AI cost estimation
│   │   ├── refine-project/        # AI project refinement
│   │   └── verify-payment/        # Payment verification
│   ├── payment-success/           # Payment success page
│   ├── project-editor/            # Document editor with chat
│   ├── project-quote/             # User info & cost display
│   └── page.tsx                   # Landing page
├── lib/
│   ├── mongodb.ts                 # Database connection
│   ├── openrouter.ts             # AI integration
│   └── userTracking.ts           # User analytics
└── models/
    ├── Project.ts                 # Project data model
    └── User.ts                    # User data model
```

## User Flow

1. **Landing Page**: User enters automation challenge in Google-style search
2. **AI Refinement**: System uses AI to expand and refine the project description
3. **Project Editor**: User can edit description and chat with AI for improvements
4. **User Information**: User provides contact details for quote generation
5. **Cost Estimation**: AI calculates hours, timeline, and total cost
6. **Payment**: Stripe Checkout for secure payment processing
7. **Success Page**: Confirmation with next steps and contact information

## Environment Variables

Create a `.env.local` file with the following variables:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/amoxt-website

# AI Integration
OPENROUTER_API_KEY=your_openrouter_api_key

# Payment Processing
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key

# Business Configuration
HOURLY_RATE=20
```

## Development Setup

### Prerequisites
- Node.js 18+ 
- Docker and Docker Compose (for services)
- MongoDB instance

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd amoxt-website-v2
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
touch .env.example
# Edit .env with your actual values
```

4. **Start development services**
```bash
docker-compose up -d
```

5. **Run the development server**
```bash
npm run dev
```

6. **Open your browser**
Navigate to [http://localhost:3000](http://localhost:3000)

## Docker Services

The `docker-compose.yml` includes:

- **MongoDB**: Database for storing projects, users, and analytics
- **MinIO**: S3-compatible object storage for file attachments
- **Mailpit**: Email testing service for development

## Database Models

### User Model
- Personal information (name, email, phone, job title, company)
- Tracking data (IP, geolocation, browser info)
- LinkedIn profile (optional)

### Project Model
- Original challenge and refined description
- Conversation history with AI
- File attachments metadata
- Cost predictions and payment information
- Project status tracking

## API Endpoints

### `/api/refine-project`
- **POST**: Refines user's automation challenge using AI
- Creates new project record with tracking data

### `/api/chat-project`
- **POST**: Handles chat conversations for project refinement
- Updates project with conversation history

### `/api/estimate-cost`
- **POST**: Generates AI-powered cost and timeline estimates
- Associates user information with project

### `/api/create-payment-intent`
- **POST**: Creates Stripe payment session
- Updates project with payment information

### `/api/verify-payment`
- **POST**: Verifies payment completion
- Updates project status

## Key Features Implementation

### AI Integration
- Uses OpenRouter API with Claude 3.5 Sonnet model
- Project description refinement and expansion
- Interactive chat for requirement clarification
- Intelligent cost and timeline estimation

### Payment Processing
- Stripe Checkout integration
- Secure payment intent creation
- Payment verification and status tracking
- Refund policy implementation

### User Tracking
- IP address and geolocation detection
- Browser and device information
- User journey analytics
- Privacy-compliant data collection

### File Handling
- Support for multiple file types (PDF, DOC, XLS, images, videos)
- File size validation and display
- Metadata storage in database

## Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Configuration
- Set production environment variables
- Configure MongoDB connection string
- Set up Stripe production keys
- Configure OpenRouter API access

## Security Considerations

- Environment variables for sensitive data
- Input validation and sanitization
- Secure payment processing with Stripe
- User data privacy compliance
- Rate limiting for API endpoints

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is proprietary software owned by Amoxt. All rights reserved.

## Support

For technical support or questions:
- Email: support@amoxt.com
- Phone: +1 (555) 123-4567

## Changelog

### v2.0.0 (Current)
- Complete redesign with modern UI/UX
- AI-powered project refinement
- Integrated payment processing
- Enhanced user tracking
- Docker development environment
- Comprehensive documentation


## To debug

### Debugging the Frontend (AI Project Dev App)

To debug the frontend of the AI-powered project app during development, you should assume the app is running if not then always start the development server using Docker Compose.

1. **Start the development environment with Docker Compose:**
   ```bash
   docker compose up
   ```
   This will launch all necessary services, including the frontend and backend, in development mode.

2. **Open your browser** and navigate to:
   ```
   http://localhost:3000
   ```
   This will load the project development app with hot reloading and full debugging support.

3. **(Optional) Use MCP Server for Enhanced Debugging:**
   - Configure browser MCP to point to `http://localhost:3000` to interact with your app programmatically.

4. **Use browser dev tools** (F12) to inspect network requests, console logs, and application state.

This approach allows you to interactively test and debug the frontend, inspect API calls, and verify UI/UX changes in real time.

### Debugging AI Server Backend Responses

If you encounter unexpected responses or errors from the AI endpoints, you can inspect the server logs for the `app` container using Docker. This will help you identify backend issues, exceptions, or misconfigurations.

To view the logs for the `amoxt-app` container, run:
docker logs --tail 300 ${contaier id or name}