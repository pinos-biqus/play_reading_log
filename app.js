"use strict";
const FIELDS = ["meetingDate","title","author","place","participants","readingRange","tags","discussion","memorableLines","nextPlan"];
const cfg = window.PLAY_LOG_CONFIG || {};
const shared = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
const sb = shared ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
const LS_KEY = "play-reading-log-meetings";
let meetings = [];
let user = null;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const setStatus = (msg) => { $("status").textContent = msg || ""; };

/* ---------- 저장소: Supabase(공유) 또는 localStorage(개인) ---------- */
const store = {
  async list() {
    if (!shared) return JSON.parse(localStorage.getItem(LS_KEY) || "[]");
    const { data, error } = await sb.from("meetings").select("*").order("meeting_date", { ascending: false });
    if (error) throw error;
    return data.map(fromRow);
  },
  async create(m) {
    if (!shared) { m.id = Date.now().toString(); meetings.push(m); saveLocal(); return m; }
    const { data, error } = await sb.from("meetings").insert(toRow(m)).select().single();
    if (error) throw error;
    return fromRow(data);
  },
  async update(id, m) {
    if (!shared) { meetings = meetings.map((x) => x.id === id ? { ...m, id } : x); saveLocal(); return; }
    const { error } = await sb.from("meetings").update(toRow(m)).eq("id", id);
    if (error) throw error;
  },
  async remove(id) {
    if (!shared) { meetings = meetings.filter((x) => x.id !== id); saveLocal(); return; }
    const { error } = await sb.from("meetings").delete().eq("id", id);
    if (error) throw error;
  }
};
function saveLocal() { localStorage.setItem(LS_KEY, JSON.stringify(meetings)); }
function toRow(m) {
  return { meeting_date: m.meetingDate, title: m.title, author: m.author, place: m.place,
    participants: m.participants, reading_range: m.readingRange, tags: m.tags,
    discussion: m.discussion, memorable_lines: m.memorableLines, next_plan: m.nextPlan };
}
function fromRow(r) {
  return { id: r.id, meetingDate: r.meeting_date, title: r.title, author: r.author, place: r.place,
    participants: r.participants, readingRange: r.reading_range, tags: r.tags,
    discussion: r.discussion, memorableLines: r.memorable_lines, nextPlan: r.next_plan };
}

/* ---------- 화면 ---------- */
function visible() {
  const q = $("search").value.trim().toLowerCase();
  const year = $("yearFilter").value;
  const dir = $("sort").value === "asc" ? 1 : -1;
  return meetings
    .filter((m) => !year || m.meetingDate.startsWith(year))
    .filter((m) => !q || FIELDS.some((f) => String(m[f] || "").toLowerCase().includes(q)))
    .sort((a, b) => dir * a.meetingDate.localeCompare(b.meetingDate));
}
function card(m, featured) {
  const tags = (m.tags || "").split(",").map((t) => t.trim()).filter(Boolean);
  const section = (label, text) => text ? `<p class="label">${label}</p><div class="body">${esc(text)}</div>` : "";
  return `<article class="card${featured ? " featured" : ""}">
    <p class="meta">${esc(m.meetingDate)}${m.place ? " · " + esc(m.place) : ""}${m.readingRange ? " · " + esc(m.readingRange) : ""}</p>
    <${featured ? "h2" : "h3"}>『${esc(m.title)}』${m.author ? ` <span class="meta">${esc(m.author)}</span>` : ""}</${featured ? "h2" : "h3"}>
    ${m.participants ? `<p class="meta">함께한 사람: ${esc(m.participants)}</p>` : ""}
    ${section("나눈 이야기", m.discussion)}
    ${section("기억에 남는 대사", m.memorableLines)}
    ${section("다음 모임", m.nextPlan)}
    ${tags.length ? `<p class="tags">${tags.map((t) => `<span>${esc(t)}</span>`).join("")}</p>` : ""}
    <div class="card-actions">
      <button data-act="copy" data-id="${m.id}">텍스트로 복사</button>
      <button data-act="edit" data-id="${m.id}">수정</button>
      <button data-act="delete" data-id="${m.id}">삭제</button>
    </div>
  </article>`;
}
function render() {
  const years = [...new Set(meetings.map((m) => m.meetingDate.slice(0, 4)))].sort().reverse();
  const current = $("yearFilter").value;
  $("yearFilter").innerHTML = `<option value="">모든 연도</option>` + years.map((y) => `<option ${y === current ? "selected" : ""}>${y}</option>`).join("");
  const items = visible();
  $("empty").hidden = items.length > 0;
  const [first, ...rest] = items;
  $("featured").innerHTML = first ? card(first, true) : "";
  let html = "", lastYear = "";
  for (const m of rest) {
    const y = m.meetingDate.slice(0, 4);
    if (y !== lastYear) { html += `<h3 class="year">${y}</h3>`; lastYear = y; }
    html += card(m, false);
  }
  $("list").innerHTML = html;
}
function asText(m) {
  return [`${m.meetingDate} 『${m.title}』${m.author ? " - " + m.author : ""}`,
    m.place && `장소: ${m.place}`, m.participants && `함께한 사람: ${m.participants}`,
    m.readingRange && `읽은 범위: ${m.readingRange}`,
    m.discussion && `\n[나눈 이야기]\n${m.discussion}`,
    m.memorableLines && `\n[기억에 남는 대사]\n${m.memorableLines}`,
    m.nextPlan && `\n다음 모임: ${m.nextPlan}`, m.tags && `태그: ${m.tags}`]
    .filter(Boolean).join("\n");
}

