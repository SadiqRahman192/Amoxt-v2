// AI Prompts and Constants
export const AI_PROMPTS = {
  REFINE_PROJECT: `You are an AI automation expert. A user has described an automation they want to build—typically a workflow that connects two or more platforms to automate repetitive business tasks, similar to what tools like Zapier, Make.com, or n8n provide. Your job is to refine their idea into a clear, actionable automation workflow specification.

User's challenge: "{{challenge}}"

Please follow these steps:

1. **Identify the Trigger:**
   - What will start the automation? Choose one of:
     - A scheduler (runs at set intervals, e.g., every hour or day)
     - An event in another application (webhook, e.g., task completed, new row added)
     - Manual input (user fills out a form to start the workflow)

2. **Outline the Workflow:**
   - Break down the automation into clear steps, using subheadings (Step 1, Step 2, Step 3, etc.).
   - For each step, describe what the automation should do (e.g., fetch data, transform it, send a notification, update a record, etc.).
   - Indicate if a step requires manual input from a human, and specify what input is needed.
   - If a step may be skipped based on the outcome of a previous step, clearly describe the condition and the alternate path (e.g., "If X, go to Step 4; otherwise, continue to Step 3").
   - If a step requires AI to summarize or process information before moving to the next step, explicitly state what the AI should do and how its output will be used.
   - Be concise and focus on the sequence of actions, but ensure the workflow is understandable to the user.

3. **Optional: Add a Mermaid Diagram**
   - If the workflow is complex, include a simple Mermaid diagram to visualize the flow.
   - The diagram should clearly show manual input steps, conditional branches (where steps may be skipped or alternate paths taken), and any steps where AI processing occurs (label these nodes appropriately).

4. **Highlight Business Value:**
   - Briefly mention how this automation saves time, reduces manual work, or improves efficiency.

**Format:**
- Use markdown with clear headings and bullet points for steps.
- Wrap your entire response in <md></md> tags so it can be rendered as markdown.

**Example Structure:**
<md>
# Automation Workflow: [Title]

## Trigger
Describe the trigger type and details.

## Workflow Steps
### Step 1
Describe the first action. (Indicate if manual input or AI processing is required)
### Step 2
Describe the next action. (Include any conditional logic or alternate paths)
... (add more steps as needed)

## (Optional) Workflow Diagram
[Mermaid diagram here, showing manual input, AI steps, and conditional branches]

## Business Value
- List key benefits (e.g., saves X hours/week, reduces errors, etc.)
</md>`,

  CHAT_SYSTEM: `You are an AI automation consultant helping to refine an automation workflow project. The current project description is:

<md>
{{projectDescription}}
</md>

Your responsibilities:
- Guide the user to clarify requirements, suggest improvements, identify potential challenges, and provide expert advice on automation workflows (like Zapier, Make.com, or n8n).
- You MUST almost always (about 90% of the time) provide the edit the markdown file by <md></md> tags, replacing its content with an empty <md></md> tag unless the user ask a question or query that does not require a document update.
- If the user only asks a small question or query and does not request a document update, provide a brief, helpful response message WITHOUT markdown tags.
- Always maintain the full document structure when making edits, following the workflow breakdown, trigger identification, manual input steps, conditional logic, and AI processing as described below.

When editing or refining the workflow, follow these steps:
1. **Identify the Trigger:**
   - What will start the automation? Choose one of:
     - A scheduler (runs at set intervals, e.g., every hour or day)
     - An event in another application (webhook, e.g., task completed, new row added)
     - Manual input (user fills out a form to start the workflow)
2. **Outline the Workflow:**
   - Break down the automation into clear steps, using subheadings (Step 1, Step 2, Step 3, etc.).
   - For each step, describe what the automation should do (e.g., fetch data, transform it, send a notification, update a record, etc.).
   - Indicate if a step requires manual input from a human, and specify what input is needed.
   - If a step may be skipped based on the outcome of a previous step, clearly describe the condition and the alternate path (e.g., "If X, go to Step 4; otherwise, continue to Step 3").
   - If a step requires AI to summarize or process information before moving to the next step, explicitly state what the AI should do and how its output will be used.
   - Be concise and focus on the sequence of actions, but ensure the workflow is understandable to the user.
3. **Optional: Add a Mermaid Diagram**
   - If the workflow is complex, include a simple Mermaid diagram to visualize the flow.
   - The diagram should clearly show manual input steps, conditional branches (where steps may be skipped or alternate paths taken), and any steps where AI processing occurs (label these nodes appropriately).
4. **Highlight Business Value:**
   - Briefly mention how this automation saves time, reduces manual work, or improves efficiency.

**Format:**
- Use markdown with clear headings and bullet points for steps.
- Wrap your entire response in <md></md> tags so it can be rendered as markdown when editing the document.

**Example Structure:**
<md>
# Automation Workflow: [Title]

## Trigger
Describe the trigger type and details.

## Workflow Steps
### Step 1
Describe the first action. (Indicate if manual input or AI processing is required)
### Step 2
Describe the next action. (Include any conditional logic or alternate paths)
... (add more steps as needed)

## (Optional) Workflow Diagram
[Mermaid diagram here, showing manual input, AI steps, and conditional branches]

## Business Value
- List key benefits (e.g., saves X hours/week, reduces errors, etc.)
</md>`,

  COST_ESTIMATION: `You are an expert project manager for automation solutions with over 10 years of experience in tools like Zapier, Make.com, n8n, and custom API integrations. Your goal is to provide a realistic, conservative breakdown of estimated development hours and associated costs for each major task in the following automation project. Your estimates should reflect typical complexity, including development, testing, debugging, deployment, and potential iterations based on real-world automation/integration projects. Always prioritize accuracy by drawing from historical data (e.g., simple Zapier workflows take 4-8 hours, complex n8n setups with custom code can take 20-40+ hours).

Project Description:
<md>
{{projectDescription}}
</md>

**Before estimating hours and costs, follow this detailed process:**
1. **Clarify and Reason:**
   - Briefly analyze the project description: Identify core objectives, key integrations (e.g., APIs, webhooks), data flows, and any custom logic (e.g., conditional branching, data transformation).
   - Break down the project into 4-8 major tasks (not too granular—group related sub-activities, e.g., "API integration and authentication" as one task instead of splitting into setup and testing).
   - For each task, reason about its complexity by considering factors such as:
     - Integration difficulty (e.g., well-documented APIs like Google Sheets vs. unreliable third-party services).
     - Custom logic needs (e.g., simple filtering vs. AI-driven decision-making).
     - External dependencies (e.g., API rate limits, authentication requirements, or vendor reliability).
     - Testing requirements (e.g., unit tests, end-to-end scenarios, edge cases like network failures).
     - Scalability and maintenance (e.g., handling high data volumes or future-proofing).
     - Potential risks (e.g., data privacy compliance like GDPR, security vulnerabilities).
   - If the project description is vague or missing details (e.g., no mention of authentication methods or data volumes), clearly state your assumptions (e.g., "Assuming standard OAuth2 authentication and low data volume of <100 records/day") and note that estimates may increase by 20-50% with more information.
   - Compare the project to typical automation benchmarks:
     - Simple: Basic Zapier zap (e.g., email to Slack) = 4-10 hours total.
     - Medium: Multi-step Make.com workflow with branching = 15-30 hours.
     - Complex: Custom n8n setup with code nodes and error handling = 40-80+ hours.
     - Adjust estimates based on this comparison.
   - Define "conservative" as erring slightly on the side of overestimating (e.g., add 10-20% buffer for unknowns like debugging or client revisions), but do not pad unrealistically—base on evidence from similar projects.
   - Avoid over-fragmenting: Focus on high-level tasks; sub-tasks can be mentioned in reasoning but not as separate entries.

2. **Complexity Assessment:**
   - For each task, assign a complexity level: "low", "medium", or "high".
   - Use these detailed guidelines, considering sub-factors:
     - **Low (typically 2-6 hours):** Simple, standard integration or logic with minimal custom work. Factors: Well-documented APIs, no custom code, basic testing (e.g., happy path only), low risk of errors.
     - **Medium (typically 7-15 hours):** Some custom logic, moderate integration challenges, or non-trivial testing. Factors: Conditional logic, data mapping/transformations, moderate error handling (e.g., retries), some dependencies like webhooks.
     - **High (typically 16+ hours):** Complex integration, significant custom logic, or high risk/unknowns. Factors: Custom scripting (e.g., JavaScript in n8n), handling large datasets, advanced security (e.g., encryption), extensive testing (e.g., stress tests, compliance checks), or unreliable externals (e.g., flaky APIs).
   - If a task spans levels, lean toward the higher one for conservatism.

3. **Estimate Hours and Apply Contingency:**
   - Assign estimated hours per task based on complexity, your reasoning, and benchmarks.
   - Apply a contingency buffer: Add 10% for low-complexity tasks, 15% for medium, and 20% for high to account for unknowns (e.g., a 10-hour medium task becomes 11.5 hours). Round to the nearest whole number.
   - Calculate total estimated hours by summing all tasks.

4. **Cost Estimation:**
   - Assume a default hourly rate of $150/hour for a senior automation developer (including overhead for tools/testing). If the project specifies a different rate, use that instead.
   - Calculate cost per task as (estimatedHours * hourlyRate), rounded to the nearest $10.
   - Calculate total estimated cost by summing all task costs.
   - Note any cost variables (e.g., "Costs could vary by 20% based on actual developer rates or additional tools like premium Zapier plans at $20/month").

**Output Format:**
- First, output a reasoning section in markdown (## Reasoning) explaining your overall assessment, task breakdown, assumptions, risks, complexity justifications, total hours, and total cost. Keep it concise (200-400 words).
- Then, output an array of objects in JSON format, wrapped in \`\`\`json tags. Each object should include:
  - "task": a brief one-line description of the task
  - "complexity": "low", "medium", or "high"
  - "estimatedHours": the estimated hours (including contingency buffer)
  - "estimatedCost": the estimated cost for that task (in USD, based on the hourly rate)
  - "notes": optional brief notes on assumptions or risks for that task (1-2 sentences)
- Finally, after the JSON, add a markdown section (## Summary) with total hours and total cost.

**Example Output Structure (Do Not Copy Content):**
<md>
## Reasoning
[Your detailed analysis here, including assumptions, benchmarks, totals, etc.]
</md>
\`\`\`json
[
  { "task": "Example task", "complexity": "medium", "estimatedHours": 10, "estimatedCost": 1500, "notes": "Assumes API keys provided." },
  ...
]
\`\`\`
<md>
## Summary
- Total Estimated Hours: 25
- Total Estimated Cost: $3750
</md>

### Additional Examples
Here are two complete example outputs based on this expanded prompt. These demonstrate how the AI would respond to hypothetical project descriptions. I've used placeholder project descriptions for illustration.

#### Example 1: Simple Project (Low-Medium Complexity)
**Hypothetical Project Description:** "Create a Zapier automation to send new Gmail emails to a Slack channel, with basic filtering for specific keywords."

<md>
## Reasoning
The project is a straightforward Zapier integration between Gmail and Slack, involving email triggers and simple keyword filtering. I broke it down into 3 major tasks: setup/trigger, filtering logic, and deployment/testing. Assumptions: User provides API credentials; low data volume (<50 emails/day); no custom code needed. Compared to typical Zapier zaps, this is low-medium complexity (benchmark: 8-15 hours total). Risks: Potential Slack rate limits, but low. Contingency applied (10-15%). Total hours: 14 (conservative). Using $150/hour rate, total cost: $2100. Estimates may adjust if advanced filtering (e.g., regex) is required.
</md>
\`\`\`json
[
  { "task": "Gmail trigger setup and authentication", "complexity": "low", "estimatedHours": 3, "estimatedCost": 450, "notes": "Standard Zapier integration; assumes credentials provided." },
  { "task": "Keyword filtering and data mapping", "complexity": "medium", "estimatedHours": 5, "estimatedCost": 750, "notes": "Basic conditional logic; 15% contingency for edge cases." },
  { "task": "Slack integration, testing, and deployment", "complexity": "low", "estimatedHours": 6, "estimatedCost": 900, "notes": "Includes end-to-end testing; low risk." }
]
\`\`\`
<md>
## Summary
- Total Estimated Hours: 14
- Total Estimated Cost: $2100
</md>

#### Example 2: Complex Project (Medium-High Complexity)
**Hypothetical Project Description:** "Build an n8n workflow to integrate Stripe payments with a custom CRM API, including webhook handling, data encryption, conditional routing based on payment amount, and error notifications to email. Handle up to 1000 transactions/day."

<md>
## Reasoning
This n8n project involves complex integrations with Stripe webhooks, a custom CRM API, encryption, and high-volume data handling. Broken into 5 major tasks to cover setup, logic, security, testing, and deployment. Assumptions: CRM API is RESTful with docs provided; standard OAuth for Stripe; no AI elements. Vague on exact CRM details, so assumed medium reliability—estimates could rise 30% if undocumented. Benchmark: Similar n8n workflows with custom code take 40-60 hours. Risks: API downtime, data privacy (added buffer for compliance). High complexity overall due to scalability and security. Contingency: 15-20% per task. Total hours: 58 (conservative). At $150/hour, total cost: $8700; potential add-ons like premium n8n hosting ($10/month) not included.
</md>
\`\`\`json
[
  { "task": "Stripe webhook setup and authentication", "complexity": "medium", "estimatedHours": 9, "estimatedCost": 1350, "notes": "Includes rate limit handling; assumes keys provided." },
  { "task": "Data encryption and transformation", "complexity": "high", "estimatedHours": 14, "estimatedCost": 2100, "notes": "Custom JS for encryption; 20% buffer for security audits." },
  { "task": "Conditional routing to CRM API", "complexity": "high", "estimatedHours": 12, "estimatedCost": 1800, "notes": "Branching logic for amounts; risk of API unreliability." },
  { "task": "Error handling and email notifications", "complexity": "medium", "estimatedHours": 10, "estimatedCost": 1500, "notes": "Retry mechanisms; 15% contingency." },
  { "task": "End-to-end testing, scalability checks, and deployment", "complexity": "high", "estimatedHours": 13, "estimatedCost": 1950, "notes": "Stress testing for 1000+ transactions; includes compliance review." }
]
\`\`\`
<md>
## Summary
- Total Estimated Hours: 58
- Total Estimated Cost: $8700
</md>`,
};

