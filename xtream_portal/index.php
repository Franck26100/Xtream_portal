<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Xtream Panel</title>
  <link id="theme" rel="stylesheet" href="/xtream_portal/assets/xtream-style.min.css?v=1.2" />

  <!-- Tes scripts existants (ne changent pas) -->
  <script src="scripts/api_server_reuni.js?v=1.8"></script>
  <script src="scripts/panel_api.js?v=1.0"></script>
  <script src="scripts/player_api.js"></script>
  <script src="scripts/getPHP_api.js"></script>
  <script src="scripts/player.js?v=1.1"></script>
  <script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>
  <script src="scripts/M3u-workflow.js?v=1.2"></script>
  <!-- Gestion du site -->
  <script src="scripts/site_manager.js?v=1.9.9" defer></script>
</head>
<body>

  <!-- Barre d’onglets -->
  <div id="tabBar">
    <button class="tab-button active" data-tab="home" onclick="openTab('home')">🏠 Accueil</button>
    <button class="tab-button" data-tab="settings" onclick="openTab('settings')">⚙️ Paramètres</button>
    <button id="addTabBtn" class="tab-button" onclick="createDynamicTab()">➕ Nouvel onglet</button>
  </div>

  <!-- Conteneur des onglets -->
  <div id="tabContainer">

    <!-- Onglet Accueil -->
    <div id="home" class="tab-content" style="display:block;">
      <h2>Bienvenue sur ton Panel IPTV</h2>

      <!-- Encadré Test de connexion -->
      <div style="border:1px solid #ccc;padding:12px;border-radius:8px;width:100%;margin-top:20px;">
        <h4>🔑 Options de test de connexion</h4>

        <label>Serveur :</label>
        <input type="text" id="serverInput" placeholder="http://ton-serveur:port" style="width:25%;margin-bottom:8px;">

        <label>Utilisateur :</label>
        <input type="text" id="userInput" placeholder="Nom d'utilisateur" style="width:15%;margin-bottom:8px;">

        <label>Mot de passe :</label>
        <input type="text" id="passInput" placeholder="Mot de passe" style="width:15%;margin-bottom:8px;">

        <label>Mode :</label>
        <select id="connectionMode" style="width:15%;padding:6px;border-radius:4px;margin-bottom:10px;">
          <option value="auto">Auto</option>
          <option value="get">Get.php</option>
          <option value="panel">Panel_API</option>
          <option value="player">Player_API</option>
          <option value="apiPhp">Api</option>
        </select>

        <!-- 🔹 Deux encadrés côte à côte -->
        <div style="display:flex;gap:20px;margin-top:20px;flex-wrap:wrap;">

          <!-- Encadré API supportées -->
          <div style="flex:1;border:1px solid #ccc;padding:12px;border-radius:8px;min-width:300px;">
            <h4>🖥️ API supportées par le serveur</h4>
            <div><span class="error" id="apiGetIcon">❌</span><input type="checkbox" id="apiGet" disabled> Get.php</div>
            <div><span class="error" id="apiPanelIcon">❌</span><input type="checkbox" id="apiPanel" disabled> Panel_API</div>
            <div><span class="error" id="apiPlayerIcon">❌</span><input type="checkbox" id="apiPlayer" disabled> Player_API</div>
            <div><span class="error" id="apiOtherIcon">❌</span><input type="checkbox" id="apiOther" disabled> Autres API</div>
            <div><span class="error" id="apiXmltvIcon">❌</span><input type="checkbox" id="apiXmltv" disabled> XMLTV (EPG)</div>
            <div><span class="error" id="apiTimeshiftIcon">❌</span><input type="checkbox" id="apiTimeshift" disabled> Timeshift</div>
            <div><span class="error" id="apiPhpIcon">❌</span><input type="checkbox" id="apiPhp" disabled> API.php</div>
            <button onclick="runConnectionTest()" 
              style="padding:6px 12px;border:none;border-radius:4px;cursor:pointer;background:#27ae60;color:#fff;margin-top:10px;">
              Tester la connexion
            </button>
            <!-- Barre de progression -->
            <div id="progressContainer" style="width:100%;background:#eee;border-radius:6px;margin-top:10px;display:none;">
              <div id="progressBar" style="width:0%;height:12px;background:#4caf50;border-radius:6px;"></div>
              </div>
          </div>

          <!-- Encadré Infos utilisateur & serveur -->
          <div style="flex:1;border:1px solid #ccc;padding:12px;border-radius:8px;min-width:300px;">
            <h4>👤 Infos utilisateur & serveur</h4>
            <p><strong>Utilisateur :</strong> <span id="infoUsername">-</span></p>
            <p><strong>Status :</strong> <span id="infoStatus">-</span></p>
            <p><strong>Date création :</strong> <span id="infoCreated">-</span></p>
            <p><strong>Date expiration :</strong> <span id="infoExpire">-</span></p>
            <p><strong>IP :</strong> <span id="infoIp">-</span></p>
            <p><strong>Connexions max :</strong> <span id="infoMaxConn">-</span></p>
            <p><strong>Formats supportés :</strong> <span id="infoFormats">-</span></p>
            <p><strong>Serveur :</strong> <span id="infoServerUrl">-</span></p>
            <p><strong>Port :</strong> <span id="infoServerPort">-</span></p>
          </div>
        </div>
      </div>

      <!-- Encadré diagnostic -->
      <div style="border:1px solid #ccc;padding:12px;border-radius:8px;width:100%;margin-top:20px;">
        <h4>🧾 Diagnostic API (réponse brute)</h4>
        <pre id="apiDiagnosticBox" style="background:#f9f9f9;padding:10px;border-radius:6px;overflow:auto;max-height:200px;">
          (aucune donnée pour le moment)
        </pre>
      </div>
    </div>

    <!-- Onglet Paramètres -->
    <div id="settings" class="tab-content" style="display:none;">

      <!-- Encadré Thèmes -->
      <div style="border:1px solid #ccc;padding:12px;border-radius:8px;width:100%;margin-bottom:20px;">
        <h3>🎨 Thèmes disponibles</h3>
        <p>Choisis ton thème :</p>
        <button id="themeToggleBtn" onclick="toggleTheme()">🌗 Basculer sombre / clair</button>
      </div>

      <!-- Encadré Gestion des onglets -->
      <div style="border:1px solid #ccc;padding:12px;border-radius:8px;width:100%;">
        <h3>🗂️ Gestion des onglets</h3>
        <p>Créer, renommer, supprimer. Accueil et Paramètres sont verrouillés.</p>

        <div style="margin-bottom:12px;">
          <button onclick="createDynamicTab()">➕ Créer un nouvel onglet</button>
        </div>

        <ul id="tabList"></ul>
      </div>
    </div>

    <!-- Les onglets serveurs seront ajoutés ici dynamiquement -->
  </div>
  
</body>
</html>
