const OUTPUT_WIDTH = 1675;
const OUTPUT_HEIGHT = 500;
const LARGE_WIDTH = 1175;
const LARGE_HEIGHT = 500;
const SMALL_WIDTH = 500;
const SMALL_HEIGHT = 500;
const JPG_QUALITY = 0.95;

const state = {
  largeCropper: null,
  smallCropper: null,
  largeCanvas: null,
  smallCanvas: null,
  finalBlobUrl: "",
};

let croppedLargeImage = null;
let croppedSmallImage = null;
let finalCanvas = null;
let finalImageDataUrl = "";

if (typeof window !== "undefined") {
  window.croppedLargeImage = croppedLargeImage;
  window.croppedSmallImage = croppedSmallImage;
  window.finalCanvas = finalCanvas;
  window.finalImageDataUrl = finalImageDataUrl;
}

const els = {
  largeInput: document.getElementById("largeInput"),
  smallInput: document.getElementById("smallInput"),
  largeImage: document.getElementById("largeImage"),
  smallImage: document.getElementById("smallImage"),
  confirmLarge: document.getElementById("confirmLarge"),
  confirmSmall: document.getElementById("confirmSmall"),
  largeResult: document.getElementById("largeResult"),
  smallResult: document.getElementById("smallResult"),
  largeCroppedPreview: document.getElementById("largeCroppedPreview"),
  smallCroppedPreview: document.getElementById("smallCroppedPreview"),
  generateCover: document.getElementById("generateCover"),
  downloadCover: document.getElementById("downloadCover"),
  resetAll: document.getElementById("resetAll"),
  previewCanvas: document.getElementById("previewCanvas"),
  previewEmpty: document.getElementById("previewEmpty"),
};

const previewCtx = els.previewCanvas.getContext("2d");

function syncGlobalImages() {
  window.croppedLargeImage = croppedLargeImage;
  window.croppedSmallImage = croppedSmallImage;
  window.finalCanvas = finalCanvas;
  window.finalImageDataUrl = finalImageDataUrl;
}

function resetPreviewCanvas() {
  previewCtx.clearRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
  els.previewCanvas.parentElement.classList.remove("has-preview");
  finalCanvas = null;
  finalImageDataUrl = "";
  syncGlobalImages();
  revokeFinalUrl();
}

function revokeFinalUrl() {
  if (state.finalBlobUrl) {
    URL.revokeObjectURL(state.finalBlobUrl);
    state.finalBlobUrl = "";
  }
}

function updateGenerateButton() {
  els.generateCover.disabled = false;
}

function resetCropConfirmation(kind) {
  const isLarge = kind === "large";
  const button = isLarge ? els.confirmLarge : els.confirmSmall;
  const result = isLarge ? els.largeResult : els.smallResult;
  const preview = isLarge ? els.largeCroppedPreview : els.smallCroppedPreview;

  button.textContent = isLarge ? "确认大图裁剪" : "确认小图裁剪";
  button.classList.remove("is-confirmed");
  result.classList.remove("is-visible");
  preview.removeAttribute("src");
}

function setCropConfirmation(kind, canvas) {
  const isLarge = kind === "large";
  const button = isLarge ? els.confirmLarge : els.confirmSmall;
  const result = isLarge ? els.largeResult : els.smallResult;
  const preview = isLarge ? els.largeCroppedPreview : els.smallCroppedPreview;

  button.textContent = isLarge ? "已确认大图裁剪 ✓" : "已确认小图裁剪 ✓";
  button.classList.add("is-confirmed");
  preview.src = canvas.toDataURL("image/jpeg", JPG_QUALITY);
  result.classList.add("is-visible");
}

