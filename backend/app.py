"""Research Navigator - Flask backend.

REST API for the Student Research Guidance Platform.
Uses MongoDB (plans), Google Gemini (AI chat + plan generation)
and OpenAlex (real research papers).
"""
import datetime
import io
import json
import os
import re
from xml.sax.saxutils import escape

import requests
from bson import ObjectId
from bson.errors import InvalidId
from dotenv import load_dotenv
from flask import Flask, abort, jsonify, request, send_file, session
from werkzeug.security import check_password_hash, generate_password_hash
from flask_cors import CORS
from pymongo import DESCENDING, MongoClient
from pymongo.errors import PyMongoError
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DB", "research_navigator")
OPENALEX_EMAIL = os.getenv("OPENALEX_EMAIL", "")

app = Flask(__name__)

# Use the same frontend origin configured in Render.
FRONTEND_ORIGIN = os.getenv(
    "FRONTEND_ORIGIN",
    "https://research-navigator-z1bf.netlify.app"
).rstrip("/")

# Set SECRET_KEY to a long random value in Render and in your local .env file.
app.secret_key = os.getenv("SECRET_KEY", "dev-only-change-this-secret")
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SECURE=True,
    SESSION_COOKIE_SAMESITE="None",
    SESSION_COOKIE_PATH="/",
    PERMANENT_SESSION_LIFETIME=datetime.timedelta(days=7),
)

CORS(
    app,
    resources={r"/api/*": {"origins": [FRONTEND_ORIGIN]}},
    supports_credentials=True,
)

mongo = MongoClient(MONGO_URI, serverSelectionTimeoutMS=4000)
plans = mongo[MONGO_DB]["plans"]
users = mongo[MONGO_DB]["users"]


# --------------------------------------------------------------------------
# User authentication (MongoDB-backed)
# --------------------------------------------------------------------------
def public_user(user):
    return {"id": str(user["_id"]), "email": user["email"]}


@app.post("/api/auth/register")
def register():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email") or "").strip().lower()
    password = str(data.get("password") or "")

    if not email or "@" not in email or len(email) > 254:
        return jsonify(error="Enter a valid email address."), 400
    if len(password) < 8:
        return jsonify(error="Password must contain at least 8 characters."), 400

    users.create_index("email", unique=True)
    if users.find_one({"email": email}):
        return jsonify(error="This email is already registered."), 409

    user = {
        "email": email,
        "password_hash": generate_password_hash(password),
        "created_at": datetime.datetime.now(datetime.timezone.utc),
    }
    try:
        result = users.insert_one(user)
    except Exception as err:
        # Handle a duplicate email if two registration requests arrive together.
        from pymongo.errors import DuplicateKeyError
        if isinstance(err, DuplicateKeyError):
            return jsonify(error="This email is already registered."), 409
        raise

    user["_id"] = result.inserted_id
    session.clear()
    session["user_id"] = str(result.inserted_id)
    session.permanent = True
    return jsonify(message="Registration successful.", user=public_user(user)), 201


@app.post("/api/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email") or "").strip().lower()
    password = str(data.get("password") or "")
    user = users.find_one({"email": email})

    if not user or not check_password_hash(user.get("password_hash", ""), password):
        return jsonify(error="Invalid email or password."), 401

    session.clear()
    session["user_id"] = str(user["_id"])
    session.permanent = True
    return jsonify(message="Login successful.", user=public_user(user))


@app.get("/api/auth/me")
def current_user():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify(user=None)

    try:
        user = users.find_one({"_id": ObjectId(user_id)})
    except InvalidId:
        session.clear()
        return jsonify(user=None)

    if not user:
        session.clear()
        return jsonify(user=None)
    return jsonify(user=public_user(user))


@app.post("/api/auth/logout")
def logout():
    session.clear()
    return jsonify(message="Logged out successfully.")


