/* "Photo slides" panel inside admin.html */
(function(){
  const $ = id => document.getElementById(id);
  let slides = [], pin = "", editing = -1;
  const esc = s => escapeHtml(s == null ? "" : s);
  const api = body => window.mapoQuoteApi(Object.assign({ key: pin }, body));
  const msg = t => $("slMsg").textContent = t;

  $("slUnlock").onclick = async () => {
    pin = $("slPin").value.trim(); msg("Loading…");
    try{ slides = (await api({ action: "load" })).slides || []; $("slBody").style.display = "block"; msg(""); draw(); }
    catch(e){ msg(e.message); }
  };

  // shrink big phone photos before upload so the website stays fast
  function shrink(file){
    return new Promise((res, rej) => {
      const im = new Image(), url = URL.createObjectURL(file);
      im.onload = () => {
        const k = Math.min(1, 1920 / im.width), c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL("image/jpeg", .82).split(",")[1]);
      };
      im.onerror = () => rej(new Error("Couldn't read that photo. Use a JPG or PNG."));
      im.src = url;
    });
  }
  async function publish(next){
    await api({ action: "saveSlides", slides: next }); slides = next; draw();
  }
  function reset(){ editing = -1; ["slTitle", "slText", "slPrice", "slFile"].forEach(i => $(i).value = ""); $("slSave").textContent = "Add slide"; }
  $("slSave").onclick = async () => {
    const file = $("slFile").files[0], title = $("slTitle").value.trim();
    if(!title){ msg("Enter a title."); return; }
    if(editing < 0 && !file){ msg("Choose a photo."); return; }
    $("slSave").disabled = true; msg("Saving…");
    try{
      const image = file ? (await api({ action: "upload", data: await shrink(file) })).url : slides[editing].image;
      const s = { title, text: $("slText").value.trim(), price: $("slPrice").value.trim(), image, active: true };
      const next = slides.slice();
      if(editing < 0) next.push(s); else next[editing] = Object.assign({}, next[editing], s);
      await publish(next); reset(); msg("Saved. It is live on your website now.");
    }catch(e){ msg(e.message); }
    $("slSave").disabled = false;
  };
  function draw(){
    $("slList").innerHTML = slides.map((s, i) => `<div class="trip-item" style="gap:12px;flex-wrap:wrap">
      <img src="${esc(s.image)}" alt="" style="width:130px;aspect-ratio:16/9;object-fit:cover;border-radius:6px">
      <div style="flex:1;min-width:160px"><div class="ti-route">${esc(s.title)}${s.active === false ? " (hidden)" : ""}</div><div class="ti-meta">${esc([s.price, s.text].filter(Boolean).join(" · "))}</div></div>
      <div class="ti-actions"><button data-a="up" data-i="${i}">↑</button><button data-a="edit" data-i="${i}">Edit</button><button data-a="hide" data-i="${i}">${s.active === false ? "Show" : "Hide"}</button><button data-a="del" data-i="${i}">Delete</button></div></div>`).join("")
      || `<div class="empty">No slides yet.</div>`;
  }
  $("slList").onclick = async e => {
    const a = e.target.dataset.a; if(!a) return;
    const i = +e.target.dataset.i, next = slides.slice();
    if(a === "edit"){ editing = i; $("slTitle").value = next[i].title; $("slText").value = next[i].text || ""; $("slPrice").value = next[i].price || ""; $("slSave").textContent = "Save changes"; return; }
    if(a === "up"){ if(!i) return; [next[i - 1], next[i]] = [next[i], next[i - 1]]; }
    if(a === "hide") next[i] = Object.assign({}, next[i], { active: next[i].active === false });
    if(a === "del"){ if(!confirm("Delete this slide?")) return; next.splice(i, 1); }
    try{ await publish(next); reset(); msg("Saved."); }catch(err){ msg(err.message); }
  };
})();
