<?php
// ============================================================
// api/optimization/recommend.php
// POST /api/optimization/recommend
//
// Mirrors EXACTLY the frontend logic:
//   - Weights: w_env, w_social, w_cost  (must sum to ~1)
//   - Budget constraint (Millions)
//   - Scores sites using weighted multi-criteria score
//   - Greedy knapsack selection within budget
//   - Saves run to DB, returns ranked results
// ============================================================

require_once __DIR__ . '/../../includes/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendError('Method not allowed.', 405);
}

$body = getBody();
requireFields($body, ['w_env', 'w_social', 'w_cost', 'budget']);

$w_env    = (float) $body['w_env'];
$w_social = (float) $body['w_social'];
$w_cost   = (float) $body['w_cost'];
$budget   = (float) $body['budget'];

// ── Validate weights ─────────────────────────────────────────
$weight_sum = round($w_env + $w_social + $w_cost, 4);
if (abs($weight_sum - 1.0) > 0.01) {
    sendError("Weights must sum to 1.0. Current sum: {$weight_sum}");
}
if ($budget <= 0) {
    sendError('Budget must be greater than 0.');
}

// ── Load all active/proposed sites ──────────────────────────
$conn = getDBConnection();
$result = $conn->query("
    SELECT id, name, latitude, longitude,
           env_score, population_served, cost_millions, status
    FROM green_spaces
    WHERE status IN ('active','proposed')
    ORDER BY id ASC
");

$sites = [];
while ($row = $result->fetch_assoc()) {
    $sites[] = $row;
}

if (empty($sites)) {
    sendError('No candidate sites found. Please add sites first.');
}

// ── Normalise each criterion (0–1) ───────────────────────────
// Environmental: higher is better (already 0–100, normalise)
// Social (population): higher is better
// Cost: lower is better → invert normalisation

$max_env  = max(array_column($sites, 'env_score'));
$max_pop  = max(array_column($sites, 'population_served'));
$max_cost = max(array_column($sites, 'cost_millions'));
$min_cost = min(array_column($sites, 'cost_millions'));

$scored = [];
foreach ($sites as $site) {
    $norm_env  = $max_env  > 0 ? $site['env_score']         / $max_env  : 0;
    $norm_pop  = $max_pop  > 0 ? $site['population_served'] / $max_pop  : 0;

    // Cost: invert — cheapest gets score of 1
    if ($max_cost === $min_cost) {
        $norm_cost = 1.0; // all same cost
    } else {
        $norm_cost = ($max_cost - $site['cost_millions']) / ($max_cost - $min_cost);
    }

    $composite = ($w_env * $norm_env) + ($w_social * $norm_pop) + ($w_cost * $norm_cost);

    $scored[] = array_merge($site, [
        'norm_env'       => round($norm_env,  4),
        'norm_social'    => round($norm_pop,  4),
        'norm_cost'      => round($norm_cost, 4),
        'composite_score'=> round($composite, 4),
    ]);
}

// ── Sort by composite score descending ───────────────────────
usort($scored, fn($a, $b) => $b['composite_score'] <=> $a['composite_score']);

// ── Greedy knapsack: pick top sites within budget ────────────
$selected     = [];
$running_cost = 0;

foreach ($scored as $site) {
    if ($running_cost + $site['cost_millions'] <= $budget) {
        $selected[]    = $site;
        $running_cost += $site['cost_millions'];
    }
}

$total_score = array_sum(array_column($selected, 'composite_score'));
$selected_ids = array_column($selected, 'id');

// ── Save run to database ──────────────────────────────────────
$run_by       = $_SESSION['user_id'] ?? null;
$ids_json     = json_encode($selected_ids);

$stmt = $conn->prepare("
    INSERT INTO optimization_runs
        (run_by, w_environmental, w_social, w_cost, budget_millions,
         selected_sites, total_cost, total_score)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
");
$stmt->bind_param(
    'iddddsdd',
    $run_by, $w_env, $w_social, $w_cost, $budget,
    $ids_json, $running_cost, $total_score
);
$stmt->execute();
$run_id = $conn->insert_id;

// ── Return response ───────────────────────────────────────────
sendSuccess([
    'run_id'          => $run_id,
    'weights'         => ['env' => $w_env, 'social' => $w_social, 'cost' => $w_cost],
    'budget'          => $budget,
    'all_sites_ranked'=> $scored,
    'selected_sites'  => $selected,
    'total_cost'      => round($running_cost, 2),
    'total_score'     => round($total_score,  4),
    'sites_selected'  => count($selected),
    'sites_total'     => count($sites),
], 'Optimization complete.');

$stmt->close();
$conn->close();
?>
