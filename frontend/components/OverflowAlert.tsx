'use client';

import { useState } from 'react';
import { AlertTriangle, X, Check, Trash2, FileText, Code } from 'lucide-react';
import type { OverflowAnalysis, CompressionSuggestion, CompressionActionRequest } from '@/types';

interface OverflowAlertProps {
  analysis: OverflowAnalysis;
  onApply: (actions: CompressionActionRequest[]) => void;
  onDismiss: () => void;
  isApplying?: boolean;
}

const actionIcons: Record<string, React.ReactNode> = {
  delete: <Trash2 className="w-4 h-4" />,
  shorten: <FileText className="w-4 h-4" />,
  convert_pseudocode: <Code className="w-4 h-4" />,
};

const actionLabels: Record<string, string> = {
  delete: 'Delete',
  shorten: 'Shorten',
  convert_pseudocode: 'To Pseudocode',
  abbreviate: 'Abbreviate',
};

const priorityColors: Record<string, string> = {
  high: 'bg-red-100 text-red-700 border-red-200',
  medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  low: 'bg-gray-100 text-gray-600 border-gray-200',
};

export default function OverflowAlert({
  analysis,
  onApply,
  onDismiss,
  isApplying = false,
}: OverflowAlertProps) {
  const [selectedActions, setSelectedActions] = useState<Set<string>>(new Set());

  const toggleAction = (suggestion: CompressionSuggestion) => {
    const key = `${suggestion.block_id}:${suggestion.action}`;
    const newSelected = new Set(selectedActions);
    if (newSelected.has(key)) {
      newSelected.delete(key);
    } else {
      newSelected.add(key);
    }
    setSelectedActions(newSelected);
  };

  const handleApply = () => {
    const actions: CompressionActionRequest[] = Array.from(selectedActions).map(key => {
      const [block_id, action] = key.split(':');
      return { block_id, action: action as CompressionActionRequest['action'] };
    });
    onApply(actions);
  };

  const totalSavings = analysis.suggestions
    .filter(s => selectedActions.has(`${s.block_id}:${s.action}`))
    .reduce((sum, s) => sum + s.estimated_savings, 0);

  const projectedHeight = analysis.total_estimated_height - totalSavings;
  const projectedOverflow = Math.max(0, ((projectedHeight - analysis.capacity) / analysis.capacity) * 100);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-amber-500 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6" />
            <div>
              <h2 className="font-bold text-lg">Content Overflow Detected</h2>
              <p className="text-amber-100 text-sm">
                {analysis.overflow_percentage.toFixed(1)}% over capacity
              </p>
            </div>
          </div>
          <button
            onClick={onDismiss}
            className="hover:bg-amber-600 p-1 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4 border-b bg-gray-50">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Content Usage</span>
            <span>{analysis.total_estimated_height.toFixed(1)} / {analysis.capacity} units</span>
          </div>
          <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                projectedHeight > analysis.capacity ? 'bg-red-500' : 'bg-green-500'
              }`}
              style={{
                width: `${Math.min(100, (projectedHeight / analysis.capacity) * 100)}%`,
              }}
            />
          </div>
          {selectedActions.size > 0 && (
            <p className="text-sm text-gray-600 mt-2">
              After applying selected changes:{' '}
              <span className={projectedOverflow > 0 ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
                {projectedOverflow > 0 ? `${projectedOverflow.toFixed(1)}% over` : 'Within capacity'}
              </span>
            </p>
          )}
        </div>

        {/* Suggestions List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <h3 className="font-semibold text-gray-800 mb-3">
            Suggested Optimizations
          </h3>
          
          {analysis.suggestions.length === 0 ? (
            <p className="text-gray-500 text-sm">
              No automatic suggestions available. Consider manually editing blocks.
            </p>
          ) : (
            <div className="space-y-2">
              {analysis.suggestions.map((suggestion, index) => {
                const key = `${suggestion.block_id}:${suggestion.action}`;
                const isSelected = selectedActions.has(key);
                
                return (
                  <label
                    key={key}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleAction(suggestion)}
                      className="mt-1 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded text-xs border ${priorityColors[suggestion.priority]}`}>
                          {suggestion.priority}
                        </span>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          {actionIcons[suggestion.action]}
                          {actionLabels[suggestion.action]}
                        </span>
                      </div>
                      <p className="text-sm text-gray-800">{suggestion.description}</p>
                      <p className="text-xs text-green-600 mt-1">
                        Saves ~{suggestion.estimated_savings.toFixed(1)} units
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-4 bg-gray-50 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {selectedActions.size} action{selectedActions.size !== 1 ? 's' : ''} selected
            {selectedActions.size > 0 && (
              <span className="text-green-600 ml-2">
                (saves ~{totalSavings.toFixed(1)} units)
              </span>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onDismiss}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Skip for now
            </button>
            <button
              onClick={handleApply}
              disabled={selectedActions.size === 0 || isApplying}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
            >
              {isApplying ? (
                <>
                  <span className="animate-spin">⟳</span>
                  Applying...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Apply Selected
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
