import { enableMoving } from "./move.js";
import { createWorkspaceStorage } from "./storage.js";

const notesList = document.getElementById("notes");
const noteTemplate = document.getElementById("note-template");
const addNoteButton = document.getElementById("add-note");
const clearAllButton = document.getElementById("clear-all");
const emptyWorkspace = document.getElementById("empty-workspace");
const clearDialog = document.getElementById("clear-dialog");
const clearMessage = document.getElementById("clear-message");
const workspaceToolbar = addNoteButton.closest(".workspace-toolbar");
const zoomOutButton = document.getElementById("zoom-out");
const zoomResetButton = document.getElementById("zoom-reset");
const zoomInButton = document.getElementById("zoom-in");
const saveStatus = document.getElementById("save-status");
const minZoom = 50;
const maxZoom = 150;
const zoomStep = 10;
let zoomPercent = 100;
let nextNoteNumber = 1;
let activeNote = null;

const noteSizes = [
  "--note-expanded-width", "--note-expanded-height",
  "--note-collapsed-width", "--note-collapsed-height",
];
const storage = createWorkspaceStorage(readWorkspace, message => {
  saveStatus.hidden = !message;
  saveStatus.textContent = message;
});

function readWorkspace() {
  return {
    zoom: zoomPercent,
    notes: Array.from(notesList.children, card => ({
      title: card.querySelector("[data-title]").value,
      content: card.querySelector("textarea").value,
      topics: Array.from(card.querySelectorAll("[data-topic-fields] input"), input => input.value),
      draftTopic: card.querySelector("[data-new-topic]").value,
      collapsed: card.classList.contains("is-collapsed"),
      x: parseFloat(card.style.left),
      y: parseFloat(card.style.top),
      layer: Number(card.style.zIndex),
      sizes: noteSizes.map(property => card.style.getPropertyValue(property)),
    })),
  };
}

function getCanvasPoint({ clientX, clientY }) {
  const { left, top } = notesList.getBoundingClientRect();
  const scale = zoomPercent / 100;
  return { x: (clientX - left) / scale, y: (clientY - top) / scale };
}

function setCanvasZoom(percent, save = true) {
  const nextZoom = Math.max(minZoom, Math.min(maxZoom, percent));
  if (nextZoom === zoomPercent) return;

  const root = document.documentElement;
  const viewportCenter = {
    clientX: root.clientWidth / 2,
    clientY: (workspaceToolbar.getBoundingClientRect().bottom + root.clientHeight) / 2,
  };
  const anchor = getCanvasPoint(viewportCenter);

  zoomPercent = nextZoom;
  const scale = zoomPercent / 100;
  root.style.setProperty("--canvas-zoom", scale);

  const canvas = notesList.getBoundingClientRect();
  window.scrollBy({
    left: canvas.left + anchor.x * scale - viewportCenter.clientX,
    top: canvas.top + anchor.y * scale - viewportCenter.clientY,
    behavior: "instant",
  });

  zoomResetButton.textContent = `${zoomPercent}%`;
  zoomResetButton.setAttribute("aria-label", `Reset canvas zoom (${zoomPercent}%)`);
  zoomOutButton.disabled = zoomPercent === minZoom;
  zoomInButton.disabled = zoomPercent === maxZoom;
  if (save) storage.schedule();
}

function getNewNotePosition(card) {
  const gap = 16;
  const canvas = notesList.getBoundingClientRect();
  const { width, height } = card.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const left = Math.max(canvas.left, 0);
  const top = Math.max(canvas.top, workspaceToolbar.getBoundingClientRect().bottom + gap);
  const maxX = Math.max(left, clientWidth - width);
  const maxY = Math.max(top, clientHeight - height);
  const visibleNotes = Array.from(notesList.children)
    .filter(note => note !== card)
    .map(note => ({ note, bounds: note.getBoundingClientRect() }))
    .filter(({ bounds }) => bounds.right > left && bounds.left < clientWidth
      && bounds.bottom > top && bounds.top < clientHeight);

  const active = visibleNotes.find(({ note }) => note === activeNote)?.bounds;
  const preferredX = active ? Math.min(active.right + gap, maxX) : left;
  const preferredY = active ? Math.max(top, Math.min(active.top, maxY)) : top;
  const columns = new Set([left, maxX, preferredX]);
  const rows = new Set([top, maxY, preferredY]);

  for (const { bounds } of visibleNotes) {
    columns.add(bounds.left - width - gap);
    columns.add(bounds.right + gap);
    rows.add(bounds.top - height - gap);
    rows.add(bounds.bottom + gap);
  }

  let best = null;
  let bestDistance = Infinity;
  for (const y of rows) {
    if (y < top || y > maxY) continue;
    for (const x of columns) {
      if (x < left || x > maxX) continue;
      const distance = Math.abs(x - preferredX) + Math.abs(y - preferredY);
      if (distance >= bestDistance) continue;

      const overlaps = visibleNotes.some(({ bounds }) =>
        x < bounds.right + gap && x + width + gap > bounds.left
        && y < bounds.bottom + gap && y + height + gap > bounds.top
      );
      if (overlaps) continue;

      best = { x, y };
      bestDistance = distance;
    }
  }

  // If the viewport is full, offset the new card so its title stays in view.
  const anchor = active ?? visibleNotes[0]?.bounds;
  const position = best ?? {
    x: Math.max(left, Math.min(maxX, (anchor?.left ?? left) + 24)),
    y: Math.max(top, Math.min(maxY, (anchor?.top ?? top) + 24)),
  };
  return getCanvasPoint({ clientX: position.x, clientY: position.y });
}

