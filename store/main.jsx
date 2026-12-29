import Account from './Account.jsx';
import Manager from "./Manager.jsx";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  ShoppingBag,
  Heart,
  Package,
  ArrowRight,
  LayoutDashboard,
  Pill,
  Activity,
  Bandage,
  Droplets,
  Sparkles,
  Box,
  Grid2X2,
  Plus,
  Minus,
  X,
  Truck,
  House,
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/noto-sans-bengali";
import "./style.css";
const icons = [Pill, Bandage, Activity, Droplets, Sparkles, Box, Grid2X2];
const currency = (n) => "৳" + n.toLocaleString("en-IN");
function App() {
  const [config,configure]=state({}),[coupon,apply]=state(""),[me,setMe]=state(null),[preview,previewMode]=state(false);const [products, set] = state([]),
    [bn, lang] = state(localStorage.lang === "bn"),
    [view, go] = state("home"),
    [q, search] = state(""),
    [cat, filter] = state(6),
    [saved, save] = state(JSON.parse(localStorage.favs || "[]")),
    [cart, update] = state(JSON.parse(localStorage.bag || "{}")),
    [zone, area] = state("Dhaka"),
    [key, token] = state(""),
    [orders, list] = state(null),
    [order, track] = state(null),
    [error, warn] = state(""),
    [busy, wait] = state(false),
    [sort, by] = state(""),
    [selected, pick] = state(null);
  const t = (a, b) => (bn ? b : a),
    name = (p) => t(p.name, p.bn || p.name),
    cash = (n) => (bn ? "৳" + n.toLocaleString("bn-BD") : currency(n));
  const cats = bn
    ? [
        "ওষুধ",
        "প্রাথমিক চিকিৎসা",
        "যন্ত্রপাতি",
        "ব্যক্তিগত যত্ন",
        "স্বাস্থ্যবিধি",
        "দৈনন্দিন",
        "সব পণ্য",
      ]
    : [
        "Medicines",
        "First aid",
        "Devices",
        "Personal care",
        "Hygiene",
        "Daily living",
        "All products",
      ];
  const stages = {Cancelled:"Cancelled",Refunded:"Refunded",
    Placed: t("Placed", "গৃহীত"),
    Packed: t("Packed", "প্যাক করা হয়েছে"),
    Dispatched: t("Dispatched", "পথে আছে"),
    Delivered: t("Delivered", "পৌঁছেছে"),
  };
  async function api(url, method = "GET", data) {
    const r = await fetch("/api/" + url, {
      method,
      headers: {
        "Content-Type": "application/json",
        
      },
      body: JSON.stringify(data),
    });
    const j = await r.json();
    if (!r.ok) throw Error(j.error);
    return j;
  }
  async function run(fn) {
    if (busy) return;
    warn("");
    wait(true);
    try {
      await fn();
    } catch (e) {
      warn(bn ? "অনুরোধ ব্যর্থ। তথ্য ও মজুত যাচাই করুন।" : e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (view !== "track" || !order || order.status === "Delivered") return;
    const timer = setInterval(() => {
      if (!document.hidden && !busy)
        run(async () => track(await api("orders/" + order._id)));
    }, 15000);
    return () => clearInterval(timer);
  }, [view, order, busy]);
  async function load() {
    const result=await api("products");set(result.items);configure(result.settings||{});previewMode(result.demo);if(!result.demo)setMe(await api("me"))
  }
  useEffect(() => {
    run(load);
  }, []);
  useEffect(() => {
    localStorage.bag = JSON.stringify(cart);
    localStorage.favs = JSON.stringify(saved);
    localStorage.lang = document.documentElement.lang = bn ? "bn" : "en";
  }, [cart, saved, bn]);
  useEffect(() => {
    if (view !== "admin" || !orders) return;
    const timer = setInterval(() => {
      if (!document.hidden && !busy) run(refresh);
    }, 30000);
    return () => clearInterval(timer);
  }, [view, orders, busy]);
  function open(v) {
    if (v !== "admin") {
      token("");
      list(null);
    }
    go(v);
    warn("");
    pick(null);
    window.scrollTo(0, 0);
  }
  function latest() {
    run(async () => {
      open("track");
      track(null);
      if (localStorage.last) track(await api("orders/" + localStorage.last));
    });
  }
  function browse(i) {
    filter(i);
    search("");
    open("shop");
  }
  function add(p, n) {
    const c = { ...cart };
    const count = Math.max(0, Math.min(99, p.stock, (c[p.id] || 0) + n));
    if (count) c[p.id] = count;
    else delete c[p.id];
    update(c);
  }
  const lines = products.filter((p) => cart[p.id]),
    total = lines.reduce((v, p) => v + p.price * cart[p.id], 0),
    fee = zone === "Dhaka" ? config.city??60 : config.outside??120;
const discount=coupon&&coupon===config.coupon?Math.round(total*config.percent)/100:0,tax=Math.round((total-discount)*(config.tax||0))/100;
  const results = products
    .filter((p) =>
      view === "saved"
        ? saved.includes(p.id)
        : (cat === 6 || cat === p.group) &&
          [p.name, p.bn, p.type, p.brand]
            .join(" ")
            .toLowerCase()
            .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => Number(sort) * (a.price - b.price));
  function quantity(p) {
    return p.rx ? (
      <small>{t("Prescription required", "প্রেসক্রিপশন প্রয়োজন")}</small>
    ) : cart[p.id] ? (
      <span className="qty">
        <button aria-label={t("Decrease", "কমান")} onClick={() => add(p, -1)}>
          <Minus />
        </button>
        {cart[p.id]}
        <button
          disabled={cart[p.id] >= Math.min(99, p.stock)}
          aria-label={t("Increase", "বাড়ান")}
          onClick={() => add(p, 1)}
        >
          <Plus />
        </button>
      </span>
    ) : (
      <button className="add" disabled={!p.stock} onClick={() => add(p, 1)}>
        <Plus />
        {p.stock ? t("Add", "যোগ") : t("Sold out", "শেষ")}
      </button>
    );
  }
  function photo(p) {
    return (
      <div className="image">
        <div
          style={{
            backgroundPosition:
              (((p.id - 1) % 4) * 100) / 3 +
              "% " +
              (Math.floor((p.id - 1) / 4) * 100) / 3 +
              "%",
          }}
        />
      </div>
    );
  }
  function grid(items) {
    return (
      <div className="grid">
        {items.map((p) => (
          <article key={p.id}>
            <button
              className="fav"
              aria-label={t("Save", "সংরক্ষণ")}
              aria-pressed={saved.includes(p.id)}
              onClick={() =>
                save(
                  saved.includes(p.id)
                    ? saved.filter((id) => id !== p.id)
                    : [...saved, p.id],
                )
              }
            >
              <Heart fill={saved.includes(p.id) ? "#ed6d77" : "none"} />
            </button>
            <button
              className="detail"
              onClick={() => {
                pick(p);
                document.querySelector("dialog").showModal();
              }}
            >
              {photo(p)}
              <small>{p.brand}</small>
              <h3>{name(p)}</h3>
            </button>
            <div className="row">
              <b>{cash(p.price)}</b>
              {quantity(p)}
            </div>
          </article>
        ))}
      </div>
    );
  }
  useEffect(()=>{if(view==='admin'&&me&&me.role!=='Customer'&&!orders)refresh().catch(e=>warn(e.message))},[view,me?.role])
  async function refresh() {
    list(await api("admin"));
    await load();
  }
  return (
    <>
      <div className="top">
        <div className="wrap row">
          <span>
            <Truck />
            {t("Demo store · No real purchases", "নমুনা দোকান · বাস্তব ক্রয় নয়")}
          </span>
          <button
            onClick={() => {
              lang(!bn);
            }}
          >
            {bn ? "English" : "বাংলা"}
          </button>
          <button onClick={()=>open("account")}>{me?me.role:t("Sign in","প্রবেশ")}</button><button onClick={() => open(me?"admin":"account")}>
            <LayoutDashboard />
            {t("Manager", "ম্যানেজার")}
          </button>
        </div>
      </div>
      <header>
        <div className="wrap row">
          <button
            className="logo"
            onClick={() => {
              search("");
              filter(6);
              open("home");
            }}
          >
            <i>+</i>Pharma<em>Care</em>
          </button>
          <label>
            <Search />
            <input
              type="search"
              value={q}
              placeholder={t(
                "Search medicines, brands and essentials",
                "ওষুধ ও ব্র্যান্ড খুঁজুন",
              )}
              onChange={(e) => {
                search(e.target.value);
                filter(6);
                open("shop");
              }}
            />
          </label>
          <button
            className="secondary"
            aria-label={t("Saved", "পছন্দ")}
            onClick={() => open("saved")}
          >
            <Heart />
            {saved.length || ""}
          </button>
          <button
            className="secondary"
            aria-label={t("Track order", "অর্ডার দেখুন")}
            onClick={latest}
          >
            <Package />
          </button>
          <button className="primary" onClick={() => open("cart")}>
            <ShoppingBag />
            {t("Cart", "কার্ট")} · {lines.reduce((a, p) => a + cart[p.id], 0)}
          </button>
        </div>
      </header>
      <main className="wrap">
        {preview&&<p role="alert">{t("Catalog preview · Database setup pending. Accounts and checkout disabled.","ডেটাবেস চালু না হওয়া পর্যন্ত কেবল পণ্য দেখুন।")}</p>}{view==="account"&&<Account {...{me,setMe,api,run,open,t,busy}}/>}{error && <p role="alert">{error}</p>}
        {["home", "shop"].includes(view) && (
          <nav>
            {cats.map((c, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  className={i === cat ? "active" : ""}
                  onClick={() => browse(i)}
                >
                  <Icon />
                  {c}
                </button>
              );
            })}
          </nav>
        )}
        {view === "home" && (
          <>
            <section className="promos">
              <div className="hero">
                <small>PHARMACARE / 01</small>
                <h1>
                  {t("Your everyday", "প্রতিদিনের")}
                  <br />
                  <em>{t("health shop.", "স্বাস্থ্যসঙ্গী।")}</em>
                </h1>
                <button className="primary" onClick={() => browse(6)}>
                  {t("Explore products", "পণ্য দেখুন")} <ArrowRight />
                </button>
              </div>
              <div className="side">
                {[2, 1].map((g, i) => (
                  <button key={g} onClick={() => browse(g)}>
                    <div>
                      <small>
                        {i
                          ? t("BE PREPARED", "প্রস্তুতি")
                          : t("HOME HEALTH", "ঘরে যত্ন")}
                      </small>
                      <h2>{cats[g]}</h2>
                      <ArrowRight />
                    </div>
                    {products.length > 0 && photo(products[i ? 13 : 14])}
                  </button>
                ))}
              </div>
            </section>
            {[
              [t("Everyday essentials", "প্রয়োজনীয় পণ্য"), [0, 2, 4, 6, 8]],
              [t("Care at home", "ঘরে যত্ন"), [9, 10, 11, 12, 15]],
            ].map(([title, ids]) => (
              <section key={title}>
                <div className="row heading">
                  <h2>{title}</h2>
                  <button onClick={() => browse(6)}>
                    {t("View all", "সব দেখুন")}
                    <ArrowRight />
                  </button>
                </div>
                {grid(ids.map((i) => products[i]).filter(Boolean))}
              </section>
            ))}
          </>
        )}
        {["shop", "saved"].includes(view) && (
          <>
            <div className="row heading">
              <h2>
                {view === "saved" ? t("Saved items", "পছন্দ") : cats[cat]} (
                {results.length})
              </h2>
              <select value={sort} onChange={(e) => by(e.target.value)}>
                <option value="">{t("Featured", "নির্বাচিত")}</option>
                <option value="1">৳ ↑</option>
                <option value="-1">৳ ↓</option>
              </select>
            </div>
            {grid(results)}
            {!results.length && (
              <button className="primary" onClick={() => browse(6)}>
                {cats[6]}
              </button>
            )}
          </>
        )}
        {view === "cart" && (
          <section className="panel">
            <h2>{t("Review your bag", "কার্ট যাচাই করুন")}</h2>
            {lines.map((p) => (
              <div className="row line" key={p.id}>
                {name(p)}
                {quantity(p)}
                <b>{cash(cart[p.id] * p.price)}</b>
              </div>
            ))}
            {config.coupon&&<label>{config.coupon} · {config.percent}%<input placeholder="Coupon" value={coupon} onChange={e=>apply(e.target.value)}/></label>}{!!config.tax&&<p>Tax {cash(tax)}</p>}{lines.length ? (
              <>
                <div className="row line">
                  <select value={zone} onChange={(e) => area(e.target.value)}>
                    <option value="Dhaka">{t("Dhaka", "ঢাকা")}</option>
                    <option value="Outside Dhaka">
                      {t("Outside Dhaka", "ঢাকার বাইরে")}
                    </option>
                  </select>
                  {t("Shipping", "ডেলিভারি")} {cash(fee)}
                </div>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      if(!me){open("account");return}const signature = JSON.stringify({ cart, zone,coupon });
                      const pending = JSON.parse(
                        sessionStorage.pending || "null",
                      );
                      const requestId =
                        pending?.signature === signature
                          ? pending.id
                          : crypto.randomUUID();
                      sessionStorage.pending = JSON.stringify({
                        signature,
                        id: requestId,
                      });
                      const o = await api("orders", "POST", {
                        cart,
                        zone,
                        coupon,requestId,
                      });
                      sessionStorage.removeItem("pending");
                      localStorage.last = o._id;
                      track(o);
                      update({});
                      open("track");
                      await load();
                    })
                  }
                >
                  {t("Place demo order", "নমুনা অর্ডার দিন")} ·{" "}
                  {cash(total + fee-discount+tax)}
                </button>
              </>
            ) : (
              <button onClick={() => browse(6)}>
                {t("Browse products", "পণ্য দেখুন")}
              </button>
            )}
          </section>
        )}
        {view === "track" && (
          <section className="panel">
            <h2>{t("Latest order", "সর্বশেষ অর্ডার")}</h2>
            {order ? (
              <>
                <p>
                  #{order._id.slice(0, 8)} · {stages[order.status]} ·{" "}
                  {cash(order.total)}
                </p>
                <div className="journey">
                  {Object.entries(stages).map(([status, title], i) => (
                    <span
                      key={status}
                      className={
                        i <= Object.keys(stages).indexOf(order.status)
                          ? "done"
                          : ""
                      }
                    >
                      {title}
                    </span>
                  ))}
                </div>
                {order.lines.map((i) => (
                  <p key={i.id}>
                    {name(products.find((p) => p.id === i.id) || i)} × {i.n}
                  </p>
                ))}
                <button
                  onClick={() =>
                    run(async () => track(await api("orders/" + order._id)))
                  }
                >
                  {t("Refresh", "হালনাগাদ")}
                </button>
              </>
            ) : (
              t("No order on this device", "অর্ডার নেই")
            )}
          </section>
        )}
        {view==="admin"&&me?.role==="Customer"&&<p>Staff access required</p>}{view === "admin" && orders && (
          <Manager
            {...{
              orders,me,config,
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
              access: key,
              api,
            }}
          />
        )}
      </main>
      <dialog>
        <button
          aria-label={t("Close", "বন্ধ করুন")}
          onClick={() => document.querySelector("dialog").close()}
        >
          <X />
        </button>
        {selected && (
          <>
            {photo(selected)}
            <h2>{name(selected)}</h2>
            <p>
              {selected.brand} · {selected.type} · {selected.stock}{" "}
              {t("available", "মজুত")}
            </p>
            <div className="row">
              {cash(selected.price)}
              {quantity(selected)}
            </div>
          </>
        )}
      </dialog>
      <div className="dock">
        {[
          [
            House,
            "home",
            t("Home", "হোম"),
            () => {
              search("");
              filter(6);
              open("home");
            },
          ],
          [Grid2X2, "shop", t("Shop", "দোকান"), () => browse(6)],
          [Heart, "saved", t("Saved", "পছন্দ"), () => open("saved")],
          [Package, "track", t("Orders", "অর্ডার"), latest],
          [ShoppingBag, "cart", t("Cart", "কার্ট"), () => open("cart")],
        ].map(([Icon, id, label, click]) => (
          <button
            key={id}
            aria-current={view === id ? "page" : undefined}
            onClick={click}
          >
            <Icon />
            {label}
          </button>
        ))}
      </div>
      <footer className="wrap">
        © PharmaCare ·{" "}
        {t(
          "Illustrative packaging and example prices only.",
          "ছবি ও দাম কেবল উদাহরণ।",
        )}
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