/* ---------- 편집 ---------- */
function openEditor(m) {
  $("formTitle").textContent = m ? "기록 수정" : "새 기록";
  $("f-id").value = m?.id ?? "";
  for (const f of FIELDS) $("f-" + f).value = m?.[f] ?? (f === "meetingDate" ? new Date().toISOString().slice(0, 10) : "");
  $("editor").showModal();
}
async function reload() {
  try { meetings = await store.list(); render(); }
  catch (e) { setStatus("기록을 불러오지 못했어요: " + e.message); }
}
function requireWrite() {
  if (shared && !user) { setStatus("공유 모드에서는 로그인한 사람만 기록을 쓰고 고칠 수 있어요."); $("authDialog").showModal(); return false; }
  return true;
}

$("newBtn").onclick = () => { if (requireWrite()) openEditor(null); };
$("cancelBtn").onclick = () => $("editor").close();
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const m = Object.fromEntries(FIELDS.map((f) => [f, $("f-" + f).value.trim()]));
  const id = $("f-id").value;
  try {
    if (id) await store.update(id, m); else await store.create(m);
    $("editor").close(); await reload(); setStatus("저장했어요.");
  } catch (err) { setStatus("저장하지 못했어요: " + err.message); }
};
document.body.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-act]"); if (!btn) return;
  const m = meetings.find((x) => String(x.id) === btn.dataset.id); if (!m) return;
  if (btn.dataset.act === "copy") { await navigator.clipboard.writeText(asText(m)); setStatus("복사했어요."); }
  if (btn.dataset.act === "edit" && requireWrite()) openEditor(m);
  if (btn.dataset.act === "delete" && requireWrite() && confirm(`『${m.title}』 기록을 삭제할까요?`)) {
    try { await store.remove(m.id); await reload(); setStatus("삭제했어요."); }
    catch (err) { setStatus("삭제하지 못했어요: " + err.message); }
  }
});
for (const id of ["search", "yearFilter", "sort"]) $(id).addEventListener("input", render);

/* ---------- 내보내기 / 가져오기 ---------- */
$("exportBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(meetings, null, 2)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "play-reading-log.json" });
  a.click(); URL.revokeObjectURL(a.href);
};
$("importFile").onchange = async (e) => {
  const file = e.target.files[0]; if (!file || !requireWrite()) return;
  try {
    const rows = JSON.parse(await file.text());
    if (!Array.isArray(rows)) throw new Error("기록 배열이 아니에요.");
    for (const r of rows) {
      const m = Object.fromEntries(FIELDS.map((f) => [f, String(r[f] ?? "")]));
      if (m.title && /^\d{4}-\d{2}-\d{2}$/.test(m.meetingDate)) await store.create(m);
    }
    await reload(); setStatus("가져왔어요.");
  } catch (err) { setStatus("가져오지 못했어요: " + err.message); }
  e.target.value = "";
};

/* ---------- 로그인 (공유 모드) ---------- */
async function initAuth() {
  if (!shared) return;
  $("modeBadge").textContent = "공유 모드 (Supabase)";
  $("authBtn").hidden = false;
  const { data } = await sb.auth.getSession();
  user = data.session?.user ?? null;
  $("authBtn").textContent = user ? `로그아웃 (${user.email})` : "로그인";
  sb.auth.onAuthStateChange((_e, session) => {
    user = session?.user ?? null;
    $("authBtn").textContent = user ? `로그아웃 (${user.email})` : "로그인";
  });
}
$("authBtn").onclick = async () => {
  if (user) { await sb.auth.signOut(); setStatus("로그아웃했어요."); }
  else $("authDialog").showModal();
};
$("authCancel").onclick = () => $("authDialog").close();
$("authForm").onsubmit = async (e) => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithOtp({
    email: $("authEmail").value.trim(),
    options: { emailRedirectTo: location.href }
  });
  $("authDialog").close();
  setStatus(error ? "링크를 보내지 못했어요: " + error.message : "이메일로 로그인 링크를 보냈어요.");
};

initAuth().then(reload);
