/**
 * input.js
 * Keyboard input manager with edge-triggered justPressed tracking.
 */
export class InputManager {
  constructor(canvas = null) {
    this.canvas = canvas;
    this.pressed = new Set();
    this.justPressed = new Set();
    this.pointerX = 0;
    this.pointerY = 0;
    this.pointerDown = false;
    this.pointerJustPressed = false;
    this.preventedKeys = new Set([
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Space",
    ]);

    this._onKeyDown = (event) => {
      if (this.preventedKeys.has(event.code)) {
        event.preventDefault();
      }
      if (!this.pressed.has(event.code)) {
        this.justPressed.add(event.code);
      }
      this.pressed.add(event.code);
    };

    this._onKeyUp = (event) => {
      this.pressed.delete(event.code);
    };

    this._updatePointerCoords = (event) => {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      this.pointerX = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
      this.pointerY = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
    };

    this._onPointerDown = (event) => {
      this._updatePointerCoords(event);
      this.pointerDown = true;
      this.pointerJustPressed = true;
    };

    this._onPointerMove = (event) => {
      this._updatePointerCoords(event);
    };

    this._onPointerUp = () => {
      this.pointerDown = false;
    };

    this._onBlur = () => {
      this.pressed.clear();
      this.justPressed.clear();
      this.pointerDown = false;
    };

    window.addEventListener("keydown", this._onKeyDown, { passive: false });
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("pointermove", this._onPointerMove);
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("blur", this._onBlur);
    if (this.canvas) {
      this.canvas.addEventListener("pointerdown", this._onPointerDown);
    }
  }

  isDown(code) {
    return this.pressed.has(code);
  }

  wasPressed(code) {
    return this.justPressed.has(code);
  }

  getMoveX() {
    const left = this.isDown("ArrowLeft") || this.isDown("KeyA") ? 1 : 0;
    const right = this.isDown("ArrowRight") || this.isDown("KeyD") ? 1 : 0;
    return right - left;
  }

  getJumpPressed() {
    return (
      this.wasPressed("Space") ||
      this.wasPressed("ArrowUp") ||
      this.wasPressed("KeyW")
    );
  }

  getConfirmPressed() {
    return this.wasPressed("Enter") || this.wasPressed("Space");
  }

  /**
   * Clear edge-triggered flags at the end of each fixed simulation step.
   */
  endFrame() {
    this.justPressed.clear();
    this.pointerJustPressed = false;
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("pointermove", this._onPointerMove);
    window.removeEventListener("pointerup", this._onPointerUp);
    window.removeEventListener("blur", this._onBlur);
    if (this.canvas) {
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    }
  }
}
