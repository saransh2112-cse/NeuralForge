#!/usr/bin/env python3
"""ResumeForge API — FastAPI backend with SSE streaming."""

import asyncio, json, os, re, sqlite3
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from openai import OpenAI
from pydantic import BaseModel

# ── Paths ─────────────────────────────────────────────────────────────────────
BASE_DIR       = Path(__file__).parent.parent
AGENT_FILE     = BASE_DIR / "resume_agent.md"
ORIGINAL_LATEX = BASE_DIR / "latex_code_original.txt"
DB_FILE        = BASE_DIR / "resumeforge.db"
IGNORED_DIRS   = {"backend", "frontend", ".git", "outputs", ".gemini", "__pycache__", "node_modules", "venv"}

load_dotenv(BASE_DIR / ".env")

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(title="ResumeForge API", version="2.1")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)

# ── SQLite ────────────────────────────────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

SCHEMA = """
    CREATE TABLE applications (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        date            TEXT NOT NULL,
        company         TEXT NOT NULL,
        role_title      TEXT,
        jd_domain       TEXT,
        ats_before      INTEGER,
        ats_after       INTEGER,
        ats_improvement TEXT,
        ats_rating      TEXT,
        output_file     TEXT,
        output_folder   TEXT,
        gaps_count      INTEGER DEFAULT 0,
        notes           TEXT,
        cover_letter    TEXT,
        linkedin        TEXT,
        created_at      TEXT DEFAULT (datetime('now'))
    )
"""

def init_db():
    with get_db() as conn:
        table = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='applications'"
        ).fetchone()

        if not table:
            conn.execute(SCHEMA)
        else:
            cols = {row[1] for row in conn.execute("PRAGMA table_info(applications)").fetchall()}
            needs_migration = 'ats_score_before' in cols  # old CSV-era column names

            if needs_migration:
                # Recreate with correct schema, copying all data over
                conn.execute(SCHEMA.replace("CREATE TABLE", "CREATE TABLE _new"))
                shared = ['id','date','company','role_title','jd_domain',
                          'ats_improvement','ats_rating','output_file','gaps_count','notes']
                conn.execute(f"""
                    INSERT INTO _new ({','.join(shared)}, ats_before, ats_after)
                    SELECT {','.join(shared)}, ats_score_before, ats_score_after
                    FROM applications
                """)
                conn.execute("DROP TABLE applications")
                conn.execute("ALTER TABLE _new RENAME TO applications")
            else:
                # Add any missing columns from later schema versions
                for col, typedef in [('output_folder','TEXT'),('cover_letter','TEXT'),('linkedin','TEXT')]:
                    if col not in cols:
                        conn.execute(f"ALTER TABLE applications ADD COLUMN {col} {typedef}")

        conn.commit()

init_db()



# ── Config ────────────────────────────────────────────────────────────────────
def get_config():
    return {
        "api_key":    os.getenv("OPENAI_API_KEY", ""),
        "model":      os.getenv("OPENAI_MODEL", "gpt-4o"),
        "max_tokens": int(os.getenv("OPENAI_MAX_COMPLETION_TOKENS", "8000")),
        "temperature": float(os.getenv("OPENAI_TEMPERATURE", "0.7")),
    }

# ── Helpers ───────────────────────────────────────────────────────────────────
def sanitize(name: str) -> str:
    name = re.sub(r'[\/\\:*?"<>|.]', '', name)
    return re.sub(r'\s+', '_', name.strip())

def resolve_output_path(company: str) -> Path:
    """Save to BASE_DIR/latex_Code_{Company}.txt with versioning, checking subfolders."""
    s_company = sanitize(company)
    base = f"latex_Code_{s_company}"
    
    # Check if a folder for this company already exists
    company_folder = BASE_DIR / s_company
    
    def exists_anywhere(fname):
        if (BASE_DIR / fname).exists(): return True
        if company_folder.exists() and (company_folder / fname).exists(): return True
        return False

    fname = f"{base}.txt"
    if not exists_anywhere(fname):
        return BASE_DIR / fname
        
    v = 2
    while True:
        fname = f"{base}_v{v}.txt"
        if not exists_anywhere(fname):
            return BASE_DIR / fname
        v += 1

