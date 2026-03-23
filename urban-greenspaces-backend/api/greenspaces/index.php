<?php
// ============================================================
// api/greenspaces/index.php
// GET    /api/greenspaces/        — List all sites
// POST   /api/greenspaces/        — Create a new site (auth required)
//
// Aligned to frontend fields:
//   name, env_score, population_served, cost_millions
//   + latitude, longitude, description, space_type, area_sqm
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

$conn   = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

// ── GET: List all green spaces ───────────────────────────────
if ($method === 'GET') {
    $status = isset($_GET['status']) ? sanitize($conn, $_GET['status']) : null;

    if ($status) {
        $sql  = "SELECT gs.*, u.username AS created_by_name
                 FROM green_spaces gs
                 LEFT JOIN users u ON gs.created_by = u.id
                 WHERE gs.status = ?
                 ORDER BY gs.created_at DESC";
        $stmt = $conn->prepare($sql);
        $stmt->bind_param('s', $status);
    } else {
        $sql  = "SELECT gs.*, u.username AS created_by_name
                 FROM green_spaces gs
                 LEFT JOIN users u ON gs.created_by = u.id
                 ORDER BY gs.created_at DESC";
        $stmt = $conn->prepare($sql);
    }

    $stmt->execute();
    $result = $stmt->get_result();
    $sites  = [];

    while ($row = $result->fetch_assoc()) {
        $sites[] = $row;
    }

    sendSuccess($sites, 'Green spaces retrieved.');
}

// ── POST: Add a new site ─────────────────────────────────────
if ($method === 'POST') {
    requireAuth();

    $body = getBody();
    requireFields($body, ['name', 'latitude', 'longitude', 'env_score', 'population_served', 'cost_millions']);

    $name               = sanitize($conn, $body['name']);
    $description        = sanitize($conn, $body['description'] ?? '');
    $latitude           = (float) $body['latitude'];
    $longitude          = (float) $body['longitude'];
    $area_sqm           = (float) ($body['area_sqm'] ?? 0);
    $space_type         = in_array($body['space_type'] ?? '', ['park','garden','forest','wetland','greenway','other'])
                          ? $body['space_type'] : 'park';
    $env_score          = max(0, min(100, (float) $body['env_score']));
    $population_served  = max(0, (int) $body['population_served']);
    $cost_millions      = max(0, (float) $body['cost_millions']);
    $status             = in_array($body['status'] ?? '', ['active','inactive','proposed'])
                          ? $body['status'] : 'proposed';
    $created_by         = $_SESSION['user_id'];

    // Validate coordinates
    if ($latitude < -90 || $latitude > 90 || $longitude < -180 || $longitude > 180) {
        sendError('Invalid latitude or longitude values.');
    }

    $stmt = $conn->prepare("
        INSERT INTO green_spaces
            (name, description, latitude, longitude, area_sqm, space_type,
             env_score, population_served, cost_millions, status, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->bind_param(
        'ssdddssidsi',
        $name, $description, $latitude, $longitude, $area_sqm, $space_type,
        $env_score, $population_served, $cost_millions, $status, $created_by
    );

    if ($stmt->execute()) {
        $id = $conn->insert_id;
        sendSuccess(['id' => $id, 'name' => $name], 'Green space added successfully.', 201);
    } else {
        sendError('Failed to add green space: ' . $conn->error, 500);
    }
}

sendError('Method not allowed.', 405);
?>
