// Stores detected clip.mp4 URLs keyed by tab ID
const detectedClips = {};

// Listen for network requests matching clip.mp4 on zoom.us
chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    const url = details.url;
    if (url.includes("clip.mp4") || url.match(/\.mp4(\?|$)/)) {
      const tabId = details.tabId;
      if (!detectedClips[tabId]) {
        detectedClips[tabId] = [];
      }

      // Avoid duplicates
      if (!detectedClips[tabId].includes(url)) {
        detectedClips[tabId].push(url);
        console.log(`[Zoom Downloader] Detected clip: ${url}`);

        // Store in extension storage for popup access
        chrome.storage.local.set({ [`clips_${tabId}`]: detectedClips[tabId] });

        // Update badge to show number of clips found
        chrome.action.setBadgeText({
          text: String(detectedClips[tabId].length),
          tabId: tabId,
        });
        chrome.action.setBadgeBackgroundColor({
          color: "#2D8CFF",
          tabId: tabId,
        });

        // Notify the content script
        chrome.tabs.sendMessage(tabId, {
          type: "CLIP_DETECTED",
          url: url,
          count: detectedClips[tabId].length,
        }).catch(() => {
          // Content script may not be ready yet, that's fine
        });
      }
    }
  },
  { urls: ["*://*.zoom.us/*", "*://*.zoomgov.com/*", "*://*.cloudfront.net/*", "*://*.amazonaws.com/*"] }
);

// Handle messages from popup and content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_CLIPS") {
    const tabId = message.tabId;
    sendResponse({ clips: detectedClips[tabId] || [] });
    return true;
  }

  if (message.type === "DOWNLOAD_CLIP") {
    downloadClip(message.url, message.filename);
    sendResponse({ success: true });
    return true;
  }

  if (message.type === "DOWNLOAD_ALL") {
    const tabId = message.tabId;
    const clips = detectedClips[tabId] || [];
    clips.forEach((url, index) => {
      downloadClip(url, `zoom-recording-${index + 1}.mp4`);
    });
    sendResponse({ success: true, count: clips.length });
    return true;
  }
});

function downloadClip(url, filename) {
  // Try the downloads API first (Chrome desktop)
  if (chrome.downloads) {
    chrome.downloads.download({
      url: url,
      filename: filename || "zoom-recording.mp4",
      saveAs: false,
    });
  } else {
    // Fallback for Safari iOS — open the URL in a new tab so the browser handles the download
    chrome.tabs.create({ url: url });
  }
}

// Clean up when tabs are closed
chrome.tabs.onRemoved.addListener((tabId) => {
  delete detectedClips[tabId];
  chrome.storage.local.remove(`clips_${tabId}`);
});
