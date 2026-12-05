import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useChatContext } from "../chatContext.jsx";

const SITES = [
  { name: "Google Scholar", url: "https://scholar.google.com", text: "Search papers, theses, books and citations across almost every subject." },
  { name: "OpenAlex", url: "https://openalex.org", text: "A free, open catalogue of scholarly papers, authors and journals." },
  { name: "arXiv", url: "https://arxiv.org", text: "Free preprints in computer science, mathematics, physics and more." },
  { name: "Semantic Scholar", url: "https://www.semanticscholar.org", text: "AI-assisted paper search with short summaries and citation links." },
  { name: "CORE", url: "https://core.ac.uk", text: "The world's largest collection of open access research papers." },
  { name: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov", text: "Biomedical and life science papers from the US National Library of Medicine." },
  { name: "IEEE Xplore", url: "https://ieeexplore.ieee.org", text: "Engineering, electronics and computer science papers and standards." },
  { name: "DOAJ", url: "https://doaj.org", text: "A directory of free, peer-reviewed open access journals." },
];

export default function Library() {
  const { setContext } = useChatContext();
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setContext("The student is browsing websites to find research papers.");
    return () => setContext("");
  }, [setContext]);

  async function search(e) {
    e.preventDefault();
    if (q.trim().length < 3) return setError("Type at least 3 characters.");
    setLoading(true);
    setError("");
    setComparison(null);
    setSelectedIds([]);
    try {
      const { papers } = await api.searchPapers(q.trim());
      setResults(papers);
    } catch (err) {
      setError(err.message);
      setResults(null);
    } finally {
      setLoading(false);
    }
  }

  function togglePaper(id) {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 6) {
        setError("You can compare up to 6 papers at a time.");
        return current;
      }
      setError("");
      return [...current, id];
    });
    setComparison(null);
  }

  async function compareSelected() {
    const papers = (results || []).filter((paper) => selectedIds.includes(paper.id || paper.url || paper.title));
    setComparing(true);
    setError("");
    setComparison(null);
    try {
      const { comparison: result } = await api.comparePapers({ papers });
      setComparison(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setComparing(false);
    }
  }

  return (
    <section className="section">
      <div className="container">
        <h1>Library</h1>
        <p className="lead">Open one of these websites to find research papers. Each link opens in a new tab.</p>

        <div className="grid3">
          {SITES.map((s) => (
            <a key={s.name} className="card card-link site" href={s.url} target="_blank" rel="noopener noreferrer">
              <h3>{s.name}</h3>
              <p>{s.text}</p>
              <span className="host">{new URL(s.url).hostname.replace("www.", "")}</span>
            </a>
          ))}
        </div>

        <div className="block search-block">
          <h2>Search papers and explore research gaps</h2>
          <p className="muted">Search real papers from OpenAlex, then use the Research Gap Assistant to compare selected abstracts.</p>
          <form className="search" onSubmit={search}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. transfer learning for image classification" aria-label="Search papers" />
            <button className="btn" disabled={loading}>{loading ? "Searching..." : "Search"}</button>
          </form>
          {error && <p className="alert" role="alert">{error}</p>}
          {results && results.length === 0 && <p>No papers found. Try different words.</p>}
          {results && results.length > 0 && (
            <>
              <h3>Research Gap Assistant</h3>
              <p className="muted">Select 2–6 papers to compare available abstracts, repeated limitations, and under-explored combinations.</p>
              <ul className="papers big">
                {results.map((p, i) => {
                  const id = p.id || p.url || p.title;
                  return (
                    <li key={id}>
                      <label className="paper-select">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(id)}
                          onChange={() => togglePaper(id)}
                          aria-label={`Select ${p.title} for comparison`}
                          disabled={!selectedIds.includes(id) && selectedIds.length >= 6}
                        />
                        <span>
                          <a href={p.open_access_url || p.url} target="_blank" rel="noopener noreferrer">{p.title}</a>
                          <span className="muted paper-details">
                            {p.year} {p.authors?.length ? `- ${p.authors.join(", ")}` : ""} - {p.citations} citations
                            {p.open_access_url ? " - free to read" : ""}
                            {p.abstract ? " - abstract available" : " - no abstract available"}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <div className="row compare-controls">
                <button className="btn" onClick={compareSelected} disabled={comparing || selectedIds.length < 2}>
                  {comparing ? "Comparing papers..." : `Run Research Gap Assistant (${selectedIds.length})`}
                </button>
                <span className="muted">Choose at least 2 and no more than 6.</span>
              </div>
            </>
          )}
          {comparing && <div className="empty compare-status" role="status"><p>Reviewing available abstracts for recurring limitations and possible gaps...</p></div>}
          {comparison && (
            <section className="comparison-results" aria-live="polite">
              <div className="gap-caution" role="note">
                <strong>AI can suggest possible research gaps, but it cannot establish novelty.</strong>
                <p>Suggestions are based only on the selected records and available abstracts. Before claiming novelty, you and your supervisor should read the original full papers and search the wider literature to verify the limitations and potential gap.</p>
              </div>
              <h3>Repeated limitations</h3>
              {comparison.repeated_limitations.length ? (
                <ul>{comparison.repeated_limitations.map((item, index) => (
                  <li key={index}><strong>{item.pattern}</strong><p>{item.evidence}</p><p className="muted">Evidence in: {item.evidence_papers.join("; ")}</p></li>
                ))}</ul>
              ) : <p>No repeated limitation was supported by the selected abstracts. Check the full papers for details.</p>}

              <h3>Under-explored combinations in this selection</h3>
              {comparison.underexplored_combinations.length ? (
                <ul>{comparison.underexplored_combinations.map((item, index) => (
                  <li key={index}><strong>{item.combination}</strong><p>{item.why_it_looks_less_represented}</p><p className="muted">Compared papers: {item.evidence_papers.join("; ")}</p></li>
                ))}</ul>
              ) : <p>No clear under-represented combination was identified in this small selection.</p>}

              <h3>Possible research gaps to verify</h3>
              {comparison.possible_gaps.length ? (
                <ul>{comparison.possible_gaps.map((item, index) => (
                  <li key={index}>
                    <strong>{item.gap}</strong><p>{item.rationale}</p>
                    {item.verify.length > 0 && <><span>Check before drawing a conclusion:</span><ul>{item.verify.map((question, questionIndex) => <li key={questionIndex}>{question}</li>)}</ul></>}
                  </li>
                ))}</ul>
              ) : <p>No specific gap hypothesis was supported by the selected records.</p>}
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
