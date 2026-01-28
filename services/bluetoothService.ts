
import { Command } from '../types';

/**
 * Note: Standard Browsers use Web Bluetooth (BLE). 
 * Acebott and ESP32 robotic arms often use specific service UUIDs.
 * Web Bluetooth REQUIRES HTTPS or localhost.
 */
class BluetoothService {
  private device: any = null;
  private characteristic: any = null;

  // Standard ESP32 Service UUIDs
  // 1. Generic ESP32 Service
  // 2. Nordic UART Service (NUS) - Very common for serial-over-BLE in robotic kits
  private SERVICE_UUIDS = [
    '4fafc201-1fb5-459e-8fcc-c5c9c331914b', // Default ESP32
    '6e400001-b5a3-f393-e0a9-e50e24dcca9e'  // Nordic UART Service
  ];
  
  private CHARACTERISTIC_UUIDS = [
    'beb5483e-36e1-4688-b7f5-ea07361b26a8', // Default ESP32
    '6e400002-b5a3-f393-e0a9-e50e24dcca9e'  // NUS RX (Write)
  ];

  isSupported(): boolean {
    return typeof navigator !== 'undefined' && !!(navigator as any).bluetooth;
  }

  async connect(): Promise<string> {
    if (!this.isSupported()) {
      throw new Error("Web Bluetooth is not supported by this browser. Please use Chrome on Android or ensure you are using HTTPS.");
    }

    try {
      this.device = await (navigator as any).bluetooth.requestDevice({
        filters: [
          { namePrefix: 'Acebott' },
          { namePrefix: 'ESP32' },
          { namePrefix: 'ROBO' },
          { namePrefix: 'Servo' }
        ],
        optionalServices: this.SERVICE_UUIDS
      });

      const server = await this.device.gatt?.connect();
      
      // Try to find any of the supported services
      let service = null;
      for (const uuid of this.SERVICE_UUIDS) {
        try {
          service = await server?.getPrimaryService(uuid);
          if (service) break;
        } catch (e) {
          continue;
        }
      }

      if (!service) throw new Error("Compatible service not found on device.");

      // Try to find a writable characteristic
      for (const uuid of this.CHARACTERISTIC_UUIDS) {
        try {
          this.characteristic = await service.getCharacteristic(uuid);
          if (this.characteristic) break;
        } catch (e) {
          continue;
        }
      }

      if (!this.characteristic) throw new Error("Writable characteristic not found.");

      return this.device.name || 'Acebott Arm';
    } catch (error: any) {
      console.error('Bluetooth connection failed:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.device?.gatt?.connected) {
      this.device.gatt.disconnect();
    }
    this.device = null;
    this.characteristic = null;
  }

  async sendCommand(command: Command): Promise<void> {
    if (!this.characteristic) {
      console.warn('Demo Mode: Sending command', command);
      return new Promise(resolve => setTimeout(resolve, 200));
    }

    try {
      const encoder = new TextEncoder();
      // Most ESP32 robotic arms expect a JSON string ending with a newline
      const data = encoder.encode(JSON.stringify(command) + '\n');
      await this.characteristic.writeValue(data);
    } catch (error) {
      console.error('Failed to send command:', error);
    }
  }

  isConnected(): boolean {
    return !!this.device?.gatt?.connected;
  }
}

export const bluetoothService = new BluetoothService();
