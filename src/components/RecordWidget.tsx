import React, { useState, useEffect, useRef } from 'react';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { Mic, Square, Save, Loader2, Disc, Upload, X, FileAudio, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface RecordWidgetProps {
  onSave: (payload: { blob?: Blob; text?: string }, title: string) => Promise<void>;
  isProcessing: boolean;
}

export function RecordWidget({ onSave, isProcessing }: RecordWidgetProps) {
  const { isRecording, startRecording, stopRecording, audioBlob, audioUrl, reset, setAudioBlob, setAudioUrl } = useAudioRecorder() as any;
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(0);
  const [textInput, setTextInput] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => setDuration(d => d + 1), 1000);
    } else {
      setDuration(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSave = async () => {
    const finalTitle = title || `Session ${new Date().toLocaleTimeString()}`;
    if (textInput) {
      await onSave({ text: textInput }, finalTitle);
      handleReset();
    } else if (audioBlob) {
      await onSave({ blob: audioBlob }, finalTitle);
      handleReset();
    }
  };

  const handleReset = () => {
    reset();
    setTextInput(null);
    setTitle('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (file.type.startsWith('audio/')) {
      setAudioBlob(file);
      setAudioUrl(URL.createObjectURL(file));
      setTextInput(null);
      if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
    } else if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setTextInput(e.target?.result as string);
        setAudioBlob(null);
        setAudioUrl(null);
        if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
      };
      reader.readAsText(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <div 
      className={`bg-white border rounded-xl overflow-hidden shadow-sm transition-all ${isDragging ? 'border-accent-blue ring-4 ring-accent-blue/10 scale-[1.02]' : 'border-border-subtle'}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="p-4 border-b border-border-subtle bg-slate-50 flex justify-between items-center shrink-0">
         <div className="flex items-center gap-4">
           {isRecording ? (
             <div className="bg-red-50 text-red-500 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-2 border border-red-100">
               <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
               Recording live
             </div>
           ) : (
             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
               {isDragging ? 'Relinquish File' : 'Acoustic Input Ready'}
             </span>
           )}
         </div>
         <span className="text-xs font-mono font-bold text-slate-500">{formatTime(duration)}</span>
      </div>

      <div className="p-8">
        {!audioBlob && !textInput ? (
          <div className="flex flex-col items-center gap-6">
             <div className="flex items-end gap-1 h-12 mb-2">
                {[...Array(12)].map((_, i) => (
                  <motion.div 
                    key={i} 
                    animate={isRecording ? { height: [12, 40, 18, 30, 12] } : { height: 8 }}
                    transition={isRecording ? { repeat: Infinity, duration: 0.8, delay: i * 0.05 } : {}}
                    className="w-1.5 bg-accent-blue/30 rounded-full"
                  />
                ))}
             </div>

            <div className="flex items-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={isRecording ? stopRecording : startRecording}
                className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all ${
                  isRecording 
                    ? 'bg-red-500 text-white shadow-red-200' 
                    : 'bg-accent-blue text-white hover:bg-blue-600 shadow-blue-200'
                }`}
              >
                {isRecording ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-5 h-5" />}
              </motion.button>

              {!isRecording && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-14 h-14 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center border border-slate-200 hover:bg-slate-200 transition-all shadow-sm"
                >
                  <Upload className="w-5 h-5" />
                </motion.button>
              )}
            </div>

            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="audio/*,.txt" 
              className="hidden" 
            />

            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center">
              {isRecording ? 'Terminate Stream' : 'Initialize Capture or Import (Audio/Text)'}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {textInput ? (
                  <FileText className="w-4 h-4 text-accent-blue" />
                ) : (
                  <FileAudio className="w-4 h-4 text-accent-blue" />
                )}
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  {textInput ? 'Document Ready' : 'Intel Package Ready'}
                </span>
              </div>
              <button 
                onClick={handleReset}
                className="text-slate-400 hover:text-red-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            {textInput && (
              <div className="bg-slate-50 border border-slate-200 rounded p-3 text-[10px] text-slate-500 font-mono line-clamp-3">
                {textInput}
              </div>
            )}
            
            <input 
              type="text"
              placeholder="Assign session name..."
              value={title || ''}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded px-4 py-3 text-sm text-text-primary focus:ring-1 focus:ring-accent-blue focus:outline-none transition-all"
            />

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={handleReset}
                className="py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors border border-transparent"
                disabled={isProcessing}
              >
                Discard
              </button>
              <button
                onClick={handleSave}
                disabled={isProcessing}
                className="py-3 bg-accent-blue hover:bg-blue-600 text-white rounded font-bold text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-blue-100 disabled:opacity-50"
              >
                {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : <CustomLibraryIcon className="w-3 h-3" />}
                Sync Intel
              </button>
            </div>
          </div>
        )}
      </div>
      
      <div className="px-6 py-3 bg-slate-50 border-t border-border-subtle flex justify-between items-center">
        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Encrypted Tunnel</span>
        <div className="flex gap-0.5">
           {[...Array(4)].map((_, i) => <div key={i} className="w-1.5 h-1.5 bg-slate-200 rounded-sm" />)}
        </div>
      </div>
    </div>
  );
}

function CustomLibraryIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m16 6 4 14" />
      <path d="M12 6v14" />
      <path d="M8 8v12" />
      <path d="M4 4v16" />
    </svg>
  );
}
