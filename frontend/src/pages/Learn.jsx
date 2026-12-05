import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { api } from "../api.js";
import { useChatContext } from "../chatContext.jsx";

const LEVELS = [
  ["beginner", "Beginner", "I am new to research"],
  ["intermediate", "Intermediate", "I have written reports or projects"],
  ["advanced", "Advanced", "I have published or I am a postgraduate"],
];

const GUIDES = [
  ["Dr. Vinayak Telasang Sir", "9620152576", "tel:9620152576"],
  ["Dr. Varun Sarvade", "8277169183", "tel:8277169183"],
  ["Dr. Visvesvaraya C Hallur", "+91 70190 68308", "tel:+917019068308"],
];

function GuideContacts() {
  return (
    <section id="guides" className="block">
      <h2>Guides for students</h2>
      <p>For student reference, contact a guide for research-related support.</p>
      <div className="guide-grid">
        {GUIDES.map(([name, phone, href]) => (
          <article className="card guide-card" key={name}>
            <h3>{name}</h3>
            <a href={href}>{phone}</a>
          </article>
        ))}
      </div>
    </section>
  );
}

const CONTENT = {
  beginner: {
    what: "A research paper is a written report that shares something you found out about a topic. It explains the question you asked, how you looked for the answer, what you found and why it matters. Other people can read it, check it and build on it.",
    steps: [
      ["Pick a topic area", "Choose a subject you are curious about and can find enough reading on."],
      ["Read to understand", "Read a few recent papers and articles so you know what is already known."],
      ["Ask one clear question", "Narrow the topic into a single question you can answer."],
      ["Collect evidence", "Run experiments, surveys or analysis to gather data for your question."],
      ["Write it up", "Follow the standard parts: title, abstract, introduction, method, results, discussion, references."],
      ["Check and share", "Proofread, check your references, ask a mentor for feedback, then submit."],
    ],
    dos: ["Keep a notebook of every source you read.", "Write in your own words.", "Ask your guide early and often.", "Keep backups of your work."],
    donts: ["Do not copy text from anywhere.", "Do not use sources you cannot trace.", "Do not leave writing to the last week.", "Do not pick a topic that is too big."],
    start: ["Choose a domain you like.", "Search it on Google Scholar.", "Read 3 to 5 recent survey or review papers.", "Note which questions are still open.", "Write your one-line question and show it to a mentor."],
    rules: ["Cite every source you use.", "Report your results honestly, even if they are not what you expected.", "Get permission before using other people's data or images.", "Give credit to everyone who helped."],
  },
  intermediate: {
    what: "A research paper is a document that states a research question, places it in existing literature, describes a repeatable method, reports results with evidence and discusses limits and contribution. It must be original and verifiable: another researcher should be able to understand, judge and repeat your work.",
    steps: [
      ["Scope the problem", "Define the domain, the problem and the audience. Check that it is feasible in your time and with your resources."],
      ["Review the literature", "Search Google Scholar or OpenAlex, build a reading list and map themes, methods and gaps."],
      ["Write research questions", "Turn the gap into specific, testable questions with measurable outcomes."],
      ["Design the method", "Choose data, tools, baselines and evaluation measures before you run anything."],
      ["Run and analyse", "Run experiments, log versions and settings, and analyse results with suitable statistics."],
      ["Write, revise, submit", "Draft in IMRaD structure, get internal review, follow the venue template and submit."],
    ],
    dos: ["Use a reference manager such as Zotero or Mendeley.", "Keep code and data under version control.", "Compare fairly with earlier work.", "Write the abstract last."],
    donts: ["Do not pick only the results that look good.", "Do not cite papers you have not read.", "Do not change your question to fit results without saying so.", "Do not hide limitations."],
    start: ["Skim about 20 recent abstracts in your area.", "Pick 8 to 10 core papers and read them in depth.", "Build a table of problem, method, dataset, result and limitation.", "Find a gap that fits your resources.", "Draft a one-page proposal and get supervisor feedback."],
    rules: ["Use the citation style the venue asks for.", "Respect copyright, dataset licences and ethics approval.", "Keep raw data and code so others can repeat your work.", "Declare conflicts of interest and any use of AI tools."],
  },
  advanced: {
    what: "A research paper is a scholarly contribution that advances knowledge by placing a precisely defined problem within the state of the art, presenting a sound method and supporting its claims with rigorous evidence. It is judged on novelty, significance, validity and reproducibility, and enters the scholarly record through peer review.",
    steps: [
      ["Systematic gap analysis", "Run a structured literature search with clear inclusion criteria and citation chaining to isolate a defensible contribution."],
      ["Position the contribution", "State your claim, the novelty compared with the closest prior work and the threats to validity."],
      ["Pre-plan the study", "Fix hypotheses, design, baselines, ablations, statistical tests and ethics approvals up front."],
      ["Execute reproducibly", "Fix random seeds, log configurations, share code and data where allowed and run sensitivity analyses."],
      ["Write for a venue", "Target a specific journal or conference, follow its scope and template and match reviewers' criteria."],
      ["Peer review and revision", "Prepare a rebuttal, answer each reviewer point by point and plan follow-up work."],
    ],
    dos: ["Document the protocol before running experiments.", "Report effect sizes and confidence intervals.", "Include ablation and failure analyses.", "Share artefacts for reproducibility."],
    donts: ["Do not claim more than the evidence supports.", "Do not tune on the test set or p-hack.", "Do not submit to several venues at once if they forbid it.", "Do not leave out negative results that affect your claim."],
    start: ["Define inclusion criteria and search OpenAlex, Scopus, IEEE Xplore and arXiv.", "Build a citation graph to find landmark and recent work.", "Write a related-work matrix and the exact difference of your idea.", "Run a pilot study to test feasibility.", "Draft the problem statement and contribution list, then ask for critique."],
    rules: ["Follow authorship and integrity standards such as COPE and ICMJE.", "Get ethics board clearance for human or sensitive data.", "Respect dataset licences and data protection law.", "Declare AI assistance and funding as the venue requires."],
  },
};

