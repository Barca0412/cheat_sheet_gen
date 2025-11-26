'use client';

import { useState, useEffect, useRef } from 'react';
import { Bot, FileSearch, Brain, Sparkles, CheckCircle, Loader2 } from 'lucide-react';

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

const stageIcons: Record<ProcessingStage, React.ReactNode> = {
  uploading: <Loader2 className="w-5 h-5 animate-spin" />,
  extracting: <FileSearch className="w-5 h-5" />,
  analyzing: <Brain className="w-5 h-5" />,
  structuring: <Sparkles className="w-5 h-5" />,
  finalizing: <Sparkles className="w-5 h-5" />,
  complete: <CheckCircle className="w-5 h-5" />,
  error: <Bot className="w-5 h-5" />,
};

const stageLabels: Record<ProcessingStage, string> = {
  uploading: 'Uploading Files...',
  extracting: 'Extracting Content...',
  analyzing: 'AI Analyzing...',
  structuring: 'Structuring Knowledge...',
  finalizing: 'Finalizing Layout...',
  complete: 'Complete!',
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

  // Auto-scroll to bottom
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Initial logs based on stage
  useEffect(() => {
    if (stage === 'uploading') {
      addLog('Initializing Exam God Agent...', 'action');
      addLog(`Preparing to process ${fileNames.length} file(s)`, 'info');
    }
  }, []);

  // Stage-based log additions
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
      addLog('Sending to AI for deep analysis...', 'action');
    } else if (stage === 'structuring') {
      addLog('Analysis complete', 'success');
      addLog('Structuring into knowledge blocks...', 'action');
    } else if (stage === 'finalizing') {
      addLog('Knowledge blocks created', 'success');
      addLog('Preparing final layout...', 'action');
    } else if (stage === 'complete') {
      addLog('Cheatsheet generation complete!', 'success');
    } else if (stage === 'error' && error) {
      addLog(`Error: ${error}`, 'info');
    }
  }, [stage]);

  // Thinking messages during analyzing stage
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

  const getLogColor = (type: LogEntry['type']) => {
    switch (type) {
      case 'success':
        return 'text-green-400';
      case 'thinking':
        return 'text-yellow-400';
      case 'action':
        return 'text-blue-400';
      default:
        return 'text-gray-400';
    }
  };

  const getLogPrefix = (type: LogEntry['type']) => {
    switch (type) {
      case 'success':
        return '✓';
      case 'thinking':
        return '🧠';
      case 'action':
        return '→';
      default:
        return '•';
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900/95 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center">
            <Bot className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Exam God Agent</h2>
            <p className="text-gray-400 text-sm">Processing your study materials...</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-gray-300 flex items-center gap-2">
              {stageIcons[stage]}
              {stageLabels[stage]}
            </span>
            <span className="text-gray-500">{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Terminal Log */}
        <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
          {/* Terminal Header */}
          <div className="flex items-center gap-2 px-4 py-2 bg-gray-900 border-b border-gray-800">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="ml-2 text-xs text-gray-500 font-mono">agent.log</span>
          </div>

          {/* Log Content */}
          <div className="h-64 overflow-y-auto p-4 font-mono text-sm">
            {logs.map((log) => (
              <div
                key={log.id}
                className={`flex items-start gap-2 mb-1 ${getLogColor(log.type)}`}
              >
                <span className="opacity-50">
                  {log.timestamp.toLocaleTimeString('en-US', {
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
                <span>{getLogPrefix(log.type)}</span>
                <span className={log.type === 'thinking' ? 'italic' : ''}>
                  {log.message}
                </span>
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        </div>

        {/* File List */}
        <div className="mt-4 text-sm text-gray-500">
          <span className="font-medium">Files:</span>{' '}
          {fileNames.slice(0, 3).join(', ')}
          {fileNames.length > 3 && ` +${fileNames.length - 3} more`}
        </div>
      </div>
    </div>
  );
}
