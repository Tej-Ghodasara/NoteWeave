import { enableMoving } from "./move.js";

const note = {
  title: "",
  topics: [],
  content: "",
  collapsed: false,
};

const card = document.getElementById("note");
const titleInput = document.getElementById("note-title");
const topicsSection = document.getElementById("note-topics");
const topicEditor = document.getElementById("topic-editor");
const topicFields = document.getElementById("topic-fields");
const newTopicInput = document.getElementById("new-topic");
const topicSummary = document.getElementById("topic-summary");
const contentPanel = document.getElementById("note-content");
const editor = document.getElementById("note-editor");
const toggleButton = document.getElementById("note-toggle");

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
}

function renderCollapsedState() {
  contentPanel.hidden = note.collapsed;
  topicEditor.hidden = note.collapsed;
  topicSummary.hidden = !note.collapsed;
  topicsSection.hidden = note.collapsed && note.topics.length === 0;

  const rows = note.topics.map(topic => {
    const row = document.createElement("li");
    row.textContent = topic;
    return row;
  });
  topicSummary.replaceChildren(...rows);

  card.classList.toggle("is-collapsed", note.collapsed);
  toggleButton.textContent = note.collapsed ? "Expand" : "Collapse";
  toggleButton.setAttribute("aria-expanded", String(!note.collapsed));
}

function toggleNote() {
  if (!note.collapsed) {
    saveTopics();
  }

  note.collapsed = !note.collapsed;
  renderCollapsedState();
}

topicEditor.addEventListener("focusout", event => {
  if (!topicEditor.contains(event.relatedTarget)) {
    saveTopics();
  }
});

topicEditor.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    saveTopics();
    newTopicInput.focus();
  }
});

titleInput.addEventListener("input", () => {
  note.title = titleInput.value;
});

editor.addEventListener("input", () => {
  note.content = editor.value;
});

toggleButton.addEventListener("click", toggleNote);

renderTopicFields();
renderCollapsedState();

let activeResize = null;

function startResize(event) {
  if (event.button !== 0 || activeResize) return;

  const handle = event.currentTarget;
  const { width, height } = card.getBoundingClientRect();

  activeResize = {
    pointerId: event.pointerId,
    edge: handle.dataset.resize,
    mode: note.collapsed ? "collapsed" : "expanded",
    startX: event.clientX,
    startY: event.clientY,
    width,
    height,
  };

  event.preventDefault();
  handle.setPointerCapture(event.pointerId);
}

function resizeNote(event) {
  if (activeResize?.pointerId !== event.pointerId) return;

  const { edge, mode, startX, startY, width, height } = activeResize;

  if (edge !== "bottom") {
    const nextWidth = Math.max(0, width + event.clientX - startX);
    card.style.setProperty(`--note-${mode}-width`, `${nextWidth}px`);
  }

  if (edge !== "right") {
    const nextHeight = Math.max(0, height + event.clientY - startY);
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

enableMoving(card);