function createCropper(kind, file) {
  const isLarge = kind === "large";
  const image = isLarge ? els.largeImage : els.smallImage;
  const input = isLarge ? els.largeInput : els.smallInput;
  const frame = image.closest(".crop-frame");
  const oldCropper = isLarge ? state.largeCropper : state.smallCropper;

  if (oldCropper) {
    oldCropper.destroy();
  }

  if (isLarge) {
    state.largeCanvas = null;
    croppedLargeImage = null;
  } else {
    state.smallCanvas = null;
    croppedSmallImage = null;
  }
  syncGlobalImages();

  resetCropConfirmation(kind);
  resetPreviewCanvas();
  updateGenerateButton();
  (isLarge ? els.confirmLarge : els.confirmSmall).disabled = true;
  input.value = "";

  const reader = new FileReader();
  reader.onload = () => {
    image.onload = () => {
      if (typeof Cropper === "undefined") {
        alert("裁剪组件加载失败，请刷新页面后重试");
        return;
      }

      let cropper;
      try {
        cropper = new Cropper(image, {
          aspectRatio: isLarge ? LARGE_WIDTH / LARGE_HEIGHT : 1,
          viewMode: 1,
          dragMode: "move",
          autoCropArea: 1,
          responsive: true,
          restore: false,
          background: false,
          guides: true,
          center: true,
          highlight: false,
          cropBoxMovable: false,
          cropBoxResizable: false,
          toggleDragModeOnDblclick: false,
          wheelZoomRatio: 0.08,
          minContainerWidth: 260,
          minContainerHeight: 220,
          ready() {
            requestAnimationFrame(() => {
              if (!cropper) return;
              cropper.setCropBoxData(getInitialCropBox(cropper, isLarge));
            });
          },
        });
      } catch (error) {
        console.error("裁剪组件初始化失败", error);
        alert("裁剪组件初始化失败，请重新上传图片");
        return;
      }

      if (isLarge) {
        state.largeCropper = cropper;
        els.confirmLarge.disabled = false;
      } else {
        state.smallCropper = cropper;
        els.confirmSmall.disabled = false;
      }
    };

    image.src = reader.result;
    frame.classList.add("has-image");
  };
  reader.onerror = () => {
    alert("图片读取失败，请重新选择图片");
  };
  reader.readAsDataURL(file);
}

function getInitialCropBox(cropper, isLarge) {
  const container = cropper.getContainerData();
  const ratio = isLarge ? LARGE_WIDTH / LARGE_HEIGHT : 1;
  let width = container.width * 0.88;
  let height = width / ratio;

  if (height > container.height * 0.88) {
    height = container.height * 0.88;
    width = height * ratio;
  }

  return {
    left: (container.width - width) / 2,
    top: (container.height - height) / 2,
    width,
    height,
  };
}

function confirmCrop(kind) {
  const isLarge = kind === "large";
  const cropper = isLarge ? state.largeCropper : state.smallCropper;

  if (!cropper) {
    alert("请先上传图片并等待裁剪区域加载完成");
    return;
  }

  const canvas = cropper.getCroppedCanvas({
    width: isLarge ? LARGE_WIDTH : SMALL_WIDTH,
    height: isLarge ? LARGE_HEIGHT : SMALL_HEIGHT,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: "high",
    fillColor: "#ffffff",
  });

  if (!canvas) {
    alert("裁剪失败，请重新调整图片后再试");
    return;
  }

  if (isLarge) {
    state.largeCanvas = canvas;
    croppedLargeImage = canvas;
    console.log("大图裁剪完成");
  } else {
    state.smallCanvas = canvas;
    croppedSmallImage = canvas;
    console.log("小图裁剪完成");
  }
  syncGlobalImages();

  setCropConfirmation(kind, canvas);
  updateGenerateButton();

  if (croppedLargeImage && croppedSmallImage) {
    generateCover();
  }
}

function drawLivePreview() {
  previewCtx.clearRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
  previewCtx.fillStyle = "#ffffff";
  previewCtx.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);

  if (croppedLargeImage) {
    previewCtx.drawImage(croppedLargeImage, 0, 0, LARGE_WIDTH, LARGE_HEIGHT);
  }

  if (croppedSmallImage) {
    previewCtx.drawImage(
      croppedSmallImage,
      LARGE_WIDTH,
      0,
      SMALL_WIDTH,
      SMALL_HEIGHT
    );
  }

  if (croppedLargeImage || croppedSmallImage) {
    els.previewCanvas.parentElement.classList.add("has-preview");
  }
}

