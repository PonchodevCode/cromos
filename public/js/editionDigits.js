/** Dígitos «2» y «6» independientes — render en resolución nativa de la máscara */
const EditionDigits = (function () {
  let mask2 = null;
  let mask6 = null;

  function processMaskToAlpha(source) {
    const c =
      source instanceof HTMLCanvasElement
        ? source
        : (() => {
            const cv = document.createElement("canvas");
            cv.width = source.width;
            cv.height = source.height;
            cv.getContext("2d").drawImage(source, 0, 0);
            return cv;
          })();

    const x = c.getContext("2d");
    const id = x.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < id.data.length; i += 4) {
      const r = id.data[i];
      const g = id.data[i + 1];
      const b = id.data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      id.data[i] = 255;
      id.data[i + 1] = 255;
      id.data[i + 2] = 255;
      id.data[i + 3] = lum < 140 ? 255 : 0;
    }
    x.putImageData(id, 0, 0);
    return new Promise((resolve) => {
      const out = new Image();
      out.onload = () => resolve(out);
      out.src = c.toDataURL("image/png");
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  async function loadMasks(src2, src6) {
    const [img2, img6] = await Promise.all([loadImage(src2), loadImage(src6)]);
    mask2 = await processMaskToAlpha(img2);
    mask6 = await processMaskToAlpha(img6);
    return { mask2, mask6 };
  }

  function drawStripes(ctx, w, h, colors) {
    const n = colors.length;
    const bandH = h / n;
    colors.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, Math.floor(i * bandH), w, Math.ceil(bandH) + 1);
    });
  }

  /** Render nítido: pinta a resolución nativa de la máscara y escala con suavizado alto */
  function drawDigit(ctx, mask, colors, destX, destY, destW, destH) {
    if (!mask || !colors?.length) return false;

    const nw = mask.width;
    const nh = mask.height;
    const off = document.createElement("canvas");
    off.width = nw;
    off.height = nh;
    const ox = off.getContext("2d");
    drawStripes(ox, nw, nh, colors);
    ox.globalCompositeOperation = "destination-in";
    ox.drawImage(mask, 0, 0);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(off, destX, destY, destW, destH);
    ctx.restore();
    return true;
  }

  function draw2(ctx, colors, x, y, w, h) {
    return drawDigit(ctx, mask2, colors, x, y, w, h);
  }

  function draw6(ctx, colors, x, y, w, h) {
    return drawDigit(ctx, mask6, colors, x, y, w, h);
  }

  function isReady() {
    return !!(mask2 && mask6);
  }

  function colorsForDigit(flagColors, digit) {
    if (!flagColors?.length) return ["#ffffff"];
    if (flagColors.length >= 3) return flagColors;
    if (digit === "2") return [flagColors[0]];
    return [flagColors[flagColors.length - 1]];
  }

  return { loadMasks, draw2, draw6, isReady, colorsForDigit };
})();
