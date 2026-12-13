import { PDFDocument } from 'pdf-lib';

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read image'));
    };
    img.src = url;
  });
}

export async function compressImageToJpegBytes(file, maxDimension = 1800, quality = 0.82) {
  const img = await loadImage(file);
  let { width, height } = img;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  const arrayBuffer = await blob.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

export async function convertImagesToSinglePdf(imageFiles, outputTitle = 'scanned-document') {
  const pdfDoc = await PDFDocument.create();

  for (const file of imageFiles) {
    const jpegBytes = await compressImageToJpegBytes(file);
    const embeddedImage = await pdfDoc.embedJpg(jpegBytes);
    const { width, height } = embeddedImage.scale(1);
    const page = pdfDoc.addPage([width, height]);
    page.drawImage(embeddedImage, {
      x: 0,
      y: 0,
      width,
      height,
    });
  }

  const pdfBytes = await pdfDoc.save();
  const safeBase = (outputTitle || 'scanned-document').replace(/[^a-zA-Z0-9-_ ]/g, '').trim() || 'document';
  return new File([pdfBytes], `${safeBase}.pdf`, { type: 'application/pdf' });
}

export async function compressSingleImageFile(file) {
  if (!file.type.startsWith('image/') || file.type.includes('heic') || file.type.includes('heif')) {
    return file;
  }
  const jpegBytes = await compressImageToJpegBytes(file);
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
  return new File([jpegBytes], `${baseName}.jpg`, { type: 'image/jpeg' });
}
