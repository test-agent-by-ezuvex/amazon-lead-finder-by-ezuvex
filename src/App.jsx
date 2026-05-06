import { useState, useEffect, useRef, useCallback } from "react";

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */
const SERVICES = [
  { name: "Complete Brand Launch",         icon: "🚀" },
  { name: "Supplier Sourcing",             icon: "📦" },
  { name: "Listing Creation & Management", icon: "📋" },
  { name: "SEO & Ranking",                 icon: "📈" },
  { name: "PPC Campaigns & Management",    icon: "🎯" },
  { name: "Orders Management",             icon: "📊" },
];
const COUNTRIES = [
  { code:"US", name:"United States",  domain:"amazon.com",     flag:"🇺🇸" },
  { code:"UK", name:"United Kingdom", domain:"amazon.co.uk",   flag:"🇬🇧" },
  { code:"CA", name:"Canada",         domain:"amazon.ca",      flag:"🇨🇦" },
  { code:"DE", name:"Germany",        domain:"amazon.de",      flag:"🇩🇪" },
  { code:"FR", name:"France",         domain:"amazon.fr",      flag:"🇫🇷" },
  { code:"IT", name:"Italy",          domain:"amazon.it",      flag:"🇮🇹" },
  { code:"ES", name:"Spain",          domain:"amazon.es",      flag:"🇪🇸" },
  { code:"JP", name:"Japan",          domain:"amazon.co.jp",   flag:"🇯🇵" },
  { code:"IN", name:"India",          domain:"amazon.in",      flag:"🇮🇳" },
  { code:"AU", name:"Australia",      domain:"amazon.com.au",  flag:"🇦🇺" },
  { code:"AE", name:"UAE",            domain:"amazon.ae",      flag:"🇦🇪" },
];
const NICHES = [
  { g:"🏠 Home & Living",    items:["Home Decor","Kitchen & Cooking","Bedroom & Bedding","Bathroom Accessories","Storage & Organization","Smart Home Devices","Garden & Outdoor"] },
  { g:"💄 Beauty",            items:["Skincare & Beauty","Hair Care","Makeup & Cosmetics","Men's Grooming","Fragrance & Perfume"] },
  { g:"💪 Health & Fitness",  items:["Fitness Equipment","Health Supplements","Yoga & Pilates","Sports & Outdoor Gear","Sports Nutrition"] },
  { g:"🐾 Pets",              items:["Dog Products","Cat Products","Pet Food & Treats","Pet Accessories & Grooming"] },
  { g:"👶 Baby & Kids",       items:["Baby Products","Kids Educational Toys","Baby Clothing & Accessories"] },
  { g:"💼 Office & Tech",     items:["Office Accessories","Electronics Accessories","Phone Accessories","Laptop & PC Accessories"] },
  { g:"🍽️ Food",             items:["Organic Food & Snacks","Coffee & Tea","Specialty Diet Food"] },
  { g:"🚗 Auto & Tools",      items:["Car Accessories","Tools & Hardware"] },
  { g:"👗 Fashion",           items:["Jewelry & Accessories","Bags & Luggage","Sunglasses & Eyewear"] },
];
const STEPS = [
  { icon:"⚡", text:"Initializing AI research agent..." },
  { icon:"🛒", text:"Discovering real Amazon brand storefronts..." },
  { icon:"🌐", text:"Visiting brand websites — extracting emails & phones..." },
  { icon:"📱", text:"Scanning Facebook & Instagram pages..." },
  { icon:"🎯", text:"Matching sellers to Ezuvex services..." },
  { icon:"✅", text:"Filtering — keeping only contactable leads..." },
];

