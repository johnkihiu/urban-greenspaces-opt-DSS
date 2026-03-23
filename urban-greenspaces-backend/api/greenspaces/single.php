<?php
// ============================================================
// api/greenspaces/single.php
// GET    /api/greenspaces/single.php?id=X  — Get one site
// PUT    /api/greenspaces/single.php?id=X  — Update site (auth)
// DELETE /api/greenspaces/single.php?id=X  — Delete site (admin)
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

$conn   = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int) $_GET['id'] : 0;

if ($id <= 0) {
    sendError('Invalid or missing site ID.');
}

// ── GET: Fetch single green space ────────────────────────────
if ($method === 'GET') {
    $stmt = $conn->prepare("
        SELECT gs.*, u.username AS created_by_name
        FROM green_spaces gs
        LEFT JOIN users u ON gs.created_by = u.id
        WHERE gs.id = ?
    ");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        sendError('Green space not found.', 404);
    }

    sendSuccess($result->fetch_assoc(), 'Green space retrieved.');
}

// ── PUT: Update a green space ────────────────────────────────
if ($method === 'PUT') {
    requireAuth();

    $body = getBody();

    // Fetch existing record first
    $existing = $conn->query("SELECT * FROM green_spaces WHERE id = $id");
    if ($existing->num_rows === 0) sendError('Site not found.', 404);
    $site = $existing->fetch_assoc();

    // Only creator or admin can edit
    if ($_SESSION['role'] !== 'admin' && $site['created_by'] != $_SESSION['user_id']) {
        sendError('You can only edit your own sites.', 403);
    }

    $name              = sanitize($conn, $body['name']              ?? $site['name']);
    $description       = sanitize($conn, $body['description']       ?? $site['description']);
    $latitude          = (float) ($body['latitude']          ?? $site['latitude']);
    $longitude         = (float) ($body['longitude']         ?? $site['longitude']);
    $area_sqm          = (float) ($body['area_sqm']          ?? $site['area_sqm']);
    $space_type        = in_array($body['space_type'] ?? '', ['park','garden','forest','wetland','greenway','other'])
                         ? $body['space_type'] : $site['space_type'];
    $env_score         = max(0, min(100, (float) ($body['env_score']         ?? $site['env_score'])));
    $population_served = max(0, (int)   ($body['population_served'] ?? $site['population_served']));
    $cost_millions     = max(0, (float) ($body['cost_millions']     ?? $site['cost_millions']));
    $status            = in_array($body['status'] ?? '', ['active','inactive','proposed'])
                         ? $body['status'] : $site['status'];

    $stmt = $conn->prepare("
        UPDATE green_spaces
        SET name=?, description=?, latitude=?, longitude=?, area_sqm=?,
            space_type=?, env_score=?, population_served=?, cost_millions=?, status=?
        WHERE id=?
    ");
    $stmt->bind_param(
        'ssdddssidsi',
        $name, $description, $latitude, $longitude, $area_sqm,
        $space_type, $env_score, $population_served, $cost_millions, $status, $id
    );

    if ($stmt->execute()) {
        sendSuccess(['id' => $id], 'Green space updated successfully.');
    } else {
        sendError('Update failed: ' . $conn->error, 500);
    }
}

// ── DELETE: Remove a green space ─────────────────────────────
if ($method === 'DELETE') {
    requireAdmin();

    $stmt = $conn->prepare("DELETE FROM green_spaces WHERE id = ?");
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        if ($stmt->affected_rows === 0) sendError('Site not found.', 404);
        sendSuccess([], 'Green space deleted.');
    } else {
        sendError('Delete failed: ' . $conn->error, 500);
    }
}

sendError('Method not allowed.', 405);
?>
