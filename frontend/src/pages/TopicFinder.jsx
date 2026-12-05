import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useChatContext } from "../chatContext.jsx";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

export default function TopicFinder() {
  const navigate = useNavigate();
  const { setContext } = useChatContext();
  const [form, setForm] = useState({ branch: "", interest: "", level: "Beginner" });
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const details = [form.branch && `Branch: ${form.branch}`, form.interest && `Interest: ${form.interest}`, `Skill level: ${form.level}`]
      .filter(Boolean)
      .join(". ");
    setContext(details ? `The student is using Topic Finder. ${details}` : "");
    return () => setContext("");
  }, [form, setContext]);

  function update(key) {
    return (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  }

  async function findTopics(event) {
    event.preventDefault();
    setError("");
    setTopics([]);
    setLoading(true);
    try {
      const result = await api.suggestTopics(form);
      setTopics(result.topics);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function useTopic(topic) {
    navigate("/my-plan", { state: { topic: topic.title, branch: form.branch } });
  }

  return (
    <section className="section">
      <div className="container narrow">
        <h1>Topic Finder</h1>
        <p className="lead">Tell us your field, what interests you, and your skill level. Get focused research ideas with keywords and prerequisite skills.</p>

        <form className="form topic-finder-form" onSubmit={findTopics}>
          <label className="field">
            <span>Your branch or field</span>
            <input value={form.branch} onChange={update("branch")} maxLength={120} placeholder="e.g. Computer science, biology, civil engineering" required />
          </label>
          <label className="field">
            <span>What are you interested in?</span>
            <textarea value={form.interest} onChange={update("interest")} rows={3} maxLength={500} placeholder="e.g. using machine learning to improve early disease detection" required />
          </label>
          <label className="field">
            <span>Your skill level</span>
            <select value={form.level} onChange={update("level")}>
              {LEVELS.map((level) => <option key={level}>{level}</option>)}
            </select>
          </label>
          <button className="btn btn-lg" type="submit" disabled={loading}>
            {loading ? "Finding topic ideas..." : "Find research topics"}
          </button>
        </form>

        {error && <p className="alert" role="alert">{error}</p>}
        {loading && <div className="empty topic-status" role="status"><p>Creating topic ideas matched to your interests and level...</p></div>}
        {topics.length > 0 && (
          <section className="topic-results" aria-live="polite">
            <h2>Topic ideas for you</h2>
            <div className="topic-grid">
              {topics.map((topic, index) => (
                <article className="card topic-card" key={`${topic.title}-${index}`}>
                  <h3>{topic.title}</h3>
                  <p>{topic.focus}</p>
                  <h4>Search keywords</h4>
                  <div className="tags">{topic.keywords.map((keyword) => <span className="tag" key={keyword}>{keyword}</span>)}</div>
                  <h4>Prerequisite skills</h4>
                  <ul>{topic.prerequisite_skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
                  <button className="btn btn-ghost" onClick={() => useTopic(topic)}>Use this topic in My Plan</button>
                </article>
              ))}
            </div>
            <p className="muted topic-note">These are starting ideas, not a guarantee of novelty or approval. Discuss your choice with a supervisor and check available data, ethics, and project requirements.</p>
          </section>
        )}
      </div>
    </section>
  );
}
