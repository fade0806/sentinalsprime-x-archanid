import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { attemptChallenge, getChallenge, getChallenges, getScoreboard, getSeries, type Challenge, type ChallengeDetail, type Series, type Standing } from "./ctfd";
import "./styles.css";

function Challenges() {
  const [rows, setRows] = useState<Challenge[]>([]);
  const [open, setOpen] = useState<ChallengeDetail | null>(null);
  const [flag, setFlag] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getChallenges().then(setRows).catch((err: Error) => setError(err.message));
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, Challenge[]>();
    rows.forEach((row) => {
      const key = row.category || "Uncategorized";
      map.set(key, [...(map.get(key) || []), row]);
    });
    return [...map.entries()];
  }, [rows]);

  async function openChallenge(id: number) {
    setNote("");
    setFlag("");
    setOpen(await getChallenge(id));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!open) return;
    const result = await attemptChallenge(open.id, flag);
    setNote(result.message);
    if (result.status === "correct") {
      setRows((current) => current.map((row) => (row.id === open.id ? { ...row, solved_by_me: true } : row)));
      setOpen({ ...open, solved_by_me: true });
    }
  }

  if (error) return <p className="ax-note">{error}</p>;

  return (
    <>
      {groups.map(([category, items]) => (
        <section key={category}>
          <h2 className="ax-cat">{category}</h2>
          <div className="ax-grid">
            {items.map((item) => (
              <button key={item.id} type="button" className={item.solved_by_me ? "ax-card solved" : "ax-card"} onClick={() => openChallenge(item.id)}>
                <strong>{item.name}</strong>
                <b>{item.value}</b>
                <em>{item.solves || 0} solves</em>
              </button>
            ))}
          </div>
        </section>
      ))}
      {open ? (
        <div className="ax-modal" onClick={() => setOpen(null)}>
          <div className="ax-dialog" role="dialog" onClick={(event) => event.stopPropagation()}>
            <header>
              <div>
                <p className="ax-kicker">{open.category}</p>
                <h2>{open.name}</h2>
                <b style={{ color: "#dc2626" }}>{open.value}</b>
              </div>
              <button type="button" className="ax-close" onClick={() => setOpen(null)} aria-label="Close">×</button>
            </header>
            <div className="ax-body">
              <div dangerouslySetInnerHTML={{ __html: open.description || "" }} />
              {open.connection_info ? <p>{open.connection_info}</p> : null}
              {(open.files || []).map((file) => <p key={file}><a href={file}>{file.split("/").pop()}</a></p>)}
            </div>
            <form onSubmit={submit}>
              <label className="ax-kicker" htmlFor="ax-flag">Flag</label>
              <input id="ax-flag" value={flag} onChange={(event) => setFlag(event.target.value)} autoComplete="off" />
              <button className="ax-submit" type="submit" style={{ marginTop: 16 }}>Submit</button>
              {note ? <p className="ax-note">{note}</p> : null}
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Chart({ series }: { series: Series[] }) {
  const width = 760;
  const height = 260;
  const scores = series.flatMap((item) => item.points.map((point) => point.score));
  const max = Math.max(1, ...scores);
  const colors = ["#f5c542", "#d7dde6", "#cd7f32", "#dc2626", "#94a3b8"];
  return (
    <div className="ax-chart">
      <svg viewBox={`0 0 ${width} ${height}`}>
        {series.map((item, index) => {
          const line = item.points.map((point, i) => {
            const x = item.points.length < 2 ? 20 : 20 + (i / (item.points.length - 1)) * (width - 40);
            const y = height - 20 - (point.score / max) * (height - 40);
            return `${x},${y}`;
          }).join(" ");
          return <polyline key={item.name} fill="none" stroke={colors[index % colors.length]} strokeWidth="2" points={line} />;
        })}
      </svg>
    </div>
  );
}

function Scoreboard() {
  const [rows, setRows] = useState<Standing[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [chart, setChart] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getScoreboard().then(setRows).catch((err: Error) => setError(err.message));
    getSeries().then(setSeries).catch(() => setSeries([]));
  }, []);

  const top = rows.slice(0, 3);
  if (error) return <p className="ax-note">{error}</p>;

  return (
    <>
      {top.length ? (
        <div className="ax-podium">
          {top.map((row) => (
            <article key={row.account_id} className={`p${row.pos}`}>
              <img src={`/themes/sentinalsprime-x-archanid/static/img/${row.pos}.webp`} alt="" />
              <h2>{row.name}</h2>
              <p>{row.score} pts</p>
            </article>
          ))}
        </div>
      ) : null}
      <div className="ax-row">
        <p className="ax-kicker">Top scores over time</p>
        <button type="button" className="ax-toggle" onClick={() => setChart((value) => !value)}>{chart ? "Hide chart" : "Show chart"}</button>
      </div>
      {chart ? <Chart series={series} /> : null}
      <table className="ax-table">
        <thead><tr><th>Place</th><th>Team</th><th>Score</th></tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.account_id}><td>{row.pos}</td><td>{row.name}</td><td>{row.score}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function App({ page }: { page: string }) {
  return (
    <section className="ax-react">
      <p className="ax-kicker"><span />{page === "scoreboard" ? "Live board" : "Every category"}<span /></p>
      <h1>{page === "scoreboard" ? "Scoreboard" : "Challenges"}</h1>
      {page === "scoreboard" ? <Scoreboard /> : <Challenges />}
    </section>
  );
}

const mount = document.getElementById("ax-root");
if (mount) createRoot(mount).render(<App page={mount.dataset.page || "challenges"} />);
