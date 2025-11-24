'use client';

import BlockItem from './BlockItem';
import type { ContentBlock } from '@/types';

interface BlockStreamProps {
  blocks: ContentBlock[];
  onBlockDelete: (blockId: string) => void;
  onBlockEdit?: (blockId: string) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
}

export default function BlockStream({
  blocks,
  onBlockDelete,
  onBlockEdit,
}: BlockStreamProps) {
  if (blocks.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        <div className="text-center">
          <p className="text-lg font-medium mb-2">No blocks yet</p>
          <p className="text-sm">Upload a PDF to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Knowledge Blocks</h2>
          <div className="text-sm text-gray-600">
            {blocks.length} block{blocks.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="space-y-4">
          {blocks.map((block) => (
            <BlockItem
              key={block.id}
              block={block}
              onDelete={onBlockDelete}
              onEdit={onBlockEdit}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