/* ─────────────────────────────────────────────
   STORAGE (window.storage — artifact-safe)
───────────────────────────────────────────── */
async function stoLoad(key) {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : []; }
  catch { return []; }
}
async function stoSave(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

/* ─────────────────────────────────────────────
   API CALL  — correct browser headers
───────────────────────────────────────────── */
async function runSearch({ niche, country, count }) {
  const fetchN = Math.ceil(count * 1.6) + 4;

  const systemPrompt = `You are a REAL Amazon seller contact researcher for Ezuvex. Your job is to find VERIFIED contact information by actually searching the web — never guessing or fabricating.

MISSION: Find ${fetchN} real Amazon private-label sellers in "${niche}" on ${country.domain} (${country.name}).

━━━ EZUVEX SERVICES — match each seller ━━━
1. Complete Brand Launch — new brand, zero reviews, no storefront
2. Supplier Sourcing — poor quality, unstable supply
3. Listing Creation & Management — bad images, no A+ content, weak copy
4. SEO & Ranking — page 3+, no keyword strategy
5. PPC Campaigns & Management — high ACoS, wasted ad spend
6. Orders Management — FBA issues, inventory problems

━━━ HOW TO RESEARCH EACH BRAND ━━━

STEP 1 — Find real brands on Amazon:
  Search: site:${country.domain}/stores "${niche}"
  Search: ${niche} brand amazon ${country.name} private label

STEP 2 — Find their official website:
  Search: "[brand name]" official website
  Search: "[brand name]" site:com OR site:co.uk

STEP 3 — Visit the website to get real contact info:
  Go to their website → look at footer, contact page, about page
  Extract ONLY what you actually SEE there:
  • email address (only if literally written on the page)
  • phone number (only if literally written on the page)
  • Facebook link (only if there is a real facebook.com/... link on the site)
  • Instagram link (only if there is a real instagram.com/... link on the site)
  • LinkedIn link (only if there is a real linkedin.com/... link on the site)

STEP 4 — Verify social links separately:
  Search: "[brand name]" site:facebook.com
  Search: "[brand name]" site:instagram.com
  Only use a social URL if you found it in search results or on their website.

STEP 5 — Build the Amazon storefront link:
  • Search: "[brand name]" site:${country.domain}/stores
  • Use the exact URL from search results if found
  • Fallback: https://www.${country.domain}/s?k=[BrandName]&rh=p_4:[BrandName]

━━━ ABSOLUTE RULES — READ CAREFULLY ━━━

🚫 NEVER invent an email like "info@brandname.com" or "contact@brandname.com"
   → An email is ONLY valid if you saw it written on their actual website
🚫 NEVER invent a phone number
🚫 NEVER invent a Facebook/Instagram URL based on the brand name
   → A social URL is ONLY valid if you found it on their website OR in search results
🚫 NEVER guess or assume any contact info

✅ If you cannot find a real email after visiting the site → email: null
✅ If you cannot find their Facebook after searching → facebook: null
✅ null is CORRECT and HONEST — fake data is WRONG
✅ dataSource must list the ACTUAL URLs you searched/visited

PRIORITY: Hot = 2000+ reviews | Medium = 500–1999 | Low = under 500

RETURN RAW JSON ONLY — no markdown, no explanation:
{"leads":[{
  "brand":"RealBrandName",
  "initials":"RB",
  "niche":"${niche}",
  "country":"${country.name}",
  "domain":"${country.domain}",
  "storefrontURL":"https://www.${country.domain}/stores/RealBrand or search URL",
  "website":"https://realbrand.com or null",
  "contactName":"Name found on site or null",
  "email":"only@if.found.on.site or null",
  "phone":"+1234567890 only if found on site or null",
  "facebook":"https://facebook.com/realpage only if verified or null",
  "instagram":"https://instagram.com/realhandle only if verified or null",
  "linkedin":"url only if verified or null",
  "monthlyRevenue":45000,
  "monthlySpend":8000,
  "reviewCount":1847,
  "rating":4.3,
  "topASIN":"B0CXXXXXX",
  "priority":"Hot",
  "painPoint":"One-sentence specific diagnosis of their Amazon problem — Ezuvex service name",
  "recommendedServices":["SEO & Ranking"],
  "dataSource":"exact URLs visited: amazon.com/stores/X, realbrand.com/contact, facebook search"
}]}`;

  const userMessage = `Find ${fetchN} REAL Amazon ${niche} sellers on ${country.domain} (${country.name}).

For EACH brand you find:
1. Search Amazon storefronts for real ${niche} brands
2. Find their official website
3. VISIT the website — read the footer, contact page, about page
4. Extract ONLY what is LITERALLY WRITTEN on the page: email, phone, social links
5. Separately search "[brand] site:facebook.com" and "[brand] site:instagram.com"
6. Only include a social link if you actually found it — never guess

IMPORTANT: "contact@brandname.com" style emails are GUESSES — do NOT include unless you SAW that exact email on their website.

Only include leads with at least 1 VERIFIED contact. Return raw JSON.`;

  // Multi-turn agentic loop: keeps going until end_turn (up to 8 rounds)
  const messages = [{ role: "user", content: userMessage }];
  let lastTextBlocks = [];
  let rounds = 0;

  while (rounds < 8) {
    rounds++;
    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 16000,
        system: systemPrompt,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 35 }],
        messages,
      }),
    });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.error?.message || `API error ${resp.status}`);
    }

    const data = await resp.json();
    const contentBlocks = data.content || [];

    // Collect all text blocks from this turn
    const textBlocks = contentBlocks.filter(b => b.type === "text");
    if (textBlocks.length) lastTextBlocks = textBlocks;

    // If end_turn or no tool_use — done
    if (data.stop_reason === "end_turn" || !contentBlocks.some(b => b.type === "tool_use")) break;

    // Push assistant turn + tool results and loop
    messages.push({ role: "assistant", content: contentBlocks });
    const toolResults = contentBlocks
      .filter(b => b.type === "tool_use")
      .map(b => ({ type: "tool_result", tool_use_id: b.id, content: b.input?.query || "" }));
    messages.push({ role: "user", content: toolResults });
  }

  let raw = lastTextBlocks.map(b => b.text).join("").trim();
  raw = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();

  let parsed;
  try { parsed = JSON.parse(raw); }
  catch {
    // Try to find {"leads":[...]} anywhere in text
    const m = raw.match(/\{[\s\S]*?"leads"\s*:\s*\[[\s\S]*?\]/);
    if (m) {
      const candidate = m[0] + (m[0].trim().endsWith("}") ? "" : "}");
      try { parsed = JSON.parse(candidate); } catch {}
    }
    if (!parsed) {
      const m2 = raw.match(/\{[\s\S]*\}/);
      if (m2) try { parsed = JSON.parse(m2[0]); } catch {}
    }
  }
  if (!parsed?.leads?.length) throw new Error("No leads found. Try a different niche or country.");

  let ls = parsed.leads.filter(l => l.email || l.phone || l.facebook || l.instagram);
  if (!ls.length) throw new Error("Leads found but none had contact info. Try again.");
  if (ls.length > count) ls = ls.slice(0, count);
  ls.forEach((l, i) => { if (!l._id) l._id = Date.now() + i; });
  return ls;
}

/* ─────────────────────────────────────────────
   UTILS
───────────────────────────────────────────── */
const fmtRev    = n => n ? `$${Math.round(n / 1000)}K/mo` : "N/A";
const fmtSpend  = n => n ? `$${Number(n).toLocaleString()}/mo` : "N/A";
const fmtComm   = n => n ? `$${Math.round(n * 0.3).toLocaleString()}/mo` : "—";
const igFull    = v => !v ? null : v.startsWith("http") ? v : `https://instagram.com/${v.replace("@","")}`;
const fbFull    = v => !v ? null : v.startsWith("http") ? v : `https://facebook.com/${v}`;
const siteHost  = v => { try { return new URL(v.startsWith("http")?v:`https://${v}`).hostname; } catch { return v; } };
const storefront= l => l.storefrontURL || `https://www.${l.domain}/s?k=${encodeURIComponent(l.brand||"")}&rh=p_4:${encodeURIComponent(l.brand||"")}`;
const priStyle  = p => p === "Hot"    ? { bg:"#FFEBEE", color:"#C62828", icon:"🔥" }
                     : p === "Medium" ? { bg:"#FFF3E0", color:"#E65100", icon:"🟡" }
                                      : { bg:"#E3F2FD", color:"#1565C0", icon:"🔵" };