def extract_block(text: str, tag: str) -> str:
    m = re.search(rf"==={tag}_START===\n?(.*?)\n?==={tag}_END===", text, re.DOTALL)
    return m.group(1).strip() if m else ""

def parse_response(raw: str) -> dict:
    latex = extract_block(raw, "LATEX")
    if not latex:
        m = re.search(r'(\\documentclass.*?\\end\{document\})', raw, re.DOTALL)
        latex = m.group(1).strip() if m else ""

    def safe_int(val, default=0):
        # Extract the FIRST integer found — handles '69 / 100', '69pts', 'N/A', etc.
        m = re.search(r'\d+', str(val))
        return int(m.group()) if m else default

    before = safe_int(extract_block(raw, "ATS_BEFORE"))
    after  = safe_int(extract_block(raw, "ATS_AFTER"))
    return {
        "latex":           latex,
        "ats_report":      extract_block(raw, "ATS_REPORT"),
        "page_fit":        extract_block(raw, "PAGE_FIT"),
        "changes":         extract_block(raw, "CHANGES"),
        "gaps":            extract_block(raw, "GAPS"),
        "role_title":      extract_block(raw, "ROLE_TITLE") or "Unknown Role",
        "domain":          extract_block(raw, "DOMAIN") or "General",
        "ats_before":      before,
        "ats_after":       after,
        "ats_improvement": after - before,
        "ats_rating":      extract_block(raw, "ATS_RATING") or "N/A",
        "cover_letter":    extract_block(raw, "COVER_LETTER"),
        "linkedin":        extract_block(raw, "LINKEDIN"),
        "recommendations": extract_block(raw, "RECOMMENDATIONS"),
    }

def validate_latex(latex: str) -> list:
    issues = []
    if not latex.startswith("\\documentclass"):
        issues.append("Does not start with \\documentclass")
    if not latex.rstrip().endswith("\\end{document}"):
        issues.append("Does not end with \\end{document}")
    begins = re.findall(r'\\begin\{(\w+)\}', latex)
    ends   = re.findall(r'\\end\{(\w+)\}',   latex)
    if sorted(begins) != sorted(ends):
        issues.append("Unbalanced \\begin/\\end")
    for sec in ["Summary", "Education", "Experience", "Projects", "Technical Skills"]:
        if sec not in latex:
            issues.append(f"Missing section: {sec}")
    return issues

def save_to_db(company: str, parsed: dict, output_path: Path):
    gaps = [g for g in parsed["gaps"].split("\n") if g.strip() and g.upper() != "NONE"]
    notes = "; ".join(f"Gap: {g.strip()}" for g in gaps)
    with get_db() as conn:
        # Schema-aware: use whichever column names actually exist
        cols = {row[1] for row in conn.execute("PRAGMA table_info(applications)").fetchall()}
        bc = "ats_before" if "ats_before" in cols else "ats_score_before"
        ac = "ats_after"  if "ats_after"  in cols else "ats_score_after"
        conn.execute(f"""
            INSERT INTO applications
              (date, company, role_title, jd_domain, {bc}, {ac},
               ats_improvement, ats_rating, output_file, output_folder,
               gaps_count, notes, cover_letter, linkedin)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """, (
            datetime.now().strftime("%Y-%m-%d"),
            company,
            parsed["role_title"],
            parsed["domain"],
            parsed["ats_before"],
            parsed["ats_after"],
            f"+{parsed['ats_improvement']}",
            parsed["ats_rating"],
            output_path.name,
            output_path.parent.name,
            len(gaps),
            notes,
            parsed.get("cover_letter", ""),
            parsed.get("linkedin", ""),
        ))
        conn.commit()

def call_openai_sync(messages: list, config: dict) -> str:
    client = OpenAI(api_key=config["api_key"])
    resp = client.chat.completions.create(
        model=config["model"],
        messages=messages,
        max_completion_tokens=config["max_tokens"],
        temperature=config["temperature"],
    )
    return resp.choices[0].message.content

