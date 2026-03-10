<?php
require_once 'includes/config.php';
requireLogin();
$user = currentUser();
$role = $user['role'];
$db   = getDB();
$ctx  = getCurrentSession();
$sessId = $ctx['session']['id'] ?? 1;
$termId = $ctx['term']['id'] ?? 2;
$sessName = $ctx['session']['session_name'] ?? '2024/2025';
$termName = $ctx['term']['term_name'] ?? 'Second Term';

$D = [];

// ─── GENERAL ADMIN DATA ──────────────────────────────────────
if ($role==='general_admin') {
    $D['stats'] = [
        'students' => $db->query("SELECT COUNT(*) FROM students")->fetchColumn(),
        'teachers' => $db->query("SELECT COUNT(*) FROM teachers")->fetchColumn(),
        'parents'  => $db->query("SELECT COUNT(*) FROM parents")->fetchColumn(),
        'classes'  => $db->query("SELECT COUNT(*) FROM classes")->fetchColumn(),
        'budget_total' => $db->prepare("SELECT SUM(total_fee) FROM fee_budgets WHERE term_id=? AND status='published'")->execute([$termId]) ? $db->query("SELECT COALESCE(SUM(total_fee),0) FROM fee_budgets WHERE term_id=$termId AND status='published'")->fetchColumn() : 0,
        'fees_collected' => $db->query("SELECT COALESCE(SUM(amount_paid),0) FROM fee_payments WHERE term_id=$termId")->fetchColumn(),
    ];
    $D['teachers_list'] = $db->query("SELECT t.*,u.full_name,u.email,u.phone,u.username,u.is_active FROM teachers t JOIN users u ON t.user_id=u.id ORDER BY u.full_name")->fetchAll();
    $D['students_list'] = $db->query("SELECT s.*,u.full_name,u.email,u.is_active,c.name as class_name,pu.full_name as parent_name FROM students s JOIN users u ON s.user_id=u.id JOIN classes c ON s.class_id=c.id LEFT JOIN parents p ON s.parent_id=p.id LEFT JOIN users pu ON p.user_id=pu.id ORDER BY c.name,u.full_name")->fetchAll();
    $D['parents_list']  = $db->query("SELECT p.*,u.full_name,u.email,u.phone,u.username,u.is_active FROM parents p JOIN users u ON p.user_id=u.id ORDER BY u.full_name")->fetchAll();
    $D['classes']       = $db->query("SELECT * FROM classes ORDER BY level,name")->fetchAll();
    $D['budgets']       = $db->query("SELECT fb.*,c.name as class_name,t.term_name FROM fee_budgets fb JOIN classes c ON fb.class_id=c.id JOIN terms t ON fb.term_id=t.id WHERE fb.term_id=$termId ORDER BY c.name")->fetchAll();
    $D['sessions_list'] = $db->query("SELECT * FROM academic_sessions ORDER BY id DESC")->fetchAll();
    $D['terms_list']    = $db->query("SELECT t.*,s.session_name FROM terms t JOIN academic_sessions s ON t.session_id=s.id ORDER BY t.id DESC")->fetchAll();
    $D['teacher_attendance_summary'] = $db->query("SELECT t.staff_id,u.full_name,COUNT(CASE WHEN ta.status='Present' THEN 1 END) as present_days,COUNT(CASE WHEN ta.status='Absent' THEN 1 END) as absent_days,COUNT(CASE WHEN ta.status='Late' THEN 1 END) as late_days,COUNT(ta.id) as total_marked FROM teachers t JOIN users u ON t.user_id=u.id LEFT JOIN teacher_attendance ta ON t.id=ta.teacher_id AND ta.term_id=$termId GROUP BY t.id ORDER BY u.full_name")->fetchAll();
    $D['announcements'] = $db->query("SELECT a.*,u.full_name as author FROM announcements a JOIN users u ON a.author_id=u.id ORDER BY a.created_at DESC LIMIT 10")->fetchAll();
}

