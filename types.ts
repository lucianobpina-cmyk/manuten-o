
export enum WorkspaceTab {
  MAINTENANCE = 'Ordem de Serviço',
  HISTORY = 'Histórico de OS',
  ANALYTICS = 'Indicadores'
}

export interface Part {
  description: string;
  code: string;
}

export interface MaintenanceOrder {
  id: string;
  equipment: string;
  sector: string;
  problem: string;
  labor: string;
  estimatedHours: string;
  period: string;
  parts: Part[];
  photos: string[]; // Base64 strings
  videos: string[]; // Base64 strings
  timestamp: Date;
  status: 'pending' | 'completed';
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: Date;
  // Added groundingUrls for search results
  groundingUrls?: { uri: string; title?: string }[];
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: Date;
}

export interface GeneratedVideo {
  id: string;
  url: string;
  prompt: string;
  status: 'pending' | 'completed';
  timestamp: Date;
}
