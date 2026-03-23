<?php
// ============================================================
// scripts/seed_admin.php
// Run ONCE via CLI or browser to create the default admin user
// Usage: php scripts/seed_admin.php
// ============================================================

require_once __DIR__ . '/../config/database.php';

$conn     = getDBConnection();
$username = 'admin';
$email    = 'admin@greenspacedss.local';
$password = 'Admin@1234';   // ← Change this before production
$role     = 'admin';

// Check if already exists
$check = $conn->query("SELECT id FROM users WHERE email = '$email'");
if ($check->num_rows > 0) {
    echo "Admin user already exists.\n";
    exit;
}

$hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
$stmt = $conn->prepare(
    "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)"
);
$stmt->bind_param('ssss', $username, $email, $hash, $role);

if ($stmt->execute()) {
    echo "✅ Admin user created.\n";
    echo "   Email    : $email\n";
    echo "   Password : $password\n";
    echo "   Role     : $role\n";
    echo "\n⚠️  Change this password immediately after first login!\n";
} else {
    echo "❌ Failed: " . $conn->error . "\n";
}

$stmt->close();
$conn->close();
?>
