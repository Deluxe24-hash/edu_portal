// ============================================================
// NAIJA SCHOLARS SMS — Main App JS
// ============================================================
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const fmt=n=>new Intl.NumberFormat('en-NG').format(n||0);
const naira=n=>'₦'+fmt(n);

// ─── GRADE HELPERS ────────────────────────────────────────────────────────────
function nigeriaGrade(score){
  score=parseFloat(score)||0;
  if(score>=75)return{g:'A',r:'Distinction',cls:'grade-a'};
  if(score>=65)return{g:'B',r:'Credit',cls:'grade-b'};
  if(score>=55)return{g:'C',r:'Merit',cls:'grade-c'};
  if(score>=45)return{g:'D',r:'Pass',cls:'grade-d'};
  if(score>=40)return{g:'E',r:'Poor',cls:'grade-d'};
  return{g:'F',r:'Fail',cls:'grade-f'};
}
function scoreColor(s){s=parseFloat(s)||0;if(s>=75)return'#008751';if(s>=55)return'#0277bd';if(s>=40)return'#e17055';return'#d63031';}
function attBadge(s){const m={Present:'bg-green',Absent:'bg-red',Late:'bg-amber',Excused:'bg-blue','On Leave':'bg-purple','Official Duty':'bg-gold'};return m[s]||'bg-gray';}
function initials(n){return (n||'').split(' ').map(w=>w[0]||'').join('').toUpperCase().slice(0,2);}
function avt(name,role='student',size=''){return`<div class="avatar ${role} ${size}" data-i="${esc(initials(name))}">${esc(initials(name))}</div>`;}

// ─── MODAL ────────────────────────────────────────────────────────────────────
function openModal(html,title=''){
  $('#modalBody').innerHTML=(title?`<div class="modal-title">${title}</div>`:'')+html;
  $('#modalBg').classList.add('open');
}
function closeModal(){$('#modalBg').classList.remove('open');}
$('#modalX').onclick=closeModal;
$('#modalBg').onclick=e=>{if(e.target===$('#modalBg'))closeModal();};

// ─── TOAST ────────────────────────────────────────────────────────────────────
function toast(msg,ok=true){
  const t=document.createElement('div');
  t.className=`toast ${ok?'toast-ok':'toast-err'}`;t.textContent=msg;
  document.body.appendChild(t);
  setTimeout(()=>{t.style.opacity='0';t.style.transform='translateY(10px)';setTimeout(()=>t.remove(),300);},3000);
}