# --------------------------------------------------------------------------
# Helpers: errors
# --------------------------------------------------------------------------
class GeminiError(Exception):
    pass


@app.errorhandler(GeminiError)
def handle_gemini(err):
    return jsonify(error=str(err)), 502


@app.errorhandler(PyMongoError)
def handle_mongo(err):
    app.logger.error("MongoDB error: %s", err)
    return jsonify(error="Database unavailable. Make sure MongoDB is running."), 503


@app.errorhandler(requests.RequestException)
def handle_requests(err):
    app.logger.error("Network error: %s", err)
    return jsonify(error="Could not reach an external service. Check your internet connection."), 502


# --------------------------------------------------------------------------
# Google Gemini (REST)
# --------------------------------------------------------------------------
def call_gemini(contents, system=None, json_mode=False, temperature=0.4, max_tokens=4096):
    if not GEMINI_API_KEY:
        raise GeminiError("GEMINI_API_KEY is not set. Add it to backend/.env and restart the server.")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    body = {
        "contents": contents,
        "generationConfig": {"temperature": temperature, "maxOutputTokens": max_tokens},
    }
    if system:
        body["systemInstruction"] = {"parts": [{"text": system}]}
    if json_mode:
        body["generationConfig"]["responseMimeType"] = "application/json"

    res = requests.post(
        url,
        headers={"x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json"},
        json=body,
        timeout=90,
    )
    if res.status_code != 200:
        app.logger.error("Gemini error %s: %s", res.status_code, res.text[:500])
        if res.status_code in (400, 403):
            raise GeminiError("Gemini rejected the request. Check GEMINI_API_KEY and GEMINI_MODEL in backend/.env.")
        if res.status_code == 429:
            raise GeminiError("Gemini rate limit reached. Please wait a moment and try again.")
        raise GeminiError(f"Gemini API error ({res.status_code}). Please try again.")
    data = res.json()
    try:
        parts = data["candidates"][0]["content"]["parts"]
        text = "".join(p.get("text", "") for p in parts).strip()
    except (KeyError, IndexError, TypeError):
        raise GeminiError("Gemini returned no answer (the reply may have been blocked). Try rephrasing.")
    if not text:
        raise GeminiError("Gemini returned an empty answer. Please try again.")
    return text


def parse_json(text):
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", text, re.S)
        if not m:
            raise
        return json.loads(m.group(0))


# --------------------------------------------------------------------------
# OpenAlex
# --------------------------------------------------------------------------
def search_openalex(query, limit=5):
    params = {
        "search": query[:300],
        "per-page": limit,
        "select": "id,title,publication_year,cited_by_count,doi,authorships,primary_location,open_access",
    }
    if OPENALEX_EMAIL:
        params["mailto"] = OPENALEX_EMAIL
    res = requests.get("https://api.openalex.org/works", params=params, timeout=20)
    res.raise_for_status()
    papers = []
    for w in res.json().get("results", []):
        if not w.get("title"):
            continue
        loc = w.get("primary_location") or {}
        oa = w.get("open_access") or {}
        authors = [
            (a.get("author") or {}).get("display_name")
            for a in (w.get("authorships") or [])[:3]
        ]
        papers.append(
            {
                "title": w["title"],
                "year": w.get("publication_year"),
                "citations": w.get("cited_by_count", 0),
                "authors": [a for a in authors if a],
                "url": w.get("doi") or loc.get("landing_page_url") or w.get("id"),
                "open_access_url": oa.get("oa_url"),
            }
        )
    return papers


@app.get("/api/papers")
def papers_route():
    q = (request.args.get("q") or "").strip()
    if len(q) < 3:
        return jsonify(error="Type at least 3 characters to search."), 400
    return jsonify(papers=search_openalex(q, 8))


