"use strict";

window.archiveProgress = (() => {
  const storageKey = "hanshi-archive-v1";
  let session = {};
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (saved && typeof saved === "object" && !Array.isArray(saved)) session = saved;
    } catch {}
  }

  return {
    get(id) {
      load();
      return session[id] || {};
    },
    set(id, entry) {
      load();
      session[id] = entry;
      try { localStorage.setItem(storageKey, JSON.stringify(session)); } catch {}
    },
  };
})();
