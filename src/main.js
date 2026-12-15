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