const SECTIONS = [
  ["what", "What is a research paper?"],
  ["steps", "Steps involved"],
  ["start", "How to start"],
  ["opportunities", "Research opportunities"],
  ["guides", "Guides for students"],
  ["dos", "Do's"],
  ["donts", "Don'ts"],
  ["rules", "Rules to follow"],
];

const OPPORTUNITIES = [
  ["Research assistantships and internships", "Work with a university, research institute, or lab to support experiments, literature reviews, data collection, or analysis. Check eligibility and whether the role is paid."],
  ["Conferences and publications", "Present a poster or talk, or submit a paper to a reputable conference or journal. Ask a supervisor to help assess the venue and its review process before submitting."],
  ["Scholarships, fellowships, and grants", "Look for funding for student projects, postgraduate study, doctoral work, or specific research topics. Confirm deadlines, eligibility, and funding terms on the official provider's site."],
  ["Industry research and development", "Apply research skills in roles such as research intern, data analyst, laboratory assistant, or R&D engineer across technology, health, engineering, business, and other sectors."],
  ["Further study and academic careers", "A research project can help you explore master's or PhD study and, later, postdoctoral or teaching roles. These paths usually require further qualifications and sustained research experience."],
  ["Collaboration and public impact", "Join interdisciplinary projects, contribute to open-source research tools or datasets, or work with public agencies, nonprofits, and communities to apply research findings."],
];