# ── Build messages — resume_agent.md + LaTeX only, zero extra prompt ──────────
def build_messages(agent_instructions: str, original_latex: str,
                   company: str, jd_text: str) -> list:
    system = (
        agent_instructions
        + "\n\n---\n\n"
        + "## ORIGINAL LATEX RESUME (READ ONLY — base for Step 2)\n\n"
        + "```latex\n"
        + original_latex
        + "\n```\n"
    )
    return [
        {"role": "system", "content": system},
        {"role": "user",   "content": f"SYSTEM NOTE: You are running in API MODE. You MUST output ONLY the delimiter blocks described in the 'API MODE — Required Output Format' section. Do not output conversational markdown.\n\nCompany: {company}\n\nJob Description:\n{jd_text}"},
    ]

# ── Schema ────────────────────────────────────────────────────────────────────
class TailorRequest(BaseModel):
    company: str
    jd_text: str

# ── Endpoints ─────────────────────────────────────────────────────────────────
def evt(data: dict) -> str:
    return f"data: {json.dumps(data)}\n\n"

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "agent_file": AGENT_FILE.exists(),
        "original_latex": ORIGINAL_LATEX.exists(),
        "db": DB_FILE.exists(),
    }

@app.post("/api/tailor")
async def tailor_resume(req: TailorRequest):
    config = get_config()

    async def stream():
        try:
            # Step 0: pre-flight
            yield evt({"type":"progress","step":0,"status":"running","message":"Running pre-flight checks..."})
            if not AGENT_FILE.exists():
                yield evt({"type":"error","message":"resume_agent.md not found"}); return
            if not ORIGINAL_LATEX.exists():
                yield evt({"type":"error","message":"latex_code_original.txt not found"}); return
            if not config["api_key"]:
                yield evt({"type":"error","message":"OPENAI_API_KEY not set in .env"}); return
            yield evt({"type":"progress","step":0,"status":"done","message":"Pre-flight passed ✓"})

            # Step 1: read source files
            yield evt({"type":"progress","step":1,"status":"running","message":"Reading source files..."})
            agent_instructions = AGENT_FILE.read_text(encoding="utf-8")
            original_latex     = ORIGINAL_LATEX.read_text(encoding="utf-8")
            yield evt({"type":"progress","step":1,"status":"done","message":"Files loaded ✓"})

            # Step 2: resolve output path
            yield evt({"type":"progress","step":2,"status":"running","message":"Resolving output path..."})
            output_path = resolve_output_path(req.company)
            folder_rel  = "./"
            yield evt({"type":"progress","step":2,"status":"done",
                       "message":f"Path: {output_path.name} ✓"})

            # Step 3: call agent
            yield evt({"type":"progress","step":3,"status":"running",
                       "message":f"Agent running via {config['model']} (15–60s)..."})
            messages = build_messages(agent_instructions, original_latex, req.company, req.jd_text)
            raw = await asyncio.to_thread(call_openai_sync, messages, config)
            yield evt({"type":"progress","step":3,"status":"done","message":"Agent response received ✓"})

            # Step 4: parse response
            yield evt({"type":"progress","step":4,"status":"running","message":"Parsing agent response..."})
            parsed = parse_response(raw)
            if not parsed["latex"]:
                (BASE_DIR / "debug_response.txt").write_text(raw, encoding="utf-8")
                yield evt({"type":"error","message":"Could not extract LaTeX. Check debug_response.txt."}); return
            yield evt({"type":"progress","step":4,"status":"done","message":"Response parsed ✓"})

            # Step 5: validate LaTeX
            yield evt({"type":"progress","step":5,"status":"running","message":"Validating LaTeX structure..."})
            issues = validate_latex(parsed["latex"])
            vstatus = "done" if not issues else "warn"
            yield evt({"type":"progress","step":5,"status":vstatus,
                       "message":f"LaTeX: {'PASSED' if not issues else f'{len(issues)} issue(s) found'}"})

            # Step 6: save file + DB
            yield evt({"type":"progress","step":6,"status":"running","message":"Saving file & updating database..."})
            output_path.write_text(parsed["latex"], encoding="utf-8")
            save_to_db(req.company, parsed, output_path)
            yield evt({"type":"progress","step":6,"status":"done",
                       "message":f"Saved {folder_rel}{output_path.name} · DB updated ✓"})

            # Step 7: auto-organize
            yield evt({"type":"progress","step":7,"status":"running","message":"Organizing output files..."})
            try:
                from backend.organizer import auto_organize_resumes
                await asyncio.to_thread(auto_organize_resumes)
                folder_rel = f"{sanitize(req.company)}/"
                yield evt({"type":"progress","step":7,"status":"done","message":f"Moved to {folder_rel} ✓"})
            except Exception as e:
                yield evt({"type":"progress","step":7,"status":"warn","message":f"Organize failed: {e}"})

            # Final result
            yield evt({
                "type": "result",
                "output_file": output_path.name,
                "output_folder": folder_rel,
                "latex_issues": issues,
                **parsed,
            })

        except Exception as e:
            yield evt({"type":"error","message":str(e)})

    return StreamingResponse(stream(), media_type="text/event-stream",
                             headers={"Cache-Control":"no-cache","X-Accel-Buffering":"no"})

