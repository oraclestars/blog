export interface CameraMoveInput {
  right: number;
  forward: number;
  up: number;
  yaw: number;
}

const activeInput: CameraMoveInput = {
  right: 0,
  forward: 0,
  up: 0,
  yaw: 0,
};

export function setTouchMoveAxis(axis: keyof CameraMoveInput, value: number) {
  activeInput[axis] = value;
}

export function resetTouchMoveInput() {
  activeInput.right = 0;
  activeInput.forward = 0;
  activeInput.up = 0;
  activeInput.yaw = 0;
}

export function getTouchMoveInput(): Readonly<CameraMoveInput> {
  return activeInput;
}
