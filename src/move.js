let topLayer = 0;

export function enableMoving(card, { x, y }, getCanvasPoint) {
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

  const point = getCanvasPoint(event);
  drag = {
    pointerId: event.pointerId,
    offsetX: point.x - x,
    offsetY: point.y - y,
  };
  handle.setPointerCapture(event.pointerId);
}

function moveNote(event) {
  if (drag?.pointerId !== event.pointerId) return;

  const point = getCanvasPoint(event);
  moveTo(point.x - drag.offsetX, point.y - drag.offsetY);
}

  function finishMove(event) {
    if (drag?.pointerId === event.pointerId) {
      drag = null;
    }
  }

  card.addEventListener("pointerdown", bringToFront);
  card.addEventListener("focusin", bringToFront);
  handle.addEventListener("pointerdown", startMove);
  handle.addEventListener("pointermove", moveNote);
  handle.addEventListener("lostpointercapture", finishMove);

  moveTo(x, y);
  bringToFront();
}