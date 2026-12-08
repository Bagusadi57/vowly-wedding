import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = (id) => document.getElementById(id);
let currentUser = null;
let selectedInvitationId = null;

function message(id, text, error = false) {
  const el = $(id); el.textContent = text; el.classList.toggle("error-text", error);
}
function togglePanels(loggedIn) {
  $("auth-panel").classList.toggle("hidden", loggedIn);
  $("dashboard-panel").classList.toggle("hidden", !loggedIn);
}
function toLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}
function fillForm(row = {}) {
  const form = $("invitation-form");
  form.reset();
  Object.entries(row).forEach(([key, value]) => {
    const input = form.elements.namedItem(key);
    if (input) input.value = ["akad_date", "reception_date"].includes(key) ? toLocalInput(value) : (value ?? "");
  });
  if (row.id) selectedInvitationId = row.id;
  $("save-status").textContent = row.id ? "Sedang mengedit" : "Undangan baru";
}
function formPayload(form) {
  const raw = Object.fromEntries(new FormData(form));
  const fields = ["groom_name","bride_name","groom_parents","bride_parents","slug","cover_image","quote","akad_location","akad_address","reception_location","reception_address"];
  const result = {};
  fields.forEach((key) => result[key] = raw[key]?.trim() || null);
  ["akad_date","reception_date"].forEach((key) => result[key] = raw[key] ? new Date(raw[key]).toISOString() : null);
  return result;
}

async function loadInvitations() {
  const { data, error } = await supabase.from("invitations").select("*").order("created_at", { ascending: false });
  const list = $("invitation-list"); list.innerHTML = "";
  if (error) { list.textContent = "Gagal memuat undangan."; return; }
  if (!data?.length) { list.textContent = "Belum ada undangan. Isi formulir di atas untuk membuat undangan pertama."; return; }
  data.forEach((row) => {
    const item = document.createElement("div"); item.className = "invitation-row";
    const info = document.createElement("div");
    const title = document.createElement("strong"); title.textContent = `${row.groom_name} & ${row.bride_name}`;
    const link = document.createElement("small"); link.textContent = `?slug=${row.slug} · ${row.published ? "Terbit" : "Draft"}`;
    info.append(title, link);
    const actions = document.createElement("div"); actions.className = "button-row";
    const edit = document.createElement("button"); edit.className = "button button-small button-outline"; edit.textContent = "Edit";
    edit.addEventListener("click", () => { fillForm(row); loadRsvps(row.id); window.scrollTo({ top: 0, behavior: "smooth" }); });
    const publish = document.createElement("button"); publish.className = "button button-small"; publish.textContent = row.published ? "Jadikan draft" : "Terbitkan";
    publish.addEventListener("click", () => togglePublished(row));
    const copy = document.createElement("button"); copy.className = "button button-small button-outline"; copy.textContent = "Salin link";
    copy.addEventListener("click", async () => {
      const url = `${location.origin}${location.pathname.replace(/admin\.html$/, "index.html")}?slug=${row.slug}`;
      await navigator.clipboard.writeText(url); copy.textContent = "Tersalin";
    });
    actions.append(edit, publish, copy); item.append(info, actions); list.append(item);
  });
}

async function togglePublished(row) {
  const { error } = await supabase.from("invitations").update({ published: !row.published }).eq("id", row.id);
  if (error) alert("Tidak dapat mengubah status publikasi. Periksa konfigurasi database.");
  await loadInvitations();
}

async function loadRsvps(invitationId) {
  selectedInvitationId = invitationId;
  const { data, error } = await supabase.from("rsvps").select("guest_name,guest_count,attendance,created_at")
    .eq("invitation_id", invitationId).order("created_at", { ascending: false });
  const box = $("rsvp-list"); box.innerHTML = "";
  if (error) { box.textContent = "Gagal memuat RSVP."; return; }
  if (!data?.length) { box.textContent = "Belum ada konfirmasi kehadiran."; return; }
  const table = document.createElement("table");
  table.innerHTML = "<thead><tr><th>Nama</th><th>Jumlah</th><th>Status</th></tr></thead>";
  const tbody = document.createElement("tbody");
  data.forEach((r) => {
    const tr = document.createElement("tr");
    [r.guest_name, String(r.guest_count), r.attendance === "hadir" ? "Hadir" : "Tidak hadir"].forEach((v) => {
      const td = document.createElement("td"); td.textContent = v; tr.append(td);
    });
    tbody.append(tr);
  });
  table.append(tbody); box.append(table);
}

$("auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget));
  const { error } = await supabase.auth.signInWithPassword({ email: values.email, password: values.password });
  message("auth-message", error ? error.message : "Berhasil masuk.", !!error);
});
$("signup-button").addEventListener("click", async () => {
  const values = Object.fromEntries(new FormData($("auth-form")));
  if (!values.email || !values.password || values.password.length < 8) {
    message("auth-message", "Isi email dan password minimal 8 karakter.", true); return;
  }
  const { error } = await supabase.auth.signUp({ email: values.email, password: values.password });
  message("auth-message", error ? error.message : "Pendaftaran berhasil. Periksa email jika verifikasi diaktifkan.");
});
$("logout-button").addEventListener("click", () => supabase.auth.signOut());
$("new-invitation").addEventListener("click", () => { selectedInvitationId = null; fillForm(); });
$("invitation-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = formPayload(event.currentTarget);
  message("save-message", "Menyimpan...");
  let result;
  if (selectedInvitationId) {
    result = await supabase.from("invitations").update(payload).eq("id", selectedInvitationId).select().single();
  } else {
    result = await supabase.from("invitations").insert({ ...payload, owner_id: currentUser.id }).select().single();
  }
  if (result.error) { message("save-message", result.error.message, true); return; }
  selectedInvitationId = result.data.id;
  message("save-message", "Undangan berhasil disimpan.");
  fillForm(result.data);
  await loadInvitations();
  await loadRsvps(result.data.id);
});

async function refreshAuth() {
  const { data } = await supabase.auth.getSession();
  currentUser = data.session?.user || null;
  togglePanels(!!currentUser);
  if (currentUser) {
    $("user-email").textContent = currentUser.email;
    await loadInvitations();
  }
}
supabase.auth.onAuthStateChange(() => setTimeout(refreshAuth, 0));
refreshAuth();
