<?php 
header('Content-Type: application/json'); 
$server = $_GET['server'] ?? ''; 
$user = $_GET['user'] ?? ''; 
$pass = $_GET['pass'] ?? ''; 
$action = $_GET['action'] ?? ''; 
if (!$server || !$user || !$pass || !$action) { 
    echo json_encode(['error' => 'Paramètres manquants']); 
    exit; 
} 
$server = rtrim($server, '/'); 
$apiUrl = "$server/player_api.php?username=$user&password=$pass"; 
function safeGet($url) { 
    $opts = ['http' => ['method' => 'GET', 'header' => 'User-Agent: XtreamPanel']]; 
    $ctx = stream_context_create($opts); 
    $res = @file_get_contents($url, false, $ctx); 
    // ✅ Bloc ajouté : gestion des réponses HTML (pages d’erreur IIS/Apache) 
    if ($res !== false && (stripos($res, '<!DOCTYPE') !== false || stripos($res, '<html') !== false)) { 
        return false; 
    } 
    return $res; 
} 
switch ($action) { 
    case 'account_info': $response = safeGet($apiUrl); 
    $data = json_decode($response, true); 
    if (!$data || !isset($data['user_info'])) { 
        echo json_encode(['error' => 'Réponse invalide']); 
        exit; 
    } 
    $info = $data['user_info']; 
    $serverInfo = $data['server_info'] ?? []; 
    $created = isset($info['created_at']) ? date('Y-m-d H:i:s', $info['created_at']) : null; 
    $expire = isset($info['exp_date']) ? date('Y-m-d H:i:s', $info['exp_date']) : null; 
    $allowed = $info['allowed_output_formats'] ?? []; 
    // 🔹 Déduction des APIs supportées 
    $supportedApis = [ 'player_api' => true, 'panel_api' => !empty($serverInfo), 'get_php' => in_array('m3u8', $allowed) || in_array('ts', $allowed), 'api' => in_array('json', $allowed), 'xmltv' => (bool) safeGet("$server/xmltv.php?username=$user&password=$pass"), 'timeshift' => (bool) safeGet("$server/timeshift.php?username=$user&password=$pass") ]; 
    echo json_encode([ 'username' => $info['username'] ?? '', 'status' => $info['status'] ?? '', 'created_at' => $created, 'exp_date' => $expire, 'ip' => $info['ip'] ?? '', 'max_connections' => $info['max_connections'] ?? '', 'allowed_output_formats' => $allowed, 'server_url' => $serverInfo['url'] ?? $server, 'server_port' => $serverInfo['port'] ?? '', 'supportedApis' => $supportedApis]);
break; 
case 'get_live_streams': 
    case 'get_vod_streams': 
        case 'get_series': echo safeGet("$apiUrl&action=$action"); 
        break; 
        case 'check_apis': $results = [ 'player_api' => false, 'panel_api' => false, 'get_php' => false, 'api' => false, 'xmltv' => false, 'timeshift' => false ]; 
        // Test Player API 
        $playerRes = safeGet("$server/player_api.php?username=$user&password=$pass"); 
        if ($playerRes && strpos($playerRes, 'user_info') !== false) { 
            $results['player_api'] = true; 
        } // Test Panel API 
        $panelRes = safeGet("$server/panel_api.php?username=$user&password=$pass&action=servers"); 
        $results['panel_api'] = $panelRes && json_decode($panelRes, true); 
        // Test Get.php 
        $results['get_php'] = (bool) safeGet("$server/get.php"); 
        // Test API.php 
        $results['api'] = (bool) safeGet("$server/api.php?username=$user&password=$pass"); 
        // Test XMLTV 
        $results['xmltv'] = (bool) safeGet("$server/xmltv.php?username=$user&password=$pass"); 
        // Test Timeshift 
        $results['timeshift'] = (bool) safeGet("$server/timeshift.php?username=$user&password=$pass"); 
        echo json_encode($results); 
        break; 
        case 'get_supported_categories': 
            $results = []; 
            foreach (['get_live_streams', 'get_vod_streams', 'get_series'] as $catAction) { 
                $res = safeGet("$apiUrl&action=$catAction"); 
                $json = json_decode($res, true); 
                $results[$catAction] = is_array($json) && count($json) > 0; 
            } 
            echo json_encode([ 'get_live_streams' => $results['get_live_streams'], 'get_vod_streams' => $results['get_vod_streams'], 'get_series' => $results['get_series'] ]); 
            break; 
            case 'get_live_categories': 
                case 'get_vod_categories': 
                    case 'get_series_categories': 
                        case 'get_series_info': 
                            case 'get_epg': $url = "$server/xmltv.php?username=$user&password=$pass"; 
                            $xml = safeGet($url); 
                            if ($xml) { 
                                echo $xml; // ⚠️ renvoie du XML brut 
                            } 
                            else { 
                                echo json_encode(['error' => 'Impossible de récupérer l’EPG']); 
                            } 
                            break; 
                            case 'get_timeshift': $streamId = $_GET['stream_id'] ?? ''; 
                            $start = $_GET['start'] ?? ''; 
                            $duration = $_GET['duration'] ?? ''; 
                            if (!$streamId || !$start || !$duration) { echo json_encode(['error' => 'Paramètres manquants pour timeshift']); exit; } $url = "$server/timeshift.php?username=$user&password=$pass&stream=$streamId&start=$start&duration=$duration"; $ts = safeGet($url); if ($ts) { echo $ts; // ⚠️ flux brut TS } else { echo json_encode(['error' => 'Impossible de récupérer le flux timeshift']); } break; case 'get_short_epg': $param = ''; if ($action === 'get_series_info') { $param = "&series_id=" . urlencode($_GET['series_id'] ?? ''); } elseif ($action === 'get_short_epg') { $param = "&stream_id=" . urlencode($_GET['stream_id'] ?? ''); } $url = "$server/panel_api.php?username=$user&password=$pass&action=$action$param"; echo safeGet($url); break; default: echo json_encode(['error' => 'Action non reconnue']); break; }