/* Moteur de clés + fiches espèces — aucune donnée dans ce fichier.
   data/index.json   : liste des clés ("cles") et des fiches ("especes")
   data/cles/*.json  : une clé par fichier
   data/especes/*.json : une fiche espèce par fichier (indépendante des clés)
   URLs : #/ (menu) · #/<cle> · #/<cle>/0.1.0 · #/especes · #/espece/<id> */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let LIB = [], SP = {};

async function getJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error(`${url} : HTTP ${r.status}`);
  return r.json();
}

/* Un résultat de clé peut être { "fiche": "id" } (renvoi vers une fiche espèce),
   éventuellement complété/surchargé par des champs locaux, ou être autonome. */
const resolve = r => r.fiche && SP[r.fiche] ? {...SP[r.fiche], ...r, id: r.fiche} : r;

function validate(k){
  const w = [];
  if(!k.id || !k.start || !k.nodes || !k.results) return [`Clé invalide (id/start/nodes/results requis)`];
  if(!k.nodes[k.start]) w.push(`[${k.id}] « start » (${k.start}) introuvable`);
  for(const [id,n] of Object.entries(k.nodes))
    for(const c of n.choices || [])
      if(!k.nodes[c.go] && !k.results[c.go]) w.push(`[${k.id}] ${id} → « ${c.go} » n’existe pas`);
  for(const [id,r] of Object.entries(k.results))
    if(r.fiche && !SP[r.fiche]) w.push(`[${k.id}] résultat ${id} : fiche « ${r.fiche} » introuvable`);
  return w;
}