// ─── ADMIN DATA ─────────────────────────────────────────────
if ($role==='admin') {
    $D['stats'] = [
        'students'       => $db->query("SELECT COUNT(*) FROM students")->fetchColumn(),
        'teachers'       => $db->query("SELECT COUNT(*) FROM teachers")->fetchColumn(),
        'results_pending'=> $db->query("SELECT COUNT(*) FROM results WHERE teacher_submitted=1 AND admin_approved=0 AND term_id=$termId")->fetchColumn(),
        'fees_collected' => $db->query("SELECT COALESCE(SUM(amount_paid),0) FROM fee_payments WHERE term_id=$termId")->fetchColumn(),
    ];
    $D['teachers_list']   = $db->query("SELECT t.*,u.full_name,u.email,u.phone FROM teachers t JOIN users u ON t.user_id=u.id ORDER BY u.full_name")->fetchAll();
    $D['students_list']   = $db->query("SELECT s.*,u.full_name,c.name as class_name FROM students s JOIN users u ON s.user_id=u.id JOIN classes c ON s.class_id=c.id ORDER BY c.name,u.full_name")->fetchAll();
    $D['classes']         = $db->query("SELECT * FROM classes ORDER BY level,name")->fetchAll();
    $D['pending_results'] = $db->query("SELECT r.*,u.full_name as student_name,sub.name as subject_name,c.name as class_name,tu.full_name as teacher_name FROM results r JOIN students s ON r.student_id=s.id JOIN users u ON s.user_id=u.id JOIN subjects sub ON r.subject_id=sub.id JOIN classes c ON r.class_id=c.id JOIN teachers t ON r.teacher_id=t.id JOIN users tu ON t.user_id=tu.id WHERE r.teacher_submitted=1 AND r.admin_approved=0 AND r.term_id=$termId ORDER BY c.name,u.full_name")->fetchAll();
    $D['all_results']     = $db->query("SELECT r.*,u.full_name as student_name,sub.name as subject_name,c.name as class_name,tu.full_name as teacher_name FROM results r JOIN students s ON r.student_id=s.id JOIN users u ON s.user_id=u.id JOIN subjects sub ON r.subject_id=sub.id JOIN classes c ON r.class_id=c.id JOIN teachers t ON r.teacher_id=t.id JOIN users tu ON t.user_id=tu.id WHERE r.term_id=$termId ORDER BY c.name,u.full_name")->fetchAll();
    $D['teacher_attendance'] = $db->query("SELECT ta.*,u.full_name as teacher_name,t.staff_id FROM teacher_attendance ta JOIN teachers t ON ta.teacher_id=t.id JOIN users u ON t.user_id=u.id WHERE ta.term_id=$termId ORDER BY ta.date DESC,u.full_name")->fetchAll();
    $D['teacher_perf'] = $db->query("SELECT t.id,t.staff_id,u.full_name,t.subject_specialization,COUNT(DISTINCT r.student_id) as students_graded,ROUND(AVG(r.total),1) as avg_class_score,COUNT(CASE WHEN ta.status='Present' THEN 1 END) as present_days,COUNT(CASE WHEN ta.status='Absent' THEN 1 END) as absent_days FROM teachers t JOIN users u ON t.user_id=u.id LEFT JOIN results r ON r.teacher_id=t.id AND r.term_id=$termId LEFT JOIN teacher_attendance ta ON ta.teacher_id=t.id AND ta.term_id=$termId GROUP BY t.id ORDER BY u.full_name")->fetchAll();
    $D['messages']  = $db->query("SELECT m.*,uf.full_name as from_name,ut.full_name as to_name FROM messages m JOIN users uf ON m.from_user_id=uf.id JOIN users ut ON m.to_user_id=ut.id WHERE m.from_user_id={$user['id']} OR m.to_user_id={$user['id']} ORDER BY m.sent_at DESC")->fetchAll();
    $D['announcements'] = $db->query("SELECT a.*,u.full_name as author FROM announcements a JOIN users u ON a.author_id=u.id ORDER BY a.created_at DESC")->fetchAll();
}

