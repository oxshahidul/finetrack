"""
Generate FineTrack-Presentation.pptx from the same content as presentation/index.html.
Run: python presentation/build_pptx.py
"""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_VERTICAL_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.xmlchemy import OxmlElement
import os

OUT = os.path.join(os.path.dirname(__file__), "FineTrack-Presentation.pptx")

NAVY = RGBColor(0x12, 0x22, 0x4A)
BLUE = RGBColor(0x1E, 0x3A, 0x8A)
BLUE2 = RGBColor(0x25, 0x63, 0xEB)
LIGHT = RGBColor(0xEA, 0xF2, 0xFF)
GRAY = RGBColor(0x3B, 0x3B, 0x3B)
STRIPE = RGBColor(0x4A, 0x67, 0xB5)
RED = RGBColor(0xE1, 0x1D, 0x1D)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
INK = RGBColor(0x17, 0x20, 0x33)
MUTED = RGBColor(0x64, 0x74, 0x8B)
AMBER = RGBColor(0xD9, 0x77, 0x06)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
SW, SH = prs.slide_width, prs.slide_height
BLANK = prs.slide_layouts[6]


def add_text(slide, text, x, y, w, h, size=20, bold=False, color=INK,
             align=PP_ALIGN.LEFT, font="Segoe UI", underline=False, italic=False):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_VERTICAL_ANCHOR.MIDDLE
    lines = str(text).split("\n")
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        r = p.add_run()
        r.text = line
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.italic = italic
        r.font.underline = underline
        r.font.name = font
        r.font.color.rgb = color
    return box


def rect(slide, x, y, w, h, fill, line=None):
    s = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    if line is None:
        s.line.fill.background()
    else:
        s.line.color.rgb = line
    s.shadow.inherit = False
    return s


def bullet_list(slide, items, x, y, w, h, size=18, color=INK):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(8)
        r = p.add_run()
        r.text = "• " + item
        r.font.size = Pt(size)
        r.font.name = "Segoe UI"
        r.font.color.rgb = color
    return box


def premium_bg(slide):
    rect(slide, 0, 0, 13.333, 7.5, LIGHT)
    # two diagonal bands on the left (approximating the reference template)
    for (x, w, color) in [(0.6, 0.9, GRAY), (0.95, 0.55, STRIPE), (1.5, 0.06, WHITE)]:
        s = slide.shapes.add_shape(MSO_SHAPE.PARALLELOGRAM, Inches(x), Inches(-0.2), Inches(w), Inches(7.9))
        s.fill.solid(); s.fill.fore_color.rgb = color
        s.line.fill.background(); s.shadow.inherit = False
        s.rotation = 0


def normal_bg(slide):
    rect(slide, 0, 0, 13.333, 7.5, WHITE)
    rect(slide, 0, 0, 0.12, 7.5, BLUE2)


def header(slide, title, num):
    add_text(slide, title, 0.75, 0.45, 11.8, 0.75, size=30, bold=True, color=NAVY)
    rect(slide, 0.75, 1.18, 11.8, 0.02, BLUE2)
    footer(slide, num)


def footer(slide, num):
    add_text(slide, "FineTrack · Final Presentation", 0.75, 7.05, 6, 0.3, size=11, color=MUTED)
    add_text(slide, str(num), 12.2, 7.05, 0.4, 0.3, size=11, color=MUTED, align=PP_ALIGN.RIGHT)


def note(slide, text):
    # keep speaker notes in the PPTX notes pane
    slide.notes_slide.notes_text_frame.text = text


def card(slide, x, y, w, h, title, body):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.solid(); s.fill.fore_color.rgb = RGBColor(0xF8, 0xFB, 0xFF)
    s.line.color.rgb = RGBColor(0xDB, 0xE4, 0xF3)
    s.shadow.inherit = False
    add_text(slide, title, x + 0.18, y + 0.10, w - 0.36, 0.38, size=15, bold=True, color=BLUE)
    add_text(slide, body, x + 0.18, y + 0.48, w - 0.36, h - 0.55, size=12, color=MUTED)


# ---------------- Slide 1 : Welcome ----------------
s = prs.slides.add_slide(BLANK)
premium_bg(s)
add_text(s, "WELCOME TO OUR PRESENTATION", 2.4, 2.7, 9.3, 1.4,
         size=40, bold=True, color=NAVY, align=PP_ALIGN.CENTER)
note(s, "Welcome everyone, sir. Today we present our project FineTrack.")
footer(s, 1)

