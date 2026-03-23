<?php
// ============================================================
// api/reports/index.php
// GET  /api/reports/         — List reports (auth required)
// POST /api/reports/         — Submit a new report
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

$conn   = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

// ── GET: List reports ────────────────────────────────────────
if ($method === 'GET') {
    requireAuth();

    $green_space_id = isset($_GET['site_id']) ? (int) $_GET['site_id'] : null;
    $status         = isset($_GET['status'])
                      ? sanitize($conn, $_GET['status']) : null;

    $where = [];
    $params = [];
    $types  = '';

    if ($green_space_id) {
        $where[]  = 'r.green_space_id = ?';
        $params[] = $green_space_id;
        $types   .= 'i';
    }
    if ($status) {
        $where[]  = 'r.status = ?';
        $params[] = $status;
        $types   .= 's';
    }

    // Public users only see their own reports
    if ($_SESSION['role'] === 'public') {
        $where[]  = 'r.submitted_by = ?';
        $params[] = $_SESSION['user_id'];
        $types   .= 'i';
    }

    $sql = "
        SELECT r.*, gs.name AS site_name, u.username AS submitted_by_name
        FROM reports r
        LEFT JOIN green_spaces gs ON r.green_space_id = gs.id
        LEFT JOIN users u ON r.submitted_by = u.id
    ";
    if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
    $sql .= ' ORDER BY r.created_at DESC';

    $stmt = $conn->prepare($sql);
    if ($params) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $result  = $stmt->get_result();
    $reports = [];
    while ($row = $result->fetch_assoc()) {
        $reports[] = $row;
    }

    sendSuccess($reports, 'Reports retrieved.');
}

// ── POST: Submit report ──────────────────────────────────────
if ($method === 'POST') {
    // Reports can be submitted without auth (public submissions)
    $isMultipart = strpos($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') !== false;

    if ($isMultipart) {
        $body = $_POST;
    } else {
        $body = getBody();
    }

    requireFields($body, ['title', 'description']);

    $green_space_id  = isset($body['green_space_id']) ? (int) $body['green_space_id'] : null;
    $title           = sanitize($conn, $body['title']);
    $description     = sanitize($conn, $body['description']);
    $report_type     = in_array($body['report_type'] ?? '', ['maintenance','pollution','vandalism','suggestion','other'])
                       ? $body['report_type'] : 'other';
    $submitted_by    = $_SESSION['user_id'] ?? null;
    $attachment_path = null;

    // Handle optional file upload
    if (!empty($_FILES['attachment']) && $_FILES['attachment']['error'] === UPLOAD_ERR_OK) {
        $allowed_ext  = ['jpg','jpeg','png','gif','pdf'];
        $ext          = strtolower(pathinfo($_FILES['attachment']['name'], PATHINFO_EXTENSION));

        if (!in_array($ext, $allowed_ext)) {
            sendError('Invalid file type. Allowed: jpg, jpeg, png, gif, pdf.');
        }
        if ($_FILES['attachment']['size'] > 5 * 1024 * 1024) {
            sendError('File too large. Max 5MB.');
        }

        $upload_dir  = __DIR__ . '/../../uploads/reports/';
        $filename    = uniqid('rpt_', true) . '.' . $ext;
        $upload_path = $upload_dir . $filename;

        if (move_uploaded_file($_FILES['attachment']['tmp_name'], $upload_path)) {
            $attachment_path = 'uploads/reports/' . $filename;
        }
    }

    $stmt = $conn->prepare("
        INSERT INTO reports
            (green_space_id, submitted_by, title, description, report_type, attachment_path)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    $stmt->bind_param('iissss',
        $green_space_id, $submitted_by, $title, $description, $report_type, $attachment_path
    );

    if ($stmt->execute()) {
        sendSuccess(['id' => $conn->insert_id], 'Report submitted successfully.', 201);
    } else {
        sendError('Failed to submit report: ' . $conn->error, 500);
    }
}

sendError('Method not allowed.', 405);
?>