async function init(){
  try{
    const idx = await getJSON("data/index.json");
    if(idx.titre){ document.title = idx.titre; $("title").textContent = idx.titre; }
    const warns = [];
    for(const f of idx.especes || []){
      try{ const s = await getJSON("data/especes/" + f); SP[s.id] = s; }
      catch(e){ warns.push("Fiche ignorée : " + e.message); }
    }
    for(const s of Object.values(SP))
      for(const o of s.similaires || []) if(!SP[o]) warns.push(`Fiche ${s.id} : similaire « ${o} » introuvable`);
    for(const f of idx.cles || []){
      try{ const k = await getJSON("data/cles/" + f); LIB.push(k); }
      catch(e){ warns.push("Clé ignorée : " + e.message); }
    }
    LIB.forEach(k => warns.push(...validate(k)));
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

/* contenu d'une fiche (utilisé dans la page espèce ET dans les résultats de clé) */
function sheet(s){
  const row = (l, v) => v ? `<p><b>${l} :</b> ${esc(v)}</p>` : "";
  const sim = (s.similaires || []).filter(o => SP[o]);
  return `<h2>${esc(s.nom)}</h2><i>${esc(s.latin)}</i>
    <div style="margin:10px 0">${gallery(s.imgs, s.imgLayout || "mosaique", true)}</div>
    <p>${esc(s.desc)}</p>
    ${row("Famille", s.famille)}${row("Type", s.type)}${row("Période de vol", s.periode)}${row("Habitat", s.habitat)}${row("Confusions possibles", s.confusions)}
    ${sim.length ? `<p class="links"><b>Espèces proches :</b> ` + sim.map(o => `<a href="#/espece/${esc(o)}">${esc(SP[o].nom)}</a>`).join("") + `</p>` : ""}`;
}

const caption = m => [m.legende || m.alt, m.credit && "© " + m.credit].filter(Boolean).join(" · ");

/* une grande image à la fois ; clic = plein écran avec légende et crédit */
function slider(imgs){
  if(!imgs?.length) return `<div class="slider vide">Pas d’illustration</div>`;
  return `<div class="slider">` + imgs.map((m,j) =>
    `<figure class="zoom" data-cap="${esc(caption(m))}"${j ? " hidden" : ""}><img loading="lazy" src="${esc(m.src)}" alt="${esc(m.alt || "")}"></figure>`).join("") +
    (imgs.length > 1 ? `<button class="nav prev" data-d="-1" aria-label="Image précédente">‹</button><button class="nav next" data-d="1" aria-label="Image suivante">›</button><span class="count">1/${imgs.length}</span>` : "") + `</div>`;
}

function route(){
  document.querySelector("main").classList.remove("wide");
  const [, a, b] = location.hash.split("/");
  $("back").onclick = () => history.back();
  if(a === "especes") return catalogue();
  if(a === "espece") return especePage(b);
  const key = LIB.find(k => k.id === a);
  if(!key) return menu();
  show(key, b ? b.split(".").map(Number) : []);
}

function menu(){
  $("meta").textContent = "Choisissez une clé";
  $("crumbs").innerHTML = "";
  $("back").disabled = $("reset").disabled = true;
  $("view").innerHTML = `<div class="keys">` + LIB.map(k =>
    `<a class="keybtn" href="#/${esc(k.id)}"><b>${esc(k.meta?.titre || k.id)}</b>
     <small>${esc(k.meta?.desc || "")} · ${Object.keys(k.nodes).length} questions · ${Object.keys(k.results).length} résultats</small></a>`
  ).join("") + `<a class="keybtn" href="#/especes"><b>📖 Parcourir les fiches espèces</b><small>${Object.keys(SP).length} fiches, accessibles sans clé</small></a></div>`;
}

function catalogue(){
  $("meta").textContent = "Fiches espèces";
  $("crumbs").innerHTML = ""; $("back").disabled = false; $("reset").disabled = true;
  $("view").innerHTML = `<input class="search" id="q" type="search" placeholder="Rechercher (nom, nom latin, famille…)"><div class="spgrid" id="list"></div>`;
  const all = Object.values(SP).sort((a,b) => a.nom.localeCompare(b.nom, "fr"));
  const draw = () => {
    const t = $("q").value.trim().toLowerCase();
    const l = all.filter(s => !t || [s.nom, s.latin, s.famille, s.type].join(" ").toLowerCase().includes(t));
    $("list").innerHTML = l.map(s => `<a class="spcard" href="#/espece/${esc(s.id)}">
      ${s.imgs?.[0] ? `<img loading="lazy" src="${esc(s.imgs[0].src)}" alt="">` : ""}
      <div><b>${esc(s.nom)}</b><small>${esc(s.latin)}</small></div></a>`).join("") || "<p>Aucune fiche trouvée.</p>";
  };
  $("q").oninput = draw; draw();
}

function especePage(id){
  const s = SP[id];
  $("crumbs").innerHTML = ""; $("back").disabled = false; $("reset").disabled = true;
  if(!s){ $("meta").textContent = ""; $("view").innerHTML = `<div class="card">Fiche « ${esc(id)} » introuvable.</div>`; return; }
  $("meta").textContent = "Fiche espèce";
  const inKeys = LIB.filter(k => Object.values(k.results).some(r => r.fiche === id));
  $("view").innerHTML = `<div class="card res"><span class="tag">Fiche espèce</span>${sheet(s)}
    ${inKeys.length ? `<p class="links"><b>Présente dans les clés :</b> ` + inKeys.map(k => `<a href="#/${esc(k.id)}">${esc(k.meta?.titre || k.id)}</a>`).join("") + `</p>` : ""}</div>`;
}

function show(key, idxs){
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
    const r = resolve(key.results[cur]);
    v.innerHTML = `<div class="card res"><span class="tag">Résultat</span>${sheet(r)}
      ${key.results[cur].fiche ? `<p class="links"><a href="#/espece/${esc(r.id)}">Ouvrir la fiche autonome →</a></p>` : ""}</div>`;
  } else if(key.nodes[cur]){
    const n = key.nodes[cur], some = n.choices.some(c => c.imgs?.length);
    document.querySelector("main").classList.add("wide");
    v.innerHTML = `<p class="q">${esc(n.q)}</p>
      ${n.imgs ? gallery(n.imgs, n.imgLayout || "bande", true) : ""}
      <div class="choices">` + n.choices.map((c,i) =>
        `<div class="choice">${some ? slider(c.imgs) : ""}<button data-i="${i}">${esc(c.t)}</button></div>`
      ).join("") + `</div>`;
    v.querySelectorAll(".choice > button").forEach(b => b.onclick = () => {
      location.hash = `${base}/${pathStr([...steps, {i: +b.dataset.i}])}`; scrollTo(0,0);
    });
    v.querySelectorAll(".nav").forEach(b => b.onclick = () => {
      const box = b.parentElement, f = [...box.querySelectorAll("figure")];
      const i = f.findIndex(x => !x.hidden), j = (i + +b.dataset.d + f.length) % f.length;
      f[i].hidden = true; f[j].hidden = false;
      box.querySelector(".count").textContent = `${j+1}/${f.length}`;
    });
  } else v.innerHTML = `<div class="card">Nœud introuvable : « ${esc(cur)} ».</div>`;
}

document.addEventListener("click", e => {
  const f = e.target.closest("figure.zoom"); if(!f) return;
  $("lb").innerHTML = `<img src="${esc(f.querySelector("img").getAttribute("src"))}" alt=""><p>${esc(f.dataset.cap || f.querySelector("figcaption")?.textContent)}</p>`;
  $("lb").style.display = "flex";
});
$("lb").onclick = () => $("lb").style.display = "none";
window.addEventListener("hashchange", route);
init();
