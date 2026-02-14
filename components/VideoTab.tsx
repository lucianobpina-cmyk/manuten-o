
import React, { useState, useEffect } from 'react';
import { generateVideo } from '../services/gemini';
import { GeneratedVideo } from '../types';

interface VideoTabProps {
  searchQuery?: string;
}

const VideoTab: React.FC<VideoTabProps> = ({ searchQuery = '' }) => {
  const [prompt, setPrompt] = useState('');
  const [videos, setVideos] = useState<GeneratedVideo[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasKey, setHasKey] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      // @ts-ignore
      const exists = await window.aistudio.hasSelectedApiKey();
      setHasKey(exists);
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    // @ts-ignore
    await window.aistudio.openSelectKey();
    setHasKey(true); // Assume success per guidelines
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true);

    try {
      const videoUrl = await generateVideo(prompt);
      const newVid: GeneratedVideo = {
        id: Date.now().toString(),
        url: videoUrl,
        prompt: prompt,
        status: 'completed',
        timestamp: new Date()
      };
      setVideos(prev => [newVid, ...prev]);
    } catch (error) {
      console.error(error);
      alert("Video generation failed or timed out. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredVideos = videos.filter(v => 
    v.prompt.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!hasKey) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
        <div className="max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-10 space-y-6 shadow-2xl">
          <div className="w-16 h-16 bg-indigo-600/20 text-indigo-400 rounded-2xl flex items-center justify-center mx-auto">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
          </div>
          <h2 className="text-2xl font-bold">API Key Selection Required</h2>
          <p className="text-slate-400">
            To use high-quality Veo video generation, you must select an API key from a paid Google Cloud project.
          </p>
          <div className="space-y-3">
            <button
              onClick={handleSelectKey}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-bold transition-all shadow-lg shadow-indigo-600/20"
            >
              Select API Key
            </button>
            <a 
              href="https://ai.google.dev/gemini-api/docs/billing" 
              target="_blank" 
              className="text-xs text-slate-500 hover:text-slate-400 underline block"
            >
              Learn about billing and project setup
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-8 space-y-8 max-w-5xl mx-auto w-full">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
          <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></span>
          Veo 3.1 Fast - Video Generator
        </h3>
        <div className="flex gap-4">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="A cinematic drone shot of neon Tokyo in the rain..."
            className="flex-1 bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-2xl px-6 outline-none transition-all shadow-inner"
            disabled={isGenerating}
          />
          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 rounded-2xl font-bold transition-all flex items-center gap-2 whitespace-nowrap shadow-lg shadow-indigo-600/20"
          >
            {isGenerating ? (
              <div className="flex items-center gap-3">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Creating Video...
              </div>
            ) : 'Generate'}
          </button>
        </div>
        {isGenerating && (
          <div className="mt-4 p-4 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400 text-sm animate-pulse flex items-center gap-3">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Video generation can take 2-3 minutes. We are processing your request with Veo...
          </div>
        )}
      </div>

      <div className="space-y-6">
        {searchQuery && filteredVideos.length === 0 && videos.length > 0 && (
          <div className="text-center py-10 text-slate-500">
            <p>No videos matching "{searchQuery}"</p>
          </div>
        )}
        
        {filteredVideos.map((vid) => (
          <div key={vid.id} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-lg transition-transform hover:scale-[1.01]">
            <video 
              src={vid.url} 
              controls 
              className="w-full aspect-video bg-black"
              poster="https://picsum.photos/1280/720"
            />
            <div className="p-6">
              <p className="text-slate-200 font-medium mb-2">{vid.prompt}</p>
              <div className="flex items-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg>
                  Veo 3.1 Fast
                </span>
                <span>•</span>
                <span>720p 16:9</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VideoTab;