# --------------------------------------------------------------------------
# AI chat (used by the chatbot on every page)
# --------------------------------------------------------------------------
CHAT_SYSTEM = """You are the AI assistant of "Research Navigator", a platform that helps students learn how to do research and write research papers.

Rules:
- Answer the student's actual question directly and accurately. Give practical, correct guidance for research, writing, methods, tools and academic life. General knowledge questions deserve a correct answer too.
- NEVER invent paper titles, authors, DOIs, statistics or quotes. Mention specific papers only if they appear in the "Papers from OpenAlex" list given to you. Otherwise say you cannot verify specific papers and suggest searching Google Scholar or OpenAlex.
- If you are not sure about something, say so plainly instead of guessing.
- Use simple language, short paragraphs and markdown lists where helpful. Keep answers under about 250 words unless the student asks for detail.
- Help the student learn; do not write their whole paper for them (academic integrity).
"""

PAPER_WORDS = re.compile(r"\b(papers?|articles?|journals?|literature|studies|study|survey|reviews?|publications?)\b", re.I)


@app.post("/api/chat")
def chat():
    d = request.get_json(silent=True) or {}
    message = (d.get("message") or "").strip()
    if not message:
        return jsonify(error="Please type a message."), 400

    contents = []
    for m in (d.get("history") or [])[-10:]:
        text = str(m.get("text") or "")[:2000]
        if text:
            contents.append({"role": "user" if m.get("role") == "user" else "model", "parts": [{"text": text}]})
    while contents and contents[0]["role"] == "model":
        contents.pop(0)

    user_text = message[:3000]
    if PAPER_WORDS.search(message):
        try:
            found = search_openalex(message, 5)
            if found:
                lines = [
                    f"- {p['title']} ({p['year']}), {', '.join(p['authors']) or 'unknown authors'} - {p['url']}"
                    for p in found
                ]
                user_text += "\n\nPapers from OpenAlex (real, verified records you may mention):\n" + "\n".join(lines)
        except requests.RequestException:
            pass
    contents.append({"role": "user", "parts": [{"text": user_text}]})

    system = CHAT_SYSTEM + f"\nThe student is currently on the '{str(d.get('page', 'Home'))[:30]}' page."
    ctx = str(d.get("context") or "")[:1500]
    if ctx:
        system += f"\nContext about what the student is working on: {ctx}"

    reply = call_gemini(contents, system=system, temperature=0.4, max_tokens=4096)
    return jsonify(reply=reply)


@app.post("/api/explain")
def explain():
    d = request.get_json(silent=True) or {}
    topic = str(d.get("topic") or "").strip()[:200]
    level = d.get("level") if d.get("level") in ("beginner", "intermediate", "advanced") else "beginner"
    if not topic:
        return jsonify(error="Topic is required."), 400
    prompt = (
        f"Explain this part of doing research to a {level}-level student: \"{topic}\".\n"
        "Use language and depth suited to that level, give one concrete example, and keep it under 200 words. "
        "Use markdown. Do not mention specific papers."
    )
    text = call_gemini([{"role": "user", "parts": [{"text": prompt}]}], system=CHAT_SYSTEM, max_tokens=3000)
    return jsonify(explanation=text)


# --------------------------------------------------------------------------
# Research plan generation
# --------------------------------------------------------------------------
PLAN_SCHEMA = """{
  "refined_title": "string - a clearer, more researchable version of the student's title",
  "summary": "string - 2-3 sentences describing the project",
  "research_questions": ["string", "string", "string"],
  "keywords": ["string - 6 to 10 search keywords"],
  "methodology": "string - the approach, data/participants, and how results will be evaluated",
  "phases": [
    {"name": "string", "duration": "string e.g. Weeks 1-2",
     "objectives": ["string"], "tasks": ["string"], "deliverables": ["string"]}
  ],
  "tools": ["string - software, datasets or instruments suited to this domain"],
  "risks": [{"risk": "string", "mitigation": "string"}],
  "tips": ["string - practical advice for this student's level"]
}"""

