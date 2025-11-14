// Variables globales
let currentHls = null;
let lastStreamInfo = null;
// Sauvegarde automatique des paramètres
function saveConnectionSettings() {
  const server = document.getElementById("serverInput").value.trim();
  const username = document.getElementById("userInput").value.trim();
  const password = document.getElementById("passInput").value.trim();
  const mode = document.getElementById("connectionMode").value;

  const settings = { server, username, password, mode };
  localStorage.setItem("connectionSettings", JSON.stringify(settings));
}

// Charger les paramètres sauvegardés
function loadConnectionSettings() {
  const saved = localStorage.getItem("connectionSettings");
  if (saved) {
    const { server, username, password, mode } = JSON.parse(saved);
    document.getElementById("serverInput").value = server || "";
    document.getElementById("userInput").value = username || "";
    document.getElementById("passInput").value = password || "";
    document.getElementById("connectionMode").value = mode || "auto";
  }
}

// Dispatcher : appelé par le bouton
function runConnectionTest() {
  const server = document.getElementById("serverInput").value.trim();
  const username = document.getElementById("userInput").value.trim();
  const password = document.getElementById("passInput").value.trim();
  const mode = document.getElementById("connectionMode").value;

  if (!server || !username || !password) {
    alert("⚠️ Merci de remplir tous les champs (serveur, utilisateur, mot de passe).");
    return;
  }

  // Sauvegarder avant de tester
  saveConnectionSettings();

  switch(mode) {
    case "auto":
      testConnectionAuto(server, username, password);
      break;
    case "get":
      testConnectionGet(server, username, password);
      break;
    case "panel":
      testConnectionPanel(server, username, password);
      break;
    case "player":
      testConnectionPlayer(server, username, password);
      break;
    default:
      alert("❌ Mode inconnu.");
  }
}

// Charger automatiquement les paramètres au démarrage
window.addEventListener("DOMContentLoaded", loadConnectionSettings);

// --- Tester la connexion au Panel API ---
function testConnection(server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_account_info`;

  fetch(url)
    .then(res => res.json())
    .then(data => {
      if (data && data.user_info) {
        alert(`✅ Connexion réussie : ${data.user_info.username}`);
      } else {
        alert("❌ Connexion échouée.");
      }
    })
    .catch(err => {
      console.error("Erreur de connexion:", err);
      alert("❌ Impossible de tester la connexion.");
    });
}
// --- Charger les catégories ---
function loadCategories(type, server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_${type}_categories`;

  fetch(url)
    .then(res => res.json())
    .then(data => {
      let html = `<h3>📂 Catégories ${type}</h3><ul>`;
      data.forEach(cat => {
        html += `
          <li>
            ${cat.category_name}
            <button onclick="loadPanelCategoryItems('${type}', '${cat.category_id}', '${server}', '${username}', '${password}')">
              ▶️ Voir les flux
            </button>
          </li>
        `;
      });
      html += `</ul>`;
      document.getElementById("filteredResults").innerHTML = html;
    })
    .catch(err => {
      console.error("Erreur de chargement des catégories:", err);
    });
}

// --- Charger les flux d'une catégorie avec mini guide TV ---
function loadPanelCategoryItems(type, category_id, server, username, password) {
  const url = `proxy.php?server=${encodeURIComponent(server)}&user=${username}&pass=${password}&action=get_${type}_streams`;

  fetch(url)
    .then(res => res.json())
    .then(data => {
      const filtered = data.filter(item => String(item.category_id).trim() === String(category_id).trim());
      if (filtered.length === 0) return;

      let html = `<h4 style="margin-top:20px;">📂 Flux pour catégorie ${category_id}</h4>`;
      html += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px;">`;

      filtered.forEach(item => {
        const streamName = item.name || item.stream_display_name || `Flux ${item.stream_id}`;
        const epg = item.epg_listings?.[0]; // première entrée du guide TV si dispo

        html += `
          <div class="streamCard">
            <strong>${streamName}</strong>
            <p>📺 ID: ${item.stream_id}</p>
            ${epg ? `
              <div style="font-size:14px;margin-top:6px;">
                <p>🕒 ${epg.start} → ${epg.end}</p>
                <p>📝 ${epg.title}</p>
                <p>📖 ${epg.description || "Pas de description disponible."}</p>
              </div>
            ` : `<p style="font-size:14px;">📅 Aucun guide TV disponible</p>`}
            <button onclick="playStream('${server}', '${username}', '${password}', '${item.stream_id}')">
              ▶️ Lire
            </button>
            ${item.epg_channel_id ? `
              <button onclick="showFullGuide('${item.epg_channel_id}')" style="margin-top:6px;">
                📆 Voir le guide complet
              </button>
            ` : ""}
          </div>
        `;
      });

      html += `</div>`;
      document.getElementById("filteredResults").insertAdjacentHTML("beforeend", html);
    })
    .catch(err => {
      console.error("Erreur de chargement des flux:", err);
    });
}