function addNote(focusTitle = false, saved = null) {
  const card = noteTemplate.content.firstElementChild.cloneNode(true);
  const note = { topics: saved?.topics ?? [], collapsed: saved?.collapsed === true };
  const noteNumber = nextNoteNumber++;
  const defaultLabel = `Note ${noteNumber}`;

  const titleInput = card.querySelector("[data-title]");
  const topicsSection = card.querySelector("[data-topics]");
  const topicEditor = card.querySelector("[data-topic-editor]");
  const topicFields = card.querySelector("[data-topic-fields]");
  const newTopicInput = card.querySelector("[data-new-topic]");
  const topicSummary = card.querySelector("[data-topic-summary]");
  const contentPanel = card.querySelector("[data-content]");
  const toggleButton = card.querySelector("[data-toggle]");
  const noteFooter = card.querySelector("[data-note-footer]");
  const deleteNoteButton = card.querySelector("[data-delete]");

  titleInput.value = saved?.title ?? "";
  card.querySelector("textarea").value = saved?.content ?? "";
  newTopicInput.value = saved?.draftTopic ?? "";
  noteSizes.forEach((property, index) => {
    const size = saved?.sizes?.[index];
    if (typeof size === "string" && size) card.style.setProperty(property, size);
  });
  card.setAttribute("aria-label", titleInput.value.trim() || defaultLabel);
  contentPanel.id = `note-content-${noteNumber}`;
  toggleButton.setAttribute("aria-controls", contentPanel.id);

  function renderTopicFields() {
    const rows = note.topics.map((topic, index) => {
      const row = document.createElement("li");
      const input = document.createElement("input");

      input.type = "text";
      input.value = topic;
      input.setAttribute("aria-label", `Topic ${index + 1}`);

      row.append(input);
      return row;
    });

    topicFields.replaceChildren(...rows);
  }

  function saveTopics() {
    const values = Array.from(
      topicFields.querySelectorAll("input"),
      input => input.value
    );
    values.push(newTopicInput.value);

    note.topics = values
      .map(value => value.trim())
      .filter(value => value !== "")
      .sort((a, b) => a.localeCompare(b));

    newTopicInput.value = "";
    renderTopicFields();
    storage.schedule();
  }

  function renderCollapsedState() {
    const { collapsed, topics } = note;

    contentPanel.hidden = collapsed;
    noteFooter.hidden = collapsed;
    topicEditor.hidden = collapsed;
    topicSummary.hidden = !collapsed;
    topicsSection.hidden = collapsed && topics.length === 0;

    if (collapsed) {
      const rows = topics.map(topic => {
        const row = document.createElement("li");
        row.textContent = topic;
        return row;
      });
      topicSummary.replaceChildren(...rows);
    }

    card.classList.toggle("is-collapsed", collapsed);
    toggleButton.textContent = collapsed ? "Expand" : "Collapse";
    toggleButton.setAttribute("aria-expanded", String(!collapsed));
  }

  titleInput.addEventListener("input", () => {
    card.setAttribute("aria-label", titleInput.value.trim() || defaultLabel);
  });

  topicEditor.addEventListener("focusout", event => {
    if (!topicEditor.contains(event.relatedTarget)) {
      saveTopics();
    }
  });

  topicEditor.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.isComposing) return;

    event.preventDefault();
    newTopicInput.focus();
    saveTopics();
  });

  toggleButton.addEventListener("click", () => {
    if (!note.collapsed) saveTopics();
    note.collapsed = !note.collapsed;
    renderCollapsedState();
    storage.schedule();
  });

  deleteNoteButton.addEventListener("click", () => {
    const title = titleInput.value.trim() || "Untitled note";
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;

    const neighbor = card.nextElementSibling ?? card.previousElementSibling;
    if (activeNote === card) activeNote = null;
    card.remove();
    updateWorkspace();
    storage.schedule();

    const nextFocus = neighbor?.querySelector("[data-title]") ?? addNoteButton;
    nextFocus.focus();
    });

  function selectNote() {
    activeNote = card;
  }

  card.addEventListener("focusin", selectNote);
  card.addEventListener("pointerdown", selectNote);

  renderTopicFields();
  renderCollapsedState();
  enableResizing(card);
  notesList.append(card);
  updateWorkspace();
  const position = saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)
    ? { x: saved.x, y: saved.y }
    : getNewNotePosition(card);
  enableMoving(card, position, getCanvasPoint);

  if (focusTitle) titleInput.focus();
  return card;
}

