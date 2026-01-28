
import { Command, BoardType, Block, BlockType } from '../types';

class HardwareService {
  private device: any = null;
  private characteristic: any = null; 
  private port: any = null; 
  private writer: any = null; 
  private currentBoard: BoardType = BoardType.ESP32;

  private BLE_SERVICE_UUIDS = [
    '4fafc201-1fb5-459e-8fcc-c5c9c331914b',
    '6e400001-b5a3-f393-e0a9-e50e24dcca9e'
  ];
  
  private BLE_CHARACTERISTIC_UUIDS = [
    'beb5483e-36e1-4688-b7f5-ea07361b26a8',
    '6e400002-b5a3-f393-e0a9-e50e24dcca9e'
  ];

  isBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && !!(navigator as any).bluetooth;
  }

  isSerialSupported(): boolean {
    return typeof navigator !== 'undefined' && !!(navigator as any).serial;
  }

  async connect(boardType: BoardType, unfiltered: boolean = false): Promise<string> {
    this.currentBoard = boardType;
    if (boardType === BoardType.UNO) {
      return this.connectSerial();
    } else {
      return this.connectBluetooth(unfiltered);
    }
  }

  private async connectSerial(): Promise<string> {
    if (!this.isSerialSupported()) {
      throw new Error("Web Serial not supported in this browser.");
    }
    try {
      this.port = await (navigator as any).serial.requestPort();
      await this.port.open({ baudRate: 115200 });
      this.writer = this.port.writable.getWriter();
      return "Arduino Uno (USB)";
    } catch (e) {
      throw e;
    }
  }

  private async connectBluetooth(unfiltered: boolean = false): Promise<string> {
    if (!this.isBluetoothSupported()) {
      throw new Error("Web Bluetooth not supported.");
    }

    try {
      const options: any = unfiltered 
        ? { acceptAllDevices: true, optionalServices: this.BLE_SERVICE_UUIDS }
        : { 
            filters: [{ namePrefix: 'Acebott' }, { namePrefix: 'ESP32' }, { namePrefix: 'ROBO' }, { namePrefix: 'Servo' }],
            optionalServices: this.BLE_SERVICE_UUIDS 
          };

      this.device = await (navigator as any).bluetooth.requestDevice(options);

      const server = await this.device.gatt?.connect();
      let service = null;
      for (const uuid of this.BLE_SERVICE_UUIDS) {
        try {
          service = await server?.getPrimaryService(uuid);
          if (service) break;
        } catch (e) { continue; }
      }

      if (!service) throw new Error("Compatible service not found. Ensure the correct firmware is flashed.");

      for (const uuid of this.BLE_CHARACTERISTIC_UUIDS) {
        try {
          this.characteristic = await service.getCharacteristic(uuid);
          if (this.characteristic) break;
        } catch (e) { continue; }
      }

      if (!this.characteristic) throw new Error("Writable characteristic not found.");
      return this.device.name || 'ESP32 Arm';
    } catch (error: any) {
      throw error;
    }
  }

  async disconnect() {
    try {
      if (this.device?.gatt?.connected) this.device.gatt.disconnect();
      if (this.writer) await this.writer.close();
      if (this.port) await this.port.close();
    } catch (e) {
      console.error(e);
    } finally {
      this.device = null;
      this.characteristic = null;
      this.port = null;
      this.writer = null;
    }
  }

  async syncProgram(blocks: Block[]): Promise<void> {
    const instructionSet = blocks.map(b => {
      switch (b.type) {
        case BlockType.MOVE: return { t: 'm', j: b.value.joint[0], a: b.value.angle };
        case BlockType.WAIT: return { t: 'w', d: b.value * 1000 };
        case BlockType.GRIPPER: return { t: 'g', v: b.value === 'open' ? 1 : 0 };
        case BlockType.SPEED: return { t: 's', p: b.value };
        case BlockType.REPEAT: return { t: 'l', c: b.value.times };
        default: return null;
      }
    }).filter(Boolean);

    await this.sendCommand({
      cmd: 'sync_program',
      program: instructionSet
    });
  }

  async sendCommand(command: Command): Promise<void> {
    const encoder = new TextEncoder();
    const dataString = JSON.stringify(command) + '\n';
    const data = encoder.encode(dataString);

    try {
      if (this.currentBoard === BoardType.UNO && this.writer) {
        await this.writer.write(data);
      } else if (this.characteristic) {
        await this.characteristic.writeValue(data);
      } else {
        console.info('Simulated Payload Sent:', dataString);
      }
    } catch (error) {
      console.error('Failed to send command:', error);
      throw error;
    }
  }

  isConnected(): boolean {
    return !!(this.device?.gatt?.connected || this.port);
  }
}

export const hardwareService = new HardwareService();
