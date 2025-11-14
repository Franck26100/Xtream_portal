// Variables globales pour le lecteur
let currentHls = null;       // instance HLS en cours
let lastStreamInfo = null;   // mémorisation du dernier flux

// Fonction principale de lecture
function playStream2(server, username, password, stream_id) {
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
      setTimeout(() => video.play(), 300); // petit délai pour buffer
    });
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    // Fallback natif (Safari, iOS)
    video.src = videoUrl;
    video.addEventListener('loadedmetadata', () => {
      video.play();
    });
  } else {
    playerBox.innerHTML += `<p class="error" style="color:red;">❌ Votre navigateur ne supporte pas HLS.</p>`;
  }

  // Ajouter le bouton "Arrêter le flux"
  const stopBtn = document.createElement("button");
  stopBtn.textContent = "🛑 Arrêter le flux";
  stopBtn.style = "margin-top:12px;padding:6px 12px;background:#c0392b;color:#fff;border:none;border-radius:4px;cursor:pointer;";
  stopBtn.onclick = stopStream;
  playerBox.appendChild(stopBtn);
}
// Fonction pour arrêter le flux
function stopStream() {
  const video = document.getElementById("videoPlayer");
  if (!video) {
    console.error("videoPlayer introuvable !");
    return;
  }

  // Arrêter la vidéo
  video.pause();
  video.currentTime = 0;

  // Retirer l’indicateur du flux actif
  document.querySelectorAll(".stream-item").forEach(el => el.classList.remove("active"));
}
// Fonction pour relancer le dernier flux
function reloadLastStream() {
  if (!lastStreamInfo) {
    alert("📭 Aucun flux en mémoire.");
    return;
  }

  const { server, username, password, stream_id } = lastStreamInfo;
  playStream(server, username, password, stream_id);
}
// Fonction pour afficher le guide complet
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
function playStream(url, labelElement) {
  const video = document.getElementById("videoPlayer");
  if (!video) {
    console.error("videoPlayer introuvable !");
    return;
  }

  // Retirer l’indicateur des autres flux
  document.querySelectorAll(".stream-item").forEach(el => el.classList.remove("active"));

  // Ajouter l’indicateur sur le flux cliqué
  if (labelElement) {
    labelElement.classList.add("active");
  }

  if (Hls.isSupported()) {
    const hls = new Hls();
    hls.loadSource(url);
    hls.attachMedia(video);
    video.play();
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url;
    video.play();
  } else {
    alert("Votre navigateur ne supporte pas HLS.");
  }
}