// ─── TEACHER DATA ────────────────────────────────────────────
if ($role==='teacher') {
    $ts = $db->prepare("SELECT t.* FROM teachers t WHERE t.user_id=?"); $ts->execute([$user['id']]); $teacher=$ts->fetch();
    $tid = $teacher['id'];
    $D['teacher'] = $teacher;
    $D['my_classes'] = $db->prepare("SELECT DISTINCT c.*,sub.name as subject_name,sub.id as subject_id FROM teacher_subjects ts JOIN classes c ON ts.class_id=c.id JOIN subjects sub ON ts.subject_id=sub.id WHERE ts.teacher_id=? AND ts.term_id=? ORDER BY c.name")->execute([$tid,$termId]) ? [] : [];
    $stmt=$db->prepare("SELECT DISTINCT c.*,sub.name as subject_name,sub.id as subject_id FROM teacher_subjects ts JOIN classes c ON ts.class_id=c.id JOIN subjects sub ON ts.subject_id=sub.id WHERE ts.teacher_id=? AND ts.term_id=? ORDER BY c.name"); $stmt->execute([$tid,$termId]); $D['my_classes']=$stmt->fetchAll();
    $D['my_results'] = $db->prepare("SELECT r.*,u.full_name as student_name,sub.name as subject_name,c.name as class_name FROM results r JOIN students s ON r.student_id=s.id JOIN users u ON s.user_id=u.id JOIN subjects sub ON r.subject_id=sub.id JOIN classes c ON r.class_id=c.id WHERE r.teacher_id=? AND r.term_id=? ORDER BY c.name,u.full_name")->execute([$tid,$termId]) ? [] : [];
    $rs=$db->prepare("SELECT r.*,u.full_name as student_name,sub.name as subject_name,c.name as class_name FROM results r JOIN students s ON r.student_id=s.id JOIN users u ON s.user_id=u.id JOIN subjects sub ON r.subject_id=sub.id JOIN classes c ON r.class_id=c.id WHERE r.teacher_id=? AND r.term_id=? ORDER BY c.name,u.full_name"); $rs->execute([$tid,$termId]); $D['my_results']=$rs->fetchAll();
    // students in my classes
    $D['my_students'] = $db->prepare("SELECT DISTINCT s.*,u.full_name,c.name as class_name FROM students s JOIN users u ON s.user_id=u.id JOIN classes c ON s.class_id=c.id JOIN teacher_subjects ts ON ts.class_id=s.class_id WHERE ts.teacher_id=? AND ts.term_id=? ORDER BY c.name,u.full_name")->execute([$tid,$termId]) ? [] : [];
    $mss=$db->prepare("SELECT DISTINCT s.*,u.full_name,c.name as class_name FROM students s JOIN users u ON s.user_id=u.id JOIN classes c ON s.class_id=c.id JOIN teacher_subjects ts ON ts.class_id=s.class_id WHERE ts.teacher_id=? AND ts.term_id=? ORDER BY c.name,u.full_name"); $mss->execute([$tid,$termId]); $D['my_students']=$mss->fetchAll();
    $D['attendance_today'] = $db->prepare("SELECT sa.*,u.full_name as student_name,c.name as class_name FROM student_attendance sa JOIN students s ON sa.student_id=s.id JOIN users u ON s.user_id=u.id JOIN classes c ON sa.class_id=c.id WHERE sa.teacher_id=? AND sa.date=CURDATE() AND sa.term_id=?")->execute([$tid,$termId]) ? [] : [];
    $at=$db->prepare("SELECT sa.*,u.full_name as student_name FROM student_attendance sa JOIN students s ON sa.student_id=s.id JOIN users u ON s.user_id=u.id WHERE sa.teacher_id=? AND sa.date=CURDATE() AND sa.term_id=?"); $at->execute([$tid,$termId]); $D['attendance_today']=$at->fetchAll();
    $D['messages'] = $db->prepare("SELECT m.*,uf.full_name as from_name,ut.full_name as to_name FROM messages m JOIN users uf ON m.from_user_id=uf.id JOIN users ut ON m.to_user_id=ut.id WHERE m.from_user_id=? OR m.to_user_id=? ORDER BY m.sent_at DESC")->execute([$user['id'],$user['id']]) ? [] : [];
    $mg=$db->prepare("SELECT m.*,uf.full_name as from_name FROM messages m JOIN users uf ON m.from_user_id=uf.id WHERE m.to_user_id=? ORDER BY m.sent_at DESC"); $mg->execute([$user['id']]); $D['messages']=$mg->fetchAll();
    $D['announcements'] = $db->query("SELECT * FROM announcements WHERE is_published=1 ORDER BY created_at DESC LIMIT 5")->fetchAll();
}

