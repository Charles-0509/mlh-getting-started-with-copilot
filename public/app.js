const state = {
  category: "all",
  q: "",
};

// Accessible :user-invalid ARIA sync & polite live region announcer
const announcer = document.createElement("div");
announcer.setAttribute("aria-live", "polite");
announcer.classList.add("visually-hidden");
document.body.append(announcer);

let announceTimer;
let announcedField;
const flagged = new WeakSet();
const announced = new WeakSet();
const supportsUserInvalid = CSS.supports("selector(:user-invalid)");

function linkError(el, shown) {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute("aria-describedby") || "")
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
  else el.removeAttribute("aria-describedby");
}

function spokenText(node) {
  const copy = node.cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  copy
    .querySelectorAll('[role="img"][aria-label]')
    .forEach((n) => n.replaceWith(`${n.getAttribute("aria-label")}: `));
  return copy.textContent.replace(/\s+/g, " ").trim();
}

function announceError(el) {
  const error = document.getElementById(el.dataset.error);
  if (!error) return;
  const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
  clearTimeout(announceTimer);
  announcer.textContent = "";
  announcedField = el;
  announceTimer = setTimeout(() => {
    announcer.textContent = label + spokenText(error);
  }, 500);
}

function syncAria(el, announce = false, forceCheck = false) {
  if (!el.matches?.("input, select, textarea")) return;
  const invalid = supportsUserInvalid
    ? el.matches(":user-invalid") || (forceCheck && !el.validity.valid)
    : forceCheck && !el.validity.valid;

  if (!supportsUserInvalid && forceCheck) {
    el.classList.toggle("user-invalid-fallback", invalid);
    el.classList.toggle("user-valid-fallback", !invalid);
  }

  if (invalid) {
    if (announce && !announced.has(el)) {
      announceError(el);
      announced.add(el);
    }
    el.setAttribute("aria-invalid", "true");
    linkError(el, true);
    flagged.add(el);
  } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
    el.setAttribute("aria-invalid", "false");
    linkError(el, false);
    flagged.delete(el);
    announced.delete(el);
    if (announcedField === el) {
      clearTimeout(announceTimer);
      announcer.textContent = "";
    }
  }
}

document.querySelectorAll("#signup-form input, #signup-form select").forEach((el) => syncAria(el));
document.addEventListener("blur", (e) => syncAria(e.target, true, true), true);
document.addEventListener("input", (e) => {
  if (e.target.hasAttribute?.("aria-invalid")) syncAria(e.target, false, true);
});
document.addEventListener("change", (e) => syncAria(e.target, true, true), true);
document.addEventListener(
  "invalid",
  (e) => {
    announced.add(e.target);
    syncAria(e.target, false, true);
  },
  true,
);

function setFeedback(message, isError = false) {
  const el = document.getElementById("form-feedback");
  el.textContent = message;
  el.className = `feedback ${isError ? "is-error" : "is-success"}`;
}

function createActivityCard(item) {
  const card = document.createElement("article");
  card.className = "card";

  const header = document.createElement("header");
  const title = document.createElement("h3");
  title.textContent = item.name;
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = item.category;
  header.append(title, badge);

  const content = document.createElement("div");
  content.className = "card-content";

  const desc = document.createElement("p");
  desc.textContent = item.description;

  const schedule = document.createElement("p");
  schedule.className = "schedule";
  schedule.textContent = `Schedule: ${item.schedule}`;

  const ratio = Math.min(100, Math.round((item.participants.length / item.maxParticipants) * 100));
  const capacityRow = document.createElement("div");
  capacityRow.className = "capacity-row";
  const enrolledSpan = document.createElement("span");
  enrolledSpan.textContent = `${item.participants.length}/${item.maxParticipants} enrolled`;
  const spotsSpan = document.createElement("span");
  spotsSpan.textContent = `${item.spotsLeft} spots left`;
  capacityRow.append(enrolledSpan, spotsSpan);

  const bar = document.createElement("div");
  bar.className = "capacity-bar";
  const fill = document.createElement("div");
  fill.className = "capacity-fill";
  fill.style.width = `${ratio}%`;
  bar.append(fill);

  const list = document.createElement("ul");
  list.className = "participants-list";
  for (const email of item.participants) {
    const li = document.createElement("li");
    li.className = "participant-pill";
    const span = document.createElement("span");
    span.textContent = email;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-btn";
    removeBtn.setAttribute("aria-label", `Unregister ${email} from ${item.name}`);
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => handleUnregister(item.slug, email));

    li.append(span, removeBtn);
    list.append(li);
  }

  content.append(desc, schedule, capacityRow, bar, list);

  const footer = document.createElement("footer");
  const selectBtn = document.createElement("button");
  selectBtn.type = "button";
  selectBtn.className = "quick-select-btn";
  selectBtn.textContent = item.spotsLeft > 0 ? "Select to Sign Up" : "Club Full";
  selectBtn.disabled = item.spotsLeft === 0;
  selectBtn.addEventListener("click", () => {
    const select = document.getElementById("activity-select");
    select.value = item.slug;
    document.getElementById("student-email").focus();
  });
  footer.append(selectBtn);

  card.append(header, content, footer);
  return card;
}

async function refreshActivities() {
  const params = new URLSearchParams();
  if (state.category !== "all") params.set("category", state.category);
  if (state.q.trim()) params.set("q", state.q.trim());

  const res = await fetch(`/api/activities?${params.toString()}`);
  const data = await res.json();

  document.getElementById("stat-clubs").textContent = String(data.stats.totalActivities);
  document.getElementById("stat-enrolled").textContent = String(data.stats.totalEnrollments);
  document.getElementById("stat-spots").textContent = String(data.stats.totalSpotsLeft);

  const select = document.getElementById("activity-select");
  const currentSelection = select.value;
  if (state.category === "all" && !state.q.trim()) {
    select.innerHTML = '<option value="">Select an activity…</option>';
    for (const item of data.activities) {
      const option = document.createElement("option");
      option.value = item.slug;
      option.textContent = `${item.name} (${item.spotsLeft} spots left)`;
      select.append(option);
    }
    select.value = currentSelection;
  }

  const grid = document.getElementById("activities-grid");
  grid.innerHTML = "";
  if (data.activities.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No activities match your current filter.";
    grid.append(empty);
    return;
  }

  for (const item of data.activities) {
    grid.append(createActivityCard(item));
  }
}

async function handleUnregister(slug, email) {
  const res = await fetch(
    `/api/activities/${encodeURIComponent(slug)}/signup?email=${encodeURIComponent(email)}`,
    { method: "DELETE" },
  );
  const data = await res.json();
  setFeedback(data.message, !data.ok);
  await refreshActivities();
}

document.getElementById("signup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.checkValidity()) {
    const firstInvalid = form.querySelector(":invalid");
    form.querySelectorAll("input, select").forEach((el) => syncAria(el, false, true));
    firstInvalid?.focus();
    setFeedback("Please fix the highlighted fields before submitting.", true);
    return;
  }

  const email = document.getElementById("student-email").value.trim();
  const slug = document.getElementById("activity-select").value;

  const res = await fetch(`/api/activities/${encodeURIComponent(slug)}/signup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  setFeedback(data.message, !data.ok);

  if (data.ok) {
    document.getElementById("student-email").value = "";
    await refreshActivities();
  }
});

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach((c) => c.classList.remove("is-active"));
    chip.classList.add("is-active");
    state.category = chip.dataset.category;
    refreshActivities();
  });
});

document.getElementById("search-input").addEventListener("input", (e) => {
  state.q = e.target.value;
  refreshActivities();
});

refreshActivities();