@app.get("/api/log")
def get_log():
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM applications ORDER BY id DESC"
        ).fetchall()
    return {"entries": [dict(r) for r in rows]}

@app.get("/api/log/stats")
def get_stats():
    with get_db() as conn:
        total    = conn.execute("SELECT COUNT(*) FROM applications").fetchone()[0]
        avg_imp  = conn.execute("SELECT AVG(ats_after - ats_before) FROM applications").fetchone()[0]
        best     = conn.execute("SELECT company, ats_after FROM applications ORDER BY ats_after DESC LIMIT 1").fetchone()
        by_domain = conn.execute(
            "SELECT jd_domain, COUNT(*) as cnt FROM applications GROUP BY jd_domain ORDER BY cnt DESC"
        ).fetchall()
    return {
        "total_applications": total,
        "avg_improvement": round(avg_imp or 0, 1),
        "best_score": dict(best) if best else None,
        "by_domain": [dict(r) for r in by_domain],
    }

@app.delete("/api/log/{entry_id}")
def delete_entry(entry_id: int):
    with get_db() as conn:
        conn.execute("DELETE FROM applications WHERE id = ?", (entry_id,))
        conn.commit()
    return {"status": "deleted", "id": entry_id}

@app.get("/api/download/{filename:path}")
def download_file(filename: str):
    # filename can be "Company/file.txt" or just "file.txt"
    # sanitize: no traversal
    if ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid path")
    # Try direct path
    path = BASE_DIR / filename
    if not path.exists():
        # Fallback: search all company subdirs for the filename
        name_only = Path(filename).name
        matches = list(BASE_DIR.rglob(name_only))
        if not matches:
            raise HTTPException(status_code=404, detail="File not found")
        path = matches[0]
    if path.suffix != ".txt":
        raise HTTPException(status_code=400, detail="Only .txt files allowed")
    return FileResponse(path, filename=path.name, media_type="text/plain")

@app.get("/api/companies")
def list_companies():
    """List all company output folders."""
    companies = []
    for folder in sorted(BASE_DIR.iterdir()):
        if folder.is_dir() and folder.name not in IGNORED_DIRS and not folder.name.startswith('.'):
            files = [f.name for f in folder.glob("*.txt") if f.name.startswith("latex_Code_")]
            if files:
                companies.append({"name": folder.name, "files": files, "count": len(files)})
    return {"companies": companies}

# ── New Endpoints ─────────────────────────────────────────────────────────────

class InterviewPrepRequest(BaseModel):
    company: str
    jd_text: str
    resume_latex: str
    mode: str = "technical" # "technical" or "hr"

@app.post("/api/interview_prep")
async def generate_interview_prep(req: InterviewPrepRequest):
    config = get_config()
    
    if req.mode == "hr":
        system_prompt = (
            "You are an expert HR Director. "
            "Generate exactly 10 high-impact HR/Behavioral interview questions tailored to this role and candidate. "
            "Include questions on culture fit, career goals, conflict resolution, and soft skills. "
            "Provide a 'Suggested Answer' for each that uses the STAR method and emphasizes Saransh's strengths. "
            "Return the response ONLY as a JSON array of objects: [{\"question\": \"...\", \"answer\": \"...\"}]"
        )
    else:
        system_prompt = (
            "You are an expert technical recruiter and AI interviewer. "
            "Review the provided Job Description and the candidate's Tailored Resume. "
            "Generate exactly 10 highly customized technical interview questions that this specific candidate is likely to face, "
            "AND provide a high-impact 'Suggested Answer' for each that leverages the resume's strengths. "
            "Focus on LLMs, RAG, Data Pipelines, and specific stack matches. "
            "Return the response ONLY as a JSON array of objects: [{\"question\": \"...\", \"answer\": \"...\"}]"
        )

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": f"Company: {req.company}\n\nJob Description:\n{req.jd_text}\n\nResume:\n{req.resume_latex}"}
    ]
    try:
        raw = await asyncio.to_thread(call_openai_sync, messages, config)
        m = re.search(r'\[\s*\{.*\}\s*\]', raw, re.DOTALL)
        if m:
            data = json.loads(m.group(0))
        else:
            data = json.loads(raw)
        return {"prep": data}
    except Exception as e:
        print(f"PREP FAIL: {e}")
        raise HTTPException(status_code=500, detail=str(e))

