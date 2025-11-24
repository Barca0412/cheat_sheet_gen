'use client';

import { Trash2, GripVertical, Code, Table, Sigma, List, FileText } from 'lucide-react';
import type { ContentBlock } from '@/types';
import ReactMarkdown from 'react-markdown';

interface BlockItemProps {
  block: ContentBlock;
  onDelete: (blockId: string) => void;
  onEdit?: (blockId: string) => void;
}

const priorityColors = {
  high: 'border-red-500 bg-red-50',
  medium: 'border-yellow-500 bg-yellow-50',
  low: 'border-blue-500 bg-blue-50',
};

const priorityLabels = {
  high: 'High Priority',
  medium: 'Medium Priority',
  low: 'Low Priority',
};

const typeIcons = {
  text: <FileText className="w-4 h-4" />,
  code: <Code className="w-4 h-4" />,
  table: <Table className="w-4 h-4" />,
  equation: <Sigma className="w-4 h-4" />,
  list: <List className="w-4 h-4" />,
};

export default function BlockItem({ block, onDelete, onEdit }: BlockItemProps) {
  const renderContent = () => {
    switch (block.type) {
      case 'text':
        return (
          <div className="prose prose-sm max-w-none">
            <ReactMarkdown>{block.content_markdown || ''}</ReactMarkdown>
          </div>
        );

      case 'code':
        return (
          <div className="bg-gray-900 text-gray-100 rounded-md p-4 overflow-x-auto">
            <div className="text-xs text-gray-400 mb-2">
              {block.code_language || 'code'}
            </div>
            <pre className="text-sm">
              <code>{block.code_content}</code>
            </pre>
          </div>
        );

      case 'table':
        return (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-100">
                  {block.table_headers?.map((header, idx) => (
                    <th
                      key={idx}
                      className="border border-gray-300 px-4 py-2 text-left font-semibold"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.table_rows?.map((row, rowIdx) => (
                  <tr key={rowIdx} className="hover:bg-gray-50">
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className="border border-gray-300 px-4 py-2"
                      >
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
          <div className="bg-gray-50 rounded-md p-4 text-center font-mono text-lg">
            {block.latex_equation}
          </div>
        );

      case 'list':
        return (
          <ul className="space-y-2">
            {block.list_items?.map((item, idx) => (
              <li key={idx} className="flex items-start">
                <span className="text-blue-500 mr-2">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        );

      default:
        return <p className="text-gray-500">Unknown block type</p>;
    }
  };

  return (
    <div
      className={`block-item border-l-4 ${priorityColors[block.priority]} bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-4 mb-4`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 flex-1">
          <GripVertical className="w-5 h-5 text-gray-400 cursor-move" />
          <div className="flex items-center gap-2">
            <span className="text-gray-500">{typeIcons[block.type]}</span>
            {block.title && (
              <h3 className="font-semibold text-gray-800">{block.title}</h3>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-1 rounded-full bg-white border">
            {priorityLabels[block.priority]}
          </span>
          <button
            onClick={() => onDelete(block.id)}
            className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded transition-colors"
            title="Delete block"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div
        className="cursor-pointer"
        onClick={() => onEdit && onEdit(block.id)}
      >
        {renderContent()}
      </div>

      {/* Suggestion Note */}
      {block.suggestion_note && (
        <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
          💡 {block.suggestion_note}
        </div>
      )}
    </div>
  );
}
