'use client';

import { Settings, Download, Columns, Type } from 'lucide-react';
import type { CheatsheetConfig } from '@/types';

interface GlobalControlsProps {
  config: CheatsheetConfig;
  onConfigChange: (config: Partial<CheatsheetConfig>) => void;
  onExport?: () => void;
  isExporting?: boolean;
  abbreviations: Record<string, string>;
}

export default function GlobalControls({
  config,
  onConfigChange,
  onExport,
  isExporting = false,
  abbreviations,
}: GlobalControlsProps) {
  const abbreviationCount = Object.keys(abbreviations).length;

  return (
    <div className="border-b bg-white shadow-sm">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left: Settings */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-gray-600" />
              <span className="font-medium text-gray-700">Settings</span>
            </div>

            {/* Columns */}
            <div className="flex items-center gap-2">
              <Columns className="w-4 h-4 text-gray-500" />
              <select
                value={config.layout_columns}
                onChange={(e) =>
                  onConfigChange({ layout_columns: Number(e.target.value) as 2 | 3 | 4 })
                }
                className="text-sm border rounded px-2 py-1"
              >
                <option value={2}>2 Columns</option>
                <option value={3}>3 Columns</option>
                <option value={4}>4 Columns</option>
              </select>
            </div>

            {/* Font Size */}
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 text-gray-500" />
              <select
                value={config.font_size}
                onChange={(e) =>
                  onConfigChange({ font_size: e.target.value as 'small' | 'medium' | 'large' })
                }
                className="text-sm border rounded px-2 py-1"
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </div>

            {/* Conciseness Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Conciseness:</span>
              <button
                onClick={() =>
                  onConfigChange({
                    conciseness_level:
                      config.conciseness_level === 'verbose' ? 'telegraphic' : 'verbose',
                  })
                }
                className={`px-3 py-1 text-sm rounded-full border-2 transition-all ${
                  config.conciseness_level === 'telegraphic'
                    ? 'bg-blue-500 text-white border-blue-500'
                    : 'bg-white text-gray-700 border-gray-300'
                }`}
              >
                {config.conciseness_level === 'telegraphic' ? 'Compressed' : 'Verbose'}
              </button>
            </div>
          </div>

          {/* Right: Stats & Export */}
          <div className="flex items-center gap-4">
            {abbreviationCount > 0 && (
              <div className="text-sm text-gray-600">
                {abbreviationCount} abbreviation{abbreviationCount !== 1 ? 's' : ''}
              </div>
            )}
            {onExport && (
              <button
                onClick={onExport}
                disabled={isExporting}
                className="flex items-center gap-2 bg-green-500 hover:bg-green-600 disabled:bg-green-400 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors"
              >
                {isExporting ? (
                  <>
                    <span className="animate-spin">⟳</span>
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Export PDF
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