class SaveLatexRequest(BaseModel):
    filename: str
    latex: str

@app.post("/api/save_latex")
def save_latex(req: SaveLatexRequest):
    if ".." in req.filename or "/" in req.filename or "\\" in req.filename:
        # Simple sanitize, find it instead
        name_only = Path(req.filename).name
        matches = list(BASE_DIR.rglob(name_only))
        if not matches:
            raise HTTPException(status_code=404, detail="File not found")
        path = matches[0]
    else:
        path = BASE_DIR / req.filename
        if not path.exists():
            matches = list(BASE_DIR.rglob(req.filename))
            if not matches:
                raise HTTPException(status_code=404, detail="File not found")
            path = matches[0]
        
    try:
        path.write_text(req.latex, encoding="utf-8")
        return {"status": "success", "message": "Saved"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class KeywordKillRequest(BaseModel):
    keyword: str
    company: str
    jd_text: str
    resume_latex: str

@app.post("/api/keyword_kill")
async def keyword_kill(req: KeywordKillRequest):
    config = get_config()
    system_prompt = (
        "You are an expert resume writer. "
        "A candidate is missing the keyword '{keyword}' for a role at '{company}'. "
        "Generate exactly ONE high-impact resume bullet point that incorporates this keyword naturally while aligning with the JD and their existing background. "
        "Return ONLY the bullet point text, starting with a bullet character (•)."
    ).format(keyword=req.keyword, company=req.company)
    
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": f"JD:\n{req.jd_text}\n\nResume LaTeX Snippet:\n{req.resume_latex}"}
    ]
    try:
        bullet = await asyncio.to_thread(call_openai_sync, messages, config)
        return {"bullet": bullet.strip()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class PowerUpRequest(BaseModel):
    text: str

@app.post("/api/power_up")
async def power_up(req: PowerUpRequest):
    config = get_config()
    system_prompt = (
        "You are a linguistic expert specialized in technical resumes. "
        "The user has highlighted the following text: '{text}'. "
        "Suggest 5 'Power Verbs' or high-impact technical synonyms that could replace this text to make the resume sound more professional and authoritative. "
        "Return ONLY a JSON array of strings."
    ).format(text=req.text)
    
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": "Suggest synonyms for the highlighted text."}
    ]
    raw = ""
    try:
        raw = await asyncio.to_thread(call_openai_sync, messages, config)
        m = re.search(r'\[.*\]', raw, re.DOTALL)
        synonyms = json.loads(m.group(0)) if m else json.loads(raw)
        if not isinstance(synonyms, list):
            synonyms = [str(synonyms)]
        return {"synonyms": synonyms}
    except Exception as e:
        print(f"POWER UP FAIL: {e} | RAW: {raw}")
        return {"synonyms": []}

# ── Frontend ──────────────────────────────────────────────────────────────────
# Serve the built frontend. 
# We mount at / and add a 404 handler for SPA routing.
DIST_DIR = BASE_DIR / "frontend" / "dist"

@app.exception_handler(404)
async def spa_handler(request: Request, _):
    if not request.url.path.startswith("/api"):
        index = DIST_DIR / "index.html"
        if index.exists():
            return FileResponse(index)
    return FileResponse(Path("404.html")) # Fallback if no index

if DIST_DIR.exists():
    app.mount("/", StaticFiles(directory=DIST_DIR, html=True), name="frontend")
