'use client';

import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Brain, LayoutGrid, FileText, Presentation, BookOpen } from 'lucide-react';
import type { 
  AgentType, 
  ProcessingStats, 
  FileStatus, 
  GhostBlock,
  StreamEvent 
} from '@/types/streaming';

interface LogEntry {
  id: number;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
}

interface ProcessingDashboardProps {
  activeAgent: AgentType | null;
  stats: ProcessingStats;
  logs: LogEntry[];
  files: FileStatus[];
  ghostBlocks: GhostBlock[];
  error: string | null;
}

// Color palette - light theme with terminal dark accent
const colors = {
  // Terminal colors (keep dark for log)
  terminalBg: '#0f1c15',
  terminalBorder: '#2a4a35',
  terminalHeader: '#1a2f22',
  cream: '#f5f0e6',
  // Accent colors
  gold: '#d97706', // amber-600
  success: '#16a34a', // green-600
  error: '#dc2626', // red-600
  warning: '#ca8a04', // yellow-600
};

// Agent configuration
const agents: Record<AgentType, { icon: typeof Eye; label: string; description: string }> = {
  vision: {
    icon: Eye,
    label: 'Vision Agent',
    description: 'Scanning documents & extracting content',
  },
  logic: {
    icon: Brain,
    label: 'Logic Agent',
    description: 'Vectorizing knowledge chunks',
  },
  layout: {
    icon: LayoutGrid,
    label: 'Layout Agent',
    description: 'Synthesizing final structure',
  },
};

// Source type icons and colors
const sourceConfig = {
  slides: { icon: Presentation, color: '#3b82f6', label: 'Slides' },
  exams: { icon: FileText, color: '#f59e0b', label: 'Exam' },
  notes: { icon: BookOpen, color: '#10b981', label: 'Notes' },
};

function AgentCard({ 
  type, 
  isActive, 
  isCompleted 
}: { 
  type: AgentType; 
  isActive: boolean;
  isCompleted: boolean;
}) {
  const config = agents[type];
  const Icon = config.icon;

  return (
    <motion.div
      className={`relative p-4 rounded-xl border-2 transition-all duration-300 bg-white shadow-sm ${
        isActive 
          ? 'border-amber-500 shadow-lg shadow-amber-200' 
          : isCompleted
          ? 'border-green-500'
          : 'border-gray-200 opacity-60'
      }`}
      animate={isActive ? { scale: [1, 1.02, 1] } : {}}
      transition={{ duration: 1.5, repeat: isActive ? Infinity : 0 }}
    >
      <div className="flex items-center gap-3">
        <motion.div
          className={`w-12 h-12 rounded-full flex items-center justify-center ${
            isActive ? 'bg-amber-100' : isCompleted ? 'bg-green-100' : 'bg-gray-100'
          }`}
          animate={isActive ? { 
            boxShadow: ['0 0 0 0 rgba(245, 158, 11, 0.4)', '0 0 0 15px rgba(245, 158, 11, 0)', '0 0 0 0 rgba(245, 158, 11, 0.4)']
          } : {}}
          transition={{ duration: 1.5, repeat: isActive ? Infinity : 0 }}
        >
          <Icon 
            className={`w-6 h-6 ${
              isActive ? 'text-amber-600' : isCompleted ? 'text-green-600' : 'text-gray-400'
            }`}
          />
        </motion.div>
        <div>
          <h3 className={`font-semibold ${isActive ? 'text-amber-700' : isCompleted ? 'text-green-700' : 'text-gray-400'}`}>
            {config.label}
          </h3>
          <p className="text-xs text-gray-500">{config.description}</p>
        </div>
      </div>
      
      {isActive && (
        <motion.div
          className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-500"
          animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
        />
      )}
      
      {isCompleted && (
        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
          <span className="text-xs text-white font-bold">✓</span>
        </div>
      )}
    </motion.div>
  );
}

