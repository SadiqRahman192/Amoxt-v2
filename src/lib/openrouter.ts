import OpenAI from 'openai';
import { AI_PROMPTS, AI_CONFIG, IS_DEV } from './constants';
import { getMockChatResponse, simulateStreaming } from './mockData';

let openaiInstance: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openaiInstance) {
    openaiInstance = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
    });
  }
  return openaiInstance;
}

const getCodeBlock = (text: string, language: string) => {
  const codeBlock = text.split(`\`\`\`${language}\n`)[1];
  if (!codeBlock) {
    return null;
  }
  return codeBlock.split(`\n\`\`\``)[0];
}

// Helper function to replace template variables
function replaceTemplateVariables(template: string, variables: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(variables)) {
    result = result.replace(new RegExp(`{{${key}}}`, 'g'), value);
  }
  return result;
}

export async function refineProjectDescription(challenge: string): Promise<string> {
  // if (IS_DEV) {
  //   return MOCK_RESPONSES.REFINE_PROJECT(challenge);
  // }

  const prompt = replaceTemplateVariables(AI_PROMPTS.REFINE_PROJECT, {
    challenge: challenge
  });

  try {
    const completion = await getOpenAI().chat.completions.create({
      model: AI_CONFIG.MODEL,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: AI_CONFIG.MAX_TOKENS.REFINE,
      temperature: AI_CONFIG.TEMPERATURE.CREATIVE,
    });

    return completion.choices[0]?.message?.content || "Unable to refine project description.";
  } catch (error) {
    console.error('Error refining project description:', error);
    throw new Error('Failed to refine project description');
  }
}

export async function* refineProjectDescriptionStream(challenge: string): AsyncGenerator<string, void, unknown> {
  // if (IS_DEV) {
  //   const mockResponse = MOCK_RESPONSES.REFINE_PROJECT(challenge);
  //   yield* simulateStreaming(mockResponse, 3, 50);
  //   return;
  // }

  const prompt = replaceTemplateVariables(AI_PROMPTS.REFINE_PROJECT, {
    challenge: challenge
  });

  try {
    const stream = await getOpenAI().chat.completions.create({
      model: AI_CONFIG.MODEL,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: AI_CONFIG.MAX_TOKENS.REFINE,
      temperature: AI_CONFIG.TEMPERATURE.CREATIVE,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  } catch (error) {
    console.error('Error refining project description:', error);
    throw new Error('Failed to refine project description');
  }
}

export async function chatWithProject(
  projectDescription: string,
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string; timestamp?: Date }>,
  userMessage: string,
  changeDescription: string = "No specific changes requested"
): Promise<string> {
  // if (IS_DEV) {
  //   return getMockChatResponse();
  // }

  const systemPrompt = replaceTemplateVariables(AI_PROMPTS.CHAT_SYSTEM, {
    projectDescription: projectDescription,
    changeDescription: changeDescription
  });

  const messages = [
    { role: "system" as const, content: systemPrompt },
    ...conversationHistory.map(msg => ({
      role: msg.role,
      content: msg.content
    })),
    { role: "user" as const, content: userMessage }
  ];

  try {
    const completion = await getOpenAI().chat.completions.create({
      model: AI_CONFIG.MODEL,
      messages,
      max_tokens: AI_CONFIG.MAX_TOKENS.CHAT,
      temperature: AI_CONFIG.TEMPERATURE.CREATIVE,
    });

    return completion.choices[0]?.message?.content || "I'm sorry, I couldn't process your message.";
  } catch (error) {
    console.error('Error in chat:', error);
    throw new Error('Failed to process chat message');
  }
}

export async function* chatWithProjectStream(
  projectDescription: string,
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string; timestamp?: Date }>,
  userMessage: string,
): AsyncGenerator<string, void, unknown> {
  if (IS_DEV) {
    const mockResponse = getMockChatResponse();
    yield* simulateStreaming(mockResponse, 2, 100);
    return;
  }

  const systemPrompt = replaceTemplateVariables(AI_PROMPTS.CHAT_SYSTEM, {
    projectDescription: projectDescription,
  });

  const messages = [
    { role: "system" as const, content: systemPrompt },
    ...conversationHistory.map(msg => ({
      role: msg.role,
      content: msg.content
    })),
    { role: "user" as const, content: userMessage }
  ];

  try {
    const stream = await getOpenAI().chat.completions.create({
      model: AI_CONFIG.MODEL,
      messages,
      max_tokens: AI_CONFIG.MAX_TOKENS.CHAT,
      temperature: AI_CONFIG.TEMPERATURE.CREATIVE,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  } catch (error) {
    console.error('Error in chat:', error);
    throw new Error('Failed to process chat message');
  }
}

export async function estimateProjectCost(projectDescription: string): Promise<{
  tasks: Array<{ task: string; estimatedHours: number; complexity: string }>;
  totalEstimatedHours: number;
  reasoning: string;
}> {
  // if (IS_DEV) {
  //   // Return a mock object in the new format
  //   const tasks = [
  //     { task: 'General automation project', estimatedHours: DEFAULTS.ESTIMATED_HOURS, complexity: 'low' }
  //   ];
  //   return {
  //     tasks,
  //     totalEstimatedHours: tasks.reduce((sum, t) => sum + t.estimatedHours, 0),
  //     reasoning: DEFAULTS.FALLBACK_REASONING
  //   };
  // }

  const prompt = replaceTemplateVariables(AI_PROMPTS.COST_ESTIMATION, {
    projectDescription: projectDescription
  });

  try {
    const completion = await getOpenAI().chat.completions.create({
      model: AI_CONFIG.MODEL,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: AI_CONFIG.MAX_TOKENS.ESTIMATE,
      temperature: AI_CONFIG.TEMPERATURE.ANALYTICAL,
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      throw new Error('No response from AI');
    }

    try {
      type TaskEstimate = { task: string; estimatedHours: number; complexity: string };
      const codeBlock = getCodeBlock(response, "json");
      if (!codeBlock) {
        console.error("The AI response: ", response);
        throw new Error('No code block found in AI response');
      }
      const parsed: TaskEstimate[] = JSON.parse(codeBlock);
      if (!Array.isArray(parsed)) throw new Error('AI response is not an array');
      const tasks = parsed.map((item) => ({
        task: item.task,
        estimatedHours: item.estimatedHours,
        complexity: item.complexity,
      }));
      const totalEstimatedHours = tasks.reduce((sum, t) => sum + (typeof t.estimatedHours === 'number' ? t.estimatedHours : 0), 0);
      return {
        tasks,
        totalEstimatedHours,
        reasoning: 'AI-generated task breakdown and estimates.'
      };
    } catch (error) {
      console.error('Error parsing AI response:', error);
      throw new Error('Failed to parse AI response');
    }
  } catch (error) {
    console.error('Error estimating project cost:', error);
    throw new Error('Failed to estimate project cost');
  }
}
