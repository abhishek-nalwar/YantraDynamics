
import React, { useRef, useState, useEffect } from 'react';
import { 
  Trash2, Plus, GripVertical, X, GraduationCap, Medal, Trophy, 
  Code, Terminal, Sparkles, ChevronRight, Cpu, Copy, Check, FileCode,
  CloudUpload, Zap, Loader2
} from 'lucide-react';
import { 
  DndContext, 
  closestCenter, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragEndEvent,
  TouchSensor,
  useDraggable,
  useDroppable
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Block, BlockType, Level, Joint } from '../types';
import { COLORS, BLOCK_ICONS, JOINT_NAMES, JOINT_LIMITS, INITIAL_JOINT_ANGLES } from '../constants';
import { hardwareService } from '../services/hardwareService';

interface BlockEditorProps {
  blocks: Block[];
  onAddBlock: (type: BlockType) => void;
  onRemoveBlock: (id: string) => void;
  onUpdateBlock: (id: string, value: any) => void;
  onClear: () => void;
  setBlocks: React.Dispatch<React.SetStateAction<Block[]>>;
  currentLevel: Level;
  onLevelChange: (level: Level) => void;
  script: string;
  onScriptChange: (val: string) => void;
  isConnected: boolean;
}

const generateArduinoSketch = (blocks: Block[], currentLevel: Level, customScript: string) => {
  if (currentLevel !== Level.BEGINNER) {
    return `// Custom Robotic Program\n#include <ESP32Servo.h>\n#include <RoboArm.h>\n\nvoid setup() {\n  arm.init();\n}\n\nvoid loop() {\n${customScript.split('\n').map(l => '  ' + l).join('\n')}\n}`;
  }

  let commands = '';
  blocks.forEach(b => {
    switch (b.type) {
      case BlockType.MOVE:
        commands += `  arm.moveJoint("${b.value.joint}", ${b.value.angle});\n`;
        break;
      case BlockType.GRIPPER:
        commands += `  arm.gripper("${b.value}");\n`;
        break;
      case BlockType.WAIT:
        commands += `  delay(${b.value * 1000});\n`;
        break;
      case BlockType.SPEED:
        commands += `  arm.setSpeed(${b.value});\n`;
        break;
      case BlockType.REPEAT:
        commands += `  for(int i=0; i<${b.value.times}; i++) {\n`;
        (b.value.subBlocks || []).forEach((sb: any) => {
          commands += `    // Sub-command logic here\n`;
        });
        commands += `  }\n`;
        break;
    }
  });

  return `/**\n * YantraDynamics Generated Sketch\n * Educational Program for Mini Robotic Arm\n */\n\n#include <ESP32Servo.h>\n#include <RoboArm.h>\n\nRoboArm arm;\n\nvoid setup() {\n  Serial.begin(115200);\n  arm.init();\n}\n\nvoid loop() {\n${commands}\n  delay(1000);\n}`;
};

interface DraggableCodeToolProps {
  type: BlockType;
  label: string;
  snippet: string;
  base?: boolean;
  open?: boolean;
}

const DraggableCodeTool: React.FC<DraggableCodeToolProps> = ({ type, label, snippet }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `tool-${label}`,
    data: { snippet }
  });

  const style = transform ? {
    transform: CSS.Translate.toString(transform),
    zIndex: 999
  } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`${COLORS[type]} p-3 rounded-2xl shadow-lg active:scale-95 transition-all flex flex-col items-center justify-center min-w-[100px] landscape:min-w-full text-white gap-2 cursor-grab active:cursor-grabbing ${isDragging ? 'opacity-40 scale-110 ring-4 ring-white' : ''}`}
    >
      <div className="bg-white/20 p-2 rounded-xl">
        {BLOCK_ICONS[type]}
      </div>
      <span className="text-[10px] font-bold text-center leading-tight uppercase tracking-tighter">{label}</span>
    </div>
  );
};

const CodeDroppableZone: React.FC<{ 
  script: string; 
  onChange: (val: string) => void; 
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  level: Level;
}> = ({ script, onChange, textareaRef, level }) => {
  const { isOver, setNodeRef } = useDroppable({ id: 'code-droppable-area' });

  return (
    <div 
      ref={setNodeRef}
      className={`flex-1 relative transition-all duration-300 ${
        isOver ? 'bg-indigo-900/40 ring-8 ring-indigo-500/50 ring-inset' : 'bg-[#1e1e1e]'
      }`}
    >
      <div className="absolute top-4 left-4 flex flex-col text-slate-700 select-none pointer-events-none pr-4 text-right border-r border-slate-800 mr-4 font-mono text-xs leading-normal">
        {script.split('\n').map((_, i) => <div key={i}>{i + 1}</div>)}
      </div>
      <textarea
        ref={textareaRef}
        className={`w-full h-full bg-transparent outline-none resize-none pl-16 p-6 pt-4 leading-relaxed font-mono text-sm transition-colors ${
          level === Level.PRO ? 'text-emerald-400' : 'text-blue-300'
        }`}
        placeholder={level === Level.PRO ? "// Write C++ here" : "// Drag blocks here"}
        value={script}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
      {isOver && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-indigo-600 text-white px-8 py-4 rounded-3xl font-brand text-xl shadow-2xl animate-bounce flex items-center gap-3">
            <Plus className="w-8 h-8" /> ADD CODE
          </div>
        </div>
      )}
    </div>
  );
};

