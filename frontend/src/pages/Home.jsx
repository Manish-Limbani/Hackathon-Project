import React from "react";
import art from "../assets/wallet.svg";
export default function Home({ t, go }) {
  return (
    <>
      <div className="hero">
        <div>
          <small>{t("DIGITAL IDENTITY WALLET", "டிஜிட்டல் அடையாளப் பை")}</small>
          <h1>
            {t("Your identity,", "உங்கள் அடையாளம்,")}
            <br />
            <em>{t("your choice.", "உங்கள் விருப்பம்.")}</em>
          </h1>
          <p>
            {t(
              "Keep your details private. Choose what to share, and take back access at any time.",
              "உங்கள் தகவலைப் பாதுகாக்கவும். எதைப் பகிர்வது என்பதைத் தேர்ந்தெடுத்து, எப்போது வேண்டுமானாலும் அனுமதியை ரத்து செய்யலாம்.",
            )}
          </p>
          <button className="primary" onClick={() => go("register")}>
            {t("Create account", "கணக்கை உருவாக்கு")} →
          </button>
          <button onClick={() => go("login")}>{t("Sign in", "உள்நுழை")}</button>
        </div>
        <img src={art} alt="" />
      </div>
      <section className="steps">
        <h2>{t("How it works", "செயல்முறை")}</h2>
        <div className="grid">
          {[
            [
              t("Set up your wallet", "பையை அமைக்கவும்"),
              t(
                "Choose a fictional profile to try the demo.",
                "மாதிரி சுயவிவரத்தைத் தேர்ந்தெடுக்கவும்.",
              ),
            ],
            [
              t("Choose what to share", "பகிர்வைத் தேர்வு செய்"),
              t(
                "Prove you’re 18 or older without sharing a birth date.",
                "பிறந்த தேதியின்றி 18 வயது சான்று.",
              ),
            ],
            [
              t("Stay in control", "கட்டுப்பாடு உங்கள் கையில்"),
              t(
                "Set a time limit and see when your code is used.",
                "நேர வரம்பை அமைத்து பயன்பாட்டைப் பார்க்கவும்.",
              ),
            ],
          ].map(([title, body], i) => (
            <article key={title}>
              <small>0{i + 1}</small>
              <h3>{title}</h3>
              {body}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