// ─── PARENT DATA ─────────────────────────────────────────────
if ($role==='parent') {
    $ps=$db->prepare("SELECT * FROM parents WHERE user_id=?"); $ps->execute([$user['id']]); $parent=$ps->fetch();
    $D['parent']=$parent; $pid=$parent['id']??0;
    $cs=$db->prepare("SELECT s.*,u.full_name,c.name as class_name,c.id as class_id FROM students s JOIN users u ON s.user_id=u.id JOIN classes c ON s.class_id=c.id WHERE s.parent_id=?"); $cs->execute([$pid]); $D['children']=$cs->fetchAll();
    $sids = array_column($D['children'],'id');
    $D['results'] = [];
    if ($sids) {
        $in=implode(',',array_fill(0,count($sids),'?'));
        $rs=$db->prepare("SELECT r.*,u.full_name as student_name,sub.name as subject_name,c.name as class_name FROM results r JOIN students s ON r.student_id=s.id JOIN users u ON s.user_id=u.id JOIN subjects sub ON r.subject_id=sub.id JOIN classes c ON r.class_id=c.id WHERE r.student_id IN($in) AND r.term_id=? AND r.published_to_parent=1 ORDER BY u.full_name,sub.name");
        $rs->execute(array_merge($sids,[$termId])); $D['results']=$rs->fetchAll();
        $as=$db->prepare("SELECT sa.*,u.full_name as student_name,c.name as class_name FROM student_attendance sa JOIN students s ON sa.student_id=s.id JOIN users u ON s.user_id=u.id JOIN classes c ON sa.class_id=c.id WHERE sa.student_id IN($in) AND sa.term_id=? ORDER BY sa.date DESC");
        $as->execute(array_merge($sids,[$termId])); $D['attendance']=$as->fetchAll();
        $fps=$db->prepare("SELECT fp.*,fb.total_fee,fb.class_id,fb.tuition_fee,fb.development_levy,fb.pta_levy,fb.sports_fee,fb.lab_fee,fb.exam_fee,c.name as class_name,u.full_name as student_name FROM fee_payments fp JOIN fee_budgets fb ON fp.budget_id=fb.id JOIN classes c ON fb.class_id=c.id JOIN students s ON fp.student_id=s.id JOIN users u ON s.user_id=u.id WHERE fp.student_id IN($in) AND fp.term_id=?");
        $fps->execute(array_merge($sids,[$termId])); $D['payments']=$fps->fetchAll();
        $fbs=$db->prepare("SELECT fb.*,c.name as class_name FROM fee_budgets fb JOIN classes c ON fb.class_id=c.id WHERE fb.class_id IN(SELECT class_id FROM students WHERE id IN($in)) AND fb.term_id=? AND fb.status='published'");
        $fbs->execute(array_merge(array_fill(0,count($sids),0)/*dummy*/,[$termId]));
        // re-query simply
        $classIds=array_unique(array_column($D['children'],'class_id'));
        if($classIds){ $in2=implode(',',array_fill(0,count($classIds),'?')); $fbs2=$db->prepare("SELECT fb.*,c.name as class_name FROM fee_budgets fb JOIN classes c ON fb.class_id=c.id WHERE fb.class_id IN($in2) AND fb.term_id=? AND fb.status='published'"); $fbs2->execute(array_merge($classIds,[$termId])); $D['fee_budgets']=$fbs2->fetchAll(); }
    }
    $D['messages']=$db->prepare("SELECT m.*,uf.full_name as from_name FROM messages m JOIN users uf ON m.from_user_id=uf.id WHERE m.to_user_id=? ORDER BY m.sent_at DESC")->execute([$user['id']]) ? [] : [];
    $mg2=$db->prepare("SELECT m.*,uf.full_name as from_name FROM messages m JOIN users uf ON m.from_user_id=uf.id WHERE m.to_user_id=?"); $mg2->execute([$user['id']]); $D['messages']=$mg2->fetchAll();
    $D['announcements']=$db->query("SELECT * FROM announcements WHERE is_published=1 ORDER BY created_at DESC LIMIT 5")->fetchAll();
}

// ─── STUDENT DATA ────────────────────────────────────────────
if ($role==='student') {
    $ss=$db->prepare("SELECT s.*,u.full_name,c.name as class_name,c.id as class_id FROM students s JOIN users u ON s.user_id=u.id JOIN classes c ON s.class_id=c.id WHERE s.user_id=?"); $ss->execute([$user['id']]); $D['student']=$ss->fetch();
    $sid=$D['student']['id']??0;
    $gr=$db->prepare("SELECT r.*,sub.name as subject_name,sub.code,tu.full_name as teacher_name FROM results r JOIN subjects sub ON r.subject_id=sub.id JOIN teachers t ON r.teacher_id=t.id JOIN users tu ON t.user_id=tu.id WHERE r.student_id=? AND r.term_id=? AND r.admin_approved=1 ORDER BY sub.name"); $gr->execute([$sid,$termId]); $D['results']=$gr->fetchAll();
    $att=$db->prepare("SELECT sa.*,c.name as class_name FROM student_attendance sa JOIN classes c ON sa.class_id=c.id WHERE sa.student_id=? AND sa.term_id=? ORDER BY sa.date DESC"); $att->execute([$sid,$termId]); $D['attendance']=$att->fetchAll();
    $D['announcements']=$db->query("SELECT * FROM announcements WHERE is_published=1 ORDER BY created_at DESC")->fetchAll();
    $fp=$db->prepare("SELECT fp.*,fb.total_fee FROM fee_payments fp JOIN fee_budgets fb ON fp.budget_id=fb.id WHERE fp.student_id=? AND fp.term_id=?"); $fp->execute([$sid,$termId]); $D['payments']=$fp->fetchAll();
}

