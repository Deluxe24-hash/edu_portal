<?php
require_once '../../includes/config.php';
requireLogin();
header('Content-Type: application/json');

$db   = getDB();
$user = currentUser();
$role = $user['role'];
$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$action = $input['action'] ?? '';

// ─── Helper: Generate receipt number ────────────────────────
function genReceipt(PDO $db): string {
    $year = date('Y');
    $last = $db->query("SELECT MAX(id) FROM fee_payments")->fetchColumn();
    return 'RCP/'.$year.'/'.str_pad(($last+1),4,'0',STR_PAD_LEFT);
}

// ─── Helper: Generate staff ID ───────────────────────────────
function genStaffId(PDO $db): string {
    $count = $db->query("SELECT COUNT(*) FROM teachers")->fetchColumn();
    return 'TCH/'.str_pad(($count+1),3,'0',STR_PAD_LEFT);
}

switch ($action) {

// ────────────────────────────────────────────────────────────
// ADD TEACHER
// ────────────────────────────────────────────────────────────
case 'add_teacher':
    requireRole(['general_admin','admin']);
    $name     = trim($input['full_name'] ?? '');
    $username = trim($input['username'] ?? '');
    $email    = trim($input['email'] ?? '');
    $phone    = trim($input['phone'] ?? '');
    $staffId  = trim($input['staff_id'] ?? '') ?: genStaffId($db);
    $subject  = trim($input['subject_specialization'] ?? '');
    $qual     = trim($input['qualification'] ?? '');
    $dept     = trim($input['department'] ?? '');
    $state    = trim($input['state_of_origin'] ?? '');
    $salary   = floatval($input['salary'] ?? 0);

    if (!$name || !$username) jsonResponse(['error' => 'Name and username are required'], 422);

    $chk = $db->prepare("SELECT id FROM users WHERE username=?"); $chk->execute([$username]);
    if ($chk->fetch()) jsonResponse(['error' => 'Username already taken'], 409);

    try {
        $db->beginTransaction();
        $passHash = password_hash('Password123!', PASSWORD_BCRYPT);
        $db->prepare("INSERT INTO users (username,password_hash,role,full_name,email,phone) VALUES(?,?,?,?,?,?)")
           ->execute([$username, $passHash, 'teacher', $name, $email ?: null, $phone ?: null]);
        $userId = $db->lastInsertId();
        $db->prepare("INSERT INTO teachers (user_id,staff_id,subject_specialization,qualification,department,salary,state_of_origin,date_employed) VALUES(?,?,?,?,?,?,?,CURDATE())")
           ->execute([$userId, $staffId, $subject, $qual, $dept, $salary, $state]);
        $teacherId = $db->lastInsertId();
        $db->commit();
        logActivity('add_teacher', "Added teacher: $name");
        jsonResponse(['success' => true, 'teacher' => [
            'id' => $teacherId, 'user_id' => $userId, 'full_name' => $name, 'username' => $username,
            'email' => $email, 'phone' => $phone, 'staff_id' => $staffId,
            'subject_specialization' => $subject, 'qualification' => $qual, 'department' => $dept,
            'is_active' => 1, 'state_of_origin' => $state
        ]]);
    } catch (Exception $e) { $db->rollBack(); jsonResponse(['error' => $e->getMessage()], 500); }
    break;

// ────────────────────────────────────────────────────────────
// ADD STUDENT
// ────────────────────────────────────────────────────────────
case 'add_student':
    requireRole(['general_admin','admin']);
    $name    = trim($input['full_name'] ?? '');
    $username= trim($input['username'] ?? '');
    $admNo   = trim($input['admission_number'] ?? '');
    $classId = intval($input['class_id'] ?? 0);
    $dob     = trim($input['date_of_birth'] ?? '');
    $gender  = trim($input['gender'] ?? 'Male');
    $state   = trim($input['state_of_origin'] ?? '');
    $lga     = trim($input['lga'] ?? '');
    $religion= trim($input['religion'] ?? 'Christianity');
    $blood   = trim($input['blood_group'] ?? 'O+');
    $parentId= intval($input['parent_id'] ?? 0) ?: null;

    if (!$name || !$username || !$admNo || !$classId) jsonResponse(['error' => 'Required fields missing'], 422);

    $chk=$db->prepare("SELECT id FROM users WHERE username=?"); $chk->execute([$username]);
    if ($chk->fetch()) jsonResponse(['error' => 'Username already taken'], 409);
    $chk2=$db->prepare("SELECT id FROM students WHERE admission_number=?"); $chk2->execute([$admNo]);
    if ($chk2->fetch()) jsonResponse(['error' => 'Admission number already exists'], 409);

    try {
        $db->beginTransaction();
        $passHash = password_hash('Password123!', PASSWORD_BCRYPT);
        $db->prepare("INSERT INTO users (username,password_hash,role,full_name) VALUES(?,?,?,?)")
           ->execute([$username, $passHash, 'student', $name]);
        $userId = $db->lastInsertId();
        $db->prepare("INSERT INTO students (user_id,admission_number,class_id,parent_id,date_of_birth,gender,state_of_origin,lga,religion,blood_group,admission_date) VALUES(?,?,?,?,?,?,?,?,?,?,CURDATE())")
           ->execute([$userId, $admNo, $classId, $parentId, $dob ?: null, $gender, $state, $lga, $religion, $blood]);
        $stuId = $db->lastInsertId();
        $db->commit();
        $cls = $db->prepare("SELECT name FROM classes WHERE id=?"); $cls->execute([$classId]); $clsRow=$cls->fetch();
        logActivity('add_student', "Admitted student: $name ($admNo)");
        jsonResponse(['success' => true, 'student' => [
            'id' => $stuId, 'user_id' => $userId, 'full_name' => $name, 'admission_number' => $admNo,
            'class_name' => $clsRow['name'] ?? '', 'gender' => $gender, 'is_active' => 1, 'parent_name' => null
        ]]);
    } catch (Exception $e) { $db->rollBack(); jsonResponse(['error' => $e->getMessage()], 500); }
    break;

// ────────────────────────────────────────────────────────────
// ADD PARENT
// ────────────────────────────────────────────────────────────
case 'add_parent':
    requireRole(['general_admin','admin']);
    $name    = trim($input['full_name'] ?? '');
    $username= trim($input['username'] ?? '');
    $phone   = trim($input['phone'] ?? '');
    $email   = trim($input['email'] ?? '');
    $occ     = trim($input['occupation'] ?? '');
    $addr    = trim($input['address'] ?? '');
    $lga     = trim($input['lga'] ?? '');
    $state   = trim($input['state'] ?? '');
    $nin     = trim($input['nin'] ?? '');

    if (!$name || !$username) jsonResponse(['error' => 'Name and username required'], 422);

    $chk=$db->prepare("SELECT id FROM users WHERE username=?"); $chk->execute([$username]);
    if ($chk->fetch()) jsonResponse(['error' => 'Username already taken'], 409);

    try {
        $db->beginTransaction();
        $passHash = password_hash('Password123!', PASSWORD_BCRYPT);
        $db->prepare("INSERT INTO users (username,password_hash,role,full_name,email,phone) VALUES(?,?,?,?,?,?)")
           ->execute([$username, $passHash, 'parent', $name, $email ?: null, $phone ?: null]);
        $userId = $db->lastInsertId();
        $db->prepare("INSERT INTO parents (user_id,occupation,address,lga,state,nin) VALUES(?,?,?,?,?,?)")
           ->execute([$userId, $occ, $addr, $lga, $state, $nin ?: null]);
        $parentId = $db->lastInsertId();
        $db->commit();
        logActivity('add_parent', "Added parent: $name");
        jsonResponse(['success' => true, 'parent' => [
            'id' => $parentId, 'user_id' => $userId, 'full_name' => $name, 'username' => $username,
            'phone' => $phone, 'email' => $email, 'occupation' => $occ, 'lga' => $lga, 'state' => $state, 'is_active' => 1
        ]]);
    } catch (Exception $e) { $db->rollBack(); jsonResponse(['error' => $e->getMessage()], 500); }
    break;

// ────────────────────────────────────────────────────────────
// DELETE USER
// ────────────────────────────────────────────────────────────
case 'delete_user':
    requireRole(['general_admin']);
    $userId = intval($input['user_id'] ?? 0);
    $type   = $input['type'] ?? '';
    if (!$userId) jsonResponse(['error' => 'Invalid user'], 422);
    // Prevent self-delete
    if ($userId == $user['id']) jsonResponse(['error' => 'Cannot delete yourself'], 403);
    try {
        $db->prepare("UPDATE users SET is_active=0 WHERE id=?")->execute([$userId]);
        logActivity('delete_user', "Deactivated user $userId ($type)");
        jsonResponse(['success' => true]);
    } catch (Exception $e) { jsonResponse(['error' => $e->getMessage()], 500); }
    break;

// ────────────────────────────────────────────────────────────
// SAVE FEE BUDGET
// ────────────────────────────────────────────────────────────
case 'save_budget':
    requireRole(['general_admin']);
    $classId   = intval($input['class_id'] ?? 0);
    $termId    = intval($input['term_id'] ?? 0);
    $sessId    = intval($input['session_id'] ?? 0);
    $status    = in_array($input['status']??'',['draft','published']) ? $input['status'] : 'draft';
    $fees = ['tuition_fee','development_levy','pta_levy','sports_fee','lab_fee','library_fee','uniform_fee','exam_fee','other_fee'];
    $vals = array_map(fn($f) => floatval($input[$f] ?? 0), $fees);
    $notes     = trim($input['notes'] ?? '');
    $otherLabel= trim($input['other_fee_label'] ?? '');

    if (!$classId || !$termId) jsonResponse(['error' => 'Class and term required'], 422);

    try {
        $chk=$db->prepare("SELECT id FROM fee_budgets WHERE class_id=? AND term_id=?"); $chk->execute([$classId,$termId]);
        $existing=$chk->fetch();
        if ($existing) {
            $db->prepare("UPDATE fee_budgets SET tuition_fee=?,development_levy=?,pta_levy=?,sports_fee=?,lab_fee=?,library_fee=?,uniform_fee=?,exam_fee=?,other_fee=?,other_fee_label=?,status=?,notes=?,prepared_by=? WHERE id=?")
               ->execute([...$vals, $otherLabel, $status, $notes, $user['id'], $existing['id']]);
            $budgetId = $existing['id'];
        } else {
            $db->prepare("INSERT INTO fee_budgets (session_id,term_id,class_id,prepared_by,tuition_fee,development_levy,pta_levy,sports_fee,lab_fee,library_fee,uniform_fee,exam_fee,other_fee,other_fee_label,status,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
               ->execute([$sessId,$termId,$classId,$user['id'],...$vals,$otherLabel,$status,$notes]);
            $budgetId = $db->lastInsertId();
        }
        $cls=$db->prepare("SELECT name FROM classes WHERE id=?"); $cls->execute([$classId]); $cn=$cls->fetch();
        $total = array_sum($vals);
        logActivity('save_budget', "Budget for class $classId, status: $status");
        jsonResponse(['success'=>true,'budget'=>['id'=>$budgetId,'class_name'=>$cn['name']??'','total_fee'=>$total,'status'=>$status,'tuition_fee'=>$vals[0],'development_levy'=>$vals[1],'pta_levy'=>$vals[2],'sports_fee'=>$vals[3],'lab_fee'=>$vals[4],'library_fee'=>$vals[5],'uniform_fee'=>$vals[6],'exam_fee'=>$vals[7],'other_fee'=>$vals[8],'other_fee_label'=>$otherLabel]]);
    } catch (Exception $e) { jsonResponse(['error'=>$e->getMessage()],500); }
    break;

// ────────────────────────────────────────────────────────────
// ENTER RESULT
// ────────────────────────────────────────────────────────────
case 'enter_result':
    requireRole(['teacher']);
    $tStmt=$db->prepare("SELECT id FROM teachers WHERE user_id=?"); $tStmt->execute([$user['id']]); $teacher=$tStmt->fetch();
    if (!$teacher) jsonResponse(['error'=>'Teacher record not found'],403);
    $tid      = $teacher['id'];
    $studentId= intval($input['student_id']??0);
    $subjectId= intval($input['subject_id']??0);
    $classId  = intval($input['class_id']??0);
    $termId   = intval($input['term_id']??0);
    $sessId   = intval($input['session_id']??0);
    $cat1     = min(10, max(0, floatval($input['cat1']??0)));
    $cat2     = min(10, max(0, floatval($input['cat2']??0)));
    $ht       = min(10, max(0, floatval($input['home_task']??0)));
    $ct       = min(10, max(0, floatval($input['class_task']??0)));
    $exam     = min(60, max(0, floatval($input['exam']??0)));
    $remark   = trim($input['teacher_remark']??'');
    $submit   = intval($input['submit']??0);

    if (!$studentId||!$subjectId||!$classId) jsonResponse(['error'=>'Student, subject, and class required'],422);

    try {
        $chk=$db->prepare("SELECT id FROM results WHERE student_id=? AND subject_id=? AND term_id=?"); $chk->execute([$studentId,$subjectId,$termId]); $ex=$chk->fetch();
        $submitAt = $submit ? date('Y-m-d H:i:s') : null;
        if ($ex) {
            $db->prepare("UPDATE results SET cat1=?,cat2=?,home_task=?,class_task=?,exam=?,teacher_submitted=?,teacher_remark=?,submitted_at=COALESCE(IF(?,NOW(),NULL),submitted_at) WHERE id=?")
               ->execute([$cat1,$cat2,$ht,$ct,$exam,$submit,$submit?1:0,$ex['id']]);
            $rid=$ex['id'];
        } else {
            $db->prepare("INSERT INTO results (student_id,subject_id,teacher_id,class_id,term_id,session_id,cat1,cat2,home_task,class_task,exam,teacher_submitted,submitted_at,teacher_remark) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
               ->execute([$studentId,$subjectId,$tid,$classId,$termId,$sessId,$cat1,$cat2,$ht,$ct,$exam,$submit,$submitAt,$remark]);
            $rid=$db->lastInsertId();
        }
        $sName=$db->prepare("SELECT u.full_name FROM students s JOIN users u ON s.user_id=u.id WHERE s.id=?"); $sName->execute([$studentId]); $sRow=$sName->fetch();
        $subName=$db->prepare("SELECT name FROM subjects WHERE id=?"); $subName->execute([$subjectId]); $subRow=$subName->fetch();
        $clsName=$db->prepare("SELECT name FROM classes WHERE id=?"); $clsName->execute([$classId]); $clsRow=$clsName->fetch();
        $total = $cat1+$cat2+$ht+$ct+$exam;
        logActivity('enter_result',"Result for student $studentId, subject $subjectId, total $total");
        jsonResponse(['success'=>true,'result'=>['id'=>$rid,'student_id'=>$studentId,'subject_id'=>$subjectId,'student_name'=>$sRow['full_name']??'','subject_name'=>$subRow['name']??'','class_name'=>$clsRow['name']??'','cat1'=>$cat1,'cat2'=>$cat2,'home_task'=>$ht,'class_task'=>$ct,'exam'=>$exam,'total'=>$total,'teacher_submitted'=>$submit,'admin_approved'=>0,'published_to_parent'=>0,'teacher_remark'=>$remark]]);
    } catch (Exception $e) { jsonResponse(['error'=>$e->getMessage()],500); }
    break;

// ────────────────────────────────────────────────────────────
// SUBMIT RESULT (teacher marks as submitted)
// ────────────────────────────────────────────────────────────
case 'submit_result':
    requireRole(['teacher']);
    $resultId = intval($input['result_id']??0);
    $tStmt=$db->prepare("SELECT id FROM teachers WHERE user_id=?"); $tStmt->execute([$user['id']]); $t=$tStmt->fetch();
    $db->prepare("UPDATE results SET teacher_submitted=1,submitted_at=NOW() WHERE id=? AND teacher_id=?")->execute([$resultId,$t['id']]);
    logActivity('submit_result',"Result $resultId submitted");
    jsonResponse(['success'=>true]);
    break;

// ────────────────────────────────────────────────────────────
// APPROVE RESULT (admin)
// ────────────────────────────────────────────────────────────
case 'approve_result':
    requireRole(['admin','general_admin']);
    $id=intval($input['result_id']??0);
    $db->prepare("UPDATE results SET admin_approved=1,approved_at=NOW() WHERE id=?")->execute([$id]);
    logActivity('approve_result',"Result $id approved");
    jsonResponse(['success'=>true]);
    break;

case 'approve_and_publish':
    requireRole(['admin','general_admin']);
    $id=intval($input['result_id']??0);
    $db->prepare("UPDATE results SET admin_approved=1,approved_at=NOW(),published_to_parent=1,published_at=NOW() WHERE id=?")->execute([$id]);
    logActivity('approve_publish',"Result $id approved and published");
    jsonResponse(['success'=>true]);
    break;

case 'publish_all_approved':
    requireRole(['admin','general_admin']);
    $termId=intval($input['term_id']??0);
    $stmt=$db->prepare("UPDATE results SET published_to_parent=1,published_at=NOW() WHERE admin_approved=1 AND published_to_parent=0 AND term_id=?");
    $stmt->execute([$termId]);
    $count=$stmt->rowCount();
    logActivity('publish_all',"Published $count results for term $termId");
    jsonResponse(['success'=>true,'count'=>$count]);
    break;

// ────────────────────────────────────────────────────────────
// MARK STUDENT ATTENDANCE
// ────────────────────────────────────────────────────────────
case 'mark_student_att':
    requireRole(['teacher','admin']);
    $tStmt=$db->prepare("SELECT id FROM teachers WHERE user_id=?"); $tStmt->execute([$user['id']]); $t=$tStmt->fetch();
    $teacherId=$t['id']??0;
    $date   = $input['date'] ?? date('Y-m-d');
    $classId= intval($input['class_id']??0);
    $termId = intval($input['term_id']??0);
    $records= $input['records'] ?? [];

    $ins=$db->prepare("INSERT INTO student_attendance (student_id,class_id,teacher_id,term_id,date,status,reason) VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE status=VALUES(status),reason=VALUES(reason)");
    foreach ($records as $rec) {
        $ins->execute([intval($rec['student_id']),$classId,$teacherId,$termId,$date,$rec['status']??'Present',$rec['reason']??'']);
    }
    logActivity('mark_student_att',"Attendance marked for ".count($records)." students on $date");
    jsonResponse(['success'=>true,'count'=>count($records)]);
    break;

// ────────────────────────────────────────────────────────────
// MARK TEACHER ATTENDANCE (Admin)
// ────────────────────────────────────────────────────────────
case 'mark_teacher_att':
    requireRole(['admin','general_admin']);
    $date   = $input['date'] ?? date('Y-m-d');
    $termId = intval($input['term_id']??0);
    $records= $input['records'] ?? [];

    $ins=$db->prepare("INSERT INTO teacher_attendance (teacher_id,marked_by,term_id,date,status,reason,published,published_at) VALUES(?,?,?,?,?,?,1,NOW()) ON DUPLICATE KEY UPDATE status=VALUES(status),reason=VALUES(reason),published=1,published_at=NOW()");
    foreach ($records as $rec) {
        $ins->execute([intval($rec['teacher_id']),$user['id'],$termId,$date,$rec['status']??'Present',$rec['reason']??'']);
    }
    logActivity('mark_teacher_att',"Teacher attendance marked for ".count($records)." teachers on $date");
    jsonResponse(['success'=>true]);
    break;

case 'publish_teacher_att':
    requireRole(['admin','general_admin']);
    $id=intval($input['att_id']??0);
    $db->prepare("UPDATE teacher_attendance SET published=1,published_at=NOW() WHERE id=?")->execute([$id]);
    jsonResponse(['success'=>true]);
    break;

// ────────────────────────────────────────────────────────────
// POST ANNOUNCEMENT
// ────────────────────────────────────────────────────────────
case 'post_announcement':
    $title   = trim($input['title']??'');
    $body    = trim($input['body']??'');
    $priority= in_array($input['priority']??'',['Normal','Important','Urgent'])?$input['priority']:'Normal';
    $target  = trim($input['target_roles']??'general_admin,admin,teacher,parent,student');
    if (!$title||!$body) jsonResponse(['error'=>'Title and body required'],422);
    $db->prepare("INSERT INTO announcements (author_id,title,body,target_roles,priority) VALUES(?,?,?,?,?)")
       ->execute([$user['id'],$title,$body,$target,$priority]);
    $id=$db->lastInsertId();
    logActivity('post_ann',"Announcement: $title");
    jsonResponse(['success'=>true,'announcement'=>['id'=>$id,'title'=>$title,'body'=>$body,'priority'=>$priority,'author'=>$user['name'],'created_at'=>date('Y-m-d H:i:s')]]);
    break;

// ────────────────────────────────────────────────────────────
// RECORD FEE PAYMENT (Parent)
// ────────────────────────────────────────────────────────────
case 'record_payment':
    $studentId = intval($input['student_id']??0);
    $budgetId  = intval($input['budget_id']??0);
    $termId    = intval($input['term_id']??0);
    $amount    = floatval($input['amount_paid']??0);
    $method    = trim($input['payment_method']??'Cash');
    $bankName  = trim($input['bank_name']??'');
    $ref       = trim($input['transaction_ref']??'');
    $payDate   = trim($input['payment_date']??date('Y-m-d'));
    $notes     = trim($input['notes']??'');
    $receipt   = genReceipt($db);

    if (!$studentId||!$budgetId||$amount<=0) jsonResponse(['error'=>'Invalid payment data'],422);

    try {
        $db->prepare("INSERT INTO fee_payments (student_id,budget_id,term_id,amount_paid,payment_method,transaction_ref,bank_name,payment_date,receipt_number,notes) VALUES(?,?,?,?,?,?,?,?,?,?)")
           ->execute([$studentId,$budgetId,$termId,$amount,$method,$ref?:null,$bankName?:null,$payDate,$receipt,$notes?:null]);
        logActivity('fee_payment',"Payment of ₦$amount for student $studentId, receipt $receipt");
        jsonResponse(['success'=>true,'receipt'=>$receipt,'amount'=>$amount]);
    } catch (Exception $e) { jsonResponse(['error'=>$e->getMessage()],500); }
    break;

default:
    jsonResponse(['error'=>'Unknown action: '.$action],400);
}
