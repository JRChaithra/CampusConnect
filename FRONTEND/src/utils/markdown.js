/**
 * Translates simple markdown syntax to beautifully styled safe HTML fallbacks.
 * Suitable for technical documentation and system discussions.
 * 
 * @param {string} md - The raw markdown content.
 * @returns {string} The parsed HTML string.
 */
export const parseMarkdownToHtml = (md) => {
  if (!md) return '';
  
  // Standard escape/sanitize to prevent XSS in content blocks
  let html = md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  
  // 1. Blocks formatting
  
  // Code Blocks (```javascript ... ```)
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
    return `<pre class="bg-neutral-900 text-neutral-100 p-4 rounded-xl overflow-x-auto my-4 font-mono text-sm leading-relaxed">${code.trim()}</pre>`;
  });

  // Blockquotes (> text)
  // Match lines starting with &gt;
  html = html.replace(/\n&gt;\s(.*?)(?=\n|$)/g, '\n<blockquote class="border-l-4 border-primary pl-4 italic my-4 bg-primary/5 py-2 pr-2">$1</blockquote>');

  // Bullet Lists (- item)
  html = html.replace(/\n-\s(.*?)(?=\n|$)/g, '\n<ul class="list-disc pl-5 my-2"><li>$1</li></ul>');

  // 2. Inline formatting
  
  // Bold (**text**)
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Italic (*text*)
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  
  // Inline code (`code`)
  html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  
  // Hyperlinks ([text](url))
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline font-medium">$1</a>');

  // Paragraphs (split by double newlines)
  const paragraphs = html.split(/\n\n+/);
  html = paragraphs.map(p => {
    const trimmed = p.trim();
    if (!trimmed) return '';
    // Skip wrapping if it's already a block element
    if (trimmed.startsWith('<pre') || trimmed.startsWith('<blockquote') || trimmed.startsWith('<ul')) {
      return trimmed;
    }
    return `<p class="mb-4 leading-relaxed">${trimmed.replace(/\n/g, '<br />')}</p>`;
  }).filter(Boolean).join('\n');

  return html;
};

export default parseMarkdownToHtml;
