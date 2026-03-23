import { useState, useEffect, useRef } from "react";

const T = {
  bg:"#F5F0E8", cream:"#EDE6D6", card:"#FAF7F2", border:"#D4C9B0",
  ink:"#1C1A14", dim:"#6B6455", gold:"#B8860B", goldBg:"#FFF8E7",
  red:"#C0392B", green:"#2E7D52", blue:"#1A4A7A", purple:"#5B2D8A", orange:"#B85000",
};

const DAYS_SHORT = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const DAY_KEYS   = ["dom","lun","mar","mie","jue","vie","sab"];
const PALETTE    = ["#1A4A7A","#2E7D52","#B8860B","#C0392B","#5B2D8A","#B85000","#1A7A6E","#7A1A4A","#4A7A1A","#2C2C2C"];
const EMOJIS     = ["💼","🌱","🏠","💰","🧘","📚","🎯","🔥","⚡","🏋️","🍎","✈️","🎨","🎵","💡","🤝","📊","🛁","🎮","🌿"];
const LEVELS     = [
  {min:0,    name:"Aprendiz",  icon:"○", index:0},
  {min:100,  name:"Constante", icon:"◐", index:1},
  {min:300,  name:"Enfocado",  icon:"●", index:2},
  {min:600,  name:"Ejecutor",  icon:"◈", index:3},
  {min:1000, name:"Maestro",   icon:"★", index:4},
  {min:2000, name:"Élite",     icon:"✦", index:5},
];

const DEFAULT_CATS = [
  { id:"cat1", name:"Laboral",   emoji:"💼", color:"#1A4A7A", pts:15,
    subs:[{id:"s1",name:"Reuniones"},{id:"s2",name:"Proyectos"},{id:"s3",name:"Admin"},{id:"s4",name:"Clientes"}] },
  { id:"cat2", name:"Personal",  emoji:"🌱", color:"#2E7D52", pts:10,
    subs:[{id:"s5",name:"Salud"},{id:"s6",name:"Ejercicio"},{id:"s7",name:"Aprendizaje"},{id:"s8",name:"Social"}] },
  { id:"cat3", name:"Hogar",     emoji:"🏠", color:"#B85000", pts:8,
    subs:[{id:"s9",name:"Limpieza"},{id:"s10",name:"Compras"},{id:"s11",name:"Mantenimiento"}] },
  { id:"cat4", name:"Finanzas",  emoji:"💰", color:"#B8860B", pts:12,
    subs:[{id:"s12",name:"Gastos"},{id:"s13",name:"Inversiones"},{id:"s14",name:"Ahorro"},{id:"s15",name:"Deudas"}] },
  { id:"cat5", name:"Bienestar", emoji:"🧘", color:"#5B2D8A", pts:10,
    subs:[{id:"s16",name:"Meditación"},{id:"s17",name:"Lectura"},{id:"s18",name:"Journaling"},{id:"s19",name:"Descanso"}] },
];

// ─── UTILS ───────────────────────────────────────────────────────────────────
function useLS(key, def) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : def; } catch { return def; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }, [key, v]);
  return [v, setV];
}

function getLevel(pts) {
  for (let i = LEVELS.length - 1; i >= 0; i--)
    if (pts >= LEVELS[i].min) return LEVELS[i];
  return LEVELS[0];
}

function todayKey() { return new Date().toISOString().split("T")[0]; }
function weekStart(d = new Date()) {
  const dt = new Date(d); dt.setDate(dt.getDate() - dt.getDay());
  return dt.toISOString().split("T")[0];
}
function addDays(dateStr, n) {
  const d = new Date(dateStr + "T12:00:00"); d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}
function taskAppearsOn(task, dateStr) {
  if (!task.startDate || dateStr < task.startDate) return false;
  const dayKey = DAY_KEYS[new Date(dateStr + "T12:00:00").getDay()];
  if (task.recurrence === "none")    return task.startDate === dateStr;
  if (task.recurrence === "daily")   return true;
  if (task.recurrence === "monthly") return new Date(task.startDate + "T12:00:00").getDate() === new Date(dateStr + "T12:00:00").getDate();
  if (task.recurrence === "weekly" || task.recurrence === "custom") return (task.recDays || []).includes(dayKey);
  return false;
}
function calcPts(task, cats) {
  const cat = cats.find(c => c.id === task.catId);  
  if (!cat) return 0;
  return task.priority === "alta" ? Math.round(cat.pts * 1.5) : cat.pts;
}

// ─── PRIMITIVES ──────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, maxWidth = 480 }) {
  return (
    <div onClick={onClose} style={{
      position:"fixed", inset:0, background:"rgba(28,26,20,0.6)",
      display:"flex", alignItems:"flex-end", justifyContent:"center", zIndex:300,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background:T.card, borderRadius:"20px 20px 0 0",
        padding:"28px 20px 40px", width:"100%", maxWidth,
        maxHeight:"90vh", overflowY:"auto",
        display:"flex", flexDirection:"column", gap:14,
        animation:"slideUp 0.25s ease",
      }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <span style={{ fontFamily:"'Playfair Display',serif", fontSize:20, color:T.ink }}>{title}</span>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:24, color:T.dim, cursor:"pointer", lineHeight:1, padding:"4px 8px" }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FL({ children }) {
  return <div style={{ fontSize:10, letterSpacing:2, color:T.dim, marginBottom:5 }}>{children}</div>;
}
function TI({ style, ...p }) {
  return <input style={{
    background:T.bg, border:`1px solid ${T.border}`, borderRadius:10,
    padding:"12px 14px", color:T.ink, fontSize:16, outline:"none", width:"100%",
    fontFamily:"'DM Sans',sans-serif", WebkitAppearance:"none", ...style,
  }} {...p} />;
}
function PBtn({ style, disabled, ...p }) {
  return <button style={{
    background:T.ink, border:"none", borderRadius:10, padding:"13px 20px",
    fontSize:15, cursor:disabled ? "not-allowed" : "pointer",
    fontFamily:"'DM Sans',sans-serif", fontWeight:600, color:T.bg,
    opacity:disabled ? 0.4 : 1, WebkitTapHighlightColor:"transparent", ...style,
  }} disabled={disabled} {...p} />;
}
function GBtn({ style, ...p }) {
  return <button style={{
    background:"transparent", border:`1px solid ${T.border}`, borderRadius:10,
    padding:"13px 20px", fontSize:15, cursor:"pointer",
    fontFamily:"'DM Sans',sans-serif", color:T.dim,
    WebkitTapHighlightColor:"transparent", ...style,
  }} {...p} />;
}

function DaySelector({ value = [], onChange }) {
  return (
    <div style={{ display:"flex", gap:6 }}>
      {DAY_KEYS.map((k, i) => (
        <button key={k} onClick={() => onChange(value.includes(k) ? value.filter(x => x !== k) : [...value, k])} style={{
          flex:1, height:38, borderRadius:8, border:"1px solid",
          borderColor:value.includes(k) ? T.ink : T.border,
          background:value.includes(k) ? T.ink : "transparent",
          color:value.includes(k) ? T.bg : T.dim,
          fontSize:11, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif",
          WebkitTapHighlightColor:"transparent",
        }}>{DAYS_SHORT[i]}</button>
      ))}
    </div>
  );
}

// ─── CONFETTI ─────────────────────────────────────────────────────────────────
function Confetti({ active }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active || !ref.current) return;
    const c = ref.current, ctx = c.getContext("2d");
    c.width = window.innerWidth; c.height = window.innerHeight;
    const pcs = Array.from({ length:50 }, () => ({
      x:Math.random() * c.width, y:-10,
      vx:(Math.random() - 0.5) * 5, vy:Math.random() * 4 + 2,
      col:["#B8860B","#2E7D52","#1A4A7A","#5B2D8A","#C0392B"][Math.floor(Math.random() * 5)],
      sz:Math.random() * 7 + 3, rot:Math.random() * 360,
    }));
    let fr;
    const draw = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      pcs.forEach(p => {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 180);
        ctx.fillStyle = p.col; ctx.fillRect(-p.sz/2, -p.sz/2, p.sz, p.sz);
        ctx.restore();
        p.x += p.vx; p.y += p.vy; p.rot += 4;
      });
      fr = requestAnimationFrame(draw);
    };
    draw();
    const t = setTimeout(() => cancelAnimationFrame(fr), 2000);
    return () => { cancelAnimationFrame(fr); clearTimeout(t); };
  }, [active]);
  if (!active) return null;
  return <canvas ref={ref} style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:999 }} />;
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
function Toast({ msg, pts, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2600); return () => clearTimeout(t); }, []);
  return (
    <div style={{
      position:"fixed", bottom:90, left:"50%", transform:"translateX(-50%)",
      background:T.ink, color:T.bg, borderRadius:12, padding:"13px 20px", fontSize:14,
      fontFamily:"'Playfair Display',serif", zIndex:998, boxShadow:"0 8px 32px rgba(0,0,0,0.3)",
      display:"flex", alignItems:"center", gap:10, animation:"toastIn 0.3s ease",
      whiteSpace:"nowrap", maxWidth:"90vw",
    }}>
      <span>✦</span>
      <span style={{ overflow:"hidden", textOverflow:"ellipsis" }}>{msg}</span>
      {pts && <span style={{ color:T.gold, fontWeight:700, flexShrink:0 }}>+{pts} pts</span>}
    </div>
  );
}

