// Clicking the toolbar icon opens the settings page.
chrome.action.onClicked.addListener(() => {
    chrome.runtime.openOptionsPage();
});

// Suffix the toolbar icon's tooltip with the version, e.g. "AEM Environment Favicon settings v0.1.4".
function setActionTitle() {
    const { action, name, version } = chrome.runtime.getManifest();
    chrome.action.setTitle({ title: `${action?.default_title || name} v${version}` });
}
chrome.runtime.onInstalled.addListener(setActionTitle);
chrome.runtime.onStartup.addListener(setActionTitle);
setActionTitle();
