import { AnimationMixer, Group, MathUtils, Object3D, Quaternion, Vector3, type AnimationClip } from 'three'
import type { Boss } from '../types'

const {clamp, smoothstep, lerp} = MathUtils
const {sin, cos, PI} = Math
const handMoves = new Set(['snap', 'slam', 'grab', 'dig', 'push', 'shield', 'combo', 'charge'])

/** The two supplied clips animate only the lower pincer and the jaw. Layer them
 * on a planted biped gait and a world-space reach target on the right shoulder.
 * The combat windup ends at time zero; combo and charge offset contact to .70.
 */
export function boarMotion(asset: Group, clips: AnimationClip[], mixer: AnimationMixer) {
  const rig: Record<string, Object3D> = {}
  asset.traverse(obj => { rig[obj.name] = obj })
  const hip = rig.Pelvis, origin = hip.position.clone()
  const shoulder = rig.RightShoulder
  const contact = new Vector3(-2.86, 1.33, .28)
  asset.updateMatrixWorld(true)
  const rest = shoulder.worldToLocal(contact.clone()).normalize()
  const aim = new Vector3()
  const prior = new Quaternion(), inverse = new Quaternion()
  const chain = [rig.Root, hip, rig.Spine, rig.Chest]
  const feet = ['Right','Left'].map((name, i) => {
    const nodes = ['Foot','Shin','Thigh'].map(part => rig[name + part])
    return { side: i ? 1 : -1, nodes, sole: -nodes.reduce((n, joint) => n + joint.position.y, origin.y) }
  })
  const sample = (name: string) => {
    const action = mixer.clipAction(clips.find(c => c.name === name)!)
    action.play()
    action.paused = true
    return action
  }
  const claw = sample('ClawSnap'), jaw = sample('JawOpen')
  let t = 0, cycle = 0, gait = 0, down = 0
  return (dt: number, b: Boss) => {
    t += dt
    const stage = b.stage, move = b.attack
    const dead = b.dead || stage === 'dead'
    const stunned = b.stun > 0 || stage === 'down'
    const mobile = !(dead || stunned)
    const power = mobile ? move : ''
    const winding = stage === 'windup'
    const active = stage === 'active'
    const recovering = stage === 'recovery'
    const u = clamp((b.timer || 0) / (b.duration || 1), 0, 1)
    const pull = winding ? smoothstep(u, 0, .79) : active || recovering ? 1 : 0
    const fade = recovering ? 1 - smoothstep(u, .05, .9) : 1
    const run = active && (power === 'rush' || power === 'charge')
    const step = !mobile ? 0 : run ? 1 : stage === 'walk' ? .58 : 0
    gait = MathUtils.damp(gait, step, 15, dt)
    cycle += dt * (run ? 14 : 8.5)
    const march = sin(cycle) * gait
    const breath = sin(t * 3.2)
    const recoil = clamp((b.hit || 0) * 5, 0, 1)
    down = dead ? Math.min(1, down + dt * 1.14) : MathUtils.damp(down, stunned ? .72 : 0, 5, dt)
    const collapse = smoothstep(down, .22, 1)
    const combo = power === 'combo' || power === 'charge'
    const tusks = power === 'tusk' || power === 'lift' || power === 'rush' || combo
    const swinging = handMoves.has(power)
    const shield = power === 'shield'
    const scrape = power === 'dig'
    const slam = power === 'slam'
    const grab = power === 'grab'
    const push = power === 'push'
    const after = combo ? .7 : 0
    const clock = winding ? u - 1 : active ? u : recovering ? 1 + u : -1
    const strike = smoothstep(clock, after - (combo ? .31 : .17), after + .035)
    const jawStrike = smoothstep(clock, -.1, .1)
    const rise = grab ? smoothstep(clock, .29, .78) : scrape ? smoothstep(clock, .05, .76) : 0
    const close = shield ? 1 : slam || push ? .9 : smoothstep(clock, after - .09, after + .06)
    const weight = pull * fade * Number(swinging)
    const headWeight = pull * fade * Number(tusks) * (combo ? 1 - strike : 1)
    const swing = power === 'tusk' || power === 'combo' ? lerp(-.78, .81, smoothstep(clock, -.09, .46)) : 0
    const lift = power === 'lift' ? smoothstep(clock, -.03, .34) : 0
    // Bend both knees in opposition so the body can dip without sinking its toes.
    const bend = .066 * (1 + breath) + .23 * headWeight + .11 * weight + .46 * down
    const lean = .025 * breath + .12 * gait + .33 * headWeight * (1 - lift * 1.46)
      + weight * ((shield ? -.09 : .29) * strike - (slam ? .17 : .09)) - .15 * recoil + .69 * down
    hip.position.copy(origin)
    hip.position.x += .095 * march + .19 * weight - .46 * collapse
    hip.position.z += .1 * gait + (shield ? -.15 : .13) * weight * strike + .19 * headWeight
    hip.rotation.set(.06 * down, .08 * march, -.08 * collapse)
    let support = Infinity
    for (const {side, nodes, sole} of feet) {
      const [foot, calf, leg] = nodes
      const knee = Math.max(0, cos(cycle) * side) * gait
      const thigh = bend + .53 * march * side + .28 * knee
      const shin = -.92 * bend + .42 * march * side - .26 * knee
      leg.rotation.x = -thigh
      calf.rotation.x = -shin + thigh
      foot.rotation.x = shin + .22 * knee
      aim.set(0, sole, .21)
      for (const n of nodes) aim.applyQuaternion(n.quaternion).add(n.position)
      support = Math.min(support, aim.applyQuaternion(hip.quaternion).y)
    }
    hip.position.y = -support
    rig.Spine.rotation.set(.62 * lean, .31 * headWeight * swing - .06 * march, -.047 * march - .18 * collapse)
    rig.Chest.rotation.set(.38 * lean, .13 * weight * strike + .23 * headWeight * swing, -.04 * weight)
    rig.Neck.rotation.set(.16 * headWeight - .22 * recoil, .38 * headWeight * swing, -.08 * headWeight + .035 * breath)
    rig.Head.rotation.set(.025 * sin(t * 3.2 - .45) - .37 * lift * headWeight + .25 * down, .12 * swing * headWeight + .09 * sin(t * 1.75), .12 * recoil)
    rig.Mane.rotation.x = -.075 * sin(t * 3.2 - .6) + .2 * headWeight + .13 * march
    rig.Mantle.rotation.z = -.06 * breath - .12 * weight
    rig.LeftUpperArm.rotation.set(.33 * march, -.16 * headWeight + .19 * weight, .17 * weight + .06 * breath + .79 * collapse)
    rig.LeftForearm.rotation.set(-.28 * weight - .08 * breath, -.19 * headWeight, .19 * recoil + .27 * collapse)
    rig.LeftHand.rotation.x = .19 * sin(t * 3.2 - 1) + .09 * march
    // Solve in the local chest frame. The planted reach keeps the giant claw
    // centred near (-.55, 1.3, 2.7), including during the running combo.
    shoulder.rotation.set(.04 * march, .09 * march, -.11 - .029 * breath - .15 * gait + .29 * collapse)
    if (weight > 0) {
      const startX = slam ? -2.36 : grab ? -2.09 : -3
      const startY = slam ? 5.54 : scrape ? 1.06 : push ? 2.74 : 2.01
      const endX = push ? lerp(-.75, 1.24, smoothstep(clock, -.07, .8)) : -.55
      const endY = (slam || scrape ? .98 : 1.35) + rise * (grab ? 2.87 : 2.16)
      const endZ = grab && rise > 0 ? 2.78 - .7 * rise : 2.78
      if (shield) aim.set(-.28, 2.31, 2.63)
      else aim.set(lerp(startX, endX, strike), lerp(startY, endY, strike), lerp(.95, endZ, strike))
      // Ancestor matrices above the visual pivot may be nonidentity (menu).
      // Transform only through this skeleton's local chain.
      for (const node of chain) {
        aim.sub(node.position).applyQuaternion(inverse.copy(node.quaternion).invert())
      }
      aim.sub(shoulder.position).normalize()
      prior.copy(shoulder.quaternion)
      shoulder.quaternion.setFromUnitVectors(rest, aim).slerp(prior, 1 - weight)
    }
    rig.RightUpperArm.rotation.x = .02 * breath + .075 * march
    rig.RightWrist.rotation.x = -.18 * weight * rise
    jaw.time = .53 * Math.min(1, .06 + .06 * breath + headWeight * (1 - .75 * jawStrike) + weight * .42 + down)
    claw.time = .59 * Math.max(0, .18 + .06 * sin(PI * t) + weight * (close - .18))
    mixer.update(0)
  }
}
