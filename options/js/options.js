(async () => {
    const { defaults, renderSvg, toDataUrl, loadSettings, saveSettings } = AemEnvFavicon;

    const menu = document.getElementById("section-menu");
    const form = document.getElementById("settings-form");
    const rowsEl = form.querySelector("[data-rows]");
    const rowTemplate = document.getElementById("environment-row");
    const templateEl = form.querySelector("[data-template]");
    const templateError = form.querySelector("[data-template-error]");
    const templatePreviews = form.querySelector("[data-template-previews]");
    const scriptEl = form.querySelector("[data-script]");
    const statusEl = document.getElementById("save-status");
    const headerPreview = document.querySelector("[data-header-preview]");

    let settings = await loadSettings();

    const debounce = (fn, timeout = 300) => {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn(...args), timeout);
        };
    };

    const iconUrl = (env, template = settings.template) => toDataUrl(renderSvg(template, env));

    const isColour = (value) => !value || CSS.supports("color", value);

    // ---- saving ----
    let statusTimer;
    async function save() {
        await saveSettings(settings);
        statusEl.textContent = "Saved";
        clearTimeout(statusTimer);
        statusTimer = setTimeout(() => (statusEl.textContent = ""), 1500);
    }
    const saveDebounced = debounce(save);

    // ---- environments ----
    function renderRows() {
        rowsEl.replaceChildren();
        settings.environments.forEach((env) => {
            const row = rowTemplate.content.firstElementChild.cloneNode(true);
            row.querySelector('[data-field="matches"]').value = (env.matches || []).join(", ");
            row.querySelector('[data-field="label"]').value = env.label || "";
            row.querySelector('[data-field="bgColor"]').value = env.bgColor || "";
            row.querySelector('[data-field="textColor"]').value = env.textColor || "";
            rowsEl.append(row);
            updateRowState(row, env);
        });
        renderTemplatePreviews();
    }

    function updateRowState(row, env) {
        row.querySelector("[data-preview]").src = iconUrl(env);
        ["bgColor", "textColor"].forEach((field) => {
            row.querySelector(`[data-field="${field}"]`).setAttribute("aria-invalid", String(!isColour(env[field])));
        });
    }

    function readRow(row) {
        const value = (field) => row.querySelector(`[data-field="${field}"]`).value.trim();
        return {
            matches: value("matches").split(",").map((s) => s.trim()).filter(Boolean),
            label: value("label"),
            bgColor: value("bgColor"),
            textColor: value("textColor")
        };
    }

    rowsEl.addEventListener("input", (e) => {
        const row = e.target.closest("tr");
        const index = [...rowsEl.rows].indexOf(row);
        settings.environments[index] = readRow(row);
        updateRowState(row, settings.environments[index]);
        renderTemplatePreviews();
        saveDebounced();
    });

    rowsEl.addEventListener("click", (e) => {
        const button = e.target.closest("button");
        if (!button) {
            return;
        }
        const index = [...rowsEl.rows].indexOf(button.closest("tr"));
        const envs = settings.environments;
        if (button.matches("[data-remove-row]")) {
            const label = envs[index].label || "this environment";
            if (!confirm(`You are about to remove ${label}, are you sure?`)) {
                return;
            }
            envs.splice(index, 1);
        } else if (button.matches("[data-move]")) {
            const to = index + Number(button.dataset.move);
            if (to < 0 || to >= envs.length) {
                return;
            }
            [envs[index], envs[to]] = [envs[to], envs[index]];
        }
        renderRows();
        save();
    });

    form.querySelector("[data-add-row]").addEventListener("click", () => {
        settings.environments.push({ matches: [], label: "", bgColor: "black", textColor: "white" });
        renderRows();
        rowsEl.lastElementChild.querySelector('[data-field="matches"]').focus();
        save();
    });

    // ---- template ----
    function templateProblem(template) {
        const sample = renderSvg(template, { label: "QA", bgColor: "black", textColor: "white" });
        const doc = new DOMParser().parseFromString(sample, "image/svg+xml");
        if (doc.querySelector("parsererror")) {
            return "The template is not valid SVG/XML.";
        }
        if (doc.documentElement.localName !== "svg") {
            return "The template must have an <svg> root element.";
        }
        if (!template.includes("{{label}}")) {
            return "Warning: the template has no {{label}} placeholder.";
        }
        return "";
    }

    function renderTemplatePreviews() {
        templatePreviews.replaceChildren(
            ...settings.environments.map((env) => {
                const img = new Image(48, 48);
                img.src = iconUrl(env);
                img.alt = env.label || "";
                img.title = env.label || "";
                return img;
            })
        );
        // headerPreview.src = iconUrl(settings.environments[0] || { label: "AEM" });
    }

    function onTemplateInput() {
        const problem = templateProblem(templateEl.value);
        const isError = problem && !problem.startsWith("Warning");
        templateError.textContent = problem;
        templateEl.setAttribute("aria-invalid", String(Boolean(isError)));
        if (isError) {
            return; // keep the last valid template until this one parses
        }
        settings.template = templateEl.value;
        renderRows();
        saveDebounced();
    }
    templateEl.addEventListener("input", debounce(onTemplateInput));

    form.querySelector("[data-reset-template]").addEventListener("click", () => {
        if (confirm("Replace the current template with the default?")) {
            templateEl.value = defaults().template;
            onTemplateInput();
        }
    });

    // ---- script ----
    scriptEl.addEventListener("input", () => {
        settings.script = scriptEl.value;
        saveDebounced();
    });

    form.querySelector("[data-reset-script]").addEventListener("click", () => {
        if (confirm("Replace the current script with the default?")) {
            scriptEl.value = settings.script = defaults().script;
            save();
        }
    });

    // ---- about: view / save / download settings JSON (same pattern as URL Blender) ----
    const jsonEl = document.getElementById("settings-as-string-input");
    const jsonMessage = form.querySelector("[data-settings-json-message]");
    const saveJsonButton = form.querySelector("[data-save-settings]");
    const downloadJsonButton = form.querySelector("[data-download-settings]");

    // Returns normalised settings, or throws an Error explaining what is wrong.
    function parseSettings(text) {
        const data = JSON.parse(text);
        if (!data || typeof data !== "object" || Array.isArray(data)) {
            throw new Error("Settings must be a JSON object with \"template\" and \"environments\".");
        }
        if (typeof data.template !== "string") {
            throw new Error("\"template\" must be a string.");
        }
        const problem = templateProblem(data.template);
        if (problem && !problem.startsWith("Warning")) {
            throw new Error(`"template": ${problem}`);
        }
        if (!Array.isArray(data.environments)) {
            throw new Error("\"environments\" must be an array.");
        }
        const environments = data.environments.map((env, i) => {
            if (!env || typeof env !== "object") {
                throw new Error(`Environment ${i + 1} must be an object.`);
            }
            const matches = Array.isArray(env.matches) ? env.matches : [env.matches];
            return {
                matches: matches.filter((m) => typeof m === "string" && m.trim()).map((m) => m.trim()),
                label: String(env.label ?? ""),
                bgColor: String(env.bgColor ?? ""),
                textColor: String(env.textColor ?? "")
            };
        });
        if (data.script !== undefined && typeof data.script !== "string") {
            throw new Error("\"script\" must be a string.");
        }
        return { template: data.template, environments, script: data.script ?? defaults().script };
    }

    function setJsonState(message = "", invalid = false) {
        jsonMessage.textContent = message;
        jsonEl.setAttribute("aria-invalid", String(invalid));
        saveJsonButton.disabled = invalid || !jsonEl.value.trim();
        downloadJsonButton.disabled = invalid || !jsonEl.value.trim();
    }

    form.querySelector("[data-view-settings]").addEventListener("click", () => {
        jsonEl.value = JSON.stringify(settings, undefined, 4);
        setJsonState();
    });

    jsonEl.addEventListener("input", debounce(() => {
        try {
            parseSettings(jsonEl.value);
            setJsonState();
        } catch (e) {
            setJsonState(e.message, true);
        }
    }));

    saveJsonButton.addEventListener("click", async () => {
        try {
            settings = parseSettings(jsonEl.value);
        } catch (e) {
            setJsonState(e.message, true);
            return;
        }
        await save();
        templateEl.value = settings.template;
        scriptEl.value = settings.script;
        templateError.textContent = "";
        templateEl.setAttribute("aria-invalid", "false");
        renderRows();
        jsonEl.value = JSON.stringify(settings, undefined, 4);
        setJsonState("Thank you. Your settings have been updated.");
    });

    downloadJsonButton.addEventListener("click", () => {
        const filename = prompt("File name", `aem-env-favicon-settings-${Date.now()}.json`);
        if (!filename) {
            return;
        }
        const url = URL.createObjectURL(new Blob([jsonEl.value], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.append(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    });

    // ---- navigation (same pattern as URL Blender) ----
    function showSection(id) {
        const section = document.getElementById(id);
        if (!section) {
            return;
        }
        menu.querySelectorAll(".settings__navigation-link").forEach((a) =>
            a.setAttribute("aria-current", String(a.getAttribute("href") === `#${id}`))
        );
        form.querySelectorAll(".settings__section").forEach((s) =>
            s.setAttribute("aria-hidden", String(s !== section))
        );
    }
    document.addEventListener("click", (e) => {
        const link = e.target.closest(".settings__navigation-link, [data-section-link]");
        if (link) {
            e.preventDefault();
            showSection(link.getAttribute("href").slice(1));
            history.replaceState(null, "", link.getAttribute("href"));
        }
    });

    form.addEventListener("submit", (e) => e.preventDefault());

    // ---- init ----
    const manifest = chrome.runtime.getManifest();
    document.querySelectorAll("[data-manifest]").forEach((el) => {
        el.textContent = manifest[el.dataset.manifest] || "";
    });
    templateEl.value = settings.template;
    scriptEl.value = settings.script;
    renderRows();
    if (location.hash) {
        showSection(location.hash.slice(1));
    }
})();
