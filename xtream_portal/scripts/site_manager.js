// --- Gestion des onglets ---
function openTab(tabId) {
  // cacher tous les onglets
  document.querySelectorAll(".tab-content").forEach(tab => {
    tab.style.display = "none";
  });

  // désactiver tous les boutons
  document.querySelectorAll(".tab-button").forEach(btn => {
    btn.classList.remove("active");
  });

  // afficher l’onglet demandé
  const tab = document.getElementById(tabId);
  if (tab) {
    tab.style.display = "block";
  }

  // activer le bouton correspondant
  const btn = document.querySelector(`.tab-button[data-tab="${tabId}"]`);
  if (btn) {
    btn.classList.add("active");
  }
}
// --- Thèmes ---

function toggleTheme() {
  let link = document.getElementById("themeStylesheet");
  const toggleBtn = document.getElementById("themeToggleBtn");
  if (!link) {
    link = document.createElement("link");
    link.rel = "stylesheet";
    link.id = "themeStylesheet";
    document.head.appendChild(link);
  }

  if (link.getAttribute("href") === "assets/xtream-style-dark.min.css") {
    link.setAttribute("href", "assets/xtream-style.min.css");
    if (toggleBtn) toggleBtn.textContent = "Mode clair";
    localStorage.setItem("theme", "light"); // ✅ mémorise le thème clair
  } else {
    link.setAttribute("href", "assets/xtream-style-dark.min.css");
    if (toggleBtn) toggleBtn.textContent = "Mode sombre";
    localStorage.setItem("theme", "dark"); // ✅ mémorise le thème sombre
  }
}

