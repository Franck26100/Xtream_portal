<?php
// En-têtes CORS globaux
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

// Fonction safeGet avec cURL
function safeGet($url, $isStream = false) {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);

    // User-Agent et Referer personnalisés
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        "User-Agent: VLC/3.0.0",
        "Referer: http://localhost/"
    ]);

    $res = curl_exec($ch);
    curl_close($ch);

    // Si flux vidéo brut, on renvoie tel quel
    if ($isStream) return $res;

    // Si réponse HTML (page d’erreur), on considère invalide
    if ($res !== false && (stripos($res, '<!DOCTYPE') !== false || stripos($res, '<html') !== false)) {
        return false;
    }

    return $res;
}

// Récupération des paramètres
$server = $_GET['server'] ?? '';
$user   = $_GET['user'] ?? '';
$pass   = $_GET['pass'] ?? '';
$action = $_GET['action'] ?? '';

if (!$server || !$user || !$pass || !$action) {
    echo json_encode(['error' => 'Paramètres manquants']);
    exit;
}

$server = rtrim($server, '/');
$apiUrl = "$server/player_api.php?username=$user&password=$pass";

// Dispatcher des actions
switch ($action) {
    case 'account_info':
        $response = safeGet($apiUrl);
        $data = json_decode($response, true);
        if (!$data || !isset($data['user_info'])) {
            echo json_encode(['error' => 'Réponse invalide']);
            exit;
        }
        $info = $data['user_info'];
        $serverInfo = $data['server_info'] ?? [];
        $created = isset($info['created_at']) ? date('Y-m-d H:i:s', $info['created_at']) : null;
        $expire  = isset($info['exp_date']) ? date('Y-m-d H:i:s', $info['exp_date']) : null;
        $allowed = $info['allowed_output_formats'] ?? [];

        echo json_encode([
            'username' => $info['username'] ?? '',
            'status'   => $info['status'] ?? '',
            'created_at' => $created,
            'exp_date'   => $expire,
            'ip'         => $info['ip'] ?? '',
            'max_connections' => $info['max_connections'] ?? '',
            'allowed_output_formats' => $allowed,
            'server_url' => $serverInfo['url'] ?? $server,
            'server_port' => $serverInfo['port'] ?? ''
        ]);
        break;

    case 'get_live_streams':
    case 'get_vod_streams':
    case 'get_series':
        echo safeGet("$apiUrl&action=$action");
        break;

    case 'get_categories':
        $url = "$server/player_api.php?username=$user&password=$pass&action=get_live_categories";
        $raw = safeGet($url);
        $data = $raw ? json_decode($raw, true) : null;
        echo $data ? json_encode($data, JSON_UNESCAPED_UNICODE)
                   : json_encode(['error' => 'Impossible de récupérer les catégories']);
        break;

    case 'get_streams_by_category':
        $categories = [];
        $input = json_decode(file_get_contents("php://input"), true);
        if (is_array($input) && isset($input['categories'])) {
            $categories = $input['categories'];
        } elseif (isset($_GET['categories'])) {
            $categories = explode(',', $_GET['categories']);
        }

        if (empty($categories)) {
            echo json_encode(["error" => "Aucune catégorie fournie"]);
            break;
        }

        $allStreams = [];
        foreach ($categories as $catId) {
            $url = "$server/player_api.php?username=$user&password=$pass&action=get_live_streams&category_id=" . urlencode($catId);
            $response = safeGet($url);
            if ($response) {
                $streams = json_decode($response, true);
                if (is_array($streams)) {
                    $allStreams = array_merge($allStreams, $streams);
                }
            }
        }
        echo json_encode($allStreams);
        break;

    case 'get_epg':
        $url = "$server/xmltv.php?username=$user&password=$pass";
        $xml = safeGet($url);
        if ($xml) {
            header("Content-Type: application/xml");
            echo $xml;
        } else {
            echo json_encode(['error' => 'Impossible de récupérer l’EPG']);
        }
        break;

    case 'get_timeshift':
        $streamId = $_GET['stream_id'] ?? '';
        $start    = $_GET['start'] ?? '';
        $duration = $_GET['duration'] ?? '';
        if (!$streamId || !$start || !$duration) {
            echo json_encode(['error' => 'Paramètres manquants pour timeshift']);
            exit;
        }
        $url = "$server/timeshift.php?username=$user&password=$pass&stream=$streamId&start=$start&duration=$duration";
        $ts = safeGet($url, true);
        if ($ts) {
            header("Content-Type: video/mp2t");
            echo $ts;
        } else {
            echo json_encode(['error' => 'Impossible de récupérer le flux timeshift']);
        }
        break;

    default:
        echo json_encode(['error' => 'Action non reconnue']);
        break;
}
