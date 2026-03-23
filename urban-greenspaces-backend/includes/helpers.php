<?php
// ============================================================
// includes/helpers.php
// Urban Green Space DSS — Shared Utility Functions
// ============================================================

require_once __DIR__ . '/../config/database.php';

// ── CORS & Content-Type ─────────────────────────────────────
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// ── Session ─────────────────────────────────────────────────
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// ── JSON Response Helpers ────────────────────────────────────
function sendSuccess($data = [], $message = 'Success', $code = 200) {
    http_response_code($code);
    echo json_encode(['success' => true, 'message' => $message, 'data' => $data]);
    exit;
}

function sendError($message = 'An error occurred.', $code = 400) {
    http_response_code($code);
    echo json_encode(['success' => false, 'message' => $message]);
    exit;
}

// ── Auth Guards ──────────────────────────────────────────────
function requireAuth() {
    if (empty($_SESSION['user_id'])) {
        sendError('Unauthorized. Please log in.', 401);
    }
}

function requireAdmin() {
    requireAuth();
    if ($_SESSION['role'] !== 'admin') {
        sendError('Forbidden. Admins only.', 403);
    }
}

// ── Input Helpers ────────────────────────────────────────────
function sanitize($conn, $value) {
    return $conn->real_escape_string(trim((string)$value));
}

function getBody() {
    $raw  = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function requireFields(array $data, array $fields) {
    foreach ($fields as $field) {
        if (!isset($data[$field]) || $data[$field] === '') {
            sendError("Missing required field: {$field}");
        }
    }
}
?>
