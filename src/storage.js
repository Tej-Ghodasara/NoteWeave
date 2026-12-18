const storageKey = "noteweave.workspace.v1";
const saveDelay = 250;

export function createWorkspaceStorage(readWorkspace, showStatus) {
  let savedValue = null;
  let timer = null;
  let blocked = false;

  function load() {
    try {
      savedValue = localStorage.getItem(storageKey);
      if (savedValue === null) return null;

      const workspace = JSON.parse(savedValue);
      if (!Array.isArray(workspace?.notes) || workspace.notes.some(note =>
        !Array.isArray(note?.topics) || note.topics.some(topic => typeof topic !== "string")
      )) {
        throw new Error("Invalid saved workspace");
      }
      return workspace;
    } catch {
      blocked = true;
      showStatus("Could not load the saved workspace. Autosave is paused in this tab.");
      return null;
    }
  }

  function flush() {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;

    try {
      if (localStorage.getItem(storageKey) !== savedValue) {
        blocked = true;
        showStatus("The workspace changed in another tab. Reload to resume autosave.");
        return;
      }

      const nextValue = JSON.stringify(readWorkspace());
      if (nextValue !== savedValue) {
        localStorage.setItem(storageKey, nextValue);
        savedValue = nextValue;
      }
      showStatus("");
    } catch {
      showStatus("Could not save your changes to browser storage.");
    }
  }

  function schedule() {
    if (blocked) return;
    clearTimeout(timer);
    timer = setTimeout(flush, saveDelay);
  }

  return { load, schedule, flush };
}
