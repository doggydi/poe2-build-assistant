const $ = id => document.getElementById(id);
let guides = JSON.parse(localStorage.getItem("poe2-guides") || "[]");
$("difficulty").addEventListener("input", e => $("difficultyValue").textContent = `${e.target.value}/5`);
$("find").addEventListener("click", render);
$("clear").addEventListener("click", () => {
  if(confirm("Удалить импортированный каталог с этого устройства?")) {
    guides=[]; localStorage.removeItem("poe2-guides"); render();
    $("status").textContent="Каталог очищен.";
  }
});
$("jsonFile").addEventListener("change", async e => {
  const file=e.target.files[0]; if(!file) return;
  try {
    const data=JSON.parse(await file.text());
    if(!Array.isArray(data)) throw new Error("Ожидается JSON-массив билдов.");
    const normalized=data.map(g=>({...g,id:g.id||crypto.randomUUID()}));
    const known=new Set(guides.map(g=>g.id));
    guides.push(...normalized.filter(g=>!known.has(g.id)));
    localStorage.setItem("poe2-guides",JSON.stringify(guides));
    $("status").textContent=`Импортировано: ${normalized.length}. Всего в каталоге: ${guides.length}.`;
    render();
  } catch(err) {$("status").textContent=`Ошибка импорта: ${err.message}`;}
});
function score(g) {
  let s=0;
  if($("class").value==="Любой класс"||g.className===$("class").value)s+=4;
  if((g.playstyles||[]).includes($("style").value))s+=5;
  if(g.budget===$("budget").value)s+=3;
  if(Number(g.difficulty||5)<=Number($("difficulty").value))s+=2;
  if(g.patch)s+=1;
  if(g.verifiedAt)s+=2;
  return s;
}
function list(title,arr) {
  if(!arr?.length)return "";
  return `<h4>${title}</h4><ul>${arr.map(x=>`<li>${escapeHTML(x)}</li>`).join("")}</ul>`;
}
function escapeHTML(v) {
  return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function render() {
  const sorted=guides.filter(g=>!g.isDemo).map(g=>({...g,points:score(g)})).filter(g=>g.points>0).sort((a,b)=>b.points-a.points);
  $("count").textContent=sorted.length;
  $("results").innerHTML=sorted.length?sorted.map((g,i)=>`
    <article class="card">
      <h3>${escapeHTML(g.name)}</h3>
      <div class="meta">${escapeHTML(g.className)} · ${escapeHTML(g.ascendancy)} · ${g.points} баллов</div>
      <p>${escapeHTML(g.summary)}</p>
      <span class="tag">${escapeHTML(g.budget)}</span><span class="tag">Сложность ${escapeHTML(g.difficulty)}/5</span>
      <div class="meta">Патч: ${escapeHTML(g.patch||"не указан")} · ${escapeHTML(g.sourceName||"Источник не указан")}</div>
      <button class="secondary" onclick="toggleDetails('${g.id}')">Подробнее</button>
      <div class="details" id="details-${g.id}">
        ${list("Сильные стороны",g.strengths)}
        ${list("Слабые стороны",g.weaknesses)}
        ${list("План прокачки",g.levelPlan)}
        ${list("Навыки и камни",g.skills)}
        ${list("Экипировка",g.gear)}
        <p>Проверен: ${escapeHTML(g.verifiedAt||"дата не указана")}</p>
        ${g.sourceURL?`<p><a href="${escapeHTML(g.sourceURL)}" target="_blank" rel="noopener">Открыть оригинальный гайд ↗</a></p>`:""}
      </div>
    </article>`).join(""):`<div class="empty">Подходящих билдов нет. Импортируй каталог JSON с проверенными гайдами или измени фильтры.</div>`;
}
window.toggleDetails=id=>{const el=$(`details-${id}`);el.classList.toggle("open");};
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();