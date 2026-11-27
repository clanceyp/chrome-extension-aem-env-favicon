(async () => {
    const { storageKey, defaults, urlTarget, findEnvironment, renderSvg, toDataUrl, loadSettings } = AemEnvFavicon;
    const MARKER = "data-aem-env-favicon";
    const AEM_LOGO = 'img[alt="Adobe Experience Manager"]';

    let settings = await loadSettings();
    let target = null;
    let href = null;

    // Work out which environment (if any) the current URL belongs to and build its icon.
    function update() {
        target = urlTarget(location);
        const env = findEnvironment(settings.environments, target);
        href = env ? toDataUrl(renderSvg(settings.template, env)) : null;
        apply();
    }

    // Idempotent: only touches the DOM when something differs, so it is safe to call from the observer.
    function apply() {
        const head = document.head;
        if (!head) {
            return;
        }
        let link = head.querySelector(`link[${MARKER}]`);
        if (!href) {
            link?.remove();
            return;
        }
        head.querySelectorAll(`link[rel~="icon"]:not([${MARKER}])`).forEach((el) => el.remove());
        if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            link.type = "image/svg+xml";
            link.setAttribute(MARKER, "");
            head.prepend(link);
        }
        if (link.getAttribute("href") !== href) {
            link.setAttribute("href", href);
        }
        // Also swap the AEM logo in the shell header.
        document.querySelectorAll(AEM_LOGO).forEach((img) => {
            if (img.getAttribute("src") !== href) {
                img.src = href;
            }
        });
    }

    update();

    // AEM's UI renders late and can re-insert its own favicon; it can also change the path without a reload.
    new MutationObserver(() => {
        if (urlTarget(location) !== target) {
            update();
        } else {
            apply();
        }
    }).observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["href", "src"]
    });

    // Pick up settings changes without a page reload.
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === "local" && changes[storageKey]) {
            settings = { ...defaults(), ...(changes[storageKey].newValue || {}) };
            update();
        }
    });
})();
