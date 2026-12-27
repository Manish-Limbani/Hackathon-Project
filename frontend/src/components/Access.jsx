import {record} from "./voice";
import React, { useRef, useState, useEffect } from "react";

export default function Access({ t, go, call, user, large, contrast, toggle }) {
  const video = useRef(),
    [msg, set] = useState("");
  function stop() {
    video.current?.srcObject?.getTracks().forEach((track) => track.stop());
  }
  useEffect(() => {
    const v = video.current;
    return () => v?.srcObject?.getTracks().forEach((track) => track.stop());
  }, []);
  async function camera() {
    try {
      stop();
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (video.current) video.current.srcObject = stream;
      else stream.getTracks().forEach((track) => track.stop());
    } catch {
      set(t("Camera unavailable", "கேமரா கிடைக்கவில்லை"));
    }
  }
  async function sign() {
    if (!video.current.videoWidth)
      return set(t("Start camera first", "கேமராவைத் தொடங்கவும்"));
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 240;
    c.getContext("2d").drawImage(video.current, 0, 0, 320, 240);
    stop();
    const r = await call("gesture", {
      frame: c.toDataURL("image/jpeg").split(",")[1],
    });
    if (r?.count) go(r.count === 1 ? "home" : "history");
    else
      set(t("Try again with an upright hand", "கையை நிமிர்த்தி மீண்டும் முயலவும்"));
  }
  const mic=useRef()
  useEffect(()=>()=>mic.current?.abort(),[])
  async function listen() {
    if(t(true,false)){
      mic.current?.abort()
      const controller=mic.current=new AbortController()
      const word=await record(call,set,t,controller.signal,true)
      if(controller.signal.aborted||word===undefined)return
      if(word==="home"||word==="verify"||(user&&word==="history"))go(word==="verify"?"portal":word)
      else set("Command not recognized. Try home, verify or history after signing in.")
      return
    }
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech)
      return set(t("Voice commands unavailable", "குரல் வசதி கிடைக்கவில்லை"));
    const r = new Speech();
    r.lang = t("en-IN", "ta-IN");
    r.onerror = () => set(t("Voice unavailable", "குரல் கிடைக்கவில்லை"));
    r.onresult = (e) => {
      const word = e.results[0][0].transcript.toLowerCase().trim();
      const page = new Map([
        ["home", "home"],
        ["முகப்பு", "home"],
        ["verify", "portal"],
        ["சரிபார்", "portal"],
        ["history", "history"],
        ["வரலாறு", "history"],
      ]).get(word);
      if (page && (user || page !== "history")) go(page);
      else set(t("Command not recognized", "புரியவில்லை"));
    };
    set(t("Listening…", "கேட்கிறது…"));
    r.start();
  }
  return (
    <section>
      <h2>{t("Accessibility", "அணுகல் வசதி")}</h2>
      <button aria-pressed={large} onClick={() => toggle("large")}>
        {t("Large text", "பெரிய எழுத்து")}
      </button>
      <button aria-pressed={contrast} onClick={() => toggle("contrast")}>
        {t("High contrast", "அதிக நிற வேறுபாடு")}
      </button>
      <p>
        {t(
          "English commands are processed on this computer. Say only “home”, “verify” or “history”.",
          "குரல் இணையத்தில் செயலாக்கப்படலாம். “முகப்பு”, “சரிபார்”, “வரலாறு” மட்டும் கூறவும்.",
        )}
      </p>
      <button onClick={listen}>{t("Voice command", "குரல் கட்டளை")}</button>
      {user && (
        <>
          <p>
            {t(
              "ISL numbers · Hold up your index finger for Home or index and middle fingers for History. One frame goes to the local server.",
              "சைகை எண்கள் · முகப்புக்கு ஆள்காட்டி விரல், வரலாற்றுக்கு ஆள்காட்டி மற்றும் நடுவிரல். ஒரு படம் உள்ளூர் சேவையகத்திற்குச் செல்லும்.",
            )}
          </p>
          <video muted autoPlay playsInline ref={video} />
          <button onClick={camera}>
            {t("Start camera", "கேமராவைத் தொடங்கு")}
          </button>
          <button onClick={sign}>{t("Read sign", "சைகை அறி")}</button>
          <button onClick={stop}>{t("Stop camera", "கேமராவை நிறுத்து")}</button>
        </>
      )}
      <p role="status">{msg}</p>
    </section>
  );
}
