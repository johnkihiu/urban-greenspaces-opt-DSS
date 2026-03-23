<?php
// ============================================================
// api/optimization/history.php
// GET /api/optimization/history — List past optimization runs
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendError('Method not allowed.', 405);
}

$conn = getDBConnection();

$limit  = min((int) ($_GET['limit'] ?? 20), 100);
$offset = (int) ($_GET['offset'] ?? 0);

$stmt = $conn->prepare("
    SELECT r.*, u.username AS run_by_name
    FROM optimization_runs r
    LEFT JOIN users u ON r.run_by = u.id
    ORDER BY r.ran_at DESC
    LIMIT ? OFFSET ?
");
$stmt->bind_param('ii', $limit, $offset);
$stmt->execute();
$result = $stmt->get_result();

$runs = [];
while ($row = $result->fetch_assoc()) {
    $row['selected_sites'] = json_decode($row['selected_sites'], true);
    $runs[] = $row;
}

sendSuccess($runs, 'Optimization history retrieved.');
$conn->close();
?>
