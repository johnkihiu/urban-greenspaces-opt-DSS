<?php
// ============================================================
// api/auth/login.php
// POST /api/auth/login
// Body: { email, password }
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendError('Method not allowed.', 405);
}

$body = getBody();
requireFields($body, ['email', 'password']);

$email    = trim($body['email']);
$password = $body['password'];

$conn = getDBConnection();

$stmt = $conn->prepare(
    "SELECT id, username, email, password, role FROM users WHERE email = ?"
);
$stmt->bind_param('s', $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    sendError('Invalid email or password.', 401);
}

$user = $result->fetch_assoc();

if (!password_verify($password, $user['password'])) {
    sendError('Invalid email or password.', 401);
}

// Set session
$_SESSION['user_id']  = $user['id'];
$_SESSION['username'] = $user['username'];
$_SESSION['role']     = $user['role'];

sendSuccess([
    'id'       => $user['id'],
    'username' => $user['username'],
    'email'    => $user['email'],
    'role'     => $user['role'],
], 'Login successful.');

$stmt->close();
$conn->close();
?>