// --- Lecture du flux ---
function playStream(server, username, password, stream_id) {
  const videoUrl = `${server}/live/${username}/${password}/${stream_id}.m3u8`;
  const playerBox = document.getElementById("videoPlayerBox");

  // Sauvegarder le flux en cours
  lastStreamInfo = { server, username, password, stream_id };

  // Nettoyer le conteneur
  playerBox.innerHTML = "";

  // Détruire l'ancienne instance HLS si elle existe
  if (currentHls) {
    currentHls.destroy();
    currentHls = null;
  }

  // Créer le titre
  const title = document.createElement("h4");
  title.textContent = `🎬 Lecture du flux ${stream_id}`;
  playerBox.appendChild(title);

  // Créer le lecteur vidéo
  const video = document.createElement("video");
  video.id = "hlsPlayer";
  video.controls = true;
  video.autoplay = true;
  video.style = "width:100%;max-width:800px;border-radius:8px;";
  playerBox.appendChild(video);

  // Lecture avec HLS.js
  if (Hls.isSupported()) {
    currentHls = new Hls();
    currentHls.loadSource(videoUrl);
    currentHls.attachMedia(video);
    currentHls.on(Hls.Events.MANIFEST_PARSED, () => {
      setTimeout(() => video.play(), 300);
    });
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = videoUrl;
    video.addEventListener('loadedmetadata', () => {
      video.play();
    });
  } else {
    playerBox.innerHTML += `<p style="color:red;">❌ Votre navigateur ne supporte pas HLS.</p>`;
  }

  // Ajouter le bouton "Arrêter le flux"
  const stopBtn = document.createElement("button");
  stopBtn.textContent = "🛑 Arrêter le flux";
  stopBtn.style = "margin-top:12px;padding:6px 12px;background:#c0392b;color:#fff;border:none;border-radius:4px;cursor:pointer;";
  stopBtn.onclick = stopStream;
  playerBox.appendChild(stopBtn);
}

// --- Arrêter le flux ---
function stopStream() {
  if (currentHls) {
    currentHls.destroy();
    currentHls = null;
  }
  document.getElementById("videoPlayerBox").innerHTML = "";
}

// --- Revenir au dernier flux ---
function reloadLastStream() {
  if (!lastStreamInfo) {
    alert("📭 Aucun flux en mémoire.");
    return;
  }
  const { server, username, password, stream_id } = lastStreamInfo;
  playStream(server, username, password, stream_id);
}

// --- Afficher le guide complet ---
function showFullGuide(epg_channel_id) {
  const url = `proxy.php?action=get_simple_data_table&epg_id=${epg_channel_id}`;

  fetch(url)
    .then(res => res.json())
    .then(data => {
      if (!data || data.length === 0) {
        alert("📭 Aucun programme trouvé pour ce guide.");
        return;
      }

      let html = `<h4 style="margin-top:20px;">📆 Guide complet pour ${epg_channel_id}</h4>`;
      html += `<ul style="list-style:none;padding-left:0;">`;

      data.forEach(program => {
        html += `
          <li style="margin-bottom:12px;">
            <strong>${program.start} → ${program.end}</strong><br>
            📝 ${program.title}<br>
            📖 ${program.description || "Pas de description."}
          </li>
        `;
      });

      html += `</ul>
        <button onclick="reloadLastStream()" style="margin-top:16px;padding:6px 12px;background:#2980b9;color:#fff;border:none;border-radius:4px;cursor:pointer;">
          📺 Revenir au lecteur
        </button>
      `;

      document.getElementById("videoPlayerBox").innerHTML = html;
    })
    .catch(err => {
      console.error("Erreur de chargement du guide complet:", err);
      alert("❌ Impossible de charger le guide complet.");
    });
}