// ─── API ──────────────────────────────────────────────────────────────────────
async function api(ep,method='GET',body=null){
  const opts={method,headers:{'Content-Type':'application/json','Accept':'application/json'}};
  if(body)opts.body=JSON.stringify(body);
  const r=await fetch(`${APP_URL}/php/api/${ep}`,opts);
  return r.json();
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
let curTab='overview';
function setTab(tab){
  curTab=tab;
  $$('.nav-link').forEach(el=>el.classList.toggle('active',el.dataset.tab===tab));
  $('#pageTitle').textContent=tab.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  const fn=PAGES[ROLE]?.[tab];
  $('#content').innerHTML='<div class="spinner">Loading...</div>';
  setTimeout(()=>{$('#content').innerHTML=fn?fn():'<div class="spinner">Section not available.</div>';attachEvents(tab);},30);
}
$$('.nav-link').forEach(el=>el.addEventListener('click',e=>{e.preventDefault();setTab(el.dataset.tab);}));
$('#tog').onclick=()=>$('#sidebar').classList.toggle('open');

// ─── SHARED HELPERS ────────────────────────────────────────────────────────────
function statCard(icon,val,lbl,color){
  return`<div class="stat-card" style="border-top-color:${color}"><div class="stat-icon">${icon}</div><div class="stat-val" style="color:${color}">${esc(String(val))}</div><div class="stat-lbl">${esc(lbl)}</div></div>`;
}
function annHtml(a){
  const pc={Normal:'bg-gray',Important:'bg-amber',Urgent:'bg-red'}[a.priority||'Normal']||'bg-gray';
  return`<div class="ann-card"><div class="ann-head"><span class="badge ${pc}">${esc(a.priority||'Normal')}</span><span class="ann-title-t">${esc(a.title)}</span></div><div class="ann-body">${esc(a.body)}</div><div class="ann-meta">${esc(a.author||'')} · ${esc((a.created_at||'').slice(0,10))}</div></div>`;
}

// ─── GENERAL ADMIN PAGES ──────────────────────────────────────────────────────
const GA={
  overview(){
    const s=D.stats||{};
    const collected=parseFloat(s.fees_collected||0),budget=parseFloat(s.budget_total||0);
    const pct=budget?Math.round((collected/budget)*100):0;
    return`<div class="stats-row">
      ${statCard('🎓',s.students,'Total Students','#008751')}
      ${statCard('👩‍🏫',s.teachers,'Total Teachers','#0277bd')}
      ${statCard('👨‍👩‍👧',s.parents,'Total Parents','#c2185b')}
      ${statCard('🏫',s.classes,'Classes','#7c3aed')}
      ${statCard('💰',naira(s.fees_collected),'Fees Collected','#c9a84c')}
    </div>
    <div class="g2">
      <div class="card">
        <div class="card-head"><div class="card-title">Fee Collection — ${esc(D.term_name)}</div></div>
        <div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span>Collected: <strong>${naira(collected)}</strong></span><span>Budget: <strong>${naira(budget)}</strong></span></div><div class="prog-bar"><div class="prog-fill" style="width:${pct}%;background:#008751"></div></div><div style="font-size:11px;color:var(--text-3);margin-top:4px">${pct}% of budgeted fees collected</div></div>
        <div style="font-size:13px;color:var(--text-3)">Outstanding: <strong style="color:#d63031">${naira(budget-collected)}</strong></div>
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title">Announcements</div><button class="btn btn-green btn-sm" onclick="openNewAnnModal()">+ Post</button></div>
        ${(D.announcements||[]).slice(0,3).map(annHtml).join('')}
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <div class="card-head"><div class="card-title">Teacher Attendance Summary — ${esc(D.term_name)}</div></div>
      <div class="tbl-wrap"><table>
        <thead><tr><th>Staff ID</th><th>Teacher</th><th>Present</th><th>Absent</th><th>Late</th><th>Total Marked</th><th>Att. Rate</th></tr></thead>
        <tbody>${(D.teacher_attendance_summary||[]).map(t=>{
          const rate=t.total_marked?Math.round((t.present_days/t.total_marked)*100):0;
          return`<tr><td class="td-name" style="font-family:var(--mono)">${esc(t.staff_id)}</td><td>${esc(t.full_name)}</td><td class="att-present">${t.present_days}</td><td class="att-absent">${t.absent_days}</td><td class="att-late">${t.late_days}</td><td>${t.total_marked}</td><td><span class="badge ${rate>=90?'bg-green':rate>=75?'bg-amber':'bg-red'}">${rate}%</span></td></tr>`;
        }).join('')}</tbody>
      </table></div>
    </div>`;
  },

  teachers(){
    return`<div class="card-head" style="margin-bottom:14px"><div class="card-title" style="font-size:15px;font-weight:800;color:var(--text)">Teachers (${(D.teachers_list||[]).length})</div>
      <button class="btn btn-green" onclick="openAddTeacherModal()">+ Add Teacher</button></div>
    <div class="card"><div class="tbl-wrap"><table>
      <thead><tr><th>Staff ID</th><th>Name</th><th>Specialization</th><th>Qualification</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${(D.teachers_list||[]).map(t=>`<tr>
        <td style="font-family:var(--mono);font-size:12px">${esc(t.staff_id)}</td>
        <td><div style="display:flex;align-items:center;gap:8px">${avt(t.full_name,'teacher')}<span class="td-name">${esc(t.full_name)}</span></div></td>
        <td style="font-size:12px">${esc(t.subject_specialization||'—')}</td>
        <td style="font-size:12px;color:var(--text-3)">${esc(t.qualification||'—')}</td>
        <td style="font-size:12px">${esc(t.phone||'—')}</td>
        <td><span class="badge ${t.is_active?'bg-green':'bg-red'}">${t.is_active?'Active':'Inactive'}</span></td>
        <td><button class="btn btn-outline btn-sm" onclick="editTeacherModal(${t.user_id})">Edit</button>
            <button class="btn btn-red btn-sm" style="margin-left:4px" onclick="deleteUser(${t.user_id},'teacher')">Delete</button></td>
      </tr>`).join('')}</tbody>
    </table></div></div>`;
  },

  students(){
    return`<div class="card-head" style="margin-bottom:14px"><div class="card-title" style="font-size:15px;font-weight:800;color:var(--text)">Students (${(D.students_list||[]).length})</div>
      <button class="btn btn-green" onclick="openAddStudentModal()">+ Admit Student</button></div>
    <div class="card"><div class="tbl-wrap"><table>
      <thead><tr><th>Adm. No</th><th>Name</th><th>Class</th><th>Parent/Guardian</th><th>Gender</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${(D.students_list||[]).map(s=>`<tr>
        <td style="font-family:var(--mono);font-size:11px">${esc(s.admission_number)}</td>
        <td><div style="display:flex;align-items:center;gap:8px">${avt(s.full_name,'student')}<span class="td-name">${esc(s.full_name)}</span></div></td>
        <td><span class="badge bg-green">${esc(s.class_name)}</span></td>
        <td style="font-size:12px;color:var(--text-3)">${esc(s.parent_name||'—')}</td>
        <td style="font-size:12px">${esc(s.gender||'—')}</td>
        <td><span class="badge ${s.is_active?'bg-green':'bg-red'}">${s.is_active?'Active':'Inactive'}</span></td>
        <td><button class="btn btn-red btn-sm" onclick="deleteUser(${s.user_id},'student')">Delete</button></td>
      </tr>`).join('')}</tbody>
    </table></div></div>`;
  },

  parents(){
    return`<div class="card-head" style="margin-bottom:14px"><div class="card-title" style="font-size:15px;font-weight:800;color:var(--text)">Parents/Guardians (${(D.parents_list||[]).length})</div>
      <button class="btn btn-green" onclick="openAddParentModal()">+ Add Parent</button></div>
    <div class="card"><div class="tbl-wrap"><table>
      <thead><tr><th>Name</th><th>Username</th><th>Phone</th><th>Occupation</th><th>LGA/State</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${(D.parents_list||[]).map(p=>`<tr>
        <td><div style="display:flex;align-items:center;gap:8px">${avt(p.full_name,'parent')}<span class="td-name">${esc(p.full_name)}</span></div></td>
        <td style="font-family:var(--mono);font-size:12px">${esc(p.username)}</td>
        <td style="font-size:12px">${esc(p.phone||'—')}</td>
        <td style="font-size:12px;color:var(--text-3)">${esc(p.occupation||'—')}</td>
        <td style="font-size:12px">${esc(p.lga||'—')}, ${esc(p.state||'—')}</td>
        <td><span class="badge ${p.is_active?'bg-green':'bg-red'}">${p.is_active?'Active':'Inactive'}</span></td>
        <td><button class="btn btn-red btn-sm" onclick="deleteUser(${p.user_id},'parent')">Delete</button></td>
      </tr>`).join('')}</tbody>
    </table></div></div>`;
  },

  budget(){
    return`<div class="card-head" style="margin-bottom:14px"><div class="card-title" style="font-size:15px;font-weight:800;color:var(--text)">Fee Budget — ${esc(D.term_name)}</div>
      <button class="btn btn-green" onclick="openBudgetModal()">+ Prepare Budget</button></div>
    <div class="card">
      <div class="card-head"><div class="card-title">Published Budgets</div></div>
      <div class="tbl-wrap"><table>
        <thead><tr><th>Class</th><th>Tuition</th><th>Dev. Levy</th><th>PTA</th><th>Sports</th><th>Lab</th><th>Library</th><th>Exam</th><th>Other</th><th>TOTAL</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${(D.budgets||[]).map(b=>`<tr>
          <td class="td-name">${esc(b.class_name)}</td>
          <td style="font-family:var(--mono)">${naira(b.tuition_fee)}</td>
          <td style="font-family:var(--mono)">${naira(b.development_levy)}</td>
          <td style="font-family:var(--mono)">${naira(b.pta_levy)}</td>
          <td style="font-family:var(--mono)">${naira(b.sports_fee)}</td>
          <td style="font-family:var(--mono)">${naira(b.lab_fee)}</td>
          <td style="font-family:var(--mono)">${naira(b.library_fee)}</td>
          <td style="font-family:var(--mono)">${naira(b.exam_fee)}</td>
          <td style="font-family:var(--mono)">${naira(b.other_fee)}${b.other_fee_label?` (${esc(b.other_fee_label)})`:''}</td>
          <td style="font-family:var(--mono);font-weight:800;color:#008751">${naira(b.total_fee)}</td>
          <td><span class="badge ${b.status==='published'?'bg-green':'bg-amber'}">${esc(b.status)}</span></td>
          <td><button class="btn btn-outline btn-sm" onclick="viewBudgetDetail(${b.id})">View</button></td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  },

  teacher_att(){
    return`<div class="card">
      <div class="card-head"><div class="card-title">Teacher Attendance — Published to General Admin</div></div>
      ${(D.teacher_attendance_summary||[]).map(t=>{
        const rate=t.total_marked?Math.round((t.present_days/t.total_marked)*100):0;
        return`<div class="list-row">
          ${avt(t.full_name,'teacher')}
          <div class="lr-info"><div class="lr-name">${esc(t.full_name)}</div><div class="lr-sub">${esc(t.staff_id)}</div></div>
          <div style="display:flex;gap:16px;font-size:12px">
            <span class="att-present">✓ ${t.present_days}</span>
            <span class="att-absent">✗ ${t.absent_days}</span>
            <span class="att-late">⏰ ${t.late_days}</span>
          </div>
          <span class="badge ${rate>=90?'bg-green':rate>=75?'bg-amber':'bg-red'}">${rate}%</span>
        </div>`;
      }).join('')}
    </div>`;
  },

  announcements(){
    return`<div class="card-head" style="margin-bottom:14px"><div class="card-title" style="font-size:15px;font-weight:800;color:var(--text)">Announcements</div>
      <button class="btn btn-green" onclick="openNewAnnModal()">+ New Announcement</button></div>
    <div class="card">${(D.announcements||[]).map(annHtml).join('')}</div>`;
  }
};

// ─── ADMIN PAGES ──────────────────────────────────────────────────────────────
const AD={
  overview(){
    const s=D.stats||{};
    return`<div class="stats-row">
      ${statCard('🎓',s.students,'Students','#008751')}
      ${statCard('👩‍🏫',s.teachers,'Teachers','#0277bd')}
      ${statCard('⏳',s.results_pending,'Results Pending','#e17055')}
      ${statCard('💰',naira(s.fees_collected),'Fees This Term','#c9a84c')}
    </div>
    <div class="g2">
      <div class="card">
        <div class="card-head"><div class="card-title">Pending Result Approvals</div><span class="badge bg-amber">${(D.pending_results||[]).length} pending</span></div>
        ${(D.pending_results||[]).slice(0,5).map(r=>`<div class="list-row">
          ${avt(r.student_name,'student')}
          <div class="lr-info"><div class="lr-name">${esc(r.student_name)}</div><div class="lr-sub">${esc(r.subject_name)} · ${esc(r.class_name)} · by ${esc(r.teacher_name)}</div></div>
          <button class="btn btn-green btn-sm" onclick="approveResult(${r.id})">Approve</button>
        </div>`).join('')||'<div style="padding:16px;color:var(--text-3);font-size:13px">No pending results.</div>'}
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title">Announcements</div><button class="btn btn-green btn-sm" onclick="openNewAnnModal()">+ Post</button></div>
        ${(D.announcements||[]).slice(0,3).map(annHtml).join('')}
      </div>
    </div>`;
  },

  attendance(){
    return`<div class="card-head" style="margin-bottom:14px">
      <div class="card-title" style="font-size:15px;font-weight:800">Student Attendance — ${esc(D.term_name)}</div>
      <button class="btn btn-green" onclick="openMarkStudentAttModal()">+ Mark Attendance</button>
    </div>
    <div class="card"><div class="tbl-wrap"><table>
      <thead><tr><th>Date</th><th>Student</th><th>Class</th><th>Status</th><th>Reason</th></tr></thead>
      <tbody>${(D.all_results||[]).length===0?'<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--text-3)">No attendance records.</td></tr>':''}</tbody>
    </table></div></div>`;
  },

  results(){
    return`<div class="card-head" style="margin-bottom:14px">
      <div class="card-title" style="font-size:15px;font-weight:800">Results Management — ${esc(D.term_name)}</div>
    </div>
    <div style="display:grid;gap:10px;margin-bottom:16px">
      ${(D.pending_results||[]).length?`<div class="card" style="border-left:4px solid #e17055">
        <div class="card-head"><div class="card-title">⏳ Awaiting Approval (${(D.pending_results||[]).length})</div></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Student</th><th>Subject</th><th>Class</th><th>Teacher</th><th>CAT1</th><th>CAT2</th><th>HW</th><th>CT</th><th>Exam</th><th>Total</th><th>Action</th></tr></thead>
          <tbody>${(D.pending_results||[]).map(r=>`<tr>
            <td class="td-name">${esc(r.student_name)}</td>
            <td>${esc(r.subject_name)}</td>
            <td><span class="badge bg-green">${esc(r.class_name)}</span></td>
            <td style="font-size:12px;color:var(--text-3)">${esc(r.teacher_name)}</td>
            <td style="font-family:var(--mono)">${esc(r.cat1)}</td>
            <td style="font-family:var(--mono)">${esc(r.cat2)}</td>
            <td style="font-family:var(--mono)">${esc(r.home_task)}</td>
            <td style="font-family:var(--mono)">${esc(r.class_task)}</td>
            <td style="font-family:var(--mono)">${esc(r.exam)}</td>
            <td style="font-family:var(--mono);font-weight:800;color:${scoreColor(r.total)}">${esc(r.total)}</td>
            <td>
              <button class="btn btn-green btn-sm" onclick="approveAndPublish(${r.id})">✓ Approve & Publish</button>
              <button class="btn btn-outline btn-sm" onclick="editResult(${r.id})">Edit</button>
            </td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>`:''}
      <div class="card" style="border-left:4px solid #008751">
        <div class="card-head"><div class="card-title">✅ All Submitted Results (${(D.all_results||[]).length})</div>
          <button class="btn btn-green btn-sm" onclick="publishAllModal()">Publish All Approved</button>
        </div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Student</th><th>Subject</th><th>Class</th><th>Total</th><th>Grade</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${(D.all_results||[]).map(r=>{
            const g=nigeriaGrade(r.total);
            return`<tr>
              <td class="td-name">${esc(r.student_name)}</td><td>${esc(r.subject_name)}</td>
              <td><span class="badge bg-green">${esc(r.class_name)}</span></td>
              <td style="font-family:var(--mono);color:${scoreColor(r.total)};font-weight:700">${esc(r.total)}</td>
              <td><span class="${g.cls}" style="font-size:15px;font-weight:900">${g.g}</span></td>
              <td>${r.admin_approved?`<span class="badge bg-green">Approved</span>`:r.teacher_submitted?`<span class="badge bg-amber">Submitted</span>`:`<span class="badge bg-gray">Pending</span>`}
                  ${r.published_to_parent?`<span class="badge bg-blue" style="margin-left:3px">Published</span>`:''}</td>
              <td><button class="btn btn-outline btn-sm" onclick="editResult(${r.id})">Edit</button></td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>
    </div>`;
  },

  teacher_track(){
    return`<div class="card">
      <div class="card-head"><div class="card-title">Teacher Performance Tracking</div></div>
      <div class="tbl-wrap"><table>
        <thead><tr><th>Staff ID</th><th>Teacher</th><th>Subject</th><th>Students Graded</th><th>Class Avg Score</th><th>Present Days</th><th>Absent Days</th><th>Performance</th></tr></thead>
        <tbody>${(D.teacher_perf||[]).map(t=>{
          const avgScore=parseFloat(t.avg_class_score)||0;
          const perf=avgScore>=65?{lbl:'Good',cls:'bg-green'}:avgScore>=50?{lbl:'Average',cls:'bg-amber'}:{lbl:'Needs Improvement',cls:'bg-red'};
          return`<tr>
            <td style="font-family:var(--mono);font-size:12px">${esc(t.staff_id)}</td>
            <td><div style="display:flex;align-items:center;gap:8px">${avt(t.full_name,'teacher')}<span class="td-name">${esc(t.full_name)}</span></div></td>
            <td style="font-size:12px">${esc(t.subject_specialization||'—')}</td>
            <td style="font-family:var(--mono)">${t.students_graded}</td>
            <td style="font-family:var(--mono);color:${scoreColor(avgScore)};font-weight:700">${t.avg_class_score||'—'}</td>
            <td class="att-present">${t.present_days}</td>
            <td class="att-absent">${t.absent_days}</td>
            <td><span class="badge ${perf.cls}">${perf.lbl}</span></td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
    </div>`;
  },

  teacher_att(){
    return`<div class="card-head" style="margin-bottom:14px">
      <div class="card-title" style="font-size:15px;font-weight:800">Teacher Attendance — ${esc(D.term_name)}</div>
      <button class="btn btn-green" onclick="openMarkTeacherAttModal()">+ Mark Teacher Attendance</button>
    </div>
    <div class="card"><div class="tbl-wrap"><table>
      <thead><tr><th>Date</th><th>Teacher</th><th>Staff ID</th><th>Status</th><th>Reason</th><th>Published</th></tr></thead>
      <tbody>${(D.teacher_attendance||[]).map(a=>`<tr>
        <td style="font-family:var(--mono);font-size:12px">${esc(a.date)}</td>
        <td class="td-name">${esc(a.teacher_name)}</td>
        <td style="font-family:var(--mono);font-size:12px">${esc(a.staff_id)}</td>
        <td><span class="badge ${attBadge(a.status)}">${esc(a.status)}</span></td>
        <td style="font-size:12px;color:var(--text-3)">${esc(a.reason||'—')}</td>
        <td>${a.published?`<span class="badge bg-green">Published</span>`:`<button class="btn btn-outline btn-sm" onclick="publishTAttRecord(${a.id})">Publish</button>`}</td>
      </tr>`).join('')}</tbody>
    </table></div></div>`;
  },

  messages(){
    return`<div class="card">
      <div class="card-head"><div class="card-title">Messages</div></div>
      ${(D.messages||[]).map(m=>`<div class="ann-card">
        <div class="ann-head"><span class="badge ${m.from_user_id==UDATA.id?'bg-blue':'bg-green'}">${m.from_user_id==UDATA.id?'Sent':'Received'}</span>
          <span class="ann-title-t">${esc(m.subject)}</span></div>
        <div class="ann-body">${esc(m.body)}</div>
        <div class="ann-meta">${esc(m.from_name)} · ${esc((m.sent_at||'').slice(0,10))}</div>
      </div>`).join('')}
    </div>`;
  },

  announcements(){
    return`<div class="card-head" style="margin-bottom:14px">
      <div class="card-title" style="font-size:15px;font-weight:800">Announcements</div>
      <button class="btn btn-green" onclick="openNewAnnModal()">+ New Announcement</button></div>
    <div class="card">${(D.announcements||[]).map(annHtml).join('')}</div>`;
  }
};

// ─── TEACHER PAGES ────────────────────────────────────────────────────────────
const TC={
  overview(){
    const submitted=(D.my_results||[]).filter(r=>r.teacher_submitted).length;
    const approved=(D.my_results||[]).filter(r=>r.admin_approved).length;
    return`<div class="stats-row">
      ${statCard('👥',(D.my_students||[]).length,'My Students','#008751')}
      ${statCard('📚',(D.my_classes||[]).length,'Assigned Classes','#0277bd')}
      ${statCard('📝',submitted,'Results Submitted','#e17055')}
      ${statCard('✅',approved,'Results Approved','#008751')}
    </div>
    <div class="g2">
      <div class="card">
        <div class="card-head"><div class="card-title">My Classes & Subjects</div></div>
        ${(D.my_classes||[]).map(c=>`<div class="list-row">
          <div style="width:36px;height:36px;background:var(--green-l);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:18px">📚</div>
          <div class="lr-info"><div class="lr-name">${esc(c.name)}</div><div class="lr-sub">${esc(c.subject_name)}</div></div>
          <span class="badge bg-green">${esc(c.level)}</span>
        </div>`).join('')}
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title">Notice Board</div></div>
        ${(D.announcements||[]).slice(0,4).map(a=>`<div class="ann-card">
          <div class="ann-title-t" style="font-size:13px">${esc(a.title)}</div>
          <div class="ann-body" style="font-size:12px">${esc((a.body||'').slice(0,100))}${(a.body||'').length>100?'...':''}</div>
        </div>`).join('')}
      </div>
    </div>`;
  },

  results(){
    return`<div class="card-head" style="margin-bottom:14px">
      <div class="card-title" style="font-size:15px;font-weight:800">Results Entry & Submission</div>
      <button class="btn btn-green" onclick="openEnterResultModal()">+ Enter/Update Results</button>
    </div>
    <div class="card">
      <div class="card-head"><div class="card-title">CAT1 (10) · CAT2 (10) · HW (10) · Class Task (10) · Exam (60) = Total (100)</div></div>
      <div class="tbl-wrap"><table>
        <thead><tr><th>Student</th><th>Class</th><th>Subject</th><th>CAT1</th><th>CAT2</th><th>HW</th><th>CT</th><th>Exam</th><th>Total</th><th>Grade</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${(D.my_results||[]).map(r=>{
          const g=nigeriaGrade(r.total);
          return`<tr>
            <td class="td-name">${esc(r.student_name)}</td>
            <td><span class="badge bg-green">${esc(r.class_name)}</span></td>
            <td style="font-size:12px">${esc(r.subject_name)}</td>
            <td style="font-family:var(--mono)">${esc(r.cat1)}</td>
            <td style="font-family:var(--mono)">${esc(r.cat2)}</td>
            <td style="font-family:var(--mono)">${esc(r.home_task)}</td>
            <td style="font-family:var(--mono)">${esc(r.class_task)}</td>
            <td style="font-family:var(--mono)">${esc(r.exam)}</td>
            <td style="font-family:var(--mono);font-weight:800;color:${scoreColor(r.total)}">${esc(r.total)}</td>
            <td><span class="${g.cls}" style="font-weight:900;font-size:15px">${g.g}</span></td>
            <td>${r.admin_approved?`<span class="badge bg-green">Approved</span>`:r.teacher_submitted?`<span class="badge bg-amber">Submitted</span>`:`<span class="badge bg-gray">Draft</span>`}</td>
            <td>${!r.admin_approved?`<button class="btn btn-green btn-sm" onclick="submitResult(${r.id})">Submit</button>`:`<span style="font-size:11px;color:var(--text-3)">Locked</span>`}</td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
    </div>`;
  },

  attendance(){
    return`<div class="card-head" style="margin-bottom:14px">
      <div class="card-title" style="font-size:15px;font-weight:800">Mark Student Attendance</div>
      <button class="btn btn-green" onclick="openMarkAttModal()">Mark Today's Attendance</button>
    </div>
    <div class="card">
      <div class="card-head"><div class="card-title">Today's Attendance</div></div>
      ${(D.attendance_today||[]).length?`<div class="tbl-wrap"><table>
        <thead><tr><th>Student</th><th>Status</th><th>Reason</th></tr></thead>
        <tbody>${D.attendance_today.map(a=>`<tr>
          <td class="td-name">${esc(a.student_name)}</td>
          <td><span class="badge ${attBadge(a.status)}">${esc(a.status)}</span></td>
          <td style="font-size:12px;color:var(--text-3)">${esc(a.reason||'—')}</td>
        </tr>`).join('')}</tbody>
      </table></div>`:`<div style="padding:24px;text-align:center;color:var(--text-3)">No attendance marked for today yet.</div>`}
    </div>`;
  },

  messages(){
    return`<div class="card">
      <div class="card-head"><div class="card-title">Messages</div></div>
      ${(D.messages||[]).map(m=>`<div class="ann-card">
        <div class="ann-head"><span class="badge bg-green">From: ${esc(m.from_name)}</span></div>
        <div class="ann-title-t">${esc(m.subject)}</div>
        <div class="ann-body">${esc(m.body)}</div>
        <div class="ann-meta">${esc((m.sent_at||'').slice(0,10))}</div>
      </div>`).join('')||'<div style="padding:20px;color:var(--text-3)">No messages.</div>'}
    </div>`;
  },

  announcements(){
    return`<div class="card">
      <div class="card-head"><div class="card-title">Notice Board</div></div>
      ${(D.announcements||[]).map(annHtml).join('')}
    </div>`;
  }
};

// ─── PARENT PAGES ─────────────────────────────────────────────────────────────
const PA={
  overview(){
    const kids=D.children||[];
    return`${kids.map(c=>`<div class="card" style="margin-bottom:14px;border-left:4px solid #c2185b">
      <div style="display:flex;align-items:center;gap:14px">
        ${avt(c.full_name,'student','av-lg')}
        <div><div style="font-size:18px;font-weight:800">${esc(c.full_name)}</div>
          <div style="color:var(--green-d);font-size:13px;font-weight:600">${esc(c.class_name)}</div>
          <div style="font-size:12px;color:var(--text-3)">${esc(c.admission_number)}</div>
        </div>
      </div>
    </div>`).join('')}
    <div class="g2">
      <div class="card"><div class="card-head"><div class="card-title">Announcements</div></div>
        ${(D.announcements||[]).slice(0,3).map(annHtml).join('')}
      </div>
      <div class="card"><div class="card-head"><div class="card-title">Messages</div></div>
        ${(D.messages||[]).slice(0,4).map(m=>`<div class="ann-card">
          <div class="ann-title-t" style="font-size:13px">${esc(m.subject)}</div>
          <div class="ann-body" style="font-size:12px">${esc((m.body||'').slice(0,100))}</div>
          <div class="ann-meta">From: ${esc(m.from_name)}</div>
        </div>`).join('')||'<div style="padding:12px;color:var(--text-3);font-size:13px">No messages.</div>'}
      </div>
    </div>`;
  },

  results(){
    const kids=D.children||[]; const results=D.results||[];
    if(!kids.length) return`<div class="card"><div style="padding:30px;text-align:center;color:var(--text-3)">No children linked to your account.</div></div>`;
    return kids.map(c=>{
      const cr=results.filter(r=>r.student_id==c.id);
      const total=cr.reduce((s,r)=>s+parseFloat(r.total||0),0);
      const avg=cr.length?Math.round(total/cr.length):0;
      const pos='-';
      return`<div class="card" style="margin-bottom:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:12px;border-bottom:2px solid var(--green-l)">
          <div style="display:flex;align-items:center;gap:10px">
            ${avt(c.full_name,'student')}
            <div><div style="font-weight:800;font-size:16px">${esc(c.full_name)}</div>
              <div style="font-size:12px;color:var(--text-3)">${esc(c.class_name)} · ${esc(D.term_name)} · ${esc(D.session_name)}</div>
            </div>
          </div>
          <div style="display:flex;gap:10px">
            <button class="btn btn-outline btn-sm no-print" onclick="printResult('${c.id}')">🖨️ Print Result</button>
          </div>
        </div>
        <div class="tbl-wrap" id="resultTable_${c.id}">
          <table class="result-table">
            <thead><tr><th style="width:180px">Subject</th><th>CAT 1<br><small>(10)</small></th><th>CAT 2<br><small>(10)</small></th><th>Home Task<br><small>(10)</small></th><th>Class Task<br><small>(10)</small></th><th>Exam<br><small>(60)</small></th><th>Total<br><small>(100)</small></th><th>Grade</th><th>Remark</th></tr></thead>
            <tbody>${cr.map(r=>{
              const g=nigeriaGrade(r.total);
              return`<tr>
                <td>${esc(r.subject_name)}</td>
                <td>${esc(r.cat1)}</td><td>${esc(r.cat2)}</td><td>${esc(r.home_task)}</td><td>${esc(r.class_task)}</td>
                <td>${esc(r.exam)}</td>
                <td style="font-weight:800;color:${scoreColor(r.total)}">${esc(r.total)}</td>
                <td class="${g.cls}" style="font-size:15px;font-weight:900">${g.g}</td>
                <td style="font-size:11px">${g.r}</td>
              </tr>`;
            }).join('')}</tbody>
            <tfoot><tr><td colspan="6">Average Score</td><td colspan="3" style="color:${scoreColor(avg)};font-size:15px">${avg}/100 — ${nigeriaGrade(avg).r}</td></tr></tfoot>
          </table>
        </div>
      </div>`;
    }).join('');
  },

  attendance(){
    return`<div class="card">
      <div class="card-head"><div class="card-title">Attendance Records — ${esc(D.term_name)}</div></div>
      <div class="tbl-wrap"><table>
        <thead><tr><th>Child</th><th>Class</th><th>Date</th><th>Status</th><th>Reason</th></tr></thead>
        <tbody>${(D.attendance||[]).map(a=>`<tr>
          <td class="td-name">${esc(a.student_name)}</td>
          <td><span class="badge bg-green">${esc(a.class_name)}</span></td>
          <td style="font-family:var(--mono);font-size:12px">${esc(a.date)}</td>
          <td><span class="badge ${attBadge(a.status)}">${esc(a.status)}</span></td>
          <td style="font-size:12px;color:var(--text-3)">${esc(a.reason||'—')}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  },

  fees(){
    const budgets=D.fee_budgets||[]; const payments=D.payments||[];
    return`<div class="card-head" style="margin-bottom:14px">
      <div class="card-title" style="font-size:15px;font-weight:800">School Fees — ${esc(D.term_name)}</div>
    </div>
    ${budgets.map(b=>{
      const childPayments=payments.filter(p=>p.budget_id==b.id);
      const totalPaid=childPayments.reduce((s,p)=>s+parseFloat(p.amount_paid||0),0);
      const pct=Math.round((totalPaid/b.total_fee)*100);
      return`<div class="card" style="margin-bottom:14px">
        <div class="card-head"><div class="card-title">${esc(b.class_name)} — Fee Schedule</div>
          <button class="btn btn-green btn-sm" onclick="openPayModal(${b.id})">Make Payment</button>
        </div>
        <div class="fee-breakdown">
          <div class="fee-row"><span class="fee-lbl">Tuition Fee</span><span class="fee-val">${naira(b.tuition_fee)}</span></div>
          ${b.development_levy>0?`<div class="fee-row"><span class="fee-lbl">Development Levy</span><span class="fee-val">${naira(b.development_levy)}</span></div>`:''}
          ${b.pta_levy>0?`<div class="fee-row"><span class="fee-lbl">PTA Levy</span><span class="fee-val">${naira(b.pta_levy)}</span></div>`:''}
          ${b.sports_fee>0?`<div class="fee-row"><span class="fee-lbl">Sports Fee</span><span class="fee-val">${naira(b.sports_fee)}</span></div>`:''}
          ${b.lab_fee>0?`<div class="fee-row"><span class="fee-lbl">Laboratory Fee</span><span class="fee-val">${naira(b.lab_fee)}</span></div>`:''}
          ${b.library_fee>0?`<div class="fee-row"><span class="fee-lbl">Library Fee</span><span class="fee-val">${naira(b.library_fee)}</span></div>`:''}
          ${b.exam_fee>0?`<div class="fee-row"><span class="fee-lbl">Examination Fee</span><span class="fee-val">${naira(b.exam_fee)}</span></div>`:''}
          ${b.other_fee>0?`<div class="fee-row"><span class="fee-lbl">${esc(b.other_fee_label||'Other Fee')}</span><span class="fee-val">${naira(b.other_fee)}</span></div>`:''}
          <div class="fee-row" style="margin-top:6px"><span class="fee-lbl">TOTAL PAYABLE</span><span class="fee-val" style="color:#008751;font-size:16px">${naira(b.total_fee)}</span></div>
        </div>
        <div style="margin-top:10px">
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>Paid: <strong style="color:#008751">${naira(totalPaid)}</strong></span><span>Balance: <strong style="color:#d63031">${naira(b.total_fee-totalPaid)}</strong></span></div>
          <div class="prog-bar"><div class="prog-fill" style="width:${pct}%;background:${pct>=100?'#008751':'#c9a84c'}"></div></div>
        </div>
        ${childPayments.length?`<div style="margin-top:12px"><div class="card-title" style="margin-bottom:8px">Payment History</div>
          <div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Reference</th><th>Receipt</th></tr></thead>
          <tbody>${childPayments.map(p=>`<tr>
            <td style="font-family:var(--mono);font-size:12px">${esc(p.payment_date)}</td>
            <td style="font-family:var(--mono);font-weight:700;color:#008751">${naira(p.amount_paid)}</td>
            <td><span class="badge bg-blue">${esc(p.payment_method)}</span></td>
            <td style="font-size:11px;color:var(--text-3)">${esc(p.transaction_ref||'—')}</td>
            <td style="font-family:var(--mono);font-size:11px">${esc(p.receipt_number)}</td>
          </tr>`).join('')}</tbody></table></div></div>`:''}
      </div>`;
    }).join('')}`;
  },

  messages(){
    return`<div class="card">
      <div class="card-head"><div class="card-title">Messages from School</div></div>
      ${(D.messages||[]).map(m=>`<div class="ann-card">
        <div class="ann-head"><span class="badge bg-green">From: ${esc(m.from_name)}</span></div>
        <div class="ann-title-t">${esc(m.subject)}</div>
        <div class="ann-body">${esc(m.body)}</div>
        <div class="ann-meta">${esc((m.sent_at||'').slice(0,10))}</div>
      </div>`).join('')||'<div style="padding:20px;color:var(--text-3)">No messages.</div>'}
    </div>`;
  }
};

// ─── STUDENT PAGES ────────────────────────────────────────────────────────────
const ST={
  overview(){
    const s=D.student||{};
    const res=D.results||[];
    const avg=res.length?Math.round(res.reduce((a,r)=>a+parseFloat(r.total||0),0)/res.length):0;
    return`<div class="card" style="margin-bottom:16px;border-left:4px solid #0277bd">
      <div style="display:flex;align-items:center;gap:16px">
        ${avt(s.full_name,'student','av-xl')}
        <div><div style="font-size:20px;font-weight:800">${esc(s.full_name)}</div>
          <div style="color:var(--green-d);font-weight:600">${esc(s.class_name)}</div>
          <div style="font-size:12px;color:var(--text-3)">Adm. No: ${esc(s.admission_number)}</div>
        </div>
        <div style="margin-left:auto;text-align:center"><div style="font-size:32px;font-weight:900;font-family:var(--mono);color:${scoreColor(avg)}">${avg}%</div><div style="font-size:11px;color:var(--text-3);text-transform:uppercase">Term Average</div></div>
      </div>
    </div>
    <div class="g2">
      <div class="card"><div class="card-head"><div class="card-title">My Subjects This Term</div></div>
        ${res.map(r=>{const g=nigeriaGrade(r.total);return`<div class="list-row">
          <div style="width:40px;height:40px;background:${scoreColor(r.total)}20;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:900;color:${scoreColor(r.total)}">${g.g}</div>
          <div class="lr-info"><div class="lr-name">${esc(r.subject_name)}</div><div class="lr-sub">by ${esc(r.teacher_name)}</div></div>
          <span style="font-family:var(--mono);font-weight:800;color:${scoreColor(r.total)}">${esc(r.total)}/100</span>
        </div>`;}).join('')||'<div style="padding:16px;color:var(--text-3)">Results not yet published.</div>'}
      </div>
      <div class="card"><div class="card-head"><div class="card-title">Announcements</div></div>
        ${(D.announcements||[]).slice(0,4).map(a=>`<div class="ann-card">
          <div class="ann-title-t" style="font-size:13px">${esc(a.title)}</div>
          <div class="ann-body" style="font-size:12px">${esc((a.body||'').slice(0,90))}${(a.body||'').length>90?'...':''}</div>
        </div>`).join('')}
      </div>
    </div>`;
  },

  results(){
    const s=D.student||{};
    const res=D.results||[];
    const avg=res.length?Math.round(res.reduce((a,r)=>a+parseFloat(r.total||0),0)/res.length):0;
    if(!res.length) return`<div class="card"><div style="padding:40px;text-align:center;color:var(--text-3)"><div style="font-size:48px;margin-bottom:12px">📊</div><div style="font-size:16px;font-weight:700">Results Not Yet Published</div><div style="font-size:13px;margin-top:6px">Your results will appear here once your teacher submits and the admin approves them.</div></div></div>`;
    return`<div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;padding-bottom:12px;border-bottom:2px solid var(--green-l)">
        <div>
          <div style="font-size:18px;font-weight:800">${esc(s.full_name)}</div>
          <div style="font-size:13px;color:var(--text-3)">${esc(s.class_name)} · ${esc(D.term_name)} · ${esc(D.session_name)}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:28px;font-weight:900;font-family:var(--mono);color:${scoreColor(avg)}">${avg}%</div>
          <div style="font-size:11px;color:var(--text-3)">${nigeriaGrade(avg).r}</div>
        </div>
      </div>
      <div class="tbl-wrap">
        <table class="result-table">
          <thead><tr><th>Subject</th><th>CAT 1<br>(10)</th><th>CAT 2<br>(10)</th><th>Home Task<br>(10)</th><th>Class Task<br>(10)</th><th>Exam<br>(60)</th><th>Total<br>(100)</th><th>Grade</th><th>Remark</th></tr></thead>
          <tbody>${res.map(r=>{const g=nigeriaGrade(r.total);return`<tr>
            <td>${esc(r.subject_name)}</td>
            <td>${esc(r.cat1)}</td><td>${esc(r.cat2)}</td><td>${esc(r.home_task)}</td><td>${esc(r.class_task)}</td>
            <td>${esc(r.exam)}</td>
            <td style="font-weight:800;color:${scoreColor(r.total)}">${esc(r.total)}</td>
            <td class="${g.cls}" style="font-size:15px;font-weight:900">${g.g}</td>
            <td style="font-size:11px">${g.r}</td>
          </tr>`;}).join('')}</tbody>
          <tfoot><tr><td colspan="6" style="text-align:right">AVERAGE:</td><td colspan="3" style="color:${scoreColor(avg)}">${avg}/100 — ${nigeriaGrade(avg).r}</td></tr></tfoot>
        </table>
      </div>
      <div style="margin-top:12px;padding:12px;background:var(--green-l);border-radius:8px;font-size:12px;color:var(--green-d)">
        <strong>Grading Scale:</strong> A=75-100 (Distinction) · B=65-74 (Credit) · C=55-64 (Merit) · D=45-54 (Pass) · E=40-44 (Poor) · F=0-39 (Fail)
      </div>
    </div>`;
  },

  attendance(){
    const att=D.attendance||[];
    const present=att.filter(a=>a.status==='Present').length;
    const total=att.length;
    const rate=total?Math.round((present/total)*100):0;
    return`<div class="stats-row" style="grid-template-columns:repeat(3,1fr)">
      ${statCard('📅',total,'Total Days Marked','#0277bd')}
      ${statCard('✅',present,'Days Present','#008751')}
      ${statCard('📊',rate+'%','Attendance Rate',rate>=75?'#008751':'#d63031')}
    </div>
    <div class="card">
      <div class="card-head"><div class="card-title">Attendance Record — ${esc(D.term_name)}</div></div>
      <div class="tbl-wrap"><table>
        <thead><tr><th>Date</th><th>Class</th><th>Status</th><th>Reason</th></tr></thead>
        <tbody>${att.map(a=>`<tr>
          <td style="font-family:var(--mono);font-size:12px">${esc(a.date)}</td>
          <td><span class="badge bg-green">${esc(a.class_name)}</span></td>
          <td><span class="badge ${attBadge(a.status)}">${esc(a.status)}</span></td>
          <td style="font-size:12px;color:var(--text-3)">${esc(a.reason||'—')}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  },

  announcements(){
    return`<div class="card">
      <div class="card-head"><div class="card-title">School Announcements</div></div>
      ${(D.announcements||[]).map(annHtml).join('')||'<div style="padding:20px;color:var(--text-3)">No announcements.</div>'}
    </div>`;
  }
};

const PAGES={general_admin:GA,admin:AD,teacher:TC,parent:PA,student:ST};

// ─── MODAL FORMS & ACTIONS ────────────────────────────────────────────────────
function openAddTeacherModal(){
  openModal(`<form id="addTeacherForm">
    <div class="form-row"><div class="fgroup"><label>Full Name</label><input name="full_name" required placeholder="e.g. Mr. Emeka Obi"></div>
    <div class="fgroup"><label>Username</label><input name="username" required placeholder="e.g. mr.obi"></div></div>
    <div class="form-row"><div class="fgroup"><label>Email</label><input type="email" name="email" placeholder="e.obi@school.edu.ng"></div>
    <div class="fgroup"><label>Phone</label><input name="phone" placeholder="080XXXXXXXX"></div></div>
    <div class="form-row"><div class="fgroup"><label>Staff ID</label><input name="staff_id" required placeholder="TCH/XXX"></div>
    <div class="fgroup"><label>Subject Specialization</label><input name="subject_specialization" placeholder="e.g. Mathematics"></div></div>
    <div class="form-row"><div class="fgroup"><label>Qualification</label><input name="qualification" placeholder="e.g. B.Sc, PGDE"></div>
    <div class="fgroup"><label>Department</label><input name="department" placeholder="e.g. Science"></div></div>
    <div class="form-row"><div class="fgroup"><label>State of Origin</label><input name="state_of_origin" placeholder="e.g. Anambra"></div>
    <div class="fgroup"><label>Salary (₦)</label><input type="number" name="salary" placeholder="e.g. 85000"></div></div>
    <div class="form-acts"><button type="submit" class="btn btn-green">Add Teacher</button><button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button></div>
  </form>`,'Add New Teacher');
}

function openAddStudentModal(){
  const classes=(D.classes||[]).map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
  const parents=(D.parents_list||[]).map(p=>`<option value="${p.id}">${esc(p.full_name)}</option>`).join('');
  openModal(`<form id="addStudentForm">
    <div class="form-row"><div class="fgroup"><label>Full Name</label><input name="full_name" required placeholder="e.g. Chidi Okafor"></div>
    <div class="fgroup"><label>Username</label><input name="username" required placeholder="e.g. chidi.okafor"></div></div>
    <div class="form-row"><div class="fgroup"><label>Admission Number</label><input name="admission_number" required placeholder="NSS/2025/XXX"></div>
    <div class="fgroup"><label>Class</label><select name="class_id" required><option value="">Select Class</option>${classes}</select></div></div>
    <div class="form-row"><div class="fgroup"><label>Date of Birth</label><input type="date" name="date_of_birth" required></div>
    <div class="fgroup"><label>Gender</label><select name="gender"><option value="Male">Male</option><option value="Female">Female</option></select></div></div>
    <div class="form-row"><div class="fgroup"><label>State of Origin</label><input name="state_of_origin" placeholder="e.g. Enugu"></div>
    <div class="fgroup"><label>LGA</label><input name="lga" placeholder="e.g. Enugu North"></div></div>
    <div class="form-row"><div class="fgroup"><label>Religion</label><select name="religion"><option value="Christianity">Christianity</option><option value="Islam">Islam</option><option value="Traditional">Traditional</option><option value="Other">Other</option></select></div>
    <div class="fgroup"><label>Blood Group</label><select name="blood_group"><option value="O+">O+</option><option value="O-">O-</option><option value="A+">A+</option><option value="A-">A-</option><option value="B+">B+</option><option value="B-">B-</option><option value="AB+">AB+</option><option value="AB-">AB-</option></select></div></div>
    <div class="fgroup"><label>Parent/Guardian</label><select name="parent_id"><option value="">No Parent Linked</option>${parents}</select></div>
    <div class="form-acts"><button type="submit" class="btn btn-green">Admit Student</button><button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button></div>
  </form>`,'Admit New Student');
}

function openAddParentModal(){
  openModal(`<form id="addParentForm">
    <div class="form-row"><div class="fgroup"><label>Full Name</label><input name="full_name" required placeholder="e.g. Engr. Ikenna Obi"></div>
    <div class="fgroup"><label>Username</label><input name="username" required placeholder="e.g. i.obi"></div></div>
    <div class="form-row"><div class="fgroup"><label>Phone</label><input name="phone" required placeholder="080XXXXXXXX"></div>
    <div class="fgroup"><label>Email</label><input type="email" name="email" placeholder="email@gmail.com"></div></div>
    <div class="form-row"><div class="fgroup"><label>Occupation</label><input name="occupation" placeholder="e.g. Engineer"></div>
    <div class="fgroup"><label>LGA</label><input name="lga" placeholder="e.g. Ikeja"></div></div>
    <div class="form-row"><div class="fgroup"><label>State</label><input name="state" placeholder="e.g. Lagos"></div>
    <div class="fgroup"><label>NIN (optional)</label><input name="nin" placeholder="National ID Number"></div></div>
    <div class="fgroup"><label>Home Address</label><textarea name="address" placeholder="Full address..."></textarea></div>
    <div class="form-acts"><button type="submit" class="btn btn-green">Add Parent</button><button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button></div>
  </form>`,'Add Parent/Guardian');
}

function openBudgetModal(){
  const classes=(D.classes||[]).map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
  openModal(`<form id="budgetForm">
    <div class="fgroup"><label>Class</label><select name="class_id" required><option value="">Select Class</option>${classes}</select></div>
    <div style="background:var(--green-l);border-radius:8px;padding:14px;margin-bottom:14px">
      <div style="font-size:12px;font-weight:700;color:var(--green-d);margin-bottom:10px;text-transform:uppercase">Fee Components (₦)</div>
      <div class="form-row"><div class="fgroup"><label>Tuition Fee</label><input type="number" name="tuition_fee" value="25000" min="0"></div>
      <div class="fgroup"><label>Development Levy</label><input type="number" name="development_levy" value="5000" min="0"></div></div>
      <div class="form-row"><div class="fgroup"><label>PTA Levy</label><input type="number" name="pta_levy" value="2000" min="0"></div>
      <div class="fgroup"><label>Sports Fee</label><input type="number" name="sports_fee" value="1500" min="0"></div></div>
      <div class="form-row"><div class="fgroup"><label>Laboratory Fee</label><input type="number" name="lab_fee" value="0" min="0"></div>
      <div class="fgroup"><label>Library Fee</label><input type="number" name="library_fee" value="500" min="0"></div></div>
      <div class="form-row"><div class="fgroup"><label>Uniform Fee</label><input type="number" name="uniform_fee" value="0" min="0"></div>
      <div class="fgroup"><label>Examination Fee</label><input type="number" name="exam_fee" value="3000" min="0"></div></div>
      <div class="form-row"><div class="fgroup"><label>Other Fee</label><input type="number" name="other_fee" value="0" min="0"></div>
      <div class="fgroup"><label>Other Fee Label</label><input name="other_fee_label" placeholder="e.g. Computer Fee"></div></div>
    </div>
    <div class="fgroup"><label>Notes</label><textarea name="notes" placeholder="Additional notes..."></textarea></div>
    <div class="form-acts">
      <button type="submit" name="action" value="draft" class="btn btn-outline">Save as Draft</button>
      <button type="submit" name="action" value="published" class="btn btn-green">Publish Budget</button>
      <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>
  </form>`,'Prepare Fee Budget');
}

function openEnterResultModal(){
  const classes=(D.my_classes||[]);
  const students=(D.my_students||[]);
  openModal(`<form id="enterResultForm">
    <div style="background:#e3f2fd;border-radius:8px;padding:10px 14px;margin-bottom:14px;font-size:12px;color:#0277bd"><strong>Score Guide:</strong> CAT1 & CAT2: 0-10 each · Home Task: 0-10 · Class Task: 0-10 · Exam: 0-60 · Total = 100</div>
    <div class="form-row">
      <div class="fgroup"><label>Student</label><select name="student_id" required><option value="">Select Student</option>${students.map(s=>`<option value="${s.id}">${esc(s.full_name)} (${esc(s.class_name)})</option>`).join('')}</select></div>
      <div class="fgroup"><label>Subject (Class)</label><select name="class_subject" required><option value="">Select Subject</option>${classes.map(c=>`<option value="${c.id}|${c.subject_id}">${esc(c.subject_name)} — ${esc(c.name)}</option>`).join('')}</select></div>
    </div>
    <div class="form-row3">
      <div class="fgroup"><label>CAT 1 (max 10)</label><input type="number" name="cat1" min="0" max="10" step="0.5" value="0" class="score-input" style="width:100%"></div>
      <div class="fgroup"><label>CAT 2 (max 10)</label><input type="number" name="cat2" min="0" max="10" step="0.5" value="0" class="score-input" style="width:100%"></div>
      <div class="fgroup"><label>Home Task (max 10)</label><input type="number" name="home_task" min="0" max="10" step="0.5" value="0" class="score-input" style="width:100%"></div>
    </div>
    <div class="form-row">
      <div class="fgroup"><label>Class Task (max 10)</label><input type="number" name="class_task" min="0" max="10" step="0.5" value="0" class="score-input" style="width:100%"></div>
      <div class="fgroup"><label>Exam Score (max 60)</label><input type="number" name="exam" min="0" max="60" step="0.5" value="0" class="score-input" style="width:100%"></div>
    </div>
    <div style="background:var(--green-l);border-radius:8px;padding:10px 14px;font-size:14px;font-weight:700;color:var(--green-d);margin:10px 0" id="liveTotalDisplay">Total: 0 / 100</div>
    <div class="fgroup"><label>Teacher's Remark</label><input name="teacher_remark" placeholder="e.g. Excellent performance, Keep it up!"></div>
    <div class="form-acts">
      <button type="submit" name="save_type" value="draft" class="btn btn-outline">Save as Draft</button>
      <button type="submit" name="save_type" value="submit" class="btn btn-green">Save & Submit to Admin</button>
      <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>
  </form>`,'Enter Student Results');

  // Live total calculator
  const fields=['cat1','cat2','home_task','class_task','exam'];
  function updateTotal(){
    const vals=fields.map(f=>parseFloat(document.querySelector(`[name="${f}"]`)?.value||0));
    const total=vals.reduce((a,b)=>a+b,0);
    const g=nigeriaGrade(total);
    const d=$('#liveTotalDisplay');
    if(d)d.innerHTML=`Total: <span style="font-size:18px;color:${scoreColor(total)}">${total}</span> / 100 — Grade: <span class="${g.cls}" style="font-size:18px">${g.g}</span> (${g.r})`;
  }
  fields.forEach(f=>document.querySelector(`[name="${f}"]`)?.addEventListener('input',updateTotal));
}

function openMarkAttModal(){
  const students=(D.my_students||[]);
  const myClasses=(D.my_classes||[]);
  openModal(`<form id="markAttForm">
    <div class="form-row">
      <div class="fgroup"><label>Date</label><input type="date" name="date" value="${new Date().toISOString().slice(0,10)}" required></div>
      <div class="fgroup"><label>Class</label><select name="class_id" required><option value="">Select Class</option>${myClasses.map((c,i)=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
    </div>
    <div id="studentAttList" style="margin-top:10px"></div>
    <div class="form-acts"><button type="submit" class="btn btn-green">Save Attendance</button><button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button></div>
  </form>`,'Mark Student Attendance');

  document.querySelector('[name="class_id"]')?.addEventListener('change',function(){
    const cid=this.value;
    const studs=students.filter(s=>s.class_id==cid||s.class_name===(D.my_classes||[]).find(c=>c.id==cid)?.name);
    $('#studentAttList').innerHTML=`<div class="tbl-wrap"><table><thead><tr><th>Student</th><th>Status</th><th>Reason (if absent/late)</th></tr></thead><tbody>
    ${studs.map(s=>`<tr>
      <td class="td-name">${esc(s.full_name)}</td>
      <td><select name="att_${s.id}" style="padding:4px 8px;border:1px solid #ddd;border-radius:5px;font-size:12px">
        <option value="Present">Present</option><option value="Absent">Absent</option><option value="Late">Late</option><option value="Excused">Excused</option>
      </select><input type="hidden" name="sid_${s.id}" value="${s.id}"></td>
      <td><input name="reason_${s.id}" placeholder="Reason..." style="width:100%;padding:4px 8px;border:1px solid #ddd;border-radius:5px;font-size:12px"></td>
    </tr>`).join('')}</tbody></table></div>
    <input type="hidden" name="student_ids" value="${studs.map(s=>s.id).join(',')}">`;
  });
}

function openMarkTeacherAttModal(){
  const teachers=(D.teachers_list||[]);
  openModal(`<form id="markTAttForm">
    <div class="fgroup"><label>Date</label><input type="date" name="date" value="${new Date().toISOString().slice(0,10)}" required></div>
    <div class="tbl-wrap"><table><thead><tr><th>Teacher</th><th>Staff ID</th><th>Status</th><th>Reason</th></tr></thead>
    <tbody>${teachers.map(t=>`<tr>
      <td class="td-name">${esc(t.full_name)}</td>
      <td style="font-family:var(--mono);font-size:12px">${esc(t.staff_id)}</td>
      <td><select name="tatt_${t.id}" style="padding:4px 8px;border:1px solid #ddd;border-radius:5px;font-size:12px">
        <option value="Present">Present</option><option value="Absent">Absent</option><option value="Late">Late</option><option value="On Leave">On Leave</option><option value="Official Duty">Official Duty</option>
      </select><input type="hidden" name="tid_${t.id}" value="${t.id}"></td>
      <td><input name="treason_${t.id}" placeholder="Reason..." style="width:100%;padding:4px 8px;border:1px solid #ddd;border-radius:5px;font-size:12px"></td>
    </tr>`).join('')}</tbody></table></div>
    <input type="hidden" name="teacher_ids" value="${teachers.map(t=>t.id).join(',')}">
    <div class="form-acts"><button type="submit" class="btn btn-green">Save & Publish to Gen. Admin</button><button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button></div>
  </form>`,'Mark Teacher Attendance');
}

function openNewAnnModal(){
  openModal(`<form id="newAnnForm">
    <div class="fgroup"><label>Title</label><input name="title" required placeholder="Announcement title"></div>
    <div class="fgroup"><label>Message</label><textarea name="body" required placeholder="Write your announcement here..."></textarea></div>
    <div class="form-row">
      <div class="fgroup"><label>Priority</label><select name="priority"><option value="Normal">Normal</option><option value="Important">Important</option><option value="Urgent">Urgent</option></select></div>
      <div class="fgroup"><label>Target Audience</label><select name="target_roles"><option value="general_admin,admin,teacher,parent,student">Everyone</option><option value="student,parent">Students & Parents</option><option value="teacher,admin">Staff Only</option><option value="parent">Parents Only</option><option value="student">Students Only</option></select></div>
    </div>
    <div class="form-acts"><button type="submit" class="btn btn-green">Post Announcement</button><button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button></div>
  </form>`,'Post Announcement');
}

function openPayModal(budgetId){
  openModal(`<form id="paymentForm" data-budget="${budgetId}">
    <div class="form-row">
      <div class="fgroup"><label>Child</label><select name="student_id" required>${(D.children||[]).map(c=>`<option value="${c.id}">${esc(c.full_name)}</option>`).join('')}</select></div>
      <div class="fgroup"><label>Amount Paid (₦)</label><input type="number" name="amount_paid" required placeholder="Enter amount"></div>
    </div>
    <div class="form-row">
      <div class="fgroup"><label>Payment Method</label><select name="payment_method">
        <option value="Cash">Cash</option><option value="Bank Transfer">Bank Transfer</option><option value="POS">POS</option>
        <option value="Remita">Remita</option><option value="Paystack">Paystack</option><option value="Opay">Opay</option><option value="Moniepoint">Moniepoint</option>
      </select></div>
      <div class="fgroup"><label>Payment Date</label><input type="date" name="payment_date" value="${new Date().toISOString().slice(0,10)}" required></div>
    </div>
    <div class="form-row">
      <div class="fgroup"><label>Bank Name (if applicable)</label><input name="bank_name" placeholder="e.g. First Bank"></div>
      <div class="fgroup"><label>Transaction Reference</label><input name="transaction_ref" placeholder="e.g. FBN20250115001"></div>
    </div>
    <div class="fgroup"><label>Notes</label><textarea name="notes" placeholder="Additional notes..."></textarea></div>
    <div class="form-acts"><button type="submit" class="btn btn-green">Record Payment</button><button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button></div>
  </form>`,'Record Fee Payment');
}

function viewBudgetDetail(id){
  const b=(D.budgets||[]).find(x=>x.id==id);
  if(!b)return;
  openModal(`<div class="fee-breakdown">
    <div style="text-align:center;font-size:18px;font-weight:800;color:var(--green-d);margin-bottom:14px">Fee Budget — ${esc(b.class_name)}<br><small style="font-size:13px;font-weight:400;color:var(--text-3)">${esc(b.term_name)}</small></div>
    ${['tuition_fee:Tuition Fee','development_levy:Development Levy','pta_levy:PTA Levy','sports_fee:Sports Fee','lab_fee:Laboratory Fee','library_fee:Library Fee','uniform_fee:Uniform Fee','exam_fee:Examination Fee'].map(x=>{const[k,l]=x.split(':');return b[k]>0?`<div class="fee-row"><span class="fee-lbl">${l}</span><span class="fee-val">${naira(b[k])}</span></div>`:''}).join('')}
    ${b.other_fee>0?`<div class="fee-row"><span class="fee-lbl">${esc(b.other_fee_label||'Other')}</span><span class="fee-val">${naira(b.other_fee)}</span></div>`:''}
    <div class="fee-row" style="margin-top:8px"><span class="fee-lbl">TOTAL</span><span class="fee-val" style="color:#008751;font-size:18px;font-weight:900">${naira(b.total_fee)}</span></div>
  </div>`,'Fee Budget Details');
}

function printResult(childId){
  const child=(D.children||[]).find(c=>c.id==childId)||(D.student||{});
  const results=D.results||[];
  const avg=results.length?Math.round(results.reduce((a,r)=>a+parseFloat(r.total||0),0)/results.length):0;
  const printWin=window.open('','_blank');
  printWin.document.write(`<!DOCTYPE html><html><head><title>Result — ${child.full_name||D.student?.full_name||''}</title>
  <style>body{font-family:Arial,sans-serif;padding:20px}table{width:100%;border-collapse:collapse}th{background:#005c38;color:#fff;padding:7px;font-size:11px;text-align:center}td{padding:6px 8px;border:1px solid #ccc;font-size:12px;text-align:center}td:first-child{text-align:left;font-weight:600}.header{text-align:center;border-bottom:3px double #008751;margin-bottom:16px;padding-bottom:10px}.school{font-size:20px;font-weight:900;color:#005c38}.sub{font-size:12px;color:#555}</style>
  </head><body>
  <div class="header"><div class="school">Naija Scholars Secondary School</div><div class="sub">Excellence · Integrity · Innovation</div><div style="margin-top:8px;font-weight:700;font-size:14px">STUDENT RESULT SLIP</div></div>
  <table style="margin-bottom:14px;border:none"><tr><td style="border:none"><strong>Name:</strong> ${child.full_name||D.student?.full_name||''}</td><td style="border:none"><strong>Class:</strong> ${child.class_name||D.student?.class_name||''}</td></tr>
  <tr><td style="border:none"><strong>Adm. No:</strong> ${child.admission_number||D.student?.admission_number||''}</td><td style="border:none"><strong>Term:</strong> ${D.term_name} · ${D.session_name}</td></tr></table>
  <table><thead><tr><th style="text-align:left;width:180px">Subject</th><th>CAT 1<br>(10)</th><th>CAT 2<br>(10)</th><th>Home Task<br>(10)</th><th>Class Task<br>(10)</th><th>Exam<br>(60)</th><th>Total<br>(100)</th><th>Grade</th><th>Remark</th></tr></thead>
  <tbody>${results.map(r=>{const g=nigeriaGrade(r.total);return`<tr><td>${r.subject_name}</td><td>${r.cat1}</td><td>${r.cat2}</td><td>${r.home_task}</td><td>${r.class_task}</td><td>${r.exam}</td><td style="font-weight:800">${r.total}</td><td style="font-weight:800">${g.g}</td><td style="font-size:10px">${g.r}</td></tr>`;}).join('')}</tbody>
  <tfoot><tr><td colspan="6" style="text-align:right;font-weight:700;border:none">AVERAGE SCORE</td><td style="font-weight:900;border:1px solid #ccc">${avg}</td><td colspan="2" style="border:1px solid #ccc">${nigeriaGrade(avg).r}</td></tr></tfoot></table>
  <div style="margin-top:16px;font-size:11px;border:1px solid #ccc;padding:8px;border-radius:4px"><strong>Grading Scale:</strong> A=75-100 Distinction · B=65-74 Credit · C=55-64 Merit · D=45-54 Pass · E=40-44 Poor · F=0-39 Fail</div>
  <div style="margin-top:20px;display:flex;justify-content:space-between;font-size:12px"><div style="text-align:center"><div style="border-top:1px solid #333;padding-top:4px;width:160px">Class Teacher's Signature</div></div><div style="text-align:center"><div style="border-top:1px solid #333;padding-top:4px;width:160px">Principal's Signature</div></div></div>
  </body></html>`);
  printWin.document.close(); printWin.print();
}

// ─── FORM SUBMISSION HANDLERS ─────────────────────────────────────────────────
document.addEventListener('submit',async function(e){
  const f=e.target;

  if(f.id==='addTeacherForm'){e.preventDefault();
    const res=await api('manage.php','POST',{action:'add_teacher',...getFormData(f)});
    if(res.success){toast('Teacher added! Default password: Password123!');closeModal();D.teachers_list=D.teachers_list||[];D.teachers_list.push(res.teacher);setTab('teachers');}else toast(res.error||'Error','err');}

  if(f.id==='addStudentForm'){e.preventDefault();
    const res=await api('manage.php','POST',{action:'add_student',...getFormData(f)});
    if(res.success){toast('Student admitted successfully!');closeModal();D.students_list=D.students_list||[];D.students_list.push(res.student);setTab('students');}else toast(res.error||'Error','err');}

  if(f.id==='addParentForm'){e.preventDefault();
    const res=await api('manage.php','POST',{action:'add_parent',...getFormData(f)});
    if(res.success){toast('Parent added!');closeModal();D.parents_list=D.parents_list||[];D.parents_list.push(res.parent);setTab('parents');}else toast(res.error||'Error','err');}

  if(f.id==='budgetForm'){e.preventDefault();
    const btn=document.activeElement;const action=btn?.name==='action'?btn.value:'published';
    const res=await api('manage.php','POST',{action:'save_budget',status:action,...getFormData(f),term_id:TERM_ID,session_id:SESS_ID});
    if(res.success){toast(action==='published'?'Budget published!':'Budget saved as draft!');closeModal();D.budgets=D.budgets||[];D.budgets.push(res.budget);setTab('budget');}else toast(res.error||'Error','err');}

  if(f.id==='enterResultForm'){e.preventDefault();
    const btn=document.activeElement;const saveType=btn?.name==='save_type'?btn.value:'draft';
    const cs=document.querySelector('[name="class_subject"]')?.value?.split('|')||[];
    const payload={action:'enter_result',class_id:cs[0],subject_id:cs[1],submit:saveType==='submit'?1:0,...getFormData(f),term_id:TERM_ID,session_id:SESS_ID};
    const res=await api('manage.php','POST',payload);
    if(res.success){toast(saveType==='submit'?'Result submitted to Admin!':'Result saved as draft!');closeModal();if(res.result){D.my_results=D.my_results||[];const idx=D.my_results.findIndex(r=>r.id==res.result.id);if(idx>=0)D.my_results[idx]=res.result;else D.my_results.push(res.result);}setTab('results');}else toast(res.error||'Error','err');}

  if(f.id==='markAttForm'){e.preventDefault();
    const ids=(document.querySelector('[name="student_ids"]')?.value||'').split(',').filter(Boolean);
    const date=document.querySelector('[name="date"]')?.value;
    const classId=document.querySelector('[name="class_id"]')?.value;
    const records=ids.map(id=>({student_id:id,status:document.querySelector(`[name="att_${id}"]`)?.value||'Present',reason:document.querySelector(`[name="reason_${id}"]`)?.value||''}));
    const res=await api('manage.php','POST',{action:'mark_student_att',date,class_id:classId,records,term_id:TERM_ID});
    if(res.success){toast('Attendance marked!');closeModal();setTab('attendance');}else toast(res.error||'Error','err');}

  if(f.id==='markTAttForm'){e.preventDefault();
    const ids=(document.querySelector('[name="teacher_ids"]')?.value||'').split(',').filter(Boolean);
    const date=document.querySelector('[name="date"]')?.value;
    const records=ids.map(id=>({teacher_id:id,status:document.querySelector(`[name="tatt_${id}"]`)?.value||'Present',reason:document.querySelector(`[name="treason_${id}"]`)?.value||''}));
    const res=await api('manage.php','POST',{action:'mark_teacher_att',date,records,term_id:TERM_ID});
    if(res.success){toast('Teacher attendance saved & published!');closeModal();setTab('teacher_att');}else toast(res.error||'Error','err');}

  if(f.id==='newAnnForm'){e.preventDefault();
    const res=await api('manage.php','POST',{action:'post_announcement',...getFormData(f)});
    if(res.success){toast('Announcement posted!');closeModal();D.announcements=D.announcements||[];D.announcements.unshift(res.announcement);setTab('announcements');}else toast(res.error||'Error','err');}

  if(f.id==='paymentForm'){e.preventDefault();
    const budgetId=f.dataset.budget;
    const res=await api('manage.php','POST',{action:'record_payment',budget_id:budgetId,term_id:TERM_ID,...getFormData(f)});
    if(res.success){toast('Payment recorded! Receipt: '+res.receipt);closeModal();setTab('fees');}else toast(res.error||'Error','err');}
});

function getFormData(form){
  const data={};new FormData(form).forEach((v,k)=>{data[k]=v;});return data;
}

async function approveResult(id){
  const res=await api('manage.php','POST',{action:'approve_result',result_id:id});
  if(res.success){toast('Result approved!');const r=D.pending_results?.findIndex(x=>x.id==id);if(r>=0)D.pending_results.splice(r,1);setTab('results');}else toast(res.error||'Error','err');
}

async function approveAndPublish(id){
  const res=await api('manage.php','POST',{action:'approve_and_publish',result_id:id});
  if(res.success){toast('Result approved & published to parent!');setTab('results');}else toast(res.error||'Error','err');
}

async function submitResult(id){
  const res=await api('manage.php','POST',{action:'submit_result',result_id:id});
  if(res.success){toast('Result submitted to Admin!');const r=D.my_results?.find(x=>x.id==id);if(r)r.teacher_submitted=1;setTab('results');}else toast(res.error||'Error','err');
}

async function publishTAttRecord(id){
  const res=await api('manage.php','POST',{action:'publish_teacher_att',att_id:id});
  if(res.success){toast('Published to General Admin!');setTab('teacher_att');}else toast(res.error||'Error','err');
}

async function deleteUser(userId,type){
  if(!confirm(`Are you sure you want to delete this ${type}? This action cannot be undone.`))return;
  const res=await api('manage.php','POST',{action:'delete_user',user_id:userId,type});
  if(res.success){toast(`${type.charAt(0).toUpperCase()+type.slice(1)} deleted!`);
    if(type==='teacher'){D.teachers_list=D.teachers_list.filter(t=>t.user_id!=userId);setTab('teachers');}
    else if(type==='student'){D.students_list=D.students_list.filter(s=>s.user_id!=userId);setTab('students');}
    else if(type==='parent'){D.parents_list=D.parents_list.filter(p=>p.user_id!=userId);setTab('parents');}
  }else toast(res.error||'Error','err');
}

function editResult(id){toast('Edit functionality — update scores via the result entry form.','err');}
function publishAllModal(){toast('Batch publish: approving all approved results to parents...');api('manage.php','POST',{action:'publish_all_approved',term_id:TERM_ID}).then(r=>{if(r.success)toast(r.count+' results published!');else toast('Error','err');});}
function editTeacherModal(uid){toast('Edit form coming — use Add Teacher for now.','err');}

function attachEvents(tab){}

// ─── INIT ─────────────────────────────────────────────────────────────────────
setTab('overview');
