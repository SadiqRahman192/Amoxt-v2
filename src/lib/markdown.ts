// Extract markdown content from AI response
export function extractMarkdownFromResponse(response: string): { markdown: string; message: string } {
  // This regex matches <md>...</md> or <md>...</<md> (malformed closing tag)
  const mdMatch = response.match(/<md>([\s\S]*?)(<\/md>|<\/<md>)/i);
  let markdown = '';
  let message = response;
  if (mdMatch && mdMatch[1]) {
    markdown = mdMatch[1].trim();
    // Remove the markdown section and any extra newlines at its position
    // Replace the markdown section with a single newline if surrounded by newlines, else just remove
    message = response.replace(mdMatch[0], '').replace(/(\n\s*){2,}/g, '\n\n').trim();
  }
  return { markdown, message };
}