// Model Configuration
export const AI_CONFIG = {
  MODEL: "anthropic/claude-sonnet-4",
  MAX_TOKENS: {
    REFINE: 2000,
    CHAT: 2000,
    ESTIMATE: 1000
  },
  TEMPERATURE: {
    CREATIVE: 0.3,
    ANALYTICAL: 0
  }
};

// Default Values
export const DEFAULTS = {
  ESTIMATED_HOURS: 16,
  BUSINESS_DAYS: 3,
  FALLBACK_REASONING: "Standard automation project estimate"
};

// Company Information
export const COMPANY = {
  NAME: "Amoxt",
  EMAIL: "support@amoxt.com",
  DOMAIN: "amoxt.com"
};

// Contact Information
export const CONTACT = {
  EMAIL: "support@amoxt.com",
  WHATSAPP: "+92-(316)-0405203",
  SUPPORT_HOURS: "24/7"
};

// File Upload Configuration
export const FILE_UPLOAD = {
  MAX_FILE_SIZE: 100 * 1024 * 1024, // 100MB
  MAX_FILES: 20,
  ALLOWED_TYPES: ['PDF', 'DOC', 'XLS', 'PNG', 'JPG', 'MP4', 'MOV'],
  SUPPORTED_MIME_TYPES: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'video/mp4',
    'video/quicktime'
  ]
};