LEVEL_GUIDE = {
    "Beginner": "Spend more time on foundations and reading, use simple well-known methods, explain jargon, keep scope small.",
    "Intermediate": "Expect basic research skills; include a structured literature review, a clear baseline and proper evaluation.",
    "Advanced": "Expect strong skills; emphasise novelty, rigorous evaluation, ablations or statistics, reproducibility and target venues.",
}


def as_list(v):
    return [str(x).strip() for x in v if str(x).strip()] if isinstance(v, list) else []


def normalise_plan(raw):
    phases = []
    for p in raw.get("phases") or []:
        if isinstance(p, dict):
            phases.append(
                {
                    "name": str(p.get("name", "")).strip(),
                    "duration": str(p.get("duration", "")).strip(),
                    "objectives": as_list(p.get("objectives")),
                    "tasks": as_list(p.get("tasks")),
                    "deliverables": as_list(p.get("deliverables")),
                }
            )
    risks = [
        {"risk": str(r.get("risk", "")).strip(), "mitigation": str(r.get("mitigation", "")).strip()}
        for r in (raw.get("risks") or [])
        if isinstance(r, dict) and r.get("risk")
    ]
    plan = {
        "refined_title": str(raw.get("refined_title", "")).strip(),
        "summary": str(raw.get("summary", "")).strip(),
        "research_questions": as_list(raw.get("research_questions")),
        "keywords": as_list(raw.get("keywords")),
        "methodology": str(raw.get("methodology", "")).strip(),
        "phases": phases,
        "tools": as_list(raw.get("tools")),
        "risks": risks,
        "tips": as_list(raw.get("tips")),
    }
    if not plan["phases"]:
        raise ValueError("No phases in plan")
    return plan


@app.post("/api/plan/generate")
def generate_plan():
    d = request.get_json(silent=True) or {}
    domain = str(d.get("domain") or "").strip()[:120]
    title = str(d.get("title") or "").strip()[:300]
    problem = str(d.get("problem") or "").strip()[:2000]
    if not domain or len(title) < 5 or len(problem) < 20:
        return jsonify(error="Please choose a domain, enter a title (5+ characters) and describe the problem (20+ characters)."), 400
    level = d.get("level") if d.get("level") in LEVEL_GUIDE else "Beginner"
    goal = str(d.get("goal") or "Mini project report")[:60]
    extra_label = str(d.get("extra_label") or "Additional detail")[:120]
    extra = str(d.get("extra") or "Not provided")[:500]
    try:
        weeks = max(2, min(int(d.get("duration_weeks", 12)), 52))
    except (TypeError, ValueError):
        weeks = 12

    prompt = (
        "Create a personalised, realistic research roadmap for this student.\n\n"
        f"- Domain: {domain}\n- Title / idea: {title}\n- Problem statement: {problem}\n"
        f"- {extra_label}: {extra}\n- Student level: {level}\n- Final goal: {goal}\n- Time available: {weeks} weeks\n\n"
        "Rules:\n"
        "- Tailor everything to THIS domain, title, problem, level and goal. It must not be a generic template.\n"
        f"- Level guidance: {LEVEL_GUIDE[level]}\n"
        f"- Use 4 to 6 phases that together cover exactly {weeks} weeks, in order, with correct week ranges.\n"
        "- Each phase needs 2-4 objectives, 3-5 concrete tasks and 1-3 deliverables.\n"
        "- Do NOT invent paper titles, authors, statistics or datasets that may not exist; name only well-known real tools or datasets.\n"
        "- Write in clear, simple English.\n"
        "- Return ONLY valid JSON with exactly this shape:\n" + PLAN_SCHEMA
    )
    text = call_gemini(
        [{"role": "user", "parts": [{"text": prompt}]}],
        system="You are an experienced research supervisor who writes accurate, practical research plans for students.",
        json_mode=True,
        temperature=0.5,
        max_tokens=8192,
    )
    try:
        plan = normalise_plan(parse_json(text))
    except (ValueError, json.JSONDecodeError):
        raise GeminiError("The AI returned a plan in an unexpected format. Please click Generate again.")

    try:
        papers = search_openalex(plan["refined_title"] or title, 5)
    except requests.RequestException:
        papers = []

    return jsonify(
        title=title, domain=domain, level=level, goal=goal, duration_weeks=weeks,
        problem=problem, extra_label=extra_label, extra=extra, plan=plan, papers=papers,
    )


