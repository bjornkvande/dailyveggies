import "./styles.css";
import { registerSW } from "virtual:pwa-register";
import csv from "../data/produce.csv?raw";
import { artUrl } from "./art.js";
import { itemName, nameLanguages, NUTRIENTS, parseItems, REGIONS } from "./data.js";
import {
  addDays,
  dateKey,
  eatenCount,
  nutrientCoverage,
  summarizeDay,
  summarizeWeek,
} from "./progress.js";
import { dailyTargets, MIN_AGE } from "./recommendations.js";
import { seasonText } from "./season.js";
import {
  changePortions,
  clearAll,
  loadGrid,
  loadLog,
  loadProfile,
  saveGrid,
  saveLog,
  saveProfile,
} from "./storage.js";
import {
  candidatesFor,
  defaultGrid,
  eatMoreOf,
  picksForDay,
  portionShare,
  richIn,
} from "./suggest.js";

const items = parseItems(csv);
const itemsById = new Map(items.map((item) => [item.id, item]));
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const TYPE_SINGULAR = {
  vegetable: "Vegetable",
  fruit: "Fruit",
  berry: "Berry",
  nut: "Nut or seed",
};

const state = {
  profile: loadProfile(),
  log: loadLog(),
  // null until the grid is edited: then it follows the region
  savedGrid: loadGrid(),
  view: "grid",
  editing: false,
  // the zoomed card: which items it steps through, and which is shown
  card: { ids: [], index: 0 },
  finderMode: "find",
  // the favourites shown first in the finder, kept while it is open
  finderFavourites: [],
  table: { group: "vitamins", sortKey: "name", descending: false },
};

const view = document.getElementById("view");
const pills = document.getElementById("pills");
const zoom = document.getElementById("zoom");
const finder = document.getElementById("finder");
const profileDialog = document.getElementById("profile");

// ---- Small helpers ----