function FileCard({ file }: { file: FileStatus }) {
  const config = sourceConfig[file.source_type];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`p-3 rounded-lg border transition-all bg-white shadow-sm ${
        file.status === 'completed' 
          ? 'border-green-300 bg-green-50' 
          : file.status === 'processing'
          ? 'border-amber-300 bg-amber-50'
          : file.status === 'error'
          ? 'border-red-300 bg-red-50'
          : 'border-gray-200'
      }`}
    >
      <div className="flex items-center gap-2 mb-2">
        <div 
          className="w-6 h-6 rounded flex items-center justify-center"
          style={{ backgroundColor: `${config.color}20` }}
        >
          <Icon className="w-3.5 h-3.5" style={{ color: config.color }} />
        </div>
        <span className="text-xs text-gray-500">{config.label}</span>
      </div>
      <p className="text-sm text-gray-800 truncate mb-1" title={file.filename}>
        {file.filename}
      </p>
      {file.status === 'completed' && (
        <div className="flex gap-3 text-xs text-gray-500">
          <span>{file.pages} pages</span>
          <span>{file.formulas} formulas</span>
        </div>
      )}
      {file.status === 'processing' && (
        <div className="flex items-center gap-2">
          <motion.div
            className="w-2 h-2 rounded-full bg-amber-500"
            animate={{ scale: [1, 1.5, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
          />
          <span className="text-xs text-amber-600">Processing...</span>
        </div>
      )}
    </motion.div>
  );
}

function GhostBlockCard({ block }: { block: GhostBlock }) {
  const priorityColors = {
    high: 'border-amber-300 bg-amber-50',
    medium: 'border-gray-200 bg-white',
    low: 'border-gray-200 bg-gray-50',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className={`p-3 rounded-lg border shadow-sm ${priorityColors[block.priority as keyof typeof priorityColors] || priorityColors.medium}`}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="text-xs px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
          {block.block_type}
        </span>
        <span className={`text-xs px-2 py-0.5 rounded ${
          block.priority === 'high' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'
        }`}>
          {block.priority}
        </span>
      </div>
      <p className="text-sm text-gray-800 truncate">{block.title}</p>
    </motion.div>
  );
}

export default function ProcessingDashboard({
  activeAgent,
  stats,
  logs,
  files,
  ghostBlocks,
  error,
}: ProcessingDashboardProps) {
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const completedAgents = new Set<AgentType>();
  if (activeAgent === 'logic' || activeAgent === 'layout' || !activeAgent) {
    completedAgents.add('vision');
  }
  if (activeAgent === 'layout' || !activeAgent) {
    completedAgents.add('logic');
  }
  if (!activeAgent && ghostBlocks.length > 0) {
    completedAgents.add('layout');
  }

  const getLogStyle = (level: string) => {
    switch (level) {
      case 'success': return 'text-green-400';
      case 'error': return 'text-red-400';
      case 'warning': return 'text-yellow-400';
      default: return 'text-gray-200';
    }
  };

  const getLogPrefix = (level: string) => {
    switch (level) {
      case 'success': return <span className="text-green-400 mr-2">++</span>;
      case 'error': return <span className="text-red-400 mr-2">!!</span>;
      case 'warning': return <span className="text-yellow-400 mr-2">⚠</span>;
      default: return <span className="text-gray-400 mr-2">::</span>;
    }
  };

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center p-6 z-50 bg-gradient-to-br from-blue-50 to-indigo-100"
    >
      <div className="w-full max-w-7xl">
        {/* Header */}
        <div className="text-center mb-24">
          <h1 
            className="text-5xl font-bold mb-3 text-amber-600"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Cognitive Refinery
          </h1>
          <p className="text-xl text-gray-600" style={{ fontFamily: 'var(--font-tech)' }}>
            Processing your knowledge through our AI agents
          </p>
        </div>

        {/* Main 3-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Column 1: Input Stream */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
              Input Stream
            </h2>
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              <AnimatePresence>
                {files.map((file, i) => (
                  <FileCard key={`${file.filename}-${i}`} file={file} />
                ))}
              </AnimatePresence>
            </div>
            
            {/* Stats */}
            <div className="mt-4 p-4 rounded-xl border border-gray-200 bg-white shadow-sm">
              <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3">Live Stats</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-2xl font-bold text-amber-600">{stats.pages_scanned}</p>
                  <p className="text-xs text-gray-500">Pages Scanned</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-amber-600">{stats.formulas_detected}</p>
                  <p className="text-xs text-gray-500">Formulas Found</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-indigo-600">{stats.chunks_embedded}</p>
                  <p className="text-xs text-gray-500">Chunks Embedded</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-600">{stats.blocks_generated}</p>
                  <p className="text-xs text-gray-500">Blocks Created</p>
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: Agent Command Center */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
              Agent Command Center
            </h2>
            
            {/* Agent Cards */}
            <div className="space-y-3">
              {(['vision', 'logic', 'layout'] as AgentType[]).map((type) => (
                <AgentCard 
                  key={type}
                  type={type}
                  isActive={activeAgent === type}
                  isCompleted={completedAgents.has(type)}
                />
              ))}
            </div>

            {/* Terminal Log */}
            <div 
              className="mt-4 rounded-xl border overflow-hidden"
              style={{ borderColor: colors.terminalBorder, backgroundColor: colors.terminalBg }}
            >
              <div 
                className="flex items-center gap-2 px-3 py-2 border-b"
                style={{ borderColor: colors.terminalBorder, backgroundColor: colors.terminalHeader }}
              >
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                </div>
                <span className="text-xs text-gray-400" style={{ fontFamily: 'var(--font-tech)' }}>
                  refinery.log
                </span>
              </div>
              <div 
                className="h-48 overflow-y-auto p-3"
                style={{ fontFamily: 'var(--font-tech)' }}
              >
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className={`flex items-start gap-2 mb-1.5 text-xs ${getLogStyle(log.level)}`}
                  >
                    <span className="text-gray-500 w-14 flex-shrink-0">
                      {log.timestamp.toLocaleTimeString('en-US', {
                        hour12: false,
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                    {getLogPrefix(log.level)}
                    <span>{log.message}</span>
                  </div>
                ))}
                <div ref={logEndRef} />
              </div>
            </div>
          </div>

          {/* Column 3: Output Preview */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
              Output Preview
            </h2>
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              <AnimatePresence>
                {ghostBlocks.map((block) => (
                  <GhostBlockCard key={block.id} block={block} />
                ))}
              </AnimatePresence>
              {ghostBlocks.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <LayoutGrid className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Blocks will appear here...</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 p-4 rounded-xl border border-red-300 bg-red-50"
          >
            <p className="text-red-600 font-medium">{error}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
