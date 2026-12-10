/* Moteur de clés dichotomiques — aucune donnée n'est écrite ici.
   Les clés vivent dans data/cles/*.json et sont listées dans data/index.json.
   URL : #/            -> menu des clés
         #/<id>        -> début de la clé
         #/<id>/0.1.0  -> chemin déjà parcouru (indices des choix) : partageable */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let LIB = [];

async function getJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error(`${url} : HTTP ${r.status}`);
  return r.json();
}

function validate(k){
  const w = [];
  if(!k.id || !k.start || !k.nodes || !k.results) return [`Clé invalide (id/start/nodes/results requis)`];
  if(!k.nodes[k.start]) w.push(`[${k.id}] « start » (${k.start}) introuvable`);
  for(const [id,n] of Object.entries(k.nodes))
    for(const c of n.choices || [])
      if(!k.nodes[c.go] && !k.results[c.go]) w.push(`[${k.id}] ${id} → « ${c.go} » n’existe pas`);
  return w;
}

async function init(){
  try{
    const idx = await getJSON("data/index.json");
    if(idx.titre){ document.title = idx.titre; $("title").textContent = idx.titre; }
    const warns = [];
    for(const f of idx.cles){
      try{ const k = await getJSON("data/cles/" + f); warns.push(...validate(k)); LIB.push(k); }
      catch(e){ warns.push("Fichier ignoré : " + e.message); }
    }
    $("warn").innerHTML = warns.map(esc).join("<br>");
    route();
  }catch(e){
    $("view").innerHTML = `<div class="card">Impossible de charger les données (${esc(e.message)}).<br>
      Ouvrez le site via un serveur web (voir README), pas en double-cliquant sur index.html.</div>`;
  }
}

function gallery(imgs, layout, zoom){
  if(!imgs || !imgs.length) return "";
  return `<div class="g ${layout || "grille"}">` + imgs.map(m =>
    `<figure class="${zoom ? "zoom" : ""}"><img loading="lazy" src="${esc(m.src)}" alt="${esc(m.alt || m.legende || "")}">` +
    `${m.legende ? `<figcaption>${esc(m.legende)}${m.credit ? " · © " + esc(m.credit) : ""}</figcaption>` : ""}</figure>`
  ).join("") + `</div>`;
}

function route(){
  const [, id, p] = location.hash.split("/");
  const key = LIB.find(k => k.id === id);
  if(!key) return menu();
  const idxs = p ? p.split(".").map(Number) : [];
  show(key, idxs);
}

function menu(){
  $("meta").textContent = "Choisissez une clé";
  $("crumbs").innerHTML = "";
  $("back").disabled = $("reset").disabled = true;
  $("view").innerHTML = `<div class="keys">` + LIB.map(k =>
    `<a class="keybtn" href="#/${esc(k.id)}"><b>${esc(k.meta?.titre || k.id)}</b>
     <small>${esc(k.meta?.desc || "")} · ${Object.keys(k.nodes).length} questions · ${Object.keys(k.results).length} résultats</small></a>`
  ).join("") + `</div>`;
}

function show(key, idxs){
  /* on rejoue le chemin ; si un indice est invalide, on s'arrête là */
  let cur = key.start, steps = [];
  for(const i of idxs){
    const c = key.nodes[cur]?.choices?.[i];
    if(!c) break;
    steps.push({node: cur, i}); cur = c.go;
  }
  const base = `#/${key.id}`, pathStr = a => a.map(s => s.i).join(".");
  $("meta").textContent = `${key.meta?.titre || key.id}${key.meta?.version ? " · v" + key.meta.version : ""}`;
  $("back").disabled = !steps.length; $("reset").disabled = false;
  $("back").onclick = () => location.hash = steps.length > 1 ? `${base}/${pathStr(steps.slice(0,-1))}` : base;
  $("reset").onclick = () => location.hash = base;
  $("crumbs").innerHTML = steps.map(s => `<li>${esc(key.nodes[s.node].q)} → <b>${esc(key.nodes[s.node].choices[s.i].t)}</b></li>`).join("");

  const v = $("view");
  if(key.results[cur]){
    const r = key.results[cur];
    v.innerHTML = `<div class="card res"><span class="tag">Résultat</span><h2>${esc(r.nom)}</h2><i>${esc(r.latin)}</i>
      <div style="margin:10px 0">${gallery(r.imgs, r.imgLayout || "mosaique", true)}</div>
      <p>${esc(r.desc)}</p>
      ${r.type ? `<p><b>Type :</b> ${esc(r.type)}</p>` : ""}${r.periode ? `<p><b>Période de vol :</b> ${esc(r.periode)}</p>` : ""}
      ${r.confusions ? `<p><b>Confusions possibles :</b> ${esc(r.confusions)}</p>` : ""}</div>`;
  } else if(key.nodes[cur]){
    const n = key.nodes[cur], lay = n.layout || "liste";
    v.innerHTML = `<div class="card"><p class="q">${esc(n.q)}</p>
      ${n.imgs ? `<div style="margin-bottom:12px">${gallery(n.imgs, n.imgLayout || "bande", true)}</div>` : ""}
      <div class="choices ${lay}">` + n.choices.map((c,i) =>
        `<button class="choice" data-i="${i}">${gallery(c.imgs, c.imgLayout || (lay === "liste" ? "unique" : "mosaique"), false)}<span>${esc(c.t)}</span></button>`
      ).join("") + `</div></div>`;
    v.querySelectorAll(".choice").forEach(b => b.onclick = () => {
      location.hash = `${base}/${pathStr([...steps, {i: +b.dataset.i}])}`; scrollTo(0,0);
    });
  } else v.innerHTML = `<div class="card">Nœud introuvable : « ${esc(cur)} ».</div>`;
}

/* visionneuse plein écran */
document.addEventListener("click", e => {
  const f = e.target.closest("figure.zoom"); if(!f) return;
  $("lb").innerHTML = `<img src="${f.querySelector("img").src}" alt="">`; $("lb").style.display = "flex";
});
$("lb").onclick = () => $("lb").style.display = "none";
window.addEventListener("hashchange", route);
init();
