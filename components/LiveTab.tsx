
import React, { useState, useEffect, useRef } from 'react';
// Import Modality from @google/genai to fix the missing name error
import { Modality } from '@google/genai';
import { getGeminiClient, encodePCM, decodeBase64, decodeAudioData } from '../services/gemini';

interface LiveTabProps {
  searchQuery?: string;
}

const LiveTab: React.FC<LiveTabProps> = ({ searchQuery = '' }) => {
  const [isActive, setIsActive] = useState(false);
  const [transcription, setTranscription] = useState<string[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);

  const startSession = async () => {
    try {
      const ai = getGeminiClient();
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmBlob = {
                data: encodePCM(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message) => {
            if (message.serverContent?.outputTranscription) {
              setTranscription(prev => [...prev, `AI: ${message.serverContent.outputTranscription.text}`]);
            }
            if (message.serverContent?.inputTranscription) {
              setTranscription(prev => [...prev, `You: ${message.serverContent.inputTranscription.text}`]);
            }

            const audioBase64 = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioBase64) {
              const outputCtx = audioContextRef.current!;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              
              const buffer = await decodeAudioData(
                decodeBase64(audioBase64),
                outputCtx,
                24000,
                1
              );
              
              const source = outputCtx.createBufferSource();
              source.buffer = buffer;
              source.connect(outputCtx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error("Live Error", e);
            stopSession();
          },
          onclose: () => {
            setIsActive(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          inputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
          },
          systemInstruction: 'You are a helpful and interactive conversational assistant.'
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (error) {
      console.error(error);
      alert("Could not access microphone or connect to Gemini Live.");
    }
  };

  const stopSession = () => {
    if (sessionRef.current) {
      setIsActive(false);
    }
  };

  const filteredTranscription = transcription.filter(line => 
    line.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col items-center justify-center p-8 space-y-12">
      <div className="relative">
        <div className={`w-48 h-48 rounded-full flex items-center justify-center transition-all duration-700 ${
          isActive 
            ? 'bg-indigo-600/20 shadow-[0_0_80px_rgba(79,70,229,0.3)] border-4 border-indigo-500' 
            : 'bg-slate-900 border-4 border-slate-800'
        }`}>
          {isActive ? (
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(i => (
                <div 
                  key={i} 
                  className="w-2 bg-indigo-400 rounded-full animate-pulse" 
                  style={{ 
                    height: `${20 + Math.random() * 60}px`,
                    animationDuration: `${0.5 + Math.random() * 0.5}s`
                  }} 
                />
              ))}
            </div>
          ) : (
            <svg className="w-16 h-16 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
          )}
        </div>
        
        {isActive && (
          <div className="absolute -top-4 -right-4">
            <span className="flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500"></span>
            </span>
          </div>
        )}
      </div>

      <div className="text-center space-y-4">
        <h2 className="text-3xl font-bold">{isActive ? 'Listening...' : 'Ready to Talk?'}</h2>
        <p className="text-slate-400 max-w-sm">Experience ultra-low latency multi-modal voice conversation powered by Gemini 2.5 Flash.</p>
        
        <button
          onClick={isActive ? stopSession : startSession}
          className={`px-12 py-4 rounded-2xl font-bold transition-all transform active:scale-95 shadow-xl ${
            isActive 
              ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/20' 
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'
          }`}
        >
          {isActive ? 'Stop Conversation' : 'Start Talking'}
        </button>
      </div>

      <div className="w-full max-w-2xl bg-slate-900/50 border border-slate-800 rounded-3xl p-6 h-48 overflow-y-auto shadow-inner">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Transcription</h4>
          {searchQuery && (
            <span className="text-[10px] text-indigo-400 font-mono">Filtered view</span>
          )}
        </div>
        <div className="space-y-2 text-sm">
          {filteredTranscription.map((line, i) => (
            <div key={i} className={`p-2 rounded-lg transition-colors ${line.startsWith('You') ? 'text-indigo-400 bg-indigo-500/5' : 'text-slate-300'}`}>
              {line}
            </div>
          ))}
          {filteredTranscription.length === 0 && (
            <span className="text-slate-600 italic">
              {searchQuery ? `No matches for "${searchQuery}"` : 'No activity yet.'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveTab;
