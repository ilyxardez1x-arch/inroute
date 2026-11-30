importScripts("background.js");

(() => {
  const extensionApi = globalThis.browser || globalThis.chrome;
  const cacheKey = "inrouteLatestRelease";
  const cacheDuration = 6 * 60 * 60 * 1000;
  const releaseUrl = "https://api.github.com/repos/ilyxardez1x-arch/inroute/releases/latest";
  const assetUrlPrefix = "https://github.com/ilyxardez1x-arch/inroute/releases/download/";

  async function fetchLatestRelease() {
    const stored = await extensionApi.storage.local.get(cacheKey);
    const cached = stored[cacheKey];
    if (
      cached &&
      typeof cached.checkedAt === "number" &&
      Date.now() - cached.checkedAt >= 0 &&
      Date.now() - cached.checkedAt < cacheDuration
    ) {
      return cached;
    }

    const response = await fetch(releaseUrl, {
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-store"
    });

    if (response.status === 404) {
      const noRelease = { checkedAt: Date.now(), tagName: null, downloadUrl: null };
      await extensionApi.storage.local.set({ [cacheKey]: noRelease });
      return noRelease;
    }

    if (!response.ok) {
      throw new Error(`GitHub API вернул HTTP ${response.status}`);
    }

    const release = await response.json();
    if (typeof release.tag_name !== "string") {
      throw new Error("В ответе GitHub отсутствует версия релиза");
    }

    const version = /^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name);
    const expectedAssetName = version ? `inroute-${version[1]}.zip` : "";
    const asset = Array.isArray(release.assets)
      ? release.assets.find((item) => item.name === expectedAssetName)
      : null;
    const downloadUrl =
      asset &&
      typeof asset.browser_download_url === "string" &&
      asset.browser_download_url.startsWith(assetUrlPrefix)
        ? asset.browser_download_url
        : null;

    const latestRelease = {
      checkedAt: Date.now(),
      tagName: release.tag_name,
      downloadUrl
    };
    await extensionApi.storage.local.set({ [cacheKey]: latestRelease });
    return latestRelease;
  }

  extensionApi.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.type !== "INROUTE_CHECK_UPDATE") {
      return false;
    }

    fetchLatestRelease().then(
      (release) => sendResponse(release),
      (error) => {
        console.error("InRoute update check failed:", error);
        sendResponse({ error: "UPDATE_CHECK_FAILED" });
      }
    );
    return true;
  });
})();
