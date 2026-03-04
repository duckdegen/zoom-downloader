# Zoom Recording Downloader

A browser extension that detects `clip.mp4` network requests on zoom.us recording pages and lets you download them with one tap.

Works on **Chrome (desktop)** and **Safari (macOS + iOS/iPhone)**.

## How It Works

1. You open a Zoom recording link in your browser
2. The extension monitors network requests for `.mp4` files (the actual video URLs Zoom loads)
3. When a recording is detected, a download bar appears on the page
4. Tap **Download** to save the MP4 file

## Chrome Installation (Desktop)

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `extension/` folder from this repo
5. Navigate to a Zoom recording page — the extension will detect MP4s automatically

## Safari Installation (macOS)

Safari requires extensions to be wrapped in an Xcode project. Apple provides a tool to convert web extensions:

1. Make sure you have **Xcode** installed (from the Mac App Store)
2. Open Terminal and run:

```bash
xcrun safari-web-extension-converter /path/to/zoom-downloader/extension
```

3. This creates an Xcode project. Open it in Xcode.
4. Build and run the project (Cmd+R)
5. In Safari, go to **Safari > Settings > Extensions** and enable "Zoom Recording Downloader"

## Safari Installation (iPhone / iOS)

This is the key use case — downloading Zoom recordings on your iPhone.

### Step 1: Convert to Safari Web Extension

On your **Mac**, run:

```bash
xcrun safari-web-extension-converter /path/to/zoom-downloader/extension --ios-only
```

This generates an Xcode project targeting iOS.

### Step 2: Build and Install via Xcode

1. Open the generated `.xcodeproj` in Xcode
2. Connect your iPhone via USB (or use wireless debugging)
3. Select your iPhone as the build target
4. You'll need an **Apple Developer account** (free tier works for personal use):
   - In Xcode, go to **Xcode > Settings > Accounts** and sign in
   - In the project's **Signing & Capabilities**, select your team
5. Click **Run** (Cmd+R) to build and install on your iPhone

### Step 3: Enable in Safari on iPhone

1. On your iPhone, go to **Settings > Safari > Extensions**
2. Find "Zoom Recording Downloader" and enable it
3. Set permissions to **Allow** on `zoom.us`

### Step 4: Use It

1. Open a Zoom recording link in Safari on your iPhone
2. Play the recording (this triggers the MP4 network request)
3. A download bar will appear at the bottom of the page
4. Tap **Download** — the file will open in a new tab where iOS will offer to download it to Files

## Troubleshooting

### No recordings detected?
- Make sure you **play** the recording. Zoom only loads the MP4 URL when playback starts.
- Check that the extension has permission for `zoom.us` (Safari > Settings > Extensions).

### Download doesn't start on iPhone?
- On iOS Safari, the extension opens the MP4 URL in a new tab. Safari will show a download prompt — tap the download icon in the address bar.
- If the file plays instead of downloading, long-press the link and choose **Download Linked File**.

### Extension not appearing?
- On iOS, you must build and install via Xcode. There's no way to sideload extensions without it.
- Make sure your Apple Developer account is set up in Xcode.

## File Structure

```
extension/
├── manifest.json      # Extension manifest (Manifest V3)
├── background.js      # Service worker — intercepts network requests
├── content.js         # Content script — adds download UI to zoom.us pages
├── content.css        # Styles for the download bar
├── popup.html         # Extension popup UI
├── popup.js           # Popup logic
└── icons/             # Extension icons
    ├── icon-16.png
    ├── icon-32.png
    ├── icon-48.png
    └── icon-128.png
```

## Privacy

This extension:
- Only activates on `zoom.us` and `zoomgov.com` domains
- Does not collect or transmit any data
- Only monitors network requests to detect MP4 URLs
- All processing happens locally in your browser