# ---------------- Slide 2 : University ----------------
s = prs.slides.add_slide(BLANK)
premium_bg(s)
add_text(s, "BANGLADESH UNIVERSITY", 2.3, 0.9, 10.2, 0.9, size=40, bold=True, color=RED, align=PP_ALIGN.CENTER, underline=True)
add_text(s, "Department of Computer Science & Engineering", 2.3, 1.85, 10.2, 0.5, size=22, bold=True, color=INK, align=PP_ALIGN.CENTER)
add_text(s, "🎓  Project Title", 2.3, 2.7, 10.2, 0.7, size=30, bold=True, color=NAVY, align=PP_ALIGN.CENTER, underline=True)
add_text(s, "Students Penalty Management System", 2.3, 3.5, 10.2, 0.6, size=26, bold=True, color=BLUE2, align=PP_ALIGN.CENTER, underline=True)
bullet_list(s, ["Group — 6 Members", "Fall Semester: 2026", "Batch: 67 (Evening)"], 4.5, 4.5, 5.5, 1.6, size=20)
note(s, "Cover page: university, department, project title, group, semester and batch.")
footer(s, 2)

# ---------------- Slide 3 : Supervisor ----------------
s = prs.slides.add_slide(BLANK)
premium_bg(s)
add_text(s, "Our Supervisor", 2.5, 0.6, 8.3, 0.8, size=36, bold=True, color=NAVY, align=PP_ALIGN.CENTER, underline=True)
photo = os.path.join(os.path.dirname(__file__), "photos", "supervisor.jpg")
if os.path.exists(photo):
    s.shapes.add_picture(photo, Inches(5.65), Inches(1.6), width=Inches(2.0), height=Inches(2.0))
else:
    circ = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(5.65), Inches(1.6), Inches(2.0), Inches(2.0))
    circ.fill.solid(); circ.fill.fore_color.rgb = LIGHT
    circ.line.color.rgb = STRIPE; circ.shadow.inherit = False
    add_text(s, "MR", 5.65, 1.9, 2.0, 1.4, size=42, bold=True, color=STRIPE, align=PP_ALIGN.CENTER)
add_text(s, "MD. RIFAT-UZ-ZAMAN", 2.5, 3.85, 8.3, 0.5, size=22, bold=True, color=INK, align=PP_ALIGN.CENTER)
add_text(s, "Coordinator", 2.5, 4.35, 8.3, 0.4, size=19, bold=True, color=INK, align=PP_ALIGN.CENTER)
add_text(s, "Department of Computer Science and Engineering\nBangladesh University", 2.5, 4.9, 8.3, 1.0, size=16, color=INK, align=PP_ALIGN.CENTER)
note(s, "Introduce the supervisor.")
footer(s, 3)

# ---------------- Slide 4 : Presented By ----------------
members = [
    ("Md. SHAHDUL ISLAM", "ID: 202331067062"),
    ("JOYDEB HALDER", "ID: 202331067068"),
    ("MD SHAFIKULLA TALUKDER", "ID: 202331067008"),
    ("SHAHANUR ISLAM", "ID: 202331067064"),
    ("SHAHANUR ISLAM", "ID: 202331067064"),
    ("MD. ABDULLAH AL MAMUN", "ID: 202331067156"),
]
s = prs.slides.add_slide(BLANK)
premium_bg(s)
add_text(s, "Presented By", 2.5, 0.35, 8.3, 0.7, size=36, bold=True, color=NAVY, align=PP_ALIGN.CENTER, underline=True)
for idx, (name, sid) in enumerate(members):
    col, row = idx % 3, idx // 3
    cx = 2.1 + col * 3.5
    cy = 1.35 + row * 2.75
    pic = os.path.join(os.path.dirname(__file__), "photos", f"member{idx+1}.jpg")
    if os.path.exists(pic):
        s.shapes.add_picture(pic, Inches(cx + 0.85), Inches(cy), width=Inches(1.3), height=Inches(1.3))
    else:
        circ = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(cx + 0.85), Inches(cy), Inches(1.3), Inches(1.3))
        circ.fill.solid(); circ.fill.fore_color.rgb = LIGHT
        circ.line.color.rgb = STRIPE; circ.shadow.inherit = False
        add_text(s, name.split()[0][:2].upper(), cx + 0.85, cy + 0.35, 1.3, 0.6, size=24, bold=True, color=STRIPE, align=PP_ALIGN.CENTER)
    add_text(s, name, cx, cy + 1.4, 3.0, 0.45, size=13, bold=True, color=INK, align=PP_ALIGN.CENTER)
    add_text(s, sid, cx, cy + 1.8, 3.0, 0.35, size=12, bold=True, color=INK, align=PP_ALIGN.CENTER)
