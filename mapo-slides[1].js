/* Photo slides for the customer page. Add to index.html where the slides should appear:
     <div id="mapo-slides"></div>
     <script src="mapo-config.js"></script><script src="mapo-slides.js"></script>                 */
(async function(){
  const root = document.getElementById("mapo-slides");
  if(!root || !window.MAPO_QUOTES_URL) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let slides = [];
  try{ slides = JSON.parse(localStorage.getItem("mapo_slides") || "[]"); }catch(e){}
  try{
    const j = await (await fetch(window.MAPO_QUOTES_URL + "?action=slides")).json();
    slides = j.slides || [];
    try{ localStorage.setItem("mapo_slides", JSON.stringify(slides)); }catch(e){}
  }catch(e){}
  slides = slides.filter(s => s.active !== false && /^(https:\/\/|[\w\-./ ]+\.(jpe?g|png|webp)$)/i.test(s.image));
  if(!slides.length) return;

  const css = document.createElement("style");
  css.textContent = `.ms{position:relative;margin:0 auto 48px;max-width:1200px;font-family:'Work Sans',sans-serif}
  .ms-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;border-radius:14px}
  .ms-track::-webkit-scrollbar{display:none}
  .ms-slide{position:relative;flex:0 0 100%;scroll-snap-align:start;aspect-ratio:16/9;background:#2A2825}
  .ms-slide img{width:100%;height:100%;object-fit:cover;display:block}
  .ms-cap{position:absolute;left:0;right:0;bottom:0;padding:48px 22px 20px;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.82))}
  .ms-cap h3{font:700 clamp(20px,3.6vw,38px) 'Barlow Condensed',sans-serif;text-transform:uppercase;margin:0}
  .ms-cap p{margin:4px 0 0;font-size:clamp(12px,1.6vw,16px)}
  .ms-cap b{color:#FFD23F;margin-right:12px;font-size:clamp(14px,2vw,20px)}
  .ms-cap a{display:inline-block;margin-top:8px;background:#FFD23F;color:#1C1B1A;padding:8px 16px;border-radius:6px;font-weight:600;text-decoration:none;font-size:13px}
  .ms-nav{position:absolute;top:45%;border:0;width:40px;height:40px;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:22px;cursor:pointer}
  .ms-dots{display:flex;justify-content:center;gap:7px;margin-top:10px}.ms-dots i{width:8px;height:8px;border-radius:50%;background:#8A8377;cursor:pointer}.ms-dots i.on{background:#FFD23F}
  @media(max-width:600px){.ms-slide{aspect-ratio:4/3}.ms-nav{display:none}.ms-cap{padding:36px 14px 12px}}`;
  document.head.appendChild(css);
  const wa = (window.MAPO_BUSINESS && window.MAPO_BUSINESS.whatsapp) || "";
  root.innerHTML = `<div class="ms"><div class="ms-track">${slides.map(s => `<div class="ms-slide"><img src="${esc(s.image)}" alt="${esc(s.title)}" loading="lazy">
      <div class="ms-cap"><h3>${esc(s.title)}</h3>${s.text ? `<p>${esc(s.text)}</p>` : ""}<p>${s.price ? `<b>${esc(s.price)}</b>` : ""}<a target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}?text=${encodeURIComponent("Hi mapocabs, I'm interested in: " + s.title)}">Book on WhatsApp</a></p></div></div>`).join("")}</div>
    ${slides.length > 1 ? `<button class="ms-nav" style="left:10px" aria-label="Previous">‹</button><button class="ms-nav" style="right:10px" aria-label="Next">›</button><div class="ms-dots">${slides.map(() => "<i></i>").join("")}</div>` : ""}</div>`;
  if(slides.length < 2) return;
  const track = root.querySelector(".ms-track"), dots = root.querySelectorAll(".ms-dots i"), navs = root.querySelectorAll(".ms-nav");
  const now = () => Math.round(track.scrollLeft / track.clientWidth);
  const go = i => track.scrollTo({ left: ((i + slides.length) % slides.length) * track.clientWidth, behavior: "smooth" });
  const mark = () => dots.forEach((d, i) => d.classList.toggle("on", i === now()));
  navs[0].onclick = () => go(now() - 1); navs[1].onclick = () => go(now() + 1);
  dots.forEach((d, i) => d.onclick = () => go(i));
  track.addEventListener("scroll", mark); mark();
  let pause = false;
  root.onpointerenter = root.ontouchstart = () => pause = true;
  root.onpointerleave = () => pause = false;
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => { if(!pause && !document.hidden) go(now() + 1); }, 5000);
})();
