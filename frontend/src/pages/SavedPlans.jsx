import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, downloadBlob } from "../api.js";
import { useChatContext } from "../chatContext.jsx";
import PlanView from "../components/PlanView.jsx";

export default function SavedPlans() {
  const { setContext } = useChatContext();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    setContext("The student is looking at their saved research plans.");
    return () => setContext("");
  }, [setContext]);

  useEffect(() => {
    api.listPlans().then((r) => setItems(r.plans)).catch((e) => { setError(e.message); setItems([]); });
  }, []);

  async function remove(id) {
    if (!window.confirm("Delete this plan? This cannot be undone.")) return;
    try {
      await api.deletePlan(id);
      setItems((list) => list.filter((p) => p.id !== id));
    } catch (e) {
      setError(e.message);
    }
  }

  async function pdf(rec) {
    try {
      const blob = await api.planPdf(rec);
      downloadBlob(blob, `${(rec.title || "research-plan").replace(/[^a-z0-9]+/gi, "-").slice(0, 50)}.pdf`);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section className="section">
      <div className="container narrow">
        <h1>Saved plans</h1>
        {error && <p className="alert" role="alert">{error}</p>}
        {items === null && <p>Loading your plans...</p>}
        {items && items.length === 0 && !error && (
          <div className="empty">
            <p>You have no saved plans yet.</p>
            <Link className="btn" to="/my-plan">Create your first plan</Link>
          </div>
        )}
        <ul className="saved-list">
          {items?.map((p) => (
            <li key={p.id} className="card">
              <div className="saved-head">
                <div>
                  <h3>{p.plan?.refined_title || p.title}</h3>
                  <p className="muted">
                    {p.domain} - {p.level} - {p.duration_weeks} weeks - saved {new Date(p.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="row">
                  <button className="btn btn-sm" onClick={() => setOpenId(openId === p.id ? null : p.id)}>{openId === p.id ? "Hide" : "View"}</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => pdf(p)}>PDF</button>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(p.id)}>Delete</button>
                </div>
              </div>
              {openId === p.id && <PlanView record={p} />}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
