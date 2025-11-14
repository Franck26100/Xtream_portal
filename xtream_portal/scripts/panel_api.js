// --- Fonctions Panel_API uniquement + console avancée ---

// Met à jour l'encadré Infos utilisateur & serveur (déjà présent normalement)
function updateUserServerInfo(data) {
  if (!data) return;
  document.getElementById("infoUsername").textContent   = data.username || "-";
  document.getElementById("infoStatus").textContent     = data.status || "-";
  document.getElementById("infoCreated").textContent    = data.created_at || "-";
  document.getElementById("infoExpire").textContent     = data.exp_date || "-";
  document.getElementById("infoIp").textContent         = data.ip || "-";
  document.getElementById("infoMaxConn").textContent    = data.max_connections || "-";
  document.getElementById("infoFormats").textContent    = (data.allowed_output_formats || []).join(", ") || "-";
  document.getElementById("infoServerUrl").textContent  = data.server_url || "-";
  document.getElementById("infoServerPort").textContent = data.server_port || "-";
}

// Récupère infos compte via Panel_API
async function getAccountInfoPanel(server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=account_info`;
  const res = await fetch(url);
  return res.json();
}

// Catégories Live
async function getLiveCategories(server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_live_categories`;
  const res = await fetch(url);
  return res.json();
}

// Catégories VOD
async function getVodCategories(server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_vod_categories`;
  const res = await fetch(url);
  return res.json();
}

// Catégories séries
async function getSeriesCategories(server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_series_categories`;
  const res = await fetch(url);
  return res.json();
}

// Séries info
async function getSeriesInfo(server, username, password, seriesId) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_series_info&series_id=${seriesId}`;
  const res = await fetch(url);
  return res.json();
}

// EPG court
async function getShortEpg(server, username, password, streamId) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_short_epg&stream_id=${streamId}`;
  const res = await fetch(url);
  return res.json();
}