// ─── TASK MODAL ───────────────────────────────────────────────────────────────
function TaskModal({ cats, task, onSave, onClose }) {
  const [text,  setText]  = useState(task?.text || "");
  const [catId, setCatId] = useState(task?.catId || cats[0]?.id || "");
  const [subId, setSubId] = useState(task?.subId || "");
  const [prio,  setPrio]  = useState(task?.priority || "normal");
  const [rec,   setRec]   = useState(task?.recurrence || "none");
  const [days,  setDays]  = useState(task?.recDays || []);
  const [start, setStart] = useState(task?.startDate || todayKey());
  const [time,  setTime]  = useState(task?.time || "");

  const cat = cats.find(c => c.id === catId);
  const pts = cat ? (prio === "alta" ? Math.round(cat.pts * 1.5) : cat.pts) : 0;

  const submit = () => {
    if (!text.trim()) return;
    onSave({ id:task?.id || Date.now(), text, catId, subId, priority:prio, recurrence:rec, recDays:days, startDate:start, time, completions:task?.completions || {} });
    onClose();
  };

  return (
    <Modal title={task ? "Editar tarea" : "Nueva tarea"} onClose={onClose}>
      <div>
        <FL>TAREA</FL>
        <TI autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="¿Qué hay que hacer?" />
      </div>

      <div>
        <FL>CATEGORÍA</FL>
        <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
          {cats.map(c => (
            <button key={c.id} onClick={() => { setCatId(c.id); setSubId(""); }} style={{
              border:"1px solid", borderRadius:20, padding:"7px 14px", fontSize:13, cursor:"pointer",
              fontFamily:"'DM Sans',sans-serif", WebkitTapHighlightColor:"transparent",
              borderColor:catId === c.id ? c.color : T.border,
              background:catId === c.id ? c.color + "18" : "transparent",
              color:catId === c.id ? c.color : T.dim,
            }}>{c.emoji} {c.name}</button>
          ))}
        </div>
      </div>

      {cat?.subs?.length > 0 && (
        <div>
          <FL>SUBCATEGORÍA</FL>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            <button onClick={() => setSubId("")} style={{
              border:"1px solid", borderRadius:20, padding:"7px 14px", fontSize:13, cursor:"pointer",
              fontFamily:"'DM Sans',sans-serif", WebkitTapHighlightColor:"transparent",
              borderColor:subId === "" ? T.ink : T.border,
              background:subId === "" ? T.ink : "transparent",
              color:subId === "" ? T.bg : T.dim,
            }}>—</button>
            {cat.subs.map(s => (
              <button key={s.id} onClick={() => setSubId(s.id)} style={{
                border:"1px solid", borderRadius:20, padding:"7px 14px", fontSize:13, cursor:"pointer",
                fontFamily:"'DM Sans',sans-serif", WebkitTapHighlightColor:"transparent",
                borderColor:subId === s.id ? T.ink : T.border,
                background:subId === s.id ? T.ink : "transparent",
                color:subId === s.id ? T.bg : T.dim,
              }}>{s.name}</button>
            ))}
          </div>
        </div>
      )}

      <div style={{ display:"flex", gap:10 }}>
        <div style={{ flex:1 }}>
          <FL>PRIORIDAD</FL>
          <div style={{ display:"flex", gap:6 }}>
            {[["normal","Normal"],["alta","Alta ×1.5"]].map(([k, l]) => (
              <button key={k} onClick={() => setPrio(k)} style={{
                flex:1, border:"1px solid", borderRadius:10, padding:"10px 6px", fontSize:12, cursor:"pointer",
                fontFamily:"'DM Sans',sans-serif", fontWeight:600, WebkitTapHighlightColor:"transparent",
                borderColor:prio === k ? (k === "alta" ? T.red : T.green) : T.border,
                background:prio === k ? (k === "alta" ? T.red + "18" : T.green + "18") : "transparent",
                color:prio === k ? (k === "alta" ? T.red : T.green) : T.dim,
              }}>{l}</button>
            ))}
          </div>
        </div>
        <div style={{ flex:1 }}>
          <FL>HORA</FL>
          <TI type="time" value={time} onChange={e => setTime(e.target.value)} />
        </div>
      </div>

      <div>
        <FL>RECURRENCIA</FL>
        <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:10 }}>
          {[["none","Una vez"],["daily","Diaria"],["weekly","Semanal"],["monthly","Mensual"],["custom","Días específicos"]].map(([k, l]) => (
            <button key={k} onClick={() => setRec(k)} style={{
              border:"1px solid", borderRadius:20, padding:"7px 12px", fontSize:12, cursor:"pointer",
              fontFamily:"'DM Sans',sans-serif", WebkitTapHighlightColor:"transparent",
              borderColor:rec === k ? T.ink : T.border,
              background:rec === k ? T.ink : "transparent",
              color:rec === k ? T.bg : T.dim,
            }}>{l}</button>
          ))}
        </div>
        {(rec === "weekly" || rec === "custom") && (
          <div>
            <FL>DÍAS</FL>
            <DaySelector value={days} onChange={setDays} />
          </div>
        )}
      </div>

      <div>
        <FL>FECHA DE INICIO</FL>
        <TI type="date" value={start} onChange={e => setStart(e.target.value)} />
      </div>

      <div style={{ background:T.goldBg, border:`1px solid ${T.gold}44`, borderRadius:10, padding:"11px 14px", fontSize:13, color:T.gold, fontWeight:700 }}>
        Valor: {pts} puntos por completar
      </div>

      <div style={{ display:"flex", gap:10 }}>
        <GBtn style={{ flex:1 }} onClick={onClose}>Cancelar</GBtn>
        <PBtn style={{ flex:1 }} onClick={submit} disabled={!text.trim()}>{task ? "Guardar" : "Agregar"}</PBtn>
      </div>
    </Modal>
  );
}

