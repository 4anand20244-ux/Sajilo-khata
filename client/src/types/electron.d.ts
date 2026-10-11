export {};

declare global {
  interface Window {
    pharmacy?: {
      isDesktop: boolean;
      restart: () => void;
      listPrinters: () => Promise<{ name: string; isDefault?: boolean }[]>;
      getPrintSettings: () => Promise<{ deviceName: string; silent: boolean }>;
      setPrintSettings: (s: { deviceName?: string; silent?: boolean }) => Promise<{
        deviceName: string;
        silent: boolean;
      }>;
      printImage: (
        dataUrl: string,
        options?: { silent?: boolean; deviceName?: string }
      ) => Promise<{ success: boolean }>;
    };
  }
}
