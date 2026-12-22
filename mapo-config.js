/* Paste the /exec link of the NEW Quotes script between the quotes. */
window.MAPO_QUOTES_URL = "https://script.google.com/macros/s/AKfycbxvCzZpkLAtJ5o_UfMYfuF7Y0kRMNtYlwcUiQKmZnumVGBPjw4eGLjdvkybXBPLRQid/exec";";
/* Printed on quotations and bills */
window.MAPO_BUSINESS = {
  tagline: "Choice of professionals", area: "Vapi / Daman / Silvassa",
  phone: "+91 93132 68624", whatsapp: "919313268624",
  email: "mapocabs@gmail.com", website: "mapocabs.com", gstin: ""
};
window.mapoQuoteApi = async function(body){
  if(!window.MAPO_QUOTES_URL) throw new Error("Paste your Quotes script link into mapo-config.js first.");
  let j;
  try{
    const res = await fetch(window.MAPO_QUOTES_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
    j = await res.json();
  }catch(e){ throw new Error("Couldn't reach the Quotes script. Check the link in mapo-config.js, 'Who has access: Anyone', and your internet."); }
  if(j.status === "unauthorized") throw new Error("Wrong PIN.");
  if(j.status !== "ok") throw new Error(j.message || "Something went wrong.");
  return j;
};
