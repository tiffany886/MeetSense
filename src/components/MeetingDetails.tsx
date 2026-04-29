import React from 'react';
import { Meeting, Transcript, Summary } from '../types';
import { FileText, ListChecks, MessageSquare, Sparkles, Activity } from 'lucide-react';
import { motion } from 'motion/react';

interface MeetingDetailsProps {
  meeting: Meeting;
  transcript?: Transcript | null;
  summary?: Summary | null;
}

export function MeetingDetails({ meeting, transcript, summary }: MeetingDetailsProps) {
  return (
    <div className="h-full grid grid-cols-[1fr_340px] overflow-hidden">
      {/* Transcript Panel (Left) */}
      <section className="flex flex-col border-r border-border-subtle overflow-hidden bg-white">
        <div className="px-6 py-4 border-b border-border-subtle bg-slate-50/50 flex justify-between items-center shrink-0">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
            <Activity className="w-3 h-3" /> Digital Transcription Lab
          </span>
          <div className="flex gap-1">
             {[...Array(5)].map((_, i) => (
                <div key={i} className="w-1 bg-accent-blue rounded-full" style={{ height: `${Math.random() * 12 + 4}px` }} />
             ))}
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
          {!transcript ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
              <LoaderCircle className="w-8 h-8 animate-spin" />
              <p className="text-xs font-mono uppercase tracking-widest">Awaiting Semantic Stream</p>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto space-y-8">
              {transcript.segments ? (
                transcript.segments.map((seg, i) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={i} 
                    className="flex gap-6 group"
                  >
                    <div className="w-16 shrink-0 pt-1">
                      <span className="text-[10px] font-mono text-slate-400 group-hover:text-accent-blue transition-colors">{seg.timestamp}</span>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-accent-blue uppercase tracking-wider mb-1">
                        {seg.speaker}
                      </div>
                      <p className="text-[14px] leading-relaxed text-slate-700">
                        {seg.text}
                      </p>
                    </div>
                  </motion.div>
                ))
              ) : (
                <p className="text-[15px] leading-relaxed text-slate-800 whitespace-pre-wrap font-sans">
                  {transcript.text}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Summary Panel (Right) */}
      <aside className="flex flex-col bg-slate-50/30 overflow-hidden">
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-6 border-b border-border-subtle bg-white">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
               <Sparkles className="w-3 h-3 text-accent-blue" /> Intelligence Summary
            </h2>
            
            {!summary ? (
              <div className="py-12 text-center text-slate-400 text-xs font-mono">
                PROCESSING INTEL...
              </div>
            ) : (
              <div className="space-y-6">
                <p className="text-sm text-slate-600 leading-relaxed font-medium">
                  {summary.overview}
                </p>
                
                <div className="flex flex-wrap gap-2">
                  {summary.keyPoints.slice(0, 3).map((_, i) => (
                    <span key={i} className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider border border-blue-100">
                      Insight {i + 1}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-6 space-y-8">
            <section>
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4">Key Insights</h3>
              <ul className="space-y-4">
                {summary?.keyPoints.map((point, index) => (
                  <motion.li 
                    initial={{ opacity: 0, x: 5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    key={index} 
                    className="text-sm text-slate-600 flex gap-3 leading-relaxed"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-blue mt-1.5 shrink-0" />
                    {point}
                  </motion.li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4">Action Pipeline</h3>
              <div className="space-y-3">
                {summary?.actionItems.map((item, index) => (
                  <motion.div 
                    initial={{ opacity: 0, x: 5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                    key={index}
                    className="flex gap-3 text-sm text-slate-700 group"
                  >
                    <span className="text-accent-blue font-bold shrink-0 mt-0.5 group-hover:translate-x-1 transition-transform">→</span>
                    <span>{item}</span>
                  </motion.div>
                ))}
              </div>
            </section>
          </div>
        </div>

        {/* Confidence Progress */}
        <div className="p-6 bg-slate-50 border-t border-border-subtle shrink-0">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">AI Confidence</span>
            <span className="text-[10px] font-mono font-bold text-blue-600">98.4%</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: '98.4%' }}
              className="bg-accent-blue h-full rounded-full" 
            />
          </div>
        </div>
      </aside>
    </div>
  );
}

function LoaderCircle(props: any) {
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
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