note(s, "Name the six members. The fifth name duplicates the fourth in the reference image.")
footer(s, 4)

# ---------------- Slide 5 : Overview ----------------
s = prs.slides.add_slide(BLANK)
normal_bg(s)
header(s, "Presentation Overview", 5)
overview = [
    ("01 · The Problem", "Manual tracking, human error, no student view."),
    ("02 · Objectives", "Scope, attendance, auto penalties, student login."),
    ("03 · Solution", "Draft-first workflow and role-based access."),
    ("04 · Users & Roles", "Admin, Teacher and Student."),
    ("05 · Core Features", "Attendance, penalties, payments, notices, settings."),
    ("06 · Penalty Mapping", "Chocolate, Kacchi, Lab ৳2,666.66, Presentation ৳200."),
    ("07 · Architecture", "React → Vercel → Render → Atlas + Cloudinary."),
    ("08 · Technology Stack", "Frontend, backend, database, hosting, tools."),
    ("09 · Data Model", "Collections and preserved relations."),
    ("10 · Live Demo", "Five steps from login to confirming attendance."),
    ("11 · Challenges", "Real bugs fixed during development."),
    ("12 · Future Scope", "Notifications, payments, mobile app, analytics."),
    ("13 · Thank You", "Questions and suggestions."),
]
for idx, (t, b) in enumerate(overview):
    col, row = idx % 4, idx // 4
    card(s, 0.75 + col * 3.05, 1.5 + row * 1.25, 2.85, 1.1, t, b)
note(s, "Roadmap of the whole presentation.")
footer(s, 5)

# ---------------- Slides 6-18 ----------------
def two_col(slide, items, start_y=1.55):
    for idx, (t, b) in enumerate(items):
        col, row = idx % 2, idx // 2
        card(slide, 0.75 + col * 6.05, start_y + row * 1.35, 5.8, 1.2, t, b)

def three_col(slide, items, start_y=1.55):
    for idx, (t, b) in enumerate(items):
        col, row = idx % 3, idx // 3
        card(slide, 0.75 + col * 4.05, start_y + row * 1.7, 3.8, 1.55, t, b)

# 6 Problem
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "The Problem", 6)
two_col(s, [("Manual tracking", "Attendance, class misses, lab misses and presentation fees in separate registers."),
            ("Human error", "Finding chocolates, kacchis, ducks or taka owed is difficult."),
            ("No student view", "Students cannot see their own penalties or payments."),
            ("No single source", "Data scattered across Excel, paper and messages.")])
note(s, "One teacher handling 67 students manually is the core problem.")
footer(s, 6)

# 7 Objectives
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Objectives & Scope", 7)
bullet_list(s, ["Digital attendance — Present / Absent and A+ for class, class test, lab, presentation.",
                "Automatic penalty generation from confirmed attendance.",
                "Student login for penalties, payments and notices.",
                "Admin-managed dropdown data and login slideshow.",
                "Excel import/export, reports, analytics and audit log."], 0.9, 1.6, 11.5, 3.6, size=19)
add_text(s, "CSE-67 … CSE-75   |   Semester 1–10   |   BDT (৳)   |   67 Students imported", 0.9, 5.7, 11.5, 0.5, size=16, bold=True, color=BLUE)
note(s, "Full lifecycle: import → attendance → penalties → payments → reports.")
footer(s, 7)

# 8 Solution
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Solution Overview", 8)
add_text(s, "Admin / Teacher  →  Mark Attendance  →  Confirm Sheet  →  Auto Penalty  →  Student sees it",
         0.9, 1.5, 11.5, 0.7, size=18, bold=True, color=BLUE, align=PP_ALIGN.CENTER)
three_col(s, [("Draft first", "Saved as draft; penalties only on confirm; deleting reverses them."),
              ("Role based", "Admin, Teacher and Student — three access levels."),
              ("Live", "Vercel + Render + Atlas + Cloudinary.")], 2.6)
note(s, "Penalties are automatic but nothing happens until confirm.")
footer(s, 8)

# 9 Roles
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Users & Roles", 9)
rows = [("Role", "Login", "What they can do"),
        ("Admin (Super Admin)", "Own email + password", "Everything + teachers, dropdowns, slides, own credentials"),
        ("Teacher", "Email + password", "Students, attendance, penalties, payments, notices, reports"),
        ("Student", "Student ID + Bu@1234", "Own dashboard, penalties, payments, notices, receipts")]
