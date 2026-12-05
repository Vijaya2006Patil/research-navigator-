import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, downloadBlob } from "../api.js";
import { useChatContext } from "../chatContext.jsx";
import PlanView from "../components/PlanView.jsx";

// Each domain changes the hints and the extra question shown in the form.
const DOMAINS = {
  "Artificial Intelligence & Machine Learning": {
    title: "Detecting AI-generated images using transfer learning",
    problem: "What problem are you solving, and why do current approaches fall short?",
    extraLabel: "Dataset or data source you plan to use",
    extra: "e.g. a public Kaggle dataset, CIFAR-10, or data you will collect",
  },
  "Computer Science & Software Engineering": {
    title: "A web platform that guides students through research",
    problem: "What problem do users face, and what system will you build or study?",
    extraLabel: "Technologies or platforms you plan to use",
    extra: "e.g. React, Flask, MongoDB",
  },
  "Data Science & Analytics": {
    title: "Predicting student dropout from academic records",
    problem: "What question will the data answer, and who will use the answer?",
    extraLabel: "Data source and size",
    extra: "e.g. a university dataset of about 5,000 students",
  },
  "Cybersecurity": {
    title: "Detecting phishing websites using machine learning",
    problem: "What threat are you studying, and what weakness in current defences are you addressing?",
    extraLabel: "Threat model or attack type",
    extra: "e.g. phishing URLs, SQL injection, malware",
  },
  "IoT & Embedded Systems": {
    title: "Low-cost soil moisture monitoring for small farms",
    problem: "What do you want to measure or control, and what is difficult about it today?",
    extraLabel: "Hardware you have or plan to use",
    extra: "e.g. ESP32, Arduino, Raspberry Pi, sensors",
  },
  "Healthcare & Biomedical": {
    title: "Early detection of diabetic retinopathy from retinal images",
    problem: "What clinical or health problem are you addressing, and for whom?",
    extraLabel: "Will you use patient data or human participants? Describe.",
    extra: "e.g. public anonymised dataset only; no human participants",
  },
  "Electronics & Communication": {
    title: "Energy-efficient routing in wireless sensor networks",
    problem: "Which performance problem in the system or network are you tackling?",
    extraLabel: "Tools or simulators you plan to use",
    extra: "e.g. MATLAB, NS-3, Multisim",
  },
  "Mechanical & Civil Engineering": {
    title: "Effect of fly ash on the strength of concrete",
    problem: "Which material, structure or process are you studying, and what do you want to improve?",
    extraLabel: "Testing or simulation method",
    extra: "e.g. lab tests, ANSYS simulation",
  },
  "Environmental Science": {
    title: "Urban air quality trends in Indian metro cities",
    problem: "Which environmental issue are you studying, and in which place or period?",
    extraLabel: "Study area and data source",
    extra: "e.g. CPCB air quality data, Bengaluru, 2018-2024",
  },
  "Education & Social Sciences": {
    title: "Impact of online learning on student motivation",
    problem: "Which group of people are you studying, and what do you want to understand?",
    extraLabel: "Target group and sample size",
    extra: "e.g. 100 undergraduate students, survey",
  },
  "Business & Management": {
    title: "Factors affecting customer loyalty in online food delivery",
    problem: "Which business question are you studying, and what decision will it help?",
    extraLabel: "Method and sample",
    extra: "e.g. questionnaire to 150 customers",
  },
  "Other": {
    title: "Your research title",
    problem: "What problem are you trying to solve or understand?",
    extraLabel: "Anything else that is important",
    extra: "e.g. tools, data, people involved",
  },
};

const GOALS = ["Mini project report", "Conference paper", "Journal paper", "Thesis or dissertation"];
const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const WEEKS = [4, 8, 12, 16, 24, 36];

const EMPTY = { domain: "", customDomain: "", title: "", problem: "", extra: "", level: "Beginner", goal: GOALS[0], weeks: 12 };

