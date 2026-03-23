<?php
// ============================================================
// api/reports/single.php
// GET    /api/reports/single.php?id=X — Get one report
// PUT    /api/reports/single.php?id=X — Update status (admin)
// DELETE /api/reports/single.php?id=X — Delete (admin)
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

$conn   = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int) $_GET['id'] : 0;

if ($id <= 0) sendError('Invalid report ID.');

if ($method === 'GET') {
    requireAuth();
    $stmt = $conn->prepare("
        SELECT r.*, gs.name AS site_name, u.username AS submitted_by_name
        FROM reports r
        LEFT JOIN green_spaces gs ON r.green_space_id = gs.id
        LEFT JOIN users u ON r.submitted_by = u.id
        WHERE r.id = ?
    ");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($result->num_rows === 0) sendError('Report not found.', 404);
    sendSuccess($result->fetch_assoc(), 'Report retrieved.');
}

if ($method === 'PUT') {
    requireAdmin();
    $body   = getBody();
    $status = in_array($body['status'] ?? '', ['pending','reviewed','resolved'])
              ? $body['status'] : null;

    if (!$status) sendError('Provide a valid status: pending, reviewed, resolved.');

    $stmt = $conn->prepare("UPDATE reports SET status = ? WHERE id = ?");
    $stmt->bind_param('si', $status, $id);
    if ($stmt->execute()) {
        sendSuccess(['id' => $id, 'status' => $status], 'Report updated.');
    } else {
        sendError('Update failed.', 500);
    }
}

if ($method === 'DELETE') {
    requireAdmin();
    $stmt = $conn->prepare("DELETE FROM reports WHERE id = ?");
    $stmt->bind_param('i', $id);
    if ($stmt->execute()) {
        sendSuccess([], 'Report deleted.');
    } else {
        sendError('Delete failed.', 500);
    }
}

sendError('Method not allowed.', 405);
?>