// ─── TODAY ────────────────────────────────────────────────────────────────────
function TodayView({ tasks, cats, onToggle, onEdit, onDelete, onAdd }) {
  const [fc, setFc] = useState("all");
  const dk       = todayKey();
  const all      = tasks.filter(t => taskAppearsOn(t, dk));
  const filtered = fc === "all" ? all : all.filter(t => t.catId === fc);
  const done     = all.filter(t => t.completions?.[dk]).length;
  const pct      = all.length ? Math.round((done / all.length) * 100) : 0;

  return (
    <div style={{ paddingBottom:20 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
        <div>
          <div style={{ fontSize:11, letterSpacing:2, color:T.dim, marginBottom:2 }}>HOY</div>
          <div style={{ fontFamily:"'Playfair Display',serif", fontSize:20, color:T.ink, textTransform:"capitalize" }}>
            {new Date().toLocaleDateString("es-ES", { weekday:"long", day:"numeric", month:"long" })}
          </div>
        </div>
        <button onClick={onAdd} style={{
          background:T.ink, border:"none", borderRadius:12, padding:"10px 18px",
          color:T.bg, fontSize:14, fontWeight:600, cursor:"pointer",
          fontFamily:"'DM Sans',sans-serif", WebkitTapHighlightColor:"transparent",
        }}>+ Tarea</button>
      </div>

      <div style={{ background:T.cream, borderRadius:8, height:8, marginBottom:6, overflow:"hidden" }}>
        <div style={{ height:"100%", borderRadius:8, background:T.gold, width:`${pct}%`, transition:"width 0.5s" }} />
      </div>
      <div style={{ fontSize:12, color:T.dim, marginBottom:18 }}>{done} de {all.length} completadas · {pct}%</div>

      <div style={{ display:"flex", gap:6, overflowX:"auto", paddingBottom:4, marginBottom:16, WebkitOverflowScrolling:"touch" }}>
        {[{ id:"all", name:"Todas", emoji:"○", color:T.ink }, ...cats].map(c => (
          <button key={c.id} onClick={() => setFc(c.id)} style={{
            border:"1px solid", borderRadius:20, padding:"6px 14px", fontSize:12,
            cursor:"pointer", fontFamily:"'DM Sans',sans-serif", whiteSpace:"nowrap",
            flexShrink:0, WebkitTapHighlightColor:"transparent",
            background:fc === c.id ? (c.color || T.ink) : "transparent",
            color:fc === c.id ? T.bg : T.dim,
            borderColor:fc === c.id ? (c.color || T.ink) : T.border,
          }}>{c.emoji} {c.name}</button>
        ))}
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {filtered.length === 0 && (
          <div style={{ textAlign:"center", padding:"48px 20px", color:T.dim, fontSize:14 }}>
            <div style={{ fontSize:36, marginBottom:8 }}>○</div>
            Sin tareas. Tocá "+ Tarea" para comenzar.
          </div>
        )}
        {filtered.map(t => {
          const cat    = cats.find(c => c.id === t.catId);
          const sub    = cat?.subs?.find(s => s.id === t.subId);
          const isDone = !!t.completions?.[dk];
          const pts    = calcPts(t, cats);
          const recLbl = t.recurrence === "daily" ? "Diaria"
            : (t.recurrence === "weekly" || t.recurrence === "custom")
              ? (t.recDays || []).map(k => DAYS_SHORT[DAY_KEYS.indexOf(k)]).join("/")
              : t.recurrence === "monthly" ? "Mensual" : null;

          return (
            <div key={t.id} style={{
              background:T.card, border:`1px solid ${T.border}`, borderRadius:12,
              padding:"14px 14px", display:"flex", alignItems:"flex-start", gap:12,
              opacity:isDone ? 0.55 : 1, transition:"opacity 0.2s",
              borderLeft:`4px solid ${cat?.color || T.border}`,
            }}>
              <button onClick={() => onToggle(t.id, dk)} style={{
                width:26, height:26, borderRadius:7, border:`2px solid ${cat?.color || T.border}`,
                display:"flex", alignItems:"center", justifyContent:"center",
                cursor:"pointer", flexShrink:0, marginTop:1,
                background:isDone ? (cat?.color || T.border) : "transparent",
                WebkitTapHighlightColor:"transparent",
              }}>
                {isDone && <span style={{ color:"#fff", fontSize:12, fontWeight:700 }}>✓</span>}
              </button>

              <div style={{ flex:1, minWidth:0 }}>
                <div style={{
                  fontFamily:"'Playfair Display',serif", fontSize:15,
                  color:isDone ? T.dim : T.ink, textDecoration:isDone ? "line-through" : "none", marginBottom:6,
                  lineHeight:1.3,
                }}>{t.text}</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:5, alignItems:"center" }}>
                  {cat && <span style={{ background:cat.color + "18", color:cat.color, borderRadius:20, padding:"2px 8px", fontSize:11, fontWeight:600 }}>{cat.emoji} {cat.name}</span>}
                  {sub && <span style={{ background:T.cream, color:T.dim, borderRadius:20, padding:"2px 8px", fontSize:11 }}>{sub.name}</span>}
                  {t.time && <span style={{ fontSize:11, color:T.dim }}>⏰ {t.time}</span>}
                  {t.priority === "alta" && <span style={{ background:T.red + "18", color:T.red, borderRadius:20, padding:"2px 8px", fontSize:10, fontWeight:700 }}>ALTA</span>}
                  {recLbl && <span style={{ background:T.blue + "18", color:T.blue, borderRadius:20, padding:"2px 8px", fontSize:10 }}>↻ {recLbl}</span>}
                  <span style={{ background:T.goldBg, color:T.gold, borderRadius:20, padding:"2px 8px", fontSize:11, fontWeight:700, marginLeft:"auto" }}>+{pts} pts</span>
                </div>
              </div>

              <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                <button onClick={() => onEdit(t)} style={{ background:"none", border:`1px solid ${T.border}`, borderRadius:6, padding:"4px 8px", fontSize:12, color:T.dim, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>✎</button>
                <button onClick={() => onDelete(t.id)} style={{ background:"none", border:"none", fontSize:18, color:T.border, cursor:"pointer", lineHeight:1, WebkitTapHighlightColor:"transparent" }}>×</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── WEEK ─────────────────────────────────────────────────────────────────────
function WeekView({ tasks, cats, onToggle, onAdd }) {
  const [ws, setWs] = useState(weekStart());
  const days = Array.from({ length:7 }, (_, i) => addDays(ws, i));

  return (
    <div style={{ paddingBottom:20 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <div>
          <div style={{ fontSize:11, letterSpacing:2, color:T.dim, marginBottom:2 }}>SEMANA</div>
          <div style={{ fontFamily:"'Playfair Display',serif", fontSize:16, color:T.ink }}>
            {new Date(ws + "T12:00:00").toLocaleDateString("es-ES", { day:"numeric", month:"short" })}
            {" – "}
            {new Date(addDays(ws, 6) + "T12:00:00").toLocaleDateString("es-ES", { day:"numeric", month:"short" })}
          </div>
        </div>
        <div style={{ display:"flex", gap:6 }}>
          <button onClick={() => setWs(addDays(ws,-7))} style={{ background:"none", border:`1px solid ${T.border}`, borderRadius:8, padding:"7px 12px", fontSize:14, color:T.dim, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>←</button>
          <button onClick={() => setWs(weekStart())} style={{ background:"none", border:`1px solid ${T.border}`, borderRadius:8, padding:"7px 10px", fontSize:11, color:T.dim, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>Hoy</button>
          <button onClick={() => setWs(addDays(ws,7))} style={{ background:"none", border:`1px solid ${T.border}`, borderRadius:8, padding:"7px 12px", fontSize:14, color:T.dim, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>→</button>
          <button onClick={onAdd} style={{ background:T.ink, border:"none", borderRadius:8, padding:"7px 12px", color:T.bg, fontSize:13, fontWeight:600, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>+</button>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:5 }}>
        {days.map(dk => {
          const isToday  = dk === todayKey();
          const dayTasks = tasks.filter(t => taskAppearsOn(t, dk));
          const doneCnt  = dayTasks.filter(t => t.completions?.[dk]).length;
          const d        = new Date(dk + "T12:00:00");
          return (
            <div key={dk} style={{
              background:isToday ? T.goldBg : T.card,
              border:`1px solid ${isToday ? T.gold : T.border}`,
              borderRadius:10, padding:"8px 5px", minHeight:110,
            }}>
              <div style={{ fontSize:9, letterSpacing:1, color:isToday ? T.gold : T.dim, fontWeight:isToday ? 700 : 400, marginBottom:2, textAlign:"center" }}>
                {DAYS_SHORT[d.getDay()]}
              </div>
              <div style={{ fontFamily:"'Playfair Display',serif", fontSize:16, color:isToday ? T.gold : T.ink, marginBottom:5, textAlign:"center" }}>
                {d.getDate()}
              </div>
              {dayTasks.length > 0 && <div style={{ fontSize:9, color:T.dim, marginBottom:3, textAlign:"center" }}>{doneCnt}/{dayTasks.length}</div>}
              <div style={{ display:"flex", flexDirection:"column", gap:2 }}>
                {dayTasks.slice(0, 3).map(t => {
                  const cat    = cats.find(c => c.id === t.catId);
                  const isDone = !!t.completions?.[dk];
                  return (
                    <button key={t.id} onClick={() => onToggle(t.id, dk)} style={{
                      background:isDone ? (cat?.color || T.dim) + "33" : (cat?.color || T.dim) + "12",
                      border:`1px solid ${isDone ? (cat?.color || T.dim) : (cat?.color || T.dim) + "44"}`,
                      borderRadius:3, padding:"2px 3px", fontSize:9,
                      color:isDone ? (cat?.color || T.dim) : T.dim,
                      cursor:"pointer", textAlign:"left",
                      textDecoration:isDone ? "line-through" : "none",
                      fontFamily:"'DM Sans',sans-serif",
                      overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap",
                      WebkitTapHighlightColor:"transparent",
                    }}>
                      {cat?.emoji} {t.text}
                    </button>
                  );
                })}
                {dayTasks.length > 3 && <div style={{ fontSize:9, color:T.dim, textAlign:"center" }}>+{dayTasks.length - 3}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── REWARDS ──────────────────────────────────────────────────────────────────
function RewardsView({ points, rewards, onAddReward, onRedeem, onDeleteReward }) {
  const [show,  setShow]  = useState(false);
  const [name,  setName]  = useState("");
  const [cost,  setCost]  = useState(80);
  const [emoji, setEmoji] = useState("🎁");
  const RE = ["🎁","🍕","🎬","🧴","👟","✈️","🎮","📚","🍷","🛁","🎶","🏋️","🎨","🌴","🍦","🎭","🏆","💆","🛒","🎪"];

  const submit = () => {
    if (!name.trim()) return;
    onAddReward({ id:Date.now(), name, cost, emoji, redeemed:0 });
    setName(""); setCost(80); setShow(false);
  };

  return (
    <div style={{ paddingBottom:20 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div>
          <div style={{ fontSize:11, letterSpacing:2, color:T.dim, marginBottom:2 }}>TIENDA</div>
          <div style={{ fontFamily:"'Playfair Display',serif", fontSize:22, color:T.ink }}>Mis Recompensas</div>
        </div>
        <button onClick={() => setShow(true)} style={{ background:T.ink, border:"none", borderRadius:12, padding:"10px 18px", color:T.bg, fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif", WebkitTapHighlightColor:"transparent" }}>+ Nueva</button>
      </div>

      <div style={{ background:`linear-gradient(135deg,${T.ink} 0%,#2C2416 100%)`, borderRadius:16, padding:"20px", marginBottom:20, display:"flex", alignItems:"center" }}>
        <div>
          <div style={{ fontSize:10, color:"rgba(255,255,255,0.4)", letterSpacing:2 }}>PUNTOS DISPONIBLES</div>
          <div style={{ fontFamily:"'Playfair Display',serif", fontSize:42, color:T.gold, fontWeight:700, lineHeight:1.1 }}>{points.toLocaleString()}</div>
        </div>
        <div style={{ marginLeft:"auto", fontSize:44, opacity:0.15 }}>✦</div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10 }}>
        {rewards.length === 0 && (
          <div style={{ gridColumn:"1/-1", textAlign:"center", padding:"40px", color:T.dim, fontSize:14 }}>
            <div style={{ fontSize:32, marginBottom:8 }}>🎁</div>Creá tu primera recompensa.
          </div>
        )}
        {rewards.map(r => {
          const ok = points >= r.cost;
          return (
            <div key={r.id} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:"16px 14px", opacity:ok ? 1 : 0.72, position:"relative" }}>
              <div style={{ fontSize:32, marginBottom:8 }}>{r.emoji}</div>
              <div style={{ fontFamily:"'Playfair Display',serif", fontSize:14, color:T.ink, marginBottom:4, lineHeight:1.3 }}>{r.name}</div>
              <div style={{ fontSize:12, fontWeight:700, color:T.gold, marginBottom:10 }}>{r.cost.toLocaleString()} pts</div>
              {r.redeemed > 0 && <div style={{ fontSize:10, color:T.dim, marginBottom:8 }}>Canjeado {r.redeemed}×</div>}
              <button onClick={() => ok && onRedeem(r)} disabled={!ok} style={{
                width:"100%", padding:"9px 6px", borderRadius:8,
                border:`1px solid ${ok ? T.gold : T.border}`,
                background:ok ? T.goldBg : "transparent",
                color:ok ? T.gold : T.dim, fontWeight:700, fontSize:12,
                cursor:ok ? "pointer" : "not-allowed", fontFamily:"'DM Sans',sans-serif",
                WebkitTapHighlightColor:"transparent",
              }}>{ok ? "Canjear ✦" : `−${(r.cost - points).toLocaleString()}`}</button>
              <button onClick={() => onDeleteReward(r.id)} style={{ position:"absolute", top:8, right:8, background:"none", border:"none", color:T.border, cursor:"pointer", fontSize:16, lineHeight:1, WebkitTapHighlightColor:"transparent" }}>×</button>
            </div>
          );
        })}
      </div>

      {show && (
        <Modal title="Nueva recompensa" onClose={() => setShow(false)}>
          <div>
            <FL>ÍCONO</FL>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {RE.map(em => (
                <button key={em} onClick={() => setEmoji(em)} style={{
                  width:38, height:38, borderRadius:8, border:"1px solid",
                  borderColor:emoji === em ? T.gold : T.border,
                  background:emoji === em ? T.goldBg : "transparent", fontSize:20, cursor:"pointer",
                  WebkitTapHighlightColor:"transparent",
                }}>{em}</button>
              ))}
            </div>
          </div>
          <div><FL>NOMBRE</FL><TI autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Ej: Delivery, tarde libre..." /></div>
          <div><FL>COSTO EN PUNTOS</FL><TI type="number" value={cost} onChange={e => setCost(Number(e.target.value))} min={5} /></div>
          <div style={{ display:"flex", gap:10 }}>
            <GBtn style={{ flex:1 }} onClick={() => setShow(false)}>Cancelar</GBtn>
            <PBtn style={{ flex:1 }} onClick={submit} disabled={!name.trim()}>Crear</PBtn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── STATS ────────────────────────────────────────────────────────────────────
function StatsView({ tasks, cats, points, totalEarned, streakDays }) {
  const [ws, setWs] = useState(weekStart());
  const days    = Array.from({ length:7 }, (_, i) => addDays(ws, i));
  const lvl     = getLevel(totalEarned);
  const nxt     = LEVELS[lvl.index + 1];
  const nxtInfo = nxt ? { next:nxt, pct:Math.min(((totalEarned - lvl.min) / (nxt.min - lvl.min)) * 100, 100), rem:nxt.min - totalEarned } : null;
  const weekPts = days.reduce((s, dk) => s + tasks.filter(t => t.completions?.[dk]).reduce((a, t) => a + calcPts(t, cats), 0), 0);
  const byCat   = cats.map(c => ({ ...c, total:tasks.filter(t => t.catId === c.id).length, done:tasks.filter(t => t.catId === c.id && t.completions?.[todayKey()]).length }));

  return (
    <div style={{ paddingBottom:20 }}>
      <div style={{ fontSize:11, letterSpacing:2, color:T.dim, marginBottom:2 }}>ESTADÍSTICAS</div>
      <div style={{ fontFamily:"'Playfair Display',serif", fontSize:22, color:T.ink, marginBottom:20 }}>Mi Progreso</div>

      <div style={{ background:`linear-gradient(135deg,${T.ink},#2C2416)`, borderRadius:16, padding:"20px", marginBottom:14, display:"flex", gap:16, alignItems:"center" }}>
        <div style={{ fontSize:48, lineHeight:1 }}>{lvl.icon}</div>
        <div style={{ flex:1 }}>
          <div style={{ fontSize:10, color:"rgba(255,255,255,0.4)", letterSpacing:2 }}>NIVEL</div>
          <div style={{ fontFamily:"'Playfair Display',serif", fontSize:24, color:T.gold, fontWeight:700 }}>{lvl.name}</div>
          <div style={{ fontSize:11, color:"rgba(255,255,255,0.4)", marginTop:2 }}>{totalEarned.toLocaleString()} pts totales</div>
          {nxtInfo && (
            <div style={{ marginTop:8 }}>
              <div style={{ background:"rgba(255,255,255,0.1)", borderRadius:4, height:5, overflow:"hidden" }}>
                <div style={{ height:"100%", background:T.gold, width:`${nxtInfo.pct}%`, borderRadius:4 }} />
              </div>
              <div style={{ fontSize:10, color:"rgba(255,255,255,0.35)", marginTop:2 }}>{nxtInfo.rem} pts → "{nxtInfo.next.name}"</div>
            </div>
          )}
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:14 }}>
        {[
          { l:"Puntos", v:points.toLocaleString(), ic:"✦", col:T.gold },
          { l:"Semana",  v:`${weekPts}`,             ic:"📅", col:T.blue },
          { l:"Racha",   v:`${streakDays}d`,          ic:"🔥", col:T.red  },
        ].map(s => (
          <div key={s.l} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:10, padding:"12px 8px", textAlign:"center" }}>
            <div style={{ fontSize:18, marginBottom:3 }}>{s.ic}</div>
            <div style={{ fontFamily:"'Playfair Display',serif", fontSize:18, fontWeight:700, color:s.col }}>{s.v}</div>
            <div style={{ fontSize:9, color:T.dim, letterSpacing:1 }}>{s.l.toUpperCase()}</div>
          </div>
        ))}
      </div>

      <div style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:"16px", marginBottom:14 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
          <div style={{ fontSize:11, letterSpacing:2, color:T.dim }}>POR DÍA</div>
          <div style={{ display:"flex", gap:5 }}>
            {[["←", () => setWs(addDays(ws,-7))],["•", () => setWs(weekStart())],["→", () => setWs(addDays(ws,7))]].map(([l, fn]) => (
              <button key={l} onClick={fn} style={{ background:"none", border:`1px solid ${T.border}`, borderRadius:6, padding:"3px 8px", fontSize:12, color:T.dim, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>{l}</button>
            ))}
          </div>
        </div>
        <div style={{ display:"flex", gap:6, alignItems:"flex-end", height:70 }}>
          {days.map(dk => {
            const tot  = tasks.filter(t => taskAppearsOn(t, dk)).length;
            const done = tasks.filter(t => t.completions?.[dk]).length;
            const h    = tot ? Math.max(8, Math.round((done / tot) * 60)) : 4;
            const isT  = dk === todayKey();
            const d    = new Date(dk + "T12:00:00");
            return (
              <div key={dk} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                <div style={{ fontSize:9, color:T.dim }}>{done || ""}</div>
                <div style={{ width:"100%", height:h, background:isT ? T.gold : T.blue + "55", borderRadius:3, minHeight:4 }} />
                <div style={{ fontSize:9, color:isT ? T.gold : T.dim, fontWeight:isT ? 700 : 400 }}>{DAYS_SHORT[d.getDay()]}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:"16px" }}>
        <div style={{ fontSize:11, letterSpacing:2, color:T.dim, marginBottom:12 }}>POR CATEGORÍA (HOY)</div>
        {byCat.map(c => (
          <div key={c.id} style={{ marginBottom:10 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
              <span style={{ fontSize:13, color:T.ink }}>{c.emoji} {c.name}</span>
              <span style={{ fontSize:11, color:T.dim }}>{c.done}/{c.total}</span>
            </div>
            <div style={{ background:T.cream, borderRadius:4, height:5, overflow:"hidden" }}>
              <div style={{ height:"100%", borderRadius:4, background:c.color, width:c.total ? `${(c.done / c.total) * 100}%` : "0%", transition:"width 0.5s" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
function NotifsView({ tasks, cats }) {
  const [perm,      setPerm]      = useState(typeof Notification !== "undefined" ? Notification.permission : "default");
  const [reminders, setReminders] = useLS("ax3_reminders", []);
  const [show,      setShow]      = useState(false);
  const [selTask,   setSelTask]   = useState("");
  const [selTime,   setSelTime]   = useState("08:00");

  const reqPerm = async () => {
    if (typeof Notification === "undefined") return;
    setPerm(await Notification.requestPermission());
  };

  const addRem = () => {
    if (!selTask) return;
    setReminders(p => [...p, { id:Date.now(), taskId:Number(selTask), time:selTime }]);
    setSelTask(""); setShow(false);
  };

  useEffect(() => {
    if (perm !== "granted") return;
    const iv = setInterval(() => {
      const now  = new Date();
      const hhmm = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
      reminders.forEach(r => {
        if (r.time !== hhmm) return;
        const t = tasks.find(x => x.id === r.taskId);
        if (t && taskAppearsOn(t, todayKey()) && !t.completions?.[todayKey()])
          new Notification("AXIS — Recordatorio", { body:t.text });
      });
    }, 60000);
    return () => clearInterval(iv);
  }, [perm, reminders, tasks]);

  const todayList = tasks.filter(t => taskAppearsOn(t, todayKey()));

  return (
    <div style={{ paddingBottom:20 }}>
      <div style={{ fontSize:11, letterSpacing:2, color:T.dim, marginBottom:2 }}>RECORDATORIOS</div>
      <div style={{ fontFamily:"'Playfair Display',serif", fontSize:22, color:T.ink, marginBottom:20 }}>Notificaciones</div>

      {perm !== "granted" ? (
        <div style={{ background:T.goldBg, border:`1px solid ${T.gold}55`, borderRadius:12, padding:"24px", textAlign:"center", marginBottom:20 }}>
          <div style={{ fontSize:36, marginBottom:8 }}>🔔</div>
          <div style={{ fontFamily:"'Playfair Display',serif", fontSize:18, color:T.ink, marginBottom:8 }}>Activar notificaciones</div>
          <div style={{ fontSize:13, color:T.dim, marginBottom:16, lineHeight:1.5 }}>Recibí alertas en el momento que programes para cada tarea.</div>
          <button onClick={reqPerm} style={{ background:T.goldBg, border:`1px solid ${T.gold}`, borderRadius:10, padding:"12px 22px", fontSize:14, color:T.gold, fontWeight:700, cursor:"pointer", fontFamily:"'DM Sans',sans-serif", WebkitTapHighlightColor:"transparent" }}>
            Permitir notificaciones
          </button>
        </div>
      ) : (
        <div style={{ background:"#2E7D5218", border:`1px solid ${T.green}44`, borderRadius:10, padding:"12px 16px", marginBottom:20, display:"flex", gap:10, alignItems:"center" }}>
          <span style={{ color:T.green, fontSize:18 }}>✓</span>
          <span style={{ fontSize:13, color:T.green, fontWeight:600 }}>Notificaciones activas</span>
        </div>
      )}

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <div style={{ fontSize:13, fontWeight:600, color:T.ink }}>Configurados ({reminders.length})</div>
        {perm === "granted" && <button onClick={() => setShow(true)} style={{ background:T.ink, border:"none", borderRadius:10, padding:"9px 16px", color:T.bg, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif", WebkitTapHighlightColor:"transparent" }}>+ Agregar</button>}
      </div>

      {reminders.length === 0 ? (
        <div style={{ textAlign:"center", padding:"36px", color:T.dim, fontSize:14 }}>
          <div style={{ fontSize:28, marginBottom:8 }}>🔕</div>Sin recordatorios.
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {reminders.map(r => {
            const t   = tasks.find(x => x.id === r.taskId);
            const cat = t ? cats.find(c => c.id === t.catId) : null;
            return (
              <div key={r.id} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:10, padding:"13px 14px", display:"flex", alignItems:"center", gap:12 }}>
                <span style={{ fontSize:22 }}>⏰</span>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:14, color:T.ink, fontFamily:"'Playfair Display',serif" }}>{t?.text || "Tarea eliminada"}</div>
                  <div style={{ fontSize:12, color:T.dim, marginTop:2 }}>{cat && `${cat.emoji} ${cat.name} · `}{r.time} hs</div>
                </div>
                <button onClick={() => setReminders(p => p.filter(x => x.id !== r.id))} style={{ background:"none", border:"none", fontSize:20, color:T.border, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>×</button>
              </div>
            );
          })}
        </div>
      )}

      {show && (
        <Modal title="Nuevo recordatorio" onClose={() => setShow(false)}>
          <div>
            <FL>TAREA</FL>
            <select value={selTask} onChange={e => setSelTask(e.target.value)} style={{ background:T.bg, border:`1px solid ${T.border}`, borderRadius:10, padding:"12px 14px", color:T.ink, fontSize:15, outline:"none", width:"100%", fontFamily:"'DM Sans',sans-serif", WebkitAppearance:"none" }}>
              <option value="">Seleccioná una tarea...</option>
              {todayList.map(t => {
                const cat = cats.find(c => c.id === t.catId);
                return <option key={t.id} value={t.id}>{cat?.emoji} {t.text}</option>;
              })}
            </select>
          </div>
          <div><FL>HORA</FL><TI type="time" value={selTime} onChange={e => setSelTime(e.target.value)} /></div>
          <div style={{ display:"flex", gap:10 }}>
            <GBtn style={{ flex:1 }} onClick={() => setShow(false)}>Cancelar</GBtn>
            <PBtn style={{ flex:1 }} onClick={addRem} disabled={!selTask}>Guardar</PBtn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── SETTINGS ─────────────────────────────────────────────────────────────────
function SettingsView({ cats, setCats }) {
  const [editId,  setEditId]  = useState(null);
  const [addSub,  setAddSub]  = useState(null);
  const [subName, setSubName] = useState("");
  const [newName, setNewName] = useState("");
  const [newEmoji,setNewEmoji]= useState("🎯");
  const [newColor,setNewColor]= useState(PALETTE[0]);
  const [newPts,  setNewPts]  = useState(10);

  const upd    = (id, p) => setCats(prev => prev.map(c => c.id === id ? { ...c, ...p } : c));
  const del    = id => setCats(prev => prev.filter(c => c.id !== id));
  const addS   = catId => {
    if (!subName.trim()) return;
    setCats(prev => prev.map(c => c.id === catId ? { ...c, subs:[...c.subs, { id:"s" + Date.now(), name:subName }] } : c));
    setSubName(""); setAddSub(null);
  };
  const delSub = (catId, sid) => setCats(prev => prev.map(c => c.id === catId ? { ...c, subs:c.subs.filter(s => s.id !== sid) } : c));
  const addCat = () => {
    if (!newName.trim()) return;
    setCats(prev => [...prev, { id:"cat" + Date.now(), name:newName, emoji:newEmoji, color:newColor, pts:newPts, subs:[] }]);
    setNewName(""); setNewPts(10);
  };

  return (
    <div style={{ paddingBottom:20 }}>
      <div style={{ fontSize:11, letterSpacing:2, color:T.dim, marginBottom:2 }}>CONFIGURACIÓN</div>
      <div style={{ fontFamily:"'Playfair Display',serif", fontSize:22, color:T.ink, marginBottom:20 }}>Categorías</div>

      <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:20 }}>
        {cats.map(cat => (
          <div key={cat.id} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, overflow:"hidden" }}>
            <div style={{ display:"flex", alignItems:"center", gap:12, padding:"14px", borderLeft:`4px solid ${cat.color}` }}>
              <span style={{ fontSize:22 }}>{cat.emoji}</span>
              {editId === cat.id ? (
                <div style={{ flex:1, display:"flex", flexDirection:"column", gap:10 }}>
                  <div style={{ display:"flex", gap:8 }}>
                    <TI value={cat.name} onChange={e => upd(cat.id, { name:e.target.value })} style={{ flex:1 }} />
                    <TI type="number" value={cat.pts} onChange={e => upd(cat.id, { pts:Number(e.target.value) })} style={{ width:70 }} />
                  </div>
                  <div>
                    <FL>COLOR</FL>
                    <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                      {PALETTE.map(col => <button key={col} onClick={() => upd(cat.id, { color:col })} style={{ width:28, height:28, borderRadius:"50%", background:col, border:"none", cursor:"pointer", outline:cat.color === col ? `2px solid ${T.ink}` : "none", outlineOffset:2, WebkitTapHighlightColor:"transparent" }} />)}
                    </div>
                  </div>
                  <div>
                    <FL>EMOJI</FL>
                    <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
                      {EMOJIS.map(em => <button key={em} onClick={() => upd(cat.id, { emoji:em })} style={{ width:34, height:34, borderRadius:6, border:"1px solid", borderColor:cat.emoji === em ? T.ink : T.border, background:cat.emoji === em ? T.cream : "transparent", cursor:"pointer", fontSize:16, WebkitTapHighlightColor:"transparent" }}>{em}</button>)}
                    </div>
                  </div>
                  <PBtn onClick={() => setEditId(null)} style={{ alignSelf:"flex-start", padding:"8px 18px", fontSize:13 }}>Listo</PBtn>
                </div>
              ) : (
                <>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, color:T.ink, fontSize:15 }}>{cat.name}</div>
                    <div style={{ fontSize:12, color:T.dim }}>{cat.pts} pts por tarea</div>
                  </div>
                  <button onClick={() => setEditId(cat.id)} style={{ background:"none", border:`1px solid ${T.border}`, borderRadius:8, padding:"5px 12px", fontSize:12, color:T.dim, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>Editar</button>
                  <button onClick={() => del(cat.id)} style={{ background:"none", border:"none", fontSize:20, color:T.border, cursor:"pointer", lineHeight:1, WebkitTapHighlightColor:"transparent" }}>×</button>
                </>
              )}
            </div>

            <div style={{ padding:"8px 14px 12px 50px", borderTop:`1px solid ${T.border}`, background:T.cream + "66" }}>
              <FL>SUBCATEGORÍAS</FL>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {cat.subs.map(s => (
                  <span key={s.id} style={{ display:"flex", alignItems:"center", gap:4, background:T.card, border:`1px solid ${T.border}`, borderRadius:20, padding:"4px 10px", fontSize:12, color:T.ink }}>
                    {s.name}
                    <button onClick={() => delSub(cat.id, s.id)} style={{ background:"none", border:"none", color:T.dim, cursor:"pointer", fontSize:14, lineHeight:1, WebkitTapHighlightColor:"transparent" }}>×</button>
                  </span>
                ))}
                {addSub === cat.id ? (
                  <div style={{ display:"flex", gap:6 }}>
                    <TI autoFocus value={subName} onChange={e => setSubName(e.target.value)} onKeyDown={e => e.key === "Enter" && addS(cat.id)} placeholder="Nombre" style={{ width:120, padding:"5px 10px", fontSize:13 }} />
                    <PBtn onClick={() => addS(cat.id)} style={{ padding:"5px 12px", fontSize:13 }}>+</PBtn>
                    <GBtn onClick={() => setAddSub(null)} style={{ padding:"5px 10px", fontSize:13 }}>✕</GBtn>
                  </div>
                ) : (
                  <button onClick={() => { setAddSub(cat.id); setSubName(""); }} style={{ background:"transparent", border:`1px dashed ${T.border}`, borderRadius:20, padding:"4px 10px", fontSize:12, color:T.dim, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>+ Sub</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:"18px" }}>
        <div style={{ fontFamily:"'Playfair Display',serif", fontSize:16, color:T.ink, marginBottom:14 }}>Nueva categoría</div>
        <div style={{ display:"flex", gap:8, marginBottom:12 }}>
          <div style={{ flex:2 }}><FL>NOMBRE</FL><TI value={newName} onChange={e => setNewName(e.target.value)} placeholder="Ej: Deportes" /></div>
          <div style={{ width:80 }}><FL>PUNTOS</FL><TI type="number" value={newPts} onChange={e => setNewPts(Number(e.target.value))} /></div>
        </div>
        <FL>EMOJI</FL>
        <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginBottom:12 }}>
          {EMOJIS.map(em => <button key={em} onClick={() => setNewEmoji(em)} style={{ width:34, height:34, borderRadius:6, border:"1px solid", borderColor:newEmoji === em ? T.ink : T.border, background:newEmoji === em ? T.cream : "transparent", cursor:"pointer", fontSize:16, WebkitTapHighlightColor:"transparent" }}>{em}</button>)}
        </div>
        <FL>COLOR</FL>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:16 }}>
          {PALETTE.map(col => <button key={col} onClick={() => setNewColor(col)} style={{ width:28, height:28, borderRadius:"50%", background:col, border:"none", cursor:"pointer", outline:newColor === col ? `2px solid ${T.ink}` : "none", outlineOffset:2, WebkitTapHighlightColor:"transparent" }} />)}
        </div>
        <PBtn onClick={addCat} disabled={!newName.trim()}>Crear categoría</PBtn>
      </div>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [tasks,   setTasks]   = useLS("ax3_tasks",   []);
  const [cats,    setCats]    = useLS("ax3_cats",    DEFAULT_CATS);
  const [rewards, setRewards] = useLS("ax3_rewards", [
    { id:1, name:"Delivery a elección", cost:80,  emoji:"🍕", redeemed:0 },
    { id:2, name:"Tarde libre",         cost:200, emoji:"🎬", redeemed:0 },
    { id:3, name:"Compra personal",     cost:500, emoji:"👟", redeemed:0 },
  ]);
  const [pts,    setPts]    = useLS("ax3_pts",     0);
  const [total,  setTotal]  = useLS("ax3_total",   0);
  const [streak, setStreak] = useLS("ax3_streak",  0);
  const [lastDay,setLastDay]= useLS("ax3_lastday", "");

  const [tab,   setTab]   = useState("hoy");
  const [toast, setToast] = useState(null);
  const [conf,  setConf]  = useState(false);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    const dk = todayKey();
    if (lastDay !== dk) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      const yk = y.toISOString().split("T")[0];
      setStreak(lastDay === yk ? streak + 1 : 1);
      setLastDay(dk);
    }
  }, []);

  const saveTask = t => setTasks(prev => {
    const ex = prev.find(x => x.id === t.id);
    return ex ? prev.map(x => x.id === t.id ? t : x) : [...prev, t];
  });

  const toggleTask = (id, dk) => setTasks(prev => prev.map(t => {
    if (t.id !== id) return t;
    const was  = !!t.completions?.[dk];
    const earn = calcPts(t, cats);
    if (!was) {
      setPts(p => p + earn); setTotal(p => p + earn);
      setToast({ msg:t.text.slice(0, 32) + (t.text.length > 32 ? "…" : ""), pts:earn });
      if (Math.random() > 0.6) { setConf(true); setTimeout(() => setConf(false), 2200); }
    } else {
      setPts(p => Math.max(0, p - earn)); setTotal(p => Math.max(0, p - earn));
    }
    const c = { ...t.completions };
    if (was) delete c[dk]; else c[dk] = new Date().toISOString();
    return { ...t, completions:c };
  }));

  const deleteTask = id => {
    const t = tasks.find(x => x.id === id);
    if (t) {
      const earn = calcPts(t, cats) * Object.keys(t.completions || {}).length;
      setPts(p => Math.max(0, p - earn)); setTotal(p => Math.max(0, p - earn));
    }
    setTasks(prev => prev.filter(x => x.id !== id));
  };

  const redeem = r => {
    if (pts < r.cost) return;
    setPts(p => p - r.cost);
    setRewards(prev => prev.map(x => x.id === r.id ? { ...x, redeemed:x.redeemed + 1 } : x));
    setToast({ msg:`¡${r.name} canjeado!`, pts:null });
    setConf(true); setTimeout(() => setConf(false), 2200);
  };

  const lvl = getLevel(total);

  const NAV = [
    { id:"hoy",     icon:"○",  label:"Hoy"    },
    { id:"semana",  icon:"▦",  label:"Semana" },
    { id:"rewards", icon:"✦",  label:"Premios"},
    { id:"stats",   icon:"◈",  label:"Stats"  },
    { id:"notifs",  icon:"🔔", label:"Alertas"},
    { id:"config",  icon:"⚙",  label:"Config" },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Sans:wght@300;400;500;600&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        html, body { height:100%; overflow:hidden; background:${T.bg}; font-family:'DM Sans',sans-serif; }
        #root { height:100%; display:flex; flex-direction:column; }
        @keyframes toastIn { from { transform:translateX(-50%) translateY(20px); opacity:0; } to { transform:translateX(-50%) translateY(0); opacity:1; } }
        @keyframes slideUp { from { transform:translateY(100%); } to { transform:translateY(0); } }
        ::-webkit-scrollbar { width:3px; }
        ::-webkit-scrollbar-thumb { background:${T.border}; border-radius:2px; }
      `}</style>

      <Confetti active={conf} />
      {toast && <Toast msg={toast.msg} pts={toast.pts} onDone={() => setToast(null)} />}

      {/* TOP HEADER */}
      <div style={{ background:T.card, borderBottom:`1px solid ${T.border}`, padding:"12px 16px", display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
        <div style={{ fontFamily:"'Playfair Display',serif", fontSize:20, color:T.ink, letterSpacing:1 }}>AXIS</div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ background:`linear-gradient(135deg,${T.ink},#2C2416)`, borderRadius:20, padding:"5px 14px", display:"flex", alignItems:"center", gap:6 }}>
            <span style={{ fontSize:12, color:T.gold }}>✦</span>
            <span style={{ fontFamily:"'Playfair Display',serif", fontSize:16, color:T.gold, fontWeight:700 }}>{pts.toLocaleString()}</span>
          </div>
          <div style={{ fontSize:12, color:T.dim }}>🔥 {streak}d</div>
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ flex:1, overflowY:"auto", padding:"16px 16px 0", WebkitOverflowScrolling:"touch" }}>
        {tab === "hoy"     && <TodayView   tasks={tasks} cats={cats} onToggle={toggleTask} onEdit={t => setModal(t)} onDelete={deleteTask} onAdd={() => setModal("new")} />}
        {tab === "semana"  && <WeekView    tasks={tasks} cats={cats} onToggle={toggleTask} onAdd={() => setModal("new")} />}
        {tab === "rewards" && <RewardsView points={pts} rewards={rewards} onAddReward={r => setRewards(p => [...p, r])} onRedeem={redeem} onDeleteReward={id => setRewards(p => p.filter(r => r.id !== id))} />}
        {tab === "stats"   && <StatsView   tasks={tasks} cats={cats} points={pts} totalEarned={total} streakDays={streak} />}
        {tab === "notifs"  && <NotifsView  tasks={tasks} cats={cats} />}
        {tab === "config"  && <SettingsView cats={cats} setCats={setCats} />}
      </div>

      {/* BOTTOM NAV */}
      <div style={{ background:T.card, borderTop:`1px solid ${T.border}`, display:"flex", flexShrink:0, paddingBottom:"env(safe-area-inset-bottom, 0px)" }}>
        {NAV.map(n => (
          <button key={n.id} onClick={() => setTab(n.id)} style={{
            flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
            padding:"10px 2px", border:"none", background:"transparent", cursor:"pointer",
            fontFamily:"'DM Sans',sans-serif", WebkitTapHighlightColor:"transparent",
            borderTop:`2px solid ${tab === n.id ? T.gold : "transparent"}`,
          }}>
            <span style={{ fontSize:16, marginBottom:2 }}>{n.icon}</span>
            <span style={{ fontSize:9, letterSpacing:0.5, color:tab === n.id ? T.gold : T.dim, fontWeight:tab === n.id ? 700 : 400 }}>
              {n.label.toUpperCase()}
            </span>
          </button>
        ))}
      </div>

      {modal && <TaskModal cats={cats} task={modal === "new" ? null : modal} onSave={saveTask} onClose={() => setModal(null)} />}
    </>
  );
}
