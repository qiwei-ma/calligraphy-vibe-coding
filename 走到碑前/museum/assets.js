/* Classic scripts work on file:// in Chrome. Each pack registers exactly one image. */
(() => {
  "use strict";
  const index = window.MuseumAssetIndex;
  const descriptors = new Map();
  for (const [key, meta] of Object.entries(index)) {
    descriptors.set(key, [meta.w, meta.h]);
    if (meta.preview) descriptors.set(key + "-preview", meta.preview);
    meta.tiles?.forEach((tile, i) => descriptors.set(key + "-detail-" + i, tile.slice(2)));
  }

  const payloads = new Map();
  const jobs = new Map();
  const waiting = [];
  const surfaces = new Map();
  const failures = new Set();
  const sourceBudget = 10 * 1024 * 1024;
  let sourceBytes = 0, running = 0, transferred = 0;
  let retryButton;

  function savePayload(key, data) {
    payloads.set(key, data);
    sourceBytes += data.length;
    while (sourceBytes > sourceBudget && payloads.size > 1) {
      const oldest = payloads.keys().next().value;
      sourceBytes -= payloads.get(oldest).length;
      payloads.delete(oldest);
    }
  }

  function showFailure(key) {
    failures.add(key);
    if (!retryButton) {
      retryButton = document.createElement("button");
      retryButton.type = "button";
      retryButton.id = "museum-image-retry";
      retryButton.textContent = "部分影像未载入 · 重试";
      retryButton.addEventListener("click", () => {
        failures.clear();
        retryButton.hidden = true;
        window.dispatchEvent(new Event("museum-retry-images"));
      });
      document.body.append(retryButton);
    }
    retryButton.hidden = false;
  }

  function pump() {
    while (running < 4 && waiting.length) {
      const job = waiting.shift();
      running++;
      const script = document.createElement("script");
      script.src = "museum/assets/" + encodeURIComponent(job.key) + ".js";
      const finish = () => {
        script.remove();
        jobs.delete(job.key);
        running--;
        if (job.data) {
          transferred++;
          savePayload(job.key, job.data);
          job.resolve(job.data);
        } else {
          showFailure(job.key);
          job.reject(new Error("无法读取离线图包 " + job.key));
        }
        pump();
      };
      script.onload = script.onerror = finish;
      document.head.append(script);
    }
  }

  function url(key) {
    if (!descriptors.has(key)) return Promise.reject(new Error("无此影像 " + key));
    if (payloads.has(key)) {
      const value = payloads.get(key);
      payloads.delete(key);
      payloads.set(key, value);
      return Promise.resolve(value);
    }
    if (failures.has(key)) return Promise.reject(new Error("影像读取失败 " + key));
    if (jobs.has(key)) return jobs.get(key).promise;
    const job = {key};
    job.promise = new Promise((resolve, reject) => Object.assign(job, {resolve, reject}));
    jobs.set(key, job);
    waiting.push(job);
    pump();
    return job.promise;
  }

  function prefetch(keys) {
    return Promise.allSettled([...new Set(keys)].filter(key => index[key]).map(key =>
      url(index[key].preview ? key + "-preview" : key)));
  }

  function createMaterialCache(gl, hooks) {
    const maximum = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const gpuBudget = 96 * 1024 * 1024;
    const resident = new Map(), loading = new Set(), measuredBytes = new Map(), deferred = new Set();
    let wanted = new Set(), candidates = new Map(), gpuBytes = 0, frame = 0;
    let stoneReady = false, frameRequest = 0, disposed = false;
    const placeholder = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, placeholder);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([110,103,85,255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    function redraw() {
      if (disposed || frameRequest) return;
      frameRequest = requestAnimationFrame(() => { frameRequest = 0; hooks.redraw(); });
    }
    window.addEventListener("museum-retry-images", redraw);

    function remove(key, entry) {
      gl.deleteTexture(entry.texture);
      gpuBytes -= entry.bytes;
      resident.delete(key);
    }

    function makeRoom(bytes) {
      if (gpuBytes + bytes <= gpuBudget) return true;
      // Off-view textures and the least recently used rooms yield to the current view.
      const entries = [...resident.entries()].sort((a,b) => a[1].used - b[1].used);
      for (const [key, entry] of entries) {
        if (wanted.has(key)) continue;
        remove(key, entry);
        if (gpuBytes + bytes <= gpuBudget) return true;
      }
      return false;
    }

    function install(key, original) {
      let source = original;
      const edge = Math.max(source.width, source.height);
      if (edge > maximum) {
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(source.width * maximum / edge));
        canvas.height = Math.max(1, Math.round(source.height * maximum / edge));
        canvas.getContext("2d").drawImage(source,0,0,canvas.width,canvas.height);
        source = canvas;
      }
      const pow2 = n => (n & (n-1)) === 0;
      const mips = pow2(source.width) && pow2(source.height);
      const bytes = Math.ceil(source.width * source.height * 4 * (mips ? 4/3 : 1));
      measuredBytes.set(key,bytes);
      if (!makeRoom(bytes)) { deferred.add(key); return; }
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      if (mips) gl.generateMipmap(gl.TEXTURE_2D);
      resident.set(key,{key,texture,bytes,used:frame});
      gpuBytes += bytes;
      if (key === "cliff" && !stoneReady) {
        hooks.stone(original);
        stoneReady = true;
      }
    }

    function request(key) {
      const entry = resident.get(key);
      if (entry) { entry.used = frame; return; }
      if (loading.has(key) || failures.has(key) || deferred.has(key)) return;
      if (surfaces.has(key)) {
        const source = surfaces.get(key);
        install(key, typeof source === "function" ? source() : source);
        return;
      }
      loading.add(key);
      url(key).then(data => new Promise((resolve, reject) => {
        if (disposed || !wanted.has(key)) { resolve(null); return; }
        const photo = new Image();
        photo.onload = () => resolve(photo);
        photo.onerror = reject;
        photo.src = data;
      })).then(photo => {
        if (!disposed && photo && wanted.has(key)) install(key,photo);
      }).catch(() => { if (!disposed) showFailure(key); }).finally(() => {
        loading.delete(key);
        redraw();
      });
    }

    function begin(opaque, translucent, eyeX, eyeZ, warmPreviews) {
      frame++;
      const lastWanted = wanted;
      wanted = new Set();
      candidates = new Map();
      const closeTiles = new Map();
      const distances = new Map();
      function assess(face) {
        const key = face.image;
        if (!key || (!index[key] && !surfaces.has(key))) return;
        const mount = face.handscroll === "paper" && face.mount;
        let distance = Math.hypot(eyeX-face.center[0],eyeZ-face.center[2]);
        if(Number.isInteger(face.rollTile) && distance<2.5) {
          const tileKey=key+"-detail-"+face.rollTile;
          candidates.set(face,{tile:index[key].tiles[face.rollTile],key:tileKey});
          closeTiles.set(tileKey,Math.min(distance,closeTiles.get(tileKey) ?? Infinity));
        }
        if (mount) {
          distance = Math.hypot(Math.max(0, Math.abs(eyeX-mount.x)-mount.length/2), eyeZ-mount.z);
          const tiles = index[key]?.tiles;
          if (tiles && distance < 1.5) {
            const u = Math.max(0, Math.min(1,0.5+(eyeX-mount.x)/mount.length));
            const i = tiles.findIndex(tile => u <= tile[1]);
            const tileKey = key+"-detail-"+i;
            closeTiles.set(tileKey,Math.min(distance,closeTiles.get(tileKey) ?? Infinity));
            candidates.set(face,{tile:tiles[i],key:tileKey});
          }
        }
        const previous = distances.get(key);
        if (previous === undefined || previous > distance) distances.set(key,distance);
      }
      opaque.forEach(assess);
      translucent.forEach(assess);
      const ordered = [...distances].sort((a,b) => a[1]-b[1]);
      let estimated = 0;
      const estimate = key => {
        if (measuredBytes.has(key)) return measuredBytes.get(key);
        const pixels = descriptors.get(key);
        if (pixels) {
          const [w,h] = pixels;
          const scale = Math.min(1,maximum/Math.max(w,h));
          const mip = (w & (w-1)) === 0 && (h & (h-1)) === 0;
          return Math.ceil(w*h*scale*scale*4*(mip ? 4/3 : 1));
        }
        return key.startsWith("label-") || key.startsWith("room-sign-work-") ? 400000 : 1500000;
      };
      function reserve(key) {
        if(wanted.has(key))return true;
        const cost = estimate(key);
        if (estimated + cost > gpuBudget * .96) return false;
        estimated += cost;
        wanted.add(key);
        return true;
      }
      // Reserve the section under the reader's eyes, room surfaces and nearby previews
      // before promoting any individual work to full resolution.
      for(const [key] of [...closeTiles].sort((a,b)=>a[1]-b[1])) {
        if(estimated+estimate(key)>gpuBudget*.42)break;
        reserve(key);
      }
      const upgrades = [];
      for (const [key,distance] of ordered) {
        const meta = index[key];
        if (!meta) {
          const isCaption = key.startsWith("label-") || key.startsWith("room-sign-work-");
          if ((!isCaption || distance < 9) && (!key.startsWith("room-sign-") || distance < 25)) reserve(key);
        } else if (distance <= 17) {
          const base = meta.preview ? key+"-preview" : key;
          if (reserve(base) && meta.preview && distance < 4.2) upgrades.push(key);
        }
      }
      for (const key of upgrades) {
        if (reserve(key) && resident.has(key)) {
          const preview = key+"-preview";
          wanted.delete(preview);
          estimated -= estimate(preview);
        }
      }
      // Reserve nearby offscreen previews after the visible works and detail tiles.
      for(const key of warmPreviews) reserve(key);
      if (lastWanted.size !== wanted.size || [...wanted].some(key => !lastWanted.has(key))) deferred.clear();
      for (const key of wanted) request(key);
      // Keep only a small warm set while moving between adjacent rooms.
      for (const [key,entry] of resident) {
        if (!wanted.has(key) && frame - entry.used > 90) remove(key,entry);
      }
    }

    function forFace(face) {
      const key = face.image;
      if (!key) return null;
      const tile = candidates.get(face);
      const preview = key+"-preview";
      const main = (wanted.has(key) && resident.get(key)) || resident.get(preview) || resident.get(key);
      return {main:main?.texture, key:main?.key, detail:tile && resident.get(tile.key)?.texture, uv:tile?.tile};
    }

    function stats(imageKey) {
      let resolution;
      if (imageKey) {
        resolution = resident.has(imageKey) ? "full" : resident.has(imageKey+"-preview") ? "preview" : "absent";
      }
      return {resolution, textures:resident.size, gpuBytes, gpuBudget, loading:loading.size, packsLoaded:transferred, sourceBytes,
        deferred:deferred.size, detailTiles:[...resident.keys()].filter(key => key.includes("-detail-"))};
    }
    window.MuseumAssets.stats = stats;
    function dispose() {
      disposed=true;
      window.removeEventListener("museum-retry-images",redraw);
      cancelAnimationFrame(frameRequest);
      if (!gl.isContextLost()) {
        for(const entry of resident.values()) gl.deleteTexture(entry.texture);
        gl.deleteTexture(placeholder);
      }
      resident.clear();wanted.clear();gpuBytes=0;
    }
    return {begin,forFace,placeholder,dispose};
  }

  window.MuseumAssets = {
    accept(key, data) { const job = jobs.get(key); if (job) job.data = data; },
    registerSurface(key, source) { surfaces.set(key,source); },
    url, prefetch, createMaterialCache,
    setImage(element, key, stillCurrent = () => true) {
      return url(key).then(data => { if (stillCurrent()) element.src = data; }).catch(() => {});
    }
  };
})();