y = 1.6
for ri, row in enumerate(rows):
    for ci, val in enumerate(row):
        rect(s, 0.75 + ci * 4.0, y, 4.0, 0.85, NAVY if ri == 0 else (WHITE if ri % 2 else RGBColor(0xF7, 0xFA, 0xFF)))
        add_text(s, val, 0.9 + ci * 4.0, y + 0.12, 3.7, 0.6, size=15 if ri else 16,
                 bold=(ri == 0 or ci == 0), color=WHITE if ri == 0 else INK)
    y += 0.85
add_text(s, "No demo credentials are shown on the login page — production safe.", 0.9, 5.4, 11.5, 0.4, size=15, color=MUTED)
note(s, "Admin can change email/password from My Profile. Students: ID + Bu@1234.")
footer(s, 9)

# 10 Features
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Core Features", 10)
three_col(s, [("Attendance", "Excel-like grid, Present/Absent dropdown, A+ star, draft → confirm."),
              ("Penalties", "Pre-defined and custom rules, bulk assign, auto totals."),
              ("Payments", "Partial/full payments, PDF receipts, balance recompute."),
              ("Students", "Auto email/password, Excel import, filters, bulk delete."),
              ("Notices", "Audience-based notices and Delete All option."),
              ("Settings", "Institution, currency, rules, theme, login slides.")], 1.55)
note(s, "Name all six features.")
footer(s, 10)

# 11 Mapping
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Attendance → Penalty Mapping", 11)
rows = [("Sheet type / Mark", "Generated item", "Default value"),
        ("Class — Absent", "Class Miss (Chocolate)", "1"),
        ("Class Test — Absent", "Class Test Miss (Kacchi)", "1"),
        ("Lab — Absent", "Lab Miss (money)", "৳2,666.66"),
        ("Presentation — Absent", "Presentation Fee (compulsory)", "৳200"),
        ("A+ star tick", "Ducks", "2")]
y = 1.55
for ri, row in enumerate(rows):
    for ci, val in enumerate(row):
        rect(s, 0.75 + ci * 4.0, y, 4.0, 0.7, NAVY if ri == 0 else (WHITE if ri % 2 else RGBColor(0xF7, 0xFA, 0xFF)))
        add_text(s, val, 0.9 + ci * 4.0, y + 0.1, 3.7, 0.5, size=15, bold=(ri == 0), color=WHITE if ri == 0 else INK)
    y += 0.7
add_text(s, "Draft-first: penalties inserted only on confirm; voiding reverses them and recomputes balances.",
         0.9, 6.0, 11.5, 0.5, size=16, bold=True, color=BLUE)
note(s, "Presentation fee ৳200 compulsory. A+ star is an award, not a penalty.")
footer(s, 11)

# 12 Architecture
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Technical Architecture", 12)
add_text(s, "Browser (React)  →  Vercel  →  Render (Express API)  →  MongoDB Atlas",
         0.9, 1.5, 11.5, 0.7, size=18, bold=True, color=BLUE, align=PP_ALIGN.CENTER)
two_col(s, [("Image storage", "Cloudinary stores login slides and banners as remote URLs — serverless safe."),
            ("Code & deployment", "Push to GitHub main → Vercel auto-deploys; Render syncs via blueprint."),
            ("Security", "JWT, bcrypt, RBAC, Helmet, CORS, rate limiting."),
            ("Live URL", "https://finetrack-fawn.vercel.app")], 2.6)
note(s, "Frontend, backend and database are separate — fits free tiers.")
footer(s, 12)

# 13 Stack
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Technology Stack", 13)
rows = [("Layer", "Technologies"),
        ("Frontend", "React 18, Vite 5, JavaScript, JSX, Tailwind CSS, React Router, TanStack Query, Axios, React Hook Form, Framer Motion, Recharts"),
        ("Backend", "Node.js 20+, Express 4, JavaScript (ESM), JWT, bcryptjs, Multer, ExcelJS, PDFKit"),
        ("Database", "MongoDB 8 + Mongoose (Atlas M0 free)"),
        ("Hosting", "Vercel, Render, MongoDB Atlas, Cloudinary, GitHub"),
        ("Tools", "Git, npm, PowerShell, curl, Docker (optional), UptimeRobot")]
