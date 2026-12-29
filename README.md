<div align="center">

# ShutterSplit

**Two images. One file you can drag through.**

[**Open the editor**](https://kkm6744.github.io/shutter-split/) · [Download the offline app](https://github.com/kkm6744/shutter-split/releases/latest/download/ShutterSplit.html) · [Try an exported file](https://github.com/kkm6744/shutter-split/releases/latest/download/camera.html) · [简体中文](README.zh-CN.md)

[![A clay camera turns into a finished orange camera as the divider sweeps across it. This GIF was exported from ShutterSplit.](media/demo.gif)](https://kkm6744.github.io/shutter-split/)

</div>

“Look at the rim of the lens” is easier to show than to explain. [Open the camera example](https://kkm6744.github.io/shutter-split/), press **+** twice, then drag the lens into the middle. Export **HTML** and open that file on a phone. It starts at the same spot at 4×. Tap **400%** to see the whole camera again.

[Download the close-up](https://github.com/kkm6744/shutter-split/releases/latest/download/camera-detail.html) to try it offline. Both complete frames travel with the file.

**Send just the lens.** Check **Export visible area only**, pan to frame your detail, then download HTML, GIF or PNG. At 100% the checkbox zooms to 2× for you. The editor rounds partial edge pixels inward and shows the output dimensions. Resetting to 100% blocks export until you zoom in again or turn cropping off.

[Open the cropped example offline](https://github.com/kkm6744/shutter-split/releases/latest/download/camera-crop.html) · [See the cropped GIF](media/lens.gif)

## Pick a format

| Export | What the recipient gets |
| --- | --- |
| **HTML** | An interactive viewer with the two aligned images. Drag, blend, check differences, zoom and pan. |
| **GIF** | An 88-frame looping wipe for a README or post. Up to 900 px on the long edge. |
| **PNG** | A flat image of the current split, blend or difference map. Full frame by default, or just the visible area when checked. |

The animation above is a real GIF export. [Download it](media/demo.gif), or [open the same pair in the editor](https://kkm6744.github.io/shutter-split/).

## Find a one-pixel change

1. Drop two PNG, JPEG or WebP files together. You can also paste twice or click a thumbnail to replace one side. Click either name to edit it.
2. Choose how image B fits the frame of A. **Contain** keeps it whole, **Cover** crops its edges and **Stretch** fits both dimensions.
3. Select **Difference** and move the tolerance to zero. Orange marks pixels where at least one displayed RGB channel differs by more than the tolerance. Try 12 to suppress small changes caused by compression.
4. Zoom in, drag to pan, and switch to **Split** to inspect the same detail. Use the handle to move the divider when zoomed in.

![ShutterSplit desktop editor with two source thumbnails and HTML export selected](media/editor.jpg)

Use **← / →** to step, **Shift + ← / →** for larger steps, **Space** for playback, **F** to expand and **Esc** to return. The viewer works with touch, too.

## What leaves your device?

The editor processes images locally. It has no upload endpoint, analytics or remote libraries. Download the app once and open it from disk. Files are decoded and drawn onto a fresh canvas. Input filenames and original metadata are not copied to the export.

**Check both images before sharing.** By default HTML includes both complete aligned frames and any visible labels. With cropping enabled the editor cuts both aligned images before encoding. HTML and GIF still reveal both sides inside the crop. A divider or blend cannot hide private information. Use a browser with JavaScript enabled to open HTML files.

The editor accepts up to 30 MiB and 40 megapixels per image. The working canvas follows A, with a maximum long edge of 2560 px. Transparency is composited on dark gray. The comparison measures aligned, resampled screen colors and uses a single frame of each input. A high-resolution HTML export can be several megabytes because both frames are stored as PNGs.

## Build and test

The [published file](docs/index.html) works by itself. To change the source, use Node.js 20 or later and npm.

```sh
npm ci
npm test
npm run build
npm run browser-test
npm start
```

Open [the local editor](http://127.0.0.1:4173/). The browser tests use Chrome, or Chromium at `CHROME_PATH`. They disable networking after load, reopen exported files, and exercise the editor in both languages at ten widths.

- [Viewer](src/viewer.mjs) is shared by the app and exported HTML.
- [Image alignment](src/images.mjs) defines scaling and the RGB difference rule.
- [GIF encoder](src/gif.mjs) quantizes both frames together. After the first frame, it stores only the region swept by the divider. Encoding runs in a worker you can cancel.

The two sample renders were created for this project from one original 3D camera model, with identical geometry and two material setups.

[MIT](LICENSE) · [Contributing](CONTRIBUTING.md) · [Report a bug](https://github.com/kkm6744/shutter-split/issues/new)
