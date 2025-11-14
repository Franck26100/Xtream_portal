// --- Fonctions Get.php avancées ---

function executeSelectedCallGetPHP() {
    const server = document.getElementById("server").value.trim();
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();
    const call = document.getElementById("callSelector").value;
  
    const resultBox = document.getElementById("apiCallResult");
    const filteredBox = document.getElementById("filteredResults");
  
    resultBox.innerHTML = "⏳ Appel GET.PHP en cours...";
    filteredBox.innerHTML = "";
  
    let url = `${server}/get.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`;
    if (call.includes("m3u")) {
      url += `&type=m3u`;
    } else if (call.includes("epg")) {
      url = `${server}/xmltv.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`;
    } else if (call.includes("logo")) {
      url = `${server}/images/${encodeURIComponent(username)}.png`;
    }
  
    // Activer la case Get.php si succès (on affiche juste le lien)
    const getIcon = document.getElementById("apiGetIcon");
    const getCb   = document.getElementById("apiGet");
    if (getIcon) getIcon.textContent = "✅";
    if (getCb)   getCb.checked = true;
  
    resultBox.innerHTML = `<a href="${url}" target="_blank">${url}</a>`;
  }
  