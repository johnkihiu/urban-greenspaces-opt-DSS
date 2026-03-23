<?php
// ============================================================
// api/auth/register.php
// POST /api/auth/register
// Body: { username, email, password, role? }
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendError('Method not allowed.', 405);
}

$body = getBody();
requireFields($body, ['username', 'email', 'password']);

$username = trim($body['username']);
$email    = trim($body['email']);
$password = $body['password'];
$role     = in_array($body['role'] ?? '', ['admin','analyst','public'])
            ? $body['role'] : 'public';

// Basic validation
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendError('Invalid email address.');
}
if (strlen($password) < 8) {
    sendError('Password must be at least 8 characters.');
}
if (strlen($username) < 3) {
    sendError('Username must be at least 3 characters.');
}

$conn = getDBConnection();

// Check duplicates
$check = $conn->prepare("SELECT id FROM users WHERE email = ? OR username = ?");
$check->bind_param('ss', $email, $username);
$check->execute();
$check->store_result();

if ($check->num_rows > 0) {
    sendError('Email or username already registered.');
}
$check->close();

// Hash password & insert
$hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);

$stmt = $conn->prepare(
    "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)"
);
$stmt->bind_param('ssss', $username, $email, $hash, $role);

if ($stmt->execute()) {
    $userId = $conn->insert_id;
    sendSuccess(
        ['id' => $userId, 'username' => $username, 'email' => $email, 'role' => $role],
        'Registration successful.',
        201
    );
} else {
    sendError('Registration failed. Please try again.', 500);
}

$stmt->close();
$conn->close();
?>
