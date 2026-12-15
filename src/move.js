let topLayer = 0;

export function enableMoving(card, { x = 0, y = 0 } = {}) {
  const handle = card.querySelector("[data-move]");
  let drag = null;

  function moveTo(nextX, nextY) {
    x = Math.max(0, nextX);
    y = Math.max(0, nextY);
    card.style.left = `${x}px`;
    card.style.top = `${y}px`;
  }

  function bringToFront() {
    card.style.zIndex = String(++topLayer);
  }

  function startMove(event) {
    if (event.button !== 0 || drag) return;

    drag = {
      pointerId: event.pointerId,
      offsetX: event.pageX - x,
      offsetY: event.pageY - y,
    };
    handle.setPointerCapture(event.pointerId);
  }

  function moveNote(event) {
    if (drag?.pointerId !== event.pointerId) return;

    moveTo(event.pageX - drag.offsetX, event.pageY - drag.offsetY);
  }

  function finishMove(event) {
    if (drag?.pointerId === event.pointerId) {
      drag = null;
    }
  }

  card.addEventListener("pointerdown", bringToFront);
  handle.addEventListener("pointerdown", startMove);
  handle.addEventListener("pointermove", moveNote);
  handle.addEventListener("lostpointercapture", finishMove);

  moveTo(x, y);
  bringToFront();
}