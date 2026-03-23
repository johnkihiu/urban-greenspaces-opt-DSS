<?php
// ============================================================
// config/database.php
// Urban Green Space DSS — Database Configuration
// ============================================================

define('DB_HOST',    'localhost');
define('DB_USER',    'root');   // Change to your MySQL username
define('DB_PASS',    'kijani001');       // Change to your MySQL password
define('DB_NAME',    'urban_greenspaces_dss');
define('DB_CHARSET', 'utf8mb4');

function getDBConnection() {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

    if ($conn->connect_error) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Database connection failed: ' . $conn->connect_error
        ]);
        exit;
    }

    $conn->set_charset(DB_CHARSET);
    return $conn;
}
?>
