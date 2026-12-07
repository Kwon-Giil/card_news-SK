(() => {
  "use strict";

  const STORAGE_KEY = "cardframe_studio_templates_v1";
  const RATIO_DIMENSIONS = {
    "1:1": { width: 1080, height: 1080 },
    "4:5": { width: 1080, height: 1350 },
    "9:16": { width: 1080, height: 1920 }
  };

  const FALLBACK_FONT_STACK = '"Inter", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  const FONT_FAMILIES = {
    system: { label: "기본 고딕", css: FALLBACK_FONT_STACK, weight: "700" },
    NexonMaplestory: { label: "넥슨 메이플스토리체", css: `'NexonMaplestory', ${FALLBACK_FONT_STACK}`, weight: "700" },
    ChosunIlboMyungjo: { label: "조선일보 명조체", css: `'ChosunIlboMyungjo', serif, ${FALLBACK_FONT_STACK}`, weight: "400" },
    Juache: { label: "배민 주아체", css: `'Juache', ${FALLBACK_FONT_STACK}`, weight: "400" }
  };

  const dom = {
    previewCanvas: document.getElementById("previewCanvas"),
    resolutionBadge: document.getElementById("resolutionBadge"),
    imageStatusText: document.getElementById("imageStatusText"),
    statusBanner: document.getElementById("statusBanner"),
    btnDownloadPng: document.getElementById("btnDownloadPng"),
    btnDownloadJpg: document.getElementById("btnDownloadJpg"),
    btnResetEditor: document.getElementById("btnResetEditor"),
    imageFileInput: document.getElementById("imageFileInput"),
    btnSampleLandscape: document.getElementById("btnSampleLandscape"),
    btnSamplePortrait: document.getElementById("btnSamplePortrait"),
    btnSampleTransparent: document.getElementById("btnSampleTransparent"),
    btnClearImage: document.getElementById("btnClearImage"),
    aspectRatioSelect: document.getElementById("aspectRatioSelect"),
    imageFitSelect: document.getElementById("imageFitSelect"),
    bgColorInput: document.getElementById("bgColorInput"),
    bgColorHex: document.getElementById("bgColorHex"),
    sourceLicenseInput: document.getElementById("sourceLicenseInput"),
    imageMaskSelect: document.getElementById("imageMaskSelect"),
    imageScaleRange: document.getElementById("imageScaleRange"),
    imageScaleVal: document.getElementById("imageScaleVal"),
    imageOffsetYRange: document.getElementById("imageOffsetYRange"),
    imageOffsetYVal: document.getElementById("imageOffsetYVal"),
    bgToleranceRange: document.getElementById("bgToleranceRange"),
    bgToleranceVal: document.getElementById("bgToleranceVal"),
    transparentBgCheck: document.getElementById("transparentBgCheck"),
    removeBgCheck: document.getElementById("removeBgCheck"),
    textInput: document.getElementById("textInput"),
    posXRange: document.getElementById("posXRange"),
    posXVal: document.getElementById("posXVal"),
    posYRange: document.getElementById("posYRange"),
    posYVal: document.getElementById("posYVal"),
    fontFamilySelect: document.getElementById("fontFamilySelect"),
    fontSizeRange: document.getElementById("fontSizeRange"),
    fontSizeVal: document.getElementById("fontSizeVal"),
    textAlignSelect: document.getElementById("textAlignSelect"),
    textVAlignSelect: document.getElementById("textVAlignSelect"),
    textColorInput: document.getElementById("textColorInput"),
    textColorHex: document.getElementById("textColorHex"),
    textBoxOpacityRange: document.getElementById("textBoxOpacityRange"),
    textBoxOpacityVal: document.getElementById("textBoxOpacityVal"),
    boxWidthRange: document.getElementById("boxWidthRange"),
    boxWidthVal: document.getElementById("boxWidthVal"),
    boxHeightRange: document.getElementById("boxHeightRange"),
    boxHeightVal: document.getElementById("boxHeightVal"),
    templateNameInput: document.getElementById("templateNameInput"),
    btnSaveNewTemplate: document.getElementById("btnSaveNewTemplate"),
    btnUpdateTemplate: document.getElementById("btnUpdateTemplate"),
    templateCountBadge: document.getElementById("templateCountBadge"),
    templateList: document.getElementById("templateList"),
    jsonImportText: document.getElementById("jsonImportText"),
    btnExportJson: document.getElementById("btnExportJson"),
    btnFillJsonBox: document.getElementById("btnFillJsonBox"),
    btnImportJsonText: document.getElementById("btnImportJsonText"),
    jsonFileInput: document.getElementById("jsonFileInput")
  };

  const ctx = dom.previewCanvas.getContext("2d");

  let loadedImage = null;
  let loadedImageName = "";
  let selectedTemplateId = null;
  let idSeq = 1;

  let state = createDefaultEditorState();
  let templates = loadTemplatesFromStorage();

  function createDefaultEditorState() {
    return {
      aspectRatio: "1:1",
      imageFit: "cover",
      bgColor: "#1e293b",
      transparentBg: false,
      removeBg: false,
      bgTolerance: 42,
      imageMask: "none",
      imageScale: 100,
      imageOffsetY: 50,
      sourceLicense: "본인 제작 (Canvas 직접 생성)",
      text: "오늘의 핵심 포인트를\n한 장의 카드로 정리하세요 ✨",
      xPercent: 50,
      yPercent: 50,
      fontFamily: "system",
      fontSize: 56,
      textAlign: "center",
      textVAlign: "middle",
      textColor: "#ffffff",
      textBoxOpacity: 45,
      boxWidthPercent: 80,
      boxHeightPercent: 26
    };
  }

  function showBanner(message, type = "success") {
    dom.statusBanner.textContent = message;
    dom.statusBanner.className = `alert-banner ${type}`;
    dom.statusBanner.classList.remove("hidden");
  }

  function generateUniqueId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    idSeq += 1;
    return `tpl_${Date.now()}_${idSeq}`;
  }

  function isValidHexColor(val) {
    return typeof val === "string" && /^#[0-9a-fA-F]{6}$/.test(val);
  }

  function validateTemplateRecord(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    if (typeof item.id !== "string" || !item.id.trim()) return false;
    if (typeof item.name !== "string" || !item.name.trim()) return false;
    if (!Object.prototype.hasOwnProperty.call(RATIO_DIMENSIONS, item.aspectRatio)) return false;
    if (item.imageFit !== "cover" && item.imageFit !== "contain") return false;
    if (!isValidHexColor(item.bgColor)) return false;
    if (typeof item.text !== "string") return false;
    if (typeof item.xPercent !== "number" || !Number.isFinite(item.xPercent) || item.xPercent < 0 || item.xPercent > 100) return false;
    if (typeof item.yPercent !== "number" || !Number.isFinite(item.yPercent) || item.yPercent < 0 || item.yPercent > 100) return false;
    if (typeof item.fontSize !== "number" || !Number.isFinite(item.fontSize) || item.fontSize < 12 || item.fontSize > 200) return false;
    if (item.textAlign !== "left" && item.textAlign !== "center" && item.textAlign !== "right") return false;
    if (!isValidHexColor(item.textColor)) return false;
    if (typeof item.textBoxOpacity !== "number" || !Number.isFinite(item.textBoxOpacity) || item.textBoxOpacity < 0 || item.textBoxOpacity > 100) return false;
    return true;
  }

  function normalizeTemplateRecord(item) {
    return {
      id: item.id,
      name: item.name.trim(),
      aspectRatio: item.aspectRatio,
      imageFit: item.imageFit,
      bgColor: item.bgColor,
      transparentBg: Boolean(item.transparentBg),
      removeBg: Boolean(item.removeBg),
      bgTolerance: typeof item.bgTolerance === "number" && Number.isFinite(item.bgTolerance) ? Math.min(110, Math.max(10, Math.round(item.bgTolerance))) : 42,
      imageMask: item.imageMask === "circle" || item.imageMask === "rounded" ? item.imageMask : "none",
      imageScale: typeof item.imageScale === "number" && Number.isFinite(item.imageScale) ? Math.min(100, Math.max(30, Math.round(item.imageScale))) : 100,
      imageOffsetY: typeof item.imageOffsetY === "number" && Number.isFinite(item.imageOffsetY) ? Math.min(85, Math.max(15, Math.round(item.imageOffsetY))) : 50,
      sourceLicense: typeof item.sourceLicense === "string" ? item.sourceLicense : "본인 제작",
      text: item.text,
      xPercent: Math.round(item.xPercent),
      yPercent: Math.round(item.yPercent),
      fontFamily: typeof item.fontFamily === "string" && Object.prototype.hasOwnProperty.call(FONT_FAMILIES, item.fontFamily) ? item.fontFamily : "system",
      fontSize: Math.round(item.fontSize),
      textAlign: item.textAlign,
      textVAlign: item.textVAlign === "top" || item.textVAlign === "bottom" ? item.textVAlign : "middle",
      textColor: item.textColor,
      textBoxOpacity: Math.round(item.textBoxOpacity),
      boxWidthPercent: typeof item.boxWidthPercent === "number" && Number.isFinite(item.boxWidthPercent) ? Math.min(95, Math.max(20, Math.round(item.boxWidthPercent))) : 80,
      boxHeightPercent: typeof item.boxHeightPercent === "number" && Number.isFinite(item.boxHeightPercent) ? Math.min(60, Math.max(10, Math.round(item.boxHeightPercent))) : 26,
      updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : new Date().toISOString()
    };
  }

  function loadTemplatesFromStorage() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(validateTemplateRecord).map(normalizeTemplateRecord);
    } catch (_err) {
      return [];
    }
  }

  function saveTemplatesToStorage(list = templates) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (_err) {
      return false;
    }
  }

  // 긴 한글/영문/이모지/줄바꿈을 가용 폭 기준으로 안전하게 줄바꿈
  function wrapLines(context, rawText, maxWidth) {
    if (!rawText) return [];
    const paragraphs = rawText.split(/\r?\n/);
    const lines = [];

    for (let p = 0; p < paragraphs.length; p++) {
      const para = paragraphs[p];
      if (para.length === 0) {
        lines.push("");
        continue;
      }
      let current = "";
      const chars = Array.from(para); // 이모지 서로게이트 페어 보존
      for (let i = 0; i < chars.length; i++) {
        const next = current + chars[i];
        if (context.measureText(next).width > maxWidth && current.length > 0) {
          lines.push(current);
          current = chars[i];
        } else {
          current = next;
        }
      }
      if (current.length > 0) {
        lines.push(current);
      }
    }
    return lines;
  }

  let cutoutCacheCanvas = null;
  let cutoutCacheKey = "";

  function getProcessedImageSource(img) {
    if (!state.removeBg) return img;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return img;

    const key = `${loadedImageName}_${iw}x${ih}_${state.bgTolerance}`;
    if (cutoutCacheCanvas && cutoutCacheKey === key) {
      return cutoutCacheCanvas;
    }

    const off = document.createElement("canvas");
    off.width = iw;
    off.height = ih;
    const octx = off.getContext("2d");
    octx.drawImage(img, 0, 0, iw, ih);

    try {
      const imgData = octx.getImageData(0, 0, iw, ih);
      const data = imgData.data;

      // 네 모서리 평균 색상을 배경 기준색으로 추출
      const corners = [
        0,
        (iw - 1) * 4,
        ((ih - 1) * iw) * 4,
        ((ih - 1) * iw + (iw - 1)) * 4
      ];
      let rSum = 0, gSum = 0, bSum = 0, cCount = 0;
      for (let i = 0; i < corners.length; i++) {
        const idx = corners[i];
        if (data[idx + 3] > 10) {
          rSum += data[idx];
          gSum += data[idx + 1];
          bSum += data[idx + 2];
          cCount += 1;
        }
      }

      if (cCount > 0) {
        const br = rSum / cCount;
        const bg = gSum / cCount;
        const bb = bSum / cCount;
        const tol = state.bgTolerance;
        const softTol = tol + 18;

        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] === 0) continue;
          const dr = data[i] - br;
          const dg = data[i + 1] - bg;
          const db = data[i + 2] - bb;
          const dist = Math.sqrt(dr * dr + dg * dg + db * db);
          if (dist <= tol) {
            data[i + 3] = 0;
          } else if (dist < softTol) {
            const alphaRatio = (dist - tol) / (softTol - tol);
            data[i + 3] = Math.round(data[i + 3] * alphaRatio);
          }
        }
        octx.putImageData(imgData, 0, 0);
      }
      cutoutCacheCanvas = off;
      cutoutCacheKey = key;
      return off;
    } catch (_err) {
      return img;
    }
  }

  function drawImageFitted(context, img, canvasW, canvasH, fitMode) {
    const srcImg = getProcessedImageSource(img);
    const iw = srcImg.naturalWidth || srcImg.width;
    const ih = srcImg.naturalHeight || srcImg.height;
    if (!iw || !ih) return;

    const boxScale = state.imageScale / 100;
    const frameW = Math.round(canvasW * boxScale);
    const frameH = state.imageMask === "circle" ? frameW : Math.round(canvasH * boxScale);
    const frameX = Math.round((canvasW - frameW) / 2);
    const frameY = Math.round((canvasH * (state.imageOffsetY / 100)) - frameH / 2);

    context.save();
    if (state.imageMask === "circle") {
      context.beginPath();
      context.arc(frameX + frameW / 2, frameY + frameH / 2, frameW / 2, 0, Math.PI * 2);
      context.clip();
    } else if (state.imageMask === "rounded") {
      const rad = Math.round(Math.min(frameW, frameH) * 0.12);
      context.beginPath();
      if (typeof context.roundRect === "function") {
        context.roundRect(frameX, frameY, frameW, frameH, rad);
      } else {
        context.rect(frameX, frameY, frameW, frameH);
      }
      context.clip();
    } else if (boxScale < 1) {
      context.beginPath();
      context.rect(frameX, frameY, frameW, frameH);
      context.clip();
    }

    const scale = fitMode === "contain"
      ? Math.min(frameW / iw, frameH / ih)
      : Math.max(frameW / iw, frameH / ih);

    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = frameX + (frameW - drawW) / 2;
    const dy = frameY + (frameH - drawH) / 2;

    context.drawImage(srcImg, dx, dy, drawW, drawH);
    context.restore();

    // 프로필/카드 마스크일 때 깔끔한 외곽선 표시
    if (state.imageMask !== "none") {
      context.save();
      context.strokeStyle = "rgba(255, 255, 255, 0.85)";
      context.lineWidth = Math.max(4, Math.round(canvasW * 0.006));
      context.beginPath();
      if (state.imageMask === "circle") {
        context.arc(frameX + frameW / 2, frameY + frameH / 2, frameW / 2, 0, Math.PI * 2);
      } else {
        const rad = Math.round(Math.min(frameW, frameH) * 0.12);
        if (typeof context.roundRect === "function") {
          context.roundRect(frameX, frameY, frameW, frameH, rad);
        } else {
          context.rect(frameX, frameY, frameW, frameH);
        }
      }
      context.stroke();
      context.restore();
    }
  }

  function renderComposition(forceOpaqueBg = false) {
    const dims = RATIO_DIMENSIONS[state.aspectRatio] || RATIO_DIMENSIONS["1:1"];
    if (dom.previewCanvas.width !== dims.width || dom.previewCanvas.height !== dims.height) {
      dom.previewCanvas.width = dims.width;
      dom.previewCanvas.height = dims.height;
    }
    dom.resolutionBadge.textContent = `${state.aspectRatio} · ${dims.width}×${dims.height}px`;

    const W = dims.width;
    const H = dims.height;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. 배경색 (투명 배경 모드면 비워둠, JPEG 저장 시에는 배경색 적용)
    if (!state.transparentBg || forceOpaqueBg) {
      ctx.fillStyle = state.bgColor;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. 이미지 합성
    if (loadedImage) {
      drawImageFitted(ctx, loadedImage, W, H, state.imageFit);
    }

    // 3. 문구 렌더링 (미리보기와 다운로드가 동일한 캔버스 좌표계 사용)
    const trimmedCheck = state.text;
    if (trimmedCheck.length > 0) {
      const padX = Math.round(W * 0.08);
      const maxTextWidth = W - padX * 2;
      const fontSize = state.fontSize;
      const fontInfo = FONT_FAMILIES[state.fontFamily] || FONT_FAMILIES.system;
      ctx.font = `${fontInfo.weight} ${fontSize}px ${fontInfo.css}`;
      ctx.textBaseline = "middle";

      const lines = wrapLines(ctx, state.text, maxTextWidth);
      const lineHeight = Math.round(fontSize * 1.32);
      const totalTextHeight = lines.length * lineHeight;

      const boxPadX = Math.round(fontSize * 0.45);
      const boxPadY = Math.round(fontSize * 0.36);

      let maxLineWidth = 0;
      for (let i = 0; i < lines.length; i++) {
        const w = ctx.measureText(lines[i]).width;
        if (w > maxLineWidth) maxLineWidth = w;
      }

      const anchorX = (W * state.xPercent) / 100;
      const anchorY = (H * state.yPercent) / 100;

      // 텍스트 박스 크기는 최소 너비/높이(%) 이상 유지, 긴 문구는 자동 확장
      const minBoxW = Math.round((W * state.boxWidthPercent) / 100);
      const minBoxH = Math.round((H * state.boxHeightPercent) / 100);
      const blockW = Math.min(W - 24, Math.max(minBoxW, maxLineWidth + boxPadX * 2));
      const blockH = Math.min(H - 24, Math.max(minBoxH, totalTextHeight + boxPadY * 2));

      // 텍스트 박스 자체 위치는 X%, Y%에만 의존 (정렬 변경 시 박스는 고정)
      const blockLeft = Math.max(12, Math.min(W - blockW - 12, anchorX - blockW / 2));
      const blockTop = Math.max(12, Math.min(H - blockH - 12, anchorY - blockH / 2));

      if (state.textBoxOpacity > 0) {
        ctx.fillStyle = `rgba(15, 23, 42, ${(state.textBoxOpacity / 100).toFixed(2)})`;
        const radius = Math.min(20, Math.round(fontSize * 0.28));
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(blockLeft, blockTop, blockW, blockH, radius);
        } else {
          ctx.rect(blockLeft, blockTop, blockW, blockH);
        }
        ctx.fill();
      }

      ctx.fillStyle = state.textColor;
      ctx.textAlign = state.textAlign;
      let textDrawX = blockLeft + blockW / 2;
      if (state.textAlign === "left") textDrawX = blockLeft + boxPadX;
      if (state.textAlign === "right") textDrawX = blockLeft + blockW - boxPadX;

      // 박스 내부 세로 정렬: top / middle / bottom
      let startCenterY = blockTop + (blockH - totalTextHeight) / 2 + lineHeight * 0.5;
      if (state.textVAlign === "top") {
        startCenterY = blockTop + boxPadY + lineHeight * 0.5;
      } else if (state.textVAlign === "bottom") {
        startCenterY = blockTop + blockH - boxPadY - totalTextHeight + lineHeight * 0.5;
      }

      for (let i = 0; i < lines.length; i++) {
        const lineCenterY = startCenterY + i * lineHeight;
        if (lineCenterY <= H - 8) {
          ctx.fillText(lines[i], textDrawX, lineCenterY, Math.max(40, blockW - boxPadX * 2));
        }
      }
    }

    ctx.restore();
  }

  function syncInputsFromState() {
    dom.aspectRatioSelect.value = state.aspectRatio;
    dom.imageFitSelect.value = state.imageFit;
    dom.bgColorInput.value = state.bgColor;
    dom.bgColorHex.value = state.bgColor;
    dom.transparentBgCheck.checked = Boolean(state.transparentBg);
    dom.removeBgCheck.checked = Boolean(state.removeBg);
    dom.bgToleranceRange.value = String(state.bgTolerance);
    dom.bgToleranceVal.textContent = String(state.bgTolerance);
    dom.imageMaskSelect.value = state.imageMask;
    dom.imageScaleRange.value = String(state.imageScale);
    dom.imageScaleVal.textContent = `${state.imageScale}%`;
    dom.imageOffsetYRange.value = String(state.imageOffsetY);
    dom.imageOffsetYVal.textContent = `${state.imageOffsetY}%`;
    dom.sourceLicenseInput.value = state.sourceLicense;
    dom.textInput.value = state.text;
    dom.posXRange.value = String(state.xPercent);
    dom.posXVal.textContent = `${state.xPercent}%`;
    dom.posYRange.value = String(state.yPercent);
    dom.posYVal.textContent = `${state.yPercent}%`;
    dom.fontFamilySelect.value = state.fontFamily;
    dom.fontSizeRange.value = String(state.fontSize);
    dom.fontSizeVal.textContent = `${state.fontSize}px`;
    dom.textAlignSelect.value = state.textAlign;
    dom.textVAlignSelect.value = state.textVAlign;
    dom.textColorInput.value = state.textColor;
    dom.textColorHex.value = state.textColor;
    dom.textBoxOpacityRange.value = String(state.textBoxOpacity);
    dom.textBoxOpacityVal.textContent = `${state.textBoxOpacity}%`;
    dom.boxWidthRange.value = String(state.boxWidthPercent);
    dom.boxWidthVal.textContent = `${state.boxWidthPercent}%`;
    dom.boxHeightRange.value = String(state.boxHeightPercent);
    dom.boxHeightVal.textContent = `${state.boxHeightPercent}%`;
  }

  function renderTemplateList() {
    dom.templateCountBadge.textContent = `${templates.length}개 저장됨`;
    dom.btnUpdateTemplate.disabled = !selectedTemplateId;

    if (!templates.length) {
      dom.templateList.innerHTML = '<li class="template-item" style="justify-content:center; color:var(--muted); font-size:12px;">저장된 템플릿이 없습니다. 위에서 새 템플릿을 저장해 보세요.</li>';
      return;
    }

    dom.templateList.innerHTML = "";
    for (let i = 0; i < templates.length; i++) {
      const tpl = templates[i];
      const li = document.createElement("li");
      li.className = `template-item${tpl.id === selectedTemplateId ? " active" : ""}`;

      const info = document.createElement("div");
      info.className = "template-info";
      const nameEl = document.createElement("span");
      nameEl.className = "template-name";
      nameEl.textContent = tpl.name;
      const subEl = document.createElement("span");
      subEl.className = "template-sub";
      subEl.textContent = `${tpl.aspectRatio} · ${tpl.fontSize}px · ${tpl.textColor}`;
      info.appendChild(nameEl);
      info.appendChild(subEl);

      const actions = document.createElement("div");
      actions.className = "template-actions";

      const btnLoad = document.createElement("button");
      btnLoad.type = "button";
      btnLoad.className = "btn btn-sm";
      btnLoad.textContent = "불러오기";
      btnLoad.addEventListener("click", () => loadTemplateById(tpl.id));

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-sm btn-danger";
      btnDel.textContent = "삭제";
      btnDel.addEventListener("click", () => deleteTemplateById(tpl.id));

      actions.appendChild(btnLoad);
      actions.appendChild(btnDel);

      li.appendChild(info);
      li.appendChild(actions);
      dom.templateList.appendChild(li);
    }
  }

  function loadTemplateById(id) {
    const found = templates.find((t) => t.id === id);
    if (!found) return;
    selectedTemplateId = found.id;
    state = {
      aspectRatio: found.aspectRatio,
      imageFit: found.imageFit,
      bgColor: found.bgColor,
      transparentBg: Boolean(found.transparentBg),
      removeBg: Boolean(found.removeBg),
      bgTolerance: found.bgTolerance ?? 42,
      imageMask: found.imageMask || "none",
      imageScale: found.imageScale ?? 100,
      imageOffsetY: found.imageOffsetY ?? 50,
      sourceLicense: found.sourceLicense || "본인 제작",
      text: found.text,
      xPercent: found.xPercent,
      yPercent: found.yPercent,
      fontFamily: found.fontFamily || "system",
      fontSize: found.fontSize,
      textAlign: found.textAlign,
      textVAlign: found.textVAlign || "middle",
      textColor: found.textColor,
      textBoxOpacity: found.textBoxOpacity,
      boxWidthPercent: found.boxWidthPercent ?? 80,
      boxHeightPercent: found.boxHeightPercent ?? 26
    };
    dom.templateNameInput.value = found.name;
    syncInputsFromState();
    renderTemplateList();
    ensureSelectedFontLoaded().then(() => renderComposition());
    showBanner(`템플릿 "${found.name}"을(를) 불러왔습니다.`, "success");
  }

  function deleteTemplateById(id) {
    const target = templates.find((t) => t.id === id);
    if (!target) return;
    templates = templates.filter((t) => t.id !== id);
    if (selectedTemplateId === id) {
      selectedTemplateId = null;
    }
    saveTemplatesToStorage();
    renderTemplateList();
    showBanner(`템플릿 "${target.name}"을(를) 삭제했습니다.`, "success");
  }

  function handleImageFile(file) {
    if (!file) return;
    const lowerName = (file.name || "").toLowerCase();
    const isPng = file.type === "image/png" || lowerName.endsWith(".png");
    const isJpeg = file.type === "image/jpeg" || lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg");

    if (!isPng && !isJpeg) {
      dom.imageFileInput.value = "";
      showBanner(`지원하지 않는 파일 형식입니다(${file.name || file.type || "알 수 없음"}). PNG 또는 JPEG 파일만 불러올 수 있으며 기존 작업 내용은 유지됩니다.`, "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        loadedImage = img;
        loadedImageName = file.name;
        dom.imageStatusText.textContent = `이미지: ${file.name} (${img.naturalWidth}×${img.naturalHeight})`;
        renderComposition();
        showBanner(`이미지 "${file.name}"을(를) 불러왔습니다.`, "success");
      };
      img.onerror = () => {
        dom.imageFileInput.value = "";
        showBanner(`이미지 파일(${file.name})을 디코딩할 수 없어 거부되었습니다. 기존 작업 내용은 유지됩니다.`, "error");
      };
      img.src = String(reader.result);
    };
    reader.onerror = () => {
      dom.imageFileInput.value = "";
      showBanner("파일을 읽는 중 오류가 발생해 거부되었습니다. 기존 작업 내용은 유지됩니다.", "error");
    };
    reader.readAsDataURL(file);
  }

  function createSampleImage(mode) {
    const off = document.createElement("canvas");
    if (mode === "landscape") {
      off.width = 1200;
      off.height = 750;
    } else if (mode === "portrait") {
      off.width = 750;
      off.height = 1200;
    } else {
      off.width = 900;
      off.height = 900;
    }
    const octx = off.getContext("2d");

    if (mode === "transparent") {
      state.transparentBg = true;
      dom.transparentBgCheck.checked = true;
      octx.clearRect(0, 0, off.width, off.height);
      const grad = octx.createLinearGradient(0, 0, off.width, off.height);
      grad.addColorStop(0, "rgba(20, 184, 166, 0.9)");
      grad.addColorStop(1, "rgba(59, 130, 246, 0.9)");
      octx.fillStyle = grad;
      octx.beginPath();
      octx.arc(off.width / 2, off.height / 2, 300, 0, Math.PI * 2);
      octx.fill();
    } else {
      const grad = octx.createLinearGradient(0, 0, off.width, off.height);
      grad.addColorStop(0, mode === "landscape" ? "#0f766e" : "#4338ca");
      grad.addColorStop(1, mode === "landscape" ? "#0284c7" : "#be185d");
      octx.fillStyle = grad;
      octx.fillRect(0, 0, off.width, off.height);
      octx.fillStyle = "rgba(255,255,255,0.16)";
      octx.beginPath();
      octx.arc(off.width * 0.72, off.height * 0.28, Math.min(off.width, off.height) * 0.25, 0, Math.PI * 2);
      octx.fill();
    }

    const img = new Image();
    img.onload = () => {
      loadedImage = img;
      const label = mode === "landscape" ? "가로형 샘플(1200×750)" : mode === "portrait" ? "세로형 샘플(750×1200)" : "투명 PNG 샘플(900×900)";
      loadedImageName = label;
      state.sourceLicense = "본인 제작 (내장 샘플 생성)";
      dom.sourceLicenseInput.value = state.sourceLicense;
      dom.imageStatusText.textContent = `이미지: ${label}`;
      renderComposition();
      showBanner(`${label}을(를) 적용했습니다.`, "success");
    };
    img.src = off.toDataURL("image/png");
  }

  async function downloadImage(format) {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (_err) {
        // 폰트 대기 오류 무시
      }
    }
    renderComposition(format === "jpeg");

    const mime = format === "jpeg" ? "image/jpeg" : "image/png";
    const ext = format === "jpeg" ? "jpg" : "png";
    const filename = `cardframe_${state.aspectRatio.replace(":", "x")}_${Date.now()}.${ext}`;

    if (typeof dom.previewCanvas.toBlob === "function") {
      dom.previewCanvas.toBlob((blob) => {
        if (!blob) {
          showBanner("이미지 파일 생성에 실패했습니다.", "error");
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showBanner(`${ext.toUpperCase()} 파일을 다운로드했습니다 (메타데이터 제거 완료).`, "success");
      }, mime, 0.94);
    } else {
      const dataUrl = dom.previewCanvas.toDataURL(mime, 0.94);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showBanner(`${ext.toUpperCase()} 파일을 다운로드했습니다.`, "success");
    }
  }

  function importTemplatesFromJsonString(jsonText) {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (_err) {
      showBanner("JSON 구문 오류가 있어 가져오기를 거부했습니다. 기존 템플릿은 그대로 유지됩니다.", "error");
      return false;
    }

    if (!Array.isArray(parsed)) {
      showBanner("JSON 최상위 형식은 템플릿 배열([...])이어야 합니다. 기존 템플릿은 유지됩니다.", "error");
      return false;
    }

    const validated = [];
    for (let i = 0; i < parsed.length; i++) {
      if (!validateTemplateRecord(parsed[i])) {
        showBanner(`${i + 1}번째 템플릿에 필수 항목 누락 또는 잘못된 값이 있어 전체 가져오기를 거부했습니다. 기존 템플릿은 유지됩니다.`, "error");
        return false;
      }
      validated.push(normalizeTemplateRecord(parsed[i]));
    }

    templates = validated;
    selectedTemplateId = null;
    saveTemplatesToStorage();
    renderTemplateList();
    showBanner(`정상 JSON에서 템플릿 ${templates.length}개를 복원했습니다.`, "success");
    return true;
  }

  // 이벤트 바인딩
  dom.imageFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    handleImageFile(file);
  });

  dom.btnSampleLandscape.addEventListener("click", () => createSampleImage("landscape"));
  dom.btnSamplePortrait.addEventListener("click", () => createSampleImage("portrait"));
  dom.btnSampleTransparent.addEventListener("click", () => createSampleImage("transparent"));
  dom.btnClearImage.addEventListener("click", () => {
    loadedImage = null;
    loadedImageName = "";
    dom.imageFileInput.value = "";
    dom.imageStatusText.textContent = "이미지: 미선택 (배경색만 사용)";
    renderComposition();
    showBanner("배경 이미지를 비웠습니다.", "success");
  });

  dom.aspectRatioSelect.addEventListener("change", (e) => {
    state.aspectRatio = e.target.value;
    renderComposition();
  });

  dom.imageFitSelect.addEventListener("change", (e) => {
    state.imageFit = e.target.value;
    renderComposition();
  });

  dom.bgColorInput.addEventListener("input", (e) => {
    state.bgColor = e.target.value;
    dom.bgColorHex.value = state.bgColor;
    renderComposition();
  });

  dom.bgColorHex.addEventListener("change", (e) => {
    const val = e.target.value.trim();
    if (isValidHexColor(val)) {
      state.bgColor = val;
      dom.bgColorInput.value = val;
      renderComposition();
    } else {
      dom.bgColorHex.value = state.bgColor;
      showBanner("올바른 6자리 헥스 색상(#RRGGBB)이 아니어서 기존 색상을 유지했습니다.", "error");
    }
  });

  dom.sourceLicenseInput.addEventListener("input", (e) => {
    state.sourceLicense = e.target.value;
  });

  dom.imageMaskSelect.addEventListener("change", (e) => {
    state.imageMask = e.target.value;
    renderComposition();
  });

  dom.imageScaleRange.addEventListener("input", (e) => {
    state.imageScale = Number(e.target.value);
    dom.imageScaleVal.textContent = `${state.imageScale}%`;
    renderComposition();
  });

  dom.imageOffsetYRange.addEventListener("input", (e) => {
    state.imageOffsetY = Number(e.target.value);
    dom.imageOffsetYVal.textContent = `${state.imageOffsetY}%`;
    renderComposition();
  });

  dom.bgToleranceRange.addEventListener("input", (e) => {
    state.bgTolerance = Number(e.target.value);
    dom.bgToleranceVal.textContent = String(state.bgTolerance);
    renderComposition();
  });

  dom.transparentBgCheck.addEventListener("change", (e) => {
    state.transparentBg = e.target.checked;
    renderComposition();
    showBanner(state.transparentBg ? "투명 배경(PNG 전용) 모드를 켰습니다." : "불투명 배경색 모드로 전환했습니다.", "success");
  });

  dom.removeBgCheck.addEventListener("change", (e) => {
    state.removeBg = e.target.checked;
    renderComposition();
    showBanner(state.removeBg ? "사진 모서리 기준 배경 자동 제거를 적용했습니다." : "원본 사진 배경을 복원했습니다.", "success");
  });

  dom.textInput.addEventListener("input", (e) => {
    state.text = e.target.value;
    renderComposition();
  });

  dom.posXRange.addEventListener("input", (e) => {
    state.xPercent = Number(e.target.value);
    dom.posXVal.textContent = `${state.xPercent}%`;
    renderComposition();
  });

  dom.posYRange.addEventListener("input", (e) => {
    state.yPercent = Number(e.target.value);
    dom.posYVal.textContent = `${state.yPercent}%`;
    renderComposition();
  });

  async function ensureSelectedFontLoaded() {
    const info = FONT_FAMILIES[state.fontFamily] || FONT_FAMILIES.system;
    if (state.fontFamily === "system" || !document.fonts || typeof document.fonts.load !== "function") {
      return;
    }
    try {
      await document.fonts.load(`${info.weight} 48px '${state.fontFamily}'`);
    } catch (_err) {
      // 오프라인 또는 차단 시 fallback font로 렌더링
    }
  }

  dom.fontFamilySelect.addEventListener("change", async (e) => {
    state.fontFamily = Object.prototype.hasOwnProperty.call(FONT_FAMILIES, e.target.value) ? e.target.value : "system";
    renderComposition();
    await ensureSelectedFontLoaded();
    renderComposition();
  });

  dom.fontSizeRange.addEventListener("input", (e) => {
    state.fontSize = Number(e.target.value);
    dom.fontSizeVal.textContent = `${state.fontSize}px`;
    renderComposition();
  });

  dom.textAlignSelect.addEventListener("change", (e) => {
    state.textAlign = e.target.value;
    renderComposition();
  });

  dom.textVAlignSelect.addEventListener("change", (e) => {
    state.textVAlign = e.target.value;
    renderComposition();
  });

  dom.boxWidthRange.addEventListener("input", (e) => {
    state.boxWidthPercent = Number(e.target.value);
    dom.boxWidthVal.textContent = `${state.boxWidthPercent}%`;
    renderComposition();
  });

  dom.boxHeightRange.addEventListener("input", (e) => {
    state.boxHeightPercent = Number(e.target.value);
    dom.boxHeightVal.textContent = `${state.boxHeightPercent}%`;
    renderComposition();
  });

  dom.textColorInput.addEventListener("input", (e) => {
    state.textColor = e.target.value;
    dom.textColorHex.value = state.textColor;
    renderComposition();
  });

  dom.textColorHex.addEventListener("change", (e) => {
    const val = e.target.value.trim();
    if (isValidHexColor(val)) {
      state.textColor = val;
      dom.textColorInput.value = val;
      renderComposition();
    } else {
      dom.textColorHex.value = state.textColor;
      showBanner("올바른 6자리 헥스 색상(#RRGGBB)이 아니어서 기존 색상을 유지했습니다.", "error");
    }
  });

  dom.textBoxOpacityRange.addEventListener("input", (e) => {
    state.textBoxOpacity = Number(e.target.value);
    dom.textBoxOpacityVal.textContent = `${state.textBoxOpacity}%`;
    renderComposition();
  });

  dom.btnSaveNewTemplate.addEventListener("click", () => {
    const name = dom.templateNameInput.value.trim() || `템플릿 ${templates.length + 1}`;
    const newTpl = normalizeTemplateRecord({
      id: generateUniqueId(),
      name,
      ...state,
      updatedAt: new Date().toISOString()
    });
    templates.unshift(newTpl);
    selectedTemplateId = newTpl.id;
    saveTemplatesToStorage();
    renderTemplateList();
    showBanner(`새 템플릿 "${newTpl.name}"을(를) 저장했습니다.`, "success");
  });

  dom.btnUpdateTemplate.addEventListener("click", () => {
    if (!selectedTemplateId) return;
    const idx = templates.findIndex((t) => t.id === selectedTemplateId);
    if (idx === -1) return;
    const name = dom.templateNameInput.value.trim() || templates[idx].name;
    templates[idx] = normalizeTemplateRecord({
      id: selectedTemplateId,
      name,
      ...state,
      updatedAt: new Date().toISOString()
    });
    saveTemplatesToStorage();
    renderTemplateList();
    showBanner(`템플릿 "${name}"을(를) 수정했습니다.`, "success");
  });

  dom.btnExportJson.addEventListener("click", () => {
    const jsonStr = JSON.stringify(templates, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cardframe_templates_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showBanner("템플릿 목록을 JSON 파일로 내보냈습니다.", "success");
  });

  dom.btnFillJsonBox.addEventListener("click", () => {
    dom.jsonImportText.value = JSON.stringify(templates, null, 2);
    showBanner("현재 템플릿 목록 JSON을 입력창에 표시했습니다.", "success");
  });

  dom.btnImportJsonText.addEventListener("click", () => {
    importTemplatesFromJsonString(dom.jsonImportText.value);
  });

  dom.jsonFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importTemplatesFromJsonString(String(reader.result));
      dom.jsonFileInput.value = "";
    };
    reader.onerror = () => {
      dom.jsonFileInput.value = "";
      showBanner("JSON 파일을 읽는 데 실패했습니다. 기존 템플릿은 유지됩니다.", "error");
    };
    reader.readAsText(file, "utf-8");
  });

  dom.btnDownloadPng.addEventListener("click", () => downloadImage("png"));
  dom.btnDownloadJpg.addEventListener("click", () => downloadImage("jpeg"));

  dom.btnResetEditor.addEventListener("click", () => {
    loadedImage = null;
    loadedImageName = "";
    selectedTemplateId = null;
    state = createDefaultEditorState();
    dom.imageFileInput.value = "";
    dom.templateNameInput.value = "";
    dom.imageStatusText.textContent = "이미지: 미선택 (배경색만 사용)";
    syncInputsFromState();
    renderTemplateList();
    renderComposition();
    showBanner("편집기를 기본 상태로 초기화했습니다.", "success");
  });

  window.addEventListener("load", () => {
    syncInputsFromState();
    renderTemplateList();
    renderComposition();
  });
})();
