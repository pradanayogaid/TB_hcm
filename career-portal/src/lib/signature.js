export function transparentSignature(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        const data = context.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = data.data;
        for (let i = 0; i < pixels.length; i += 4) {
          const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
          if (brightness > 228) pixels[i + 3] = Math.round(pixels[i + 3] * (255 - brightness) / 27);
        }
        context.putImageData(data, 0, 0);
        canvas.toBlob(blob => {
          URL.revokeObjectURL(url);
          if (!blob) { reject(new Error('Tanda tangan gagal diproses.')); return; }
          resolve(new File([blob], 'tanda-tangan.png', { type: 'image/png' }));
        }, 'image/png');
      } catch (error) { URL.revokeObjectURL(url); reject(error); }
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('File gambar tidak valid.')); };
    image.src = url;
  });
}