// --- Gestion des Tabs dynamiques ---
let dynamicTabCount = 0;
function createDynamicTab() {
  dynamicTabCount++;
  const tabId = "dynamicTab" + dynamicTabCount;
  const tabTitle = "Onglet " + dynamicTabCount;
  if (document.getElementById(tabId)) {
    openTab(tabId);
    return;
  }

  // Bouton d'onglet
  const tabBar = document.getElementById("tabBar");
  const newButton = document.createElement("button");
  newButton.className = "tab-button";
  newButton.dataset.tab = tabId;
  newButton.textContent = tabTitle;
  newButton.onclick = () => openTab(tabId);

  const addBtn = document.getElementById("addTabBtn");
  tabBar.insertBefore(newButton, addBtn);

  // Contenu de l'onglet
  const tabContainer = document.getElementById("tabContainer");
  const newContent = document.createElement("div");
  newContent.id = tabId;
  newContent.className = "tab-content";
  newContent.style.display = "none";

  // HTML interne de l'onglet
  newContent.innerHTML = `
    <h2>${tabTitle}</h2>
    <div class="main-box">
      <div class="btn-group">
        <button id="editorBtn_${tabId}" class="open-btn">📝 Éditeur M3U</button>
        <button id="mixerBtn_${tabId}" class="open-btn">🎛️ Mixeur M3U</button>
      </div>
      <div id="dynamicContent_${tabId}" class="output-box">
        Choisis une option ci-dessus...
      </div>
    </div>
  `;
  tabContainer.appendChild(newContent);

  // Gestion des boutons
  const editorBtn = newContent.querySelector(`#editorBtn_${tabId}`);
  const mixerBtn = newContent.querySelector(`#mixerBtn_${tabId}`);
  const dynamicContent = newContent.querySelector(`#dynamicContent_${tabId}`);

  editorBtn.addEventListener("click", () => {
    dynamicContent.innerHTML = `
      <div class="main-box">
        <h3>Éditeur M3U</h3>
        <div class="editor-layout">
          
          <!-- Colonne gauche : tableau -->
          <div class="editor-left dynamic-box">
            <h4>Tableau des flux</h4>
            <div class="btn-group">
              <button id="openFileBtn_${tabId}" class="open-btn">📂 Ouvrir un fichier M3U</button>
              <button id="saveFileBtn_${tabId}" class="save-btn">💾 Sauvegarder</button>
            </div>
            <input type="file" id="fileInput_${tabId}" accept=".m3u" style="display:none;">
            <div id="tableContainer_${tabId}"></div>
          </div>
  
          <!-- Colonne droite : lecteur -->
          <div class="editor-right dynamic-box">
            <h4>Lecteur HLS</h4>
            <video id="hlsPlayer_${tabId}" controls autoplay width="100%" height="300"></video>                       
            <div class="btn-group">
              <button id="stopBtn_${tabId}" class="stop-btn">⏹️ Stop</button>
              <button id="reloadBtn_${tabId}" class="reload-btn">🔄 Relancer</button>
            </div>
            <div id="currentInfo_${tabId}" class="current-info"></div>
          </div>
        </div>
      </div>
    `;
  
    const openBtn = document.getElementById(`openFileBtn_${tabId}`);
    const saveBtn = document.getElementById(`saveFileBtn_${tabId}`);
    const fileInput = document.getElementById(`fileInput_${tabId}`);
    const video = document.getElementById(`hlsPlayer_${tabId}`);
    const tableContainer = document.getElementById(`tableContainer_${tabId}`);
    const stopBtn = document.getElementById(`stopBtn_${tabId}`);
    const reloadBtn = document.getElementById(`reloadBtn_${tabId}`);
    const currentInfo = document.getElementById(`currentInfo_${tabId}`);
  
    // Bouton ouvrir
    openBtn.addEventListener("click", () => fileInput.click());
  
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
  
      addToHistory(file.name); // Historique
      const reader = new FileReader();
      reader.onload = (event) => {
        const streams = parseM3U(event.target.result);
  
        // Sauvegarde auto
        saveAuto(tabId, streams);
  
        // Affichage dynamique avec recherche
        displayStreams(streams, `tableContainer_${tabId}`, tabId, "editor");
  
        // Validation des flux
        streams.forEach(async (s, i) => {
          const ok = await validateStream(s.url);
          const row = document.querySelector(`#streamTable_${tabId} tbody tr:nth-child(${i+1})`);
          if (row) row.style.borderLeft = ok ? "4px solid green" : "4px solid red";
        });
      };
      reader.readAsText(file);
    });
  
    // Bouton sauvegarder
    saveBtn.addEventListener("click", () => {
      saveM3U(`tableContainer_${tabId}`);
    });
  
    // Bouton stop
    stopBtn.addEventListener("click", () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      currentInfo.innerHTML = "";
    });
  
    // Bouton relancer
    reloadBtn.addEventListener("click", () => {
      if (video.src) {
        const currentSrc = video.src;
        video.pause();
        video.src = currentSrc;
        video.load();
        video.play();
      }
    });
  });
  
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
      </div>
    `;
  
    const openMixerFileBtn = document.getElementById(`openMixerFileBtn_${tabId}`);
    const mixerFileInput = document.getElementById(`mixerFileInput_${tabId}`);
    const openMixFileBtn = document.getElementById(`openMixFileBtn_${tabId}`);
    const mixFileInput = document.getElementById(`mixFileInput_${tabId}`);
    const saveMixFileBtn = document.getElementById(`saveMixFileBtn_${tabId}`);
    const mixOptions = document.getElementById(`mixerOptions_${tabId}`);
  
    let mixStreams = [];
  
    // 📂 Ouvrir fichier à gauche
    openMixerFileBtn.addEventListener("click", () => mixerFileInput.click());
    mixerFileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        const streams = parseM3U(event.target.result);
        displayStreams(streams, `mixerTable_${tabId}`, tabId, "mixer");
  
        // rendre les lignes draggables
        document.querySelectorAll(`#streamTable_${tabId} tbody tr`).forEach(row => {
          row.setAttribute("draggable", "true");
          row.addEventListener("dragstart", (ev) => {
            const url = row.querySelector('[data-col="url"]')?.innerText || "";
            const name = row.querySelector('[data-col="name"]')?.innerText || "";
  
            // Récupérer les tags
            const tags = {};
            row.querySelectorAll("[data-col]").forEach(cell => {
              const col = cell.getAttribute("data-col");
              if (col && !["name","url"].includes(col)) {
                tags[col] = cell.innerText.trim();
              }
            });
  
            ev.dataTransfer.setData("url", url);
            ev.dataTransfer.setData("name", name);
            ev.dataTransfer.setData("tags", JSON.stringify(tags));
          });
        });
      };
      reader.readAsText(file);
    });
  
    // 📂 Ouvrir fichier directement à droite
    openMixFileBtn.addEventListener("click", () => mixFileInput.click());
    mixFileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        mixStreams = parseM3U(event.target.result);
        renderMixEditor(mixStreams, tabId);
      };
      reader.readAsText(file);
    });
  
    // 🎯 Drop dans le tableau de droite
    mixOptions.addEventListener("dragover", (e) => e.preventDefault());
    mixOptions.addEventListener("drop", (e) => {
      e.preventDefault();
      const url = e.dataTransfer.getData("url");
      const name = e.dataTransfer.getData("name");
      const tags = JSON.parse(e.dataTransfer.getData("tags") || "{}");
  
      if (url && name) {
        mixStreams.push({ name, url, tags });
        renderMixEditor(mixStreams, tabId);
      }
    });
  
    // 💾 Exporter playlist mixée
    saveMixFileBtn.addEventListener("click", () => {
      // Mettre à jour mixStreams avec les valeurs éditées
      const rows = document.querySelectorAll(`#streamTable_${tabId} tbody tr`);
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
        let tagLine = Object.entries(s.tags).map(([k,v]) => `${k}="${v}"`).join(" ");
        m3uContent += `#EXTINF:-1 ${tagLine},${s.name}\n${s.url}\n`;
      });
  
      const blob = new Blob([m3uContent], { type: "audio/x-mpegurl" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "playlist_mix.m3u";
      a.click();
    });
  
    // --- Fonction pour afficher playlist mixée avec gestion des tags ---
    function renderMixEditor(streams, tabId) {
      displayStreams(streams, `mixerOptions_${tabId}`, tabId, "mix-editor");
  
      // Ajouter gestion des tags (ajouter/annuler)
      document.querySelectorAll(`#streamTable_${tabId} .add-tag`).forEach(btn => {
        btn.addEventListener("click", (e) => {
          const tagsContainer = e.target.previousElementSibling;
          const newTag = document.createElement("div");
          newTag.classList.add("tag-row");
          newTag.innerHTML = `
            <input type="text" class="tag-key" placeholder="clé">
            <input type="text" class="tag-value" placeholder="valeur">
            <button class="remove-tag">Annuler</button>
          `;
          tagsContainer.appendChild(newTag);
  
          newTag.querySelector(".remove-tag").addEventListener("click", () => {
            newTag.remove();
          });
        });
      });
  
      document.querySelectorAll(`#streamTable_${tabId} .remove-tag`).forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.target.closest(".tag-row").remove();
        });
      });
    }
  });
  
  
  openTab(tabId);
  refreshTabList();
}

