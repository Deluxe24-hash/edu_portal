<?php
// ============================================================
// NAIJA SCHOLARS — Config & Helpers
// ============================================================

define('DB_HOST', 'localhost');
define('DB_NAME', 'naija_scholars');
define('DB_USER', 'root');
define('DB_PASS', '');
define('APP_NAME', 'Naija Scholars');
define('APP_URL', 'http://localhost/edu_portal');
define('CURRENCY', '₦');
define('SESSION_TIMEOUT', 7200);

function getDB(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = "mysql:host=".DB_HOST.";dbname=".DB_NAME.";charset=utf8mb4";
        $opts = [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES=>false];
        try { $pdo = new PDO($dsn, DB_USER, DB_PASS, $opts); }
        catch (PDOException $e) { http_response_code(500); die(json_encode(['error'=>'DB error: '.$e->getMessage()])); }
    }
    return $pdo;
}

function startSecureSession(): void {
    if (session_status()===PHP_SESSION_NONE) { ini_set('session.cookie_httponly',1); session_start(); }
}
function isLoggedIn(): bool {
    startSecureSession();
    if (!isset($_SESSION['user_id'])) return false;
    if (isset($_SESSION['last_activity']) && (time()-$_SESSION['last_activity']>SESSION_TIMEOUT)) { session_destroy(); return false; }
    $_SESSION['last_activity'] = time();
    return true;
}
function requireLogin(): void {
    if (!isLoggedIn()) { if (isApi()) { http_response_code(401); die(json_encode(['error'=>'Unauthorized'])); } header('Location:'.APP_URL.'/index.php'); exit; }
}
function requireRole(array $roles): void {
    requireLogin();
    if (!in_array($_SESSION['role'],$roles)) { if (isApi()) { http_response_code(403); die(json_encode(['error'=>'Forbidden'])); } header('Location:'.APP_URL.'/dashboard.php'); exit; }
}
function isApi(): bool { return str_contains($_SERVER['REQUEST_URI']??'','/api/'); }
function jsonResponse(mixed $data, int $code=200): void { http_response_code($code); header('Content-Type: application/json'); echo json_encode($data); exit; }
function currentUser(): ?array {
    if (!isLoggedIn()) return null;
    return ['id'=>$_SESSION['user_id'],'username'=>$_SESSION['username'],'role'=>$_SESSION['role'],'name'=>$_SESSION['full_name'],'email'=>$_SESSION['email']??''];
}
function logActivity(string $action, string $details=''): void {
    try { $db=getDB(); $db->prepare("INSERT INTO activity_log(user_id,action,details,ip_address)VALUES(?,?,?,?)")->execute([$_SESSION['user_id']??null,$action,$details,$_SERVER['REMOTE_ADDR']??'']); } catch(Exception $e){}
}
function s(string $str): string { return htmlspecialchars(strip_tags(trim($str)),ENT_QUOTES,'UTF-8'); }
function initials(string $name): string { return strtoupper(implode('',array_map(fn($w)=>$w[0]??'',array_slice(explode(' ',$name),0,2)))); }
function nairaFormat(float $amount): string { return '₦'.number_format($amount,2); }

// Nigeria grading scale
function nigeriaGrade(float $score): array {
    if ($score>=75) return ['grade'=>'A','remark'=>'Distinction'];
    if ($score>=65) return ['grade'=>'B','remark'=>'Credit'];
    if ($score>=55) return ['grade'=>'C','remark'=>'Merit'];
    if ($score>=45) return ['grade'=>'D','remark'=>'Pass'];
    if ($score>=40) return ['grade'=>'E','remark'=>'Poor'];
    return ['grade'=>'F','remark'=>'Fail'];
}

function getCurrentSession(): array {
    $db=getDB();
    $sess=$db->query("SELECT * FROM academic_sessions WHERE is_current=1 LIMIT 1")->fetch();
    $term=$db->query("SELECT * FROM terms WHERE is_current=1 LIMIT 1")->fetch();
    return ['session'=>$sess,'term'=>$term];
}
