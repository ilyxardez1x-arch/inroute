(() => {
  const extensionApi = globalThis.browser || globalThis.chrome;

  function parseVersion(version) {
    const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version);
    return match ? match.slice(1).map(Number) : null;
  }

  function isNewer(latest, current) {
    const latestParts = parseVersion(latest);
    const currentParts = parseVersion(current);

    if (!latestParts || !currentParts) {
      return null;
    }

    for (let index = 0; index < latestParts.length; index += 1) {
      if (latestParts[index] !== currentParts[index]) {
        return latestParts[index] > currentParts[index];
      }
    }

    return false;
  }

  async function showUpdateNotice() {
    try {
      const release = await extensionApi.runtime.sendMessage({
        type: "INROUTE_CHECK_UPDATE"
      });
      if (!release || release.error || !release.tagName) {
        return;
      }

      const currentVersion = extensionApi.runtime.getManifest().version;
      if (isNewer(release.tagName, currentVersion) !== true) {
        return;
      }

      if (document.getElementById("inroute-update-notice")) {
        return;
      }

      const host = document.createElement("div");
      host.id = "inroute-update-notice";
      const shadow = host.attachShadow({ mode: "closed" });
      const style = document.createElement("style");
      style.textContent = `
        :host {
          position: fixed;
          z-index: 2147483647;
          left: 50%;
          bottom: max(12px, env(safe-area-inset-bottom));
          transform: translateX(-50%);
          max-width: calc(100vw - 24px);
          font: 14px/1.45 Arial, sans-serif;
          color: #fff;
        }
        .notice {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          border: 1px solid rgba(255, 255, 255, .18);
          border-radius: 12px;
          background: #172033;
          box-shadow: 0 8px 30px rgba(0, 0, 0, .35);
        }
        .text { flex: 1; }
        button {
          border: 0;
          padding: 2px 6px;
          color: #fff;
          background: transparent;
          font: inherit;
          font-size: 20px;
          cursor: pointer;
        }
      `;
      const notice = document.createElement("div");
      notice.className = "notice";
      notice.setAttribute("role", "status");
      notice.setAttribute("aria-live", "polite");
      const text = document.createElement("span");
      text.className = "text";
      text.textContent =
        `Вышла новая версия InRoute ${release.tagName}. ` +
        "Обновить можно в меню расширения.";
      const closeButton = document.createElement("button");
      closeButton.type = "button";
      closeButton.setAttribute("aria-label", "Закрыть уведомление");
      closeButton.textContent = "×";
      closeButton.addEventListener("click", () => host.remove());
      notice.append(text, closeButton);
      shadow.append(style, notice);
      document.documentElement.appendChild(host);
    } catch (error) {
      console.error("InRoute page update notice failed:", error);
    }
  }

  showUpdateNotice();
})();
