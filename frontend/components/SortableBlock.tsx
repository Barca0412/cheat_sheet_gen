'use client';

import { useSortable } from '@dnd-kit/sortable';
import { Trash2, GripVertical } from 'lucide-react';
import { motion } from 'framer-motion';
import type { ContentBlock } from '@/types';
import ReactMarkdown from 'react-markdown';

interface SortableBlockProps {
  block: ContentBlock;
  fontSize: 'small' | 'medium' | 'large';
  onDelete: (blockId: string) => void;
  isDragOverlay?: boolean;
}

const fontSizeClasses = {
  small: 'text-[8px] leading-tight',
  medium: 'text-[9px] leading-snug',
  large: 'text-[10px] leading-normal',
};

export function SortableBlock({ block, fontSize, onDelete, isDragOverlay = false }: SortableBlockProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id });

  // Use only translate (no scale/rotate) to prevent text distortion
  const translateStyle = transform 
    ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
    : undefined;

  const style: React.CSSProperties = {
    transform: translateStyle,
    // Disable transition to prevent distortion during reorder
    transition: undefined,
    opacity: isDragging ? 0.3 : 1,
    breakInside: 'avoid',
    pageBreakInside: 'avoid',
    marginBottom: '0.5rem',
    // GPU acceleration for smoother rendering
    willChange: transform ? 'transform' : undefined,
    backfaceVisibility: 'hidden',
  };

  const overlayStyle = isDragOverlay ? {
    boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
    transform: 'scale(1.02)',
    background: 'white',
    borderRadius: '4px',
    padding: '4px',
  } : {};

  const renderBlockContent = () => {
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

  // Supply Drop animation for new blocks
  const supplyDropAnimation = block.isNew ? {
    initial: { y: 50, opacity: 0, scale: 0.9 },
    animate: { 
      y: 0, 
      opacity: 1, 
      scale: 1,
    },
    transition: { 
      type: 'spring' as const, 
      stiffness: 400, 
      damping: 25,
      delay: 0.1
    }
  } : {};

  return (
    <motion.div
      ref={setNodeRef}
      style={{ ...style, ...overlayStyle }}
      className={`relative group ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} ${isDragOverlay ? 'cursor-grabbing' : ''}`}
      initial={block.isNew ? supplyDropAnimation.initial : false}
      animate={block.isNew ? supplyDropAnimation.animate : undefined}
      transition={block.isNew ? supplyDropAnimation.transition : undefined}
      {...attributes}
      {...listeners}
    >
      {/* Gold Glow Effect for New Blocks */}
      {block.isNew && (
        <motion.div
          className="absolute inset-0 rounded-lg pointer-events-none z-10"
          initial={{ boxShadow: '0 0 0 0 rgba(245, 158, 11, 0.8)' }}
          animate={{ 
            boxShadow: [
              '0 0 0 0 rgba(245, 158, 11, 0.8)',
              '0 0 20px 8px rgba(245, 158, 11, 0.4)',
              '0 0 0 0 rgba(245, 158, 11, 0)'
            ]
          }}
          transition={{ duration: 1.5, repeat: 2, ease: 'easeOut' }}
        />
      )}

      {/* Drag Handle + Title Row */}
      {block.title && (
        <div className={`font-bold ${fontSizeClasses[fontSize]} text-gray-900 mb-0.5 flex items-center gap-1`}>
          {/* Drag Handle Icon */}
          <div className="p-0.5 -ml-1 opacity-0 group-hover:opacity-60 transition-opacity">
            <GripVertical className="w-3 h-3 text-gray-400" />
          </div>
          
          <span className="flex-1">{block.title}</span>
          
          {/* Delete Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(block.id);
            }}
            className="opacity-0 group-hover:opacity-60 hover:!opacity-100 text-red-500 hover:text-red-700 p-0.5 rounded transition-opacity"
            title="Delete"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
      
      {/* Block Content */}
      {renderBlockContent()}
    </motion.div>
  );
}

// Simplified block for DragOverlay (no sortable hooks)
export function BlockOverlay({ block, fontSize }: { block: ContentBlock; fontSize: 'small' | 'medium' | 'large' }) {
  return (
    <SortableBlock
      block={block}
      fontSize={fontSize}
      onDelete={() => {}}
      isDragOverlay={true}
    />
  );
}
