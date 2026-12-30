import React, { useState } from "react";
export default function Account({ me, setMe, api, run, open, t, busy }) {
  const [mode, change] = useState("login");
  return (
    <section className="panel">
      <h2>{t("Your account", "আপনার অ্যাকাউন্ট")}</h2>
      {me ? (
        <>
          <p>
            {me.email} · {me.role}
          </p>
          <History key={me.email} {...{ api, t, run, busy }} />
          <button
            className="primary"
            onClick={() =>
              run(async () => {
                await api("logout", "POST", {});
                setMe(null);
                localStorage.removeItem("last");
                open("home");
              })
            }
          >
            {t("Sign out", "বের হন")}
          </button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            run(async () => {
              const user = await api("auth", "POST", { mode, ...data });
              setMe(user);
              open(user.role === "Customer" ? "home" : "admin");
            });
          }}
        >
          <select value={mode} onChange={(e) => change(e.target.value)}>
            <option value="login">{t("Sign in", "প্রবেশ")}</option>
            <option value="register">{t("Create account", "নিবন্ধন")}</option>
            <option value="owner">
              {t("First owner setup", "প্রথম মালিক নিবন্ধন")}
            </option>
          </select>
          <label>
            {t("Email", "ইমেইল")}
            <input name="email" type="email" required />
          </label>
          <label>
            {t("Password", "পাসওয়ার্ড")}
            <input
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              placeholder="12+"
              required
            />
          </label>
          {mode === "owner" && (
            <label>
              Bootstrap key
              <input name="bootstrap" type="password" required />
            </label>
          )}
          <button disabled={busy} className="primary">
            {t("Continue", "এগিয়ে যান")}
          </button>
        </form>
      )}
    </section>
  );
}

function History({ api, t, run, busy }) {
  const [data, set] = useState(null),
    [error, fail] = useState("");
  React.useEffect(() => {
    let live = true;
    api("history")
      .then((d) => live && set(d))
      .catch((e) => live && fail(e.message));
    return () => {
      live = false;
    };
  }, []);
  if (!data) return <p>{error || t("Loading…", "লোড হচ্ছে…")}</p>;
  return (
    <>
      <h3>{t("Order history", "অর্ডারের ইতিহাস")}</h3>
      {!data.history.length && (
        <p>{t("No orders yet", "এখনও কোনো অর্ডার নেই")}</p>
      )}
      {data.history.map((o) => (
        <details key={o._id}>
          <summary>
            {new Date(o.at).toLocaleDateString()} · {o.status} · ৳{o.total}
          </summary>
          <p style={{ overflowWrap: "anywhere" }}>{o._id}</p>
          {o.lines.map((l, i) => (
            <p key={i}>
              {l.name || l.id} × {l.n} · ৳{l.price}
            </p>
          ))}
        </details>
      ))}
      <h3>{t("Help and returns", "সহায়তা ও ফেরত")}</h3>
      <p>
        {t(
          "Use sample information only. Do not share medical details.",
          "শুধু নমুনা তথ্য দিন। চিকিৎসার তথ্য দেবেন না।",
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            body = Object.fromEntries(new FormData(f));
          run(async () => {
            await api("contact", "POST", body);
            f.reset();
            set(await api("history"));
          });
        }}
      >
        <select name="topic" aria-label={t("Topic", "বিষয়")}>
          <option value="support">{t("Support", "সহায়তা")}</option>
          <option value="return">{t("Return request", "ফেরতের অনুরোধ")}</option>
          <option value="review">
            {t("Ask a pharmacist", "ফার্মাসিস্টকে জিজ্ঞাসা করুন")}
          </option>
        </select>
        <label>
          {t("Message", "বার্তা")}
          <input name="body" required maxLength={120} />
        </label>
        <button className="primary" disabled={busy}>
          {t("Send request", "অনুরোধ পাঠান")}
        </button>
      </form>
      {data.messages.map((m) => (
        <blockquote key={m._id} style={{ overflowWrap: "anywhere" }}>
          {m.body}
          <p>{m.reply || t("Awaiting reply", "উত্তরের অপেক্ষায়")}</p>
        </blockquote>
      ))}
    </>
  );
}