// Création d’un onglet serveur
// Options de compatibilité: ajuste UNIQUEMENT ces sélecteurs si besoin.
// Ne change rien d'autre dans ton code/HTML.
const TabCompat = {
  tabBarSelector: "#tabBar",
  tabContainerSelector: "#tabContainer",
  tabButtonClass: "tab-button",
  tabContentClass: "tab-content",
  addTabBtnSelector: "#addTabBtn",
  openTabFn: (tabId) => {
    // Utilise ta fonction openTab si elle existe, sinon fallback générique
    if (typeof openTab === "function") return openTab(tabId);
    // Fallback: n’affecte que les classes tab-content/tab-button
    document.querySelectorAll(`.${TabCompat.tabContentClass}`).forEach(el => el.style.display = "none");
    document.querySelectorAll(`.${TabCompat.tabButtonClass}`).forEach(btn => btn.classList.remove("active"));
    const tab = document.getElementById(tabId);
    if (tab) tab.style.display = "block";
    const btn = document.querySelector(`.${TabCompat.tabButtonClass}[data-tab="${tabId}"]`);
    if (btn) btn.classList.add("active");
  }
};
function createServerTab(server, user, pass, supportedApis, userInfo, id = null, label = null, save = true) {
  const tabId = id || `tab-${Date.now()}`;
  const tabLabel = label || `🌐 ${server}`;
  // Contenu
  const tabContent = document.createElement("div");
  tabContent.id = tabId;
  tabContent.className = TabCompat.tabContentClass;
  tabContent.style.display = "none";
  // Données pour les appels
  tabContent.dataset.server = server;
  tabContent.dataset.user = user;
  tabContent.dataset.pass = pass;
  tabContent.innerHTML = `
    <h2>Serveur : ${server}</h2>
    <div style="border:1px solid #ccc;padding:12px;border-radius:8px;width:100%;margin-top:20px;">
      <h4>🔑 Options de test de connexion</h4>
      <p><strong>Utilisateur :</strong> ${user}</p>
      <p><strong>Mot de passe :</strong> ${pass}</p>
      <p><strong>État du compte :</strong> 
     <span id="${tabId}-accountStatus" style="font-weight:bold;"></span>
  </p>
      <div style="display:flex;gap:20px;margin-top:20px;flex-wrap:wrap;">
        <div style="flex:1;border:1px solid #ccc;padding:12px;border-radius:8px;min-width:300px;">
          <h4>🖥️ API supportées par le serveur</h4>
          <div><span class="error" id="${tabId}-apiGetIcon">❌</span><input type="checkbox" id="${tabId}-apiGet" disabled> Get.php</div>
          <div><span class="error" id="${tabId}-apiPanelIcon">❌</span><input type="checkbox" id="${tabId}-apiPanel" disabled> Panel_API</div>
          <div><span class="error" id="${tabId}-apiPlayerIcon">❌</span><input type="checkbox" id="${tabId}-apiPlayer" disabled> Player_API</div>
          <div><span class="error" id="${tabId}-apiPhpIcon">❌</span><input type="checkbox" id="${tabId}-apiPhp" disabled> API.php</div>
          <div><span class="error" id="${tabId}-apiXmltvIcon">❌</span><input type="checkbox" id="${tabId}-apiXmltv" disabled> XMLTV (EPG)</div>
          <div><span class="error" id="${tabId}-apiTimeshiftIcon">❌</span><input type="checkbox" id="${tabId}-apiTimeshift" disabled> Timeshift</div>
          <h5 style="margin-top:15px;">📊 Tableau récapitulatif des fonctions</h5>
          <table style="width:100%;border-collapse:collapse;">
            <thead><tr style="background:#f0f0f0;"><th>API</th><th>Fonctions principales</th><th>Supportée</th></tr></thead>          
            <tbody>
  <tr>
    <td>Player_API</td>
    <td>
      <button class="endpoint-btn" data-tab="${tabId}" data-api="player_api" data-action="account_info">account_info</button>
      <button class="endpoint-btn" data-tab="${tabId}" data-api="player_api" data-action="get_live_streams">get_live_streams</button>
      <button class="endpoint-btn" data-tab="${tabId}" data-api="player_api" data-action="get_vod_streams">get_vod_streams</button>
      <button class="endpoint-btn" data-tab="${tabId}" data-api="player_api" data-action="get_series">get_series</button>
      <!-- ✅ Un seul bouton pour les catégories -->
      <button class="endpoint-btn" data-tab="${tabId}" data-api="player_api" data-action="get_categories">get_categories</button>      
    </td>
    <td id="${tabId}-tablePlayer">❌</td>
  </tr>
              <tr>
                <td>Panel_API</td>
                <td>
                  <button class="endpoint-btn" data-tab="${tabId}" data-api="panel_api" data-action="servers">servers</button>
                  <button class="endpoint-btn" data-tab="${tabId}" data-api="panel_api" data-action="get_short_epg">get_short_epg</button>
                  <button class="endpoint-btn" data-tab="${tabId}" data-api="panel_api" data-action="get_series_info">get_series_info</button>
                </td>
                <td id="${tabId}-tablePanel">❌</td>
              </tr>
              <tr>
                <td>Get.php</td>
                <td><button class="endpoint-btn" data-tab="${tabId}" data-api="get_php" data-action="playlist">playlist M3U/M3U8</button></td>
                <td id="${tabId}-tableGet">❌</td>
              </tr>
              <tr>
                <td>API.php</td>
                <td><button class="endpoint-btn" data-tab="${tabId}" data-api="api" data-action="json">accès JSON brut</button></td>
                <td id="${tabId}-tableApiPhp">❌</td>
              </tr>
              <tr>
                <td>XMLTV</td>
                <td><button class="endpoint-btn" data-tab="${tabId}" data-api="xmltv" data-action="epg">guide TV (EPG)</button></td>
                <td id="${tabId}-tableXmltv">❌</td>
              </tr>
              <tr>
                <td>Timeshift</td>
                <td><button class="endpoint-btn" data-tab="${tabId}" data-api="timeshift" data-action="replay">flux replay</button></td>
                <td id="${tabId}-tableTimeshift">❌</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style="flex:1;border:1px solid #ccc;padding:12px;border-radius:8px;min-width:300px;">
          <h4>👤 Infos utilisateur & serveur</h4>
          <p><strong>Utilisateur :</strong> ${userInfo?.username ?? "-"}</p>
          <p><strong>Status :</strong> ${userInfo?.status ?? "-"}</p>
          <p><strong>Date création :</strong> ${userInfo?.created_at ?? "-"}</p>
          <p><strong>Date expiration :</strong> ${userInfo?.exp_date ?? "-"}</p>
          <p><strong>IP :</strong> ${userInfo?.ip ?? "-"}</p>
          <p><strong>Connexions max :</strong> ${userInfo?.max_connections ?? "-"}</p>
          <p><strong>Formats supportés :</strong> ${(userInfo?.allowed_output_formats ?? []).join(", ")}</p>
          <p><strong>Serveur :</strong> ${userInfo?.server_url ?? server}</p>
          <p><strong>Port :</strong> ${userInfo?.server_port ?? "-"}</p>
        </div>
      </div>
    </div>
    <div class="response-box"></div>
    


    <div id="${tabId}-endpointResponse" style="border:1px solid #ccc;padding:12px;border-radius:8px;width:100%;margin-top:20px;display:none;">
      <h4>📡 Résultat de l’endpoint</h4>
      <div id="${tabId}-endpointBox"></div>
    </div>
    <div style="border:1px solid #ccc;padding:12px;border-radius:8px;width:100%;margin-top:20px;">
      <h4>🧾 Diagnostic API (réponse brute)</h4>
      <pre id="${tabId}-apiDiagnosticBox" style="background:#f9f9f9;padding:10px;border-radius:6px;overflow:auto;max-height:200px;">
        (aucune donnée pour le moment)
      </pre>
    </div>
  `;
  const tabContainer = document.querySelector(TabCompat.tabContainerSelector);
  const tabBar = document.querySelector(TabCompat.tabBarSelector);
  if (!tabContainer || !tabBar) {
    console.warn("TabCompat: conteneurs introuvables. Vérifie les sélecteurs des options.");
    return;
  }
  tabContainer.appendChild(tabContent);
  // Bouton d’onglet (inséré avant le bouton "nouvel onglet" si présent)
  const tabButton = document.createElement("button");
  tabButton.className = TabCompat.tabButtonClass;
  tabButton.dataset.tab = tabId;
  tabButton.textContent = tabLabel;
  tabButton.addEventListener("click", () => TabCompat.openTabFn(tabId));
  const addBtn = document.querySelector(TabCompat.addTabBtnSelector);
  if (addBtn && addBtn.parentElement === tabBar) {
    tabBar.insertBefore(tabButton, addBtn);
  } else {
    tabBar.appendChild(tabButton);
  }
  // Mise à jour affichage support des APIs
  const setIconAndCheck = (key, ok) => {
    const icon = document.getElementById(`${tabId}-${key}Icon`);
    const box = document.getElementById(`${tabId}-${key}`);
    if (icon) icon.textContent = ok ? "✅" : "❌";
    if (box) box.checked = !!ok;
  };
  const setCol = (id, ok) => {
    const cell = document.getElementById(`${tabId}-${id}`);
    if (cell) cell.textContent = ok ? "✅" : "❌";
  };
  if (supportedApis) {
    setIconAndCheck("apiGet",       supportedApis.get_php);
    setIconAndCheck("apiPanel",     supportedApis.panel_api);
    setIconAndCheck("apiPlayer",    supportedApis.player_api);
    setIconAndCheck("apiPhp",       supportedApis.api);
    setIconAndCheck("apiXmltv",     supportedApis.xmltv);
    setIconAndCheck("apiTimeshift", supportedApis.timeshift);
    setCol("tableGet",        supportedApis.get_php);
    setCol("tablePanel",      supportedApis.panel_api);
    setCol("tablePlayer",     supportedApis.player_api);
    setCol("tableApiPhp",     supportedApis.api);
    setCol("tableXmltv",      supportedApis.xmltv);
    setCol("tableTimeshift",  supportedApis.timeshift);
  }
  // Délégation des clics (local au tab)
  tabContent.addEventListener("click", async (e) => {
    const t = e.target;
    if (t.classList.contains("endpoint-btn") && !t.disabled) {
      await callEndpoint(tabId, t.dataset.api, t.dataset.action);
    }
  });
  // Ouverture immédiate du nouvel onglet pour validation visuelle
  TabCompat.openTabFn(tabId);
  if (save) {
    addTabData({
      id: tabId,
      label: tabLabel,
      server,
      user,
      pass,
      supportedApis,
      userInfo
    });
  }
}
function renderResultAsTable(data) {
  if (typeof data === "string") {
    const lines = data.split(/\r?\n/).slice(0, 300).map(l => l.replace(/</g,"&lt;").replace(/>/g,"&gt;"));
    return `<div style="max-height:300px;overflow:auto;border:1px solid #eee;border-radius:6px;">
              <pre style="margin:0;padding:10px;background:#fafafa;">${lines.join("\n")}</pre>
            </div>`;
  }
  if (Array.isArray(data) && data.length && typeof data[0] === "object" && !Array.isArray(data[0])) {
    const cols = Object.keys(data[0]).slice(0, 12);
    const head = cols.map(c => `<th style="border:1px solid #ccc;padding:6px;">${c}</th>`).join("");
    const body = data.slice(0, 200).map(row => {
      const cells = cols.map(c => `<td style="border:1px solid #ccc;padding:6px;">${formatCell(row[c])}</td>`).join("");
      return `<tr>${cells}</tr>`;
    }).join("");
    return `<table style="width:100%;border-collapse:collapse;">
              <thead><tr style="background:#f0f0f0;">${head}</tr></thead>
              <tbody>${body}</tbody>
            </table>`;
  }
  if (Array.isArray(data)) {
    const body = data.slice(0, 300).map((v,i) => `<tr><td style="border:1px solid #ccc;padding:6px;">${i}</td><td style="border:1px solid #ccc;padding:6px;">${formatCell(v)}</td></tr>`).join("");
    return `<table style="width:100%;border-collapse:collapse;">
              <thead><tr style="background:#f0f0f0;"><th>Index</th><th>Valeur</th></tr></thead>
              <tbody>${body}</tbody>
            </table>`;
  }
  const body = Object.entries(data || {}).slice(0, 300).map(([k,v]) => `<tr><td style="border:1px solid #ccc;padding:6px;">${k}</td><td style="border:1px solid #ccc;padding:6px;">${formatCell(v)}</td></tr>`).join("");
  return `<table style="width:100%;border-collapse:collapse;">
            <thead><tr style="background:#f0f0f0;"><th>Clé</th><th>Valeur</th></tr></thead>
            <tbody>${body}</tbody>
          </table>`;
}
function formatCell(val) {
  if (val == null) return "<i style='color:#777;'>null</i>";
  if (typeof val === "object") return `<code>${escapeHTML(JSON.stringify(val))}</code>`;
  if (typeof val === "string") {
    if (/^https?:\/\//i.test(val)) return `<a href="${escapeAttr(val)}" target="_blank" rel="noopener">${escapeHTML(val)}</a>`;
    return escapeHTML(val);
  }
  return String(val);
}
function escapeHTML(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function escapeAttr(s){return String(s).replace(/"/g,"&quot;");}
// Fonction pour appeler un endpoint et afficher un tableau lisible
function updateSupportedUI(tabId, supportedApis) {
  const setIconAndCheck = (key, ok) => {
    const icon = document.getElementById(`${tabId}-${key}Icon`);
    const box  = document.getElementById(`${tabId}-${key}`);
    if (icon) icon.textContent = ok ? "✅" : "❌";
    if (box)  box.checked = !!ok;
  };
  const setCol = (id, ok) => {
    const cell = document.getElementById(`${tabId}-${id}`);
    if (cell) cell.textContent = ok ? "✅" : "❌";
  };

  setIconAndCheck("apiGet",       supportedApis.get_php);
  setIconAndCheck("apiPanel",     supportedApis.panel_api);
  setIconAndCheck("apiPlayer",    supportedApis.player_api);
  setIconAndCheck("apiPhp",       supportedApis.api);
  setIconAndCheck("apiXmltv",     supportedApis.xmltv);
  setIconAndCheck("apiTimeshift", supportedApis.timeshift);

  setCol("tableGet",        supportedApis.get_php);
  setCol("tablePanel",      supportedApis.panel_api);
  setCol("tablePlayer",     supportedApis.player_api);
  setCol("tableApiPhp",     supportedApis.api);
  setCol("tableXmltv",      supportedApis.xmltv);
  setCol("tableTimeshift",  supportedApis.timeshift);

  const tabContent = document.getElementById(tabId);
  const endpointButtons = tabContent.querySelectorAll(".endpoint-btn");
  endpointButtons.forEach(btn => {
    const api = btn.dataset.api;
    const supported = !!supportedApis[api] || (api === "api" && supportedApis.api);
    btn.disabled = !supported;
    btn.style.opacity = supported ? "1" : "0.6";
    btn.style.cursor = supported ? "pointer" : "not-allowed";
  });
}
async function callEndpoint(tabId, apiType, action, extraParams = {}) {
  const container = document.getElementById(tabId);
  if (!container) return;

  const server = (container.dataset.server || "").replace(/\/+$/,"");
  const user   = container.dataset.user || "";
  const pass   = container.dataset.pass || "";

  const responseBox  = document.getElementById(`${tabId}-endpointBox`);
  const responseCard = document.getElementById(`${tabId}-endpointResponse`);
  const diag         = document.getElementById(`${tabId}-apiDiagnosticBox`);

  if (responseCard) responseCard.style.display = "block";
  if (responseBox)  responseBox.innerHTML = `<p style="color:#555;">⏳ Appel en cours...</p>`;

  const proxyFetch = async (proxyAction, extras = {}) => {
    const params = new URLSearchParams({ server, user, pass, action: proxyAction });
    for (const [k, v] of Object.entries(extras)) {
      if (v != null && v !== "") params.append(k, String(v));
    }
    params.append("_", Date.now());
    const url = `proxy.php?${params.toString()}`;
    const res = await fetch(url, { headers: { "Accept": "application/json, text/plain, */*" } });
    const text = await res.text();
    try { return JSON.parse(text); } catch { return text; }
  };

  try {
    let data;

    // 🔹 Player_API
    if (action === "account_info") {
      data = await proxyFetch("account_info");
      const statusEl = document.getElementById(`${tabId}-accountStatus`);
      if (statusEl && (data?.user_info || data?.status !== undefined)) {
        const auth   = data.user_info?.auth ?? data.auth ?? 0;
        const status = (data.status ?? data.user_info?.status ?? "").toString().toLowerCase();
        if (auth === 1 && status === "active") {
          statusEl.textContent = "✅ Actif";
          statusEl.style.color = "green";
        } else {
          statusEl.textContent = "❌ Invalide";
          statusEl.style.color = "red";
        }
      }
    } else if (action === "get_live_streams" || action === "get_vod_streams" || action === "get_series") {
      data = await proxyFetch(action, extraParams);

    // 🔹 Catégories (simplifié en un seul endpoint)
  } else if (action === "get_categories") {
    const categories = await proxyFetch("get_categories");
    console.log("Catégories reçues:", categories);
  
    const responseBox = document.querySelector(`#${tabId} .response-box`);
    if (!responseBox) return;
  
    if (Array.isArray(categories)) {
      responseBox.innerHTML = `
        <button id="toggleAllBtn">Tout cocher / Tout décocher</button>
        <input type="text" id="searchCategoriesInput" placeholder="Rechercher une catégorie...">
        <div class="categories-wrapper">
          ${categories.map(c => `
            <label class="category-item">
              <input type="checkbox" class="category-checkbox" data-category="${c.category_name}" value="${c.category_id}">
              ${c.category_name}
            </label>
          `).join('')}
        </div>
        <button id="validateBtn">Valider</button>
        <div class="progress-container" style="display:none; margin-top:10px;">
          <div class="progress-bar" style="width:0%; height:20px; background:#4caf50;"></div>
        </div>
      `;
  // ⚡ Ici tu actives la recherche sur les catégories
  initCategorySearch();
      // Bouton tout cocher / décocher
      const toggleBtn = responseBox.querySelector("#toggleAllBtn");
      toggleBtn.addEventListener("click", () => {
        const checkboxes = responseBox.querySelectorAll(".category-checkbox");
        const allChecked = Array.from(checkboxes).every(cb => cb.checked);
        checkboxes.forEach(cb => cb.checked = !allChecked);
      });
  
      // Bouton valider
// Bouton valider
const validateBtn = responseBox.querySelector("#validateBtn");
validateBtn.addEventListener("click", async () => {
  // Récupère id + nom des catégories cochées
  const selectedCategories = Array.from(responseBox.querySelectorAll(".category-checkbox:checked"))
    .map(cb => ({
      id: cb.value,
      name: cb.getAttribute("data-category")
    }));

  console.log("Catégories sélectionnées:", selectedCategories);

  if (selectedCategories.length === 0) {
    alert("Aucune catégorie sélectionnée !");
    return;
  }

  // Progress bar
  const progressContainer = responseBox.querySelector(".progress-container");
  const progressBar = responseBox.querySelector(".progress-bar");
  progressContainer.style.display = "block";
  progressBar.style.width = "0%";

  let progress = 0;
  const interval = setInterval(() => {
    progress = Math.min(progress + 10, 90);
    progressBar.style.width = progress + "%";
  }, 300);

  // 👉 Appel du proxy avec les IDs
  const streams = await proxyFetch("get_streams_by_category", { categories: selectedCategories.map(c => c.id) });
  clearInterval(interval);
  progressBar.style.width = "100%";

  if (Array.isArray(streams)) {
    responseBox.innerHTML = `
      <div class="container">
      
        <div class="streams-box">
          <h3>Liste des flux</h3>
          <button id="toggleStreamsBtn">Tout sélectionner / Tout désélectionner</button>
          <button id="exportBtn">Exporter en M3U</button>
          <input type="text" id="fileNameInput" placeholder="Nom du fichier (ex: ma_playlist)">
          <input type="text" id="searchInput" placeholder="Rechercher un flux...">
          <div id="streamsList"></div>
        </div>
        <div class="player-box">
          <h3>Lecteur HLS</h3>
          <video id="videoPlayer" controls autoplay width="400"></video>
          <button onclick="stopStream()">Stop</button>
        </div>
      </div>
    `;

    // ⚡ Associer chaque flux à sa vraie catégorie
    streams.forEach(s => {
      const cat = selectedCategories.find(c => c.id === s.category_id);
      s.category_name = cat ? cat.name : "Divers";
    });

    // Maintenant que les balises existent, on peut injecter les flux
    setTimeout(() => {
      renderStreams(streams, server, user, pass);
      initSearch();
    }, 0);
  } else {
    responseBox.innerHTML += `<pre>${JSON.stringify(streams, null, 2)}</pre>`;
  }

});
    } else {
      responseBox.innerHTML = `<pre>${JSON.stringify(categories, null, 2)}</pre>`;
    }
  
  
 
  
    // 🔹 Infos spécifiques
    } else if (action === "get_series_info" && extraParams.series_id) {
      data = await proxyFetch("get_series_info", { series_id: extraParams.series_id });
    } else if (action === "get_short_epg" && extraParams.stream_id) {
      data = await proxyFetch("get_short_epg", { stream_id: extraParams.stream_id });

    // 🔹 EPG/XMLTV
    } else if (action === "xmltv" || action === "get_epg") {
      data = await proxyFetch("get_epg");

    // 🔹 get.php (liens directs)
    } else if (action === "get.php (m3u)") {
      data = `${server}/get.php?username=${user}&password=${pass}&type=m3u`;
    } else if (action === "get.php (epg)") {
      data = `${server}/xmltv.php?username=${user}&password=${pass}`;
    } else if (action === "get.php (logo)") {
      data = `${server}/images/${user}.png`;

    // 🔹 Fallback
    } else {
      data = await proxyFetch("account_info");
    }

    if (!responseBox) return;

    if (typeof data === "string") {
      const isUrl = /^https?:\/\//i.test(data);
      responseBox.innerHTML = isUrl ? `<a href="${data}" target="_blank">${data}</a>` : `<pre>${data}</pre>`;
    } else {
      responseBox.innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
    }

    if (diag) diag.textContent = typeof data === "string" ? data : JSON.stringify(data, null, 2);

  } catch (err) {
    if (responseBox) responseBox.innerHTML = `<span class="error" style="color:red;">❌ Erreur : ${String(err)}</span>`;
  }
}


// Rendu en tableau lisible
function renderResultAsTable(data) {
  if (typeof data === "string") {
    const lines = data.split(/\r?\n/).slice(0, 300);
    const escaped = lines.map(l => l.replace(/</g, "&lt;").replace(/>/g, "&gt;"));
    return `<div style="max-height:300px;overflow:auto;border:1px solid #eee;border-radius:6px;">
              <pre style="margin:0;padding:10px;background:#fafafa;">${escaped.join("\n")}</pre>
            </div>`;
  }

  if (Array.isArray(data) && data.length && typeof data[0] === "object") {
    const columns = Object.keys(data[0]).slice(0, 12);
    const header = columns.map(c => `<th style="border:1px solid #ccc;padding:6px;">${c}</th>`).join("");
    const rows = data.slice(0, 200).map(row => {
      const cells = columns.map(c => `<td style="border:1px solid #ccc;padding:6px;">${formatCell(row[c])}</td>`).join("");
      return `<tr>${cells}</tr>`;
    }).join("");
    return `<table style="width:100%;border-collapse:collapse;">
              <thead><tr style="background:#f0f0f0;">${header}</tr></thead>
              <tbody>${rows}</tbody>
            </table>`;
  }

  if (Array.isArray(data)) {
    const rows = data.slice(0, 300).map((val, i) => `<tr><td style="border:1px solid #ccc;padding:6px;">${i}</td><td style="border:1px solid #ccc;padding:6px;">${formatCell(val)}</td></tr>`).join("");
    return `<table style="width:100%;border-collapse:collapse;">
              <thead><tr style="background:#f0f0f0;"><th>Index</th><th>Valeur</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>`;
  }

  const rows = Object.entries(data || {}).map(([k, v]) => `<tr><td style="border:1px solid #ccc;padding:6px;">${k}</td><td style="border:1px solid #ccc;padding:6px;">${formatCell(v)}</td></tr>`).join("");
  return `<table style="width:100%;border-collapse:collapse;">
            <thead><tr style="background:#f0f0f0;"><th>Clé</th><th>Valeur</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>`;
}
// Formatage des cellules
function formatCell(val) {
  if (val == null) return "<i style='color:#777;'>null</i>";
  if (typeof val === "object") return `<code>${escapeHTML(JSON.stringify(val))}</code>`;
  if (typeof val === "string") {
    if (/^https?:\/\//i.test(val)) {
      return `<a href="${escapeAttr(val)}" target="_blank" rel="noopener">${escapeHTML(val)}</a>`;
    }
    return escapeHTML(val);
  }
  return String(val);
}
// Helpers
function escapeHTML(s) {
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}
function escapeAttr(s) {
  return String(s).replace(/"/g,"&quot;");
}
// --- Liste et actions par onglet dans Paramètres ---
function refreshTabList() {
  const tabList = document.getElementById("tabList");
  tabList.innerHTML = "";

  const tabs = document.querySelectorAll("#tabBar .tab-button");
  tabs.forEach(btn => {
    const tabId = btn.dataset.tab;
    if (tabId && tabId !== "home" && tabId !== "settings") {
      const li = document.createElement("li");
      li.textContent = btn.textContent + " ";

      const renameBtn = document.createElement("button");
      renameBtn.textContent = "✏️";
      renameBtn.onclick = () => {
        const newName = prompt("Nouveau nom pour l'onglet :", btn.textContent);
        if (newName && newName.trim()) {
          btn.textContent = newName.trim();
          updateTabName(tabId, btn.textContent);
          refreshTabList();
        }
      };

      const deleteBtn = document.createElement("button");
      deleteBtn.textContent = "🗑️";
      deleteBtn.onclick = () => {
        if (!confirm("Supprimer cet onglet ?")) return;
        document.getElementById(tabId)?.remove();
        btn.remove();
        removeTabData(tabId);
        refreshTabList();
      };

      li.appendChild(renameBtn);
      li.appendChild(deleteBtn);
      tabList.appendChild(li);
    }
  });
}
function loadTabs() {
  try {
    return JSON.parse(localStorage.getItem("savedTabs") || "[]");
  } catch {
    return [];
  }
}
function saveTabs(tabs) {
  localStorage.setItem("savedTabs", JSON.stringify(tabs));
}
function addTabData(tabData) {
  const tabs = loadTabs();
  tabs.push(tabData);
  saveTabs(tabs);
}
function removeTabData(tabId) {
  const tabs = loadTabs().filter(t => t.id !== tabId);
  saveTabs(tabs);
}
function updateTabName(tabId, newLabel) {
  const tabs = loadTabs().map(t => {
    if (t.id === tabId) t.label = newLabel;
    return t;
  });
  saveTabs(tabs);
}
function buildSupportedApis(data) {
  const formats = data.allowed_output_formats || [];
  return {
    player_api: true, // si account_info a répondu, player_api fonctionne
    panel_api: !!data.server_url,
    get_php: formats.includes("m3u8") || formats.includes("ts"),
    api: formats.includes("json"),
    xmltv: false,     // tu peux tester séparément si besoin
    timeshift: false  // idem
  };
}

// Fonction pour exporter les flux cochés en M3U
function exportM3U() {
  const checkboxes = document.querySelectorAll(".stream-checkbox:checked");
  if (checkboxes.length === 0) {
    alert("Aucun flux sélectionné !");
    return;
  }

  let m3uContent = "#EXTM3U\n";

  checkboxes.forEach(cb => {
    const name       = cb.parentElement.textContent.trim();
    const url        = cb.value;
    const category   = cb.getAttribute("data-category") || "Divers";
    const tvgId      = cb.getAttribute("data-tvg-id") || "";
    const tvgLogo    = cb.getAttribute("data-tvg-logo") || "";
    const tvgRec     = cb.getAttribute("data-tvg-rec") || "0"; // 0/1

    // Ligne EXTINF avec métadonnées
    // Attributs standards: tvg-id, tvg-logo, group-title
    // tvg-rec est personnalisé; beaucoup de players l’ignorent, mais on le garde
    const attrs = [
      `tvg-id="${tvgId}"`,
      `tvg-logo="${tvgLogo}"`,
      `group-title="${category}"`,
      `tvg-rec="${tvgRec}"`
    ].filter(a => !/""/.test(a)) // retire les attributs vides

    m3uContent += `#EXTINF:-1 ${attrs.join(" ")},${name}\n${url}\n`;
  });

  const fileNameInput = document.getElementById("fileNameInput");
  let fileName = fileNameInput && fileNameInput.value.trim() !== "" 
    ? fileNameInput.value.trim()
    : "playlist";

  if (!fileName.endsWith(".m3u")) fileName += ".m3u";

  const blob = new Blob([m3uContent], { type: "audio/x-mpegurl" });
  const link = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = link;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(link);
}
function initSearch() {
  const searchInput = document.getElementById("searchInput");
  if (!searchInput) return;

  searchInput.addEventListener("input", () => {
    const term = searchInput.value.trim().toLowerCase();
    const items = document.querySelectorAll("#streamsList .stream-item");

    items.forEach(label => {
      const text = label.textContent.trim().toLowerCase();
      // Filtre sur nom du flux, et tu peux étendre au data-category
      const cat  = (label.querySelector("input")?.getAttribute("data-category") || "").toLowerCase();
      const match = text.includes(term) || cat.includes(term);
      label.style.display = match ? "" : "none";
    });
  });
}
function initCategorySearch() {
  const searchInput = document.getElementById("searchCategoriesInput");
  if (!searchInput) return;

  searchInput.addEventListener("input", () => {
    const term = searchInput.value.trim().toLowerCase();
    const items = document.querySelectorAll(".categories-wrapper .category-item");

    items.forEach(label => {
      const text = label.textContent.trim().toLowerCase();
      const match = text.includes(term);
      label.style.display = match ? "" : "none";
    });
  });
}

document.querySelectorAll(".play-icon").forEach(icon => {
  icon.addEventListener("click", (e) => {
    const url = e.target.dataset.url;
    video.src = url;
    video.play();

    // Afficher infos
    const row = e.target.closest("tr");
    const name = row.querySelector('[data-col="name"]')?.innerText || "";
    const group = row.querySelector('[data-col="group-title"]')?.innerText || "";
    document.getElementById(`currentInfo_${tabId}`).innerHTML =
      `<b>Lecture en cours :</b> ${name} (${group})<br><small>${url}</small>`;
  });
});
document.addEventListener("DOMContentLoaded", function () {
  // Recharge les onglets sauvegardés
  const saved = loadTabs();
  let savedTheme = localStorage.getItem("theme") || "light"; // par défaut clair
  let link = document.getElementById("themeStylesheet");
  if (!link) {
    link = document.createElement("link");
    link.rel = "stylesheet";
    link.id = "themeStylesheet";
    document.head.appendChild(link);
  }

  if (savedTheme === "dark") {
    link.setAttribute("href", "assets/xtream-style-dark.min.css");
  } else {
    link.setAttribute("href", "assets/xtream-style.min.css");
  }
  saved.forEach(tab => {
    createServerTab(
      tab.server,
      tab.user,
      tab.pass,
      tab.supportedApis || {},
      tab.userInfo || {},
      tab.id,
      tab.label,
      false // on ne re-sauvegarde pas, juste recréation
    );

  });
  
  // Rafraîchir la liste des onglets dans Paramètres
  refreshTabList();
  // 🔹 Forcer retour sur Accueil après refresh
  openTab("home");
});

function saveAuto(tabId, streams) {
  localStorage.setItem(`m3u_editor_${tabId}`, JSON.stringify(streams));
}

function loadAuto(tabId) {
  const data = localStorage.getItem(`m3u_editor_${tabId}`);
  return data ? JSON.parse(data) : null;
}
function addToHistory(filename) {
  let history = JSON.parse(localStorage.getItem("m3u_history") || "[]");
  if (!history.includes(filename)) {
    history.unshift(filename);
    if (history.length > 5) history.pop(); // garder 5 derniers
    localStorage.setItem("m3u_history", JSON.stringify(history));
  }
}

function getHistory() {
  return JSON.parse(localStorage.getItem("m3u_history") || "[]");
}
