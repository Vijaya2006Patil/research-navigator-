import { Link } from "react-router-dom";

const PAGES = [
  { to: "/learn", name: "Learn", text: "Understand what a research paper is, the steps involved, the do's and don'ts, how to start and the rules to follow. Pick your level and the explanation adapts." },
  { to: "/topic-finder", name: "Topic Finder", text: "Enter your branch, interest and skill level to get focused research ideas, keywords and prerequisite skills." },
  { to: "/my-plan", name: "My Plan", text: "Choose your domain, enter your title and problem, and get a roadmap made for you. Download it as a PDF when you are done." },
  { to: "/library", name: "Library", text: "Open trusted websites for finding research papers, such as Google Scholar and arXiv, and search real papers from OpenAlex." },
  { to: "/saved-plans", name: "Saved Plans", text: "Every plan you save is stored here, so you can read it again, download it or delete it." },
];

const PREVIEW = [
  ["Weeks 1-2", "Read and choose your question"],
  ["Weeks 3-5", "Collect data and set up the method"],
  ["Weeks 6-9", "Run experiments and analyse results"],
  ["Weeks 10-12", "Write, revise and submit"],
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1>Start your first research paper with a clear plan.</h1>
            <p className="lead">
              Research Navigator explains how research works, builds a step-by-step roadmap for your own topic,
              and points you to real papers. An AI assistant on every page answers your questions.
            </p>
            <div className="row">
              <Link to="/my-plan" className="btn btn-lg">Build my plan</Link>
              <Link to="/learn" className="btn btn-ghost btn-lg">Learn the basics first</Link>
            </div>
          </div>
          <aside className="preview" aria-label="Example roadmap">
            <p className="preview-title">Example roadmap, 12 weeks</p>
            <ol className="timeline compact">
              {PREVIEW.map(([when, what]) => (
                <li key={when}><span className="tag">{when}</span> {what}</li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2>What is on each page</h2>
          <div className="grid2">
            {PAGES.map((p) => (
              <Link key={p.to} to={p.to} className="card card-link">
                <h3>{p.name}</h3>
                <p>{p.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <h2>How to use it</h2>
          <ol className="steps">
            <li><strong>Learn.</strong> Read the Learn page at your level.</li>
            <li><strong>Find a topic.</strong> Get research ideas matched to your branch, interests and skill level.</li>
            <li><strong>Plan.</strong> Fill in My Plan and generate your roadmap.</li>
            <li><strong>Read.</strong> Use the Library to find papers on your topic.</li>
            <li><strong>Save.</strong> Save the plan, download the PDF and start working.</li>
          </ol>
        </div>
      </section>
    </>
  );
}
