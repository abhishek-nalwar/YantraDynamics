import React from 'react';
import { Bot, Route, Plane, Car, ArrowRight, Sparkles } from 'lucide-react';
import { KitType } from '../types';

interface KitSelectorProps {
  onSelect: (kit: KitType) => void;
  username: string;
}

const KITS = [
  {
    id: KitType.ROBOTIC_ARM,
    title: 'Mini Robotic Arm',
    description: 'Master 4-DOF movement and precision gripping.',
    icon: <Bot className="w-10 h-10" />,
    // Using a high-quality flat-lay representation matching the user's kit photo
    imageUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=800', 
    color: 'bg-indigo-600',
    hoverColor: 'hover:bg-indigo-700',
    tags: ['4-DOF', 'Servos', 'Arduino']
  },
  {
    id: KitType.LINE_FOLLOWER,
    title: 'Line Follower',
    description: 'Program IR sensors to track complex paths.',
    icon: <Route className="w-10 h-10" />,
    color: 'bg-slate-800',
    hoverColor: 'hover:bg-slate-900',
    tags: ['IR Sensors', 'PID']
  },
  {
    id: KitType.DRONE,
    title: 'Edu-Drone',
    description: 'Stabilize flight and explore aerial maneuvers.',
    icon: <Plane className="w-10 h-10" />,
    color: 'bg-sky-500',
    hoverColor: 'hover:bg-sky-600',
    tags: ['Flight Core', 'IMU']
  },
  {
    id: KitType.AUTONOMOUS_CAR,
    title: 'Autonomous Car',
    description: 'Use Ultrasonic sensors to avoid obstacles.',
    icon: <Car className="w-10 h-10" />,
    color: 'bg-emerald-600',
    hoverColor: 'hover:bg-emerald-700',
    tags: ['AI Lite', 'Sonar']
  }
];

const KitSelector: React.FC<KitSelectorProps> = ({ onSelect, username }) => {
  return (
    <div className="h-full w-full bg-slate-50 flex flex-col p-6 overflow-y-auto">
      <div className="max-w-5xl mx-auto w-full pt-8 pb-12">
        <header className="mb-12">
          <div className="flex items-center gap-3 mb-2">
            <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Mission Control
            </span>
          </div>
          <h1 className="text-4xl font-brand text-slate-900 mb-2">Welcome back, {username}!</h1>
          <p className="text-slate-500 font-semibold">Select the hardware kit you are building today.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {KITS.map((kit) => (
            <button
              key={kit.id}
              onClick={() => onSelect(kit.id)}
              className="group bg-white rounded-[3rem] border-2 border-slate-100 shadow-sm hover:shadow-2xl hover:border-indigo-200 transition-all text-left flex flex-col h-[340px] relative overflow-hidden active:scale-[0.98]"
            >
              {/* Kit Image Backdrop or Background Icon */}
              {kit.imageUrl ? (
                <div className="absolute inset-0 w-full h-full">
                  <img 
                    src={kit.imageUrl} 
                    alt={kit.title} 
                    className="w-full h-full object-cover opacity-20 group-hover:opacity-40 group-hover:scale-105 transition-all duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-white via-white/80 to-transparent" />
                </div>
              ) : (
                <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity">
                  {React.cloneElement(kit.icon as React.ReactElement<any>, { className: 'w-64 h-64' })}
                </div>
              )}

              <div className="relative z-10 p-8 flex flex-col justify-between h-full">
                <div>
                  <div className={`${kit.color} w-16 h-16 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg group-hover:scale-110 transition-transform group-hover:rotate-3`}>
                    {kit.icon}
                  </div>
                  <h3 className="text-3xl font-brand text-slate-800 mb-2">{kit.title}</h3>
                  <p className="text-slate-500 text-sm font-semibold leading-relaxed max-w-[240px]">
                    {kit.description}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <div className="flex gap-2">
                    {kit.tags.map(tag => (
                      <span key={tag} className="text-[10px] font-black bg-slate-900/5 text-slate-600 px-3 py-1.5 rounded-xl uppercase tracking-widest border border-slate-900/5">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className={`${kit.color} p-4 rounded-full text-white opacity-0 group-hover:opacity-100 translate-x-4 group-hover:translate-x-0 transition-all shadow-xl`}>
                    <ArrowRight className="w-6 h-6" />
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default KitSelector;