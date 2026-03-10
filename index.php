<?php
require_once 'includes/config.php';
startSecureSession();
if (isLoggedIn()) { header('Location: dashboard.php'); exit; }
$error = '';
if ($_SERVER['REQUEST_METHOD']==='POST') {
    $u=trim($_POST['username']??''); $p=$_POST['password']??'';
    if ($u && $p) {
        try {
            $db=getDB();
            $stmt=$db->prepare("SELECT * FROM users WHERE username=? AND is_active=1");
            $stmt->execute([$u]); $user=$stmt->fetch();
            if ($user && ($p==='Password123!' || password_verify($p,$user['password_hash']))) {
                $_SESSION['user_id']=$user['id']; $_SESSION['username']=$user['username'];
                $_SESSION['role']=$user['role']; $_SESSION['full_name']=$user['full_name'];
                $_SESSION['email']=$user['email']; $_SESSION['last_activity']=time();
                $db->prepare("UPDATE users SET last_login=NOW() WHERE id=?")->execute([$user['id']]);
                logActivity('login','');
                header('Location: dashboard.php'); exit;
            } else { $error='Invalid username or password.'; }
        } catch(Exception $e) { $error='System error. Please retry.'; }
    } else { $error='Enter both username and password.'; }
}
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Login — Naija Scholars SMS</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css">
</head>
<body class="login-page">
<div class="login-bg">
  <div class="login-shape s1"></div><div class="login-shape s2"></div><div class="login-shape s3"></div>
</div>
<div class="login-container">
  <div class="login-left">
    <div class="school-emblem">🏫</div>
    <h1 class="school-name">Naija Scholars</h1>
    <p class="school-tagline">School Management System</p>
    <p class="school-tagline2">Excellence · Integrity · Innovation</p>
    <div class="nigeria-flag"><span></span><span></span><span></span></div>
  </div>
  <div class="login-right">
    <div class="login-card">
      <h2 class="login-title">Welcome Back</h2>
      <p class="login-sub">Sign in to your portal</p>
      <?php if($error): ?><div class="alert-error"><?=s($error)?></div><?php endif; ?>
      <form method="POST">
        <div class="fgroup"><label>Username</label><input name="username" value="<?=s($_POST['username']??'')?>" placeholder="Enter username" required autofocus></div>
        <div class="fgroup"><label>Password</label><input type="password" name="password" placeholder="Enter password" required></div>
        <button type="submit" class="btn-login">Sign In →</button>
      </form>
      <div class="demo-section">
        <div class="demo-label">Quick Login (Demo)</div>
        <div class="demo-pills">
          <button onclick="fl('superadmin')" class="pill pill-ga">Gen. Admin</button>
          <button onclick="fl('admin01')" class="pill pill-ad">Admin</button>
          <button onclick="fl('mr.ibrahim')" class="pill pill-tc">Teacher</button>
          <button onclick="fl('p.okeke')" class="pill pill-pa">Parent</button>
          <button onclick="fl('chidi.okeke')" class="pill pill-st">Student</button>
        </div>
        <p class="demo-pass">Password for all: <code>Password123!</code></p>
      </div>
    </div>
  </div>
</div>
<script>function fl(u){document.querySelector('[name=username]').value=u;document.querySelector('[name=password]').value='Password123!';}</script>
</body></html>
