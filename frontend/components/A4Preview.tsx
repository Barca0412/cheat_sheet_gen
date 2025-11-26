'use client';

import { useState, useMemo } from 'react';
import { ZoomIn, ZoomOut, Move } from 'lucide-react';
import type { ContentBlock, LayoutColumns } from '@/types';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { SortableBlock, BlockOverlay } from './SortableBlock';

interface A4PreviewProps {
  blocks: ContentBlock[];
  columns: LayoutColumns;
  fontSize: 'small' | 'medium' | 'large';
  onBlockDelete: (blockId: string) => void;
  onBlocksReorder: (blocks: ContentBlock[]) => void;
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
  onBlocksReorder,
  abbreviations = {},
}: A4PreviewProps) {
  const [scale, setScale] = useState(0.9);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Memoize block IDs for SortableContext
  const blockIds = useMemo(() => blocks.map(b => b.id), [blocks]);

  // Find the currently dragged block
  const activeBlock = useMemo(
    () => blocks.find(b => b.id === activeId),
    [blocks, activeId]
  );

  // Sensors for drag detection
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, // 5px movement before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (over && active.id !== over.id) {
      const oldIndex = blocks.findIndex(b => b.id === active.id);
      const newIndex = blocks.findIndex(b => b.id === over.id);
      
      if (oldIndex !== -1 && newIndex !== -1) {
        const newBlocks = arrayMove(blocks, oldIndex, newIndex);
        onBlocksReorder(newBlocks);
      }
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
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
          columnFill: 'auto',
        }}
      >
        {showBlocks ? (
          <SortableContext items={blockIds} strategy={rectSortingStrategy}>
            {blocks.map(block => (
              <SortableBlock
                key={block.id}
                block={block}
                fontSize={fontSize}
                onDelete={onBlockDelete}
              />
            ))}
          </SortableContext>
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
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="h-full flex flex-col bg-gray-300">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-2 bg-gray-200 border-b">
          <div className="flex items-center gap-3">
            <div className="text-sm text-gray-600">
              {blocks.length} blocks · {columns} columns
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <Move className="w-3 h-3" />
              <span>Drag to reorder</span>
            </div>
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

      {/* Drag Overlay - rendered outside normal flow */}
      <DragOverlay dropAnimation={null}>
        {activeBlock ? (
          <BlockOverlay block={activeBlock} fontSize={fontSize} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
