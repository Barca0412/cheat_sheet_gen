'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Presentation, FileText, BookOpen, Sparkles } from 'lucide-react';
import type { ConcisenessLevel, PDFParser, ContentBlock } from '@/types';
import type { StreamEvent, FileStatus, ProcessingStats, AgentType } from '@/types/streaming';
import { cheatsheetApi } from '@/lib/api';

interface AddFilesModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  existingBlockTitles: string[];
  concisenessLevel: ConcisenessLevel;
  onNewBlocks: (blocks: ContentBlock[]) => void;
}

interface UploadedFiles {
  slides: File[];
  exams: File[];
  notes: File[];
}

interface LogEntry {
  id: number;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
}

export default function AddFilesModal({
  isOpen,
  onClose,
  projectId,
  existingBlockTitles,
  concisenessLevel,
  onNewBlocks,
}: AddFilesModalProps) {
  const [files, setFiles] = useState<UploadedFiles>({ slides: [], exams: [], notes: [] });
  const [pdfParser, setPdfParser] = useState<PDFParser>('paddle');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeAgent, setActiveAgent] = useState<AgentType | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState<ProcessingStats>({
    pages_scanned: 0,
    formulas_detected: 0,
    chunks_embedded: 0,
    blocks_generated: 0,
    exam_refs: 0,
  });
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);
  const logIdRef = useRef(0);

  const totalFiles = files.slides.length + files.exams.length + files.notes.length;

  const handleFileChange = (category: keyof UploadedFiles) => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).filter(f => f.type === 'application/pdf');
      setFiles(prev => ({
        ...prev,
        [category]: [...prev[category], ...newFiles],
      }));
    }
    e.target.value = '';
  };

  const removeFile = (category: keyof UploadedFiles, index: number) => {
    setFiles(prev => ({
      ...prev,
      [category]: prev[category].filter((_, i) => i !== index),
    }));
  };

  const handleStreamEvent = useCallback((event: StreamEvent) => {
    switch (event.type) {
      case 'log':
        setLogs(prev => [...prev, {
          id: logIdRef.current++,
          message: event.message,
          level: event.level,
          timestamp: new Date(),
        }]);
        break;
      case 'phase':
        if (event.status === 'started') {
          setActiveAgent(event.agent);
        }
        break;
      case 'stat_update':
        setStats(prev => ({ ...prev, [event.key]: event.value }));
        break;
      case 'file_progress':
        setFileStatuses(prev => {
          const existing = prev.find(f => f.filename === event.filename);
          if (existing) {
            return prev.map(f => f.filename === event.filename ? { ...f, ...event } : f);
          }
          return [...prev, event];
        });
        break;
    }
  }, []);

  const handleSubmit = async () => {
    if (totalFiles === 0) return;

    setIsProcessing(true);
    setLogs([]);
    setStats({ pages_scanned: 0, formulas_detected: 0, chunks_embedded: 0, blocks_generated: 0, exam_refs: 0 });
    setFileStatuses([]);
    logIdRef.current = 0;

    try {
      const newBlocks = await cheatsheetApi.addFilesToProject(
        projectId,
        files,
        concisenessLevel,
        pdfParser,
        existingBlockTitles,
        handleStreamEvent
      );

      if (newBlocks.length > 0) {
        onNewBlocks(newBlocks);
        // Reset and close after short delay
        setTimeout(() => {
          setFiles({ slides: [], exams: [], notes: [] });
          setIsProcessing(false);
          onClose();
        }, 1000);
      } else {
        setIsProcessing(false);
      }
    } catch (error: any) {
      setLogs(prev => [...prev, {
        id: logIdRef.current++,
        message: `Error: ${error.message}`,
        level: 'error',
        timestamp: new Date(),
      }]);
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    if (!isProcessing) {
      setFiles({ slides: [], exams: [], notes: [] });
      setLogs([]);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white p-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Supply Drop</h2>
              <p className="text-sm opacity-90">Add more materials to your cheatsheet</p>
            </div>
            <button
              onClick={handleClose}
              disabled={isProcessing}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(80vh-200px)]">
            {!isProcessing ? (
              <>
                {/* Upload Areas */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  {[
                    { key: 'slides' as const, icon: Presentation, label: 'Slides', color: 'blue' },
                    { key: 'exams' as const, icon: FileText, label: 'Exams', color: 'amber' },
                    { key: 'notes' as const, icon: BookOpen, label: 'Notes', color: 'emerald' },
                  ].map(({ key, icon: Icon, label, color }) => (
                    <div key={key} className="relative">
                      <input
                        type="file"
                        accept=".pdf"
                        multiple
                        onChange={handleFileChange(key)}
                        className="hidden"
                        id={`add-${key}`}
                      />
                      <label
                        htmlFor={`add-${key}`}
                        className={`flex flex-col items-center p-4 border-2 border-dashed rounded-xl cursor-pointer transition-colors
                          ${files[key].length > 0 
                            ? `border-${color}-400 bg-${color}-50` 
                            : 'border-gray-300 hover:border-gray-400'
                          }`}
                      >
                        <Icon className={`w-8 h-8 mb-2 ${files[key].length > 0 ? `text-${color}-500` : 'text-gray-400'}`} />
                        <span className="text-sm font-medium">{label}</span>
                        <span className="text-xs text-gray-500 mt-1">
                          {files[key].length > 0 ? `${files[key].length} file(s)` : 'Click to add'}
                        </span>
                      </label>
                      {files[key].length > 0 && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-bold flex items-center justify-center">
                          {files[key].length}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* File List */}
                {totalFiles > 0 && (
                  <div className="mb-6 max-h-32 overflow-y-auto">
                    {(['slides', 'exams', 'notes'] as const).map(category => (
                      files[category].map((file, idx) => (
                        <div key={`${category}-${idx}`} className="flex items-center justify-between py-1 px-2 bg-gray-50 rounded mb-1">
                          <span className="text-sm truncate flex-1">{file.name}</span>
                          <button
                            onClick={() => removeFile(category, idx)}
                            className="text-gray-400 hover:text-red-500 ml-2"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    ))}
                  </div>
                )}

                {/* PDF Parser Selection */}
                <div className="mb-6">
                  <label className="block text-sm font-medium mb-2 text-center text-gray-600">PDF Parser</label>
                  <div className="flex gap-3 justify-center">
                    {[
                      { value: 'paddle' as const, label: 'Paddle OCR', desc: 'Formula extraction' },
                      { value: 'pymupdf' as const, label: 'PyMuPDF', desc: 'Fast text' },
                    ].map(({ value, label, desc }) => (
                      <button
                        key={value}
                        onClick={() => setPdfParser(value)}
                        className={`py-2 px-4 rounded-lg border-2 transition-all text-sm ${
                          pdfParser === value
                            ? 'border-amber-500 bg-amber-50 text-amber-700'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-medium">{label}</div>
                        <div className="text-xs opacity-70">{desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              /* Processing View */
              <div className="space-y-4">
                {/* Agent Status */}
                <div className="flex justify-center gap-4 mb-4">
                  {(['vision', 'logic', 'layout'] as AgentType[]).map(agent => (
                    <div
                      key={agent}
                      className={`px-4 py-2 rounded-lg text-sm font-medium ${
                        activeAgent === agent
                          ? 'bg-amber-500 text-white animate-pulse'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {agent.charAt(0).toUpperCase() + agent.slice(1)}
                    </div>
                  ))}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="text-2xl font-bold text-blue-600">{stats.pages_scanned}</div>
                    <div className="text-xs text-blue-500">Pages</div>
                  </div>
                  <div className="bg-amber-50 rounded-lg p-3">
                    <div className="text-2xl font-bold text-amber-600">{stats.formulas_detected}</div>
                    <div className="text-xs text-amber-500">Formulas</div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-3">
                    <div className="text-2xl font-bold text-green-600">{stats.blocks_generated}</div>
                    <div className="text-xs text-green-500">New Blocks</div>
                  </div>
                </div>

                {/* Log Terminal */}
                <div className="bg-gray-900 rounded-lg p-3 h-40 overflow-y-auto font-mono text-xs">
                  {logs.map(log => (
                    <div
                      key={log.id}
                      className={`${
                        log.level === 'success' ? 'text-green-400' :
                        log.level === 'error' ? 'text-red-400' :
                        log.level === 'warning' ? 'text-yellow-400' :
                        'text-gray-300'
                      }`}
                    >
                      {log.message}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t p-4 flex justify-end gap-3">
            <button
              onClick={handleClose}
              disabled={isProcessing}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={totalFiles === 0 || isProcessing}
              className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:from-amber-600 hover:to-orange-600 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              {isProcessing ? 'Processing...' : `Drop ${totalFiles} file(s)`}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
