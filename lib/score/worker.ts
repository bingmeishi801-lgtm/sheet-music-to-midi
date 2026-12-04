import { recognizePage } from './recognize.mjs';

self.addEventListener('message', (event: MessageEvent<{rgba: Uint8ClampedArray; width: number; height: number; pageNumber: number}>) => {
  const { rgba, width, height, pageNumber } = event.data;
  try {
    self.postMessage({ ...recognizePage({ data: rgba, width, height }, pageNumber), width, height });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'recognition_failed' });
  }
});