function generateCover(afterGenerate) {
  console.log("开始生成封面");

  if (!croppedLargeImage || !croppedSmallImage) {
    alert("请先完成大图和小图裁剪");
    return false;
  }

  try {
    finalCanvas = document.createElement("canvas");
    finalCanvas.width = OUTPUT_WIDTH;
    finalCanvas.height = OUTPUT_HEIGHT;

    const finalCtx = finalCanvas.getContext("2d");
    if (!finalCtx) {
      throw new Error("Canvas context is unavailable");
    }

    finalCtx.fillStyle = "#ffffff";
    finalCtx.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    finalCtx.drawImage(croppedLargeImage, 0, 0, LARGE_WIDTH, LARGE_HEIGHT);
    finalCtx.drawImage(
      croppedSmallImage,
      LARGE_WIDTH,
      0,
      SMALL_WIDTH,
      SMALL_HEIGHT
    );

    previewCtx.clearRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    previewCtx.drawImage(finalCanvas, 0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    els.previewCanvas.parentElement.classList.add("has-preview");

    revokeFinalUrl();
    finalImageDataUrl = finalCanvas.toDataURL("image/jpeg", JPG_QUALITY);
    syncGlobalImages();
    console.log("封面生成成功");

    if (typeof afterGenerate === "function") {
      afterGenerate();
    }

    return true;
  } catch (error) {
    console.error("封面生成失败", error);
    alert("封面生成失败，请重新裁剪后再试");
    return false;
  }
}

function downloadCover() {
  console.log("开始下载图片");

  if (!croppedLargeImage || !croppedSmallImage) {
    alert("请先完成大图和小图裁剪");
    return;
  }

  if (!finalCanvas && !finalImageDataUrl) {
    const generated = generateCover(downloadCover);
    if (!generated) return;
    return;
  }

  try {
    const link = document.createElement("a");
    link.href =
      finalImageDataUrl || finalCanvas.toDataURL("image/jpeg", JPG_QUALITY);
    link.download = "公众号封面拼接图.jpg";
    document.body.appendChild(link);
    link.click();
    link.remove();
    console.log("下载触发成功");
  } catch (error) {
    console.error("下载失败", error);
    alert("下载失败，请重新生成封面后再试");
  }
}

function resetAll() {
  [state.largeCropper, state.smallCropper].forEach((cropper) => {
    if (cropper) cropper.destroy();
  });

  state.largeCropper = null;
  state.smallCropper = null;
  state.largeCanvas = null;
  state.smallCanvas = null;
  croppedLargeImage = null;
  croppedSmallImage = null;
  finalCanvas = null;
  finalImageDataUrl = "";
  syncGlobalImages();

  els.largeImage.removeAttribute("src");
  els.smallImage.removeAttribute("src");
  els.largeInput.value = "";
  els.smallInput.value = "";
  els.confirmLarge.disabled = true;
  els.confirmSmall.disabled = true;
  els.generateCover.disabled = false;
  resetCropConfirmation("large");
  resetCropConfirmation("small");

  document
    .querySelectorAll(".crop-frame")
    .forEach((frame) => frame.classList.remove("has-image"));

  resetPreviewCanvas();
}

function handleUpload(kind, event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("请选择图片文件");
    event.target.value = "";
    return;
  }

  createCropper(kind, file);
}

els.largeInput.addEventListener("change", (event) =>
  handleUpload("large", event)
);
els.smallInput.addEventListener("change", (event) =>
  handleUpload("small", event)
);
els.confirmLarge.addEventListener("click", () => confirmCrop("large"));
els.confirmSmall.addEventListener("click", () => confirmCrop("small"));
els.generateCover.addEventListener("click", () => generateCover());
els.downloadCover.addEventListener("click", () => downloadCover());
els.resetAll.addEventListener("click", resetAll);
updateGenerateButton();

document.querySelectorAll("[data-reupload]").forEach((button) => {
  button.addEventListener("click", () => {
    const input =
      button.dataset.reupload === "large" ? els.largeInput : els.smallInput;
    input.click();
  });
});

window.addEventListener("beforeunload", revokeFinalUrl);
