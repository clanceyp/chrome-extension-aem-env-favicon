// Default settings. Loaded as a classic script by both the content script and the settings page.
//
// Template placeholders: {{label}} {{bgColor}} {{textColor}} {{fontSize}}
// Environment `matches`: the favicon is applied when the page's host + path contains any of these strings.
// The first matching environment wins, so order matters.
// `script`: user JavaScript injected into matching pages; its onDOMContentLoaded(env) is called with the matched
// environment plus `svg` (the rendered favicon).
var AEM_ENV_FAVICON_DEFAULTS = {
    template: `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
  <rect x="0" y="0" rx="10" ry="10" width="48" height="48" fill="{{bgColor}}"/>
  <text x="50%" y="50%" fill="{{textColor}}" font-size="{{fontSize}}" font-weight="600"
        font-family="'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue Condensed', monospace, system-ui"
        dominant-baseline="central" text-anchor="middle">{{label}}</text>
</svg>`,
    environments: [
        { matches: ["e000000"], label: "SG", bgColor: "darkorange", textColor: "black" },
        { matches: ["dev.UAT"], label: "UAT", bgColor: "green", textColor: "white" },
        { matches: ["dev.QA"], label: "QA", bgColor: "yellow", textColor: "black" },
        { matches: ["dev"], label: "DEV", bgColor: "grey", textColor: "black" }
    ],
    script: `function onDOMContentLoaded(env) {

}`
};
