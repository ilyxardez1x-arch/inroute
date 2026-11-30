(() => {
  const message = document.getElementById("update-message");
  const link = document.getElementById("update-link");
  const extensionApi = globalThis.browser || globalThis.chrome;
  const currentVersion = extensionApi.runtime.getManifest().version;
  const releaseUrl = "https://github.com/ilyxardez1x-arch/inroute/releases/latest";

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

  async function checkForUpdates() {
    try {
      const release = await extensionApi.runtime.sendMessage({
        type: "INROUTE_CHECK_UPDATE"
      });

      if (!release || release.error) {
        throw new Error("Сервис обновлений не вернул данные");
      }

      if (!release.tagName) {
        message.textContent = "Публичных релизов на GitHub пока нет.";
        link.href = releaseUrl;
        link.style.display = "inline";
        return;
      }

      const updateAvailable = isNewer(release.tagName, currentVersion);
      if (updateAvailable === null) {
        message.textContent = "Не удалось распознать версию GitHub-релиза.";
        link.href = releaseUrl;
        link.style.display = "inline";
        return;
      }

      if (updateAvailable) {
        message.textContent =
          `Доступно обновление ${release.tagName} (установлена ${currentVersion}). ` +
          "Скачайте ZIP и установите его вручную.";
        link.href = release.downloadUrl || releaseUrl;
        link.textContent = release.downloadUrl
          ? `Скачать ZIP ${release.tagName}`
          : "Открыть GitHub-релиз";
        link.style.display = "inline";
        return;
      }

      message.textContent = `Установлена последняя версия (${currentVersion}).`;
    } catch (error) {
      message.textContent = "Не удалось проверить обновления. Проверьте подключение к GitHub.";
      link.href = releaseUrl;
      link.style.display = "inline";
      console.error("InRoute update check failed:", error);
    }
  }

  checkForUpdates();
})();
