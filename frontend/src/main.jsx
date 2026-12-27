import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import Home from "./pages/Home";
import Access from "./components/Access";
import "./styles/site.css";

import {Registration, Choices, Modes} from "./components/Sharing"
const scan=location.hash.match(/^#verify=([A-Za-z0-9_-]{43})$/)?.[1]
function App() {
  const [mode,choose]=useState("text")
  const [prefs, save] = useState(() =>
    JSON.parse(localStorage.getItem("prefs") || "{}"),
  );
  const { large, contrast, ta } = prefs;
  const t = (a, b) => (ta ? b : a);
  const [page, setPage] = useState("home"),
    [user, setUser] = useState(null),
    [msg, setMsg] = useState(""),
    [data, set] = useState(null),
    [now, tick] = useState(Date.now());
  const ready = user?.verified;
  const labels = {
    home: t("Home", "முகப்பு"),
    share: t("Share", "பகிர்"),
    history: t("History", "வரலாறு"),
    security: t("Security", "பாதுகாப்பு"),
    guide: t("Assistant", "உதவி"),
    portal: t("Verifier portal", "சரிபார்ப்பு"),
    access: t("Accessibility", "அணுகல் வசதி"),
    login: t("Sign in", "உள்நுழை"),
    register: t("Create account", "கணக்கை உருவாக்கு"),
    name: t("Name", "பெயர்"),
    adult: t("18 or older", "18 வயது அல்லது அதிகம்"),
    city: t("City", "நகரம்"),
    address:t("Address","முகவரி"),born:t("Date of birth","பிறந்த தேதி"),gender:t("Gender","பாலினம்"),state:t("State","மாநிலம்"),pin:t("PIN code","அஞ்சல் குறியீடு"),
    number: t("Masked demo ID", "மறைக்கப்பட்ட எண்"),
  };
  const events = {
    login: labels.login,
    offline:t("Permanent text QR created","நிரந்தர QR உருவானது"),
    failed: t("Failed sign-in", "உள்நுழைவு தோல்வி"),
    shared: t("Code created", "குறியீடு உருவானது"),
    viewed: t("Code used", "பயன்படுத்தப்பட்டது"),
    blocked: t("Invalid access blocked", "அணுகல் தடுக்கப்பட்டது"),
    added: t("Guardian added", "உதவியாளர் சேர்க்கப்பட்டார்"),
    removed: t("Guardian removed", "உதவியாளர் நீக்கப்பட்டார்"),
    verified: t("Verified", "சரிபார்க்கப்பட்டது"),
    logout: t("Signed out", "வெளியேறியது"),
    revoked: t("Access revoked", "அனுமதி ரத்து"),
  };
  function toggle(k) {
    const next = { ...prefs, [k]: !prefs[k] };
    save(next);
    localStorage.setItem("prefs", JSON.stringify(next));
  }
  function go(p) {
    window.speechSynthesis?.cancel();
    setPage(p);
    setMsg("");
    set(null);
    requestAnimationFrame(() => document.querySelector("main").focus());
  }
  async function call(action, body = {}) {
    setMsg("");
    try {
      const r = await fetch("/api/" + action, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-App": "demo",
          "X-CSRF": user?.csrf || "",
        },
        body: JSON.stringify(body),
      });
      if (r.ok) return await r.json();
      if (r.status === 401 && action !== "login") {
        setUser(null);
        go("home");
        if (!user) return;
      }
      setMsg(
        {
          401: t("Sign in again. Check your details.", "மீண்டும் உள்நுழையவும்."),
          429: t(
            "Too many tries. Wait five minutes.",
            "ஐந்து நிமிடம் காத்திருங்கள்.",
          ),
          409: t("Choose another alias.", "வேறு புனைப்பெயரைத் தேர்வுசெய்க."),
          410: t("Expired or revoked.", "காலாவதி அல்லது ரத்து."),
          404: t("Code unavailable.", "குறியீடு இல்லை."),
        }[r.status] ||
          t("Check your entries and try again.", "சரிபார்த்து மீண்டும் முயலவும்."),
      );
    } catch {
      setMsg(t("Cannot reach the server.", "சேவையக இணைப்பு இல்லை."));
    }
  }
  async function refresh() {
    const u = await call("state");
    if (u) {
      if (user && u.csrf !== user.csrf) go("home");
      setUser(u);
    }
  }
  useEffect(() => {
    if(scan){
      history.replaceState(null,"",location.pathname)
      setPage("portal")
      call("redeem",{token:scan}).then(set)
      return
    }
    refresh();
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    document.documentElement.lang = ta ? "ta" : "en";
    document.documentElement.className =
      (large ? "large " : "") + (contrast ? "contrast" : "");
  }, [ta, large, contrast]);
  useEffect(() => {
    if (user) {
      const id = setInterval(refresh, 30000);
      return () => clearInterval(id);
    }
  }, [user]);
  const nav = (k) => (
    <button
      key={k}
      aria-current={page === k ? "page" : undefined}
      onClick={() => {
        go(k);
        if (user) refresh();
      }}
    >
      {labels[k]}
    </button>
  );
  function read() {
    if (!window.speechSynthesis)
      return setMsg(t("Speech unavailable", "குரல் இல்லை"));
    if (speechSynthesis.speaking) return speechSynthesis.cancel();
    const s = new SpeechSynthesisUtterance(
      document.querySelector("main").innerText,
    );
    s.lang = t("en-IN", "ta-IN");
    const voice = speechSynthesis
      .getVoices()
      .find((v) => v.localService && v.lang.startsWith(t("en", "ta")));
    if (!voice)
      return setMsg(
        t("Install a local voice for this language.", "உள்ளூர் குரலை நிறுவவும்."),
      );
    s.voice = voice;
    speechSynthesis.speak(s);
  }
  const form = (action, children, submit, custom) => (
    <form
      key={action}
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        if (custom) return custom(fd);
        set(null);
        const result = await call(action, Object.fromEntries(fd));
        if (!result) return;
        if (["redeem", "guide"].includes(action)) return set(result);
        go(action === "guardian" ? "security" : "home");
        refresh();
      }}
    >
      {children}
      <button className="primary">{submit}</button>
    </form>
  );
  const details = (obj) => (
    <dl>
      {Object.entries(obj).map(([key, v]) => (
        <div key={key}>
          <dt>{labels[key]}</dt>
          <dd>
            {typeof v === "boolean"
              ? v
                ? t("Yes", "ஆம்")
                : t("No", "இல்லை")
              : v}
          </dd>
        </div>
      ))}
    </dl>
  );
  const alias = (
    <label>
      {t(
        "Fictional alias · 3–24 lowercase letters, digits or _, start with a letter",
        "புனைப்பெயர் · 3–24 ஆங்கில சிற்றெழுத்துகள், எண்கள் அல்லது _, எழுத்தில் தொடங்கவும்",
      )}
      <input required name="alias" pattern="[a-z][a-z0-9_]{2,23}" />
    </label>
  );
  const activity = (alerts) =>
    user.events
      .filter((e) => !alerts || e.alert)
      .map((e, i) => (
        <p key={i}>
          {events[e.event]} · {new Date(e.time * 1000).toLocaleString()}
        </p>
      ));
  function body() {
    if (page === "access")
      return (
        <Access {...{ t, go, call, user: ready, large, contrast, toggle }} />
      );
    if (scan && page==="portal") return <section><h1>{t("Shared details","பகிரப்பட்ட தகவல்கள்")}</h1>{data&&details(data)}<button onClick={()=>location.reload()}>{t("Clear","அழி")}</button></section>
    if (page === "portal")
      return (
        <>
          <h1>{labels.portal}</h1>
          {form(
            "redeem",
            <label>
              {t(
                "Paste the temporary code. You can also open a scanned QR link directly.",
                "குறியீடு அல்லது QR உரையை ஒட்டவும்.",
              )}
              <input
                required
                name="token"
                autoComplete="off"
                onChange={() => set(null)}
              />
            </label>,
            t("Verify", "சரிபார்"),
          )}
          {data && details(data)}
        </>
      );
    if (user && !ready)
      return (
        <>
          <h1>{t("Verify your account", "கணக்கை சரிபார்")}</h1>
          <p>
            {t(
              "Simulation only. No messages sent. Codes last five minutes.",
              "மாதிரி மட்டும். செய்தி அனுப்பப்படாது. ஐந்து நிமிடங்கள் செல்லும்.",
            )}
          </p>
          <button onClick={async () => set(await call("codes"))}>
            {t("Generate demo codes", "மாதிரி எண்களை உருவாக்கு")}
          </button>
          {data &&
            form(
              "verify",
              ["email", "mobile"].map((k) => (
                <label key={k}>
                  {k === "email"
                    ? t("Email", "மின்னஞ்சல்")
                    : t("Mobile", "கைபேசி")}{" "}
                  · {data[k]}
                  <input
                    required
                    inputMode="numeric"
                    name={k}
                    pattern="[0-9]{6}"
                  />
                </label>
              )),
              t("Confirm", "உறுதி செய்"),
            )}
        </>
      );
    if (!user) {
      if (page === "home") return <Home {...{ go, t }} />;
      return (
        <>
          <h1>{labels[page]}</h1>
          {form(
            page,
            <>
              {page==="register" && <Registration {...{t,labels}}/>}
              {alias}
              <label>
                {t(
                  "Demo password · 12–128 characters",
                  "மாதிரி கடவுச்சொல் · 12–128 எழுத்துகள்",
                )}
                <input
                  required
                  name="password"
                  type="password"
                  minLength={12}
                  maxLength={128}
                  autoComplete={
                    page === "login" ? "current-password" : "new-password"
                  }
                />
              </label>
            </>,
            labels[page],
          )}
          {nav(page === "register" ? "login" : "register")}
        </>
      );
    }
    if (page === "home")
      return (
        <>
          <small>{user.alias}</small>
          <h1>{t("My identity", "என் அடையாளம்")}</h1>
          <section className="idcard">
            <h2>{t("Simulated Aadhaar", "மாதிரி ஆதார்")}</h2>
            {details(user.identity)}
          </section>
          <Modes {...{t,choose,go}}/>
          <h2>{t("Recent activity", "சமீபத்திய நடவடிக்கை")}</h2>
          {activity(false).slice(0, 3)}
        </>
      );
    if (page === "share")
      return (
        <>
          <h1>{labels.share}</h1>
          {!data ? (
            form(
              "select",
              <>
                <label><input type="checkbox" name="offline" onChange={e=>e.target.form.elements.minutes.disabled=e.target.checked}/>{t("Offline text QR for phone scanners · Permanent, cannot be revoked","இணையமில்லா உரை QR · நிரந்தரம், ரத்து செய்ய முடியாது")}</label>
                <Choices {...{mode,choose,t,labels,call}} keys={["name","born","gender","address","city","state","pin","adult","number"].filter(k=>k in user.identity)}/>
                <label>
                  {t("Access in minutes", "நிமிடங்கள்")}
                  <select name="minutes">
                    {[1, 5, 15].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
              </>,
              t("Review", "மீள்பார்வை"),
              (fd) => {
                const fields = fd.getAll("fields");
                setMsg("");
                if (!fields.length)
                  return setMsg(
                    t("Choose at least one detail.", "ஒரு தகவலைத் தேர்வு செய்"),
                  );
                set({ fields, offline:fd.has("offline"), minutes: fd.get("minutes") });
              },
            )
          ) : data.fields ? (
            <section>
              {details(
                Object.fromEntries(
                  data.fields.map((k) => [k, user.identity[k]]),
                ),
              )}
              {data.offline?<p role="alert">{t("Anyone can read or copy this QR forever. No expiry or revocation.","இந்த QR நிரந்தரம். ரத்து செய்ய இயலாது.")}</p>:<p>
                {t(
                  "Anyone with the code can view and copy these details. Minutes of access",
                  "குறியீடு உள்ளவர்கள் தகவலைப் பார்த்து நகலெடுக்கலாம். அனுமதி நிமிடங்கள்",
                )}{" "}
                · {data.minutes}
              </p>}
              <button
                className="primary"
                onClick={async () => {
                  const r = await call("share", { ...data, confirmed: true });
                  if (r) {
                    set(r);
                    refresh();
                  }
                }}
              >
                {t("Confirm sharing", "பகிர்வை உறுதி செய்")}
              </button>
              <button onClick={() => set(null)}>{t("Cancel", "ரத்து")}</button>
            </section>
          ) : data.offlineQR?<section><h2>{t("Offline text QR","உரை QR")}</h2><p>{t("Scan with a text QR reader. This copy never expires.","உரை QR வாசிப்பானால் படிக்கவும். இது நிரந்தரம்.")}</p><img width="420" alt="QR" src={"data:image/png;base64,"+data.offlineQR}/><button onClick={()=>go("home")}>{t("Close","மூடு")}</button></section>: data.expires * 1000 > now &&
            !user.consents.some((c) => c.id === data.id && c.revoked) ? (
            <section>
              {data.link.includes("127.0.0.1")&&<p role="alert">{t("Computer only. Start with start-phone.ps1 for Wi-Fi links.","கணினிக்கு மட்டும்.")}</p>}<p>{t("Scan and tap the link on the same Wi-Fi. If blocked, create an Offline text QR instead.","காலாவதியாகும் முன் இணைப்பைத் திறக்கவும்.")}</p><a href={data.link} target="_blank" rel="noreferrer">{data.link}</a><img
                width="380"
                src={"data:image/png;base64," + data.qr}
                alt={t("Temporary QR", "தற்காலிக QR")}
              />
              <p>
                {Math.ceil(data.expires - now / 1000)}{" "}
                {t("seconds left", "வினாடிகள் மீதம்")}
              </p>
              <label>
                {t("Temporary code", "தற்காலிக குறியீடு")}
                <input
                  readOnly
                  value={data.token}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(data.token);
                    setMsg(t("Copied", "நகலெடுக்கப்பட்டது"));
                  } catch {
                    setMsg(
                      t("Select and copy manually", "தேர்ந்தெடுத்து நகலெடுக்கவும்"),
                    );
                  }
                }}
              >
                {t("Copy code", "நகலெடு")}
              </button>
              {nav("history")}
            </section>
          ) : (
            <p>{t("Access ended", "அனுமதி முடிந்தது")}</p>
          )}
        </>
      );
    if (page === "history")
      return (
        <>
          <h1>{labels.history}</h1>
          <h2>{t("Sharing permissions", "பகிர்வு அனுமதி")}</h2>
          {user.consents.map((c) => (
            <article key={c.id}>
              #{c.id} · {c.fields.map((f) => labels[f]).join(", ")} ·{" "}
              {new Date(c.expires * 1000).toLocaleString()} ·{" "}
              {c.revoked ? (
                events.revoked
              ) : c.expires * 1000 <= now ? (
                t("Expired", "காலாவதி")
              ) : (
                <button
                  onClick={async () => {
                    if (await call("revoke", { id: c.id })) refresh();
                  }}
                >
                  {t("Revoke", "ரத்து")}
                </button>
              )}
            </article>
          ))}
          <h2>{t("Activity", "நடவடிக்கை")}</h2>
          {activity(false)}
        </>
      );
    if (page === "security")
      return (
        <>
          <h1>{labels.security}</h1>
          <h2>{t("In-app alerts", "செயலி எச்சரிக்கைகள்")}</h2>
          {activity(true).length
            ? activity(true)
            : t("No recent alerts", "எச்சரிக்கை இல்லை")}
          <h2>{t("Guardian assistance", "உதவியாளர்")}</h2>
          <p>
            {t(
              "A verified helper can see only your alias and alert count. Check the alias before adding.",
              "உதவியாளர் உங்கள் புனைப்பெயர் மற்றும் எச்சரிக்கை எண்ணிக்கையை மட்டும் காணலாம். பெயரைச் சரிபார்க்கவும்.",
            )}
          </p>
          {form(
            "guardian",
            <>
              {alias}
              <input type="hidden" name="mode" value="add" />
            </>,
            t("Add guardian", "உதவியாளரைச் சேர்"),
          )}
          {user.guardians.map((a) => (
            <button
              key={a}
              onClick={async () => {
                if (await call("guardian", { mode: "remove", alias: a }))
                  refresh();
              }}
            >
              {t("Remove", "நீக்கு")} {a}
            </button>
          ))}
          {user.helping.map((h) => (
            <p key={h.alias}>
              {t("Helping", "உதவி")} {h.alias} · {t("Alerts", "எச்சரிக்கைகள்")}{" "}
              {h.alerts}
            </p>
          ))}
        </>
      );
    return (
      <>
        <h1>{labels.guide}</h1>
        {form(
          "guide",
          <label>
            {t(
              "Local guide · Type age, revoke or alerts. I can suggest a page only.",
              "உள்ளூர் உதவி · வயது, ரத்து அல்லது எச்சரிக்கை என எழுதவும். பக்கத்தை மட்டும் பரிந்துரைப்பேன்.",
            )}
            <input name="question" required maxLength={80} />
          </label>,
          t("Ask", "கேள்"),
        )}
        {data &&
          (data.page ? (
            <p>
              {data.age_only ? <button onClick={() => {
                go("share");
                set({fields:["adult"],minutes:"1"});
              }}>{t("Review 18+ only for one minute", "ஒரு நிமிடம் வயது மட்டும் பகிர மீள்பார்வை")}</button> :
              <>{t("Open suggested page?", "பக்கத்தைத் திறக்கவா?")} {nav(data.page)}</>}
            </p>
          ) : (
            t("Try a listed word.", "பட்டியலில் உள்ள சொல்லை முயலவும்.")
          ))}
      </>
    );
  }
  return (
    <>
      <a className="skip" href="#main">
        {t("Skip to content", "உள்ளடக்கத்திற்குச் செல்")}
      </a>
      <header>
        <div className="bar">
          <button className="brand" onClick={() => go("home")}>
            <span>H</span> Hackathon-Project
          </button>
          <button onClick={() => toggle("ta")}>{t("தமிழ்", "English")}</button>
          {nav("access")}
          <button onClick={read}>
            {t("Read aloud / Stop", "படி / நிறுத்து")}
          </button>
        </div>
        <nav>
          {nav("home")}
          {ready && ["share", "history", "security", "guide"].map(nav)}
          {nav("portal")}
          {user && (
            <button
              onClick={async () => {
                if (await call("logout")) {
                  setUser(null);
                  go("home");
                }
              }}
            >
              {t("Sign out", "வெளியேறு")}
            </button>
          )}
        </nav>
      </header>
      <div className="notice">
        {t(
          "Demo only · Use fictional details. No real Aadhaar numbers or UIDAI connection.",
          "மாதிரி மட்டும் · கற்பனை தகவல் மட்டும். உண்மை ஆதார் எண் அல்லது UIDAI இணைப்பு இல்லை.",
        )}
      </div>
      <main
        id="main"
        tabIndex="-1"
        className={page === "home" && !user ? "" : "inner"}
      >
        <div role="alert">{msg}</div>
        {body()}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);


