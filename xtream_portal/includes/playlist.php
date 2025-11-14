<?php
header('Content-Type: application/x-mpegurl');
$server = $_GET['server'] ?? '';
$user = $_GET['username'] ?? '';
$pass = $_GET['password'] ?? '';
$type = $_GET['type'] ?? 'live';

if (!$server || !$user || !$pass) {
  echo "#Erreur : paramètres manquants";
  exit;
}

echo "#EXTM3U\n";
echo "# Playlist générée par Xtream Portal\n";
echo "{$server}/get.php?username={$user}&password={$pass}&type={$type}&output=mpegts\n";
?>
