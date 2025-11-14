function parseM3U(content) {
    const lines = content.split("\n");
    const streams = [];
    let currentStream = null;
  
    lines.forEach(line => {
      line = line.trim();
      if (line.startsWith("#EXTINF")) {
        // Extraire les tags
        const tags = {};
        const tagRegex = /([a-zA-Z0-9-]+)="([^"]*)"/g;
        let match;
        while ((match = tagRegex.exec(line)) !== null) {
          tags[match[1]] = match[2];
        }
  
        // Nom du flux (après la virgule)
        const name = line.split(",").slice(1).join(",").trim();
  
        currentStream = {
          name,
          url: "",
          tags: {
            "tvg-id": tags["tvg-id"] || "",
            "tvg-name": tags["tvg-name"] || "",
            "tvg-logo": tags["tvg-logo"] || "",
            "tvg-rec": tags["tvg-rec"] || "",
            "group-title": tags["group-title"] || ""
          }
        };
      } else if (line && !line.startsWith("#") && currentStream) {
        currentStream.url = line;
        streams.push(currentStream);
        currentStream = null;
      }
    });
  
    return streams;
  }
  
  
// --- Utilitaires attendus ---
// Assure-toi d’avoir une fonction parseM3U(m3uText) qui renvoie un tableau d’objets:
// [{ name: "Nom", url: "http...", tags: { "group-title": "FR", ... } }, ...]
// Et un <video id="hlsPlayer_${tabId}" controls></video> présent dans l’Éditeur.