function AskAI({ topic, level }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // A new level means a new explanation is needed
  useEffect(() => { setText(""); setError(""); }, [level]);

  async function run() {
    setLoading(true);
    setError("");
    try {
      const { explanation } = await api.explain({ topic, level });
      setText(explanation);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-explain">
      <button className="btn btn-ghost btn-sm" onClick={run} disabled={loading}>
        {loading ? "Explaining..." : "Explain this more with AI"}
      </button>
      {error && <p className="alert" role="alert">{error}</p>}
      {text && <div className="ai-box"><ReactMarkdown>{text}</ReactMarkdown></div>}
    </div>
  );
}

export default function Learn() {
  const { setContext } = useChatContext();
  const [level, setLevel] = useState(() => localStorage.getItem("rn_level") || "");

  useEffect(() => {
    if (level) localStorage.setItem("rn_level", level);
    setContext(level ? `The student chose the ${level} level on the Learn page. Explain at that level.` : "");
    return () => setContext("");
  }, [level, setContext]);

  if (!level) {
    return (
      <section className="section">
        <div className="container narrow">
          <h1>Learn how research works</h1>
          <p className="lead">First, choose your level. Everything on this page is then explained to suit you. You can change it any time.</p>
          <div className="level-grid">
            {LEVELS.map(([key, name, desc]) => (
              <button key={key} className="card card-btn" onClick={() => setLevel(key)}>
                <h3>{name}</h3>
                <p>{desc}</p>
              </button>
            ))}
          </div>
          <GuideContacts />
        </div>
      </section>
    );
  }

  const c = CONTENT[level];
  return (
    <section className="section">
      <div className="container learn-layout">
        <aside className="side">
          <p className="side-title">Your level</p>
          <div className="seg" role="radiogroup" aria-label="Your level">
            {LEVELS.map(([key, name]) => (
              <button key={key} role="radio" aria-checked={level === key} className={level === key ? "on" : ""} onClick={() => setLevel(key)}>
                {name}
              </button>
            ))}
          </div>
          <p className="side-title">On this page</p>
          <ul className="toc">
            {SECTIONS.map(([id, label]) => (
              <li key={id}><a href={`#${id}`}>{label}</a></li>
            ))}
          </ul>
        </aside>

        <div className="learn-main">
          <h1>Learn how research works</h1>

          <section id="what" className="block">
            <h2>What is a research paper?</h2>
            <p>{c.what}</p>
            <AskAI topic="What is a research paper" level={level} />
          </section>

          <section id="steps" className="block">
            <h2>Steps involved</h2>
            <ol className="timeline">
              {c.steps.map(([t, d]) => (
                <li key={t}><strong>{t}</strong><p>{d}</p></li>
              ))}
            </ol>
            <AskAI topic="The steps involved in doing research" level={level} />
          </section>

          <section id="start" className="block">
            <h2>How to start, and the right way to begin</h2>
            <ol>{c.start.map((s) => <li key={s}>{s}</li>)}</ol>
            <AskAI topic="How to start a research project the right way" level={level} />
          </section>

          <section id="opportunities" className="block">
            <h2>Research opportunities</h2>
            <p>Research can lead to different study, career, and community paths. These are common options; what is available depends on your field, experience, location, and eligibility.</p>
            <div className="opportunity-grid">
              {OPPORTUNITIES.map(([title, description]) => (
                <article className="card" key={title}>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
            <h3>How to find opportunities</h3>
            <ul>
              <li>Ask your supervisor, department, campus research office, or professional association.</li>
              <li>Check official university, institute, employer, and funder websites for current openings and deadlines.</li>
              <li>Prepare a short CV and a clear summary of your interests, skills, and project experience.</li>
              <li>Review the requirements carefully and ask a mentor to help evaluate unfamiliar programs or publication venues.</li>
            </ul>
            <AskAI topic="What research opportunities are available to students and early-career researchers?" level={level} />
          </section>

          <div className="two-col">
            <section id="dos" className="block good">
              <h2>Do's</h2>
              <ul>{c.dos.map((s) => <li key={s}>{s}</li>)}</ul>
            </section>
            <section id="donts" className="block bad">
              <h2>Don'ts</h2>
              <ul>{c.donts.map((s) => <li key={s}>{s}</li>)}</ul>
            </section>
          </div>

          <section id="rules" className="block">
            <h2>Rules to follow</h2>
            <ul>{c.rules.map((s) => <li key={s}>{s}</li>)}</ul>
            <AskAI topic="Rules and ethics of academic research" level={level} />
          </section>

          <GuideContacts />
        </div>
      </div>
    </section>
  );
}