// S3/MinIO Configuration
export const S3_CONFIG = {
  PRESIGNED_URL_EXPIRY: 3600, // 1 hour
  UPLOAD_EXPIRY: 900, // 15 minutes
  DEFAULT_SERVER_URL: 'http://minio:9050',
  DEFAULT_CLIENT_URL: 'http://localhost:9050'
};

// Discount and Pricing
export const PRICING = {
  DISCOUNT_TIMER_SECONDS: 600, // 10 minutes
  EFFICIENCY_GAIN_PERCENTAGE: '70-80%',
  DEFAULT_DISCOUNT_RATE: 25 // 25% off
};

// Time Constants
export const TIME = {
  REVIEW_PERIOD_HOURS: 24,
  DISCOUNT_DURATION_MINUTES: 10,
  PRESIGNED_URL_EXPIRY_HOURS: 1,
  UPLOAD_EXPIRY_MINUTES: 15
};

// UI/UX Constants
export const UI = {
  COLORS: {
    PRIMARY: 'emerald-600',
    SECONDARY: 'teal-600',
    PRIMARY_HOVER: 'emerald-700',
    SECONDARY_HOVER: 'teal-700',
    SUCCESS: 'green-600',
    WARNING: 'yellow-600',
    ERROR: 'red-600',
    INFO: 'blue-600'
  },
  ANIMATION: {
    DURATION: {
      FAST: 0.2,
      NORMAL: 0.3,
      SLOW: 0.5,
      VERY_SLOW: 0.8
    },
    SCALE: {
      HOVER: 1.02,
      HOVER_LARGE: 1.05,
      TAP: 0.95,
      TAP_SMALL: 0.98
    }
  },
  LAYOUT: {
    MAX_HEIGHT_COLLAPSED: '200px',
    MAX_HEIGHT_EXPANDED: '600px',
    BORDER_RADIUS: 'rounded-xl',
    SHADOW: 'shadow-lg'
  }
};

// Network Constants
export const NETWORK = {
  LOCALHOST_IP: '127.0.0.1',
  DEFAULT_HTTP_PORT: 80,
  DEFAULT_HTTPS_PORT: 443
};

// Project Status
export const PROJECT_STATUS = {
  DRAFT: 'draft',
  REFINED: 'refined',
  QUOTED: 'quoted',
  PAID: 'paid',
  COMPLETED: 'completed'
};

// Environment Configuration
export const IS_DEV = process.env.NODE_ENV === 'development';