function copyText(t, cb) {
  navigator.clipboard.writeText(t).then(() => cb("✅ Copied!")).catch(() => cb("Copy failed"));
}
function toCSV(list) {
  const H = ["Brand","Niche","Country","Domain","Contact Name","Email","Phone","Website","Facebook","Instagram","LinkedIn","Revenue/mo","PPC Spend/mo","Reviews","Rating","ASIN","Storefront URL","Priority","Pain Point","Services","Source"];
  const R = list.map(l=>[l.brand,l.niche,l.country,l.domain,l.contactName||"",l.email||"",l.phone||"",l.website||"",l.facebook||"",l.instagram||"",l.linkedin||"",l.monthlyRevenue?`$${Math.round(l.monthlyRevenue/1000)}K`:"",l.monthlySpend?`$${l.monthlySpend}`:"",l.reviewCount||"",l.rating||"",l.topASIN||"",storefront(l),l.priority||"",l.painPoint||"",(l.recommendedServices||[]).join("; "),l.dataSource||""]);
  return [H,...R].map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
}
function toTSV(list) {
  const H = ["Brand","Niche","Country","Email","Phone","Facebook","Instagram","Revenue","PPC Spend","Reviews","Rating","Priority","Services","Storefront","Pain Point"];
  const R = list.map(l=>[l.brand,l.niche,l.country,l.email||"",l.phone||"",l.facebook||"",l.instagram||"",l.monthlyRevenue?`$${Math.round(l.monthlyRevenue/1000)}K`:"",l.monthlySpend?`$${l.monthlySpend}`:"",l.reviewCount||"",l.rating||"",l.priority||"",(l.recommendedServices||[]).join("; "),storefront(l),l.painPoint||""]);
  return [H,...R].map(r=>r.map(v=>String(v).replace(/\t/g," ")).join("\t")).join("\n");
}
function dlCSV(list, toast) {
  if (!list.length) { toast("No leads!"); return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff"+toCSV(list)],{type:"text/csv;charset=utf-8;"}));
  a.download = `ezuvex_leads_${new Date().toISOString().slice(0,10)}.csv`;
  a.click(); toast("✅ CSV downloaded!");
}
function cpSheets(list, toast) {
  if (!list.length) { toast("No leads!"); return; }
  navigator.clipboard.writeText(toTSV(list))
    .then(()=>toast("✅ Copied! Paste with Ctrl+V in Google Sheets"))
    .catch(()=>toast("Copy failed"));
}

/* ═════════════════════════════════════════════
   ROOT
═════════════════════════════════════════════ */
export default function App() {
  const [tab,       setTab]       = useState("finder");
  const [niche,     setNiche]     = useState("");
  const [cIdx,      setCIdx]      = useState(0);
  const [count,     setCount]     = useState(10);
  const [busy,      setBusy]      = useState(false);
  const [prog,      setProg]      = useState(0);
  const [step,      setStep]      = useState(0);
  const [leads,     setLeads]     = useState([]);
  const [saved,     setSaved]     = useState([]);
  const [err,       setErr]       = useState("");
  const [toast,     setToast]     = useState("");

  const toastT  = useRef(null);
  const progT   = useRef(null);
  const stepTs  = useRef([]);
  const resRef  = useRef(null);

  const C   = COUNTRIES[cIdx];
  const comm = saved.reduce((s,l)=>s+Math.round((l.monthlySpend||0)*.3),0);

  useEffect(()=>{ stoLoad("ez_leads_v4").then(setSaved); },[]);

  const toast_ = useCallback(msg => {
    setToast(msg); clearTimeout(toastT.current);
    toastT.current = setTimeout(()=>setToast(""),3200);
  },[]);

  /* ── search ── */
  const search = async () => {
    if (!niche) { toast_("⚠️ Select a product category first!"); return; }
    setBusy(true); setLeads([]); setErr(""); setProg(2); setStep(0);
    clearInterval(progT.current);
    progT.current = setInterval(()=>setProg(p=>{
      if(p<70) return p+0.45;
      if(p<85) return p+0.18;
      if(p<93) return p+0.06;
      return p+0.01; // very slow crawl after 93%, never reaches 100 until done
    }),500);
    stepTs.current.forEach(clearTimeout);
    stepTs.current = [
      setTimeout(()=>setStep(1),1400),
      setTimeout(()=>setStep(2),5500),
      setTimeout(()=>setStep(3),12000),
      setTimeout(()=>setStep(4),18000),
      setTimeout(()=>setStep(5),23000),
    ];
    try {
      const ls = await runSearch({ niche, country:C, count });
      clearInterval(progT.current); stepTs.current.forEach(clearTimeout);
      setProg(100); setStep(6); setLeads(ls);
      setTimeout(()=>{ setBusy(false); resRef.current?.scrollIntoView({behavior:"smooth"}); },400);
    } catch(e) {
      clearInterval(progT.current); stepTs.current.forEach(clearTimeout);
      setErr(e.message||"Search failed. Please try again."); setBusy(false);
    }
  };

  /* ── save ── */
  const saveLead = useCallback(lead => {
    setSaved(prev => {
      if (prev.some(s=>s._id===lead._id)) return prev;
      const next=[...prev,lead]; stoSave("ez_leads_v4",next); return next;
    }); toast_("✅ Lead saved!");
  },[toast_]);

  const saveAll = useCallback(()=>{
    setSaved(prev=>{
      const news=leads.filter(l=>!prev.some(s=>s._id===l._id));
      if(!news.length){toast_("All already saved!");return prev;}
      const next=[...prev,...news]; stoSave("ez_leads_v4",next);
      toast_(`✅ ${news.length} leads saved!`); return next;
    });
  },[leads,toast_]);

  const remove = useCallback(id=>{
    setSaved(prev=>{ const next=prev.filter(l=>l._id!==id); stoSave("ez_leads_v4",next); return next; });
    toast_("Removed.");
  },[toast_]);

  const clearAll_ = useCallback(()=>{
    if(!window.confirm("Clear all saved leads?"))return;
    setSaved([]); stoSave("ez_leads_v4",[]); toast_("Cleared.");
  },[toast_]);

  return (
    <div style={css.page}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes slideUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        select:focus,input:focus{border-color:#1D7A55!important;box-shadow:0 0 0 3px rgba(29,122,85,.1)!important;outline:none}
        a:hover{opacity:.85}
      `}</style>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Syne:wght@700;800&display=swap" rel="stylesheet"/>

      <div style={css.wrap}>

        {/* HEADER */}
        <header style={css.hdr}>
          <div style={css.hdrGlow}/>
          <div style={{display:"flex",alignItems:"center",gap:14,position:"relative",zIndex:1}}>
            <div style={css.logoRing}>
              <img src="https://lh3.googleusercontent.com/d/1XqM_V5gU_wCgI2RHgwh3sknWwc3zbccn" alt="Ezuvex"
                style={{width:"100%",height:"100%",objectFit:"cover"}}
                onError={e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}/>
              <span style={{display:"none",fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:800,color:"#85E5B8"}}>EZ</span>
            </div>
            <div>
              <h1 style={css.hdrTitle}>Amazon Lead Finder <span style={{color:"#85E5B8"}}>By Ezuvex</span></h1>
              <p style={css.hdrSub}>🤖 AI-powered · Live web research · Real contacts only</p>
              <div style={css.badge}>✨ Powered by Ezuvex Platform</div>
              <div style={css.emailLine}>✉️ evensjuel@gmail.com</div>
            </div>
          </div>
          <div style={{display:"flex",gap:7,position:"relative",zIndex:1,flexWrap:"wrap"}}>
            {[{n:leads.length,l:"Found"},{n:saved.length,l:"Saved"},{n:`$${(comm/1000).toFixed(0)}K`,l:"Est. Comm."}].map((s,i)=>(
              <div key={i} style={css.statBox}>
                <div style={{fontSize:19,fontWeight:700,color:"#fff",lineHeight:1}}>{s.n}</div>
                <div style={{fontSize:9,color:"#85E5B8",textTransform:"uppercase",letterSpacing:".07em",marginTop:3}}>{s.l}</div>
              </div>
            ))}
          </div>
        </header>

        {/* TABS */}
        <div style={css.tabs}>
          {[{id:"finder",icon:"🔍",label:"Lead Finder"},{id:"saved",icon:"💾",label:"Saved",badge:saved.length},{id:"guide",icon:"ℹ️",label:"Guide"}].map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)}
              style={{...css.tab,...(tab===t.id?css.tabOn:{})}}>
              {t.icon} {t.label}
              {t.badge>0&&<span style={css.tabBadge}>{t.badge}</span>}
            </button>
          ))}
        </div>

        {/* ── FINDER TAB ── */}
        {tab==="finder"&&<>
          <div style={css.card}>
            <h2 style={css.cardH}>🔍 Find Amazon Sellers — Real Contacts Only</h2>
            <p style={css.cardP}>AI agent visits real Amazon storefronts, crawls brand websites for emails & phones, searches social media, then identifies the exact Ezuvex service each seller needs most.</p>

            <div style={css.svcLbl}>🎯 Targeting leads for these Ezuvex services:</div>
            <div style={css.svcRow}>
              {SERVICES.map(s=><div key={s.name} style={css.svcPill}>{s.icon} {s.name}</div>)}
            </div>

            <div style={css.g3}>
              <Fld label="📂 Product Category">
                <select value={niche} onChange={e=>setNiche(e.target.value)} style={css.sel}>
                  <option value="">— Select Category —</option>
                  {NICHES.map(g=><optgroup key={g.g} label={g.g}>{g.items.map(n=><option key={n} value={n}>{n}</option>)}</optgroup>)}
                </select>
              </Fld>
              <Fld label="🌍 Country & Marketplace">
                <select value={cIdx} onChange={e=>setCIdx(+e.target.value)} style={css.sel}>
                  {COUNTRIES.map((c,i)=><option key={c.code} value={i}>{c.flag} {c.name} ({c.domain})</option>)}
                </select>
              </Fld>
              <Fld label="📊 Number of Leads">
                <select value={count} onChange={e=>setCount(+e.target.value)} style={css.sel}>
                  {[5,10,15,20,30].map(n=><option key={n} value={n}>{n} Leads</option>)}
                </select>
              </Fld>
            </div>

            <button onClick={search} disabled={busy}
              style={{...css.searchBtn,...(busy?{opacity:.55,cursor:"not-allowed"}:{})}}>
              {busy?<><Spin/> AI is live-researching Amazon...</>:<>🔍 Find Amazon Sellers &amp; Collect All Contacts</>}
            </button>
          </div>

          {busy&&(
            <div style={css.card}>
              <div style={{display:"flex",alignItems:"center",gap:10,fontSize:14,fontWeight:700,color:"#0B3D2E",marginBottom:16}}>
                <Spin color="#0B3D2E"/> AI agent is live-searching…
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:4,marginBottom:18}}>
                {STEPS.map((s,i)=>{
                  const done=i<step,active=i===step;
                  return(
                    <div key={i} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 12px",borderRadius:8,fontSize:12.5,
                      background:active?"#E0F5EC":"transparent",
                      opacity:done||active?1:.25,
                      fontWeight:active?600:done?500:400,
                      color:done?"#1D7A55":active?"#0B3D2E":"#0A1F14",
                      transition:"all .3s"}}>
                      <span style={{fontSize:15,flexShrink:0}}>{done?"✅":s.icon}</span>{s.text}
                    </div>
                  );
                })}
              </div>
              <div style={{background:"#E0F5EC",borderRadius:20,height:6,overflow:"hidden"}}>
                <div style={{height:"100%",background:"linear-gradient(90deg,#1D7A55,#2ECC8F)",borderRadius:20,transition:"width .5s ease",width:`${prog}%`}}/>
              </div>
              <div style={{fontSize:10.5,color:"#6B9980",textAlign:"right",marginTop:5}}>{Math.round(prog)}%</div>
            </div>
          )}

          {err&&<div style={{background:"#FFF3E0",border:"1.5px solid #FFB74D",borderRadius:10,padding:"14px 18px",fontSize:13,color:"#E65100",display:"flex",gap:8}}>⚠️ <span>{err}</span></div>}

          {leads.length>0&&!busy&&(
            <div ref={resRef} style={{animation:"slideUp .35s ease"}}>
              <div style={{...css.card,marginBottom:12}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
                  <div style={{fontSize:16,fontWeight:700,color:"#0B3D2E"}}>📊 {leads.length} real {niche} sellers — {C.flag} {C.name}</div>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    <Btn o onClick={saveAll}>💾 Save All</Btn>
                    <Btn sh onClick={()=>cpSheets(leads,toast_)}>📊 Copy → Sheets</Btn>
                    <Btn p onClick={()=>dlCSV(leads,toast_)}>📥 CSV</Btn>
                  </div>
                </div>
              </div>
              {leads.map((l,i)=><LC key={l._id||i} l={l} isSaved={saved.some(s=>s._id===l._id)} onSave={saveLead} toast={toast_}/>)}
            </div>
          )}
        </>}

        {/* ── SAVED TAB ── */}
        {tab==="saved"&&<>
          <div style={{...css.card,marginBottom:12}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
              <div style={{fontSize:16,fontWeight:700,color:"#0B3D2E"}}>💾 Saved Leads ({saved.length})</div>
              {saved.length>0&&(
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  <Btn d onClick={clearAll_}>🗑️ Clear All</Btn>
                  <Btn sh onClick={()=>cpSheets(saved,toast_)}>📊 Copy → Sheets</Btn>
                  <Btn p onClick={()=>dlCSV(saved,toast_)}>📥 CSV</Btn>
                </div>
              )}
            </div>
          </div>
          {saved.length===0
            ?<div style={css.card}><div style={{textAlign:"center",padding:"50px 20px"}}><div style={{fontSize:44,marginBottom:10}}>📭</div><div style={{fontSize:15,fontWeight:600,color:"#6B9980"}}>No saved leads yet</div><div style={{fontSize:12.5,color:"#94A3B8",marginTop:5}}>Search for sellers and save the best ones here</div></div></div>
            :saved.map((l,i)=><LC key={l._id||i} l={l} isSaved onRemove={remove} toast={toast_}/>)
          }
        </>}

        {/* ── GUIDE TAB ── */}
        {tab==="guide"&&<Guide/>}

      </div>

      {toast&&<div style={{position:"fixed",bottom:22,left:"50%",transform:"translateX(-50%)",background:"#0B3D2E",color:"#85E5B8",padding:"10px 22px",borderRadius:10,fontSize:13,fontWeight:600,boxShadow:"0 8px 32px rgba(8,35,25,.35)",zIndex:9999,pointerEvents:"none",whiteSpace:"nowrap",animation:"slideUp .2s ease"}}>{toast}</div>}
    </div>
  );
}

/* ═══════════════════════════════
   LEAD CARD
═══════════════════════════════ */
function LC({ l, isSaved, onSave, onRemove, toast }) {
  const [cpd, setCpd] = useState("");
  const cp = v => copyText(v, m=>{ setCpd(v); toast(m); setTimeout(()=>setCpd(""),2000); });
  const pc = priStyle(l.priority);
  const sUrl = storefront(l);
  const flag = COUNTRIES.find(c=>c.domain===l.domain)?.flag||"🌐";

  return (
    <div style={{background:"#fff",borderRadius:14,boxShadow:"0 2px 20px rgba(8,35,25,.07)",padding:"20px 22px",marginBottom:12,animation:"slideUp .3s ease"}}>

      {/* Head */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12,gap:10}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:40,height:40,background:"linear-gradient(135deg,#0B3D2E,#1D7A55)",borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",color:"#85E5B8",fontWeight:800,fontSize:13,flexShrink:0}}>
            {(l.initials||(l.brand||"XX").slice(0,2)).toUpperCase()}
          </div>
          <div>
            <div style={{fontWeight:700,fontSize:15,color:"#0A1F14"}}>{l.brand||"—"}</div>
            <div style={{fontSize:11.5,color:"#6B9980",marginTop:2}}>{l.niche||"—"} · {l.country||"—"}</div>
          </div>
        </div>
        <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
          {onSave&&!isSaved&&<Btn o onClick={()=>onSave(l)}>💾 Save</Btn>}
          {isSaved&&!onRemove&&<span style={{fontSize:11.5,color:"#1D7A55",fontWeight:600,padding:"7px 8px"}}>✅ Saved</span>}
          {onRemove&&<Btn d onClick={()=>onRemove(l._id)}>🗑️</Btn>}
        </div>
      </div>

      {/* Source */}
      <div style={{display:"inline-flex",alignItems:"center",gap:4,background:"#F0FDF4",border:"1px solid #D1EDE0",borderRadius:6,padding:"3px 9px",fontSize:10.5,color:"#1D7A55",fontWeight:600,marginBottom:10}}>
        ✅ Source: {l.dataSource||"Amazon + Web Search"}
      </div>

      {/* Tags */}
      <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:11}}>
        <span style={{padding:"3px 10px",borderRadius:6,fontSize:10.5,fontWeight:600,background:"#E0F5EC",color:"#0B3D2E"}}>{flag} {l.country} · {l.domain}</span>
        <span style={{padding:"3px 10px",borderRadius:6,fontSize:10.5,fontWeight:600,background:pc.bg,color:pc.color}}>{pc.icon} {l.priority||"Unknown"}</span>
        {l.reviewCount&&<span style={{padding:"3px 10px",borderRadius:6,fontSize:10.5,fontWeight:600,background:"#F3E5F5",color:"#6A1B9A"}}>⭐ {Number(l.reviewCount).toLocaleString()} reviews</span>}
      </div>

      {/* Amazon Link */}
      <a href={sUrl} target="_blank" rel="noopener noreferrer"
        style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7,background:"#FFF8E1",border:"1.5px solid #FFD54F",borderRadius:9,padding:"9px 14px",fontSize:12.5,fontWeight:600,color:"#E65100",textDecoration:"none",marginBottom:13}}>
        🛒 View Amazon Storefront / Brand Search ↗
      </a>

      {/* Metrics */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:7,marginBottom:13}}>
        {[
          {lbl:"Est. Revenue",   v:fmtRev(l.monthlyRevenue)},
          {lbl:"Est. PPC Spend", v:fmtSpend(l.monthlySpend)},
          {lbl:"Reviews · Rating",v:`${l.reviewCount?Number(l.reviewCount).toLocaleString():"—"} · ${l.rating?"⭐"+l.rating:"—"}`},
          {lbl:"Top ASIN",       v:l.topASIN,  link:l.topASIN?`https://www.${l.domain}/dp/${l.topASIN}`:null},
          {lbl:"Marketplace",    v:l.domain,   link:`https://www.${l.domain}`},
          {lbl:"Est. Commission 30%", v:fmtComm(l.monthlySpend), green:true},
        ].map((m,i)=>(
          <div key={i} style={{background:"#F8FBF9",border:"1px solid #E0F5EC",borderRadius:8,padding:"9px 11px"}}>
            <div style={{fontSize:9.5,color:"#6B9980",textTransform:"uppercase",letterSpacing:".05em",marginBottom:3}}>{m.lbl}</div>
            <div style={{fontSize:13,fontWeight:700,color:m.green?"#1D7A55":"#0A1F14"}}>
              {m.link?<a href={m.link} target="_blank" rel="noopener" style={{color:"#1D7A55",textDecoration:"none"}}>{m.v}</a>:m.v}
            </div>
          </div>
        ))}
      </div>

      {/* Contacts */}
      <div style={{background:"#F8FBF9",border:"1px solid #E0F5EC",borderRadius:10,padding:"13px 15px",marginBottom:12}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:9}}>
          <div style={{fontSize:10.5,fontWeight:700,color:"#0B3D2E",textTransform:"uppercase",letterSpacing:".06em"}}>📬 Contact Information</div>
          <div style={{fontSize:10,color:"#1D7A55",fontWeight:600,background:"#E0F5EC",border:"1px solid #BFE5D0",borderRadius:6,padding:"2px 8px"}}>
            ✅ Verified from website &amp; search
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
          <CRow icon="📧" label="Email"    val={l.email}       href={l.email?`mailto:${l.email}`:null} cp={cp} cpd={cpd}/>
          <CRow icon="📞" label="Phone"    val={l.phone}       href={l.phone?`tel:${l.phone}`:null}    cp={cp} cpd={cpd}/>
          <CRow icon="🌐" label="Website"  val={l.website?siteHost(l.website):null} href={l.website}   cp={cp} cpd={cpd} cpVal={l.website}/>
          <CRow icon="👤" label="Contact"  val={l.contactName} cp={cp} cpd={cpd}/>
          <CRow icon="📘" label="Facebook" val={l.facebook?"Facebook Page ↗":null} href={fbFull(l.facebook)} color="#1877F2" cp={cp} cpd={cpd} cpVal={l.facebook}/>
          <CRow icon="📸" label="Instagram" val={l.instagram?l.instagram.replace("https://instagram.com/","@"):null} href={igFull(l.instagram)} color="#E1306C" cp={cp} cpd={cpd} cpVal={l.instagram}/>
          <CRow icon="💼" label="LinkedIn" val={l.linkedin?"LinkedIn ↗":null} href={l.linkedin} color="#0A66C2" cp={cp} cpd={cpd} cpVal={l.linkedin}/>
        </div>
        <div style={{marginTop:10,paddingTop:9,borderTop:"1px solid #E0F5EC",fontSize:10.5,color:"#6B9980",lineHeight:1.5}}>
          <span style={{fontWeight:600,color:"#0B3D2E"}}>🔍 Researched from:</span> {l.dataSource||"Amazon storefront + brand website + social search"}
        </div>
      </div>

      {/* Pain point */}
      {l.painPoint&&(
        <div style={{background:"#FFF3E0",border:"1px solid #FFB74D",borderRadius:9,padding:"11px 14px",marginBottom:11}}>
          <div style={{fontSize:10.5,fontWeight:700,color:"#E65100",textTransform:"uppercase",marginBottom:5}}>⚠️ Why They Need Ezuvex Help</div>
          <div style={{fontSize:13,color:"#BF360C",lineHeight:1.55}}>{l.painPoint}</div>
        </div>
      )}

      {/* Services */}
      {(l.recommendedServices||[]).length>0&&(
        <div style={{display:"flex",gap:5,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{fontSize:10.5,fontWeight:700,color:"#6B9980",textTransform:"uppercase"}}>Recommended:</span>
          {(l.recommendedServices||[]).map(s=>(
            <span key={s} style={{padding:"3px 10px",background:"#FCE4EC",border:"1px solid #F8BBD0",borderRadius:20,fontSize:11,fontWeight:600,color:"#C62828"}}>{s}</span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Contact Row ── */
function CRow({ icon, label, val, href, color, cp, cpd, cpVal }) {
  const target = cpVal || val;
  return (
    <div style={{display:"flex",alignItems:"center",gap:7,fontSize:12,padding:"5px 0",borderBottom:"1px solid #F0FAF5"}}>
      <span style={{fontSize:13,flexShrink:0}}>{icon}</span>
      <span style={{fontSize:10,color:"#6B9980",fontWeight:700,width:56,flexShrink:0,textTransform:"uppercase",letterSpacing:".03em"}}>{label}</span>
      {val
        ?<div style={{display:"flex",alignItems:"center",gap:5,flex:1,minWidth:0}}>
          {href
            ?<a href={href} target="_blank" rel="noopener noreferrer" style={{color:color||"#1D7A55",textDecoration:"none",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontSize:12}}>{val}</a>
            :<span style={{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",color:"#0A1F14",fontSize:12}}>{val}</span>}
          {target&&<button onClick={()=>cp(target)}
            style={{background:"none",border:`1px solid ${cpd===target?"#2ECC8F":"#D1EDE0"}`,borderRadius:5,padding:"2px 6px",fontSize:9.5,cursor:"pointer",color:cpd===target?"#1D7A55":"#6B9980",fontFamily:"inherit",fontWeight:700,flexShrink:0}}>
            {cpd===target?"✓":"Copy"}
          </button>}
        </div>
        :<span style={{color:"#CBD5E1",fontStyle:"italic",fontSize:11,fontWeight:400}}>Not found on website</span>}
    </div>
  );
}

/* ── Guide ── */
function Guide() {
  return (
    <div style={{background:"#fff",borderRadius:14,boxShadow:"0 2px 20px rgba(8,35,25,.07)",padding:"26px 28px"}}>
      <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:20,color:"#0B3D2E",marginBottom:10}}>📖 Amazon Lead Finder — By Ezuvex</h2>
      <p style={{fontSize:13,color:"#2A5040",lineHeight:1.75,marginBottom:20}}>This AI agent uses <b>live web search</b> to find real Amazon private-label sellers, visits their websites to collect emails &amp; phones, searches social media, and identifies exactly which <b>Ezuvex service</b> they need most — so every outreach call has a specific, compelling opening.</p>
      <div style={{fontSize:13,fontWeight:700,color:"#0B3D2E",marginBottom:9}}>🎯 Ezuvex Services We Target</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:22}}>
        {SERVICES.map(s=><div key={s.name} style={{background:"#F0FDF4",border:"1px solid #D1EDE0",borderRadius:10,padding:"13px 15px"}}><div style={{fontSize:22,marginBottom:6}}>{s.icon}</div><div style={{fontWeight:700,fontSize:12.5,color:"#0B3D2E"}}>{s.name}</div></div>)}
      </div>
      <div style={{fontSize:13,fontWeight:700,color:"#0B3D2E",marginBottom:9}}>⚙️ How the AI Agent Works</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:22}}>
        {[
          {i:"🛒",t:"Amazon Discovery",d:"Searches real brand storefronts on Amazon in your niche & country."},
          {i:"🌐",t:"Website Crawl",d:"Finds brand website, visits contact/about page — extracts email & phone."},
          {i:"📱",t:"Social Scan",d:"Searches Facebook and Instagram for the brand's public pages."},
          {i:"🔗",t:"Real Storefront Link",d:"Builds the exact Amazon storefront URL or a targeted brand search link."},
          {i:"🎯",t:"Service Matching",d:"Analyzes each seller's presence to find the Ezuvex service they need most."},
          {i:"📊",t:"Google Sheets Export",d:"One click copies all data — paste directly in Google Sheets with Ctrl+V."},
        ].map(f=><div key={f.t} style={{background:"#EFF9F4",border:"1px solid #D1EDE0",borderRadius:10,padding:"13px 15px"}}><div style={{fontSize:22,marginBottom:6}}>{f.i}</div><div style={{fontWeight:700,fontSize:12.5,color:"#0B3D2E",marginBottom:4}}>{f.t}</div><div style={{fontSize:11.5,color:"#6B9980",lineHeight:1.5}}>{f.d}</div></div>)}
      </div>
      <div style={{fontSize:13,fontWeight:700,color:"#0B3D2E",marginBottom:9}}>💡 Outreach Tips</div>
      <div style={{background:"#FFFBEB",border:"1px solid #FDE68A",borderRadius:10,padding:"16px 18px",fontSize:13,lineHeight:1.85,color:"#2A5040"}}>
        {["Use the \"Why They Need Help\" field as your cold outreach opening line","Sellers with Facebook/Instagram = DM outreach — highest response rate","Email + Phone = direct call — best for closing deals fast","🔥 Hot priority sellers (2000+ reviews) have budget and urgency","⚠️ Amazon hides seller emails — AI finds them via brand websites & social media","If a contact shows \"Not found\" — the seller has no public info. This is accurate, not a bug."].map((t,i)=><div key={i} style={{marginBottom:4}}>• {t}</div>)}
      </div>
    </div>
  );
}

/* ── Micro components ── */
function Spin({color="#fff"}) {
  return <div style={{width:15,height:15,border:`2px solid ${color}30`,borderTopColor:color,borderRadius:"50%",animation:"spin .7s linear infinite",flexShrink:0}}/>;
}
function Fld({label,children}) {
  return <div><label style={{fontSize:11,fontWeight:700,color:"#2A5040",textTransform:"uppercase",letterSpacing:".07em",display:"block",marginBottom:5}}>{label}</label>{children}</div>;
}
function Btn({children,onClick,o,p,sh,d,style:ex={}}) {
  const base={padding:"7px 13px",borderRadius:8,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",display:"inline-flex",alignItems:"center",gap:4,whiteSpace:"nowrap",border:"none",transition:"all .15s",...ex};
  const v=o?{border:"1.5px solid #D1EDE0",background:"#fff",color:"#2A5040"}:p?{background:"linear-gradient(135deg,#0B3D2E,#134D39)",color:"#fff"}:sh?{border:"1.5px solid #A5D6A7",background:"#E8F5E9",color:"#1B5E20"}:d?{border:"1.5px solid #FFCDD2",background:"#FFF5F5",color:"#C62828"}:{};
  return <button onClick={onClick} style={{...base,...v}}>{children}</button>;
}

/* ── Styles ── */
const css = {
  page:{fontFamily:"'Plus Jakarta Sans',system-ui,sans-serif",background:"linear-gradient(180deg,#EFF9F4,#E0F5EC)",minHeight:"100vh",padding:14},
  wrap:{maxWidth:1000,margin:"0 auto",display:"flex",flexDirection:"column",gap:12},
  hdr:{background:"linear-gradient(135deg,#082319,#0B3D2E 55%,#0f5038)",borderRadius:14,padding:"20px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,position:"relative",overflow:"hidden",boxShadow:"0 6px 40px rgba(8,35,25,.3)"},
  hdrGlow:{position:"absolute",top:-100,right:-100,width:400,height:400,background:"radial-gradient(circle,rgba(46,204,143,.15) 0%,transparent 65%)",pointerEvents:"none"},
  logoRing:{width:52,height:52,borderRadius:"50%",border:"2px solid rgba(133,229,184,.4)",background:"rgba(255,255,255,.1)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 0 0 4px rgba(46,204,143,.15),0 4px 20px rgba(0,0,0,.25)",flexShrink:0,overflow:"hidden"},
  hdrTitle:{fontFamily:"'Syne',sans-serif",fontSize:20,color:"#fff",letterSpacing:"-.3px",lineHeight:1.2,margin:0},
  hdrSub:{fontSize:11,color:"#85E5B8",opacity:.8,margin:"3px 0 0"},
  badge:{display:"inline-flex",alignItems:"center",gap:4,background:"rgba(46,204,143,.12)",border:"1px solid rgba(46,204,143,.3)",borderRadius:20,padding:"3px 10px",fontSize:10,fontWeight:700,color:"#85E5B8",textTransform:"uppercase",marginTop:5},
  emailLine:{fontSize:11,color:"rgba(133,229,184,.75)",marginTop:3},
  statBox:{background:"rgba(255,255,255,.08)",border:"1px solid rgba(255,255,255,.12)",borderRadius:10,padding:"10px 14px",textAlign:"center",minWidth:70,backdropFilter:"blur(4px)"},
  tabs:{display:"flex",gap:3,background:"#fff",padding:4,borderRadius:10,width:"fit-content",boxShadow:"0 2px 16px rgba(8,35,25,.07)"},
  tab:{padding:"7px 16px",borderRadius:7,border:"none",background:"transparent",fontSize:12.5,fontWeight:600,color:"#2A5040",cursor:"pointer",display:"flex",alignItems:"center",gap:5,fontFamily:"inherit",transition:"all .15s"},
  tabOn:{background:"#0B3D2E",color:"#fff"},
  tabBadge:{background:"#2ECC8F",color:"#fff",borderRadius:8,padding:"1px 7px",fontSize:10},
  card:{background:"#fff",borderRadius:14,boxShadow:"0 2px 20px rgba(8,35,25,.07)",padding:"24px 26px"},
  cardH:{fontFamily:"'Syne',sans-serif",fontSize:17,color:"#0B3D2E",marginBottom:6},
  cardP:{fontSize:12.5,color:"#6B9980",marginBottom:18,lineHeight:1.65},
  svcLbl:{fontSize:10.5,fontWeight:700,color:"#6B9980",textTransform:"uppercase",letterSpacing:".06em",marginBottom:7},
  svcRow:{display:"flex",flexWrap:"wrap",gap:6,background:"linear-gradient(135deg,#EFF9F4,#E0F5EC)",border:"1px solid #D1EDE0",borderRadius:9,padding:"12px 14px",marginBottom:18},
  svcPill:{padding:"4px 11px",background:"#fff",border:"1px solid #9FD4B5",borderRadius:20,fontSize:11.5,fontWeight:500,color:"#0B3D2E",display:"flex",alignItems:"center",gap:4},
  g3:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:16},
  sel:{width:"100%",padding:"10px 34px 10px 12px",border:"1.5px solid #D1EDE0",borderRadius:9,fontSize:13.5,fontFamily:"inherit",background:`#F5FBF8 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236B9980' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 11px center`,color:"#0A1F14",appearance:"none",WebkitAppearance:"none",cursor:"pointer"},
  searchBtn:{width:"100%",padding:13,background:"linear-gradient(135deg,#0B3D2E,#134D39)",color:"#fff",border:"none",borderRadius:10,fontSize:14,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontFamily:"inherit",boxShadow:"0 4px 20px rgba(11,61,46,.2)"},
};
