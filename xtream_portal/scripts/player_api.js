// --- Fonctions Player_API uniquement + console avancée ---

// Récupère infos compte via Player_API
async function getAccountInfo(server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=account_info`;
  const res = await fetch(url);
  return res.json();
}

// Récupère les streams live
async function getLiveStreams(server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_live_streams`;
  const res = await fetch(url);
  return res.json();
}

// Récupère les VOD
async function getVodStreams(server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_vod_streams`;
  const res = await fetch(url);
  return res.json();
}

// Récupère les séries
async function getSeries(server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_series`;
  const res = await fetch(url);
  return res.json();
}

// Utilisé par Timeshift pour récupérer un stream_id
async function getFirstStreamId(server, username, password) {
  const data = await getLiveStreams(server, username, password);
  if (Array.isArray(data) && data.length > 0) {
    return data[0].stream_id;
  }
  return null;
}

// --- Console avancée: Player_API
function executeSelectedCallPlayerAPI() {
  const server = document.getElementById("server").value.trim();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  const call = document.getElementById("callSelector").value;

  const resultBox = document.getElementById("apiCallResult");
  const filteredBox = document.getElementById("filteredResults");

  resultBox.innerHTML = "⏳ Appel Player_API en cours...";
  filteredBox.innerHTML = "";

  let url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=${call}`;

  fetch(url)
    .then(res => res.json())
    .then(data => {
      resultBox.innerHTML = "<strong>✅ Données reçues</strong>";

      // Mise à jour encadré infos si account_info
      if (call === "account_info") {
        updateUserServerInfo(data.user_info || data || {});
      }

      // Forcer l'activation de la case Player_API
      const playerIcon = document.getElementById("apiPlayerIcon");
      const playerCb   = document.getElementById("apiPlayer");
      if (playerIcon) playerIcon.textContent = "✅";
      if (playerCb)   playerCb.checked = true;

      // Affichage brut
      filteredBox.innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
    })
    .catch(err => {
      resultBox.innerHTML = `<span class="error" style="color:red;">❌ Erreur : ${err.message}</span>`;
    });
}
async function proxyFetch(action, params = {}) {
  if (action === "get_categories") {
    const response = await fetch("/proxy/player_api.php?action=get_categories");
    return await response.json();
  }

  else if (action === "get_streams_by_category") {
    // params.categories doit être un tableau d'IDs
    const response = await fetch("/proxy/player_api.php?action=get_streams_by_category", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categories: params.categories })
    });
    return await response.json();
  }

  // autres actions...
}