// --- Console avancée: Panel_API
function executeSelectedCallPanelAPI() {
  const server = document.getElementById("server").value.trim();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  const call = document.getElementById("callSelector").value;
  const param = document.getElementById("actionSelector").value || "";

  const resultBox = document.getElementById("apiCallResult");
  const checkboxContainer = document.getElementById("dynamicCheckboxes");
  const filteredBox = document.getElementById("filteredResults");

  resultBox.innerHTML = "⏳ Appel Panel_API en cours...";
  checkboxContainer.innerHTML = "";
  filteredBox.innerHTML = "";

  let url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=${call}`;
  if (param) {
    url += `&${call === "get_series_info" ? "series_id" : "stream_id"}=${param}`;
  }

  fetch(url)
    .then(res => res.json())
    .then(async data => {
      resultBox.innerHTML = "<strong>✅ Données reçues</strong>";

      // Mise à jour encadré Infos utilisateur si c'est account_info
      if (call === "account_info") {
        updateUserServerInfo(data.user_info || data || {});
      }

      // Forcer l'activation de la case Panel_API
      const panelIcon = document.getElementById("apiPanelIcon");
      const panelCb   = document.getElementById("apiPanel");
      if (panelIcon) panelIcon.textContent = "✅";
      if (panelCb)   panelCb.checked = true;

      // Gestion des catégories avec checkboxes (si data est une liste ou un objet categories)
      let raw = [];
      if (data && data.categories) {
        ["live", "movie", "series"].forEach(type => {
          if (Array.isArray(data.categories[type])) {
            raw = raw.concat(data.categories[type]);
          }
        });
      } else if (Array.isArray(data)) {
        raw = data;
      }

      // Cas particulier: get_live_categories → récupérer aussi les flux live pour compter
      if (call === "get_live_categories") {
        try {
          const liveStreamsRes = await fetch(
            `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_live_streams`
          );
          const liveStreams = await liveStreamsRes.json();
          renderPanelCategoriesTable(raw, "live", liveStreams, filteredBox);
          return;
        } catch (e) {
          filteredBox.innerHTML = `<span class="error" style="color:red;">❌ Erreur lors du chargement des flux : ${e.message}</span>`;
          return;
        }
      }

      if (raw.length === 0 || typeof raw[0] !== "object") {
        checkboxContainer.innerHTML = "<em>Aucune donnée à filtrer.</em>";
        filteredBox.innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
        return;
      }

      // Render des checkboxes
      checkboxContainer.innerHTML = `
        <div style="margin-bottom:10px;">
          <label><input type="checkbox" id="selectAllCategories" onchange="toggleAllCategories()"> 🗂️ Sélectionner toutes les catégories</label>
        </div>
      `;
      raw.forEach((item, index) => {
        const label = item.category_name || item.name || item.title || item.stream_display_name || `Catégorie ${index + 1}`;
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = item.category_id || item.id || index;
        checkbox.setAttribute("data-label", label);
        checkbox.id = "cat_" + index;
        checkbox.onchange = () => updateFilteredResults(raw, filteredBox);
        const lbl = document.createElement("label");
        lbl.htmlFor = checkbox.id;
        lbl.textContent = label;
        const line = document.createElement("div");
        line.appendChild(checkbox);
        line.appendChild(lbl);
        checkboxContainer.appendChild(line);
      });

      updateFilteredResults(raw, filteredBox);
    })
    .catch(err => {
      resultBox.innerHTML = `<span class="error" style="color:red;">❌ Erreur : ${err.message}</span>`;
    });
}

// --- Helpers UI pour la console Panel_API
function toggleAllCategories() {
  const all = document.getElementById("selectAllCategories").checked;
  const container = document.getElementById("dynamicCheckboxes");
  const boxes = container.querySelectorAll('input[type="checkbox"][id^="cat_"]');
  boxes.forEach(cb => cb.checked = all);
  const filteredBox = document.getElementById("filteredResults");
  // On ne connaît pas "raw" ici, donc on ne met à jour que si une fonction appelante nous le passe
  // Pour simplicité, le rendu sera relancé via updateFilteredResults si nécessaire par l'appelant.
}

function updateFilteredResults(raw, filteredBox) {
  const container = document.getElementById("dynamicCheckboxes");
  const selectedLabels = [];
  container.querySelectorAll('input[type="checkbox"][id^="cat_"]').forEach(cb => {
    if (cb.checked) selectedLabels.push(cb.getAttribute("data-label"));
  });

  const filtered = raw.filter(item => {
    const label = item.category_name || item.name || item.title || item.stream_display_name || "";
    return selectedLabels.length === 0 ? true : selectedLabels.includes(label);
  });

  filteredBox.innerHTML = `<pre>${JSON.stringify(filtered, null, 2)}</pre>`;
}

function renderPanelCategoriesTable(categories, type, liveStreams, targetEl) {
  if (!Array.isArray(categories) || categories.length === 0) {
    targetEl.innerHTML = "<em>Aucune catégorie à afficher.</em>";
    return;
  }

  const counts = {};
  if (Array.isArray(liveStreams)) {
    liveStreams.forEach(s => {
      const cid = String(s.category_id || "");
      counts[cid] = (counts[cid] || 0) + 1;
    });
  }

  let html = `
    <table border="1" cellspacing="0" cellpadding="6">
      <tr>
        <th>Category ID</th>
        <th>Nom</th>
        <th>Type</th>
        <th>Nombre de flux</th>
      </tr>
  `;
  categories.forEach(cat => {
    const cid = String(cat.category_id || cat.id || "");
    const name = cat.category_name || cat.name || "-";
    const count = counts[cid] || 0;
    html += `
      <tr>
        <td>${cid}</td>
        <td>${name}</td>
        <td>${type}</td>
        <td>${count}</td>
      </tr>
    `;
  });
  html += `</table>`;

  targetEl.innerHTML = html;
}
