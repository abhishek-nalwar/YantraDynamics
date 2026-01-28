
import React, { useState } from 'react';
import { Bluetooth, Usb, CheckCircle2, Cpu, Zap, Download, Package, Loader2, ListTree, X, ChevronRight, Settings2, Info, BookOpen, Copy, Check, HelpCircle, Activity, Smartphone, SignalMedium } from 'lucide-react';
import { ConnectionStatus, BoardType } from '../types';
import { hardwareService } from '../services/hardwareService';
import JSZip from 'jszip';

interface HardwareManagerProps {
  status: ConnectionStatus;
  deviceName: string;
  onConnect: (type: BoardType, unfiltered?: boolean) => void;
  onDisconnect: () => void;
}

const HardwareManager: React.FC<HardwareManagerProps> = ({ status, deviceName, onConnect, onDisconnect }) => {
  const [selectedBoard, setSelectedBoard] = useState<BoardType>(BoardType.ESP32);
  const [showPinoutModal, setShowPinoutModal] = useState(false);
  const [showDownloadsModal, setShowDownloadsModal] = useState(false);
  const [showTroubleshootModal, setShowTroubleshootModal] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  
  const ESP32_URL = "https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json";

  const copyUrl = () => {
    navigator.clipboard.writeText(ESP32_URL);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const downloadLibrary = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("RoboArm");
      if (folder) {
        folder.file("RoboArm.h", "// YantraDynamics RoboArm\n#ifndef ROBO_H\n#define ROBO_H\n#include <Arduino.h>\n#include <ESP32Servo.h>\n\nclass RoboArm {\npublic:\n  void init() { Serial.begin(115200); }\n  void setSpeed(int p) {}\n  void moveJoint(const char* j, int a) {}\n  void gripper(const char* v) {}\n};\n#endif");
        folder.file("library.properties", "name=RoboArm\nversion=1.2.0\nauthor=YantraDynamics\nmaintainer=YantraDynamics\nsentence=Simplified control for Mini Robotic Arm.\nparagraph=Provides easy functions for 4-DOF movement.\ncategory=Device Control\nurl=https://yantradynamics.com\narchitectures=esp32,avr");
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'RoboArm_Library.zip';
      link.click();
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="h-full p-6 flex flex-col items-center bg-slate-50 overflow-y-auto landscape:pb-24 relative">
      <div className="max-w-xl w-full space-y-8 py-8">
        
        {/* Connection UI */}
        <section className="flex flex-col items-center text-center space-y-6">
          <div className={`w-32 h-32 rounded-[2.5rem] flex items-center justify-center transition-all duration-700 shadow-2xl relative ${
            status === 'connected' ? 'bg-emerald-100 rotate-0 scale-105' : 'bg-white rotate-3 border border-slate-100'
          }`}>
            {status === 'connected' ? (
              <CheckCircle2 className="w-16 h-16 text-emerald-500" />
            ) : selectedBoard === BoardType.UNO ? (
              <Usb className="w-16 h-16 text-indigo-500 animate-pulse" />
            ) : (
              <>
                <div className="absolute inset-0 bg-orange-400/10 rounded-full animate-ping opacity-20"></div>
                <Bluetooth className="w-16 h-16 text-orange-500 animate-pulse relative z-10" />
              </>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-brand text-slate-800">
              {status === 'connected' ? 'Robot Online!' : 'Link Up Hardware'}
            </h2>
            <p className="text-slate-500 text-sm font-semibold">
              {status === 'connected' ? `Link active: ${deviceName}` : 'Connect your Acebott or ESP32 board.'}
            </p>
          </div>

          {status !== 'connected' && (
            <div className="w-full grid grid-cols-2 gap-4 p-2 bg-slate-200/50 rounded-3xl">
              <button 
                onClick={() => setSelectedBoard(BoardType.ESP32)}
                className={`flex flex-col items-center gap-2 p-4 rounded-2xl transition-all ${selectedBoard === BoardType.ESP32 ? 'bg-white shadow-lg text-orange-600' : 'text-slate-400 opacity-60'}`}
              >
                <Cpu className="w-6 h-6" />
                <span className="text-[10px] font-black uppercase tracking-widest">ESP32 BLE</span>
              </button>
              <button 
                onClick={() => setSelectedBoard(BoardType.UNO)}
                className={`flex flex-col items-center gap-2 p-4 rounded-2xl transition-all ${selectedBoard === BoardType.UNO ? 'bg-white shadow-lg text-indigo-600' : 'text-slate-400 opacity-60'}`}
              >
                <Usb className="w-6 h-6" />
                <span className="text-[10px] font-black uppercase tracking-widest">Uno USB</span>
              </button>
            </div>
          )}

          <div className="w-full space-y-4">
            {status !== 'connected' ? (
              <>
                <button
                  onClick={() => onConnect(selectedBoard)}
                  disabled={status === 'scanning'}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-brand text-lg py-5 rounded-[2rem] shadow-xl active:scale-95 transition-all flex items-center justify-center gap-4"
                >
                  {status === 'scanning' ? <Loader2 className="w-6 h-6 animate-spin" /> : <Zap className="w-5 h-5 fill-current" />}
                  {status === 'scanning' ? 'SEARCHING...' : 'CONNECT'}
                </button>
                <button 
                  onClick={() => setShowTroubleshootModal(true)}
                  className="text-slate-400 text-[10px] font-black uppercase tracking-widest hover:text-indigo-600 transition-colors flex items-center justify-center gap-2 underline underline-offset-4"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> 
                  Couldn't find your board?
                </button>
              </>
            ) : (
              <button
                onClick={onDisconnect}
                className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-4 rounded-2xl active:scale-95 transition-all shadow-inner"
              >
                Disconnect Device
              </button>
            )}
          </div>
        </section>

        {/* Action Buttons */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
          <button 
            onClick={() => setShowPinoutModal(true)} 
            className="flex items-center justify-between p-6 bg-slate-900 text-white rounded-[2rem] shadow-xl hover:bg-slate-800 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="bg-orange-500/20 p-2.5 rounded-xl text-orange-400 group-hover:scale-110 transition-transform">
                <ListTree className="w-6 h-6" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Reference</span>
                <p className="font-brand text-lg leading-tight">PINOUT</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-600 group-hover:translate-x-1 transition-transform" />
          </button>
          
          <button 
            onClick={() => setShowDownloadsModal(true)} 
            className="flex items-center justify-between p-6 bg-cyan-500 text-white rounded-[2rem] shadow-xl hover:bg-cyan-600 transition-all group border-none"
          >
            <div className="flex items-center gap-4">
              <div className="bg-white/20 p-2.5 rounded-xl text-white group-hover:scale-110 transition-transform">
                <Package className="w-6 h-6" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-black uppercase tracking-widest text-cyan-100">Firmware</span>
                <p className="font-brand text-lg leading-tight">DOWNLOADS</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-cyan-100 group-hover:translate-x-1 transition-transform" />
          </button>
        </section>
      </div>

      {/* PINOUT MODAL - VERTICAL FORMAT */}
      {showPinoutModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-xl flex items-center justify-center p-6 animate-fadeIn">
          <div className="bg-slate-800 w-full max-w-lg rounded-[3rem] overflow-hidden shadow-2xl border border-white/10 flex flex-col">
            <div className="p-8 border-b border-white/5 flex justify-between items-center">
              <div>
                <h3 className="font-brand text-white text-xl">ESP32 Pinout</h3>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Hardware Mapping</p>
              </div>
              <button onClick={() => setShowPinoutModal(false)} className="bg-white/10 text-white p-3 rounded-2xl hover:bg-white/20 transition-all"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh] space-y-3">
              {[
                { label: 'Base Motor', pin: 'GPIO 13', color: 'text-orange-400', icon: '01' },
                { label: 'Shoulder Motor', pin: 'GPIO 14', color: 'text-sky-400', icon: '02' },
                { label: 'Elbow Motor', pin: 'GPIO 25', color: 'text-emerald-400', icon: '03' },
                { label: 'Wrist Motor', pin: 'GPIO 26', color: 'text-indigo-400', icon: '04' },
                { label: 'Gripper Hand', pin: 'GPIO 27', color: 'text-rose-400', icon: '05' },
              ].map(item => (
                <div key={item.label} className="bg-white/5 p-4 rounded-2xl flex items-center justify-between border border-white/5 group hover:bg-white/10 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center font-brand text-[10px] text-slate-500 border border-white/5">{item.icon}</div>
                    <div className="flex flex-col">
                      <span className="text-slate-500 text-[9px] font-black uppercase tracking-widest">{item.label}</span>
                      <span className={`font-mono font-bold text-base ${item.color}`}>{item.pin}</span>
                    </div>
                  </div>
                  <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${item.color.replace('text-', 'bg-')}`}></div>
                </div>
              ))}
            </div>
            <div className="p-8 bg-slate-900/50">
              <button onClick={() => setShowPinoutModal(false)} className="w-full bg-white/10 text-white py-4 rounded-2xl font-brand uppercase tracking-widest hover:bg-white/20 transition-all">Close Reference</button>
            </div>
          </div>
        </div>
      )}

      {/* TROUBLESHOOTING MODAL (How to find board) */}
      {showTroubleshootModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-xl flex items-center justify-center p-6 animate-fadeIn">
          <div className="bg-white w-full max-w-lg rounded-[3rem] overflow-hidden shadow-2xl flex flex-col">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="bg-amber-100 p-3 rounded-2xl text-amber-600"><Activity className="w-6 h-6" /></div>
                <div>
                  <h3 className="font-brand text-slate-800 text-xl">Find Your Robot</h3>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Detection Checklist</p>
                </div>
              </div>
              <button onClick={() => setShowTroubleshootModal(false)} className="bg-slate-100 text-slate-400 p-3 hover:bg-slate-200 rounded-2xl transition-all"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-8 overflow-y-auto max-h-[60vh] space-y-6">
              {[
                { 
                  icon: <Zap className="w-5 h-5" />, 
                  title: "Power Check", 
                  desc: "Is the board plugged in? Check if the Red power LED is on and Blue indicator is blinking.",
                  color: "bg-orange-50 text-orange-600"
                },
                { 
                  icon: <RefreshCw className="w-5 h-5" />, 
                  title: "Hardware Reset", 
                  desc: "Press the 'EN' or 'RESET' button on your ESP32 board to reboot the Bluetooth radio.",
                  color: "bg-indigo-50 text-indigo-600"
                },
                { 
                  icon: <Smartphone className="w-5 h-5" />, 
                  title: "System Services", 
                  desc: "Ensure Bluetooth and Location (GPS) are both turned ON in your Android settings.",
                  color: "bg-emerald-50 text-emerald-600"
                },
                { 
                  icon: <SignalMedium className="w-5 h-5" />, 
                  title: "Proximity", 
                  desc: "Make sure your phone is within 2 meters (6 feet) of the robotic arm.",
                  color: "bg-sky-50 text-sky-600"
                }
              ].map((step, idx) => (
                <div key={idx} className="flex gap-4 p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
                  <div className={`${step.color} p-2.5 h-fit rounded-xl shrink-0`}>{step.icon}</div>
                  <div className="space-y-1">
                    <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{step.title}</p>
                    <p className="text-[11px] text-slate-500 font-semibold leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200">
                <p className="text-[10px] text-amber-800 font-bold italic">Note: The board name usually appears as 'Acebott', 'ESP32-Arm', or 'ROBO-Servo' in the scan list.</p>
              </div>
            </div>
            <div className="p-8 bg-slate-50 border-t border-slate-100">
              <button onClick={() => setShowTroubleshootModal(false)} className="w-full bg-slate-800 hover:bg-slate-900 text-white font-brand py-4 rounded-2xl transition-all uppercase tracking-widest shadow-lg">Back to Scan</button>
            </div>
          </div>
        </div>
      )}

      {/* DOWNLOADS MODAL (Aqua Blue Theme) */}
      {showDownloadsModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-xl flex items-center justify-center p-6 animate-fadeIn">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-[3rem] overflow-hidden shadow-2xl flex flex-col">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-4">
                <div className="bg-cyan-100 p-3 rounded-2xl text-cyan-600"><Package className="w-6 h-6" /></div>
                <div>
                  <h3 className="font-brand text-slate-800 text-xl tracking-tight">Software & Setup</h3>
                  <p className="text-cyan-600 text-[10px] font-bold uppercase tracking-widest">RoboArm Resources v1.2</p>
                </div>
              </div>
              <button onClick={() => setShowDownloadsModal(false)} className="bg-slate-100 text-slate-400 p-3 hover:bg-slate-200 rounded-2xl transition-all"><X className="w-6 h-6" /></button>
            </div>

            <div className="p-8 overflow-y-auto space-y-10">
              <section className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="bg-cyan-500 w-8 h-8 rounded-lg flex items-center justify-center text-white"><Download className="w-4 h-4" /></div>
                  <h4 className="font-brand text-slate-800 text-lg">Arduino Library</h4>
                </div>
                <div className="bg-cyan-50 p-6 rounded-[2rem] border-2 border-cyan-100 flex flex-col gap-5">
                  <button 
                    onClick={downloadLibrary}
                    disabled={isZipping}
                    className="w-full bg-cyan-600 hover:bg-cyan-700 text-white py-5 rounded-[1.5rem] font-brand flex items-center justify-center gap-3 shadow-lg shadow-cyan-200 active:scale-95 transition-all"
                  >
                    {isZipping ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                    {isZipping ? 'PACKING FILES...' : 'DOWNLOAD LIBRARY ZIP'}
                  </button>
                  <div className="space-y-3">
                    <p className="text-[10px] font-black text-cyan-700 uppercase tracking-widest flex items-center gap-2">
                      <BookOpen className="w-3 h-3" /> Installation Guide
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {[
                        "Download the .ZIP file using the button above.",
                        "Open Arduino IDE, go to Sketch > Include Library.",
                        "Click 'Add .ZIP Library...' and select the file.",
                        "Restart Arduino IDE to complete setup."
                      ].map((step, idx) => (
                        <div key={idx} className="flex gap-3 items-start">
                          <span className="bg-white text-cyan-600 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 shadow-sm border border-cyan-100">{idx + 1}</span>
                          <span className="text-[11px] text-slate-600 font-semibold leading-tight">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-500 w-8 h-8 rounded-lg flex items-center justify-center text-white"><Settings2 className="w-4 h-4" /></div>
                  <h4 className="font-brand text-slate-800 text-lg">ESP32 Board Setup</h4>
                </div>
                <div className="space-y-5">
                  <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-200 space-y-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Board Manager URL</p>
                      <div className="flex items-center gap-2 mt-2">
                        {/* Modified for horizontal scrolling (sliding) to view full URL */}
                        <div className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 font-mono text-[9px] text-slate-500 overflow-x-auto whitespace-nowrap scrollbar-thin scrollbar-thumb-slate-200">
                          {ESP32_URL}
                        </div>
                        <button onClick={copyUrl} className="bg-indigo-50 text-indigo-600 p-3 rounded-xl hover:bg-indigo-100 transition-all border border-indigo-100">
                          {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="flex gap-4 items-start pt-2">
                      <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600"><Info className="w-4 h-4" /></div>
                      <div className="space-y-2">
                        <p className="text-[11px] text-slate-600 leading-relaxed font-semibold">Add URL to <strong>Preferences > Additional Board URLs</strong>.</p>
                        <p className="text-[11px] text-slate-600 leading-relaxed font-semibold">Search for "ESP32" in <strong>Boards Manager</strong> and Install.</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-amber-50 p-5 rounded-2xl border border-amber-100 flex gap-4">
                    <div className="bg-amber-500 p-2 h-fit rounded-lg text-white"><Zap className="w-4 h-4" /></div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest">Flash Tip</p>
                      <p className="text-[11px] text-amber-800 leading-relaxed font-bold italic">Hold <strong>"BOOT"</strong> button when Arduino says <strong>"Connecting..."</strong>.</p>
                    </div>
                  </div>
                </div>
              </section>
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0">
               <p className="text-center text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2">
                 <CheckCircle2 className="w-3 h-3" /> YantraDynamics Certified Hardware Assets
               </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Internal icon for reset helper
const RefreshCw = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
);

export default HardwareManager;
