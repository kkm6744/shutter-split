# Contributing

Use a small synthetic pair when reporting a bug. Include the browser, image dimensions, fit setting, export format and the steps that reproduced it. Review both sides for private content before attaching any export.

The editor and reader must keep working from disk. Keep the reader independent of the original image files. Preserve the rule that no network requests are required after load.

For a change, run `npm ci`, `npm test`, `npm run build` and `npm run browser-test`. Commit the updated `docs/index.html` alongside the source. If an export changes, open the file in a fresh tab with networking disabled. Check the slider at both edges, the default view and the Chinese layout. See [the source guide](README.md#build-and-test).
