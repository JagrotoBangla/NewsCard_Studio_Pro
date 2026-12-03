const $=id=>document.getElementById(id),S={template:"editorial",size:"portrait",fit:"cover",photo:null,logo:null,brands:[]};const card=$("card"),img=$("pvPhoto");
function update(){const val=(id,fallback="")=>$(id).value||fallback;$("pvHeadline").textContent=val("headline","এখানে আপনার নিউজের আকর্ষণীয় শিরোনাম দেখা যাবে");$("pvBrand").textContent=val("brandName","আপনার সংবাদমাধ্যম");$("pvFooterBrand").textContent=val("brandName","আপনার সংবাদমাধ্যম");$("pvCategory").textContent=val("category","সর্বশেষ সংবাদ");$("pvDate").textContent=val("date");$("pvSite").textContent=val("site","NEWS · MEDIA");$("pvFooter").textContent=val("footer","সত্যের সন্ধানে, মানুষের পাশে");$("pvSummary").textContent=val("summary");$("pvSummary").style.display=$("showSummary").checked&&val("summary")?"block":"none";$("pvDate").style.display=$("showDate").checked?"":"none";$("logoSlot").style.display=$("showLogo").checked?"flex":"none";card.className="card "+S.template;$("pvHeadline").style.fontSize=$("font").value+"px";$("zoomVal").value=$("zoom").value+"%";$("posVal").value=$("pos").value+"%";$("fontVal").value=$("font").value+"px";if(S.photo){
if(/^https?:\/\//i.test(S.photo)){
img.crossOrigin="anonymous";
}else{
img.removeAttribute("crossorigin");
}
img.src=S.photo;img.style.display="block";$("emptyPhoto").style.display="none";img.style.objectFit=S.fit;img.style.objectPosition="center "+$("pos").value+"%";img.style.transform="scale("+$("zoom").value/100+")"}else{img.style.display="none";$("emptyPhoto").style.display="flex"}$("logoSlot").innerHTML=S.logo?'<img alt="logo" src="'+S.logo+'">':'<b class="placeholder">LOGO</b>';if(S.size==="square"){card.style.height="540px";document.querySelector(".photoarea").style.height="270px";$("pvHeadline").style.fontSize=Math.min(+$("font").value,52)+"px"}else{card.style.height="675px";document.querySelector(".photoarea").style.height=S.template==="breaking"?"320px":S.template==="minimal"?"365px":"345px"}}
function readFile(f){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)})}
$("photo").onchange=async e=>{if(e.target.files[0]){S.photo=await readFile(e.target.files[0]);$("photoUrl").value="";update()}};$("logo").onchange=async e=>{if(e.target.files[0]){S.logo=await readFile(e.target.files[0]);update()}};$("photoUrl").onchange=()=>{if($("photoUrl").value.trim()){S.photo=$("photoUrl").value.trim();update()}};
["headline","category","date","summary","brandName","footer","site","font","zoom","pos","showDate","showSummary","showLogo"].forEach(id=>$(id).addEventListener("input",update));
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tab,.pane").forEach(x=>x.classList.remove("active"));b.classList.add("active");$(b.dataset.tab).classList.add("active")});
document.querySelectorAll("[data-template]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-template]").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");S.template=b.dataset.template;update()});
document.querySelectorAll("[data-size]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-size]").forEach(x=>x.classList.remove("active"));b.classList.add("active");S.size=b.dataset.size;update()});
document.querySelectorAll("[data-fit]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-fit]").forEach(x=>x.classList.remove("active"));b.classList.add("active");S.fit=b.dataset.fit;update()});
$("primary").oninput=()=>{document.documentElement.style.setProperty("--accent",$("primary").value)};$("secondary").oninput=()=>update();

async function exportCard(){
  if(!window.html2canvas){
    alert("Export লাইব্রেরি লোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।");
    return;
  }

  const photo = $("pvPhoto");

  try {
    if(photo && photo.style.display !== "none" && photo.src){
      if(!photo.complete){
        await new Promise((resolve,reject)=>{
          photo.onload = resolve;
          photo.onerror = () => reject(new Error("ছবি লোড হয়নি"));
        });
      }

      if(photo.decode){
        await photo.decode();
      }

      if(!photo.naturalWidth){
        throw new Error("মূল ছবি পাওয়া যায়নি");
      }
    }

    await new Promise(resolve =>
      requestAnimationFrame(() =>
        requestAnimationFrame(resolve)
      )
    );

    const c = await html2canvas(card,{
      scale:2,
      backgroundColor:null,
      useCORS:true,
      allowTaint:false,
      imageTimeout:20000,
      width:540,
      height:card.offsetHeight
    });

    const a=document.createElement("a");
    a.download="news-card-"+S.size+".png";
    a.href=c.toDataURL("image/png");
    a.click();

  }catch(e){
    console.error(e);
    alert("ছবি লোড বা ডাউনলোড হয়নি। প্রয়োজনে ছবিটি ডিভাইস থেকে আপলোড করুন।");
  }
}

$("download").onclick=exportCard;$("downloadTop").onclick=exportCard;$("reset").onclick=()=>{if(confirm("সব পরিবর্তন রিসেট করবেন?"))location.reload()};
function renderBrands(){const el=$("brandList");el.innerHTML="";S.brands.forEach((b,i)=>{const row=document.createElement("div");row.className="brand-row";row.innerHTML="";const name=document.createElement("span");name.textContent=b.name;const use=document.createElement("button");use.textContent="ব্যবহার";use.onclick=()=>{$("brandName").value=b.name;S.logo=b.logo;update()};const del=document.createElement("button");del.textContent="×";del.onclick=()=>{S.brands.splice(i,1);localStorage.setItem("ncs_brands",JSON.stringify(S.brands));renderBrands()};row.append(name,use,del);el.append(row)})}
$("saveBrand").onclick=()=>{const name=$("brandSave").value.trim()||$("brandName").value.trim();if(!name)return alert("ব্র্যান্ডের নাম লিখুন");S.brands.push({name,logo:S.logo});try{localStorage.setItem("ncs_brands",JSON.stringify(S.brands))}catch(e){}renderBrands();$("brandSave").value=""};try{S.brands=JSON.parse(localStorage.getItem("ncs_brands")||"[]")}catch{}renderBrands();
$("import").onclick=async()=>{const u=$("url").value.trim();if(!u)return alert("নিউজ লিংক দিন");let endpoint=localStorage.getItem("ncs_worker")||prompt("Cloudflare Worker URL দিন। Worker ছাড়া স্বয়ংক্রিয় URL import কাজ করবে না:");if(!endpoint)return;localStorage.setItem("ncs_worker",endpoint);try{const r=await fetch(endpoint.replace(/\/$/,"")+"/?url="+encodeURIComponent(u));const d=await r.json();if(!r.ok||d.error)throw Error(d.error||"তথ্য পাওয়া যায়নি");$("headline").value=d.title||"";if(d.image){
  S.photo=endpoint.replace(/\/$/,"")+"/image?url="+encodeURIComponent(d.image);
  $("photoUrl").value="";
}update();alert("তথ্য পাওয়া গেছে—প্রকাশের আগে যাচাই করুন।")}catch(e){alert("তথ্য আনা যায়নি: "+e.message)}};update();
