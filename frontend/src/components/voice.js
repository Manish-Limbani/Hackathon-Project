export function deviceError(e,t){
 if(!navigator.mediaDevices)return t("Open this wallet on localhost in Chrome or Edge.","Chrome அல்லது Edge இல் localhost திறக்கவும்.")
 if(e.name==="NotAllowedError")return t("Permission blocked. Allow the device in site settings and Windows Privacy settings, then retry.","தளத்திலும் Windows அமைப்பிலும் அனுமதி வழங்கவும்.")
 if(e.name==="NotFoundError")return t("No device found. Check your default input.","சாதனம் இல்லை.")
 return t("Device unavailable. Close other camera or microphone apps and retry.","சாதனம் கிடைக்கவில்லை. மீண்டும் முயலவும்.")
}

export async function record(call,status,t,signal,navigation=false,shared){
 let stream,ctx,node
 try{

  ctx=new AudioContext({sampleRate:16000})
  await ctx.resume()
  stream=shared||await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
  if(signal.aborted)return
  const source=ctx.createMediaStreamSource(stream)
  node=ctx.createScriptProcessor(2048,1,1)
  const samples=new Int16Array(navigation?48000:80000)
  let pos=0,peak=0
  let seconds=navigation?3:5
  const show=()=>status(t("Listening · "+seconds+" seconds",seconds+" வினாடிகள் கேட்கிறது"))
  show()
  const countdown=setInterval(()=>{if(seconds>1){seconds--;show()}},1000)
  await new Promise(resolve=>{
   const timer=setTimeout(finish,navigation?3000:5000)
   function finish(){clearTimeout(timer);clearInterval(countdown);resolve()}
   signal.addEventListener("abort",finish,{once:true})
   node.onaudioprocess=e=>{
    for(const sample of e.inputBuffer.getChannelData(0)){
     if(pos>=samples.length){finish();break}
     peak=Math.max(peak,Math.abs(sample))
     samples[pos++]=Math.max(-32768,Math.min(32767,sample*32767))
    }
   }
   source.connect(node);node.connect(ctx.destination)
  })
  node.disconnect();if(!shared)stream.getTracks().forEach(x=>x.stop())
  if(signal.aborted)return
  if(peak<0.003){status(t("No sound detected. Check your default microphone.","ஒலி இல்லை. ஒலிவாங்கியை சரிபார்க்கவும்."));return ""}
  status(t("Checking locally…","சரிபார்க்கிறது…"))
  const bytes=new Uint8Array(samples.buffer)
  let str=""
  for(let j=0;j<bytes.length;j+=4096)str+=String.fromCharCode(...bytes.subarray(j,j+4096))
  const result=await call("voice",{audio:btoa(str),navigation})
  if(!signal.aborted)return result?.word
 }catch(e){status(deviceError(e,t))}
 finally{node?.disconnect();if(!shared)stream?.getTracks().forEach(x=>x.stop());ctx?.close()}
}
