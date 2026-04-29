/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, User } from 'firebase/auth';
import { collection, query, where, orderBy, onSnapshot, addDoc, doc, updateDoc, setDoc } from 'firebase/firestore';
import { Meeting, MeetingStatus, Transcript, Summary } from './types';
import { MeetingList } from './components/MeetingList';
import { MeetingDetails } from './components/MeetingDetails';
import { RecordWidget } from './components/RecordWidget';
import { transcribeAudio, summarizeTranscript } from './lib/gemini';
import { LogIn, Mic2, LayoutDashboard, History, Settings, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { OperationType, handleFirestoreError } from './lib/firebase';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [activeTab, setActiveTab] = useState<'record' | 'history'>('record');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Per-meeting data
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      setMeetings([]);
      return;
    }

    const q = query(
      collection(db, 'meetings'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Meeting));
      setMeetings(docs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'meetings');
    });

    return unsubscribe;
  }, [user]);

  useEffect(() => {
    if (!selectedMeeting) {
      setTranscript(null);
      setSummary(null);
      return;
    }

    // Subscribe to transcript
    const qTranscript = query(
      collection(db, 'transcripts'),
      where('meetingId', '==', selectedMeeting.id),
      where('userId', '==', user.uid)
    );
    const unsubTranscript = onSnapshot(qTranscript, (snapshot) => {
      if (!snapshot.empty) {
        setTranscript({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Transcript);
      } else {
        setTranscript(null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `transcripts/${selectedMeeting.id}`);
    });

    // Subscribe to summary
    const qSummary = query(
      collection(db, 'summaries'),
      where('meetingId', '==', selectedMeeting.id),
      where('userId', '==', user.uid)
    );
    const unsubSummary = onSnapshot(qSummary, (snapshot) => {
      if (!snapshot.empty) {
        setSummary({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Summary);
      } else {
        setSummary(null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `summaries/${selectedMeeting.id}`);
    });

    return () => {
      unsubTranscript();
      unsubSummary();
    };
  }, [selectedMeeting]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Login failed:", err);
    }
  };

  const handleSaveMeeting = async (payload: { blob?: Blob, text?: string }, title: string) => {
    if (!user) return;
    setIsProcessing(true);

    try {
      // 1. Create Meeting Record
      const meetingData = {
        title,
        createdAt: new Date().toISOString(),
        status: MeetingStatus.PROCESSING,
        userId: user.uid
      };
      const meetingRef = await addDoc(collection(db, 'meetings'), meetingData).catch(e => handleFirestoreError(e, OperationType.CREATE, 'meetings'));
      if (!meetingRef) return;
      const meetingId = meetingRef.id;

      const processTranscription = async (transcriptionText: string) => {
        await addDoc(collection(db, 'transcripts'), {
          meetingId,
          userId: user.uid,
          text: transcriptionText,
          createdAt: new Date().toISOString()
        }).catch(e => handleFirestoreError(e, OperationType.CREATE, 'transcripts'));

        // 4. Summarize
        const summaryData = await summarizeTranscript(transcriptionText);
        
        await addDoc(collection(db, 'summaries'), {
          meetingId,
          userId: user.uid,
          ...summaryData,
          createdAt: new Date().toISOString()
        }).catch(e => handleFirestoreError(e, OperationType.CREATE, 'summaries'));

        // 5. Update Meeting Status
        await updateDoc(doc(db, 'meetings', meetingId), {
          status: MeetingStatus.COMPLETED
        }).catch(e => handleFirestoreError(e, OperationType.UPDATE, `meetings/${meetingId}`));

        setIsProcessing(false);
        setActiveTab('history');
        setSelectedMeeting({ id: meetingId, ...meetingData, status: MeetingStatus.COMPLETED });
      };

      if (payload.text) {
        // Direct text path
        await processTranscription(payload.text);
      } else if (payload.blob) {
        // Audio path
        const reader = new FileReader();
        reader.readAsDataURL(payload.blob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          try {
            const transcriptionText = await transcribeAudio(base64Audio, payload.blob!.type);
            await processTranscription(transcriptionText);
          } catch (err) {
            console.error("AI Processing failed:", err);
            await updateDoc(doc(db, 'meetings', meetingId), {
              status: MeetingStatus.FAILED
            });
            setIsProcessing(false);
          }
        };
      }
    } catch (err) {
      console.error("Failed to save meeting:", err);
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen bg-bg-light flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-accent-blue" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen bg-bg-light flex flex-col items-center justify-center p-6 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md space-y-8"
        >
          <div className="w-20 h-20 bg-sidebar-dark rounded-3xl flex items-center justify-center mx-auto border border-zinc-800 shadow-2xl">
            <Mic2 className="w-10 h-10 text-accent-blue" />
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight text-text-primary font-sans">MeetSense AI</h1>
            <p className="text-text-secondary font-mono text-xs uppercase tracking-widest leading-relaxed">
              Geometric Balance & Automated Summarization
            </p>
          </div>
          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-sidebar-dark text-white px-8 py-4 rounded-xl font-bold text-sm tracking-widest uppercase transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <LogIn className="w-4 h-4" />
            Authenticate Session
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-bg-light text-text-primary grid grid-cols-[240px_1fr] grid-rows-[64px_1fr] overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="row-span-2 bg-sidebar-dark text-white flex flex-col">
        <div className="p-6">
          <div className="text-xl font-bold tracking-tight mb-8">
            MeetSense <span className="text-accent-blue">PRO</span>
          </div>
          
          <div className="space-y-1">
            <button 
              onClick={() => { setActiveTab('record'); setSelectedMeeting(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors rounded-lg ${activeTab === 'record' ? 'bg-accent-blue/10 text-white border-l-4 border-accent-blue' : 'text-slate-400 hover:text-white'}`}
            >
              <Mic2 className="w-4 h-4" /> 
              Current Session
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors rounded-lg ${activeTab === 'history' ? 'bg-accent-blue/10 text-white border-l-4 border-accent-blue' : 'text-slate-400 hover:text-white'}`}
            >
              <History className="w-4 h-4" />
              Recent Transcripts
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar border-t border-slate-800">
          <MeetingList 
            meetings={meetings} 
            onSelect={(m) => {
              setSelectedMeeting(m);
              setActiveTab('history');
            }} 
            selectedId={selectedMeeting?.id}
          />
        </div>

        <div className="mt-auto p-6 border-t border-slate-700">
          <div className="text-[10px] text-slate-500 uppercase mb-2 tracking-widest">Connected Developer</div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-accent-blue flex items-center justify-center text-xs font-bold font-mono">
              {user.displayName?.split(' ').map(n => n[0]).join('') || user.email?.[0].toUpperCase()}
            </div>
            <div className="text-sm truncate max-w-[120px] font-medium text-slate-200">
              {user.displayName || user.email}
            </div>
          </div>
        </div>
      </aside>

      {/* Header */}
      <header className="bg-white border-b border-border-subtle flex items-center justify-between px-8">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold text-text-primary">
            {selectedMeeting ? selectedMeeting.title : 'Live Session Capture'}
          </h1>
          {isProcessing && (
            <div className="bg-blue-100 text-accent-blue px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
              <Loader2 className="w-3 h-3 animate-spin" />
              AI Generating
            </div>
          )}
        </div>
        <div className="flex gap-3">
          <button className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-md text-text-primary hover:bg-slate-50 transition-colors uppercase tracking-widest">
            Export Summary
          </button>
          <button 
            onClick={() => auth.signOut()}
            className="px-4 py-2 text-xs font-semibold bg-sidebar-dark text-white rounded-md hover:bg-slate-800 transition-colors uppercase tracking-widest"
          >
            End Session
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="overflow-hidden">
        <AnimatePresence mode="wait">
          {!selectedMeeting && activeTab === 'record' ? (
            <div className="h-full flex items-center justify-center p-8 bg-slate-50">
              <div className="w-full max-w-md">
                <RecordWidget 
                  onSave={handleSaveMeeting}
                  isProcessing={isProcessing}
                />
              </div>
            </div>
          ) : selectedMeeting ? (
            <motion.div
              key="details"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full"
            >
              <MeetingDetails 
                meeting={selectedMeeting} 
                transcript={transcript}
                summary={summary}
              />
            </motion.div>
          ) : (
            <div className="h-full flex items-center justify-center bg-slate-50 text-text-secondary font-mono text-[10px] uppercase tracking-widest">
              Please initialize a context from the repository
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

