# 🏫 Naija Scholars — School Management System
### Nigeria-Customized Portal | PHP + MySQL + Vanilla JS

---

## 📋 FEATURES BY ROLE

### 👑 General Admin (Superintendent/Proprietor)
- ✅ System-wide dashboard with fee collection summary
- ✅ **Add/Delete Teachers** with staff ID, salary, NIN, state of origin
- ✅ **Admit/Delete Students** with admission number, religion, blood group, LGA
- ✅ **Add/Delete Parents** with NIN, BVN, occupation, LGA/State
- ✅ **Prepare Fee Budget** — set Tuition, Dev. Levy, PTA, Sports, Lab, Library, Uniform, Exam fees per class per term
- ✅ View **Teacher Attendance Summary** published by Admin
- ✅ Post Announcements to all roles

### 🔑 Admin (School Secretary/Bursar)
- ✅ Approve & Publish teacher-submitted results to parents
- ✅ **Edit results** before publishing
- ✅ **Mark & Publish Teacher Attendance** to General Admin
- ✅ **Track Teacher Performance** (avg class score, attendance rate, students graded)
- ✅ View all submitted results with approval workflow
- ✅ Post announcements

### 📚 Teacher
- ✅ **Enter Results** per student: CAT1(10) + CAT2(10) + Home Task(10) + Class Task(10) + Exam(60) = 100
- ✅ Live total calculator with Nigeria grade display (A/B/C/D/E/F)
- ✅ **Submit results to Admin** for approval
- ✅ **Mark Student Attendance** (Present/Absent/Late/Excused) per class per day
- ✅ View messages from Admin/Parents
- ✅ View school notice board

### 👨‍👩‍👧 Parent
- ✅ View **Published Results** with full breakdown (CAT1, CAT2, HW, CT, Exam, Total, Grade, Remark)
- ✅ **Print Result Slip** (opens print-ready window)
- ✅ View child's attendance record
- ✅ **Record Fee Payment** (Cash/Bank Transfer/POS/Remita/Paystack/Opay/Moniepoint)
- ✅ View fee breakdown from budget
- ✅ View messages from teachers

### 🎓 Student
- ✅ View own results (only after Admin approves)
- ✅ View attendance record
- ✅ View school announcements

---

## 🇳🇬 Nigeria Customizations
- **Nigeria grading scale**: A (75-100, Distinction), B (65-74, Credit), C (55-64, Merit), D (45-54, Pass), E (40-44, Poor), F (0-39, Fail)
- **Class structure**: JSS 1-3, SS 1-3 (with arms A/B/C)
- **Nigeria subjects**: Mathematics, English, Civic Education, CRS/IRS, Social Studies, Basic Science, Agric Science, etc.
- **Nigerian names**: LGA, State of Origin, NIN, BVN fields
- **Payment methods**: Remita, Paystack, Opay, Moniepoint, POS, Cash, Bank Transfer
- **Academic calendar**: First Term / Second Term / Third Term
- **Currency**: Nigerian Naira (₦)
- **Result format**: CAT1 + CAT2 + Home Task + Class Task + Examination = 100 marks
- **Colours**: Nigerian green national identity

---

## ⚙️ Requirements

- PHP 7.4+ (PHP 8.x recommended)
- MySQL 5.7+ / MariaDB 10.3+
- Apache or Nginx with mod_rewrite
- XAMPP / WAMP / MAMP / Laragon (local) OR cPanel hosting (live)

---

## 🚀 Quick Setup (XAMPP)

1. **Install XAMPP** → https://www.apachefriends.org
2. **Start** Apache + MySQL in XAMPP Control Panel
3. **Copy folder** `edu_portal/` to `C:\xampp\htdocs\`
4. **Create Database**:
   - Go to `http://localhost/phpmyadmin`
   - Click **New** → type `naija_scholars` → Create
   - Click the database → **Import** → choose `database.sql` → **Go**
5. **Configure** `includes/config.php`:
   ```php
   define('DB_HOST', 'localhost');
   define('DB_NAME', 'naija_scholars');
   define('DB_USER', 'root');
   define('DB_PASS', '');  // empty by default in XAMPP
   define('APP_URL', 'http://localhost/edu_portal');
   ```
6. Open: `http://localhost/edu_portal/`

---

## 🔐 Demo Login Accounts

**Password for ALL accounts: `Password123!`**

| Role | Username | Name |
|------|----------|------|
| General Admin | `superadmin` | Dr. Chukwuemeka Obi |
| Admin | `admin01` | Mrs. Funmilayo Adeyemi |
| Teacher | `mr.ibrahim` | Mr. Abdullahi Ibrahim |
| Teacher | `mrs.nwosu` | Mrs. Ngozi Nwosu |
| Parent | `p.okeke` | Engr. Ikenna Okeke |
| Parent | `p.adesanya` | Mrs. Ronke Adesanya |
| Student | `chidi.okeke` | Chidi Okeke |
| Student | `amaka.okeke` | Amaka Okeke |

---

## 📁 File Structure

```
edu_portal/
├── index.php              ← Login page (Nigeria-themed green)
├── dashboard.php          ← Main dashboard (loads all roles)
├── database.sql           ← Full MySQL schema + seed data
├── README.md              ← This file
├── css/
│   └── style.css          ← Green Nigeria-themed stylesheet
├── js/
│   └── app.js             ← All role renderers + form handlers
├── includes/
│   └── config.php         ← DB config + helpers + Nigeria grading
└── php/api/
    ├── manage.php         ← All API endpoints (CRUD + workflows)
    └── logout.php         ← Session logout
```

---

## 🛠️ Troubleshooting

**White page after login?** → Check `APP_URL` in `config.php` matches your server path exactly

**"Database error"?** → Ensure `naija_scholars` database exists and `database.sql` was imported

**API returns 404?** → Make sure `APP_URL` does NOT have a trailing slash

**PHP errors?** → Add to top of `config.php`:
```php
ini_set('display_errors', 1);
error_reporting(E_ALL);
```

---

## 🔄 Result Workflow

```
Teacher enters scores → Teacher submits → Admin reviews → Admin approves → 
Admin publishes → Parent views & prints → Student views
```

## 💰 Fee Workflow

```
General Admin prepares budget (per class, per term) → 
Budget published → Parent views fee schedule → 
Parent records payment → Admin sees collection report → 
General Admin sees overall fee collection summary
```
