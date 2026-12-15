const note = {
  title: "",
  topics: ["", "", ""],
  content: "",
  collapsed: false,
};

const card = document.getElementById("note");
const titleInput = document.getElementById("note-title");
const topicList = document.getElementById("note-topics");
const topicInputs = topicList.querySelectorAll("input");
const contentPanel = document.getElementById("note-content");
const editor = document.getElementById("note-editor");
const toggleButton = document.getElementById("note-toggle");

function sortTopics(event) {
  // If focus moved to another topic input, let the user keep editing.
  if (topicList.contains(event.relatedTarget)) return;

  const sortedTopics = note.topics
    .map(topic => topic.trim())
    .filter(topic => topic !== "")
    .sort((a, b) => a.localeCompare(b));

  topicInputs.forEach((input, index) => {
    const topic = sortedTopics[index] ?? "";
    note.topics[index] = topic;
    input.value = topic;
  });
}

function renderCollapsedState() {
  contentPanel.hidden = note.collapsed;
  card.classList.toggle("is-collapsed", note.collapsed);
  toggleButton.textContent = note.collapsed ? "Expand" : "Collapse";
  toggleButton.setAttribute("aria-expanded", String(!note.collapsed));
}

function toggleNote() {
  note.collapsed = !note.collapsed;
  renderCollapsedState();
}

titleInput.addEventListener("input", () => {
  note.title = titleInput.value;
});

topicInputs.forEach((input, index) => {
  input.addEventListener("input", () => {
    note.topics[index] = input.value;
  });
});

topicList.addEventListener("focusout", sortTopics);

editor.addEventListener("input", () => {
  note.content = editor.value;
});

toggleButton.addEventListener("click", toggleNote);
renderCollapsedState();