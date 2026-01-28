
import React, { useState, useCallback } from 'react';
import { Bluetooth, BluetoothOff, Code2, PlayCircle, LogOut, Usb, RefreshCw, Settings, X, Cpu } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { hardwareService } from './services/hardwareService';
import { Block, BlockType, ConnectionStatus, Command, Level, Joint, BoardType, KitType } from './types';
import BlockEditor from './components/BlockEditor';
import HardwareManager from './components/BluetoothManager';
import ExecutionPanel from './components/ExecutionPanel';
import AuthScreen from './components/AuthScreen';
import KitSelector from './components/KitSelector';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<string | null>(localStorage.getItem('robo_current_user'));
  const [selectedKit, setSelectedKit] = useState<KitType | null>(null);
  const [activeTab, setActiveTab] = useState<'connect' | 'code' | 'run'>('connect');
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [deviceName, setDeviceName] = useState<string>('');
  const [boardType, setBoardType] = useState<BoardType>(BoardType.ESP32);
  const [currentLevel, setCurrentLevel] = useState<Level>(Level.BEGINNER);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [script, setScript] = useState<string>('');
  const [isRunning, setIsRunning] = useState(false);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);

  const handleLogin = (user: string) => { 
    localStorage.setItem('robo_current_user', user); 
    setCurrentUser(user); 
  };

  const handleLogout = () => { 
    localStorage.removeItem('robo_current_user'); 
    setCurrentUser(null); 
    setSelectedKit(null);
    hardwareService.disconnect(); 
    setStatus('disconnected'); 
  };

  const handleConnect = async (type: BoardType, unfiltered: boolean = false) => {
    setStatus('scanning');
    setBoardType(type);
    try {
      const name = await hardwareService.connect(type, unfiltered);
      setDeviceName(name);
      setStatus('connected');
      setActiveTab('code');
    } catch (e: any) {
      setStatus('disconnected');
      if (e.name !== 'NotFoundError') { // Don't alert if user just cancelled
        alert(e.message || "Connection failed.");
      }
    }
  };

  const handleDisconnect = async () => { 
    await hardwareService.disconnect(); 
    setStatus('disconnected'); 
    setDeviceName(''); 
    setActiveTab('connect');
  };

  const addBlock = (type: BlockType) => {
    setBlocks([...blocks, {
      id: uuidv4(),
      type,
      value: type === BlockType.MOVE ? { joint: 'base', angle: 90 } : 
             type === BlockType.WAIT ? 1 : 
             type === BlockType.REPEAT ? { times: 2, subBlocks: [] } : 
             type === BlockType.GRIPPER ? 'open' : 100
    }]);
  };

  const removeBlock = (id: string) => {
    setBlocks(blocks.filter(b => b.id !== id));
  };

  const updateBlock = (id: string, val: any) => setBlocks(blocks.map(b => b.id === id ? { ...b, value: val } : b));
  
  const clearBlocks = () => { 
    if (window.confirm("Clear current project?")) {
      setBlocks([]); 
    }
  };

  const stopExecution = useCallback(() => {
    setIsRunning(false);
    setActiveBlockId(null);
    hardwareService.sendCommand({ cmd: 'stop' }).catch(console.error);
  }, []);

  const runProgram = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setActiveTab('run');

    const executeBlock = async (block: Block) => {
      if (!isRunning) return;
      setActiveBlockId(block.id);
      let command: Command | null = null;
      
      switch (block.type) {
        case BlockType.MOVE: command = { cmd: 'move', joint: block.value.joint, angle: block.value.angle }; break;
        case BlockType.GRIPPER: command = { cmd: 'gripper', action: block.value }; break;
        case BlockType.WAIT: await new Promise(r => setTimeout(r, block.value * 1000)); break;
        case BlockType.SPEED: command = { cmd: 'set_speed', speed: block.value }; break;
        case BlockType.STOP: command = { cmd: 'stop' }; break;
        case BlockType.REPEAT:
          for (let i = 0; i < block.value.times; i++) {
            if (!isRunning) break;
            for (const sub of block.value.subBlocks || []) await executeBlock(sub);
          }
          break;
      }
      if (command) {
        await hardwareService.sendCommand(command);
        await new Promise(r => setTimeout(r, 600)); 
      }
    };

    const runScript = async () => {
      const lines = script.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//'));
      for (const line of lines) {
        if (!isRunning) break;
        let command: Command | null = null;
        if (line.includes('.write')) {
          const m = line.match(/(\w+)\.write\((\d+)\)/);
          if (m) command = { cmd: 'move', joint: m[1] as Joint, angle: parseInt(m[2]) };
        } else if (line.includes('delay')) {
          const m = line.match(/delay\((\d+)\)/);
          if (m) await new Promise(r => setTimeout(r, parseInt(m[1])));
        } else if (line.includes('gripper.open')) command = { cmd: 'gripper', action: 'open' };
        else if (line.includes('gripper.close')) command = { cmd: 'gripper', action: 'close' };
        else if (line.includes('setSpeed')) {
          const m = line.match(/setSpeed\((\d+)\)/);
          if (m) command = { cmd: 'set_speed', speed: parseInt(m[1]) };
        }
        if (command) {
          await hardwareService.sendCommand(command);
          await new Promise(r => setTimeout(r, 600));
        }
      }
    };

    try {
      if (currentLevel !== Level.BEGINNER) await runScript();
      else for (const block of blocks) { if (!isRunning) break; await executeBlock(block); }
    } catch (e) { console.error(e); } finally { setIsRunning(false); setActiveBlockId(null); }
  };

  if (!currentUser) return <AuthScreen onLogin={handleLogin} />;
  if (!selectedKit) return <KitSelector username={currentUser} onSelect={setSelectedKit} />;

  const getKitColor = () => {
    switch (selectedKit) {
      case KitType.ROBOTIC_ARM: return 'bg-indigo-700';
      case KitType.LINE_FOLLOWER: return 'bg-slate-800';
      case KitType.DRONE: return 'bg-sky-600';
      case KitType.AUTONOMOUS_CAR: return 'bg-emerald-700';
      default: return 'bg-indigo-700';
    }
  };

  const navColorClass = getKitColor().replace('bg-', 'text-');

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-slate-50 overflow-hidden select-none relative pt-[env(safe-area-inset-top,0px)]">
      <header className={`${getKitColor()} p-4 shadow-xl flex justify-between items-center shrink-0 z-50 transition-colors duration-500`}>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setSelectedKit(null)}
            className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-all text-white/80"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-white font-brand text-xl leading-none tracking-tight">YantraDynamics</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-white/60 text-[9px] font-black uppercase tracking-[0.2em]">{currentUser}</span>
              <span className="w-1 h-1 rounded-full bg-white/30"></span>
              <span className="text-white font-bold text-[9px] uppercase tracking-wider bg-white/10 px-1.5 py-0.5 rounded">{selectedKit}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`px-4 py-1.5 rounded-full flex items-center gap-2 text-[10px] font-black uppercase transition-all shadow-md ${status === 'connected' ? 'bg-emerald-400 text-emerald-900 ring-4 ring-emerald-400/20' : 'bg-slate-300/30 text-white/50'}`}>
            {status === 'connected' ? (boardType === BoardType.UNO ? <Usb className="w-3.5 h-3.5" /> : <Bluetooth className="w-3.5 h-3.5" />) : <BluetoothOff className="w-3.5 h-3.5" />}
            <span className="landscape-hidden">{status === 'connected' ? 'Connected' : 'Offline'}</span>
          </div>
          <button onClick={handleLogout} className="p-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-2xl transition-all"><LogOut className="w-5 h-5" /></button>
        </div>
      </header>

      <main className="flex-1 overflow-hidden relative">
        {activeTab === 'connect' && <HardwareManager status={status} deviceName={deviceName} onConnect={handleConnect} onDisconnect={handleDisconnect} />}
        {activeTab === 'code' && <BlockEditor blocks={blocks} onAddBlock={addBlock} onRemoveBlock={removeBlock} onUpdateBlock={updateBlock} onClear={clearBlocks} setBlocks={setBlocks} currentLevel={currentLevel} onLevelChange={setCurrentLevel} script={script} onScriptChange={setScript} isConnected={status === 'connected'} />}
        {activeTab === 'run' && <ExecutionPanel blocks={blocks} isRunning={isRunning} activeBlockId={activeBlockId} onStart={runProgram} onStop={stopExecution} onGoToCode={() => setActiveTab('code')} />}
      </main>

      <nav className="bg-white border-t-2 border-slate-100 p-2 flex justify-around shrink-0 pb-[max(0.5rem,env(safe-area-inset-bottom,0.5rem))] landscape:pb-2 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] z-50">
        <NavButton 
          active={activeTab === 'connect'} 
          onClick={() => setActiveTab('connect')} 
          icon={status === 'connected' ? <Cpu className="w-6 h-6" /> : <Usb className="w-6 h-6" />} 
          label={status === 'connected' ? "CONNECTED" : "Connect"} 
          color={navColorClass} 
        />
        
        {status === 'connected' && (
          <NavButton 
            active={false} 
            onClick={handleDisconnect} 
            icon={<BluetoothOff className="w-6 h-6" />} 
            label="DISCONNECT" 
            color="text-rose-500" 
          />
        )}

        <NavButton 
          active={activeTab === 'code'} 
          onClick={() => setActiveTab('code')} 
          icon={<Code2 className="w-6 h-6" />} 
          label="Logic" 
          color={navColorClass} 
        />
        
        <NavButton 
          active={activeTab === 'run'} 
          onClick={() => setActiveTab('run')} 
          icon={<PlayCircle className="w-6 h-6" />} 
          label="Launch" 
          color={navColorClass} 
        />
      </nav>
    </div>
  );
};

const NavButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string; color: string }> = ({ active, onClick, icon, label, color }) => (
  <button onClick={onClick} className={`flex-1 flex flex-col items-center py-3 rounded-2xl transition-all ${active ? `${color} bg-slate-50 shadow-sm` : 'text-slate-400'}`}>
    {icon}<span className="text-[11px] font-black uppercase mt-1 tracking-wider">{label}</span>
  </button>
);

export default App;
