'use client';

import { useState } from 'react';
import { Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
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
  small: 'text-[9px] leading-tight',
  medium: 'text-[10px] leading-snug',
  large: 'text-[11px] leading-normal',
};

export default function A4Preview({
  blocks,
  columns,
  fontSize,
  onBlockDelete,
  abbreviations = {},
}: A4PreviewProps) {
  const [currentPage, setCurrentPage] = useState(0);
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
        className="block-item mb-2 break-inside-avoid relative group"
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

  const renderPage = (pageIndex: number) => {
    const columnClass = {
      2: 'columns-2',
      3: 'columns-3',
      4: 'columns-4',
    }[columns];

    return (
      <div className="a4-page bg-white shadow-lg rounded-sm overflow-hidden flex flex-col">
        {/* Page header */}
        <div className="text-center py-1 border-b border-gray-200">
          <span className="text-[10px] text-gray-500">
            {pageIndex === 0 ? 'Front' : 'Back'}
          </span>
        </div>
        
        {/* Page content with columns */}
        <div className={`flex-1 p-3 ${columnClass} gap-3`}>
          {pageIndex === 0 ? (
            blocks.map(renderBlock)
          ) : (
            <div className="text-center text-gray-400 text-xs italic">
              (Overflow content will appear here)
            </div>
          )}
        </div>

        {/* Abbreviations footer */}
        {pageIndex === 0 && Object.keys(abbreviations).length > 0 && (
          <div className="border-t border-gray-200 px-3 py-1 bg-gray-50">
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
  };

  return (
    <div className="h-full flex flex-col bg-gray-200 p-4">
      {/* Page navigation */}
      <div className="flex items-center justify-center gap-4 mb-4">
        <button
          onClick={() => setCurrentPage(0)}
          disabled={currentPage === 0}
          className={`p-1 rounded ${currentPage === 0 ? 'text-gray-400' : 'text-gray-700 hover:bg-gray-300'}`}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="text-sm font-medium text-gray-700">
          Page {currentPage + 1} of 2
        </span>
        <button
          onClick={() => setCurrentPage(1)}
          disabled={currentPage === 1}
          className={`p-1 rounded ${currentPage === 1 ? 'text-gray-400' : 'text-gray-700 hover:bg-gray-300'}`}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* A4 Paper Preview - maintains aspect ratio */}
      <div className="flex-1 flex items-center justify-center overflow-hidden">
        <div 
          className="a4-container"
          style={{
            width: '100%',
            maxWidth: '595px', // A4 width at 72dpi
            aspectRatio: '210 / 297', // A4 ratio
          }}
        >
          {renderPage(currentPage)}
        </div>
      </div>

      {/* Stats */}
      <div className="mt-4 text-center text-xs text-gray-500">
        {blocks.length} blocks · {columns} columns · {fontSize} font
      </div>
    </div>
  );
}
