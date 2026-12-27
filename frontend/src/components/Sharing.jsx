import {record,deviceError} from "./voice"
import React,{useState,useEffect,useRef} from 'react'

export function Registration({labels,t}){
 const sample={name:"Meena Demo",born:"1963-05-14",gender:"Female",address:"12 Sample Street",city:"Chennai",state:"Tamil Nadu",pin:"600001"}
 return <fieldset><legend>{t("Fictional card details only","கற்பனை விவரங்கள் மட்டும்")}</legend>
 <button type="button" onClick={e=>Object.entries(sample).forEach(([k,v])=>e.currentTarget.form.elements.namedItem(k).value=v)}>{t("Fill fictional example","மாதிரி நிரப்பு")}</button>
 {Object.keys(sample).map(k=><label key={k}>{labels[k]}
 {k==="gender"?<select name={k} required><option value="">—</option>{["Female","Male","Other","Undisclosed"].map((v,i)=><option key={v} value={v}>{t(v,["பெண்","ஆண்","மற்றவை","குறிப்பிடவில்லை"][i])}</option>)}</select>:
 <input required autoComplete="off" name={k} type={k==="born"?"date":"text"} min="1900-01-01" max={new Date().toISOString().slice(0,10)} pattern={k==="pin"?"[1-9][0-9]{5}":undefined} maxLength={k==="address"?120:k==="name"?60:50}/>}</label>)}
 </fieldset>
}
export function Modes({t,choose,go,mode}){
 return <><h2>{t("How would you like to share?","எப்படி பகிர விரும்புகிறீர்கள்?")}</h2>
 <div className="grid">{["text","voice","sign"].map((m,i)=><button type="button" key={m} aria-pressed={mode===m} onClick={()=>{choose(m);go?.("share")}}>{[t("Text","உரை"),t("Voice","குரல்"),t("Sign language","சைகை மொழி")][i]}</button>)}</div></>
}
export function Choices({keys,mode,choose,t,labels,call}){
 const [selected,update]=useState([]),[i,next]=useState(0),[msg,status]=useState("")
 const video=useRef(),speech=useRef(),session=useRef(),latest=useRef()
 const [busy,setBusy]=useState(false)
 latest.current=answer
 const question=i<keys.length?t("Share "+labels[keys[i]]+"?",labels[keys[i]]+" பகிரலாமா?"):t("Review your choices below","கீழே சரிபார்க்கவும்")
 function stop(){session.current?.abort();setBusy(false);video.current?.srcObject?.getTracks().forEach(tr=>tr.stop())}
 useEffect(()=>{const v=video.current;setBusy(false);status("");return ()=>{session.current?.abort();v?.srcObject?.getTracks().forEach(tr=>tr.stop());speech.current?.abort();window.speechSynthesis?.cancel()}},[mode])
 const [paused,pause]=useState(false)
 const [repeat,replay]=useState(0)
 const mic=useRef()
 useEffect(()=>{
  if(mode!=="voice"||paused||i>=keys.length)return
  let disposed=false
  const pending=navigator.mediaDevices?.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
  mic.current=pending
  pending?.then(stream=>{if(disposed)stream.getTracks().forEach(track=>track.stop())}).catch(()=>{})
  return ()=>{disposed=true;pending?.then(stream=>stream.getTracks().forEach(track=>track.stop())).catch(()=>{})}
 },[mode,paused,i>=keys.length])
 useEffect(()=>{
  if(mode!=="voice"||paused||i>=keys.length)return
  const ctrl=session.current=new AbortController()
  const {signal}=ctrl
  async function run(){
   status(t("Allow microphone access…","ஒலிவாங்கியை அனுமதிக்கவும்…"))
   let stream
   try{
    if(!mic.current)throw new Error()
    stream=await mic.current
   }catch(e){if(!signal.aborted){status(deviceError(e,t));pause(true)}return}
   if(signal.aborted)return
   status(t("Question ","கேள்வி ")+(i+1)+" / "+keys.length)
   if(window.speechSynthesis&&window.SpeechSynthesisUtterance){
    await new Promise(resolve=>{
     const u=new SpeechSynthesisUtterance(question)
     u.lang=t("en-IN","ta-IN")
     const timer=setTimeout(()=>{speechSynthesis.cancel();resolve()},7000)
     function done(){clearTimeout(timer);resolve()}
     u.onend=done;u.onerror=done
     signal.addEventListener("abort",done,{once:true})
     speechSynthesis.speak(u)
    })
   }
   if(signal.aborted)return
   const word=await record(call,status,t,signal,false,stream)
   if(signal.aborted)return
   if(word===undefined){pause(true);return}
   answer(word==="yes"||word==="include")
  }
  run()
  return ()=>{ctrl.abort();window.speechSynthesis?.cancel()}
 },[mode,i,paused,repeat,question])
 function change(k,yes){update(prev=>yes?[...new Set([...prev,k])]:prev.filter(x=>x!==k))}
 function answer(yes){if(mode==="voice"){stop();speech.current?.abort()}status("");change(keys[i],yes);next(i+1);if(i+1===keys.length)stop()}
 const retry=()=>status(t("Try again or use the buttons.","மீண்டும் முயலவும் அல்லது பொத்தானைப் பயன்படுத்தவும்."))
 function listen(){
  const S=window.SpeechRecognition||window.webkitSpeechRecognition
  if(!S)return retry()
  window.speechSynthesis?.cancel()
  const r=speech.current=new S();r.lang=t("en-IN","ta-IN")
  r.onerror=retry;r.onresult=e=>{const word=e.results[0][0].transcript.toLowerCase().trim().replace(/[.?!]/g,"")
  if(["yes","ஆம்","ஆமாம்"].includes(word))answer(true)
  else if(["no","இல்லை"].includes(word))answer(false)
  else retry()}
  status(t("Listening…","கேட்கிறது…"));r.start()
 }
 async function start(){
  stop()
  const ctrl=session.current=new AbortController()
  status(t("Allow camera access…","கேமராவை அனுமதிக்கவும்…"))
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480}}})
   const v=video.current
   if(!v||ctrl.signal.aborted){stream.getTracks().forEach(tr=>tr.stop());return}
   v.srcObject=stream
   await v.play()
   setBusy(true)
   const c=document.createElement("canvas");c.width=320;c.height=240
   const ctx=c.getContext("2d")
   let prior=0,locked=false,empty=0
   status(t("Show one or two fingers…","ஒன்று அல்லது இரண்டு விரல்களைக் காட்டவும்"))
   while(!ctrl.signal.aborted){
    ctx.drawImage(v,0,0,320,240)
    const result=await call("gesture",{frame:c.toDataURL("image/jpeg",0.87).split(",")[1]})
    if(ctrl.signal.aborted)return
    if(!result){stop();status(t("Camera check failed. Restart camera.","கேமராவை மீண்டும் தொடங்கவும்."));return}
    const n=result.count
    if(locked){
     empty=n?0:empty+1
     if(empty>=2){locked=false;prior=0;empty=0;status(t("Ready for your next sign","அடுத்த சைகையைக் காட்டவும்"))}
    }else if(n&&prior===n){
     locked=true;latest.current(n===1)
     status(t((n===1?"Included":"Skipped")+" · Lower your hand before the next sign.","கையை இறக்கவும்"))
    }else{
     prior=n
     status(n?t("Hold steady…","அசையாமல் வைக்கவும்"):t("Show your whole hand upright","முழு கையையும் நேராகக் காட்டவும்"))
    }
    await new Promise(done=>setTimeout(done,460))
   }
  }catch(e){if(!ctrl.signal.aborted){stop();status(deviceError(e,t))}}
 }
 return <><Modes {...{mode,t,choose}}/>
 {mode!=="text"&&<section><h2 aria-live="polite">{question}</h2>
 {i<keys.length?<>{mode==="voice"?<>
 <p>{t("After each question, say yes or no within five seconds. Silence skips the field. Review before sharing.","ஐந்து வினாடிகளில் Yes அல்லது No கூறவும். தமிழில் பேச இடைநிறுத்தவும்.")}</p>
 <button type="button" onClick={()=>{stop();speech.current?.abort();pause(!paused);status("")}}>{paused?t("Resume","தொடர்க"):t("Pause","இடைநிறுத்து")}</button>
 <button type="button" onClick={()=>{stop();speech.current?.abort();pause(false);replay(x=>x+1)}}>{t("Repeat","மீண்டும்")}</button>
 {paused&&t(null,<button type="button" onClick={listen}>தமிழில் பேசு</button>)}</>:<>
 <p>{t("ISL number shortcuts · One finger (index) includes this field. Two (index and middle) skip it. Hold steady, then lower your hand. Frames are checked locally until stopped.","ஒரு விரல் சேர்க்கும். இரண்டு விரல்கள் தவிர்க்கும். சைகைக்குப் பின் கையை இறக்கவும்.")}</p>
 <video ref={video} autoPlay muted playsInline/>
 <button type="button" disabled={busy} onClick={start}>{t("Start camera","கேமரா தொடங்கு")}</button><button type="button" onClick={()=>{stop();status("")}}>{t("Stop","நிறுத்து")}</button></>}
 <p role="status">{msg}</p>
 <button type="button" onClick={()=>answer(true)}>{t("Yes","ஆம்")}</button><button type="button" onClick={()=>answer(false)}>{t("No","இல்லை")}</button></>:<button type="button" onClick={()=>{pause(false);next(0)}}>{t("Start again","மீண்டும் தொடங்கு")}</button>}</section>}
 <fieldset><legend>{t("What would you like to share?","எதைப் பகிர விரும்புகிறீர்கள்?")}</legend>
 {keys.map(k=><label key={k}><input type="checkbox" checked={selected.includes(k)} onChange={e=>change(k,e.target.checked)} name="fields" value={k}/>{labels[k]}</label>)}</fieldset></>
}
