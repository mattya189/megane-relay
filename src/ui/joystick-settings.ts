
export type Point = { x: number; y: number }
export type JoystickSettings = {
  mode: 'fixed' | 'semiFloating'
  size: number
  sensitivity: number
  opacity: number
  deadZone: number
  position: Point
  activationArea: 'narrow' | 'standard' | 'wide'
  followFinger: boolean
}

export const defaultJoystick: JoystickSettings = {
  mode: 'semiFloating',
  size: 1,
  sensitivity: 1,
  opacity: .6,
  deadZone: .034,
  position: { x: .18, y: .72 },
  activationArea: 'standard',
  followFinger: true,
}