const BlockEditor: React.FC<BlockEditorProps> = ({ 
  blocks, onAddBlock, onRemoveBlock, onUpdateBlock, onClear, setBlocks,
  currentLevel, onLevelChange, script, onScriptChange, isConnected
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showSource, setShowSource] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    setHasChanges(true);
  }, [blocks, script]);

  const handleSync = async () => {
    if (!isConnected) {
      alert("Please connect to your Robotic Arm first!");
      return;
    }
    setIsSyncing(true);
    try {
      await hardwareService.syncProgram(blocks);
      setHasChanges(false);
    } catch (e) {
      alert("Sync failed. Check Bluetooth connection.");
    } finally {
      setIsSyncing(false);
    }
  };

  const insertCodeSnippet = (snippet: string) => {
    const textarea = textareaRef.current;
    const text = script;
    const start = textarea?.selectionStart ?? text.length;
    const end = textarea?.selectionEnd ?? text.length;
    const before = text.substring(0, start);
    const after = text.substring(end);
    const prefix = before.length > 0 && !before.endsWith('\n') ? '\n  ' : (before.length === 0 ? '  ' : '');
    const newText = before + prefix + snippet + '\n' + after;
    onScriptChange(newText);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (currentLevel === Level.INTERMEDIATE && over?.id === 'code-droppable-area') {
      const snippet = active.data.current?.snippet;
      if (snippet) insertCodeSnippet(snippet);
      return;
    }
    if (currentLevel === Level.BEGINNER && over && active.id !== over.id) {
      setBlocks((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const isScriptLevel = currentLevel === Level.INTERMEDIATE || currentLevel === Level.PRO;
  const currentSketch = generateArduinoSketch(blocks, currentLevel, script);

  return (
    <div className="h-full flex flex-col bg-slate-100 overflow-hidden relative">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className="bg-white p-2.5 flex gap-2 shrink-0 overflow-x-auto border-b border-slate-200 shadow-sm z-30">
          <LevelTab level={Level.BEGINNER} active={currentLevel === Level.BEGINNER} onClick={() => onLevelChange(Level.BEGINNER)} icon={<GraduationCap className="w-5 h-5" />} />
          <LevelTab level={Level.INTERMEDIATE} active={currentLevel === Level.INTERMEDIATE} onClick={() => onLevelChange(Level.INTERMEDIATE)} icon={<Medal className="w-5 h-5" />} />
          <LevelTab level={Level.PRO} active={currentLevel === Level.PRO} onClick={() => onLevelChange(Level.PRO)} icon={<Trophy className="w-5 h-5" />} />
        </div>

        {isScriptLevel ? (
          <div className="flex-1 flex flex-col landscape-row overflow-hidden animate-fadeIn">
            {currentLevel === Level.INTERMEDIATE && (
              <div className="p-4 bg-white flex flex-col landscape-w-side border-b landscape:border-b-0 landscape:border-r border-slate-200 shadow-sm shrink-0 overflow-hidden">
                <div className="flex items-center gap-2 text-indigo-600 mb-4 px-1">
                  <Sparkles className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase tracking-widest">Toolbox</span>
                </div>
                <div className="flex landscape-col gap-3 overflow-x-auto landscape:overflow-y-auto scrollbar-hide pb-4">
                  <DraggableCodeTool type={BlockType.MOVE} label="Move Base" snippet="arm.moveJoint(\"base\", 90);" base={true} />
                  <DraggableCodeTool type={BlockType.WAIT} label="Wait 1s" snippet="delay(1000);" />
                  <DraggableCodeTool type={BlockType.GRIPPER} label="Open Hand" snippet="arm.gripper(\"open\");" open={true} />
                </div>
              </div>
            )}
            
            <div className="flex-1 flex flex-col min-h-0">
              <CodeDroppableZone script={script} onChange={onScriptChange} textareaRef={textareaRef} level={currentLevel} />
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col landscape-row overflow-hidden">
            <div className="bg-white border-b landscape:border-b-0 landscape:border-r border-slate-200 p-4 overflow-x-auto landscape:overflow-y-auto landscape-w-side whitespace-nowrap scrollbar-hide flex landscape-col gap-4 shrink-0 z-10 shadow-md">
              <ToolButton type={BlockType.MOVE} onClick={() => onAddBlock(BlockType.MOVE)} label="Move" />
              <ToolButton type={BlockType.WAIT} onClick={() => onAddBlock(BlockType.WAIT)} label="Wait" />
              <ToolButton type={BlockType.GRIPPER} onClick={() => onAddBlock(BlockType.GRIPPER)} label="Hand" />
              <ToolButton type={BlockType.REPEAT} onClick={() => onAddBlock(BlockType.REPEAT)} label="Loop" />
              <ToolButton type={BlockType.SPEED} onClick={() => onAddBlock(BlockType.SPEED)} label="Speed" />
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3 relative bg-slate-100">
              <SortableContext items={blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
                {blocks.map((block) => (
                  <SortableBlockComponent key={block.id} block={block} onRemove={() => onRemoveBlock(block.id)} onUpdate={(val) => onUpdateBlock(block.id, val)} />
                ))}
              </SortableContext>
            </div>
          </div>
        )}
      </DndContext>

      {/* COMPACT BOTTOM ACTION BAR */}
      <div className="absolute bottom-4 right-4 flex items-center gap-2 z-50">
        <button 
          onClick={onClear} 
          className="bg-white p-2.5 rounded-xl shadow-lg text-rose-500 hover:bg-rose-50 transition-all border border-slate-200"
          title="Clear Project"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <button 
          onClick={() => setShowSource(true)} 
          className="bg-slate-800 text-white p-2.5 rounded-xl shadow-lg hover:bg-slate-700 active:scale-95 transition-all flex items-center gap-2 border border-white/10"
        >
          <FileCode className="w-4 h-4" />
          <span className="font-brand uppercase tracking-widest text-[10px]">Sketch</span>
        </button>
        
        <button 
          onClick={handleSync}
          disabled={isSyncing}
          className={`p-2.5 rounded-xl shadow-lg transition-all flex items-center gap-2 text-white relative group border border-indigo-400/20 ${
            hasChanges && !isSyncing ? 'bg-indigo-600' : 'bg-slate-400'
          }`}
        >
          {isSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />}
          <span className="font-brand uppercase tracking-widest text-[10px]">
            {isSyncing ? 'SYNCING...' : 'SYNC TO ARM'}
          </span>
          {hasChanges && !isSyncing && (
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
            </span>
          )}
        </button>
      </div>

      {/* Source View Modal */}
      {showSource && (
        <div className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-800 w-full max-w-2xl max-h-[80vh] rounded-[2.5rem] flex flex-col shadow-2xl border border-white/10 overflow-hidden">
            <div className="p-6 border-b border-white/5 flex justify-between items-center bg-slate-800/50">
              <h2 className="text-white font-brand text-xl flex items-center gap-3"><Code className="text-indigo-400" /> Arduino Sketch</h2>
              <button onClick={() => setShowSource(false)} className="text-slate-400 p-2 hover:bg-white/10 rounded-full"><X /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 font-mono text-xs text-indigo-300 bg-slate-900/50">
              <pre>{currentSketch}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const LevelTab: React.FC<{ level: Level, active: boolean, onClick: () => void, icon: React.ReactNode }> = ({ level, active, onClick, icon }) => (
  <button onClick={onClick} className={`flex items-center gap-2.5 px-6 py-2.5 rounded-2xl font-bold text-sm transition-all whitespace-nowrap ${
    active ? 'bg-indigo-600 text-white shadow-lg ring-4 ring-indigo-200' : 'bg-white text-indigo-400'
  }`}>
    {icon} {level}
  </button>
);

const ToolButton: React.FC<{ type: BlockType; onClick: () => void; label: string }> = ({ type, onClick, label }) => (
  <button onClick={onClick} className={`${COLORS[type]} flex items-center gap-3 px-6 py-4 rounded-2xl text-white font-bold shadow-lg active:scale-95 transition-all landscape:w-full landscape:justify-center`}>
    {BLOCK_ICONS[type]} <span className="landscape:text-xs uppercase tracking-widest">{label}</span>
  </button>
);

const SortableBlockComponent: React.FC<{ block: Block; onRemove: () => void; onUpdate: (val: any) => void; }> = ({ block, onRemove, onUpdate }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ 
    id: block.id
  });
  
  const style = { 
    transform: CSS.Transform.toString(transform), 
    transition, 
    zIndex: isDragging ? 50 : undefined, 
    opacity: isDragging ? 0.6 : 1 
  };

  const handleManualAngleUpdate = (val: string, maxLimit: number) => {
    if (val === '') {
      onUpdate({ ...block.value, angle: '' }); // Allow temporary empty state
      return;
    }
    const angle = parseInt(val);
    if (!isNaN(angle)) {
      // Ignore inputs that would result in a value higher than 180 (or joint limit)
      if (angle > maxLimit) {
        return; 
      }
      onUpdate({ ...block.value, angle });
    }
  };

  const handleBlurAngle = (limits: { min: number, max: number }) => {
    let angle = parseInt(block.value.angle);
    if (isNaN(angle)) {
      angle = limits.min;
    }
    const clamped = Math.max(limits.min, Math.min(limits.max, angle));
    onUpdate({ ...block.value, angle: clamped });
  };

  const renderControls = () => {
    switch (block.type) {
      case BlockType.MOVE:
        const limits = JOINT_LIMITS[block.value.joint as Joint] || { min: 0, max: 180 };
        return (
          <div className="mt-3 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(JOINT_NAMES).map(([key, name]) => (
                <button
                  key={key}
                  onClick={() => onUpdate({ ...block.value, joint: key })}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all flex-1 min-w-[60px] text-center ${
                    block.value.joint === key 
                      ? 'bg-white text-blue-600 shadow-md scale-105' 
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-white/80">
                <span>Angle Range</span>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="number"
                    min={limits.min}
                    max={limits.max}
                    value={block.value.angle ?? ''}
                    onChange={(e) => handleManualAngleUpdate(e.target.value, limits.max)}
                    onBlur={() => handleBlurAngle(limits)}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="bg-white/20 text-white font-bold rounded-md w-14 py-0.5 text-center border-none outline-none focus:bg-white/40 transition-all text-xs"
                    placeholder="---"
                  />
                  <span className="text-white/60">°</span>
                </div>
              </div>
              <input 
                type="range" 
                min={limits.min} 
                max={limits.max} 
                value={block.value.angle || limits.min} 
                onChange={(e) => onUpdate({ ...block.value, angle: parseInt(e.target.value) })} 
                className="w-full accent-white" 
                onPointerDown={(e) => e.stopPropagation()} 
              />
            </div>
          </div>
        );
      case BlockType.WAIT:
        return (
          <div className="flex items-center gap-3 mt-2">
            <span className="text-white/80 font-bold">Delay</span>
            <select value={block.value} onChange={(e) => onUpdate(parseFloat(e.target.value))} className="bg-white/20 text-white font-bold rounded-xl px-4 py-2 border-none">
              {[0.5, 1, 2, 3, 5].map(v => <option key={v} value={v} className="text-slate-800">{v} Seconds</option>)}
            </select>
          </div>
        );
      case BlockType.GRIPPER:
        return (
          <div className="flex gap-3 mt-3">
            {['open', 'close'].map(action => (
              <button key={action} onClick={() => onUpdate(action)} className={`flex-1 py-3 rounded-2xl font-bold transition-all capitalize ${block.value === action ? 'bg-white text-amber-600 shadow-lg' : 'bg-white/20 text-white'}`}>
                {action}
              </button>
            ))}
          </div>
        );
      case BlockType.REPEAT:
        return (
          <div className="flex items-center gap-3 mt-2">
            <span className="text-white/80 font-bold">Loops</span>
            <input type="number" min="1" max="50" value={block.value.times} onChange={(e) => onUpdate({ ...block.value, times: parseInt(e.target.value) })} className="bg-white/20 text-white font-bold rounded-xl px-4 py-2 border-none w-20" onPointerDown={(e) => e.stopPropagation()} />
          </div>
        );
      case BlockType.SPEED:
        return (
          <div className="flex items-center gap-3 mt-2">
            <input type="range" min="10" max="100" step="10" value={block.value} onChange={(e) => onUpdate(parseInt(e.target.value))} className="flex-1 accent-white" onPointerDown={(e) => e.stopPropagation()} />
            <span className="font-bold text-white">{block.value}%</span>
          </div>
        );
      default: return null;
    }
  };

  return (
    <div ref={setNodeRef} style={style} className={`${COLORS[block.type]} p-5 rounded-[2rem] shadow-xl text-white flex flex-col relative animate-slideIn touch-none mb-4`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div {...attributes} {...listeners} className="p-2 cursor-grab active:cursor-grabbing hover:bg-white/20 rounded-xl">
            <GripVertical className="w-5 h-5 text-white/60" />
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-1.5 rounded-lg">{BLOCK_ICONS[block.type]}</div>
            <span className="font-brand uppercase tracking-widest text-sm">{block.type}</span>
          </div>
        </div>
        <button onClick={onRemove} className="p-2 hover:bg-white/20 rounded-xl transition-all"><X className="w-5 h-5" /></button>
      </div>
      <div className="pl-10">{renderControls()}</div>
      <div className="absolute -bottom-2.5 left-12 w-12 h-5 bg-slate-100 rounded-b-2xl border-x-2 border-slate-200"></div>
    </div>
  );
};

export default BlockEditor;
