export interface GameState {
  inventory: string[];
  quest: string;
  history: ChatMessage[];
  characterDescription: string;
  location: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface StoryResponse {
  narrative: string;
  choices: string[];
  inventoryUpdates?: {
    add?: string[];
    remove?: string[];
  };
  questUpdate?: string;
  visualDescription?: string;
  characterDescriptionUpdate?: string;
  locationUpdate?: string;
}

export enum ImageSize {
  Size1K = '1K',
  Size2K = '2K',
  Size4K = '4K'
}

export interface ImageConfig {
  size: ImageSize;
}