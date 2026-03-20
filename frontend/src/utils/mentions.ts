/**
 * Utility functions for parsing mentions in comments
 */

/**
 * Parse mentions from content
 * @returns Array of mentioned usernames
 */
export function parseMentions(content: string): string[] {
  const mentionRegex = /@(\w+)/g;
  const mentions: string[] = [];
  let match;

  while ((match = mentionRegex.exec(content)) !== null) {
    mentions.push(match[1]);
  }

  return [...new Set(mentions)];
}

/**
 * Check if content contains any mentions
 */
export function hasMentions(content: string): boolean {
  return /@\w+/.test(content);
}

/**
 * Highlight mentions in content with a span
 * @returns HTML string with mentions highlighted
 */
export function highlightMentions(content: string): string {
  return content.replace(
    /@(\w+)/g,
    '<span class="mention">@$1</span>'
  );
}

/**
 * Get suggestion position for autocomplete
 * Returns the position where @ starts, or -1 if not at @
 */
export function getMentionSuggestionPosition(content: string, cursorPosition: number): number {
  const textBeforeCursor = content.slice(0, cursorPosition);
  const lastAtIndex = textBeforeCursor.lastIndexOf('@');
  
  if (lastAtIndex === -1) return -1;
  
  // Check if there's a space or @ before the @
  const textBetween = textBeforeCursor.slice(lastAtIndex + 1);
  if (textBetween.includes(' ') || textBetween.includes('\n')) {
    return -1;
  }
  
  return lastAtIndex;
}

/**
 * Extract the mention query (text after @)
 */
export function getMentionQuery(content: string, cursorPosition: number): string | null {
  const position = getMentionSuggestionPosition(content, cursorPosition);
  if (position === -1) return null;
  
  return content.slice(position + 1, cursorPosition);
}