export default function MyPlan() {
  const location = useLocation();
  const { setContext } = useChatContext();
  const [form, setForm] = useState(EMPTY);
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState("");

  const cfg = DOMAINS[form.domain];
  const domainName = form.domain === "Other" ? form.customDomain.trim() : form.domain;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    const selectedTopic = location.state?.topic;
    if (!selectedTopic) return;
    const branch = location.state.branch || "";
    const knownDomain = Object.prototype.hasOwnProperty.call(DOMAINS, branch) && branch !== "Other";
    setForm((current) => ({
      ...current,
      title: selectedTopic,
      domain: knownDomain ? branch : "Other",
      customDomain: knownDomain ? "" : branch,
    }));
  }, [location.state]);

  // Tell the chatbot what the student is working on so answers match their plan
  useEffect(() => {
    const t = record ? record.plan.refined_title || record.title : form.title;
    setContext(domainName || t ? `Domain: ${domainName || "not chosen"}. Title: ${t || "not entered"}. Problem: ${form.problem || "not entered"}.` : "");
    return () => setContext("");
  }, [domainName, form.title, form.problem, record, setContext]);

  async function generate(e) {
    e.preventDefault();
    setError("");
    setSaved(false);
    if (!domainName) return setError("Choose a domain (or type your own if you chose Other).");
    if (form.title.trim().length < 5) return setError("Enter a title of at least 5 characters.");
    if (form.problem.trim().length < 20) return setError("Describe the problem in at least 20 characters.");
    setLoading(true);
    setRecord(null);
    try {
      const data = await api.generatePlan({
        domain: domainName,
        title: form.title.trim(),
        problem: form.problem.trim(),
        extra: form.extra.trim(),
        extra_label: cfg.extraLabel,
        level: form.level,
        goal: form.goal,
        duration_weeks: Number(form.weeks),
      });
      setRecord(data);
      setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    setBusy("save");
    setError("");
    try {
      await api.savePlan(record);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function pdf() {
    setBusy("pdf");
    setError("");
    try {
      const blob = await api.planPdf(record);
      const name = (record.plan.refined_title || record.title).replace(/[^a-z0-9]+/gi, "-").slice(0, 50) || "research-plan";
      downloadBlob(blob, `${name}.pdf`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="section">
      <div className="container plan-layout">
        <form className="form" onSubmit={generate} noValidate>
          <h1>My plan</h1>
          <p className="lead">Tell us about your research and get a roadmap made for you.</p>

          <label className="field">
            <span>1. Domain</span>
            <select value={form.domain} onChange={set("domain")} required>
              <option value="">Select your domain</option>
              {Object.keys(DOMAINS).map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>

          {form.domain === "Other" && (
            <label className="field">
              <span>Your domain</span>
              <input value={form.customDomain} onChange={set("customDomain")} maxLength={100} placeholder="e.g. Marine biology" />
            </label>
          )}

          {cfg && (
            <>
              <label className="field">
                <span>2. Research title or idea</span>
                <input value={form.title} onChange={set("title")} maxLength={300} placeholder={`e.g. ${cfg.title}`} />
              </label>
              <label className="field">
                <span>3. Problem statement</span>
                <textarea rows={4} value={form.problem} onChange={set("problem")} maxLength={2000} placeholder={cfg.problem} />
              </label>
              <label className="field">
                <span>4. {cfg.extraLabel}</span>
                <input value={form.extra} onChange={set("extra")} maxLength={500} placeholder={cfg.extra} />
              </label>
              <div className="field-row">
                <label className="field">
                  <span>Your level</span>
                  <select value={form.level} onChange={set("level")}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
                </label>
                <label className="field">
                  <span>Final goal</span>
                  <select value={form.goal} onChange={set("goal")}>{GOALS.map((g) => <option key={g}>{g}</option>)}</select>
                </label>
                <label className="field">
                  <span>Time available</span>
                  <select value={form.weeks} onChange={set("weeks")}>{WEEKS.map((w) => <option key={w} value={w}>{w} weeks</option>)}</select>
                </label>
              </div>
              <button className="btn btn-lg" type="submit" disabled={loading}>
                {loading ? "Building your roadmap..." : "Generate my plan"}
              </button>
            </>
          )}
          {error && <p className="alert" role="alert">{error}</p>}
        </form>

        <div id="result">
          {loading && <div className="empty"><p>Building your roadmap. This takes about 15 to 30 seconds.</p></div>}
          {!loading && !record && <div className="empty"><p>Your roadmap will appear here. Generate a plan to save it or download it as a PDF.</p></div>}
          {record && (
            <>
              <div className="plan-actions" aria-label="Plan actions">
                <div>
                  <strong>Keep your plan</strong>
                  <p className="muted">Save it for later or download a PDF copy.</p>
                </div>
                <div className="row">
                  <button className="btn" onClick={pdf} disabled={Boolean(busy)}>{busy === "pdf" ? "Preparing PDF..." : "Download plan (PDF)"}</button>
                {saved ? (
                  <Link className="btn btn-ghost" to="/saved-plans">Saved. View saved plans</Link>
                ) : (
                  <button className="btn btn-ghost" onClick={save} disabled={Boolean(busy)}>{busy === "save" ? "Saving..." : "Save plan"}</button>
                )}
                </div>
              </div>
              <PlanView record={record} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
