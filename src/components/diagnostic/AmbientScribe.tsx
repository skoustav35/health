'use client';

import React, { useState } from 'react';

export function AmbientScribe() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [language, setLanguage] = useState('en-IN');
  const [supportError, setSupportError] = useState<string | null>(null);
  
  const handleRecordToggle = () => {
    if (isRecording) {
      setIsRecording(false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const win = window as unknown as Window & { currentRecognition?: any };
      if (win.currentRecognition) {
        win.currentRecognition.stop();
      }
    } else {
      setIsRecording(true);
      setTranscript('');
      
      const win = window as unknown as Window & {
        SpeechRecognition: typeof window.SpeechRecognition;
        webkitSpeechRecognition: typeof window.SpeechRecognition;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        currentRecognition: any;
      };
      const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
      
      if (SpeechRecognition) {
        setSupportError(null);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const recognition = new SpeechRecognition() as any;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = language;
        
        recognition.onresult = (event: SpeechRecognitionEvent) => {
          let currentTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          setTranscript(currentTranscript);
        };
        
        recognition.onerror = (event: Event & { error?: string }) => {
          console.error("Speech recognition error", event.error);
          setIsRecording(false);
        };
        
        recognition.onend = () => {
          setIsRecording(false);
        };
        
        recognition.start();
        win.currentRecognition = recognition;
      } else {
        setSupportError('Speech recognition is not available in this browser. Use Chrome, Edge, or another Chromium browser.');
        setIsRecording(false);
      }
    }
  };

  return (
    <div className="w-full rounded-2xl overflow-hidden glass-strong border border-white/10 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-white font-bold text-lg flex items-center gap-2">
            Ambient AI Medical Scribe
            {isRecording && <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />}
          </h3>
          <p className="text-cyan-400/80 text-sm mt-1">Voice-to-SOAP translation</p>
        </div>
        <div className="flex items-center gap-4">
          <select 
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={isRecording}
            className="bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white/80 focus:outline-none focus:border-cyan-500/50 disabled:opacity-50"
          >
            <option value="en-IN">English (India)</option>
            <option value="hi-IN">Hindi (हिंदी)</option>
            <option value="te-IN">Telugu (తెలుగు)</option>
            <option value="ta-IN">Tamil (தமிழ்)</option>
            <option value="mr-IN">Marathi (मराठी)</option>
            <option value="bn-IN">Bengali (বাংলা)</option>
          </select>
          <div className="bg-black/50 backdrop-blur-md rounded-lg px-3 py-1.5 text-xs text-white/80 border border-white/10">
            Costs 2 Credits
          </div>
        </div>
      </div>

      <div className="flex gap-4 items-center">
        <button
          onClick={handleRecordToggle}
          className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
            isRecording 
              ? 'bg-red-500/20 text-red-400 border-2 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] scale-105' 
              : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50 hover:bg-cyan-500/30 hover:scale-105'
          }`}
        >
          <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24">
            {isRecording ? (
              <rect x="7" y="7" width="10" height="10" rx="2" />
            ) : (
              <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5-3c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
            )}
          </svg>
        </button>
        <div className="flex-1">
          <p className="text-white/60 text-sm">
            {isRecording 
              ? `Listening to consultation in ${language}... (Web Speech API)` 
              : "Click to start recording patient consultation."}
          </p>
        </div>
      </div>

      {supportError ? (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          {supportError}
        </div>
      ) : null}

        <div className="mt-4 p-4 bg-white/5 border border-white/10 rounded-xl">
          <h4 className="text-cyan-400 text-xs uppercase tracking-wider mb-2">Generated SOAP Note</h4>
          <p className="text-white/80 text-sm leading-relaxed">{transcript || 'Listening...'}</p>
          {!isRecording && transcript && (
            <button className="mt-3 px-4 py-2 w-full bg-gradient-to-r from-cyan-500 to-violet-500 hover:from-cyan-400 hover:to-violet-400 text-white rounded-lg font-medium shadow-[0_0_20px_rgba(34,211,238,0.2)] transition-all">
              Save to Case History
            </button>
          )}
        </div>
    </div>
  );
}
