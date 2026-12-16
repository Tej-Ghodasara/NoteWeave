import { enableMoving } from "./move.js";

const notesList = document.getElementById("notes");
const noteTemplate = document.getElementById("note-template");
const addNoteButton = document.getElementById("add-note");
const clearAllButton = document.getElementById("clear-all");
const emptyWorkspace = document.getElementById("empty-workspace");
const clearDialog = document.getElementById("clear-dialog");
const clearMessage = document.getElementById("clear-message");
let nextNoteNumber = 1;

function addNote(focusTitle = false) {
  const card = noteTemplate.content.firstElementChild.cloneNode(true);
  const note = { topics: [], collapsed: false };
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

  card.setAttribute("aria-label", defaultLabel);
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
  });

  deleteNoteButton.addEventListener("click", () => {
    const title = titleInput.value.trim() || "Untitled note";
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;

    const neighbor = card.nextElementSibling ?? card.previousElementSibling;
    card.remove();
    updateWorkspace();

    const nextFocus = neighbor?.querySelector("[data-title]") ?? addNoteButton;
    nextFocus.focus();
    });

  const startY = Array.from(notesList.children).reduce(
    (bottom, existingCard) =>
      Math.max(bottom, existingCard.offsetTop + existingCard.offsetHeight + 16),
    0
  );

  renderCollapsedState();
  enableResizing(card);
  enableMoving(card, { y: startY });
  notesList.append(card);
  updateWorkspace();

  if (focusTitle) titleInput.focus();
}

function enableResizing(card) {
  let activeResize = null;

  function startResize(event) {
    if (event.button !== 0 || activeResize) return;

    const handle = event.currentTarget;
    const { width, height } = card.getBoundingClientRect();

    activeResize = {
      pointerId: event.pointerId,
      edge: handle.dataset.resize,
      mode: card.classList.contains("is-collapsed") ? "collapsed" : "expanded",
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

  notesList.replaceChildren();
  updateWorkspace();
  addNoteButton.focus();
});

addNoteButton.addEventListener("click", () => addNote(true));
addNote();