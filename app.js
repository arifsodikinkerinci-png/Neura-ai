const $ = (id) => document.getElementById(id);
const input = $("prompt"), messagesEl = $("messages"), welcome = $("welcome");
const HISTORY_KEY = "neura-pro-history-v1";
let chats = loadChats(), activeId = null, selectedImage = null, recognition = null, listening = false;

function loadChats(){ try { const v=JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]"); return Array.isArray(v)?v:[]; } catch { return []; } }
function saveChats(){ localStorage.setItem(HISTORY_KEY, JSON.stringify(chats.slice(0,30))); renderHistory(); }
function newId(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,8); }
function currentChat(){ let c=chats.find(x=>x.id===activeId); if(!c){c={id:newId(),title:"Percakapan baru",messages:[],updated:Date.now()};chats.unshift(c);activeId=c.id;}return c; }
function renderHistory(){
  const box=$("history");box.innerHTML="";
  chats.slice(0,25).forEach(c=>{const b=document.createElement("button");b.textContent="◌  "+c.title;b.title=c.title;b.onclick=()=>openChat(c.id);box.appendChild(b);});
  if(!chats.length){const p=document.createElement("div");p.textContent="Belum ada chat";p.style.cssText="font-size:11px;color:#697797;padding:10px";box.appendChild(p);}
}
function openChat(id){activeId=id;const c=currentChat();welcome.hidden=true;messagesEl.hidden=false;messagesEl.innerHTML="";c.messages.forEach(m=>renderMessage(m.role,m.content,m.image));}
function startNew(){activeId=null;messagesEl.innerHTML="";messagesEl.hidden=true;welcome.hidden=false;clearImage();input.value="";input.focus();}
function renderMessage(role,content,image){
  const row=document.createElement("div");row.className="msg "+(role==="user"?"user":"assistant");
  const av=document.createElement("div");av.className="bubbleicon";av.textContent=role==="user"?"U":"✦";
  const b=document.createElement("div");b.className="bubble";b.textContent=content;
  if(image){const img=document.createElement("img");img.src=image;img.alt="Gambar yang dikirim";b.appendChild(img);}
  if(role==="assistant" && "speechSynthesis" in window){const speak=document.createElement("button");speak.className="tool";speak.type="button";speak.title="Bacakan jawaban";speak.textContent="🔊";speak.style.cssText="display:block;margin:5px 0 0 auto;width:32px;height:28px;font-size:14px";speak.onclick=()=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(content);u.lang="id-ID";speechSynthesis.speak(u);};b.appendChild(speak);}
  row.append(av,b);messagesEl.appendChild(row);$("stage").scrollTop=$("stage").scrollHeight;
}
function showTyping(){const t=document.createElement("div");t.className="typing";t.id="typing";t.textContent="✦ NEURA sedang berpikir...";messagesEl.appendChild(t);$("stage").scrollTop=$("stage").scrollHeight;}
function clearImage(){selectedImage=null;$("file").value="";$("preview").style.display="none";}
function addText(s){input.value=(input.value?input.value+" ":"")+s;input.focus();autoHeight();}
function autoHeight(){input.style.height="auto";input.style.height=Math.min(input.scrollHeight,130)+"px";}
async function sendMessage(prefill){
  const text=(prefill??input.value).trim();if(!text&&!selectedImage)return;
  const c=currentChat();if(!c.messages.length)c.title=(text||"Analisis gambar").slice(0,38);
  const imageData=selectedImage?.dataUrl||null;
  const userMsg={role:"user",content:text||"Tolong analisis gambar ini.",image:imageData};
  c.messages.push(userMsg);renderMessage("user",userMsg.content,imageData);welcome.hidden=true;messagesEl.hidden=false;
  input.value="";autoHeight();clearImage();showTyping();$("send").disabled=true;
  try{
    const apiMessages=c.messages.slice(-16).map(m=>({role:m.role,content:m.content}));
    const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:apiMessages,image:imageData?{dataUrl:imageData}:null})});
    const data=await res.json();if(!res.ok)throw new Error(data.error||"Permintaan gagal.");
    const answer=String(data.reply||"Tidak ada jawaban.").slice(0,16000);
    c.messages.push({role:"assistant",content:answer});c.updated=Date.now();$("typing")?.remove();renderMessage("assistant",answer);saveChats();
  }catch(err){$("typing")?.remove();renderMessage("assistant","⚠ "+err.message); }
  finally{$("send").disabled=false;input.focus();}
}
$("send").onclick=()=>sendMessage();input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}});input.addEventListener("input",autoHeight);
$("newChat").onclick=$("newTop").onclick=startNew;
$("clearHistory").onclick=()=>{if(confirm("Hapus semua riwayat chat di browser ini?")){chats=[];activeId=null;saveChats();startNew();}};
document.querySelectorAll("[data-prompt]").forEach(b=>b.onclick=()=>{input.value=b.dataset.prompt;sendMessage();});
$("attach").onclick=()=>$("file").click();
$("file").onchange=()=>{const f=$("file").files[0];if(!f)return;if(!["image/jpeg","image/png","image/webp","image/gif"].includes(f.type)){alert("Gunakan JPG, PNG, WEBP, atau GIF.");return;}if(f.size>5*1024*1024){alert("Ukuran gambar maksimal 5 MB.");return;}const reader=new FileReader();reader.onload=()=>{selectedImage={dataUrl:reader.result,name:f.name};$("previewImg").src=reader.result;$("previewName").textContent=f.name;$("preview").style.display="flex";};reader.readAsDataURL(f);};
$("removeImage").onclick=clearImage;

const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SpeechRecognition){recognition=new SpeechRecognition();recognition.lang="id-ID";recognition.interimResults=false;recognition.maxAlternatives=1;
 recognition.onresult=e=>{const said=e.results[0][0].transcript;addText(said);};recognition.onend=()=>{listening=false;$("mic").classList.remove("recording");};recognition.onerror=()=>{listening=false;$("mic").classList.remove("recording");};}
$("mic").onclick=()=>{if(!recognition){alert("Voice input belum didukung browser ini. Coba Chrome atau Edge terbaru.");return;}if(listening){recognition.stop();return;}try{listening=true;$("mic").classList.add("recording");recognition.start();}catch{listening=false;$("mic").classList.remove("recording");}};
$("voiceHelp").onclick=()=>alert("Voice chat: tekan ikon mikrofon untuk mengubah suara menjadi teks. Setelah AI menjawab, tekan tombol Baca jawaban pada pesan (fitur text-to-speech browser tersedia lewat menu konteks perangkat).");

renderHistory();
