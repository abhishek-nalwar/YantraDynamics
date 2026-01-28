
import React from 'react';
import { 
  Play, 
  Square, 
  Move, 
  Hand, 
  Timer, 
  Repeat,
  Gauge,
  Activity,
  Home
} from 'lucide-react';
import { BlockType } from './types';

export const COLORS = {
  [BlockType.START]: 'bg-emerald-500',
  [BlockType.STOP]: 'bg-rose-500',
  [BlockType.MOVE]: 'bg-blue-500',
  [BlockType.GRIPPER]: 'bg-amber-500',
  [BlockType.WAIT]: 'bg-violet-500',
  [BlockType.REPEAT]: 'bg-indigo-500',
  [BlockType.SPEED]: 'bg-orange-500',
  [BlockType.IF_TOUCH]: 'bg-pink-500',
};

export const BLOCK_ICONS = {
  [BlockType.START]: <Play className="w-6 h-6 text-white" />,
  [BlockType.STOP]: <Square className="w-6 h-6 text-white" />,
  [BlockType.MOVE]: <Move className="w-6 h-6 text-white" />,
  [BlockType.GRIPPER]: <Hand className="w-6 h-6 text-white" />,
  [BlockType.WAIT]: <Timer className="w-6 h-6 text-white" />,
  [BlockType.REPEAT]: <Repeat className="w-6 h-6 text-white" />,
  [BlockType.SPEED]: <Gauge className="w-6 h-6 text-white" />,
  [BlockType.IF_TOUCH]: <Activity className="w-6 h-6 text-white" />,
};

export const INITIAL_JOINT_ANGLES = {
  base: 90,
  shoulder: 90,
  elbow: 0,
  wrist: 45,
  hand: 0
};

export const JOINT_NAMES = {
  base: 'Base',
  shoulder: 'Shoulder',
  elbow: 'Elbow',
  wrist: 'Wrist',
  hand: 'Hand/Gripper'
};

export const JOINT_LIMITS = {
  base: { min: 0, max: 180 },
  shoulder: { min: 0, max: 180 },
  elbow: { min: 0, max: 180 },
  wrist: { min: 0, max: 180 },
  hand: { min: 0, max: 180 }
};
