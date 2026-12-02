import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('public/pdfjs', { recursive: true });
copyFileSync('node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs', 'public/pdfjs/pdf.worker.min.mjs');
