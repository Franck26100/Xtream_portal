<?php
$server = $_GET['server'] ?? '';
$user = $_GET['username'] ?? '';
$pass = $_GET['password'] ?? '';
$stream = $_GET['stream'] ?? '';

if (!$server || !$user || !$pass || !$stream) {
  echo "Paramètres manquants.";
  exit;
}

$url = "{$server}/live/{$user}/{$pass}/{$stream}.ts";
?>
<!DOCTYPE html>
<html>
<head>
  <title>Lecteur Xtream</title>
</head>
<body>
  <h2>🎥 Lecture du flux #<?= htmlspecialchars($stream) ?></h2>
  <video controls autoplay width="640">
    <source src="<?= htmlspecialchars($url) ?>" type="video/mp2t">
    Votre navigateur ne supporte pas la vidéo.
  </video>
</body>
</html>
