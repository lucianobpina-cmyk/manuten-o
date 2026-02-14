
import React, { useState, useRef, useEffect } from 'react';
import { MaintenanceOrder, Part } from '../types.ts';
import { GoogleGenAI } from '@google/genai';

const hourOptions = ['00:15', '00:30', '01:00', '01:30', '02:00', '03:00', '04:00', '06:00', '08:00', '12:00', '12h+'];

interface MaintenanceFormProps {
  onSave: (order: MaintenanceOrder) => void;
  onUpdate: (order: MaintenanceOrder) => void;
  editingOrder: MaintenanceOrder | null;
  onCancel: () => void;
}

interface MediaSlot {
  type: 'photo' | 'video';
  data: string;
}

const MaintenanceForm: React.FC<MaintenanceFormProps> = ({ onSave, onUpdate, editingOrder, onCancel }) => {
  const [formData, setFormData] = useState({
    equipment: '',
    sector: '',
    problem: '',
    labor: '',
    estimatedHours: '01:00',
    period: 'Durante a semana'
  });
  const [parts, setParts] = useState<Part[]>([{ description: '', code: '' }]);
  const [mediaSlots, setMediaSlots] = useState<(MediaSlot | null)[]>([null, null, null]);
  
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [showSourcePicker, setShowSourcePicker] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<'photo' | 'video'>('photo');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (editingOrder) {
      setFormData({
        equipment: editingOrder.equipment,
        sector: editingOrder.sector,
        problem: editingOrder.problem,
        labor: editingOrder.labor,
        estimatedHours: editingOrder.estimatedHours,
        period: editingOrder.period
      });
      setParts(editingOrder.parts.length > 0 ? editingOrder.parts : [{ description: '', code: '' }]);
      
      const slots: (MediaSlot | null)[] = [null, null, null];
      let slotIdx = 0;
      editingOrder.photos.forEach(photo => {
        if (slotIdx < 3) slots[slotIdx++] = { type: 'photo', data: photo };
      });
      editingOrder.videos.forEach(video => {
        if (slotIdx < 3) slots[slotIdx++] = { type: 'video', data: video };
      });
      setMediaSlots(slots);
    } else {
      setFormData({ equipment: '', sector: '', problem: '', labor: '', estimatedHours: '01:00', period: 'Durante a semana' });
      setParts([{ description: '', code: '' }]);
      setMediaSlots([null, null, null]);
    }
  }, [editingOrder]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRecording]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePartChange = (index: number, field: keyof Part, value: string) => {
    const newParts = [...parts];
    newParts[index][field] = value;
    setParts(newParts);
  };

  const addPartField = () => setParts([...parts, { description: '', code: '' }]);
  const removePartField = (index: number) => {
    if (parts.length > 1) setParts(parts.filter((_, i) => i !== index));
    else setParts([{ description: '', code: '' }]);
  };

  const handleSlotClick = (index: number) => {
    setActiveSlotIndex(index);
    setShowSourcePicker(true);
  };

  const openCamera = async (mode: 'photo' | 'video') => {
    setShowSourcePicker(false);
    setCameraMode(mode);
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }, 
        audio: true 
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      alert("Erro ao acessar câmera. Verifique as permissões.");
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
    setIsCameraOpen(false);
    setIsRecording(false);
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current && activeSlotIndex !== null) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const imageData = canvasRef.current.toDataURL('image/jpeg');
        updateSlot(activeSlotIndex, { type: 'photo', data: imageData });
        stopCamera();
      }
    }
  };

  const startRecording = () => {
    if (streamRef.current) {
      chunksRef.current = [];
      const recorder = new MediaRecorder(streamRef.current);
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/mp4' });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string' && activeSlotIndex !== null) {
            updateSlot(activeSlotIndex, { type: 'video', data: reader.result });
          }
        };
        reader.readAsDataURL(blob);
        stopCamera();
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) mediaRecorderRef.current.stop();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeSlotIndex !== null) {
      const type: 'photo' | 'video' = file.type.startsWith('video') ? 'video' : 'photo';
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          updateSlot(activeSlotIndex, { type, data: reader.result });
        }
      };
      reader.readAsDataURL(file);
      setShowSourcePicker(false);
    }
  };

  const updateSlot = (index: number, content: MediaSlot | null) => {
    const newSlots = [...mediaSlots];
    newSlots[index] = content;
    setMediaSlots(newSlots);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const photos = mediaSlots.filter(s => s?.type === 'photo').map(s => s!.data);
    const videos = mediaSlots.filter(s => s?.type === 'video').map(s => s!.data);

    if (editingOrder) {
      const updatedOrder: MaintenanceOrder = {
        ...editingOrder,
        ...formData,
        parts: parts.filter(p => p.description || p.code),
        photos,
        videos,
      };
      onUpdate(updatedOrder);
    } else {
      const newOrder: MaintenanceOrder = {
        id: Date.now().toString(),
        ...formData,
        parts: parts.filter(p => p.description || p.code),
        photos,
        videos,
        timestamp: new Date(),
        status: 'pending'
      };
      onSave(newOrder);
    }

    setFormData({ equipment: '', sector: '', problem: '', labor: '', estimatedHours: '01:00', period: 'Durante a semana' });
    setParts([{ description: '', code: '' }]);
    setMediaSlots([null, null, null]);
    setAiSuggestion(null);
  };

  const analyzeProblemWithAI = async () => {
    if (!formData.problem) return;
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Como técnico industrial, analise o seguinte problema e sugira causas e ferramentas: "${formData.problem}"`,
        config: { temperature: 0.7 }
      });
      setAiSuggestion(response.text || "Sem retorno da análise.");
    } catch (error) {
      console.error(error);
      setAiSuggestion("Falha na comunicação com o sistema de IA.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-10 pb-20">
      <form onSubmit={handleSubmit} className="space-y-10">
        <section className="bg-slate-900/50 border border-slate-800 p-8 rounded-3xl space-y-8 shadow-xl">
          <h3 className="text-orange-500 font-bold uppercase tracking-widest text-sm flex items-center gap-2">
            <span className="w-1 h-4 bg-orange-500 rounded-full"></span>
            Evidências Técnicas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {mediaSlots.map((slot, idx) => (
              <div key={idx} className="relative aspect-video bg-slate-950 border-2 border-dashed border-slate-800 rounded-2xl overflow-hidden group hover:border-orange-500/50 transition-all flex items-center justify-center">
                {slot ? (
                  <>
                    {slot.type === 'photo' ? (
                      <img src={slot.data} className="w-full h-full object-cover" alt="Evidência" />
                    ) : (
                      <video src={slot.data} className="w-full h-full object-cover" />
                    )}
                    <button type="button" onClick={() => updateSlot(idx, null)} className="absolute top-2 right-2 p-2 bg-red-600/80 hover:bg-red-600 rounded-lg text-white shadow-lg backdrop-blur-sm transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7" /></svg>
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => handleSlotClick(idx)} className="text-slate-600 hover:text-orange-500 flex flex-col items-center transition-colors">
                    <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    <span className="text-[10px] font-black uppercase tracking-widest">Adicionar</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="bg-slate-900/50 border border-slate-800 p-8 rounded-3xl space-y-6 shadow-xl">
          <h3 className="text-orange-500 font-bold uppercase tracking-widest text-sm flex items-center gap-2">
            <span className="w-1 h-4 bg-orange-500 rounded-full"></span>
            Identificação da Ordem de Serviço
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <input name="equipment" value={formData.equipment} onChange={handleInputChange} placeholder="Equipamento / Máquina" className="bg-slate-950 border border-slate-800 rounded-xl p-4 outline-none focus:border-orange-500 transition-colors" required />
            <input name="sector" value={formData.sector} onChange={handleInputChange} placeholder="Setor / Local" className="bg-slate-950 border border-slate-800 rounded-xl p-4 outline-none focus:border-orange-500 transition-colors" required />
            <textarea name="problem" value={formData.problem} onChange={handleInputChange} placeholder="Descrição Detalhada da Ocorrência" className="bg-slate-950 border border-slate-800 rounded-xl p-4 h-32 md:col-span-2 outline-none focus:border-orange-500 transition-colors resize-none" required />
          </div>
          <button type="button" onClick={analyzeProblemWithAI} className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-2 transition-colors">
             <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 10-2 0h-1a1 1 0 100 2h1a1 1 0 102 0zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 10-2 0H2a1 1 0 100 2h1a1 1 0 102 0zM8 16v-1a1 1 0 10-2 0v1a1 1 0 102 0zM13.464 15.05a1 1 0 00-1.414 1.414l.707.707a1 1 0 001.414-1.414l-.707-.707zM17 10a1 1 0 00-1-1h-1a1 1 0 100 2h1a1 1 0 001-1z" /></svg>
             {isAnalyzing ? "Gemini está analisando..." : "Consultar diagnóstico inteligente"}
          </button>
          {aiSuggestion && (
            <div className="p-5 bg-indigo-900/20 border border-indigo-800/40 rounded-2xl text-[13px] text-indigo-200 whitespace-pre-wrap leading-relaxed shadow-inner">
              <span className="block text-[10px] font-black uppercase text-indigo-400 mb-2 tracking-widest">Sugestão Técnica Gemini</span>
              {aiSuggestion}
            </div>
          )}
        </section>

        <section className="bg-slate-900/50 border border-slate-800 p-8 rounded-3xl space-y-6 shadow-xl">
          <h3 className="text-orange-500 font-bold uppercase tracking-widest text-sm">Recursos e Prazos</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <input name="labor" value={formData.labor} onChange={handleInputChange} placeholder="Técnico Alocado" className="bg-slate-950 border border-slate-800 rounded-xl p-4 outline-none focus:border-orange-500 transition-colors" />
            <select name="estimatedHours" value={formData.estimatedHours} onChange={handleInputChange} className="bg-slate-950 border border-slate-800 rounded-xl p-4 outline-none focus:border-orange-500 transition-colors">
              <option disabled>Duração Estimada</option>
              {hourOptions.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
            <select name="period" value={formData.period} onChange={handleInputChange} className="bg-slate-950 border border-slate-800 rounded-xl p-4 outline-none focus:border-orange-500 transition-colors">
              <option>Durante a semana</option>
              <option>Final de semana</option>
              <option>Parada programada</option>
            </select>
          </div>
        </section>

        <section className="bg-slate-900/50 border border-slate-800 p-8 rounded-3xl space-y-6 shadow-xl">
           <div className="flex justify-between items-center">
            <h3 className="text-orange-500 font-bold uppercase tracking-widest text-sm">Lista de Peças e Consumíveis</h3>
            <button type="button" onClick={addPartField} className="text-[10px] font-black uppercase text-orange-500 bg-orange-500/10 border border-orange-500/30 px-4 py-2 rounded-xl hover:bg-orange-500 hover:text-white transition-all">Novo Item</button>
           </div>
           <div className="space-y-3">
             {parts.map((p, idx) => (
               <div key={idx} className="flex gap-3 group">
                 <input value={p.description} onChange={(e) => handlePartChange(idx, 'description', e.target.value)} placeholder="Descrição da Peça" className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm focus:border-orange-500 transition-colors" />
                 <input value={p.code} onChange={(e) => handlePartChange(idx, 'code', e.target.value)} placeholder="Cód/Tag" className="w-36 bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm font-mono focus:border-orange-500 transition-colors" />
                 <button type="button" onClick={() => removePartField(idx)} className="text-slate-600 hover:text-red-500 transition-colors p-2">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7" /></svg>
                 </button>
               </div>
             ))}
           </div>
        </section>

        <div className="flex gap-4">
          {editingOrder && (
            <button type="button" onClick={onCancel} className="flex-1 py-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-black rounded-2xl shadow-xl transition-all text-sm uppercase tracking-widest">
              Cancelar Edição
            </button>
          )}
          <button type="submit" className="flex-[2] py-5 bg-orange-600 hover:bg-orange-500 text-white font-black rounded-2xl shadow-xl shadow-orange-600/20 transition-all text-sm uppercase tracking-widest active:scale-[0.98]">
             {editingOrder ? 'Salvar Alterações na OS' : 'Abrir Ordem de Serviço'}
          </button>
        </div>
      </form>

      {/* Media Source Picker */}
      {showSourcePicker && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md" onClick={() => setShowSourcePicker(false)}>
            <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-3xl p-8 space-y-6" onClick={e => e.stopPropagation()}>
              <h4 className="text-center font-bold uppercase tracking-widest text-slate-400">Capturar Evidência</h4>
              <div className="grid gap-4">
                <button type="button" onClick={() => openCamera('photo')} className="flex items-center gap-4 p-5 bg-slate-950 border border-slate-800 rounded-2xl hover:border-orange-500 group transition-colors">
                  <div className="p-3 bg-orange-600/10 rounded-xl text-orange-500 group-hover:bg-orange-600 group-hover:text-white transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  </div>
                  <span className="font-bold text-slate-300">Foto Industrial</span>
                </button>
                <button type="button" onClick={() => openCamera('video')} className="flex items-center gap-4 p-5 bg-slate-950 border border-slate-800 rounded-2xl hover:border-indigo-500 group transition-colors">
                  <div className="p-3 bg-indigo-600/10 rounded-xl text-indigo-500 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                  </div>
                  <span className="font-bold text-slate-300">Vídeo Curto</span>
                </button>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="flex items-center gap-4 p-5 bg-slate-950 border border-slate-800 rounded-2xl hover:border-green-500 group transition-colors">
                  <div className="p-3 bg-green-600/10 rounded-xl text-green-500 group-hover:bg-green-600 group-hover:text-white transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  </div>
                  <span className="font-bold text-slate-300">Escolher Arquivo</span>
                </button>
              </div>
            </div>
          </div>
      )}

      {/* Camera Interface */}
      {isCameraOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950">
            <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl relative">
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
                <span className="text-xs font-black uppercase tracking-widest text-orange-500">
                  {isRecording ? `Gravando • ${recordingTime}s` : (cameraMode === 'photo' ? 'Câmera Fotográfica' : 'Gravador de Vídeo')}
                </span>
                <button type="button" onClick={stopCamera} className="p-2 hover:bg-slate-800 rounded-xl transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <div className="relative bg-black aspect-video flex items-center justify-center">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-contain" />
              </div>
              <div className="p-10 flex justify-center items-center gap-10 bg-slate-900/50">
                <button 
                  type="button" 
                  onClick={cameraMode === 'photo' ? takePhoto : (isRecording ? stopRecording : startRecording)} 
                  className={`w-20 h-20 rounded-full border-4 border-white/20 flex items-center justify-center shadow-2xl transform active:scale-90 transition-all ${
                    isRecording ? 'bg-red-600 animate-pulse' : (cameraMode === 'photo' ? 'bg-orange-600' : 'bg-indigo-600')
                  }`}
                >
                   <div className={`w-8 h-8 rounded-full ${isRecording ? 'bg-white rounded-sm w-6 h-6' : 'bg-white/90'}`}></div>
                </button>
              </div>
              <canvas ref={canvasRef} className="hidden" />
            </div>
          </div>
      )}
      <input type="file" hidden ref={fileInputRef} onChange={handleFileUpload} accept="image/*,video/*" />
    </div>
  );
};

export default MaintenanceForm;
