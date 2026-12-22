/* Loaded by bookings.html: brings quoted rates into "Add booking" and "Customer bill".
   Uses the dashboard PIN, so set the same PIN in Quotes.gs. If anything fails, the dashboard works as before. */
(function(){
  let cache = [], at = 0, badPin = "";
  const ten = p => String(p || "").replace(/\D/g, "").slice(-10);
  const norm = s => String(s || "").toLowerCase().replace(/\b(pvt|private|ltd|limited|llp)\b/g, "").replace(/[^a-z0-9]/g, "");
  async function quotes(){
    if(!window.MAPO_QUOTES_URL || !PIN || PIN === badPin) return [];   // never retry a wrong PIN: it would lock the script
    if(Date.now() - at < 60000) return cache;
    try{ cache = (await window.mapoQuoteApi({ action: "load", key: PIN })).quotes; at = Date.now(); }catch(e){ if(e.message === "Wrong PIN.") badPin = PIN; console.log("Quotes:", e.message); }
    return cache;
  }
  // newest accepted quotation for this mobile or company; otherwise the newest sent one
  async function match(name, phone){
    const m = (await quotes()).filter(q => q.kind !== "bill" && (q.status === "Accepted" || q.status === "Sent") &&
      ((ten(phone).length === 10 && ten(q.phone) === ten(phone)) || (norm(name) && (norm(q.company) === norm(name) || norm(q.person) === norm(name)))));
    return m.filter(q => q.status === "Accepted").pop() || m.pop() || null;
  }
  function box(id, before){
    let el = document.getElementById(id);
    if(!el){ el = document.createElement("div"); el.id = id; el.className = "warn"; el.style.marginTop = "12px"; before.parentNode.insertBefore(el, before); }
    el.style.display = "none"; el.innerHTML = ""; return el;
  }
  function show(el, q, lines, use){
    el.style.display = "block";
    el.innerHTML = `<b>Quoted rates</b> · ${esc(q.number)} (${esc(q.status)}) · ${esc(q.company || q.person)}<br>`;
    lines.forEach(l => {
      const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.style.margin = "6px 6px 0 0";
      b.textContent = "Use " + money(l.rate) + " " + l.unit + " · " + l.desc; b.onclick = () => use(l); el.appendChild(b);
    });
  }
  const perTrip = q => (q.data.lines || []).filter(l => ["per trip", "per day", "fixed"].includes(l.unit) && parseFloat(l.rate) > 0);

  /* Add booking */
  async function onAdd(){
    const fare = document.getElementById("aFare"), el = box("qAdd", fare.previousElementSibling);
    const name = v("aName"), phone = v("aPhone"), q = await match(name, phone);
    if(!q || v("aName") !== name || !perTrip(q).length) return;
    show(el, q, perTrip(q), l => {
      const days = l.unit === "per day" && $("aMulti").checked ? mdDays("a") || 1 : 1;
      fare.value = l.rate * days;
    });
  }
  ["aName", "aPhone"].forEach(i => document.getElementById(i).addEventListener("change", onAdd));
  const openAddOld = window.openAdd;
  window.openAdd = function(){ openAddOld.apply(this, arguments); const el = document.getElementById("qAdd"); if(el) el.style.display = "none"; };

  /* Customer bill */
  function apply(q, l, e){
    const d = q.data, days = l.unit === "per day" ? Math.max(1, parseInt(e.days) || 1) : 1, fare = l.rate * days;
    const set = (id, x) => { if(parseFloat(x)) $(id).value = x; };
    set("bFare", fare); set("bPkgKm", d.pkgKm); set("bPkgHr", d.pkgHrs); set("bKmRate", d.kmRate); set("bHrRate", d.hrRate);
    [...$("bOther").querySelectorAll(".pp-row")].forEach(r => { if(/^GST /.test(r.querySelector(".bo-l").value)) r.remove(); });
    if(parseFloat(d.gst)) boAdd("GST " + d.gst + "% on quoted fare", Math.round(fare * d.gst) / 100);
    billCalc();
  }
  const openBillOld = window.openBill;
  window.openBill = async function(key){
    openBillOld.apply(this, arguments);
    const e = find(key); if(!e) return;
    const el = box("qBill", document.getElementById("bFields"));
    const q = await match(e.name, e.phone);
    if(!q || editing !== e || !perTrip(q).length) return;
    const lines = perTrip(q);
    show(el, q, lines, l => apply(q, l, e));
    // fill by itself only when there is no doubt: accepted, one possible rate, and no bill saved yet
    if(q.status === "Accepted" && lines.length === 1 && e.billStatus !== "Generated"){
      apply(q, lines[0], e);
      el.insertAdjacentHTML("beforeend", `<div style="margin-top:6px">✓ Filled from the quotation. Check before saving.</div>`);
    }
  };
})();
