
export type Joint = 'base' | 'shoulder' | 'elbow' | 'wrist' | 'hand';

export enum BoardType {
  ESP32 = 'ESP32 (Bluetooth)',
  UNO = 'Arduino Uno (USB)'
}

export enum KitType {
  ROBOTIC_ARM = 'Robotic Arm',
  LINE_FOLLOWER = 'Line Follower',
  DRONE = 'Drone',
  AUTONOMOUS_CAR = 'Autonomous Car'
}

export enum BlockType {
  START = 'start',
  STOP = 'stop',
  MOVE = 'move',
  GRIPPER = 'gripper',
  WAIT = 'wait',
  REPEAT = 'repeat',
  SPEED = 'speed',
  IF_TOUCH = 'if_touch'
}

export enum Level {
  BEGINNER = 'Beginner',
  INTERMEDIATE = 'Intermediate',
  PRO = 'Pro'
}

export interface Block {
  id: string;
  type: BlockType;
  value?: any;
  subBlocks?: Block[];
}

export interface Command {
  cmd: string;
  joint?: Joint;
  angle?: number;
  action?: 'open' | 'close';
  duration?: number;
  speed?: number;
  program?: any[]; // Added for bulk sync
}

export type ConnectionStatus = 'disconnected' | 'scanning' | 'connecting' | 'connected';
