import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, BookOpen, Network, Info, ChevronRight, Sparkles, History, ArrowLeft } from 'lucide-react';
import { searchCharacter, getRelationshipInsight, getThesaurusSuggestions, type BiblicalCharacter, type RelationshipInsight } from './services/geminiService';
import { RelationshipGraph } from './components/RelationshipGraph';
import { cn } from './lib/utils';

export default function App() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [character, setCharacter] = useState<BiblicalCharacter | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [insight, setInsight] = useState<RelationshipInsight | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [view, setView] = useState<'home' | 'detail' | 'insight'>('home');

  const [showInstallInfo, setShowInstallInfo] = useState(false);
  const [showShareInfo, setShowShareInfo] = useState(false);

  const appUrl = "https://ais-pre-r75dlgh4qndsvxayuuop6b-441998331067.europe-west2.run.app";

  const handleSearch = async (name: string) => {
    if (!name.trim()) return;
    setLoading(true);
    
    // Try to get from cache first
    try {
      const cacheRes = await fetch(`/api/characters/${encodeURIComponent(name)}`);
      if (cacheRes.ok) {
        const cachedData = await cacheRes.json();
        setCharacter(cachedData);
        setHistory(prev => Array.from(new Set([cachedData.name, ...prev])).slice(0, 5));
        const related = await getThesaurusSuggestions(cachedData.name);
        setSuggestions(related);
        setView('detail');
        setLoading(false);
        return;
      }
    } catch (e) {
      console.warn("Cache fetch failed", e);
    }

    const result = await searchCharacter(name);
    if (result) {
      setCharacter(result);
      setHistory(prev => Array.from(new Set([result.name, ...prev])).slice(0, 5));
      
      // Save to cache
      try {
        await fetch('/api/characters', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: result.name, data: result })
        });
      } catch (e) {
        console.warn("Cache save failed", e);
      }

      const related = await getThesaurusSuggestions(result.name);
      setSuggestions(related);
      setView('detail');
    }
    setLoading(false);
  };

  const handleGetInsight = async (target: string) => {
    if (!character) return;
    setLoading(true);
    const result = await getRelationshipInsight(character.name, target);
    setInsight(result);
    setView('insight');
    setLoading(false);
  };

  const graphData = character ? {
    nodes: [
      { id: character.name, group: 1 },
      ...character.relationships.map(r => ({ id: r.target, group: 2 }))
    ],
    links: character.relationships.map(r => ({
      source: character.name,
      target: r.target,
      value: 2
    }))
  } : { nodes: [], links: [] };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-[#fdfaf6] flex flex-col shadow-2xl relative overflow-hidden">
      {/* Background Accents */}
      <div className="absolute top-[-10%] right-[-10%] w-64 h-64 bg-[#5A5A40]/5 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] left-[-10%] w-64 h-64 bg-[#8B7E66]/5 rounded-full blur-3xl" />

      {/* Header */}
      <header className="px-6 pt-12 pb-6 z-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-[#5A5A40] rounded-full flex items-center justify-center text-white shadow-lg shadow-[#5A5A40]/20">
              <Network size={20} />
            </div>
            <h1 className="font-serif text-2xl font-bold tracking-tight">ნექსუსი</h1>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowShareInfo(true)}
              className="p-2 rounded-full bg-white border border-[#e8dfd5] text-[#8B7E66] hover:text-[#5A5A40] transition-colors"
              title="გაზიარება"
            >
              <History size={18} className="rotate-180" />
            </button>
            <button 
              onClick={() => setShowInstallInfo(true)}
              className="p-2 rounded-full bg-white border border-[#e8dfd5] text-[#8B7E66] hover:text-[#5A5A40] transition-colors"
              title="დააინსტალირე აპი"
            >
              <Sparkles size={18} />
            </button>
            {view !== 'home' && (
              <button 
                onClick={() => setView(view === 'insight' ? 'detail' : 'home')}
                className="p-2 rounded-full hover:bg-black/5 transition-colors"
              >
                <ArrowLeft size={20} />
              </button>
            )}
          </div>
        </div>

        {view === 'home' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h2 className="font-serif text-4xl leading-tight mb-4">
              აღმოაჩინე <span className="italic">ღვთიური</span> კავშირები
            </h2>
            <p className="text-[#8B7E66] text-sm mb-8 max-w-[80%]">
              ნეირონული თეზაურუსი, რომელიც ასახავს ბიბლიური სახელებისა და პერსონაჟების რთულ ქსელს.
            </p>
          </motion.div>
        )}

        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(query)}
            placeholder="მოძებნე პერსონაჟი (მაგ. დავითი, მოსე)"
            className="w-full bg-white border border-[#e8dfd5] rounded-2xl px-12 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#5A5A40]/20 transition-all shadow-sm"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8B7E66]" size={18} />
          {loading && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <div className="w-4 h-4 border-2 border-[#5A5A40] border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      </header>

      {/* Content Area */}
      <main className="flex-1 px-6 overflow-y-auto pb-12 z-10">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {history.length > 0 && (
                <section>
                  <div className="flex items-center gap-2 mb-4 text-[#8B7E66]">
                    <History size={14} />
                    <span className="text-[10px] uppercase tracking-widest font-semibold">ბოლო ძიებები</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {history.map(name => (
                      <button
                        key={name}
                        onClick={() => handleSearch(name)}
                        className="px-4 py-2 rounded-full border border-[#e8dfd5] text-xs hover:bg-[#5A5A40] hover:text-white transition-all"
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section>
                <div className="flex items-center gap-2 mb-4 text-[#8B7E66]">
                  <Sparkles size={14} />
                  <span className="text-[10px] uppercase tracking-widest font-semibold">თეზაურუსის შემოთავაზებები</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {['აბრაამი', 'სარა', 'ისააკი', 'იაკობი', 'იოსები', 'მოსე'].map(name => (
                    <button
                      key={name}
                      onClick={() => handleSearch(name)}
                      className="p-4 rounded-2xl bg-white border border-[#e8dfd5] text-left hover:border-[#5A5A40] transition-all group"
                    >
                      <span className="block text-sm font-medium mb-1">{name}</span>
                      <span className="text-[10px] text-[#8B7E66] group-hover:text-[#5A5A40] transition-colors">გენეალოგია →</span>
                    </button>
                  ))}
                </div>
              </section>
            </motion.div>
          )}

          {view === 'detail' && character && (
            <motion.div
              key="detail"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="space-y-2">
                <h2 className="font-serif text-5xl">{character.name}</h2>
                <p className="text-[#5A5A40] italic font-serif text-lg">"{character.meaning}"</p>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-[#e8dfd5] shadow-sm">
                <div className="flex items-center gap-2 mb-4 text-[#8B7E66]">
                  <BookOpen size={14} />
                  <span className="text-[10px] uppercase tracking-widest font-semibold">ბიოგრაფია</span>
                </div>
                <p className="text-sm leading-relaxed text-[#4a3f35]">
                  {character.description}
                </p>
              </div>

              <section>
                <div className="flex items-center gap-2 mb-4 text-[#8B7E66]">
                  <Network size={14} />
                  <span className="text-[10px] uppercase tracking-widest font-semibold">კავშირების გრაფი</span>
                </div>
                <RelationshipGraph 
                  nodes={graphData.nodes} 
                  links={graphData.links} 
                  onNodeClick={(id) => id !== character.name && handleGetInsight(id)}
                />
                <p className="text-[10px] text-[#8B7E66] mt-2 text-center italic">
                  დააჭირეთ კვანძს ნეირონული ანალიზისთვის
                </p>
              </section>

              <section>
                <div className="flex items-center gap-2 mb-4 text-[#8B7E66]">
                  <Info size={14} />
                  <span className="text-[10px] uppercase tracking-widest font-semibold">კავშირები</span>
                </div>
                <div className="space-y-3">
                  {character.relationships.map((rel, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleGetInsight(rel.target)}
                      className="w-full p-4 rounded-2xl bg-white border border-[#e8dfd5] flex items-center justify-between hover:border-[#5A5A40] transition-all group"
                    >
                      <div className="text-left">
                        <span className="block text-sm font-bold">{rel.target}</span>
                        <span className="text-[10px] text-[#8B7E66]">{rel.type}</span>
                      </div>
                      <ChevronRight size={16} className="text-[#e8dfd5] group-hover:text-[#5A5A40] transition-colors" />
                    </button>
                  ))}
                </div>
              </section>
            </motion.div>
          )}

          {view === 'insight' && insight && (
            <motion.div
              key="insight"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="space-y-8"
            >
              <div className="text-center space-y-4 py-8">
                <div className="flex items-center justify-center gap-4">
                  <div className="text-right">
                    <span className="block font-serif text-2xl">{insight.characterA}</span>
                  </div>
                  <div className="w-8 h-px bg-[#e8dfd5]" />
                  <div className="text-left">
                    <span className="block font-serif text-2xl">{insight.characterB}</span>
                  </div>
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-[#5A5A40]/10 text-[#5A5A40] text-[10px] uppercase tracking-widest font-bold">
                  {insight.connectionType}
                </span>
              </div>

              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white border border-[#e8dfd5] shadow-sm">
                  <div className="flex items-center gap-2 mb-4 text-[#8B7E66]">
                    <Sparkles size={14} />
                    <span className="text-[10px] uppercase tracking-widest font-semibold">თეოლოგიური მნიშვნელობა</span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#4a3f35]">
                    {insight.theologicalSignificance}
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-[#5A5A40] text-white shadow-xl">
                  <div className="flex items-center gap-2 mb-4 opacity-70">
                    <History size={14} />
                    <span className="text-[10px] uppercase tracking-widest font-semibold">ისტორიული კონტექსტი</span>
                  </div>
                  <p className="text-sm leading-relaxed">
                    {insight.historicalContext}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setView('detail')}
                className="w-full py-4 rounded-2xl border border-[#e8dfd5] text-sm font-medium hover:bg-black/5 transition-all"
              >
                უკან {character?.name}-თან
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer / Navigation */}
      <nav className="h-20 border-t border-[#e8dfd5] bg-white/80 backdrop-blur-lg flex items-center justify-around px-6 z-20">
        <button 
          onClick={() => setView('home')}
          className={cn("flex flex-col items-center gap-1 transition-colors", view === 'home' ? "text-[#5A5A40]" : "text-[#8B7E66]")}
        >
          <Network size={20} />
          <span className="text-[10px] font-medium">ნექსუსი</span>
        </button>
        <button 
          className="flex flex-col items-center gap-1 text-[#8B7E66] opacity-50 cursor-not-allowed"
          disabled
        >
          <BookOpen size={20} />
          <span className="text-[10px] font-medium">წერილი</span>
        </button>
        <button 
          className="flex flex-col items-center gap-1 text-[#8B7E66] opacity-50 cursor-not-allowed"
          disabled
        >
          <Info size={20} />
          <span className="text-[10px] font-medium">შესახებ</span>
        </button>
      </nav>
      {/* Share Modal */}
      <AnimatePresence>
        {showShareInfo && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6"
            onClick={() => setShowShareInfo(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full bg-[#fdfaf6] rounded-[32px] p-8 space-y-6 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="text-center space-y-2">
                <h3 className="font-serif text-2xl font-bold">აპლიკაციის ბმული</h3>
                <p className="text-sm text-[#8B7E66]">დააკოპირეთ და გახსენით მობილურში</p>
              </div>
              
              <div className="p-4 bg-white border border-[#e8dfd5] rounded-2xl break-all text-xs font-mono text-[#5A5A40]">
                {appUrl}
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(appUrl);
                    alert("ბმული დაკოპირებულია!");
                  }}
                  className="flex-1 py-4 bg-[#5A5A40] text-white rounded-2xl font-bold shadow-lg shadow-[#5A5A40]/20"
                >
                  კოპირება
                </button>
                <button 
                  onClick={() => setShowShareInfo(false)}
                  className="px-6 py-4 border border-[#e8dfd5] rounded-2xl font-bold"
                >
                  დახურვა
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Install Modal */}
      <AnimatePresence>
        {showInstallInfo && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
            onClick={() => setShowInstallInfo(false)}
          >
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="w-full bg-[#fdfaf6] rounded-t-[40px] p-8 space-y-6 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-12 h-1.5 bg-[#e8dfd5] rounded-full mx-auto mb-2" />
              <div className="text-center space-y-2">
                <h3 className="font-serif text-2xl font-bold">დააინსტალირე აპი</h3>
                <p className="text-sm text-[#8B7E66]">გამოიყენე "ნექსუსი" როგორც ნამდვილი მობილური აპლიკაცია</p>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#e8dfd5]">
                  <div className="w-8 h-8 rounded-full bg-[#5A5A40]/10 flex items-center justify-center text-[#5A5A40] shrink-0">1</div>
                  <p className="text-sm">დააჭირეთ ბრაუზერის მენიუს (სამი წერტილი ან გაზიარების ღილაკი)</p>
                </div>
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#e8dfd5]">
                  <div className="w-8 h-8 rounded-full bg-[#5A5A40]/10 flex items-center justify-center text-[#5A5A40] shrink-0">2</div>
                  <p className="text-sm">აირჩიეთ <b>"Add to Home Screen"</b> ან <b>"Install App"</b></p>
                </div>
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#e8dfd5]">
                  <div className="w-8 h-8 rounded-full bg-[#5A5A40]/10 flex items-center justify-center text-[#5A5A40] shrink-0">3</div>
                  <p className="text-sm">აპლიკაცია გამოჩნდება თქვენს ეკრანზე აიქონის სახით</p>
                </div>
              </div>

              <button 
                onClick={() => setShowInstallInfo(false)}
                className="w-full py-4 bg-[#5A5A40] text-white rounded-2xl font-bold shadow-lg shadow-[#5A5A40]/20"
              >
                გავიგე
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
