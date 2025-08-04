---
description: 
globs:
alwaysApply: true
---

Dont run the server to check if its working.

## PostHog Analytics Configuration
- PostHog uses server-side environment variables without NEXT_PUBLIC_ prefix (POSTHOG_KEY, POSTHOG_HOST)
- Client-side code fetches PostHog configuration from `/api/posthog-config` endpoint
- PostHog initialization is async on the client side to fetch configuration from server
- Use consistent event names and user properties defined in constants

## Brief overview
Project-specific guidelines for developing the Amoxt Website v2 - an AI automation agency platform built with Next.js 15, React 19, and TypeScript. These rules cover the established tech stack, design patterns, and development workflow for this modern web application with AI integration and payment processing.

## Tech stack preferences
- Use Next.js 15 with App Router and TypeScript for all development
- React 19 with modern hooks and functional components
- Tailwind CSS for styling with greenish theme and glassy effects
- Framer Motion for smooth animations and transitions
- MongoDB with Mongoose for data persistence
- OpenRouter API with Claude 3.5 Sonnet for AI integration
- Stripe for payment processing with Checkout sessions
- Lucide React for consistent iconography
- react-quill-new for rich text editing (not react-quill due to React 19 compatibility)

## Design and UX guidelines
- Maintain greenish theme with emerald, teal, and green color palette
- Use glassy effects with backdrop-blur-lg and white/transparency overlays
- Implement smooth animations with blurry, gas-like gradient backgrounds
- Ensure responsive design that works on desktop, tablet, and mobile
- Follow Google-style search interface patterns for intuitive UX
- Use consistent spacing, rounded corners (rounded-xl), and shadow effects

## Development workflow
- Always start development services with `docker-compose up -d` for MongoDB, MinIO, and Mailpit
- Use `npm run dev` for Next.js development server with Turbopack
- Store sensitive configuration in `.env.example` file
- Use sessionStorage for temporary project data between pages
- Implement proper error handling with try-catch blocks and fallback UI

## API development patterns
- Use Next.js API routes in `/app/api/` directory structure
- Always connect to MongoDB using `dbConnect()` at the start of API routes
- Extract user tracking data for analytics in all user-facing endpoints
- Implement proper HTTP status codes and error responses
- Use TypeScript interfaces for request/response data structures
- Handle AI API failures with fallback responses and error logging

## Database and data modeling
- Use Mongoose schemas with TypeScript interfaces
- Store user tracking data including IP, geolocation, and browser info
- Implement project status tracking (draft, refined, quoted, paid, completed)
- Store conversation history for AI chat functionality
- Use proper indexing for frequently queried fields
- Handle file attachments metadata in database, actual files in MinIO

## AI integration best practices
- Use OpenRouter API with Claude 3.5 Sonnet model for consistency
- Implement proper prompt engineering for project refinement and cost estimation
- Handle AI API failures gracefully with fallback responses
- Store conversation history for context in subsequent AI calls
- Use appropriate temperature settings (0.7 for creative, 0.3 for analytical tasks)
- Implement token limits and response validation

## Payment processing guidelines
- Use Stripe Checkout sessions for secure payment processing
- Store payment metadata including project and user information
- Implement proper payment verification workflows
- Handle payment status updates and project status changes
- Include refund policy disclaimers in user-facing interfaces
- Use development keys for testing, production keys for deployment

## Code organization and naming
- Use descriptive component names with PascalCase (e.g., ProjectEditorPage)
- Organize API routes by functionality in separate directories
- Use TypeScript interfaces for all data structures
- Implement proper error boundaries and loading states
- Use consistent file naming with kebab-case for routes
- Group related utilities in `/lib/` directory

## User experience patterns
- Implement multi-step user flow: Landing → Refinement → Editor → Quote → Payment → Success
- Use loading states with spinners and skeleton UI
- Provide clear feedback for user actions and API responses
- Implement proper form validation with required field indicators
- Use consistent button styles and hover effects
- Show progress indicators for multi-step processes

## Debugging and development
- Use Docker Compose (`docker compose`) for local development environment
- Check container logs with `docker logs` for backend debugging
- Use browser dev tools for frontend debugging and network inspection
- Test payment flows with Stripe test keys and webhook endpoints
- Verify AI responses and handle edge cases appropriately
- Monitor MongoDB collections for data integrity


## Note
- If necessary, update the .cursor/rules/amoxt-nextjs-development.mdc file.