# --------------------------------------------------------------------------
# Saved plans (MongoDB)
# --------------------------------------------------------------------------
def get_user_id():
    uid = request.headers.get("X-User-Id", "")
    if not re.fullmatch(r"[A-Za-z0-9_\-]{8,64}", uid):
        abort(400, description="Missing or invalid X-User-Id header.")
    return uid


@app.errorhandler(400)
def handle_400(err):
    return jsonify(error=getattr(err, "description", "Bad request")), 400


def serialise(doc):
    doc["id"] = str(doc.pop("_id"))
    doc.pop("user_id", None)
    if isinstance(doc.get("created_at"), datetime.datetime):
        doc["created_at"] = doc["created_at"].isoformat()
    return doc


@app.post("/api/plans")
def save_plan():
    uid = get_user_id()
    d = request.get_json(silent=True) or {}
    if not isinstance(d.get("plan"), dict) or not d.get("title"):
        return jsonify(error="Nothing to save: the plan is missing."), 400
    doc = {
        "user_id": uid,
        "title": str(d["title"])[:300],
        "domain": str(d.get("domain", ""))[:120],
        "level": str(d.get("level", ""))[:30],
        "goal": str(d.get("goal", ""))[:60],
        "duration_weeks": d.get("duration_weeks"),
        "problem": str(d.get("problem", ""))[:2000],
        "extra_label": str(d.get("extra_label", ""))[:120],
        "extra": str(d.get("extra", ""))[:500],
        "plan": d["plan"],
        "papers": d.get("papers") or [],
        "created_at": datetime.datetime.now(datetime.timezone.utc),
    }
    res = plans.insert_one(doc)
    return jsonify(id=str(res.inserted_id)), 201


@app.get("/api/plans")
def list_plans():
    uid = get_user_id()
    docs = plans.find({"user_id": uid}).sort("created_at", DESCENDING).limit(100)
    return jsonify(plans=[serialise(x) for x in docs])


@app.delete("/api/plans/<plan_id>")
def delete_plan(plan_id):
    uid = get_user_id()
    try:
        oid = ObjectId(plan_id)
    except InvalidId:
        return jsonify(error="Invalid plan id."), 400
    res = plans.delete_one({"_id": oid, "user_id": uid})
    if res.deleted_count == 0:
        return jsonify(error="Plan not found."), 404
    return jsonify(ok=True)


# --------------------------------------------------------------------------
# PDF export
# --------------------------------------------------------------------------
SUBS = {"\u2019": "'", "\u2018": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-",
        "\u2022": "-", "\u2026": "...", "\u2192": "->", "\u00a0": " "}


def clean(text):
    text = str(text or "")
    for a, b in SUBS.items():
        text = text.replace(a, b)
    return text.encode("latin-1", "replace").decode("latin-1")


