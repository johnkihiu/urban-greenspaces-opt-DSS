<?php
// ============================================================
// api/auth/me.php
// GET /api/auth/me  — Returns current logged-in user info
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

requireAuth();

sendSuccess([
    'id'       => $_SESSION['user_id'],
    'username' => $_SESSION['username'],
    'role'     => $_SESSION['role'],
], 'Authenticated.');
?>