function esc(text) {
  return String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function name(item) {
  return itemName(item, state.profile.language);
}

function otherName(item) {
  const other = state.profile.language === "en" ? "nb" : "en";
  const text = item.names[other];
  return text && text !== name(item) ? text : "";
}

function amount(value, unit) {
  if (value == null) return "–";
  const digits = value >= 100 ? 0 : value >= 1 ? 1 : 2;
  return `${Number(value.toFixed(digits))} ${unit}`;
}

function percent(share) {
  return `${Math.round(share * 100)}%`;
}

function shortLabel(key) {
  // "Folate (B9)" -> "Folate"
  return NUTRIENTS.find((n) => n.key === key).label.replace(/ \(.*\)/, "");
}

function today() {
  return dateKey(new Date());
}

function month() {
  return state.profile.month ?? new Date().getMonth() + 1;
}

function targets() {
  return dailyTargets(state.profile);
}

function art(item, size) {
  return `<img src="${artUrl(item.id)}" alt="" width="${size}" height="${size}" decoding="async" />`;
}

function isEaten(id) {
  return (state.log[today()]?.[id] ?? 0) > 0;
}

function gridIds() {
  return state.savedGrid ?? defaultGrid(items, state.profile.region, 9);
}

function regionsText(item) {
  if (item.regions.includes("all")) return "eaten all over the world";
  return `eaten in ${item.regions.map((code) => REGIONS[code]).join(", ")}`;
}

function listText(words) {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

const icons = {
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  previous: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>`,
  next: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>`,
  star: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>`,
};

// The items suggested for today: in season where you live and filling the
// gaps of the week before, so they stay put while today is logged
function picksToday() {
  const t = targets();
  const candidates = candidatesFor(items, state.profile.region, month());
  const previous = summarizeWeek(state.log, addDays(new Date(), -1), itemsById);
  const recentPortions = {};
  for (const day of previous.days.slice(-3)) {
    for (const [id, portions] of Object.entries(state.log[dateKey(day.date)] ?? {})) {
      recentPortions[id] = (recentPortions[id] ?? 0) + portions;
    }
  }
  const coverage = nutrientCoverage(previous.totals.nutrients, t, 7);
  return picksForDay(candidates, t, { coverage, recentPortions, day: today() });
}

// ---- The grid ----

function renderPills() {
  if (state.view === "overview") {
    pills.innerHTML = `<a class="pill" href="#/">‹ Today</a>`;
    return;
  }
  // Editing starts with a long press on a tile, and ends here
  pills.innerHTML = state.editing
    ? `<button type="button" class="pill on" data-action="done">Done</button>`
    : "";
}

function renderGrid() {
  const ids = gridIds();
  // What is eaten today moves out of the grid to its own section below,
  // in the order it was eaten, together with things not on the grid
  const eaten = Object.keys(state.log[today()] ?? {}).filter((id) => itemsById.has(id));
  view.innerHTML = `
    <section class="board${state.editing ? " editing" : ""}">
      <div class="grid" id="grid">
        ${ids
          .filter((id) => !eaten.includes(id))
          .map((id) => tile(itemsById.get(id)))
          .join("")}
        ${state.editing ? `<button type="button" class="tile add-tile" data-action="add-items"><span aria-hidden="true">+</span>Add</button>` : ""}
      </div>
      <div class="today" id="today"></div>
      ${
        eaten.length > 0
          ? `<h2 class="eaten-heading">Eaten today</h2>
      <div class="grid" id="eaten">
        ${eaten.map((id) => tile(itemsById.get(id))).join("")}
      </div>`
          : ""
      }
    </section>
    ${weekFooter()}`;
  updateProgress();
}

// The check in the corner marks the item as eaten; the rest of the tile
// opens the card
function tick(item) {
  const eaten = isEaten(item.id);
  return `<button type="button" class="tick" data-action="toggle" data-id="${item.id}" aria-pressed="${eaten}" aria-label="Eaten: ${esc(name(item))}"><span aria-hidden="true"></span></button>`;
}

function tile(item) {
  return `
    <div class="tile${isEaten(item.id) ? " eaten" : ""}" data-id="${item.id}">
      <button type="button" class="tile-main" data-action="zoom" data-id="${item.id}" aria-label="Show ${esc(name(item))}">
        <span class="tile-art">${art(item, 120)}</span>
        <span class="tile-name">${esc(name(item))}</span>
      </button>
      ${tick(item)}
      ${state.editing ? `<button type="button" class="remove" data-action="remove-tile" data-id="${item.id}" aria-label="Remove ${esc(name(item))} from the grid"><span aria-hidden="true"></span></button>` : ""}
    </div>`;
}

function updateProgress() {
  const t = targets();
  const count = eatenCount(summarizeDay(state.log[today()], itemsById), itemsById);
  document.getElementById("today").innerHTML = `
    <span class="line"><span style="width:${Math.min(100, (count / t.itemsPerDay) * 100)}%"></span></span>
    <span class="count">${count} / ${t.itemsPerDay} today</span>`;
  for (const element of view.querySelectorAll(".tile[data-id]")) {
    const eaten = isEaten(element.dataset.id);
    element.classList.toggle("eaten", eaten);
    element.querySelector(".tick").setAttribute("aria-pressed", eaten);
  }
}

function weekFooter() {
  const atGoal = daysAtGoal(summarizeWeek(state.log, new Date(), itemsById));
  return `
    <a class="week" href="#/overview" aria-label="${atGoal} of 7 days at goal this week. Open the overview">
      <span class="count">${atGoal} / 7 days this week</span>
      <span class="line"><span style="width:${(atGoal / 7) * 100}%"></span></span>
    </a>`;
}

function daysAtGoal(week) {
  const t = targets();
  return week.days.filter((day) => eatenCount(day, itemsById) >= t.itemsPerDay).length;
}

function toggleEaten(id) {
  const portions = state.log[today()]?.[id] ?? 0;
  state.log = changePortions(state.log, today(), id, portions > 0 ? -portions : 1);
  saveLog(state.log);
  if (zoom.open) updateCardActions();
  if (finder.open) renderFinderList(document.getElementById("finder-input").value);
  if (state.view !== "grid") return;
  // the item moves between the grid and the eaten section
  renderGrid();
}

function setEditing(editing) {
  state.editing = editing;
  renderPills();
  renderGrid();
}

function setGrid(ids) {
  state.savedGrid = ids;
  saveGrid(ids);
  if (state.view === "grid") renderGrid();
}

// ---- The zoomed card ----

function openCard(id, ids) {
  state.card = { ids: ids.length > 0 ? ids : [id], index: Math.max(0, ids.indexOf(id)) };
  const show = () => {
    renderCard();
    if (zoom.open) return;
    zoom.showModal();
    // focus the dialog itself, so the card doesn't light up on opening
    zoom.focus();
  };
  // Grow the card out of its tile where the browser can. A transition name
  // must be unique on the page, so it moves from the tile to the card.
  const tileArt = view.querySelector(`.tile[data-id="${id}"] .tile-art`);
  if (document.startViewTransition == null || tileArt == null || zoom.open) {
    show();
    return;
  }
  tileArt.style.viewTransitionName = "zoom-art";
  document.startViewTransition(() => {
    tileArt.style.viewTransitionName = "";
    show();
    zoom.querySelector(".card .art").style.viewTransitionName = "zoom-art";
  });
}

function closeCard() {
  const id = state.card.ids[state.card.index];
  const tileArt = view.querySelector(`.tile[data-id="${id}"] .tile-art`);
  const cardArt = zoom.querySelector(".card .art");
  // Only shrink the picture back when it is in view, not the details
  const scrolled = zoom.querySelector(".card").scrollTop > 40;
  if (document.startViewTransition == null || tileArt == null || scrolled) {
    zoom.close();
    return;
  }
  // Shrink back into the tile of the item shown, which may be another
  // than the one opened
  cardArt.style.viewTransitionName = "zoom-art";
  const transition = document.startViewTransition(() => {
    zoom.close();
    cardArt.style.viewTransitionName = "";
    tileArt.style.viewTransitionName = "zoom-art";
  });
  transition.finished.finally(() => (tileArt.style.viewTransitionName = ""));
}

function renderCard() {
  const item = itemsById.get(state.card.ids[state.card.index]);
  const t = targets();
  const many = state.card.ids.length > 1;
  const rich = richIn(item, t).map((key) => {
    const label = shortLabel(key);
    // lower case in the middle of a sentence: "vitamin C", "folate"
    return label[0].toLowerCase() + label.slice(1);
  });
  const rows = NUTRIENTS.filter(({ key }) => item[key] != null && key !== "carbs_g")
    .map(({ key, label, unit }) => {
      const share = t.nutrients[key] == null ? null : portionShare(item, key, t);
      return `<tr><th scope="row">${label}</th><td>${amount(item[key], unit)}</td><td>${
        share == null
          ? ""
          : `<span class="bar"><span style="width:${Math.max(1, share * 100)}%"></span></span>`
      }</td><td class="pct">${share == null ? "" : percent(share)}</td></tr>`;
    })
    .join("");
  zoom.innerHTML = `
    <div class="card" tabindex="-1">
      <section class="card-front">
        <span class="card-top" id="card-tick"></span>
        <span class="card-type">${TYPE_SINGULAR[item.type]}</span>
        <span class="art type-${item.type}">${art(item, 260)}</span>
        <span class="name">${esc(name(item))}</span>
        <span class="other-name">${esc(otherName(item))}</span>
        <span class="rich">${rich.length > 0 ? `Rich in ${listText(rich)}` : `${item.kcal} kcal per 100 g`}</span>
        <button type="button" class="details-hint" data-action="details">Details <span aria-hidden="true">↓</span></button>
      </section>
      <section class="card-details">
        <h3>Per 100 g</h3>
        <table>
          <tr><th scope="row">Energy</th><td>${item.kcal} kcal</td><td></td><td></td></tr>
          ${rows}
        </table>
        <p>The bars show how much of your daily need ${esc(item.portion_en)} gives. ${item.season === "all" ? "Sold all year" : `In season ${seasonText(item)}`}, ${esc(regionsText(item))}.${item.countsAs5ADay ? "" : " Starchy: does not count towards your goal."}</p>
      </section>
    </div>
    <div class="controls">
      <button type="button" class="round" data-action="card-step" data-step="-1" aria-label="Previous" ${many ? "" : "hidden"}>${icons.previous}</button>
      <div class="card-actions" id="card-actions"></div>
      <button type="button" class="round" data-action="card-step" data-step="1" aria-label="Next" ${many ? "" : "hidden"}>${icons.next}</button>
    </div>
    <button type="button" class="round close" data-action="close-card" aria-label="Close">${icons.close}</button>`;
  updateCardActions();
}

function updateCardActions() {
  const item = itemsById.get(state.card.ids[state.card.index]);
  const onGrid = gridIds().includes(item.id);
  document.getElementById("card-tick").innerHTML = tick(item);
  document.getElementById("card-actions").innerHTML =
    `<button type="button" class="link" data-action="${onGrid ? "remove-tile" : "add-tile"}" data-id="${item.id}">${onGrid ? "Remove from my grid" : "Add to my grid"}</button>`;
}

function stepCard(direction) {
  const { ids } = state.card;
  if (ids.length < 2) return;
  state.card.index = (state.card.index + direction + ids.length) % ids.length;
  renderCard();
  zoom.querySelector(".card").classList.add(direction > 0 ? "in-right" : "in-left");
}

// ---- Finder: search, and adding to the grid ----

function openFinder(mode) {
  state.finderMode = mode;
  // Taken when opening, so starring an item doesn't move its row away
  state.finderFavourites = gridIds();
  finder.innerHTML = `
    <div class="sheet-head">
      <input type="search" id="finder-input" placeholder="${mode === "add" ? "Add to my grid" : "Find an item"}" aria-label="${mode === "add" ? "Add to my grid" : "Find an item"}" autocomplete="off" />
      <button type="button" class="round" data-action="close" aria-label="Close">${icons.close}</button>
    </div>
    <div id="finder-list"></div>`;
  renderFinderList("");
  finder.showModal();
  document.getElementById("finder-input").focus();
}

function renderFinderList(query) {
  const search = query.trim().toLowerCase();
  const adding = state.finderMode === "add";
  const onGrid = new Set(gridIds());
  // Adding: items on the grid stay in the list, with a red minus to take
  // them off again
  const row = (item) => {
    const label = `${esc(name(item))}<small>${esc(otherName(item))}</small>`;
    if (!adding) {
      const on = onGrid.has(item.id);
      // The star puts the item on the grid, or takes it off again
      const star = `<button type="button" class="star" data-action="${on ? "remove-tile" : "add-tile"}" data-id="${item.id}" aria-pressed="${on}" aria-label="Favourite: ${esc(name(item))}">${icons.star}</button>`;
      return `<li class="find-row"><button type="button" data-action="find" data-id="${item.id}">${art(item, 40)}<span>${label}</span></button>${star}${tick(item)}</li>`;
    }
    const on = onGrid.has(item.id);
    return `<li><button type="button" data-action="${on ? "remove-tile" : "add-tile"}" data-id="${item.id}" aria-label="${esc(name(item))}: ${on ? "remove from" : "add to"} my grid">${art(item, 40)}<span>${label}</span><span class="${on ? "minus" : "plus"}" aria-hidden="true"></span></button></li>`;
  };
  const matches = items
    .filter((item) => Object.values(item.names).some((text) => text.toLowerCase().includes(search)))
    .sort((a, b) => name(a).localeCompare(name(b)));
  if (!adding) {
    const favourites = matches.filter((item) => state.finderFavourites.includes(item.id));
    const others = matches.filter((item) => !state.finderFavourites.includes(item.id));
    document.getElementById("finder-list").innerHTML = `
      ${favourites.length > 0 ? `<h3>Favourites</h3><ul class="results">${favourites.map(row).join("")}</ul>` : ""}
      ${favourites.length > 0 && others.length > 0 ? `<h3>All items</h3>` : ""}
      ${others.length > 0 ? `<ul class="results">${others.map(row).join("")}</ul>` : ""}
      ${matches.length === 0 ? `<ul class="results"><li class="muted">Nothing found.</li></ul>` : ""}`;
    return;
  }
  const suggested = search === "" ? picksToday() : [];
  document.getElementById("finder-list").innerHTML = `
    ${suggested.length > 0 ? `<h3>Suggested for you</h3><ul class="results">${suggested.map(row).join("")}</ul><h3>All items</h3>` : ""}
    <ul class="results">${matches.length === 0 ? `<li class="muted">Nothing found.</li>` : matches.map(row).join("")}</ul>`;
}

// ---- Overview ----

function renderOverview() {
  const t = targets();
  const week = summarizeWeek(state.log, new Date(), itemsById);
  const counts = week.days.map((day) => eatenCount(day, itemsById));
  const nutDays = week.days.filter((day) => day.nutsG > 0).length;
  const logged = counts.some((count) => count > 0);
  const coverage = nutrientCoverage(week.totals.nutrients, t, 7);
  const candidates = candidatesFor(items, state.profile.region, month());
  const more = logged ? eatMoreOf(candidates, t, coverage, { itemsEach: 3 }) : [];
  const max = Math.max(t.itemsPerDay * 1.25, ...counts);

  view.innerHTML = `
    <section class="panel">
      <h2>This week</h2>
      <div class="week-chart" role="img" aria-label="Items eaten on each of the last seven days; the goal is ${t.itemsPerDay} a day">
        <span class="goal" style="bottom:calc(24px + (100% - 24px) * ${(t.itemsPerDay / max).toFixed(3)})"></span>
        ${week.days
          .map(
            (day, i) => `
          <span class="day${dateKey(day.date) === today() ? " is-today" : ""}" title="${counts[i]} items">
            <span class="col"><span class="fill${counts[i] >= t.itemsPerDay ? " done" : ""}" style="height:${(counts[i] / max) * 100}%"></span></span>
            <span class="label">${day.date.toLocaleDateString("en-GB", { weekday: "narrow" })}</span>
          </span>`,
          )
          .join("")}
      </div>
      <p class="facts">
        <span><strong>${daysAtGoal(week)}</strong> / 7 days at ${t.itemsPerDay} a day</span>
        <span><strong>${week.variety}</strong> different kinds</span>
        <span><strong>${nutDays}</strong> / 7 days with nuts</span>
      </p>
    </section>

    <section class="panel">
      <h2>Eat more of</h2>
      ${
        logged
          ? more
              .map(
                ({ key, coverage: share, items: list }) => `
          <div class="more">
            <span class="more-name">${shortLabel(key)}<small>${percent(share)} of your need</small></span>
            <span class="more-items">${list
              .map(
                (item) =>
                  `<button type="button" class="thumb" data-action="zoom" data-id="${item.id}" data-list="${list.map(({ id }) => id).join(",")}" aria-label="${esc(name(item))}">${art(item, 48)}</button>`,
              )
              .join("")}</span>
          </div>`,
              )
              .join("")
          : `<p class="muted">Mark what you eat for a few days and you will see what you need more of here.</p>`
      }
    </section>

    <section class="panel">
      <h2>All items <small>per 100 g</small></h2>
      <div class="segmented" role="group" aria-label="Columns">
        ${["vitamins", "minerals", "basics"]
          .map(
            (group) =>
              `<button type="button" data-action="group" data-group="${group}" aria-pressed="${state.table.group === group}">${group[0].toUpperCase() + group.slice(1)}</button>`,
          )
          .join("")}
      </div>
      <div class="table-wrap" id="table"></div>
    </section>

    <p class="credits">Nutrients: Matvaretabellen 2026, Mattilsynet, <a href="https://www.matvaretabellen.no/" target="_blank" rel="noopener">www.matvaretabellen.no</a>. Targets from the <a href="https://pub.norden.org/nord2023-003/" target="_blank" rel="noopener">Nordic Nutrition Recommendations 2023</a>.</p>`;
  renderTable();
}

function renderTable() {
  const { group, sortKey, descending } = state.table;
  const columns = [{ key: "kcal", unit: "kcal" }, ...NUTRIENTS.filter((n) => n.group === group)];
  const max = Object.fromEntries(
    columns.map(({ key }) => [key, Math.max(...items.map((item) => item[key] ?? 0))]),
  );
  const direction = descending ? -1 : 1;
  const list = [...items].sort((a, b) => {
    if (sortKey === "name") return direction * name(a).localeCompare(name(b));
    // unknown values last in either direction
    if (a[sortKey] == null) return b[sortKey] == null ? 0 : 1;
    if (b[sortKey] == null) return -1;
    return direction * (a[sortKey] - b[sortKey]);
  });
  const head = (key, label, unit) =>
    `<th scope="col" aria-sort="${sortKey === key ? (descending ? "descending" : "ascending") : "none"}"><button type="button" data-action="sort" data-key="${key}">${label}<small>${unit}</small></button></th>`;
  document.getElementById("table").innerHTML = `
    <table class="data">
      <thead><tr>${head("name", "Item", "")}${columns.map(({ key, unit }) => head(key, key === "kcal" ? "Energy" : shortLabel(key), unit)).join("")}</tr></thead>
      <tbody>${list
        .map(
          (item) => `
        <tr data-action="zoom" data-id="${item.id}" tabindex="0">
          <th scope="row"><span>${art(item, 28)}${esc(name(item))}</span></th>
          ${columns
            .map(
              ({ key }) =>
                `<td style="--heat:${item[key] == null ? 0 : (item[key] / max[key]).toFixed(2)}">${item[key] == null ? "–" : Number(item[key].toFixed(item[key] >= 10 ? 0 : 2))}</td>`,
            )
            .join("")}
        </tr>`,
        )
        .join("")}</tbody>
    </table>`;
}

// ---- Profile ----

function renderProfile() {
  const p = state.profile;
  const t = targets();
  const languageNames = { en: "English", nb: "Norsk" };
  profileDialog.innerHTML = `
    <div class="sheet-head">
      <h2>Profile</h2>
      <button type="button" class="round" data-action="close" aria-label="Close">${icons.close}</button>
    </div>
    <form class="form" id="profile-form">
      <div class="segmented" role="radiogroup" aria-label="Sex">
        ${["male", "female"].map((sex) => `<label aria-pressed="${p.sex === sex}"><input type="radio" name="sex" value="${sex}" ${p.sex === sex ? "checked" : ""}/>${sex === "male" ? "Male" : "Female"}</label>`).join("")}
      </div>
      <div class="row3">
        <label class="field"><span>Age</span><input type="number" name="age" inputmode="numeric" min="${MIN_AGE}" max="110" value="${p.age}" required /></label>
        <label class="field"><span>Weight, kg</span><input type="number" name="weightKg" inputmode="decimal" min="30" max="250" step="0.1" value="${p.weightKg}" required /></label>
        <label class="field"><span>Height, cm</span><input type="number" name="heightCm" inputmode="numeric" min="120" max="230" value="${p.heightCm}" required /></label>
      </div>
      <label class="field"><span>Where you live</span>
        <select name="region">${Object.entries(REGIONS)
          .map(
            ([code, label]) =>
              `<option value="${code}" ${p.region === code ? "selected" : ""}>${label}</option>`,
          )
          .join("")}</select>
      </label>
      <label class="field"><span>Time of year</span>
        <select name="month">
          <option value="" ${p.month == null ? "selected" : ""}>Today's date (${MONTHS[new Date().getMonth()]})</option>
          ${MONTHS.map((m, i) => `<option value="${i + 1}" ${p.month === i + 1 ? "selected" : ""}>${m}</option>`).join("")}
        </select>
      </label>
      <label class="field"><span>Names of items</span>
        <select name="language">${nameLanguages(items)
          .map(
            (code) =>
              `<option value="${code}" ${p.language === code ? "selected" : ""}>${languageNames[code] ?? code}</option>`,
          )
          .join("")}</select>
      </label>
      <p class="form-note" id="profile-note" hidden></p>
    </form>
    <p class="targets" id="targets">Your goal: <strong>${t.itemsPerDay} a day</strong> of vegetables, fruit, berries and nuts, at least half of them vegetables.</p>
    <details class="more-info">
      <summary>How this is worked out</summary>
      <p class="muted">The Nordic Nutrition Recommendations 2023 say 500–800 g of vegetables, fruit and berries and 20–30 g of nuts a day. Your energy need (${t.energyKcal} kcal) places you at ${t.produceG} g and ${t.nutsG} g. Counted in items that is "5 om dagen", the Norwegian advice, or 6 when your energy need is big. Potatoes don't count. Your vitamins and minerals:</p>
      <dl>${NUTRIENTS.filter(({ key }) => t.nutrients[key] != null)
        .map(
          ({ key, label, unit }) =>
            `<div><dt>${label}</dt><dd>${amount(t.nutrients[key], unit)}</dd></div>`,
        )
        .join("")}</dl>
    </details>
    <div class="data-buttons">
      <button type="button" class="pill" data-action="export">Save a backup</button>
      <label class="pill">Restore<input type="file" accept="application/json" id="import-file" hidden /></label>
      <button type="button" class="pill danger" data-action="clear">Delete all</button>
    </div>`;
}

function saveProfileForm(form) {
  const note = document.getElementById("profile-note");
  if (!form.checkValidity()) {
    note.hidden = false;
    note.textContent = `Age ${MIN_AGE}–110, weight 30–250 kg and height 120–230 cm.`;
    return;
  }
  const data = new FormData(form);
  state.profile = {
    ...state.profile,
    sex: data.get("sex"),
    age: Number(data.get("age")),
    weightKg: Number(data.get("weightKg")),
    heightCm: Number(data.get("heightCm")),
    region: data.get("region"),
    language: data.get("language"),
    month: data.get("month") === "" ? undefined : Number(data.get("month")),
  };
  saveProfile(state.profile);
  const scroll = profileDialog.scrollTop;
  renderProfile();
  profileDialog.scrollTop = scroll;
  route();
}

// ---- Routing and events ----

function route() {
  state.view = location.hash === "#/overview" ? "overview" : "grid";
  if (state.view === "overview") state.editing = false;
  document.body.dataset.view = state.view;
  renderPills();
  if (state.view === "overview") renderOverview();
  else renderGrid();
}

// The items a card can step through: the grid, or the list it was opened from
function listAround(element) {
  if (element.dataset.list) return element.dataset.list.split(",");
  const container = element.closest("#grid, #eaten, tbody");
  if (container == null) return [];
  return [...new Set([...container.querySelectorAll("[data-id]")].map((el) => el.dataset.id))];
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (target == null) return;
  const { action, id } = target.dataset;
  if (action === "toggle") {
    toggleEaten(id);
  } else if (action === "zoom") {
    // while editing, tapping a tile does nothing but wobble
    if (state.editing && target.classList.contains("tile-main")) return;
    openCard(id, listAround(target));
  } else if (action === "details") {
    const card = zoom.querySelector(".card");
    card.scrollTo({ top: zoom.querySelector(".card-details").offsetTop - 12, behavior: "smooth" });
  } else if (action === "card-step") {
    stepCard(Number(target.dataset.step));
  } else if (action === "close-card") {
    closeCard();
  } else if (action === "done") {
    setEditing(false);
  } else if (action === "remove-tile") {
    setGrid(gridIds().filter((gridId) => gridId !== id));
    if (zoom.open) updateCardActions();
    if (finder.open) renderFinderList(document.getElementById("finder-input").value);
  } else if (action === "add-tile") {
    setGrid([...gridIds(), id]);
    if (zoom.open) updateCardActions();
    if (finder.open) renderFinderList(document.getElementById("finder-input").value);
  } else if (action === "add-items") {
    openFinder("add");
  } else if (action === "search") {
    openFinder("find");
  } else if (action === "find") {
    finder.close();
    openCard(id, [id]);
  } else if (action === "profile") {
    renderProfile();
    profileDialog.showModal();
    // focus the sheet itself, so no field or button lights up on opening
    profileDialog.focus();
  } else if (action === "close") {
    target.closest("dialog").close();
  } else if (action === "group") {
    state.table.group = target.dataset.group;
    if (!["name", "kcal"].includes(state.table.sortKey)) state.table.sortKey = "name";
    for (const button of target.parentElement.children) {
      button.setAttribute("aria-pressed", button === target);
    }
    renderTable();
  } else if (action === "sort") {
    const key = target.dataset.key;
    state.table.descending = state.table.sortKey === key ? !state.table.descending : key !== "name";
    state.table.sortKey = key;
    renderTable();
  } else if (action === "export") {
    const backup = { profile: state.profile, log: state.log, grid: state.savedGrid };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `dailyveggies-${today()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  } else if (action === "clear") {
    // a second tap confirms, instead of a blocking confirm() dialog
    if (target.dataset.armed !== "yes") {
      target.dataset.armed = "yes";
      target.textContent = "Tap again to delete";
      return;
    }
    clearAll();
    state.profile = loadProfile();
    state.log = loadLog();
    state.savedGrid = loadGrid();
    renderProfile();
    route();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.editing && document.querySelector("dialog[open]") == null) {
    setEditing(false);
    return;
  }
  if (zoom.open && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
    stepCard(event.key === "ArrowLeft" ? -1 : 1);
    return;
  }
  if ((event.key === "Enter" || event.key === " ") && event.target.matches("tr[data-action]")) {
    event.preventDefault();
    openCard(event.target.dataset.id, listAround(event.target));
  }
});

finder.addEventListener("input", (event) => renderFinderList(event.target.value));

profileDialog.addEventListener("change", async (event) => {
  const form = event.target.closest("#profile-form");
  if (form != null) saveProfileForm(form);
  if (event.target.id !== "import-file") return;
  const file = event.target.files[0];
  if (file == null) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.log == null || data.profile == null) throw new Error("not a backup");
    state.profile = { ...state.profile, ...data.profile };
    state.log = data.log;
    state.savedGrid = data.grid ?? null;
    saveProfile(state.profile);
    saveLog(state.log);
    if (state.savedGrid != null) saveGrid(state.savedGrid);
    renderProfile();
    route();
  } catch {
    document.getElementById("targets").textContent = "That file is not a Daily Veggies backup.";
  }
});

