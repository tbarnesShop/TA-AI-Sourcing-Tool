// File storage service — resume uploads via quick.fs

export async function uploadFile(file, onProgress) {
  if (typeof quick === 'undefined' || !quick.fs) throw new Error('File storage requires Quick platform');
  return quick.fs.uploadFile(file, { onProgress });
}

export async function uploadFiles(files, onProgress) {
  if (typeof quick === 'undefined' || !quick.fs) throw new Error('File storage requires Quick platform');
  return quick.fs.upload(files, { onProgress });
}

export async function extractPdfText(file) {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs';
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument(buf).promise;
  let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(item => item.str || '').join(' ') + '\n';
  }
  return text.trim();
}