function displayStreams(streams, containerId, tabId, mode = "editor") {
  const container = document.getElementById(containerId);

  // Barre de recherche (IDs uniques par tabId+mode)
  container.innerHTML = `
    <div class="search-bar">
      <input type="text" id="searchInput_${tabId}_${mode}" placeholder="🔍 Rechercher..." class="search-input">
      <select id="searchColumn_${tabId}_${mode}" class="search-select">
        <option value="all">Toutes colonnes</option>
        <option value="name">Nom</option>
        <option value="url">URL</option>
        <option value="tags">Tags</option>
        <option value="tvg-id">tvg-id</option>
        <option value="tvg-name">tvg-name</option>
        <option value="tvg-logo">tvg-logo</option>
        <option value="group-title">group-title</option>
      </select>
      <button id="clearSearch_${tabId}_${mode}" class="search-btn">✖ Effacer</button>
      <span id="searchCount_${tabId}_${mode}" class="search-count">${streams.length} flux</span>
    </div>`;

  // --- Éditeur ---
  if (mode === "editor") {
    container.innerHTML += `
      <table class="m3u-table" id="streamTable_${tabId}_${mode}">
        <thead>
          <tr>
            <th>Actions</th>
            <th>Nom</th>
            <th>URL</th>
            <th>Tags</th>
          </tr>
        </thead>
        <tbody>
          ${streams.map((s, i) => `
            <tr>
              <td>
                <button class="play-icon" data-url="${s.url}" data-tab="${tabId}" title="Lire">▶️</button>
                <button class="stop-icon" data-tab="${tabId}" title="Stop">⏹️</button>
              </td>
              <td data-col="name"><input type="text" value="${s.name || ""}"></td>
              <td data-col="url"><input type="text" value="${s.url || ""}"></td>
              <td data-col="tags">
                <div class="tags-container" data-index="${i}">
                  ${Object.entries(s.tags || {}).map(([k,v]) => `
                    <div class="tag-row">
                      <input type="text" class="tag-key" value="${k}" placeholder="clé">
                      <input type="text" class="tag-value" value="${v}" placeholder="valeur">
                      <button class="remove-tag-btn">❌</button>
                    </div>
                  `).join("")}
                </div>
                <button class="confirm-tag-btn" data-index="${i}">➕ Ajouter un tag</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>`;

    // Lecture / Stop sur hlsPlayer_${tabId}
    // Lecture via proxy.php
    container.querySelectorAll(".play-icon").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const url = e.currentTarget.dataset.url;
        const row = e.currentTarget.closest("tr");
        const name = row.querySelector('[data-col="name"] input')?.value || "Inconnu";
    
        // Mettre à jour les infos affichées dans le cadre à droite
        document.getElementById(`streamName_${tabId}`).textContent = name;
        document.getElementById(`streamUrl_${tabId}`).textContent = url;
    
        // Cibler le lecteur fixe à droite
        const player = document.getElementById(`hlsPlayer_${tabId}`);
        if (player) {
          const proxiedUrl = `proxy.php?url=${encodeURIComponent(url)}`;    
          if (Hls.isSupported()) {
            const hls = new Hls();
            hls.loadSource(proxiedUrl);
            hls.attachMedia(player);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              player.play().catch(() => {});
            });
          } else if (player.canPlayType('application/vnd.apple.mpegurl')) {
            player.src = proxiedUrl;
            player.play().catch(() => {});
          } else {
            console.error("HLS non supporté par ce navigateur.");
          }
        }
      });
    });    
// Stop
/*
    container.querySelectorAll(".stop-icon").forEach(btn => {
      btn.addEventListener("click", () => {
        const player = document.getElementById(`hlsPlayer_${tabId}`);
        if (player) {
          player.pause();
          player.src = "";
          document.getElementById(`streamName_${tabId}`).textContent = "Sélectionnez un flux";
          document.getElementById(`streamUrl_${tabId}`).textContent = "Sélectionnez un flux";
        }
      });
    });*/
  }
  // --- Mixeur gauche (drag source) ---
  if (mode === "mixer") {
    const tagColumns = ["tvg-id","tvg-name","tvg-logo","group-title"];
    container.innerHTML += `
      <div class="m3u-table-container">
        <table class="m3u-table" id="streamTable_${tabId}_${mode}">
          <thead>
            <tr>
              <th>Masquer</th>
              <th>Nom</th>
              <th>URL</th>
              ${tagColumns.map(t=>`<th>${t}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${streams.map(s=>`
              <tr data-url="${s.url}" data-name="${s.name}" draggable="true" style="cursor: grab;">
                <td><input type="checkbox" class="hide-checkbox"></td>
                <td data-col="name">${s.name || ""}</td>
                <td data-col="url">${s.url || ""}</td>
                ${tagColumns.map(t=>`<td data-col="${t}">${(s.tags && s.tags[t]) || ""}</td>`).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    // Dragstart
    container.querySelectorAll(`#streamTable_${tabId}_${mode} tbody tr[draggable="true"]`).forEach(row => {
      row.addEventListener("dragstart", (ev) => {
        ev.dataTransfer.effectAllowed = "copyMove";
        const url = row.querySelector('[data-col="url"]')?.innerText || "";
        const name = row.querySelector('[data-col="name"]')?.innerText || "";
        const tags = {};
        row.querySelectorAll("[data-col]").forEach(cell => {
          const col = cell.getAttribute("data-col");
          if (col && !["name","url"].includes(col)) {
            const val = cell.innerText.trim();
            if (val) tags[col] = val;
          }
        });
        ev.dataTransfer.setData("url", url);
        ev.dataTransfer.setData("name", name);
        ev.dataTransfer.setData("tags", JSON.stringify(tags));
        ev.dataTransfer.setData("text/plain", JSON.stringify({ name, url, tags }));
      });
    });
  
  }
  // --- Mixeur droite (édition mixée + tags dynamiques) ---
  if (mode === "mix-editor") {
    container.innerHTML += `
      <table class="m3u-table" id="streamTable_${tabId}_${mode}">
        <thead>
          <tr>
            <th>Nom</th>
            <th>URL</th>
            <th>Tags</th>
          </tr>
        </thead>
        <tbody>
          ${streams.map((s, i) => `
            <tr>
              <td data-col="name"><input type="text" value="${s.name || ""}"></td>
              <td data-col="url"><input type="text" value="${s.url || ""}"></td>
              <td data-col="tags">
                <div class="tags-container" data-index="${i}">
                  ${Object.entries(s.tags || {}).map(([k,v]) => `
                    <div class="tag-row">
                      <input type="text" class="tag-key" value="${k}" placeholder="clé">
                      <input type="text" class="tag-value" value="${v}" placeholder="valeur">
                      <button class="remove-tag-btn">❌</button>
                    </div>
                  `).join("")}
                </div>
                <button class="confirm-tag-btn" data-index="${i}">➕ Ajouter un tag</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  // --- Recherche (isolée par table grâce aux IDs uniques) ---
  const searchInput = document.getElementById(`searchInput_${tabId}_${mode}`);
  const searchColumn = document.getElementById(`searchColumn_${tabId}_${mode}`);
  const clearSearch = document.getElementById(`clearSearch_${tabId}_${mode}`);
  const searchCount = document.getElementById(`searchCount_${tabId}_${mode}`);

  function applySearch() {
    const filter = searchInput.value.toLowerCase();
    const column = searchColumn.value;
    const rows = container.querySelectorAll(`#streamTable_${tabId}_${mode} tbody tr`);
    let visibleCount = 0;

    rows.forEach(row => {
      let text = "";
      if (column === "all") {
        text = row.innerText.toLowerCase() +
               Array.from(row.querySelectorAll("input")).map(inp => inp.value.toLowerCase()).join(" ");
      } else {
        const cell = row.querySelector(`[data-col="${column}"]`);
        if (cell) {
          const input = cell.querySelector("input");
          text = input ? input.value.toLowerCase() : cell.innerText.toLowerCase();
        }
      }
      if (text.includes(filter)) {
        row.style.display = "";
        visibleCount++;
      } else {
        row.style.display = "none";
      }
    });
    searchCount.textContent = `${visibleCount} flux trouvés`;
  }
  searchInput.addEventListener("keyup", applySearch);
  searchColumn.addEventListener("change", applySearch);
  clearSearch.addEventListener("click", () => { searchInput.value = ""; applySearch(); });
  // --- Tags dynamiques (ajouter/annuler) ---
  container.querySelectorAll(".confirm-tag-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const idx = e.currentTarget.dataset.index;
      const tagsContainer = container.querySelector(`.tags-container[data-index="${idx}"]`);
      const newTag = document.createElement("div");
      newTag.classList.add("tag-row");
      newTag.innerHTML = `
        <input type="text" class="tag-key" placeholder="clé">
        <input type="text" class="tag-value" placeholder="valeur">
        <button class="remove-tag-btn">❌</button>
      `;
      tagsContainer.appendChild(newTag);
      newTag.querySelector(".remove-tag-btn").addEventListener("click", () => {
        newTag.remove();
      });
    });
  });
  container.querySelectorAll(".remove-tag-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.currentTarget.closest(".tag-row").remove();
    });
  });
}
 
  // --- Événement du Mixeur (layout + handlers complets) ---