// Tapping the backdrop closes a sheet or the card. Escape closes the card
// with the same animation as the close button.
for (const dialog of [finder, profileDialog]) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}
zoom.addEventListener("click", (event) => {
  if (event.target === zoom) closeCard();
});
zoom.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeCard();
});

// A long press on a tile starts editing the grid. The click that follows
// the press must not open the card.
let pressTimer = null;
let pressStart = null;
let longPressed = false;
view.addEventListener("pointerdown", (event) => {
  // a new press: whatever click the last long press had is over
  longPressed = false;
  if (state.editing || event.target.closest(".tile-main") == null) return;
  pressStart = { x: event.clientX, y: event.clientY };
  pressTimer = setTimeout(() => {
    longPressed = true;
    navigator.vibrate?.(15);
    setEditing(true);
  }, 500);
});
view.addEventListener("pointermove", (event) => {
  if (pressTimer == null) return;
  if (Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y) > 10) {
    clearTimeout(pressTimer);
    pressTimer = null;
  }
});
for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
  view.addEventListener(type, () => {
    clearTimeout(pressTimer);
    pressTimer = null;
  });
}
view.addEventListener(
  "click",
  (event) => {
    if (!longPressed) return;
    longPressed = false;
    event.stopPropagation();
  },
  { capture: true },
);
// no "copy image" menu on a long press
view.addEventListener("contextmenu", (event) => {
  if (event.target.closest(".tile") != null) event.preventDefault();
});