$D['session_name']=$sessName; $D['term_name']=$termName; $D['sess_id']=$sessId; $D['term_id']=$termId;
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dashboard — Naija Scholars SMS</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css">
</head>
<body class="dash-body">

<aside class="sidebar" id="sidebar">
  <div class="sb-brand">
    <span class="sb-icon">🏫</span>
    <div><div class="sb-name">Naija Scholars</div><div class="sb-sub">SMS Portal</div></div>
  </div>
  <div class="sb-user">
    <div class="avatar <?=str_replace('_','-',$role)?>" data-i="<?=initials($user['name'])?>"><?=initials($user['name'])?></div>
    <div class="sb-uinfo">
      <div class="sb-uname"><?=s($user['name'])?></div>
      <div class="sb-urole"><?=ucwords(str_replace('_',' ',$role))?></div>
    </div>
  </div>
  <div class="sb-term-badge"><?=s($sessName)?> · <?=s($termName)?></div>
  <nav class="sb-nav" id="sbNav">
    <?php
    $navs=[
      'general_admin'=>[['📊','Overview','overview'],['👩‍🏫','Manage Teachers','teachers'],['🎓','Manage Students','students'],['👨‍👩‍👧','Manage Parents','parents'],['💰','Fee Budget','budget'],['📈','Teacher Attendance','teacher_att'],['📢','Announcements','announcements']],
      'admin'=>[['📊','Overview','overview'],['✅','Student Attendance','attendance'],['📝','Results Management','results'],['👩‍🏫','Teacher Tracking','teacher_track'],['📅','Teacher Attendance','teacher_att'],['💬','Messages','messages'],['📢','Announcements','announcements']],
      'teacher'=>[['📊','Overview','overview'],['📝','Enter Results','results'],['✅','Mark Attendance','attendance'],['💬','Messages','messages'],['📢','Notice Board','announcements']],
      'parent'=>[['🏠','Overview','overview'],['📊','View Results','results'],['✅','Attendance','attendance'],['💳','School Fees','fees'],['💬','Messages','messages']],
      'student'=>[['🏠','Dashboard','overview'],['📊','My Results','results'],['✅','Attendance','attendance'],['📢','Announcements','announcements']],
    ];
    foreach($navs[$role] as [$icon,$label,$tab]):?>
    <a href="#" class="nav-link" data-tab="<?=$tab?>"><span class="nl-icon"><?=$icon?></span><span><?=s($label)?></span></a>
    <?php endforeach;?>
  </nav>
  <div class="sb-foot">
    <a href="php/api/logout.php" class="btn-logout">⏻ Logout</a>
  </div>
</aside>

<main class="main-wrap">
  <header class="topbar">
    <button class="tog" id="tog">☰</button>
    <div class="tb-title" id="pageTitle">Overview</div>
    <div class="tb-right">
      <span class="tb-badge"><?=s($sessName)?> | <?=s($termName)?></span>
      <span class="tb-user-mini"><?=s($user['name'])?></span>
    </div>
  </header>
  <div class="content" id="content"><div class="spinner">Loading...</div></div>
</main>

<div class="modal-bg" id="modalBg">
  <div class="modal-box" id="modalBox">
    <button class="modal-x" id="modalX">✕</button>
    <div id="modalBody"></div>
  </div>
</div>

<script>
const ROLE=<?=json_encode($role)?>;
const UDATA=<?=json_encode($user)?>;
const D=<?=json_encode($D)?>;
const APP_URL=<?=json_encode(APP_URL)?>;
const TERM_ID=<?=json_encode($termId)?>;
const SESS_ID=<?=json_encode($sessId)?>;
</script>
<script src="js/app.js"></script>
</body></html>
