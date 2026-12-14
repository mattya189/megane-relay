// Rendering-only port of tarunru-hunt 8361328. Model references are local to Relay.
import { loadGLB } from '../visual/assets'
export const loadGameModel = (file: string) => loadGLB('models/characters/' + file)
