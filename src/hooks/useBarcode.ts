import { RefObject } from 'react'
import { BrowserMultiFormatReader } from '@zxing/library'

export function useBarcodeScanner() {
  const reader = new BrowserMultiFormatReader()

  const startScanning = async (
    videoRef: RefObject<HTMLVideoElement>,
    onDetected: (code: string) => void,
    onError: () => void
  ) => {
    try {
      await reader.decodeFromVideoDevice(null, videoRef.current!, (result) => {
        if (result) {
          reader.reset()
          onDetected(result.getText())
        }
      })
    } catch {
      onError()
    }
  }

  const stopScanning = () => reader.reset()

  return { startScanning, stopScanning }
}
