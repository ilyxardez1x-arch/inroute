(() => {
  const extensionApi = globalThis.browser || globalThis.chrome;
  const storage = extensionApi?.storage?.local;

  if (!storage) {
    console.error("InRoute stealth marker settings storage is unavailable.");
    return;
  }

  const defaultSettings = {
    stealthMarkerOpacity: 100,
    stealthMarkerPosition: "bottom-left"
  };
  const positions = ["bottom-left", "bottom-right", "top-right", "top-left"];
  const positionClasses = positions.map((position) =>
    `inroute-stealth-marker-position-${position}`
  );
  let settings = { ...defaultSettings };
  let randomPositions = new WeakMap();

  function normalizeOpacity(value) {
    const opacity = Number(value);
    return Number.isFinite(opacity) && opacity >= 0 && opacity <= 100
      ? opacity
      : defaultSettings.stealthMarkerOpacity;
  }

  function normalizePosition(value) {
    return value === "random" || positions.includes(value)
      ? value
      : defaultSettings.stealthMarkerPosition;
  }

  function ensureStyles() {
    if (document.getElementById("inroute-stealth-marker-settings-style")) {
      return;
    }

    const style = document.createElement("style");
    style.id = "inroute-stealth-marker-settings-style";
    style.textContent = `
      .inroute-match-dot {
        filter: opacity(var(--inroute-marker-opacity, 1)) !important;
      }
      .inroute-match-dot.${positionClasses[0]} {
        position: absolute !important;
        top: auto !important;
        right: auto !important;
        bottom: 4px !important;
        left: 4px !important;
        transform: none !important;
      }
      .inroute-match-dot.${positionClasses[1]} {
        position: absolute !important;
        top: auto !important;
        right: 4px !important;
        bottom: 4px !important;
        left: auto !important;
        transform: none !important;
      }
      .inroute-match-dot.${positionClasses[2]} {
        position: absolute !important;
        top: 4px !important;
        right: 4px !important;
        bottom: auto !important;
        left: auto !important;
        transform: none !important;
      }
      .inroute-match-dot.${positionClasses[3]} {
        position: absolute !important;
        top: 4px !important;
        right: auto !important;
        bottom: auto !important;
        left: 4px !important;
        transform: none !important;
      }
    `;
    document.documentElement.appendChild(style);
  }

  function choosePosition(dot) {
    if (settings.stealthMarkerPosition !== "random") {
      return settings.stealthMarkerPosition;
    }

    if (!randomPositions.has(dot)) {
      const index = Math.floor(Math.random() * positions.length);
      randomPositions.set(dot, positions[index]);
    }
    return randomPositions.get(dot);
  }

  function applyToDot(dot) {
    const position = choosePosition(dot);
    dot.classList.remove(...positionClasses);
    dot.classList.add(`inroute-stealth-marker-position-${position}`);
    dot.style.setProperty(
      "--inroute-marker-opacity",
      String(settings.stealthMarkerOpacity / 100)
    );
  }

  function applyToTree(root) {
    if (root instanceof Element && root.matches(".inroute-match-dot")) {
      applyToDot(root);
    }
    if (typeof root.querySelectorAll === "function") {
      root.querySelectorAll(".inroute-match-dot").forEach(applyToDot);
    }
  }

  function applySettings() {
    ensureStyles();
    applyToTree(document.documentElement);
  }

  function readSettings() {
    if (globalThis.browser) {
      return storage.get(defaultSettings);
    }

    return new Promise((resolve, reject) => {
      storage.get(defaultSettings, (result) => {
        const error = extensionApi.runtime.lastError;
        if (error) {
          reject(new Error(error.message));
        } else {
          resolve(result);
        }
      });
    });
  }

  function onStorageChanged(changes, areaName) {
    if (areaName !== "local") {
      return;
    }

    let positionChanged = false;
    if (changes.stealthMarkerOpacity) {
      settings.stealthMarkerOpacity = normalizeOpacity(
        changes.stealthMarkerOpacity.newValue
      );
    }
    if (changes.stealthMarkerPosition) {
      settings.stealthMarkerPosition = normalizePosition(
        changes.stealthMarkerPosition.newValue
      );
      positionChanged = true;
    }

    if (positionChanged) {
      randomPositions = new WeakMap();
    }
    applySettings();
  }

  extensionApi.storage.onChanged.addListener(onStorageChanged);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach(applyToTree);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  readSettings().then((savedSettings) => {
    settings = {
      stealthMarkerOpacity: normalizeOpacity(savedSettings.stealthMarkerOpacity),
      stealthMarkerPosition: normalizePosition(savedSettings.stealthMarkerPosition)
    };
    applySettings();
  }).catch((error) => {
    console.error("InRoute stealth marker settings could not be loaded:", error);
    applySettings();
  });
})();
