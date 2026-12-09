# AEM Environment Favicon

Chrome extension (Manifest V3) that replaces the favicon on AEM environments with a labelled SVG
badge (e.g. `DEV`, `QA`, `PR`) so tabs are easy to tell apart. It also swaps the AEM logo in the
author UI header.

## How it works

The content script compares the page's `host + path` with each environment's "URL contains"
values. The first environment that matches is rendered into the SVG template and set as the
page's favicon.

## Settings

Click the toolbar icon to open the settings page. It has three sections:

- **Environments**: "URL contains" values (comma separated), a label, a background colour and a
  text colour. Rows can be reordered because the first match wins.
- **SVG favicon**: the SVG template, with placeholders `{{label}}`, `{{bgColor}}`, `{{textColor}}`
  and `{{fontSize}}`.
- **Script**: a JavaScript snippet added to matching pages. Its `onDOMContentLoaded(env)` function
  is called with the matched environment (`matches`, `label`, `bgColor`, `textColor`) plus `svg`,
  the generated favicon SVG, e.g. `console.log(env.label)`. It runs in the page, so a strict page
  Content Security Policy can block it.

Settings save automatically to `chrome.storage.local`, and open tabs update without a reload.

## Structure

```
manifest.json          MV3 manifest
background.js          toolbar click opens settings
lib/defaults.js        default template + environments
lib/favicon.js         shared matching / rendering helpers
content/content.js     applies the favicon on matching pages
options/               settings page (UIkit, layout from AEM URL Blender)
```

## Load it locally

1. Open `chrome://extensions`
2. Turn on **Developer mode**
3. Click **Load unpacked** and pick this folder
