<?php
// ============================================================
// api/auth/logout.php
// POST /api/auth/logout
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

session_destroy();
sendSuccess([], 'Logged out successfully.');
?>
