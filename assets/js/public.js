import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const slug = params.get("slug");

function formatDate(value) {
  if (!value) return "Informasi tanggal belum tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  }).format(new Date(value));
}
function setText(id, value) { $(id).textContent = value || ""; }
function showMessage(id, text, isError = false) {
  const el = $(id); el.textContent = text; el.classList.toggle("error-text", isError);
}

async function loadInvitation() {
  if (!slug) { $("loading").classList.add("hidden"); $("not-found").classList.remove("hidden"); return; }
  const { data, error } = await supabase.from("invitations")
    .select("*").eq("slug", slug).eq("published", true).maybeSingle();

  $("loading").classList.add("hidden");
  if (error || !data) { $("not-found").classList.remove("hidden"); return; }

  const fullNames = `${data.groom_name || "Mempelai"} & ${data.bride_name || "Mempelai"}`;
  document.title = `Pernikahan ${fullNames}`;
  setText("couple-names", fullNames);
  setText("footer-names", fullNames);
  setText("hero-date", data.akad_date ? formatDate(data.akad_date) : "");
  setText("quote-text", data.quote);
  setText("groom-name", data.groom_name);
  setText("bride-name", data.bride_name);
  setText("groom-parents", data.groom_parents);
  setText("bride-parents", data.bride_parents);
  setText("akad-date", formatDate(data.akad_date));
  setText("akad-location", data.akad_location);
  setText("akad-address", data.akad_address);
  setText("reception-date", formatDate(data.reception_date));
  setText("reception-location", data.reception_location);
  setText("reception-address", data.reception_address);

  const hero = document.querySelector(".hero");
  if (data.cover_image) hero.style.backgroundImage = `linear-gradient(rgba(20,20,20,.35),rgba(20,20,20,.48)), url("${data.cover_image}")`;

  $("invitation-content").classList.remove("hidden");
  $("open-invitation").addEventListener("click", () => {
    $("invitation-details").classList.remove("hidden");
    $("invitation-details").scrollIntoView({ behavior: "smooth" });
    startCountdown(data.akad_date);
  });

  await Promise.all([loadGallery(data.id), loadWishes(data.id)]);
  $("rsvp-form").addEventListener("submit", (e) => submitRsvp(e, data.id));
  $("wish-form").addEventListener("submit", (e) => submitWish(e, data.id));
}

function startCountdown(dateValue) {
  if (!dateValue) return;
  const target = new Date(dateValue).getTime();
  const tick = () => {
    const diff = Math.max(0, target - Date.now());
    $("days").textContent = String(Math.floor(diff / 86400000)).padStart(2, "0");
    $("hours").textContent = String(Math.floor(diff / 3600000) % 24).padStart(2, "0");
    $("minutes").textContent = String(Math.floor(diff / 60000) % 60).padStart(2, "0");
    $("seconds").textContent = String(Math.floor(diff / 1000) % 60).padStart(2, "0");
  };
  tick(); setInterval(tick, 1000);
}

async function loadGallery(invitationId) {
  const { data } = await supabase.from("gallery").select("image_url,caption")
    .eq("invitation_id", invitationId).order("created_at");
  if (!data?.length) return;
  const grid = $("gallery-grid"); grid.innerHTML = "";
  data.forEach((photo) => {
    const figure = document.createElement("figure");
    const img = document.createElement("img");
    img.src = photo.image_url; img.alt = photo.caption || "Foto pasangan"; img.loading = "lazy";
    figure.append(img);
    if (photo.caption) { const cap = document.createElement("figcaption"); cap.textContent = photo.caption; figure.append(cap); }
    grid.append(figure);
  });
}

async function submitRsvp(event, invitationId) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form));
  values.invitation_id = invitationId;
  values.guest_count = Number(values.guest_count);
  const { error } = await supabase.from("rsvps").insert(values);
  showMessage("rsvp-message", error ? "Belum berhasil dikirim. Silakan coba lagi." : "Terima kasih, konfirmasi Anda berhasil dikirim.", !!error);
  if (!error) form.reset();
}

async function submitWish(event, invitationId) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form));
  values.invitation_id = invitationId;
  const { error } = await supabase.from("wishes").insert(values);
  showMessage("wish-message", error ? "Ucapan belum berhasil dikirim." : "Terima kasih atas doa dan ucapannya.", !!error);
  if (!error) { form.reset(); await loadWishes(invitationId); }
}

async function loadWishes(invitationId) {
  const { data } = await supabase.from("wishes").select("guest_name,message,created_at")
    .eq("invitation_id", invitationId).eq("approved", true)
    .order("created_at", { ascending: false }).limit(30);
  const list = $("wishes-list"); list.innerHTML = "";
  (data || []).forEach((wish) => {
    const item = document.createElement("article"); item.className = "wish-item";
    const name = document.createElement("strong"); name.textContent = wish.guest_name;
    const message = document.createElement("p"); message.textContent = wish.message;
    item.append(name, message); list.append(item);
  });
}

loadInvitation();
