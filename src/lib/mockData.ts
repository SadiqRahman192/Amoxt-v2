// Mock data for development environment
export const MOCK_RESPONSES = {
  REFINE_PROJECT: (challenge: string) => `<md>
# Automation Workflow: ${challenge}

## Trigger

**Event-based trigger:** New email received in designated customer support inbox (e.g., support@company.com)

## Workflow Steps

### Step 1: Extract Email Content

* Capture incoming email details: sender address, subject line, email body, and any attachments
* Parse email metadata (timestamp, sender domain, etc.)

### Step 2: AI Content Analysis

* **AI Processing Required:** Analyze email content to:
  * Categorize the issue type (billing, technical, general inquiry, complaint, etc.)
  * Determine urgency level (low, medium, high, critical)
  * Extract key information and create a summary
  * Identify if this is a new issue or follow-up to existing ticket

### Step 3: Check for Existing Customer

* Search customer database using sender email address
* **Conditional Logic:**
  * If customer exists: Retrieve customer profile and history
  * If new customer: Create new customer record with basic information from email

### Step 4: Create Support Ticket

* Generate unique ticket ID
* Create ticket record in support system with:
  * Customer information
  * AI-generated category and priority
  * Original email content and summary
  * Assigned status: "New" or "Open"

### Step 5: Auto-Assignment Logic

* **Conditional Logic based on AI analysis:**
  * If technical issue: Assign to technical support team
  * If billing issue: Assign to billing department
  * If critical priority: Assign to senior support agent
  * Otherwise: Assign to general support queue

### Step 6: Send Automated Response

* Send confirmation email to customer with:
  * Ticket number for reference
  * Expected response timeframe
  * Relevant self-help resources based on issue category

### Step 7: Internal Notification

* **Manual Input Trigger:** Notify assigned support agent via:
  * Slack/Teams message for high/critical priority tickets
  * Email notification for standard tickets
  * Update team dashboard with new ticket count

## Workflow Diagram

\`\`\`mermaid
flowchart TD
    A[New Email Received] --> B[Extract Email Content]
    B --> C[AI: Analyze & Categorize]
    C --> D{Customer Exists?}
    D -->|Yes| E[Retrieve Customer Data]
    D -->|No| F[Create New Customer]
    E --> G[Create Support Ticket]
    F --> G
    G --> H{Issue Priority?}
    H -->|Critical/High| I[Assign to Senior Agent]
    H -->|Technical| J[Assign to Tech Team]
    H -->|Billing| K[Assign to Billing]
    H -->|Standard| L[Assign to General Queue]
    I --> M[Send Customer Confirmation]
    J --> M
    K --> M
    L --> M
    M --> N{High Priority?}
    N -->|Yes| O[Send Urgent Slack Alert]
    N -->|No| P[Send Email Notification]
    O --> Q[Update Dashboard]
    P --> Q
\`\`\`

## Business Value

* **Time Savings:** Eliminates 15-20 minutes of manual ticket creation and routing per email
* **Faster Response Times:** Immediate acknowledgment and proper routing reduces customer wait time
* **Improved Accuracy:** AI categorization reduces human error in ticket classification
* **Better Resource Allocation:** Automatic assignment ensures tickets reach the right team immediately
* **Enhanced Customer Experience:** Consistent, professional responses with relevant self-help options
* **Scalability:** Handles volume spikes without additional manual effort
* **Data Insights:** Automated categorization provides better analytics on support trends
</md>`,

  CHAT_RESPONSES: [
    "That's an excellent question about the project. Based on the current requirements, I would suggest implementing a modular approach that allows for easy scaling and maintenance.",
    "I understand your concern. Let me clarify that aspect of the automation solution. The system will handle data validation automatically and provide real-time feedback.",
    "Great point! For the integration you mentioned, we can use REST APIs to connect with your existing systems. This will ensure seamless data flow and minimal disruption.",
    "Regarding the timeline, the development approach I recommend would involve iterative development with regular checkpoints to ensure we're meeting your expectations.",
    "That's a valid consideration for the user interface. We can implement a dashboard that provides both high-level overview and detailed drill-down capabilities."
  ],

  CHAT_RESPONSE_WITH_MESSAGE: (userMessage: string) => 
    `You asked: "${userMessage}"\n\nBased on your project requirements, I recommend focusing on the core automation features first, then expanding to additional functionality. This approach ensures we deliver value quickly while maintaining flexibility for future enhancements.`,

  COST_ESTIMATIONS: [
    {
      estimatedHours: 24,
      businessDays: 4,
      reasoning: "This automation project involves API integrations, data processing workflows, and user interface development. The estimated time includes development, testing, and deployment phases."
    },
    {
      estimatedHours: 32,
      businessDays: 5,
      reasoning: "Complex automation solution requiring multiple system integrations, custom business logic implementation, and comprehensive testing. Additional time allocated for documentation and user training."
    },
    {
      estimatedHours: 18,
      businessDays: 3,
      reasoning: "Straightforward automation task with standard integrations and minimal custom development. Quick turnaround possible due to well-defined requirements and existing framework utilization."
    },
    {
      estimatedHours: 40,
      businessDays: 6,
      reasoning: "Enterprise-level automation solution with advanced features, security considerations, and scalability requirements. Extended timeline accounts for thorough testing and iterative refinements."
    }
  ]
};

// Helper functions for mock responses
export const getMockChatResponse = (): string => {
  const responses = MOCK_RESPONSES.CHAT_RESPONSES;
  const responseIndex = Math.floor(Math.random() * responses.length);
  return responses[responseIndex];
};

export const getMockCostEstimation = () => {
  const estimations = MOCK_RESPONSES.COST_ESTIMATIONS;
  const estimationIndex = Math.floor(Math.random() * estimations.length);
  return estimations[estimationIndex];
};

// Streaming simulation helpers
export const simulateStreaming = async function* (content: string, chunkSize: number = 3, delay: number = 50): AsyncGenerator<string, void, unknown> {
  const words = content.split(' ');
  for (let i = 0; i < words.length; i += chunkSize) {
    const chunk = words.slice(i, i + chunkSize).join(' ') + ' ';
    yield chunk;
    await new Promise(resolve => setTimeout(resolve, delay));
  }
};
