"use strict";

// A source checkout can keep the preservation originals in a separate folder.
// Both editions contain the reading tiles, album leaves and 3D image packs.
const MUSEUM_LIBRARY_PROFILE = "auto";
window.MuseumLibrary = (() => {
  const isOriginal = path => typeof path==="string" && path.startsWith("馆藏图档/原始档/");
  let available;
  function originals() {
    if (!available) {
      const profile=document.documentElement.dataset.originals || MUSEUM_LIBRARY_PROFILE;
      if (profile!=="auto") available=Promise.resolve(profile==="present");
      else available=new Promise(resolve=>{
        // This small source plate is included in every complete original library.
        const probe=new Image();
        probe.onload=()=>resolve(true); probe.onerror=()=>resolve(false);
        probe.src="馆藏图档/原始档/何绍基《以俟知奥》_li-he-shao-ji_01.jpg";
      });
    }
    return available;
  }
  return {isOriginal,originals};
})();
