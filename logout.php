<?php
require_once '../../includes/config.php';
startSecureSession();
if(isLoggedIn())logActivity('logout','');
session_destroy();
header('Location:'.APP_URL.'/index.php');
exit;