y = 1.55
for ri, row in enumerate(rows):
    h = 0.95 if ri == 1 else 0.75
    for ci, val in enumerate(row):
        w = 2.2 if ci == 0 else 9.6
        x = 0.75 if ci == 0 else 2.95
        rect(s, x, y, w, h, NAVY if ri == 0 else (WHITE if ri % 2 else RGBColor(0xF7, 0xFA, 0xFF)))
        add_text(s, val, x + 0.15, y + 0.08, w - 0.3, h - 0.16, size=14 if ri == 1 else 15, bold=(ri == 0), color=WHITE if ri == 0 else INK)
    y += h
note(s, "Both frontend and backend are JavaScript — full-stack JS.")
footer(s, 13)

# 14 Data model
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Data Model (Collections)", 14)
three_col(s, [("students", "ID, email, batch, semester, roll and summary (chocolate, kacchi, duck, due, paid)."),
              ("teachers", "Admin/teacher accounts, role and active status."),
              ("penalties", "Type, quantity, subject, amount, status, createdBy."),
              ("payments", "Amount, date, receipt number, method."),
              ("attendances", "Date, type, marks array (status + A+), confirmed flag."),
              ("notices / masters / banners", "Notice audience, dropdown options, login slide images.")], 1.55)
add_text(s, "All IDs were preserved during local → Atlas migration, so relations stayed intact.",
         0.9, 6.4, 11.5, 0.4, size=14, color=MUTED)
note(s, "Student summary is pre-computed by a recompute service.")
footer(s, 14)

# 15 Demo
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Live Demo — What to Show", 15)
bullet_list(s, ["Open https://finetrack-fawn.vercel.app — university slide and login form.",
                "Log in as Student: ID + Bu@1234 → dashboard.",
                "Log in as Admin → Students → mark attendance → draft → confirm → penalty appears.",
                "Settings → Login Slides → add / hide / reorder a slide.",
                "Notices → Delete All → confirmation dialog."], 0.9, 1.6, 11.5, 4.2, size=19)
note(s, "If short on time, show steps 1–3. First load may take ~20 s on Render free.")
footer(s, 15)

# 16 Challenges
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Challenges & Learnings", 16)
two_col(s, [("Excel auto-hyperlink", "\"Bu@1234\" became a link object → passwords hashed as \"[object Object]\". Fixed by normalizing cell values."),
            ("CORS & cookies", "Vercel and Render have different domains — exact CLIENT_URL, sameSite=none, secure cookies."),
            ("Render Shell limit", "Free plan has no Shell — banner seed was run locally against Atlas and Cloudinary."),
            ("Render auto-detect", "Root Dockerfile built nginx and failed — fixed by renaming it and using render.yaml.")], 1.55)
note(s, "These show real debugging and deployment experience.")
footer(s, 16)

# 17 Future
s = prs.slides.add_slide(BLANK); normal_bg(s); header(s, "Future Scope", 17)
bullet_list(s, ["Semester-wise fee structure with automated dues and reminders.",
                "SMS/email notification when a penalty is added or payment made.",
                "Online payment gateway (SSLCommerz / Stripe).",
                "Mobile app for students (React Native / Flutter).",
                "Advanced analytics — department and semester trends with predictions."], 0.9, 1.6, 11.5, 4.0, size=19)
note(s, "Mention two or three ideas.")
footer(s, 17)

# 18 Thank you
s = prs.slides.add_slide(BLANK)
rect(s, 0, 0, 13.333, 7.5, NAVY)
add_text(s, "Thank You", 2, 2.4, 9.3, 1.2, size=54, bold=True, color=WHITE, align=PP_ALIGN.CENTER)
add_text(s, "Questions & Suggestions are welcome", 2, 3.8, 9.3, 0.6, size=24, color=RGBColor(0xDB, 0xE8, 0xFF), align=PP_ALIGN.CENTER)
add_text(s, "Live: https://finetrack-fawn.vercel.app  |  FineTrack · 2026", 2, 5.0, 9.3, 0.5, size=17, color=RGBColor(0xBF, 0xD3, 0xFF), align=PP_ALIGN.CENTER)
note(s, "Close with: Sir, please share any suggestions.")
add_text(s, "FineTrack · Final Presentation", 0.75, 7.05, 6, 0.3, size=11, color=RGBColor(0xBF, 0xD3, 0xFF))
add_text(s, "18", 12.2, 7.05, 0.4, 0.3, size=11, color=RGBColor(0xBF, 0xD3, 0xFF), align=PP_ALIGN.RIGHT)

prs.save(OUT)
print(f"PPTX OK: {OUT} ({os.path.getsize(OUT)} bytes)")
