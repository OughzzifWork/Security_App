export type ScannerProtocol = 'WIA' | 'TWAIN' | 'ESCL' | 'SANE' | 'WEBSCAN';

export interface ScannerDeviceConfig {
  id: string;
  name: string;
  brand: 'HP' | 'CANON' | 'EPSON' | 'BROTHER' | 'FUJITSU' | 'GENERIC';
  model: string;
  protocol: ScannerProtocol;
  connectionType: 'USB' | 'NETWORK_IP' | 'TWAIN_DRIVER' | 'WIA_SERVICE';
  ipAddress?: string;
  port?: number;
  isDefault: boolean;
  resolutionDpi: number;
  colorMode: 'color' | 'grayscale' | 'bw';
  feedSource: 'flatbed' | 'adf' | 'auto';
  autoOcrCrop: boolean;
  status: 'ONLINE' | 'STANDBY' | 'BUSY' | 'OFFLINE';
  lastTestedAt?: string;
  lastTestResult?: {
    success: boolean;
    latencyMs: number;
    message: string;
    lampReady: boolean;
    feederReady: boolean;
    details?: string;
  };
}

export interface ScannerTestDiagnostics {
  step: 'PING' | 'DRIVER_HANDSHAKE' | 'LAMP_TEST' | 'CALIBRATION' | 'ACQUISITION_PREVIEW' | 'OCR_PARSE' | 'COMPLETED' | 'FAILED';
  progress: number;
  logs: Array<{
    timestamp: string;
    level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR';
    text: string;
  }>;
  acquiredImageSample?: string;
  extractedSamplePlate?: string;
}
