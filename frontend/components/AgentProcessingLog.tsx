'use client';

import { useState, useEffect, useRef } from 'react';

export type ProcessingStage = 
  | 'uploading' 
  | 'extracting' 
  | 'analyzing' 
  | 'structuring' 
  | 'finalizing'
  | 'complete'
  | 'error';

interface LogEntry {
  id: number;
  message: string;
  type: 'info' | 'success' | 'thinking' | 'action';
  timestamp: Date;
}

interface AgentProcessingLogProps {
  stage: ProcessingStage;
  fileNames: string[];
  progress?: number;
  error?: string;
}

const stageLabels: Record<ProcessingStage, string> = {
  uploading: 'Uploading Files',
  extracting: 'Extracting Content',
  analyzing: 'Analyzing Knowledge',
  structuring: 'Structuring Data',
  finalizing: 'Finalizing Layout',
  complete: 'Complete',
  error: 'Error Occurred',
};

const thinkingMessages = [
  'Scanning document structure...',
  'Identifying key concepts...',
  'Detecting code blocks and formulas...',
  'Analyzing content hierarchy...',
  'Finding high-frequency exam topics...',
  'Extracting definitions and theorems...',
  'Compressing verbose explanations...',
  'Creating abbreviation mappings...',
  'Organizing into knowledge blocks...',
  'Prioritizing by importance...',
  'Optimizing for cheatsheet density...',
  'Cross-referencing with exam patterns...',
];

// Gear SVG Icon
const GearIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
    <path d="M12 15.5A3.5 3.5 0 0 1 8.5 12 3.5 3.5 0 0 1 12 8.5a3.5 3.5 0 0 1 3.5 3.5 3.5 3.5 0 0 1-3.5 3.5m7.43-2.53c.04-.32.07-.64.07-.97 0-.33-.03-.66-.07-1l2.11-1.63c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.31-.61-.22l-2.49 1c-.52-.39-1.06-.73-1.69-.98l-.37-2.65A.506.506 0 0 0 14 2h-4c-.25 0-.46.18-.5.42l-.37 2.65c-.63.25-1.17.59-1.69.98l-2.49-1c-.22-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49.12.64L4.57 11c-.04.34-.07.67-.07 1 0 .33.03.65.07.97l-2.11 1.66c-.19.15-.25.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1.01c.52.4 1.06.74 1.69.99l.37 2.65c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42l.37-2.65c.63-.26 1.17-.59 1.69-.99l2.49 1.01c.22.08.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.66z"/>
  </svg>
);

// Sparkle icon
const SparkleIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
    <path d="M12 2L14.4 8.6L21 9L16 14L17.6 21L12 17.5L6.4 21L8 14L3 9L9.6 8.6L12 2Z" />
  </svg>
);

export default function AgentProcessingLog({
  stage,
  fileNames,
  progress = 0,
  error,
}: AgentProcessingLogProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [thinkingIndex, setThinkingIndex] = useState(0);
  const logEndRef = useRef<HTMLDivElement>(null);
  const logIdRef = useRef(0);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    setLogs((prev) => [
      ...prev,
      {
        id: logIdRef.current++,
        message,
        type,
        timestamp: new Date(),
      },
    ]);
  };

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  useEffect(() => {
    if (stage === 'uploading') {
      addLog('Initializing Knowledge Engine...', 'action');
      addLog(`Preparing to process ${fileNames.length} file(s)`, 'info');
    }
  }, []);

  useEffect(() => {
    if (stage === 'extracting') {
      addLog('Upload complete', 'success');
      fileNames.forEach((name, i) => {
        setTimeout(() => {
          addLog(`Extracting text from "${name}"...`, 'action');
        }, i * 500);
      });
    } else if (stage === 'analyzing') {
      addLog('Text extraction complete', 'success');
      addLog('Engaging deep analysis protocols...', 'action');
    } else if (stage === 'structuring') {
      addLog('Analysis complete', 'success');
      addLog('Structuring into knowledge blocks...', 'action');
    } else if (stage === 'finalizing') {
      addLog('Knowledge blocks synthesized', 'success');
      addLog('Preparing final layout...', 'action');
    } else if (stage === 'complete') {
      addLog('Cheatsheet generation complete!', 'success');
    } else if (stage === 'error' && error) {
      addLog(`Error: ${error}`, 'info');
    }
  }, [stage]);

  useEffect(() => {
    if (stage === 'analyzing') {
      const interval = setInterval(() => {
        setThinkingIndex((prev) => {
          const next = (prev + 1) % thinkingMessages.length;
          addLog(thinkingMessages[next], 'thinking');
          return next;
        });
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [stage]);

  const getLogStyle = (type: LogEntry['type']) => {
    switch (type) {
      case 'success':
        return 'text-green-600';
      case 'thinking':
        return 'text-indigo-500 italic';
      case 'action':
        return 'text-blue-600';
      default:
        return 'text-gray-600';
    }
  };

  const getLogPrefix = (type: LogEntry['type']) => {
    switch (type) {
      case 'success':
        return <span className="text-green-500 mr-2">++</span>;
      case 'thinking':
        return <GearIcon className="inline w-3 h-3 mr-2 text-indigo-400 gear-spin" />;
      case 'action':
        return <span className="text-blue-500 mr-2 font-medium">{'>>'}</span>;
      default:
        return <span className="text-gray-400 mr-2">::</span>;
    }
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center z-50 p-6">
      <div className="w-full max-w-3xl relative">
        {/* Header */}
        <div className="stagger-1">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
              <SparkleIcon className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 
                className="text-2xl font-bold text-gray-800"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Exam God Agent
              </h2>
              <p 
                className="text-gray-500 text-sm"
                style={{ fontFamily: 'var(--font-tech)' }}
              >
                Synthesizing knowledge from your materials...
              </p>
            </div>
          </div>
        </div>

        {/* Progress Section */}
        <div className="stagger-2 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span 
              className="text-gray-700 flex items-center gap-2"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              <GearIcon className={`w-4 h-4 text-indigo-500 ${stage === 'analyzing' ? 'gear-spin' : ''}`} />
              {stageLabels[stage]}
            </span>
            <span 
              className="text-indigo-600 font-medium"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              {Math.round(progress)}%
            </span>
          </div>
          <div className="h-2 bg-white/60 rounded-full overflow-hidden border border-indigo-200">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Terminal/Log Window */}
        <div className="stagger-3 relative">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden">
            {/* Terminal Header */}
            <div 
              className="flex items-center gap-3 px-4 py-2 border-b border-gray-100 bg-gray-50"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
              </div>
              <span className="text-xs text-gray-400">knowledge_engine.log</span>
            </div>

            {/* Log Content */}
            <div 
              className="h-80 overflow-y-auto p-4 bg-gray-50/50"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              {logs.map((log) => (
                <div
                  key={log.id}
                  className={`flex items-start gap-2 mb-2 text-sm log-entry ${getLogStyle(log.type)}`}
                >
                  <span className="text-gray-400 w-16 flex-shrink-0 text-xs">
                    {log.timestamp.toLocaleTimeString('en-US', {
                      hour12: false,
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                  {getLogPrefix(log.type)}
                  <span>{log.message}</span>
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div 
          className="stagger-4 mt-6 text-sm text-gray-500"
          style={{ fontFamily: 'var(--font-tech)' }}
        >
          <span className="text-gray-600 font-medium">Sources:</span>{' '}
          {fileNames.slice(0, 3).join(', ')}
          {fileNames.length > 3 && (
            <span className="text-indigo-500"> +{fileNames.length - 3} more</span>
          )}
        </div>
      </div>
    </div>
  );
}
