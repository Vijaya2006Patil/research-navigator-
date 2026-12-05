// Shows a generated or saved research plan.
export default function PlanView({ record }) {
  const plan = record.plan || {};
  const papers = record.papers || [];
  return (
    <article className="plan">
      <h2>{plan.refined_title || record.title}</h2>
      <p className="muted">
        {[record.domain, record.level && `${record.level} level`, record.goal, record.duration_weeks && `${record.duration_weeks} weeks`]
          .filter(Boolean)
          .join("  |  ")}
      </p>
      {plan.summary && <p>{plan.summary}</p>}

      {plan.research_questions?.length > 0 && (
        <section>
          <h3>Research questions</h3>
          <ul>{plan.research_questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
        </section>
      )}

      {plan.keywords?.length > 0 && (
        <section>
          <h3>Search keywords</h3>
          <div className="tags">{plan.keywords.map((k, i) => <span key={i} className="tag">{k}</span>)}</div>
        </section>
      )}

      {plan.methodology && (
        <section>
          <h3>Methodology</h3>
          <p>{plan.methodology}</p>
        </section>
      )}

      <section>
        <h3>Your roadmap</h3>
        <ol className="timeline">
          {plan.phases?.map((ph, i) => (
            <li key={i}>
              <div className="phase-head">
                <strong>{ph.name}</strong>
                <span className="tag">{ph.duration}</span>
              </div>
              {ph.objectives?.length > 0 && (<><h4>Objectives</h4><ul>{ph.objectives.map((x, j) => <li key={j}>{x}</li>)}</ul></>)}
              {ph.tasks?.length > 0 && (<><h4>Tasks</h4><ul>{ph.tasks.map((x, j) => <li key={j}>{x}</li>)}</ul></>)}
              {ph.deliverables?.length > 0 && (<><h4>Deliverables</h4><ul>{ph.deliverables.map((x, j) => <li key={j}>{x}</li>)}</ul></>)}
            </li>
          ))}
        </ol>
      </section>

      {plan.tools?.length > 0 && (
        <section>
          <h3>Tools and resources</h3>
          <ul>{plan.tools.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </section>
      )}

      {plan.risks?.length > 0 && (
        <section>
          <h3>Risks and how to handle them</h3>
          <ul>{plan.risks.map((r, i) => <li key={i}><strong>{r.risk}:</strong> {r.mitigation}</li>)}</ul>
        </section>
      )}

      {plan.tips?.length > 0 && (
        <section>
          <h3>Tips for you</h3>
          <ul>{plan.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </section>
      )}

      {papers.length > 0 && (
        <section>
          <h3>Papers to start reading</h3>
          <ul className="papers">
            {papers.map((p, i) => (
              <li key={i}>
                <a href={p.open_access_url || p.url} target="_blank" rel="noopener noreferrer">{p.title}</a>
                <span className="muted"> {p.year} {p.authors?.length ? `- ${p.authors.join(", ")}` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
