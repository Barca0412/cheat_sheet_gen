'use client';

import { useState } from 'react';
import { Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import type { ContentBlock, LayoutColumns } from '@/types';
import ReactMarkdown from 'react-markdown';

interface A4PreviewProps {
  blocks: ContentBlock[];
  columns: LayoutColumns;
  fontSize: 'small' | 'medium' | 'large';
  onBlockDelete: (blockId: string) => void;
  abbreviations?: Record<string, string>;
}

const fontSizeClasses = {
  small: 'text-[8px] leading-tight',
  medium: 'text-[9px] leading-snug',
  large: 'text-[10px] leading-normal',
};

export default function A4Preview({
  blocks,
  columns,
  fontSize,
  onBlockDelete,
  abbreviations = {},
}: A4PreviewProps) {
  const [scale, setScale] = useState(0.9);
  const [hoveredBlock, setHoveredBlock] = useState<string | null>(null);

  const renderBlockContent = (block: ContentBlock) => {
    const baseClass = fontSizeClasses[fontSize];
    
    switch (block.type) {
      case 'text':
        return (
          <div className={`${baseClass} prose-compact`}>
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="mb-1">{children}</p>,
                strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                em: ({ children }) => <em className="italic">{children}</em>,
                code: ({ children }) => (
                  <code className="bg-gray-100 px-0.5 rounded text-[8px] font-mono">{children}</code>
                ),
              }}
            >
              {block.content_markdown || ''}
            </ReactMarkdown>
          </div>
        );

      case 'code':
        return (
          <div className="bg-gray-900 text-gray-100 rounded px-1.5 py-1 overflow-x-auto">
            <pre className={`${baseClass} font-mono whitespace-pre-wrap`}>
              <code>{block.code_content}</code>
            </pre>
          </div>
        );

      case 'table':
        return (
          <div className="overflow-x-auto">
            <table className={`${baseClass} w-full border-collapse`}>
              <thead>
                <tr>
                  {block.table_headers?.map((header, idx) => (
                    <th
                      key={idx}
                      className="border border-gray-400 px-1 py-0.5 bg-gray-100 font-semibold text-left"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.table_rows?.map((row, rowIdx) => (
                  <tr key={rowIdx}>
                    {row.map((cell, cellIdx) => (
                      <td key={cellIdx} className="border border-gray-300 px-1 py-0.5">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'equation':
        return (
          <div className={`${baseClass} font-mono text-center py-1 bg-gray-50 rounded`}>
            {block.latex_equation}
          </div>
        );

      case 'list':
        return (
          <ul className={`${baseClass} pl-3`}>
            {block.list_items?.map((item, idx) => (
              <li key={idx} className="relative before:content-['•'] before:absolute before:-left-2 before:text-gray-600">
                {item}
              </li>
            ))}
          </ul>
        );

      default:
        return null;
    }
  };

  const renderBlock = (block: ContentBlock) => {
    const isHovered = hoveredBlock === block.id;
    
    return (
      <div
        key={block.id}
        className="relative group"
        style={{
          breakInside: 'avoid',
          pageBreakInside: 'avoid',
          marginBottom: '0.5rem',
        }}
        onMouseEnter={() => setHoveredBlock(block.id)}
        onMouseLeave={() => setHoveredBlock(null)}
      >
        {block.title && (
          <div className={`font-bold ${fontSizeClasses[fontSize]} text-gray-900 mb-0.5 flex items-center justify-between`}>
            <span>{block.title}</span>
            {isHovered && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onBlockDelete(block.id);
                }}
                className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 p-0.5 rounded transition-opacity"
                title="Delete"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
        {renderBlockContent(block)}
      </div>
    );
  };

  const renderPage = (pageIndex: number, showBlocks: boolean) => (
    <div 
      className="a4-page bg-white shadow-lg border border-gray-300"
      style={{
        width: '210mm',
        height: '297mm',
        transformOrigin: 'top center',
        transform: `scale(${scale})`,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Page label */}
      <div className="text-center py-1 border-b border-gray-200 bg-gray-50 flex-shrink-0">
        <span className="text-[10px] text-gray-500 font-medium">
          {pageIndex === 0 ? 'FRONT' : 'BACK'}
        </span>
      </div>
      
      {/* Page content with CSS multi-column layout */}
      <div 
        className="p-4 overflow-hidden"
        style={{
          flex: 1,
          columnCount: columns,
          columnGap: '1rem',
          columnFill: 'auto', // Fill columns sequentially (top-to-bottom first)
        }}
      >
        {showBlocks ? (
          blocks.map(renderBlock)
        ) : (
          <div className="h-full flex items-center justify-center text-gray-300 text-sm italic">
            (overflow area)
          </div>
        )}
      </div>

      {/* Abbreviations footer */}
      {pageIndex === 0 && Object.keys(abbreviations).length > 0 && (
        <div className="border-t border-gray-300 px-4 py-2 bg-gray-50 flex-shrink-0">
          <span className={`${fontSizeClasses[fontSize]} text-gray-600`}>
            <strong>Abbr:</strong>{' '}
            {Object.entries(abbreviations)
              .map(([full, abbr]) => `${abbr}=${full}`)
              .join('; ')}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="h-full flex flex-col bg-gray-300">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-200 border-b">
        <div className="text-sm text-gray-600">
          {blocks.length} blocks · {columns} columns
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale(s => Math.max(0.3, s - 0.1))}
            className="p-1 hover:bg-gray-300 rounded"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4 text-gray-600" />
          </button>
          <span className="text-xs text-gray-500 w-12 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale(s => Math.min(1.5, s + 0.1))}
            className="p-1 hover:bg-gray-300 rounded"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>

      {/* A4 Papers - Side by Side */}
      <div className="flex-1 overflow-auto p-4">
        <div className="flex gap-6 justify-center items-start min-h-full">
          {renderPage(0, true)}
          {renderPage(1, false)}
        </div>
      </div>
    </div>
  );
}
