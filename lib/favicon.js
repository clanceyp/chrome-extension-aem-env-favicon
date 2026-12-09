// Shared helpers for the content script and the settings page (classic script, exposes `AemEnvFavicon`).
var AemEnvFavicon = (() => {
    const storageKey = "settings";
    const fontSizes = { 1: "30px", 2: "26px", 3: "20px" };
    const xmlEntities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

    const escapeXml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => xmlEntities[c]);

    const clone = (value) => JSON.parse(JSON.stringify(value));

    const defaults = () => clone(AEM_ENV_FAVICON_DEFAULTS);

    // What environment `matches` are compared against, e.g. "author-p1-e554210.adobeaemcloud.com/editor.html/content/x.html"
    const urlTarget = (loc) => `${loc.host}${loc.pathname}`;

    function findEnvironment(environments, target) {
        return (environments || []).find(({ matches }) =>
            (matches || []).some((value) => value && target.includes(value))
        ) || null;
    }

    function renderSvg(template, env) {
        const label = env.label || "-";
        const values = {
            label,
            bgColor: env.bgColor || "black",
            textColor: env.textColor || "white",
            fontSize: fontSizes[label.length] || "20px"
        };
        return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (placeholder, key) =>
            key in values ? escapeXml(values[key]) : placeholder
        );
    }

    const normalise = (code) => String(code ?? "").replace(/\s+/g, "");

    // True when the script is blank or still the untouched default, so there is nothing worth injecting.
    const isDefaultScript = (script) => !normalise(script) || normalise(script) === normalise(AEM_ENV_FAVICON_DEFAULTS.script);

    const toDataUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

    async function loadSettings() {
        const stored = (await chrome.storage.local.get(storageKey))[storageKey];
        return { ...defaults(), ...(stored || {}) };
    }

    const saveSettings = (settings) => chrome.storage.local.set({ [storageKey]: settings });

    return { storageKey, defaults, urlTarget, findEnvironment, renderSvg, isDefaultScript, toDataUrl, loadSettings, saveSettings };
})();
