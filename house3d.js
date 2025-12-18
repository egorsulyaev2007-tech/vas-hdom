(() => {
  const $ = (id) => document.getElementById(id);

  const stage = $("stage");
  const house = $("house");

  const areaEl = $("area");
  const wallHeightEl = $("wallHeight");
  const wallMaterialEl = $("wallMaterial");
  const foundationEl = $("foundation");
  const roofEl = $("roof");
  const qualityEl = $("quality");

  const wallHint = $("wallHint");
  const foundationHint = $("foundationHint");
  const roofHint = $("roofHint");

  const costWallsEl = $("costWalls");
  const costFoundationEl = $("costFoundation");
  const costRoofEl = $("costRoof");
  const costTotalEl = $("costTotal");
  const livePriceEl = $("livePrice");
  const calcNotesEl = $("calcNotes");

  const resetBtn = $("reset");

  // Данные
  const WALLS = [
    { id: "brick",   name: "Кирпич",    price: 29000, hint: "Прочно и долговечно." },
    { id: "aerated", name: "Газобетон", price: 22000, hint: "Тёплый и быстрый монтаж." },
    { id: "timber",  name: "Брус",     price: 26000, hint: "Комфортный микроклимат." },
    { id: "frame",   name: "Каркас",   price: 20000, hint: "Экономично и быстро." },
  ];

  const FOUNDATIONS = [
    { id: "strip", name: "Ленточный", price: 6200, hint: "Универсальный вариант.", color:"#3b3f46"},
    { id: "slab",  name: "Плита",     price: 8800, hint: "Надёжно, но дороже.",    color:"#424750"},
    { id: "piles", name: "Сваи",      price: 5200, hint: "Быстро и часто дешевле.", color:"#343a44"},
  ];

  // Крыша: двускатная бордовая, плоская серая
  const ROOFS = [
    { id: "gable", name: "Двускатная", price: 7200, hint: "2 ската + фронтоны + конёк.", color:"#7a1f2a"},
    { id: "flat",  name: "Плоская",    price: 5400, hint: "Минимализм.",                color:"#70757d"},
  ];

  const QUALITY = {
    base:     { k: 1.00, label: "Базовая" },
    standard: { k: 1.12, label: "Стандарт" },
    premium:  { k: 1.28, label: "Премиум" }
  };

  function fillSelect(select, items) {
    select.innerHTML = "";
    for (const it of items) {
      const opt = document.createElement("option");
      opt.value = it.id;
      opt.textContent = it.name;
      select.appendChild(opt);
    }
  }

  fillSelect(wallMaterialEl, WALLS);
  fillSelect(foundationEl, FOUNDATIONS);
  fillSelect(roofEl, ROOFS);

  wallMaterialEl.value = "aerated";
  foundationEl.value = "strip";
  roofEl.value = "gable";
  qualityEl.value = "standard";

  const PX_PER_M = 52;
  const clamp = (n,a,b)=>Math.max(a,Math.min(b,n));

  function setGeometryFromInputs() {
    const area = clamp(Number(areaEl.value || 90), 20, 400);
    const wallH_m = clamp(Number(wallHeightEl.value || 2.8), 2.2, 4.0);

    const side_m = Math.sqrt(area);
    const w = clamp(side_m * PX_PER_M, 160, 420);
    const d = clamp(side_m * PX_PER_M, 140, 420);
    const h = clamp(wallH_m * PX_PER_M, 115, 230);

    house.style.setProperty("--houseW", `${w}px`);
    house.style.setProperty("--houseD", `${d}px`);
    house.style.setProperty("--wallH", `${h}px`);

    const fh = clamp(34 + (area - 20) * 0.08, 34, 62);
    house.style.setProperty("--foundationH", `${fh}px`);
    house.style.setProperty("--roofT", `18px`);

    calcNotesEl.textContent = `Геометрия: сторона ≈ ${side_m.toFixed(1)} м; масштаб ${PX_PER_M}px/м.`;
  }

  function fmtRUB(n) {
    return Math.round(n).toLocaleString("ru-RU") + " ₽";
  }

  function recalc() {
    const area = clamp(Number(areaEl.value || 90), 20, 400);
    const wall = WALLS.find(x => x.id === wallMaterialEl.value) || WALLS[1];
    const fnd  = FOUNDATIONS.find(x => x.id === foundationEl.value) || FOUNDATIONS[0];
    const roof = ROOFS.find(x => x.id === roofEl.value) || ROOFS[0];
    const q = QUALITY[qualityEl.value] || QUALITY.standard;

    const cWalls = area * wall.price;
    const cFnd   = area * fnd.price;
    const cRoof  = area * roof.price;
    const total  = (cWalls + cFnd + cRoof) * q.k;

    costWallsEl.textContent = fmtRUB(cWalls);
    costFoundationEl.textContent = fmtRUB(cFnd);
    costRoofEl.textContent = fmtRUB(cRoof);
    costTotalEl.textContent = fmtRUB(total);
    livePriceEl.textContent = `Итого: ${fmtRUB(total)}`;

    wallHint.textContent = `${wall.hint} ~ ${wall.price.toLocaleString("ru-RU")} ₽/м²`;
    foundationHint.textContent = `${fnd.hint} ~ ${fnd.price.toLocaleString("ru-RU")} ₽/м²`;
    roofHint.textContent = `${roof.hint} ~ ${roof.price.toLocaleString("ru-RU")} ₽/м²`;

    house.dataset.wall = wall.id;
    house.dataset.foundation = fnd.id;
    house.dataset.roof = roof.id;

    house.style.setProperty("--foundationColor", fnd.color);
    house.style.setProperty("--roofColor", roof.color);
  }

  // 3D управление
  let isDown=false, lastX=0, lastY=0;
  let rotX=-18, rotY=28, zoom=1;

  function applyCamera(){
    house.style.setProperty("--rotX", `${rotX}deg`);
    house.style.setProperty("--rotY", `${rotY}deg`);
    house.style.setProperty("--zoom", `${zoom}`);
  }

  stage.addEventListener("pointerdown",(e)=>{
    isDown=true;
    stage.setPointerCapture(e.pointerId);
    lastX=e.clientX; lastY=e.clientY;
  });

  stage.addEventListener("pointermove",(e)=>{
    if(!isDown) return;
    const dx=e.clientX-lastX;
    const dy=e.clientY-lastY;
    lastX=e.clientX; lastY=e.clientY;
    rotY += dx*0.25;
    rotX -= dy*0.22;
    rotX = clamp(rotX, -75, 15);
    applyCamera();
  });

  stage.addEventListener("pointerup",()=>{isDown=false;});
  stage.addEventListener("pointercancel",()=>{isDown=false;});

  stage.addEventListener("wheel",(e)=>{
    e.preventDefault();
    const delta=Math.sign(e.deltaY);
    zoom += (delta>0 ? -0.06 : 0.06);
    zoom = clamp(zoom, 0.55, 1.55);
    applyCamera();
  },{passive:false});

  const onAnyChange = ()=>{ setGeometryFromInputs(); recalc(); };

  areaEl.addEventListener("input", onAnyChange);
  wallHeightEl.addEventListener("input", onAnyChange);
  wallMaterialEl.addEventListener("change", onAnyChange);
  foundationEl.addEventListener("change", onAnyChange);
  roofEl.addEventListener("change", onAnyChange);
  qualityEl.addEventListener("change", onAnyChange);

  resetBtn.addEventListener("click",()=>{
    areaEl.value="90";
    wallHeightEl.value="2.8";
    wallMaterialEl.value="aerated";
    foundationEl.value="strip";
    roofEl.value="gable";
    qualityEl.value="standard";
    rotX=-18; rotY=28; zoom=1;
    applyCamera();
    onAnyChange();
  });

  applyCamera();
  onAnyChange();
})();