function enableResizing(card) {
  let activeResize = null;

  function startResize(event) {
    if (event.button !== 0 || activeResize) return;

    const handle = event.currentTarget;
    const { width, height } = card.getBoundingClientRect();
    const { x, y } = getCanvasPoint(event);
    const scale = zoomPercent / 100;

    activeResize = {
      pointerId: event.pointerId,
      edge: handle.dataset.resize,
      mode: card.classList.contains("is-collapsed") ? "collapsed" : "expanded",
      startX: x,
      startY: y,
      width: width / scale,
      height: height / scale,
    };

    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
  }

  function resizeNote(event) {
    if (activeResize?.pointerId !== event.pointerId) return;

    const { edge, mode, startX, startY, width, height } = activeResize;
    const { x, y } = getCanvasPoint(event);

    if (edge !== "bottom") {
      const nextWidth = Math.max(0, width + x - startX);
      card.style.setProperty(`--note-${mode}-width`, `${nextWidth}px`);
    }

    if (edge !== "right") {
      const nextHeight = Math.max(0, height + y - startY);
      card.style.setProperty(`--note-${mode}-height`, `${nextHeight}px`);
    }
  }

  function finishResize(event) {
    if (activeResize?.pointerId === event.pointerId) {
      activeResize = null;
    }
  }

  for (const handle of card.querySelectorAll("[data-resize]")) {
    handle.addEventListener("pointerdown", startResize);
    handle.addEventListener("pointermove", resizeNote);
    handle.addEventListener("lostpointercapture", finishResize);
  }
}

function updateWorkspace() {
  const isEmpty = notesList.childElementCount === 0;
  clearAllButton.disabled = isEmpty;
  emptyWorkspace.hidden = !isEmpty;
}

clearAllButton.addEventListener("click", () => {
  const count = notesList.childElementCount;
  if (count === 0) return;

  clearMessage.textContent = count === 1
    ? "This will permanently delete 1 note."
    : `This will permanently delete all ${count} notes.`;

  clearDialog.returnValue = "";
  clearDialog.showModal();
});

clearDialog.addEventListener("close", () => {
  if (clearDialog.returnValue !== "clear") return;

  activeNote = null;
  notesList.replaceChildren();
  updateWorkspace();
  storage.schedule();
  addNoteButton.focus();
});

addNoteButton.addEventListener("click", () => {
  addNote(true);
  storage.schedule();
});
zoomOutButton.addEventListener("click", () => setCanvasZoom(zoomPercent - zoomStep));
zoomResetButton.addEventListener("click", () => setCanvasZoom(100));
zoomInButton.addEventListener("click", () => setCanvasZoom(zoomPercent + zoomStep));
for (const event of ["input", "lostpointercapture", "focusin", "pointerdown"]) {
  notesList.addEventListener(event, storage.schedule);
}
window.addEventListener("pagehide", storage.flush);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") storage.flush();
});

const savedWorkspace = storage.load();
if (savedWorkspace) {
  if (Number.isFinite(savedWorkspace.zoom)) setCanvasZoom(savedWorkspace.zoom, false);
  const layers = savedWorkspace.notes.map((note, index) => ({
    card: addNote(false, note),
    layer: Number.isFinite(note.layer) ? note.layer : index + 1,
  }));
  layers.sort((a, b) => a.layer - b.layer).forEach(({ card }, index) => {
    card.style.zIndex = String(index + 1);
  });
  updateWorkspace();
} else {
  addNote();
}