def build_pdf(rec):
    plan = rec.get("plan") or {}
    buf = io.BytesIO()
    title = rec.get("title") or plan.get("refined_title") or "Research plan"
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm,
                            topMargin=2 * cm, bottomMargin=2 * cm, title=clean(title))
    ss = getSampleStyleSheet()
    ink, teal = colors.HexColor("#0E1B2C"), colors.HexColor("#0B7A75")
    h1 = ParagraphStyle("h1", parent=ss["Title"], fontSize=20, leading=25, textColor=ink, alignment=0)
    h2 = ParagraphStyle("h2", parent=ss["Heading2"], fontSize=13, leading=16, textColor=teal, spaceBefore=12, spaceAfter=4)
    h3 = ParagraphStyle("h3", parent=ss["Heading3"], fontSize=11, leading=14, textColor=ink, spaceBefore=8, spaceAfter=2)
    body = ParagraphStyle("body", parent=ss["BodyText"], fontSize=10, leading=14)
    meta = ParagraphStyle("meta", parent=body, textColor=colors.HexColor("#5B6B7F"))
    bullet = ParagraphStyle("bullet", parent=body, leftIndent=14, bulletIndent=2)

    story = []

    def para(t, style=body):
        story.append(Paragraph(escape(clean(t)), style))

    def bullets(items):
        for i in items:
            story.append(Paragraph(escape(clean(i)), bullet, bulletText="-"))

    para(plan.get("refined_title") or title, h1)
    bits = [rec.get("domain"), f"Level: {rec.get('level')}" if rec.get("level") else None,
            f"Goal: {rec.get('goal')}" if rec.get("goal") else None,
            f"{rec.get('duration_weeks')} weeks" if rec.get("duration_weeks") else None]
    para("  |  ".join(b for b in bits if b), meta)
    story.append(Spacer(1, 6))

    if rec.get("problem"):
        para("Problem statement", h2)
        para(rec["problem"])
    if plan.get("summary"):
        para("Summary", h2)
        para(plan["summary"])
    if plan.get("research_questions"):
        para("Research questions", h2)
        bullets(plan["research_questions"])
    if plan.get("keywords"):
        para("Search keywords", h2)
        para(", ".join(plan["keywords"]))
    if plan.get("methodology"):
        para("Methodology", h2)
        para(plan["methodology"])

    para("Roadmap", h2)
    for i, ph in enumerate(plan.get("phases", []), 1):
        para(f"Phase {i}: {ph.get('name', '')} ({ph.get('duration', '')})", h3)
        if ph.get("objectives"):
            para("Objectives", meta)
            bullets(ph["objectives"])
        if ph.get("tasks"):
            para("Tasks", meta)
            bullets(ph["tasks"])
        if ph.get("deliverables"):
            para("Deliverables", meta)
            bullets(ph["deliverables"])

    if plan.get("tools"):
        para("Tools and resources", h2)
        bullets(plan["tools"])
    if plan.get("risks"):
        para("Risks and how to handle them", h2)
        bullets([f"{r['risk']} - {r['mitigation']}" for r in plan["risks"]])
    if plan.get("tips"):
        para("Tips for you", h2)
        bullets(plan["tips"])
    if rec.get("papers"):
        para("Papers to start reading (from OpenAlex)", h2)
        for p in rec["papers"]:
            authors = ", ".join(p.get("authors") or [])
            para(f"{p.get('title', '')} ({p.get('year', 'n.d.')}) {authors}", body)
            if p.get("url"):
                para(p["url"], meta)

    def footer(canvas, d):
        canvas.saveState()
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#5B6B7F"))
        canvas.drawString(2 * cm, 1.1 * cm, "Research Navigator - Student Research Guidance Platform")
        canvas.drawRightString(A4[0] - 2 * cm, 1.1 * cm, f"Page {d.page}")
        canvas.restoreState()

    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    buf.seek(0)
    return buf, title


@app.post("/api/plan/pdf")
def plan_pdf():
    rec = request.get_json(silent=True) or {}
    if not isinstance(rec.get("plan"), dict):
        return jsonify(error="No plan to export."), 400
    buf, title = build_pdf(rec)
    name = re.sub(r"[^a-zA-Z0-9]+", "-", title).strip("-")[:50] or "research-plan"
    return send_file(buf, mimetype="application/pdf", as_attachment=True, download_name=f"{name}.pdf")


@app.get("/api/health")
def health():
    return jsonify(status="ok", gemini_configured=bool(GEMINI_API_KEY), model=GEMINI_MODEL)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=True)