function attachMixer(tabId, dynamicContent, mixerBtn) {
  mixerBtn.addEventListener("click", () => {
    dynamicContent.innerHTML = `
      <div class="main-box">
        <h3>Mixeur M3U</h3>
        <div class="editor-layout">         
        <!-- Colonne gauche -->
          <div class="editor-left dynamic-box">
            <h4>Sélection des flux</h4>
            <button id="openMixerFileBtn_${tabId}" class="open-btn">📂 Ouvrir</button>
            <input type="file" id="mixerFileInput_${tabId}" accept=".m3u" style="display:none;">
            <div id="mixerTable_${tabId}"></div>
          </div>  
          <!-- Colonne droite -->
          <div class="editor-right dynamic-box">
            <h4>Playlist mixée</h4>
            <div class="btn-group">
              <button id="openMixFileBtn_${tabId}" class="open-btn">📂 Ouvrir</button>
              <button id="saveMixFileBtn_${tabId}" class="save-btn">💾 Enregistrer</button>
            </div>
            <input type="file" id="mixFileInput_${tabId}" accept=".m3u" style="display:none;">
            <div id="mixerOptions_${tabId}"></div>
          </div>
        </div>
      </div>`;  
    const openMixerFileBtn = document.getElementById(`openMixerFileBtn_${tabId}`);
    const mixerFileInput = document.getElementById(`mixerFileInput_${tabId}`);
    const openMixFileBtn = document.getElementById(`openMixFileBtn_${tabId}`);
    const mixFileInput = document.getElementById(`mixFileInput_${tabId}`);
    const saveMixFileBtn = document.getElementById(`saveMixFileBtn_${tabId}`);
    const mixOptions = document.getElementById(`mixerOptions_${tabId}`);
    let mixStreams = [];  
    // Ouvrir fichier à gauche
    openMixerFileBtn.addEventListener("click", () => mixerFileInput.click());
    mixerFileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        const streams = parseM3U(event.target.result);
        displayStreams(streams, `mixerTable_${tabId}`, tabId, "mixer");
      };
      reader.readAsText(file);
    });  
    // Ouvrir fichier à droite (playlist mixée)
    openMixFileBtn.addEventListener("click", () => mixFileInput.click());
    mixFileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        mixStreams = parseM3U(event.target.result);
        displayStreams(mixStreams, `mixerOptions_${tabId}`, tabId, "mix-editor");
      };
      reader.readAsText(file);
    });  
    // Drop dans la playlist mixée
    mixOptions.addEventListener("dragover", (e) => e.preventDefault());
    mixOptions.addEventListener("drop", (e) => {
      e.preventDefault();
      const url = e.dataTransfer.getData("url");
      const name = e.dataTransfer.getData("name");
      const tags = JSON.parse(e.dataTransfer.getData("tags") || "{}");
      if (url && name) {
        mixStreams.push({ name, url, tags });
        displayStreams(mixStreams, `mixerOptions_${tabId}`, tabId, "mix-editor");
      }
    });  
    // Export (lit les valeurs éditées + tags)
    saveMixFileBtn.addEventListener("click", () => {
      const rows = document.querySelectorAll(`#mixerOptions_${tabId} #streamTable_${tabId} tbody tr`);
      mixStreams = Array.from(rows).map(row => {
        const name = row.querySelector('[data-col="name"] input')?.value || "";
        const url = row.querySelector('[data-col="url"] input')?.value || "";
        const tags = {};
        row.querySelectorAll(".tag-row").forEach(tagRow => {
          const key = tagRow.querySelector(".tag-key")?.value.trim();
          const val = tagRow.querySelector(".tag-value")?.value.trim();
          if (key) tags[key] = val;
        });
        return { name, url, tags };
      });  
      let m3uContent = "#EXTM3U\n";
      mixStreams.forEach(s => {
        const tagLine = Object.entries(s.tags).map(([k,v]) => `${k}="${v}"`).join(" ");
        m3uContent += `#EXTINF:-1${tagLine ? " " + tagLine : ""},${s.name}\n${s.url}\n`;
      });  
      const blob = new Blob([m3uContent], { type: "audio/x-mpegurl" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "playlist_mix.m3u";
      a.click();
    });
  });
}
function collectStreams(containerId) {
  const container = document.getElementById(containerId);
  const rows = container.querySelectorAll("tbody tr");
  const streams = [];  
  rows.forEach((row, i) => {
    const nameInput = row.querySelector(`input[data-index="${i}"][data-field="name"]`);
    const urlInput = row.querySelector(`input[data-index="${i}"][data-field="url"]`);
    const tagInputs = row.querySelectorAll(`input[data-index="${i}"][data-tag]`);  
    const tags = {};
    tagInputs.forEach(input => {
      tags[input.dataset.tag] = input.value;
    });  
    streams.push({
      name: nameInput.value,
      url: urlInput.value,
      tags: tags
    });
  });  
  return streams;
}
function generateM3U(streams) {
    let m3u = "#EXTM3U\n";
    streams.forEach(s => {
      let tagLine = "";
      for (const [key, val] of Object.entries(s.tags)) {
        tagLine += `${key}="${val}" `;
      }
      m3u += `#EXTINF:-1 ${tagLine.trim()},${s.name}\n${s.url}\n`;
    });
    return m3u;
}
function saveM3U(containerId) {
    const streams = collectStreams(containerId);
    const m3uContent = generateM3U(streams);
  
    const blob = new Blob([m3uContent], { type: "text/plain" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "playlist.m3u";
    link.click();
}
function initMixSearch(tabId) {
    const searchInput = document.getElementById(`searchMixInput_${tabId}`);
    const searchColumn = document.getElementById(`searchMixColumn_${tabId}`);
    const clearSearch = document.getElementById(`clearMixSearch_${tabId}`);
    const searchCount = document.getElementById(`searchMixCount_${tabId}`);
    const table = document.querySelector(`#mixTable_${tabId} tbody`);
  
    function applySearch() {
      const filter = searchInput.value.toLowerCase();
      const column = searchColumn.value;
      const rows = table.querySelectorAll("tr");
  
      let visibleCount = 0;
      rows.forEach(row => {
        let text = "";
  
        if (column === "all") {
          text = row.innerText.toLowerCase() +
                 Array.from(row.querySelectorAll("input")).map(inp => inp.value.toLowerCase()).join(" ");
        } else {
          const cell = row.querySelector(`[data-col="${column}"]`);
          if (cell) {
            const input = cell.querySelector("input");
            text = input ? input.value.toLowerCase() : cell.innerText.toLowerCase();
          }
        }
  
        if (text.includes(filter)) {
          row.style.display = "";
          visibleCount++;
        } else {
          row.style.display = "none";
        }
      });
  
      searchCount.textContent = `${visibleCount} flux trouvés`;
    }
  
    searchInput.addEventListener("keyup", applySearch);
    searchColumn.addEventListener("change", applySearch);
    clearSearch.addEventListener("click", () => {
      searchInput.value = "";
      applySearch();
    });
  }
  