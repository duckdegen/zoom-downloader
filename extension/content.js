// Zoom Recording Downloader - Content Script
// Runs on zoom.us pages to detect video sources and provide download UI

let clipUrls = [];
let downloadBar = null;

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "CLIP_DETECTED") {
    if (!clipUrls.includes(message.url)) {
      clipUrls.push(message.url);
    }
    showDownloadBar();
  }
});

// Also try to detect video sources directly from the page DOM
function scanForVideoSources() {
  // Look for <video> and <source> elements
  const videos = document.querySelectorAll("video");
  videos.forEach((video) => {
    if (video.src && video.src.includes(".mp4")) {
      reportClip(video.src);
    }
    video.querySelectorAll("source").forEach((source) => {
      if (source.src && source.src.includes(".mp4")) {
        reportClip(source.src);
      }
    });
  });

  // Look for known Zoom player data attributes
  const playerEl = document.querySelector("[data-source]");
  if (playerEl) {
    const src = playerEl.getAttribute("data-source");
    if (src && src.includes(".mp4")) {
      reportClip(src);
    }
  }
}

function reportClip(url) {
  if (!clipUrls.includes(url)) {
    clipUrls.push(url);
    showDownloadBar();
  }
}

function showDownloadBar() {
  if (downloadBar) {
    updateDownloadBar();
    return;
  }

  downloadBar = document.createElement("div");
  downloadBar.id = "zoom-dl-bar";
  updateDownloadBar();
  document.body.appendChild(downloadBar);
}

function updateDownloadBar() {
  if (!downloadBar) return;

  downloadBar.innerHTML = `
    <div class="zoom-dl-content">
      <span class="zoom-dl-icon">&#11015;</span>
      <span class="zoom-dl-text">${clipUrls.length} recording${clipUrls.length !== 1 ? "s" : ""} found</span>
      <button class="zoom-dl-btn" id="zoom-dl-download">
        Download${clipUrls.length > 1 ? " All" : ""}
      </button>
      <button class="zoom-dl-close" id="zoom-dl-close">&times;</button>
    </div>
  `;

  const dlBtn = downloadBar.querySelector("#zoom-dl-download");
  dlBtn.addEventListener("click", () => {
    clipUrls.forEach((url, index) => {
      chrome.runtime.sendMessage({
        type: "DOWNLOAD_CLIP",
        url: url,
        filename: `zoom-recording-${index + 1}.mp4`,
      });
    });
    dlBtn.textContent = "Downloading...";
    dlBtn.disabled = true;
    setTimeout(() => {
      dlBtn.textContent = "Done!";
    }, 2000);
  });

  const closeBtn = downloadBar.querySelector("#zoom-dl-close");
  closeBtn.addEventListener("click", () => {
    downloadBar.remove();
    downloadBar = null;
  });
}

// Observe the DOM for dynamically loaded video elements
const observer = new MutationObserver(() => {
  scanForVideoSources();
});
observer.observe(document.body, { childList: true, subtree: true });

// Initial scan
scanForVideoSources();

// Rescan periodically since Zoom loads content dynamically
setInterval(scanForVideoSources, 3000);
