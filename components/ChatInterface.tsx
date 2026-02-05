import React, { useState, useRef, useEffect } from 'react';
import { chatWithBot } from '../services/geminiService';
import { ChatMessage } from '../types';

interface ChatInterfaceProps {
  gameContext: string; // Brief context of where the player is
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ gameContext }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const toggleChat = () => setIsOpen(!isOpen);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    const newMessages: ChatMessage[] = [...messages, { role: 'user', text: userMsg }];
    setMessages(newMessages);
    setIsLoading(true);

    // Prepare history for API, injecting game context as a system-like user note if needed, 
    // or just passing previous chat history.
    const apiHistory = newMessages.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    }));

    // Inject context into the last message or as a separate context prompt
    // For simplicity, we just append context to the user message for the AI's awareness
    const contextAwareMessage = `[Current Game Context: ${gameContext}] ${userMsg}`;

    try {
      // Fix: apiHistory is already in the correct format for chatWithBot
      const response = await chatWithBot(contextAwareMessage, apiHistory.slice(0, -1));
      
      setMessages(prev => [...prev, { role: 'model', text: response }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "I cannot answer that right now." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="mb-4 w-80 md:w-96 h-96 bg-fantasy-panel border border-fantasy-gold rounded-lg shadow-2xl flex flex-col overflow-hidden">
          <div className="bg-slate-900 p-3 border-b border-slate-700 flex justify-between items-center">
            <h3 className="text-fantasy-gold font-serif font-bold">Oracle</h3>
            <button onClick={toggleChat} className="text-slate-400 hover:text-white">&times;</button>
          </div>
          
          <div className="flex-grow overflow-y-auto p-4 space-y-3 bg-slate-900/80">
            {messages.length === 0 && (
              <p className="text-slate-500 text-sm text-center mt-10">Ask the Oracle for guidance...</p>
            )}
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-2 rounded text-sm ${msg.role === 'user' ? 'bg-fantasy-accent text-white' : 'bg-slate-700 text-slate-200'}`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-700 text-slate-200 p-2 rounded text-xs animate-pulse">
                  Consulting the spirits...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSend} className="p-3 bg-slate-900 border-t border-slate-700 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-grow bg-slate-800 border border-slate-600 rounded px-3 py-1 text-sm text-white focus:outline-none focus:border-fantasy-gold"
            />
            <button 
              type="submit" 
              disabled={isLoading}
              className="bg-fantasy-gold text-slate-900 px-3 py-1 rounded text-sm font-bold hover:bg-yellow-500 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      )}

      <button
        onClick={toggleChat}
        className="bg-fantasy-gold hover:bg-yellow-500 text-slate-900 p-4 rounded-full shadow-lg transition-transform transform hover:scale-105"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      </button>
    </div>
  );
};

export default ChatInterface;