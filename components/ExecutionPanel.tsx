
import React from 'react';
import { Play, Square, ArrowLeft, Loader2, CheckCircle, Terminal } from 'lucide-react';
import { Block, BlockType } from '../types';
import { COLORS, BLOCK_ICONS } from '../constants';

interface ExecutionPanelProps {
  blocks: Block[];
  isRunning: boolean;
  activeBlockId: string | null;
  onStart: () => void;
  onStop: () => void;
  onGoToCode: () => void;
}

const ExecutionPanel: React.FC<ExecutionPanelProps> = ({ blocks, isRunning, activeBlockId, onStart, onStop, onGoToCode }) => {
  return (
    <div className="h-full flex flex-col landscape-row bg-slate-900 overflow-hidden">
      {/* Side Status/Control Panel in Landscape, Header in Portrait */}
      <div className="p-4 landscape:p-8 bg-slate-800 flex flex-col landscape:w-[320px] justify-between border-b landscape:border-b-0 landscape:border-r border-slate-700 shrink-0">
        <div className="flex landscape:flex-col items-center landscape:items-start justify-between landscape:justify-start gap-4">
          {!isRunning && (
            <button onClick={onGoToCode} className="text-slate-400 flex items-center gap-1 text-xs font-bold hover:text-white transition-colors order-2 landscape:order-1 mb-0 landscape:mb-6">
              <ArrowLeft className="w-4 h-4" /> Back to Editor
            </button>
          )}
          <div className="flex items-center gap-3 order-1 landscape:order-2">
            <div className={`w-3 h-3 rounded-full ${isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`}></div>
            <h2 className="text-white font-brand text-lg">
              {isRunning ? 'Running' : 'Ready'}
            </h2>
          </div>
          
          <div className="hidden landscape:block pt-4">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Connected Device</p>
            <p className="text-emerald-400 text-sm font-mono mt-1 flex items-center gap-2">
              <Terminal className="w-3 h-3" /> Acebott-ESP32
            </p>
          </div>
        </div>

        {/* Primary Controls */}
        <div className="hidden landscape:flex flex-col gap-4 mt-8">
          {!isRunning ? (
            <button 
              onClick={onStart}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-brand text-lg py-5 rounded-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3"
            >
              <Play className="w-6 h-6 fill-current" />
              START
            </button>
          ) : (
            <button 
              onClick={onStop}
              className="w-full bg-rose-500 hover:bg-rose-600 text-white font-brand text-lg py-5 rounded-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3"
            >
              <Square className="w-6 h-6 fill-current" />
              STOP
            </button>
          )}
        </div>
      </div>

      {/* Execution Sequence View */}
      <div className="flex-1 overflow-y-auto p-4 landscape:p-8 space-y-3 relative">
        {blocks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-600 italic">
            <Terminal className="w-10 h-10 mb-4 opacity-10" />
            <p className="text-sm">No commands in memory.</p>
          </div>
        ) : (
          blocks.map((block) => {
            const isActive = activeBlockId === block.id;
            const isScriptMode = typeof block.value === 'string';

            return (
              <div 
                key={block.id}
                className={`p-3 landscape:p-4 rounded-xl flex items-center justify-between border-2 transition-all duration-300 ${
                  isActive 
                    ? 'bg-white border-emerald-500 scale-102 shadow-[0_0_15px_rgba(16,185,129,0.3)]' 
                    : 'bg-slate-800 border-slate-700 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`${COLORS[block.type]} p-2 rounded-lg shrink-0`}>
                    {BLOCK_ICONS[block.type]}
                  </div>
                  <div className="min-w-0">
                    {isScriptMode ? (
                      <p className={`font-mono text-xs font-bold truncate ${isActive ? 'text-emerald-700' : 'text-emerald-400'}`}>
                        {block.value}
                      </p>
                    ) : (
                      <>
                        <p className={`${isActive ? 'text-slate-900' : 'text-white'} font-bold capitalize text-sm truncate`}>{block.type}</p>
                        <p className="text-slate-400 text-[10px] truncate">
                          {block.type === BlockType.MOVE ? `${block.value.joint} to ${block.value.angle}°` :
                           block.type === BlockType.WAIT ? `Delay ${block.value}s` :
                           block.type === BlockType.GRIPPER ? `${block.value} gripper` :
                           block.type === BlockType.REPEAT ? `${block.value.times} loops` : 
                           block.type === BlockType.SPEED ? `Speed ${block.value}%` : ''}
                        </p>
                      </>
                    )}
                  </div>
                </div>
                {isActive && <Loader2 className="w-5 h-5 text-emerald-500 animate-spin" />}
                {!isActive && isRunning && activeBlockId !== null && blocks.findIndex(b => b.id === block.id) < blocks.findIndex(b => b.id === activeBlockId) && (
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Main Controls Overlay for Portrait */}
      <div className="landscape-hidden p-6 bg-slate-800 flex justify-center gap-4 shrink-0 rounded-t-3xl shadow-[0_-10px_20px_rgba(0,0,0,0.3)] border-t border-slate-700">
        {!isRunning ? (
          <button 
            onClick={onStart}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-brand text-xl py-5 rounded-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3"
          >
            <Play className="w-8 h-8 fill-current" />
            START
          </button>
        ) : (
          <button 
            onClick={onStop}
            className="w-full bg-rose-500 hover:bg-rose-600 text-white font-brand text-xl py-5 rounded-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3"
          >
            <Square className="w-8 h-8 fill-current" />
            STOP
          </button>
        )}
      </div>
    </div>
  );
};

export default ExecutionPanel;
