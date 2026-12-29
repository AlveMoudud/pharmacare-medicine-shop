import React, { useState } from "react";
import {
  Banknote,
  ClipboardList,
  Boxes,
  TriangleAlert,
  RefreshCw,
  LockKeyhole,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
const dhaka = (at) =>
  new Date(new Date(at).getTime() + 21600000).toISOString().slice(0, 10);
export default function Manager({
  orders,
  products,
  t,
  name,
  cash,
  stages,
  refresh,
  run,
  busy,
  token,
  list,
  access,
  api,
}) {
  const [stage, filter] = useState("all");
  const [period, select] = useState(7);
  const [query, search] = useState("");
  if (!orders)
    return (
      <form
        className="panel auth"
        onSubmit={(e) => {
          e.preventDefault();
          run(refresh);
        }}
      >
        <ShieldCheck />
        <h2>{t("Pharmacy workspace", "ফার্মেসি ব্যবস্থাপনা")}</h2>
        <p>
          {t(
            "Use the access key from your local demo session.",
            "স্থানীয় ডেমো সেশনের কী ব্যবহার করুন।",
          )}
        </p>
        <label>
          <LockKeyhole />
          <input
            aria-label={t("Access key", "প্রবেশ কী")}
            type="password"
            required
            value={access}
            placeholder={t("Manager access key", "ম্যানেজার কী")}
            onChange={(e) => token(e.target.value)}
          />
        </label>
        <button disabled={busy} className="primary">
          {t("Open dashboard", "ড্যাশবোর্ড খুলুন")}
          <ArrowRight />
        </button>
      </form>
    );
  const paid = orders.filter((o) => o.status === "Delivered");
  const low = products
    .filter((p) => p.stock <= 25)
    .sort((a, b) => a.stock - b.stock);
  const metrics = [
    [
      Banknote,
      t("Delivered sales", "সম্পন্ন বিক্রয়"),
      cash(paid.reduce((a, o) => a + o.total, 0)),
    ],
    [
      ClipboardList,
      t("Open orders", "চলতি অর্ডার"),
      orders.length - paid.length,
    ],
    [
      Boxes,
      t("Units available", "মজুত"),
      products.reduce((a, p) => a + p.stock, 0),
    ],
    [TriangleAlert, t("Low stock ≤ 25", "কম মজুত ≤ ২৫"), low.length],
  ];
  const days = Array.from({ length: period }, (_, i) => {
    const day = dhaka(Date.now() - (period - 1 - i) * 86400000);
    return { day, n: orders.filter((o) => dhaka(o.at) === day).length };
  });
  const rows = orders.filter(
    (o) =>
      (stage === "all" || stage === o.status) &&
      [o._id, ...o.lines.map((i) => i.name)]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <section className="workspace">
      <div className="row heading">
        <div>
          <small>PHARMACARE / {dhaka(Date.now())}</small>
          <h2>{t("Business overview", "ব্যবসার সারসংক্ষেপ")}</h2>
        </div>
        <button disabled={busy} onClick={() => run(refresh)}>
          <RefreshCw />
          {t("Refresh", "হালনাগাদ")}
        </button>
        <button
          onClick={() => {
            token("");
            list(null);
          }}
        >
          <LockKeyhole />
          {t("Lock", "লক")}
        </button>
      </div>
      <div className="stats">
        {metrics.map(([Icon, k, v]) => (
          <article key={k}>
            <div className="row">
              {k}
              <Icon />
            </div>
            <h2>{v}</h2>
          </article>
        ))}
      </div>
      <div className="panels">
        <article>
          <div className="row">
            <h3>{t("Order volume", "অর্ডার সংখ্যা")}</h3>
            <select
              aria-label="Period"
              value={period}
              onChange={(e) => select(Number(e.target.value))}
            >
              {[7, 14].map((n) => (
                <option value={n} key={n}>
                  {n} {t("days", "দিন")}
                </option>
              ))}
            </select>
          </div>
          <div className="chart">
            {days.map((d) => (
              <div key={d.day}>
                {d.n}
                <i
                  style={{
                    height:
                      4 + (d.n / Math.max(1, ...days.map((d) => d.n))) * 110,
                  }}
                />
                {d.day.slice(5)}
              </div>
            ))}
          </div>
        </article>
        <article>
          <h3>{t("Replenishment watch", "মজুত সতর্কতা")}</h3>
          {low.map((p) => (
            <div className="row" key={p.id}>
              {name(p)}
              <mark>{p.stock}</mark>
            </div>
          ))}
        </article>
      </div>
      <div className="row heading">
        <h2>
          {t("Order queue", "অর্ডার তালিকা")} ({rows.length})
        </h2>
        <label>
          <input
            type="search"
            value={query}
            placeholder={t("Order number or item", "অর্ডার নম্বর বা পণ্য")}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          aria-label="Status"
          value={stage}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="all">{t("All stages", "সব অবস্থা")}</option>
          {Object.keys(stages).map((k) => (
            <option key={k} value={k}>
              {stages[k]}
            </option>
          ))}
        </select>
      </div>
      {!rows.length && (
        <p>{t("No matching orders.", "কোনো অর্ডার পাওয়া যায়নি।")}</p>
      )}
      {rows.map((o) => (
        <article className="row line" key={o._id}>
          <div>
            <small>
              #{o._id.slice(0, 8)} · {dhaka(o.at)} · {o.zone}
            </small>
            <p>
              {o.lines
                .map((i) => {
                  const p = products.find((p) => p.id === i.id);
                  return (p ? name(p) : i.name) + " × " + i.n;
                })
                .join(", ")}
            </p>
          </div>
          <b>{cash(o.total)}</b>
          <mark className="stage">{stages[o.status]}</mark>
          {o.status !== "Delivered" && (
            <button
              disabled={busy}
              className="primary"
              onClick={() =>
                run(async () => {
                  await api("admin/" + o._id, "PATCH", { status: o.status });
                  await refresh();
                })
              }
            >
              {t("Advance", "পরের ধাপ")} →
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
