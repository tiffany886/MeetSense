import React from 'react';
import { Meeting, MeetingStatus } from '../types';
import { Calendar, Clock, ChevronRight, Loader2, FileAudio } from 'lucide-react';
import { motion } from 'motion/react';

interface MeetingListProps {
  meetings: Meeting[];
  onSelect: (meeting: Meeting) => void;
  selectedId?: string;
}

export function MeetingList({ meetings, onSelect, selectedId }: MeetingListProps) {
  return (
    <div className="py-4">
      <div className="px-6 mb-4">
        <h2 className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-mono font-bold">
          Archive Records
        </h2>
      </div>
      <div className="space-y-0.5">
        {meetings.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-600 text-[10px] font-mono leading-relaxed">
            SYSTEM CACHE EMPTY
          </div>
        ) : (
          meetings.map((meeting) => (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key={meeting.id}
              onClick={() => onSelect(meeting)}
              className={`w-full group flex items-start gap-3 px-6 py-4 transition-all hover:bg-white/5 border-l-4 ${
                selectedId === meeting.id ? 'bg-accent-blue/10 border-accent-blue' : 'border-transparent'
              }`}
            >
              <div className={`mt-0.5 p-1.5 rounded ${selectedId === meeting.id ? 'text-accent-blue' : 'text-slate-500 group-hover:text-slate-300'}`}>
                <FileAudio className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-medium truncate transition-colors ${selectedId === meeting.id ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>
                    {meeting.title || 'Incomplete Capture'}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-600 mt-1 flex items-center gap-3">
                  <span>{new Date(meeting.createdAt).toLocaleDateString()}</span>
                  <span className="uppercase flex items-center gap-1">
                    {meeting.status === MeetingStatus.PROCESSING && <Loader2 className="w-2 h-2 animate-spin" />}
                    {meeting.status}
                  </span>
                </div>
              </div>
            </motion.button>
          ))
        )}
      </div>
    </div>
  );
}
