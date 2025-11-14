// --- Gestion des serveurs et onglets dynamiques API ---

let serverCount = 0;

// Mise à jour des cases API dans Accueil
function updateSupportedApis(results) {
  if (!results) return;

  // Player API
  document.getElementById("apiPlayerIcon").textContent = results.player_api ? "✅" : "❌";
  document.getElementById("apiPlayer").checked = !!results.player_api;

  // Panel API
  document.getElementById("apiPanelIcon").textContent = results.panel_api ? "✅" : "❌";
  document.getElementById("apiPanel").checked = !!results.panel_api;

  // Get.php
  document.getElementById("apiGetIcon").textContent = results.get_php ? "✅" : "❌";
  document.getElementById("apiGet").checked = !!results.get_php;

  // API.php
  document.getElementById("apiPhpIcon").textContent = results.api ? "✅" : "❌";
  document.getElementById("apiPhp").checked = !!results.api;

  // XMLTV
  document.getElementById("apiXmltvIcon").textContent = results.xmltv ? "✅" : "❌";
  document.getElementById("apiXmltv").checked = !!results.xmltv;

  // Timeshift
  document.getElementById("apiTimeshiftIcon").textContent = results.timeshift ? "✅" : "❌";
  document.getElementById("apiTimeshift").checked = !!results.timeshift;
}


// --- Test de connexion depuis Accueil ---
async function runConnectionTest() {
  const server = document.getElementById("serverInput").value.trim();
  const user   = document.getElementById("userInput").value.trim();
  const pass   = document.getElementById("passInput").value.trim();

  const diagBox = document.getElementById("apiDiagnosticBox");
  diagBox.textContent = "⏳ Test en cours...";

  // ✅ Affiche la barre de progression
  const progressContainer = document.getElementById("progressContainer");
  const progressBar = document.getElementById("progressBar");
  progressContainer.style.display = "block";
  progressBar.style.width = "0%";

  // Animation simple de progression
  let progress = 0;
  const interval = setInterval(() => {
    if (progress < 90) { // monte jusqu'à 90% en attendant la fin
      progress += 10;
      progressBar.style.width = progress + "%";
    }
  }, 300);

  try {
    const apiRes = await fetch(`proxy.php?server=${encodeURIComponent(server)}&user=${user}&pass=${pass}&action=check_apis`);
    const apiResults = await safeJsonParse(apiRes);

    const infoRes = await fetch(`proxy.php?server=${encodeURIComponent(server)}&user=${user}&pass=${pass}&action=account_info`);
    const userInfo = await safeJsonParse(infoRes);

    diagBox.textContent = JSON.stringify({ apis: apiResults, info: userInfo }, null, 2);
    updateSupportedApis(apiResults);

    if (!userInfo.error) {
      document.getElementById("infoUsername").textContent   = userInfo.username || "-";
      document.getElementById("infoStatus").textContent     = userInfo.status || "-";
      document.getElementById("infoCreated").textContent    = userInfo.created_at || "-";
      document.getElementById("infoExpire").textContent     = userInfo.exp_date || "-";
      document.getElementById("infoIp").textContent         = userInfo.ip || "-";
      document.getElementById("infoMaxConn").textContent    = userInfo.max_connections || "-";
      document.getElementById("infoFormats").textContent    = (userInfo.allowed_output_formats || []).join(", ");
      document.getElementById("infoServerUrl").textContent  = userInfo.server_url || server;
      document.getElementById("infoServerPort").textContent = userInfo.server_port || "-";

      createServerTab(server, user, pass, apiResults, userInfo);
    } else {
      diagBox.textContent += "\n❌ Impossible de récupérer les infos utilisateur/serveur.";
    }

  } catch (err) {
    diagBox.textContent = "❌ Erreur : " + err.message;
  } finally {
    // ✅ Fin du test → barre à 100% puis disparaît
    clearInterval(interval);
    progressBar.style.width = "100%";
    setTimeout(() => {
      progressContainer.style.display = "none";
    }, 800);
  }
}

// Fonction utilitaire pour parser du JSON en toute sécurité
async function safeJsonParse(res) {
  const text = await res.text();
  if (!text || text.trim() === "") {
    return { error: "Réponse vide" };
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    return { error: "JSON invalide", raw: text };
  }
}

function renderStreams(streams, server, user, pass) {
  const list = document.getElementById("streamsList");
  if (!list) {
    console.error("streamsList introuvable !");
    return;
  }

  list.innerHTML = streams.map(s => {
    const hlsUrl = `${server}/live/${user}/${pass}/${s.stream_id}.m3u8`;

    // Métadonnées (avec fallback)
    const categoryName = s.category_name || "Divers";
    const tvgId      = s.tvg_id   || s.epg_channel_id || ""; // adapte selon ton API
    const tvgLogo    = s.tvg_logo || s.stream_icon     || ""; // adapte selon ton API
    const tvgRec     = s.tvg_rec  ?? 0; // 0 ou 1 (enregistrement autorisé)

    return `
      <label class="stream-item">
        <input type="checkbox"
               class="stream-checkbox"
               value="${hlsUrl}"
               data-category="${categoryName}"
               data-tvg-id="${tvgId}"
               data-tvg-logo="${tvgLogo}"
               data-tvg-rec="${tvgRec}">
        ${s.name} (${categoryName})
      </label>
    `;
  }).join('');

  // Labels cliquables → lecture
  document.querySelectorAll(".stream-item").forEach(label => {
    label.addEventListener("click", (e) => {
      if (e.target.tagName.toLowerCase() === "input") return;
      const url = label.querySelector("input").value;
      playStream(url, label);
    });
  });

  // Bouton tout sélectionner / désélectionner
  const toggleBtn = document.getElementById("toggleStreamsBtn");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const checkboxes = document.querySelectorAll(".stream-checkbox");
      const allChecked = Array.from(checkboxes).every(cb => cb.checked);
      checkboxes.forEach(cb => cb.checked = !allChecked);
    });
  }

  // Bouton exporter
  const exportBtn = document.getElementById("exportBtn");
  if (exportBtn) {
    exportBtn.addEventListener("click", exportM3U);
  }
}
function validateStream(url) {
  // On passe toujours par le proxy
  const proxiedUrl = `proxy.php?url=${encodeURIComponent(url)}`;

  // On utilise GET au lieu de HEAD
  return fetch(proxiedUrl, { method: "GET" })
    .then(res => {
      if (res.ok) {
        console.log("Flux valide :", url);
        return true;
      } else {
        console.warn("Flux invalide :", url, res.status);
        return false;
      }
    })
    .catch(err => {
      console.error("Erreur d'accès au flux :", url, err);
      return false;
    });
}



