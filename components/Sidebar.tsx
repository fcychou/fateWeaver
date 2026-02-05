import React from 'react';

interface SidebarProps {
  inventory: string[];
  quest: string;
  location: string;
  isOpen: boolean;
  toggleSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ inventory, quest, location, isOpen, toggleSidebar }) => {
  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={`fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={toggleSidebar}
      />

      {/* Sidebar Content */}
      <div className={`
        fixed top-0 left-0 h-full w-64 bg-fantasy-panel border-r border-slate-700 
        transform transition-transform duration-300 ease-in-out z-50
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 md:static md:h-screen
      `}>
        <div className="p-6 flex flex-col h-full overflow-y-auto">
          <h1 className="text-2xl font-serif font-bold text-fantasy-gold mb-8 text-center">FateWeaver</h1>

          <div className="mb-8">
            <h2 className="text-sm uppercase tracking-wider text-slate-400 font-bold mb-3 border-b border-slate-700 pb-2">
              Current Location
            </h2>
            <p className="text-fantasy-text font-serif italic">{location || "Unknown"}</p>
          </div>

          <div className="mb-8">
            <h2 className="text-sm uppercase tracking-wider text-slate-400 font-bold mb-3 border-b border-slate-700 pb-2">
              Current Quest
            </h2>
            <div className="bg-slate-900/50 p-3 rounded border border-slate-700">
              <p className="text-fantasy-text text-sm leading-relaxed">{quest}</p>
            </div>
          </div>

          <div className="flex-grow">
            <h2 className="text-sm uppercase tracking-wider text-slate-400 font-bold mb-3 border-b border-slate-700 pb-2">
              Inventory
            </h2>
            {inventory.length === 0 ? (
              <p className="text-slate-600 text-sm italic">Your pockets are empty.</p>
            ) : (
              <ul className="space-y-2">
                {inventory.map((item, index) => (
                  <li key={index} className="flex items-center text-sm text-fantasy-text bg-slate-800 p-2 rounded">
                    <span className="w-2 h-2 bg-fantasy-gold rounded-full mr-3"></span>
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
          
          <div className="mt-auto pt-6 text-xs text-slate-500 text-center">
             Powered by Gemini 2.5 & 3.0
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;