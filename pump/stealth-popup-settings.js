(() => {
  const extensionApi = globalThis.browser || globalThis.chrome;
  const storage = extensionApi?.storage?.local;
  const opacityInput = document.getElementById("stealthMarkerOpacity");
  const opacityValue = document.getElementById("stealthMarkerOpacityValue");
  const positionSelect = document.getElementById("stealthMarkerPosition");
  const status = document.getElementById("stealthMarkerSettingsStatus");

  if (!storage || !opacityInput || !opacityValue || !positionSelect || !status) {
    console.error("InRoute stealth marker settings could not be initialized.");
    return;
  }

  const defaultOpacity = 100;
  const defaultPosition = "bottom-left";
  const positions = new Set([
    "bottom-left",
    "bottom-right",
    "top-right",
    "top-left",
    "random"
  ]);

  function showError(error) {
    status.textContent = "Не удалось загрузить или сохранить настройки точки.";
    status.hidden = false;
    console.error("InRoute stealth marker settings failed:", error);
  }

  function clearError() {
    status.textContent = "";
    status.hidden = true;
  }

  function readSettings() {
    if (globalThis.browser) {
      return storage.get({
        stealthMarkerOpacity: defaultOpacity,
        stealthMarkerPosition: defaultPosition
      });
    }

    return new Promise((resolve, reject) => {
      storage.get({
        stealthMarkerOpacity: defaultOpacity,
        stealthMarkerPosition: defaultPosition
      }, (result) => {
        const error = extensionApi.runtime.lastError;
        if (error) {
          reject(new Error(error.message));
        } else {
          resolve(result);
        }
      });
    });
  }

  function writeSetting(key, value) {
    const update = { [key]: value };
    if (globalThis.browser) {
      return storage.set(update);
    }

    return new Promise((resolve, reject) => {
      storage.set(update, () => {
        const error = extensionApi.runtime.lastError;
        if (error) {
          reject(new Error(error.message));
        } else {
          resolve();
        }
      });
    });
  }

  async function saveSetting(key, value) {
    try {
      await writeSetting(key, value);
      clearError();
    } catch (error) {
      showError(error);
    }
  }

  function updateOpacityValue() {
    opacityValue.textContent = `${opacityInput.value}%`;
  }

  opacityInput.addEventListener("input", updateOpacityValue);
  opacityInput.addEventListener("change", () => {
    const opacity = Number(opacityInput.value);
    if (Number.isFinite(opacity) && opacity >= 0 && opacity <= 100) {
      void saveSetting("stealthMarkerOpacity", opacity);
    }
  });

  positionSelect.addEventListener("change", () => {
    if (positions.has(positionSelect.value)) {
      void saveSetting("stealthMarkerPosition", positionSelect.value);
    }
  });

  readSettings().then((settings) => {
    const opacity = Number(settings.stealthMarkerOpacity);
    opacityInput.value = String(
      Number.isFinite(opacity) && opacity >= 0 && opacity <= 100
        ? opacity
        : defaultOpacity
    );
    opacityInput.dispatchEvent(new Event("input"));
    positionSelect.value = positions.has(settings.stealthMarkerPosition)
      ? settings.stealthMarkerPosition
      : defaultPosition;
  }).catch(showError);
})();
