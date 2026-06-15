import React, { useState } from 'react';
import { Bold, Italic, Link, Code, MessageSquareQuote, List, Eye, Edit3 } from 'lucide-react';
import { parseMarkdownToHtml } from '../utils/markdown';

export const RichTextEditor = ({ value, onChange, placeholder = 'Write your thoughts...' }) => {
  const [activeTab, setActiveTab] = useState('edit');

  const insertMarkdown = (syntaxType) => {
    const textarea = document.getElementById('rich-textarea');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selection = value.substring(start, end);
    
    let replacement = '';
    let cursorOffset = 0;

    switch (syntaxType) {
      case 'bold':
        replacement = `**${selection || 'bold text'}**`;
        cursorOffset = selection ? replacement.length : 2;
        break;
      case 'italic':
        replacement = `*${selection || 'italic text'}*`;
        cursorOffset = selection ? replacement.length : 1;
        break;
      case 'link':
        replacement = `[${selection || 'link text'}](https://example.com)`;
        cursorOffset = selection ? replacement.length + 22 : 1;
        break;
      case 'code':
        replacement = selection.includes('\n') 
          ? `\`\`\`javascript\n${selection || 'code block'}\n\`\`\``
          : `\`${selection || 'inline code'}\``;
        cursorOffset = replacement.length;
        break;
      case 'quote':
        replacement = `\n> ${selection || 'block quote'}\n`;
        cursorOffset = replacement.length;
        break;
      case 'list':
        replacement = `\n- ${selection || 'list item'}\n`;
        cursorOffset = replacement.length;
        break;
      default:
        return;
    }

    const newValue = value.substring(0, start) + replacement + value.substring(end);
    onChange(newValue);
    
    // Focus back on textarea and restore cursor position
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + cursorOffset, start + cursorOffset);
    }, 50);
  };

  const getPreviewHtml = (md) => {
    if (!md) return '<p class="text-neutral-400 italic">Nothing to preview yet.</p>';
    return parseMarkdownToHtml(md);
  };

  return (
    <div className="w-full rounded-2xl border border-border bg-card overflow-hidden transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/20">
      
      {/* 1. Header Control Tabs */}
      <div className="flex items-center justify-between border-b border-border bg-neutral-50 dark:bg-neutral-900/50 px-4 py-2">
        <div className="flex space-x-2">
          <button
            type="button"
            onClick={() => setActiveTab('edit')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'edit'
                ? 'bg-white dark:bg-card shadow-sm text-primary'
                : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            <Edit3 size={15} />
            <span>Write</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'preview'
                ? 'bg-white dark:bg-card shadow-sm text-primary'
                : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            <Eye size={15} />
            <span>Preview</span>
          </button>
        </div>

        {/* 2. Format Buttons (Active in Edit mode only) */}
        {activeTab === 'edit' && (
          <div className="flex items-center space-x-1 border-l border-border pl-3">
            <button
              type="button"
              onClick={() => insertMarkdown('bold')}
              title="Bold text"
              className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 transition-colors"
            >
              <Bold size={15} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('italic')}
              title="Italic text"
              className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 transition-colors"
            >
              <Italic size={15} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('link')}
              title="Insert link"
              className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 transition-colors"
            >
              <Link size={15} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('code')}
              title="Insert code block"
              className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 transition-colors"
            >
              <Code size={15} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('quote')}
              title="Block quote"
              className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 transition-colors"
            >
              <MessageSquareQuote size={15} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('list')}
              title="Bullet list"
              className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 transition-colors"
            >
              <List size={15} />
            </button>
          </div>
        )}
      </div>

      {/* 3. Content Panel */}
      <div className="p-1 bg-card">
        {activeTab === 'edit' ? (
          <textarea
            id="rich-textarea"
            rows={12}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full border-0 bg-transparent px-4 py-3 outline-none text-foreground font-sans placeholder-neutral-400 resize-y min-h-[200px]"
          />
        ) : (
          <div 
            className="px-4 py-4 min-h-[200px] overflow-y-auto max-h-[450px] rich-content border-0 select-text"
            dangerouslySetInnerHTML={{ __html: getPreviewHtml(value) }}
          />
        )}
      </div>
    </div>
  );
};

export default RichTextEditor;
