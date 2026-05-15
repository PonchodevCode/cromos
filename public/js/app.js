(function () {
  const W = 400;
  const H = 560;

  const FOOTER_LEFT_RATIO = 0.7;

  const LAYOUT_DEFAULTS = {
    digit2: { x: -10, y: 0, scale: 100 },
    digit6: { x: 30, y: 55, scale: 100 },
    photo: { x: 0, y: 15, scale: 105 },
    country: { x: 0, y: 0, scale: 100 },
    badge: { x: 0, y: 0, scale: 100 },
    footer: { x: 0, y: 0, scale: 100 },
    stamp: { x: 0, y: 0, scale: 100 },
    miniFlag: { x: 0, y: 0, scale: 100 },
  };

  const LAYOUT_META = {
    digit2: { label: "Número «2» de fondo", scale: true },
    digit6: { label: "Número «6» de fondo", scale: true },
    photo: { label: "Foto del jugador", scale: true },
    country: { label: "Código país + bandera (30%)", scale: true },
    badge: { label: "Emblema superior", scale: true },
    footer: { label: "Cajas de datos (70%)", scale: true },
    stamp: { label: "Sello amarillo", scale: true },
    miniFlag: { label: "Mini bandera inferior", scale: false },
  };

  const state = {
    bgPresetId: "teal",
    customBgColor: "#3db8b0",
    photo: null,
    rawPhoto: null,
    layout: JSON.parse(JSON.stringify(LAYOUT_DEFAULTS)),
    activeLayoutTarget: "photo",
    drag: null,
  };

  const canvas = document.getElementById("exportCanvas");
  const ctx = canvas.getContext("2d");
  const bgPresetGrid = document.getElementById("bgPresetGrid");
  const countrySelect = document.getElementById("countrySelect");
  const flagPreview = document.getElementById("flagPreview");
  const customBgWrap = document.getElementById("customBgWrap");
  const customBgColor = document.getElementById("customBgColor");
  const photoInput = document.getElementById("photoInput");
  const clearPhoto = document.getElementById("clearPhoto");
  const demoPhoto = document.getElementById("demoPhoto");
  const removeWhiteBg = document.getElementById("removeWhiteBg");
  const downloadBtn = document.getElementById("downloadBtn");
  const layoutTarget = document.getElementById("layoutTarget");
  const layoutControls = document.getElementById("layoutControls");
  const layoutReset = document.getElementById("layoutReset");
  const layoutResetAll = document.getElementById("layoutResetAll");
  const previewTip = document.getElementById("previewTip");

  const fields = {
    name: document.getElementById("playerName"),
    countryCode: document.getElementById("countryCode"),
    birth: document.getElementById("playerBirth"),
    height: document.getElementById("playerHeight"),
    weight: document.getElementById("playerWeight"),
    team: document.getElementById("playerTeam"),
    badgeIcon: document.getElementById("badgeIcon"),
    badgeLine1: document.getElementById("badgeLine1"),
    badgeLine2: document.getElementById("badgeLine2"),
    stampLabel: document.getElementById("stampLabel"),
  };

  const layoutSliders = { x: null, y: null, scale: null };

  function getLayout(id) {
    return state.layout[id] || LAYOUT_DEFAULTS[id];
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function getSelectedCountry() {
    return getCountryByCode(countrySelect.value || fields.countryCode.value || "COL");
  }

  function getFlagColors() {
    return getSelectedCountry().colors;
  }

  function getBgColor() {
    const preset = BG_PRESETS.find((p) => p.id === state.bgPresetId) || BG_PRESETS[0];
    if (preset.id === "custom") return state.customBgColor;
    return preset.color;
  }

  function getTheme() {
    const bg = getBgColor();
    const preset = BG_PRESETS.find((p) => p.id === state.bgPresetId);
    return {
      bg,
      bgBox: darkenHex(bg, preset?.gold ? 0.18 : 0.22),
      flagColors: getFlagColors(),
      textVertical: "#ffffff",
      stamp: preset?.gold ? "#fff8dc" : "#f4c430",
      stampText: preset?.gold ? "#5c4a00" : "#6b3a0a",
    };
  }

  function drawRoundedRect(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function stripWhiteBackground(source) {
    const c = document.createElement("canvas");
    c.width = source.width;
    c.height = source.height;
    const x = c.getContext("2d");
    x.drawImage(source, 0, 0);
    const imgData = x.getImageData(0, 0, c.width, c.height);
    const d = imgData.data;
    const threshold = 235;
    const softness = 28;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const min = Math.min(r, g, b);
      const max = Math.max(r, g, b);
      const diff = max - min;

      if (r > threshold && g > threshold && b > threshold) {
        d[i + 3] = 0;
      } else if (min > threshold - softness && diff < 35) {
        const t = (min - (threshold - softness)) / softness;
        d[i + 3] = Math.round(255 * (1 - Math.min(1, t)));
      }
    }
    x.putImageData(imgData, 0, 0);
    const out = new Image();
    out.src = c.toDataURL("image/png");
    return new Promise((resolve) => {
      out.onload = () => resolve(out);
    });
  }

  async function applyPhotoProcessing() {
    if (!state.rawPhoto) {
      state.photo = null;
      return;
    }
    state.photo = removeWhiteBg.checked
      ? await stripWhiteBackground(state.rawPhoto)
      : state.rawPhoto;
    render();
  }

  function loadImageFromSrc(src) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      state.rawPhoto = img;
      await applyPhotoProcessing();
    };
    img.src = src;
  }

  function createPlaceholderPlayerImage() {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 400;
    const g = c.getContext("2d");
    g.fillStyle = "#a8b4c4";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#4a5568";
    g.beginPath();
    g.arc(160, 130, 48, 0, Math.PI * 2);
    g.fill();
    g.fillRect(85, 185, 150, 160);
    const img = new Image();
    return new Promise((resolve) => {
      img.onload = () => resolve(img);
      img.src = c.toDataURL("image/png");
    });
  }

  function tryLoadDemoUserPng() {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = "assets/demo-user.png";
    });
  }

  function drawBackground(t) {
    const preset = BG_PRESETS.find((p) => p.id === state.bgPresetId);
    if (preset?.gold) {
      const g = ctx.createLinearGradient(0, 0, W * 0.3, H);
      g.addColorStop(0, "#fff4c9");
      g.addColorStop(0.35, "#e8c547");
      g.addColorStop(0.7, "#c9a227");
      g.addColorStop(1, "#8b6914");
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = t.bg;
    }
    ctx.fillRect(0, 0, W, H);
  }

  function buildStatsLine() {
    const birth = (fields.birth?.value || "").trim();
    const height = (fields.height?.value || "").trim();
    const weight = (fields.weight?.value || "").trim();
    const parts = [birth || "—", height || "—", weight || "—"];
    return parts.join(" | ");
  }

  function getFooterLayout() {
    const M = 14;
    const innerW = W - M * 2;
    const leftW = Math.floor(innerW * FOOTER_LEFT_RATIO);
    const rightW = innerW - leftW;
    const rightX = M + leftW;
    const layF = getLayout("footer");
    const fs = layF.scale / 100;
    const hNameStats = 54 * fs;
    const hTeam = 30 * fs;
    const gap = 3 * fs;
    const blockH = hNameStats + gap + hTeam;
    const startY = H - blockH - 16 + layF.y;
    return { M, innerW, leftW, rightW, rightX, startY, hNameStats, hTeam, gap, layF, fs, boxX: M + layF.x, blockH };
  }

  function drawDigitsBackground(t) {
    const colors = t.flagColors;
    const lay2 = getLayout("digit2");
    const lay6 = getLayout("digit6");
    const base2 = { x: 72, y: 6, w: 130, h: 165 };
    const base6 = { x: 155, y: 95, w: 145, h: 185 };

    function placeDigit(which, lay, base, drawFn, digitColors) {
      const s = lay.scale / 100;
      const w = base.w * s;
      const h = base.h * s;
      const x = base.x + lay.x + (base.w - w) / 2;
      const y = base.y + lay.y + (base.h - h) / 2;
      const ok = drawFn(ctx, digitColors, x, y, w, h);
      if (!ok) {
        ctx.save();
        ctx.font = 'bold 100px "Bebas Neue", sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = digitColors[0] || "#fff";
        ctx.fillText(which, x + w / 2, y + h / 2 + 30);
        ctx.restore();
      }
    }

    if (EditionDigits.isReady()) {
      placeDigit("2", lay2, base2, EditionDigits.draw2, EditionDigits.colorsForDigit(colors, "2"));
      placeDigit("6", lay6, base6, EditionDigits.draw6, EditionDigits.colorsForDigit(colors, "6"));
    }
  }

  function drawFlagDisc(cx, cy, radius, colors) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    const n = colors.length;
    const bandH = (radius * 2) / n;
    colors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(cx - radius, cy - radius + i * bandH, radius * 2, bandH + 1);
    });
    ctx.restore();
    ctx.strokeStyle = "rgba(0,0,0,0.15)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawFooterCountryPanel(t, fl) {
    const code = (fields.countryCode.value || "COL").toUpperCase().slice(0, 3);
    const lay = getLayout("country");
    const s = lay.scale / 100;
    const cx = fl.rightX + fl.rightW / 2 + lay.x;
    const blockCenterY = fl.startY + fl.blockH / 2 + lay.y;

    ctx.save();
    ctx.translate(cx, blockCenterY);
    ctx.scale(s, s);
    ctx.rotate(Math.PI / 2);
    ctx.font = 'bold 46px "Bebas Neue", sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.fillStyle = t.textVertical;
    ctx.strokeText(code, 0, 0);
    ctx.fillText(code, 0, 0);
    ctx.restore();

    const flagX = cx + lay.x * 0.3;
    const flagY = fl.startY + 22 + lay.y;
    drawFlagDisc(flagX, flagY, 17 * s, t.flagColors);
  }

  function drawBadgeIcon(type, tpl) {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    if (type === "estrella") {
      const r = 16;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        const a2 = a + Math.PI / 5;
        ctx.lineTo(Math.cos(a2) * (r * 0.42), Math.sin(a2) * (r * 0.42));
      }
      ctx.closePath();
      ctx.fill();
      return;
    }
    if (type === "balon") {
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tpl.bgBox;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      return;
    }
    if (type === "ninguno") return;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(14, -8);
    ctx.lineTo(10, 12);
    ctx.lineTo(0, 4);
    ctx.lineTo(-10, 12);
    ctx.lineTo(-14, -8);
    ctx.closePath();
    ctx.fill();
  }

  function drawTopBadge(t) {
    const line1 = (fields.badgeLine1.value || "").trim().toUpperCase();
    const line2 = (fields.badgeLine2.value || "").trim().toUpperCase();
    const icon = fields.badgeIcon.value;
    const lay = getLayout("badge");
    const cx = W - 54 + lay.x;
    const cy = 44 + lay.y;
    const s = lay.scale / 100;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    if (icon !== "ninguno") drawBadgeIcon(icon, t);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    let textY = icon === "ninguno" ? -4 : 26;
    if (line1) {
      ctx.font = "bold 9px Outfit, sans-serif";
      ctx.fillText(line1.slice(0, 12), 0, textY);
      textY += 11;
    }
    if (line2) {
      ctx.font = "bold 7px Outfit, sans-serif";
      ctx.fillText(line2.slice(0, 14), 0, textY);
    }
    ctx.restore();
  }

  function drawPhoto() {
    const lay = getLayout("photo");
    const cx = W / 2 + lay.x;
    const cy = H * 0.4 + lay.y;
    const baseH = 300 * (lay.scale / 100);

    if (state.photo) {
      const img = state.photo;
      const ratio = img.width / img.height;
      let drawW, drawH;
      if (ratio >= 0.72) {
        drawH = baseH;
        drawW = baseH * ratio;
      } else {
        drawW = baseH * 0.72;
        drawH = drawW / ratio;
      }
      ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      drawRoundedRect(W / 2 - 70, cy - 100, 140, 200, 8);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = "600 12px Outfit, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Sube tu foto", W / 2, cy + 4);
    }
  }

  function drawInfoBoxes(t) {
    const fl = getFooterLayout();
    const name = (fields.name.value || "TU NOMBRE").toUpperCase();
    const stats = buildStatsLine();
    const team = (fields.team.value || "Equipo escolar").toUpperCase();
    let y = fl.startY;

    ctx.fillStyle = t.bgBox;
    drawRoundedRect(fl.boxX, y, fl.leftW, fl.hNameStats, 8);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.font = `800 ${15 * fl.fs}px Outfit, sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText(name.slice(0, 22), fl.boxX + 10, y + 8 * fl.fs);
    ctx.font = `600 ${10.5 * fl.fs}px Outfit, sans-serif`;
    ctx.fillText(stats.slice(0, 34), fl.boxX + 10, y + 28 * fl.fs);

    y += fl.hNameStats + fl.gap;
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = `600 ${11 * fl.fs}px Outfit, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(team.slice(0, 24), fl.boxX + 10, y + fl.hTeam / 2);

    drawAlbumStamp(t, y, fl.hTeam, fl.boxX + fl.leftW - 8);
    drawFooterCountryPanel(t, fl);
  }

  function measureStampBox(label) {
    ctx.font = 'bold 17px "Bebas Neue", sans-serif';
    const tw = ctx.measureText(label).width;
    return { w: Math.max(52, tw + 20), h: 32 };
  }

  function drawAlbumStamp(t, boxY, boxH, anchorRightX) {
    const label = (fields.stampLabel.value || "ÁLBUM").trim().toUpperCase().slice(0, 10);
    if (!label) return;
    const lay = getLayout("stamp");
    const s = lay.scale / 100;
    const { w: sw, h: sh } = measureStampBox(label);
    const right = anchorRightX ?? W - 22;
    const sx = right - sw * s + lay.x;
    const sy = boxY + (boxH - sh * s) / 2 + lay.y;

    ctx.fillStyle = t.stamp;
    drawRoundedRect(sx, sy, sw * s, sh * s, 5);
    ctx.fill();
    ctx.fillStyle = t.stampText;
    ctx.font = `bold ${17 * s}px "Bebas Neue", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, sx + (sw * s) / 2, sy + (sh * s) / 2 + 1);
  }

  function drawBottomFlag(t) {
    const colors = t.flagColors;
    const lay = getLayout("miniFlag");
    const fl = getFooterLayout();
    const fx = fl.boxX + fl.leftW / 2 - 22 + lay.x;
    const fy = H - 10 + lay.y;
    const fw = 44 * (lay.scale / 100);
    const fh = 8 * (lay.scale / 100);
    const sw = fw / colors.length;
    colors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(fx + i * sw, fy, sw + 0.5, fh);
    });
  }

  function updateFlagPreview() {
    const colors = getFlagColors();
    flagPreview.innerHTML = "";
    colors.forEach((c) => {
      const span = document.createElement("span");
      span.style.background = c;
      flagPreview.appendChild(span);
    });
  }

  function buildCountrySelect() {
    countrySelect.innerHTML = "";
    COUNTRIES.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.code;
      opt.textContent = `${c.name} (${c.code})`;
      if (c.code === "COL") opt.selected = true;
      countrySelect.appendChild(opt);
    });
    countrySelect.addEventListener("change", () => {
      fields.countryCode.value = countrySelect.value;
      updateFlagPreview();
      render();
    });
  }

  function buildBgPresetGrid() {
    bgPresetGrid.innerHTML = "";
    BG_PRESETS.forEach((preset) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bg-preset-btn" + (preset.id === state.bgPresetId ? " active" : "");
      btn.dataset.id = preset.id;

      const swatch = document.createElement("span");
      swatch.className = "bg-swatch" + (preset.gold ? " bg-swatch-gold" : "");
      if (!preset.gold && preset.color) swatch.style.background = preset.color;
      if (preset.id === "custom") {
        swatch.style.background = "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)";
      }

      const label = document.createElement("span");
      label.textContent = preset.name;
      btn.append(swatch, label);

      btn.addEventListener("click", () => {
        state.bgPresetId = preset.id;
        customBgWrap.hidden = preset.id !== "custom";
        document.querySelectorAll(".bg-preset-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        render();
      });
      bgPresetGrid.appendChild(btn);
    });
  }

  function syncLayoutSlidersFromState() {
    const lay = getLayout(state.activeLayoutTarget);
    if (layoutSliders.x) layoutSliders.x.value = lay.x;
    if (layoutSliders.y) layoutSliders.y.value = lay.y;
    if (layoutSliders.scale) layoutSliders.scale.value = lay.scale;
  }

  function buildLayoutTargetSelect() {
    layoutTarget.innerHTML = "";
    Object.keys(LAYOUT_META).forEach((id) => {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = LAYOUT_META[id].label;
      if (id === state.activeLayoutTarget) opt.selected = true;
      layoutTarget.appendChild(opt);
    });
    layoutTarget.addEventListener("change", () => {
      state.activeLayoutTarget = layoutTarget.value;
      buildLayoutControls();
      updatePreviewTip();
      canvas.classList.add("layout-drag-active");
    });
  }

  function buildLayoutControls() {
    const id = state.activeLayoutTarget;
    const meta = LAYOUT_META[id];
    layoutControls.innerHTML = "";

    function addSlider(label, key, min, max, step) {
      const wrap = document.createElement("label");
      wrap.className = "field range-field";
      const span = document.createElement("span");
      span.textContent = label;
      const input = document.createElement("input");
      input.type = "range";
      input.min = min;
      input.max = max;
      input.step = step;
      input.value = getLayout(id)[key];
      input.addEventListener("input", () => {
        state.layout[id][key] = Number(input.value);
        render();
      });
      layoutSliders[key] = input;
      wrap.append(span, input);
      layoutControls.appendChild(wrap);
    }

    layoutSliders.x = layoutSliders.y = layoutSliders.scale = null;
    addSlider("Horizontal", "x", -140, 140, 1);
    addSlider("Vertical", "y", -140, 140, 1);
    if (meta.scale) addSlider("Tamaño", "scale", 40, 200, 1);
    syncLayoutSlidersFromState();
  }

  function updatePreviewTip() {
    const label = LAYOUT_META[state.activeLayoutTarget]?.label || "elemento";
    previewTip.textContent = `Arrastra en la tarjeta para mover: ${label}`;
  }

  function resetLayoutTarget() {
    state.layout[state.activeLayoutTarget] = { ...LAYOUT_DEFAULTS[state.activeLayoutTarget] };
    syncLayoutSlidersFromState();
    render();
  }

  function resetAllLayout() {
    state.layout = JSON.parse(JSON.stringify(LAYOUT_DEFAULTS));
    syncLayoutSlidersFromState();
    render();
  }

  function render() {
    const t = getTheme();
    ctx.clearRect(0, 0, W, H);
    drawBackground(t);
    drawDigitsBackground(t);
    drawPhoto();
    drawTopBadge(t);
    drawInfoBoxes(t);
    drawBottomFlag(t);
  }

  photoInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) loadImageFromSrc(URL.createObjectURL(file));
  });

  demoPhoto.addEventListener("click", async () => {
    countrySelect.value = "COL";
    fields.countryCode.value = "COL";
    fields.name.value = "Alfonso Martínez";
    fields.birth.value = "15-3-2010";
    fields.height.value = "1,72 m";
    fields.weight.value = "68 kg";
    fields.team.value = "3º ESO — Selección Colombia";
    updateFlagPreview();
    const demo = await tryLoadDemoUserPng();
    state.rawPhoto = demo || (await createPlaceholderPlayerImage());
    await applyPhotoProcessing();
  });

  clearPhoto.addEventListener("click", () => {
    state.photo = null;
    state.rawPhoto = null;
    photoInput.value = "";
    render();
  });

  removeWhiteBg.addEventListener("change", () => applyPhotoProcessing());

  customBgColor.addEventListener("input", () => {
    state.customBgColor = customBgColor.value;
    if (state.bgPresetId === "custom") render();
  });

  Object.values(fields).forEach((el) => {
    if (!el) return;
    if (el.tagName === "INPUT" || el.tagName === "SELECT") {
      el.addEventListener("input", render);
      el.addEventListener("change", render);
    }
  });

  [fields.badgeLine1, fields.badgeLine2, fields.stampLabel].forEach((el) => {
    el.addEventListener("input", () => {
      el.value = el.value.toUpperCase();
      render();
    });
  });

  fields.countryCode.addEventListener("input", () => {
    fields.countryCode.value = fields.countryCode.value.toUpperCase().replace(/[^A-Z]/g, "");
    const found = COUNTRIES.find((c) => c.code === fields.countryCode.value);
    if (found) {
      countrySelect.value = found.code;
      updateFlagPreview();
    }
    render();
  });

  downloadBtn.addEventListener("click", () => {
    const name = (fields.name.value || "lamina").replace(/\s+/g, "_").toLowerCase();
    const link = document.createElement("a");
    link.download = `lamina_${name}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  });

  function canvasPoint(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function onPointerDown(evt) {
    const p = canvasPoint(evt);
    const lay = getLayout(state.activeLayoutTarget);
    state.drag = {
      target: state.activeLayoutTarget,
      startX: p.x,
      startY: p.y,
      baseX: lay.x,
      baseY: lay.y,
    };
    canvas.setPointerCapture?.(evt.pointerId);
    evt.preventDefault();
  }

  function onPointerMove(evt) {
    if (!state.drag) return;
    const p = canvasPoint(evt);
    const lay = state.layout[state.drag.target];
    lay.x = clamp(state.drag.baseX + (p.x - state.drag.startX), -140, 140);
    lay.y = clamp(state.drag.baseY + (p.y - state.drag.startY), -140, 140);
    syncLayoutSlidersFromState();
    render();
  }

  function onPointerUp() {
    state.drag = null;
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerUp);

  layoutReset.addEventListener("click", resetLayoutTarget);
  layoutResetAll.addEventListener("click", resetAllLayout);

  async function init() {
    buildCountrySelect();
    buildBgPresetGrid();
    buildLayoutTargetSelect();
    buildLayoutControls();
    updatePreviewTip();
    canvas.classList.add("layout-drag-active");
    updateFlagPreview();
    try {
      await EditionDigits.loadMasks("assets/edition2-mask.png", "assets/edition6-mask.png");
    } catch (e) {
      console.warn("Máscaras de dígitos no cargadas", e);
    }
    render();
  }

  init();
})();