// Swipe between cards. A swipe is not a tap, so the click after it must not
// turn the card.
let swipeStart = null;
let swiped = false;
zoom.addEventListener("pointerdown", (event) => {
  swipeStart = { x: event.clientX, y: event.clientY };
});
zoom.addEventListener("pointerup", (event) => {
  if (swipeStart == null) return;
  const dx = event.clientX - swipeStart.x;
  const dy = event.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  swiped = true;
  setTimeout(() => (swiped = false), 400);
  stepCard(dx < 0 ? 1 : -1);
});
zoom.addEventListener(
  "click",
  (event) => {
    if (!swiped) return;
    swiped = false;
    event.stopPropagation();
  },
  { capture: true },
);

// A new day may have started while the app was in the background
let lastSeen = today();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || today() === lastSeen) return;
  lastSeen = today();
  route();
});

// Updates: the service worker takes over as soon as a new version is
// downloaded, and the page then reloads into it. The browser looks for a new
// version when the app starts; a phone app woken from sleep doesn't start
// again, so look each time the app comes into view as well.
registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    if (registration == null) return;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      registration.update().catch(() => {
        // offline: can safely be ignored, it looks again next time
      });
    });
  },
});

window.addEventListener("hashchange", () => {
  window.scrollTo(0, 0);
  route();
});
route();
