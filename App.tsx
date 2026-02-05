import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import { generateStoryStep, generateSceneImage } from './services/geminiService';
import { GameState, StoryResponse, ImageSize } from './types';
import { INITIAL_INVENTORY, INITIAL_QUEST } from './constants';

const App: React.FC = () => {
  const [hasApiKey, setHasApiKey] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageSize, setImageSize] = useState<ImageSize>(ImageSize.Size1K);
  
  // Game State
  const [gameState, setGameState] = useState<GameState>({
    inventory: INITIAL_INVENTORY,
    quest: INITIAL_QUEST,
    history: [],
    characterDescription: "",
    location: "The Unknown"
  });

  const [currentNarrative, setCurrentNarrative] = useState<string>("Welcome, traveler. Your journey is about to begin. Choose your path.");
  const [currentChoices, setCurrentChoices] = useState<string[]>(["Begin the Adventure"]);
  const [currentImage, setCurrentImage] = useState<string | null>(null);

  // Scroll ref
  const bottomRef = useRef<HTMLDivElement>(null);

  // Initialize API Key check
  useEffect(() => {
    const checkKey = async () => {
      if ((window as any).aistudio && await (window as any).aistudio.hasSelectedApiKey()) {
        setHasApiKey(true);
      }
    };
    checkKey();
  }, []);

  const handleApiKeySelection = async () => {
    if ((window as any).aistudio) {
      await (window as any).aistudio.openSelectKey();
      // Assume success after closing dialog to avoid race conditions, as per guidelines
      setHasApiKey(true);
    }
  };

  const updateGameState = (response: StoryResponse) => {
    setGameState(prev => {
      const newInventory = [...prev.inventory];
      
      // Remove items
      response.inventoryUpdates?.remove?.forEach(item => {
        const idx = newInventory.indexOf(item);
        if (idx > -1) newInventory.splice(idx, 1);
      });
      
      // Add items
      response.inventoryUpdates?.add?.forEach(item => {
        if (!newInventory.includes(item)) newInventory.push(item);
      });

      return {
        ...prev,
        inventory: newInventory,
        quest: response.questUpdate || prev.quest,
        characterDescription: response.characterDescriptionUpdate || prev.characterDescription,
        location: response.locationUpdate || prev.location
      };
    });
  };

  const handleChoice = async (choice: string) => {
    if (isLoading) return;
    setIsLoading(true);

    // Prepare history for API (map from ChatMessage[] to API parts format)
    const apiHistory = gameState.history.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.text }]
    }));

    try {
      // 1. Generate Story
      const response = await generateStoryStep(apiHistory, choice);
      
      // Update Game State
      updateGameState(response);
      setCurrentNarrative(response.narrative);
      setCurrentChoices(response.choices);
      
      // Update history with the user choice AND model's response for next turn
      // Store in ChatMessage format
      setGameState(prev => ({
        ...prev,
        history: [
          ...prev.history,
          { role: 'user', text: choice },
          { role: 'model', text: JSON.stringify(response) } // Store the raw JSON response to maintain full context state
        ]
      }));

      // 2. Generate Image (Parallel)
      if (response.visualDescription) {
        setImageLoading(true);
        // Combine visual description with character description for consistency
        const fullPrompt = `Scene: ${response.visualDescription}. Character details: ${gameState.characterDescription || 'A mysterious adventurer'}.`;
        
        generateSceneImage(fullPrompt, imageSize)
          .then(img => {
            if (img) setCurrentImage(img);
          })
          .finally(() => setImageLoading(false));
      }

    } catch (error) {
      console.error("Game loop error:", error);
      setCurrentNarrative("A dark fog obscures your path. The world fails to render.");
    } finally {
      setIsLoading(false);
      // Scroll to top of new content
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!hasApiKey) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-fantasy-panel p-8 rounded-lg border border-fantasy-gold max-w-md w-full text-center">
          <h1 className="text-3xl font-serif text-fantasy-gold mb-4">FateWeaver</h1>
          <p className="text-slate-300 mb-6">
            To begin your journey and enable high-fidelity vision, you must provide a valid API Key.
          </p>
          <button 
            onClick={handleApiKeySelection}
            className="bg-fantasy-gold text-slate-900 px-6 py-3 rounded font-bold hover:bg-yellow-500 transition-colors w-full"
          >
            Select API Key
          </button>
          <div className="mt-4 text-xs text-slate-500">
            <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-300">
              Billing Information
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-fantasy-dark overflow-hidden">
      <Sidebar 
        isOpen={sidebarOpen} 
        toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        inventory={gameState.inventory}
        quest={gameState.quest}
        location={gameState.location}
      />

      {/* Main Content Area */}
      <main className="flex-1 h-screen overflow-y-auto relative flex flex-col">
        {/* Mobile Header */}
        <header className="md:hidden p-4 bg-fantasy-panel border-b border-slate-700 flex justify-between items-center sticky top-0 z-30">
          <h1 className="text-fantasy-gold font-serif font-bold">FateWeaver</h1>
          <button onClick={() => setSidebarOpen(true)} className="text-slate-300">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </header>

        <div className="max-w-4xl mx-auto w-full p-4 md:p-8 flex-grow flex flex-col pb-32">
          
          {/* Image Display */}
          <div className="w-full aspect-video bg-black rounded-lg mb-8 overflow-hidden border border-slate-700 shadow-xl relative group">
            {imageLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10">
                <div className="w-12 h-12 border-4 border-fantasy-gold border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
            {currentImage ? (
              <img src={currentImage} alt="Scene" className="w-full h-full object-cover transition-transform duration-1000 hover:scale-105" />
            ) : (
               <div className="w-full h-full flex items-center justify-center text-slate-600 bg-slate-900">
                 <span className="font-serif italic">Your imagination paints the scene...</span>
               </div>
            )}
            
            {/* Image Settings Overlay */}
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 p-2 rounded backdrop-blur-sm">
              <span className="text-xs text-slate-300 mr-2">Quality:</span>
              <select 
                value={imageSize} 
                onChange={(e) => setImageSize(e.target.value as ImageSize)}
                className="bg-slate-800 text-white text-xs border border-slate-600 rounded px-1"
              >
                <option value={ImageSize.Size1K}>1K</option>
                <option value={ImageSize.Size2K}>2K</option>
                <option value={ImageSize.Size4K}>4K</option>
              </select>
            </div>
          </div>

          {/* Narrative Text */}
          <div className="prose prose-invert prose-lg max-w-none mb-12 font-serif leading-relaxed text-slate-200">
            {isLoading ? (
               <div className="space-y-4 animate-pulse">
                 <div className="h-4 bg-slate-800 rounded w-3/4"></div>
                 <div className="h-4 bg-slate-800 rounded w-full"></div>
                 <div className="h-4 bg-slate-800 rounded w-5/6"></div>
               </div>
            ) : (
              currentNarrative.split('\n').map((para, i) => (
                <p key={i} className="mb-4">{para}</p>
              ))
            )}
          </div>

          <div ref={bottomRef}></div>
        </div>

        {/* Choices Sticky Footer */}
        <div className="sticky bottom-0 bg-gradient-to-t from-fantasy-dark via-fantasy-dark to-transparent p-4 md:p-8 pb-8 pt-12 mt-auto">
           <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-4 justify-center">
             {isLoading ? (
               <button disabled className="w-full md:w-auto px-8 py-3 bg-slate-800 text-slate-500 rounded border border-slate-700 cursor-not-allowed">
                 Weaving Fate...
               </button>
             ) : (
               currentChoices.map((choice, idx) => (
                 <button
                   key={idx}
                   onClick={() => handleChoice(choice)}
                   className="w-full md:w-auto px-6 py-3 bg-slate-800/90 hover:bg-fantasy-gold hover:text-slate-900 text-fantasy-text border border-fantasy-gold/30 rounded shadow-lg backdrop-blur-sm transition-all transform hover:-translate-y-1 font-sans font-bold text-sm tracking-wide"
                 >
                   {choice}
                 </button>
               ))
             )}
           </div>
        </div>

        <ChatInterface gameContext={`Narrative: ${currentNarrative.substring(0, 100)}... Location: ${gameState.location}`} />

      </main>
    </div>
  );
};

export default App;