document.addEventListener("DOMContentLoaded", () => {
  const statusEl = document.getElementById("status");
  const clipsContainer = document.getElementById("clips-container");

  // Get the current active tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab) {
      statusEl.textContent = "No active tab";
      statusEl.className = "status-value inactive";
      return;
    }

    const isZoom = tab.url && (tab.url.includes("zoom.us") || tab.url.includes("zoomgov.com"));

    if (!isZoom) {
      statusEl.textContent = "Not on a Zoom page";
      statusEl.className = "status-value inactive";
      clipsContainer.innerHTML = `
        <div class="empty-state">
          <div class="icon">&#128269;</div>
          Navigate to a zoom.us recording page to get started.
        </div>
      `;
      return;
    }

    statusEl.textContent = "Monitoring zoom.us";
    statusEl.className = "status-value active";

    // Ask background for detected clips
    chrome.runtime.sendMessage(
      { type: "GET_CLIPS", tabId: tab.id },
      (response) => {
        const clips = response?.clips || [];

        if (clips.length === 0) {
          clipsContainer.innerHTML = `
            <div class="empty-state">
              <div class="icon">&#9203;</div>
              No recordings detected yet.<br>
              Play the recording to capture the MP4 URL.
            </div>
          `;
          return;
        }

        let html = '<ul class="clip-list">';
        clips.forEach((url, index) => {
          const name = extractFilename(url, index);
          html += `
            <li class="clip-item">
              <span class="clip-name" title="${escapeHtml(url)}">${escapeHtml(name)}</span>
              <button class="clip-dl-btn" data-url="${escapeHtml(url)}" data-name="${escapeHtml(name)}">
                Download
              </button>
            </li>
          `;
        });
        html += "</ul>";

        if (clips.length > 1) {
          html += `<button class="download-all-btn" id="download-all">Download All (${clips.length})</button>`;
        }

        clipsContainer.innerHTML = html;

        // Attach click handlers
        clipsContainer.querySelectorAll(".clip-dl-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const url = btn.getAttribute("data-url");
            const name = btn.getAttribute("data-name");
            chrome.runtime.sendMessage({
              type: "DOWNLOAD_CLIP",
              url: url,
              filename: name,
            });
            btn.textContent = "Started!";
            btn.disabled = true;
          });
        });

        const downloadAllBtn = document.getElementById("download-all");
        if (downloadAllBtn) {
          downloadAllBtn.addEventListener("click", () => {
            chrome.runtime.sendMessage({
              type: "DOWNLOAD_ALL",
              tabId: tab.id,
            });
            downloadAllBtn.textContent = "Downloading...";
            downloadAllBtn.disabled = true;
          });
        }
      }
    );
  });
});

function extractFilename(url, index) {
  try {
    const pathname = new URL(url).pathname;
    const parts = pathname.split("/");
    const filename = parts[parts.length - 1];
    if (filename && filename.includes(".mp4")) {
      return filename.split("?")[0];
    }
  } catch (e) {
    // ignore
  }
  return `zoom-recording-${index + 1}.mp4`;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
