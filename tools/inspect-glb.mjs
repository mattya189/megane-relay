// GLB intake report. Run locally with Node. No DOM, GPU or network is required.
// GLTFLoader is used for the same skinning and meshopt decoding as the game.
import { readFile, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { AnimationMixer, Box3, LoopOnce, Matrix4, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const round = n => Math.round(n * 1000) / 1000
const xyz = v => v.toArray().map(round)
const center = box => xyz(box.getCenter(new Vector3()))
const size = box => xyz(box.getSize(new Vector3()))
const mib = bytes => round(bytes / 1048576)

export function parseGlb(b) {
  if (b.length < 20 || b.toString('ascii', 0, 4) !== 'glTF' || b.readUInt32LE(4) !== 2 ||
      b.readUInt32LE(8) !== b.length || b.toString('ascii', 16, 20) !== 'JSON')
    throw Error('Invalid glTF 2.0 GLB header or truncated file')
  const end = 20 + b.readUInt32LE(12)
  if (end > b.length || end % 4) throw Error('Invalid GLB JSON chunk')
  const d = JSON.parse(b.toString('utf8', 20, end))
  if (d.asset?.version !== '2.0') throw Error('Expected glTF 2.0')
  if ([...d.buffers ?? [], ...d.images ?? []].some(i => i.uri && !i.uri.startsWith('data:')))
    throw Error('External references are unsupported. Embed images and buffers in the GLB.')
  let bin
  for (let offset = end; offset < b.length;) {
    const length = b.readUInt32LE(offset)
    const type = b.readUInt32LE(offset + 4)
    if (offset + length + 8 > b.length || length % 4) throw Error('Invalid binary chunk')
    if (type === 0x004e4942) bin = b.subarray(offset + 8, offset + length + 8)
    offset += 8 + length
  }
  if (!d.buffers?.[0]?.uri && (d.buffers?.[0]?.byteLength ?? 0) > (bin?.length ?? 0))
    throw Error('Missing GLB binary payload')
  return { d, bin, end }
}

// Remove the texture stage without editing the input asset.
function geometryOnly(b, d, end) {
  const doc = { ...d, materials: d.materials?.map(() => ({})), images: [], textures: [] }
  const json = Buffer.from(JSON.stringify(doc))
  const len = Math.ceil(json.length / 4) * 4
  const data = Buffer.alloc(20 + len + b.length - end, 32)
  b.copy(data, 0, 0, 20)
  data.writeUInt32LE(data.length, 8)
  data.writeUInt32LE(len, 12)
  json.copy(data, 20)
  b.copy(data, 20 + len, end)
  return data.buffer
}

function imageSize(b) {
  if (!b || b.length < 30) return
  if (b.toString('ascii', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)]
  if (b.toString('ascii', 1, 6) === 'KTX 2') return [b.readUInt32LE(20), b.readUInt32LE(24)]
  if (b.toString('ascii', 8, 12) === 'WEBP') {
    const t = b.toString('ascii', 12, 16)
    if (t === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
    if (t === 'VP8 ') return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]
    if (t === 'VP8L') return [(b.readUInt32LE(21) & 16383) + 1, ((b.readUInt32LE(21) >> 14) & 16383) + 1]
  }
  if (b.readUInt16BE(0) !== 0xffd8) return
  for (let i = 2; i + 9 < b.length && b[i] === 255;) {
    const marker = b[i+1]
    if (marker === 255) { i++; continue }
    if (marker === 0xda || marker === 0xd9) return
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]
    i += b.readUInt16BE(i + 2) + 2
  }
}
function textureInfo(d, bin) {
  return (d.images ?? []).map((img, i) => {
    const view = d.bufferViews?.[img.bufferView]
    const start = view?.byteOffset ?? 0
    const buf = view?.buffer === 0 ? bin?.subarray(start, start + view.byteLength)
      : img.uri?.includes(';base64,') ? Buffer.from(img.uri.split(',')[1], 'base64') : undefined
    const [width, height] = imageSize(buf) ?? []
    return { name: img.name ?? 'image-' + i, mime: img.mimeType, width, height,
      pixels: width && height ? width * height : 0 }
  })
}

function hierarchy(d) {
  const nodes = d.nodes ?? []
  const parents = new Map(nodes.flatMap((n, i) => (n.children ?? []).map(c => [c, i])))
  const joints = new Set((d.skins ?? []).flatMap(s => s.joints))
  const animated = new Set((d.animations ?? []).flatMap(a => a.channels.map(c => c.target.node)))
  const name = i => nodes[i]?.name || '#' + i
  return nodes.map((n, i) => ({
    index: i, name: name(i), parent: parents.has(i) ? name(parents.get(i)) : null,
    bone: joints.has(i), animated: animated.has(i), mesh: n.mesh
  }))
}

// Follow dominant-weight bones or the nearest animated ancestor of a rigid part.
// This produces candidate hit volumes only, never automatic gameplay damage.
function geometryStats(scene, nodes) {
  const groups = new Map(), animated = new Set(nodes.filter(n => n.animated).map(n => n.name))
  const buffers = new Set()
  const p = new Vector3(), matrix = new Matrix4(), bounds = new Box3()
  let triangles = 0, calls = 0, vertices = 0
  scene.updateMatrixWorld(true)
  scene.traverse(m => {
    if (!m.isMesh) return
    const g = m.geometry, position = g.attributes.position
    for (const a of [g.index, ...Object.values(g.attributes), ...Object.values(g.morphAttributes).flat()])
      if (a) buffers.add(a.isInterleavedBufferAttribute ? a.data : a)
    const count = m.isInstancedMesh ? m.count : 1
    const skin = g.attributes.skinIndex, weights = g.attributes.skinWeight
    let parent = m
    while (parent.parent && parent.parent !== scene && !animated.has(parent.name)) parent = parent.parent
    if (!animated.has(parent.name)) parent = m
    calls += Math.max(1, g.groups.length)
    vertices += count * position.count
    triangles += count * Math.floor((g.index?.count ?? position.count) / 3)
    for (let j = 0; j < count; j++) {
      if (m.isInstancedMesh) { m.getMatrixAt(j, matrix); matrix.premultiply(m.matrixWorld) }
      else matrix.copy(m.matrixWorld)
      for (let i = 0; i < position.count; i++) {
        let part = parent
        if (m.isSkinnedMesh && skin && weights) {
          let k = 0
          for (let t = 1; t < 4; t++) if (weights.getComponent(i, t) > weights.getComponent(i, k)) k = t
          part = m.skeleton.bones[skin.getComponent(i, k)] ?? parent
        }
        if (!groups.has(part)) groups.set(part, new Box3())
        m.getVertexPosition(i, p).applyMatrix4(matrix)
        bounds.expandByPoint(p)
        groups.get(part).expandByPoint(p)
      }
    }
  })
  if (bounds.isEmpty() || !size(bounds).every(Number.isFinite)) throw Error('Model has no finite mesh bounds')
  const contacts = [...groups].map(([part, box]) => ({
    node: part.name, center: center(box), size: size(box), floor: round(box.min.y)
  })).filter(c => Math.max(...c.size) > 0.01)
  const geometryBytes = [...buffers].reduce((sum, a) => sum + a.array.byteLength, 0)
  return { vertices, triangles, calls, geometryBytes, size: size(bounds), center: center(bounds),
    min: xyz(bounds.min), max: xyz(bounds.max), groundY: round(bounds.min.y), contacts }
}

function direction(scene) {
  const all = []
  scene.traverse(o => all.push(o))
  const head = all.find(o => /^(?:head|頭)$/i.test(o.name))
  const body = all.find(o => /^(?:reel_root|pelvis|hips|chest|body|spine|胴体)$/i.test(o.name))
  const tip = all.find(o => /^(?:fx_breath|jaw|jaw_upper|snout|鼻)$/i.test(o.name))
  if (!head) return { axis: '未判定' }
  for (const [from, to] of [[body, head], [head, tip]]) {
    if (!from || !to) continue
    const delta = to.getWorldPosition(new Vector3()).sub(from.getWorldPosition(new Vector3()))
    const axis = Math.abs(delta.x) > Math.abs(delta.z) ? 'x' : 'z'
    if (Math.abs(delta[axis]) > .02) return { axis: (delta[axis] > 0 ? '+' : '−') + axis.toUpperCase(),
      nodes: [from.name, to.name], delta: xyz(delta) }
  }
  return { axis: '未判定' }
}

// Sample pivots only, not every skinned vertex on every frame. Useful for checking
// the geometry of a telescoping rig. These are not collision time windows.
function clipInfo(scene, clips) {
  const mixer = new AnimationMixer(scene)
  let head = null
  scene.traverse(o => { if (/^(?:head|頭)$/i.test(o.name)) head = o })
  const p = new Vector3()
  return clips.map(clip => {
    const result = { name: clip.name, seconds: round(clip.duration), tracks: clip.tracks.length }
    if (head && clip.duration > 0) {
      const action = mixer.clipAction(clip).setLoop(LoopOnce, 1)
      action.clampWhenFinished = true
      action.play()
      let max = -1
      for (let i = 0; i <= 24; i++) {
        const t = clip.duration * i / 24
        mixer.setTime(t)
        head.getWorldPosition(p)
        const dist = Math.hypot(p.x, p.z)
        if (dist > max) {
          max = dist
          result.head = { maxXZ: round(dist), time: round(t), position: xyz(p) }
        }
      }
      action.stop()
    }
    return result
  })
}

export async function loadGeometry(file) {
  const b = await readFile(file)
  const { d, bin, end } = parseGlb(b)
  const { scene, animations } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(geometryOnly(b, d, end), '')
  return { b, d, bin, scene, animations }
}

export async function inspect(file) {
  const { b, d, bin, scene, animations } = await loadGeometry(file)
  const nodes = hierarchy(d), stats = geometryStats(scene, nodes), images = textureInfo(d, bin)
  const textureBytes = images.reduce((sum, i) => sum + i.pixels * 4 * 4 / 3, 0)
  return {
    file: basename(file), hash: createHash('sha256').update(b).digest('hex'), bytes: b.length, asset: d.asset,
    extensions: d.extensionsUsed ?? [], meshes: d.meshes?.length ?? 0, materials: d.materials?.length ?? 0,
    textures: d.textures?.length ?? 0, bones: nodes.filter(n => n.bone).length, images,
    memoryMiB: { geometry: mib(stats.geometryBytes), rgbaMipMaps: mib(textureBytes),
      combined: mib(stats.geometryBytes + textureBytes), unknownImages: images.filter(i => !i.pixels).length },
    ...stats, forward: direction(scene), clips: clipInfo(scene, animations), nodes
  }
}

const esc = value => String(value ?? '—').replaceAll('&','&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('|', '&#124;').replaceAll('\n', ' ')
function table(columns, rows) {
  return ['| ' + columns.join(' | ') + ' |','|' + '---|'.repeat(columns.length),
    ...rows.map(r => '| ' + r.map(esc).join(' | ') + ' |')].join('\n')
}

export function markdown(reports) {
  const overview = table(['GLB', 'ファイル MiB', '外寸 XYZ (m)', '地面候補 Y', '前方候補', '三角形', '描画回数', '概算 MiB'],
    reports.map(r => [r.file, mib(r.bytes), r.size.join(' × '), r.groundY, r.forward.axis, r.triangles, r.calls, r.memoryMiB.combined]))
  const details = reports.map(r => {
    const fields = table(['メッシュ', 'マテリアル', 'テクスチャ', '画像', '頂点', 'ノード', 'ボーン', 'クリップ'],
      [[r.meshes, r.materials, r.textures, r.images.length, r.vertices, r.nodes.length, r.bones, r.clips.length]])
    const clips = table(['クリップ', '秒', 'トラック', '頭部の原点距離 XZ (m)', '最遠時刻 (秒)'],
      r.clips.map(c => [c.name, c.seconds, c.tracks, c.head?.maxXZ, c.head?.time]))
    const bodies = table(['部位', '中心 XYZ (m)', '外寸 XYZ (m)', '下端 Y'],
      r.contacts.map(c => [c.node, c.center.join(', '), c.size.join(', '), c.floor]))
    const nodes = table(['番号', 'ノード', '親', '種類', '動作トラック'],
      r.nodes.map(n => [n.index, n.name, n.parent, n.bone ? '骨' : n.mesh != null ? 'メッシュ' : 'ノード', n.animated ? '有' : '']))
    const images = table(['画像', '形式', '幅 px', '高さ px'], r.images.map(i => [i.name, i.mime, i.width, i.height]))
    return ['## ' + esc(r.file),
      '書き出し元 ' + esc(r.asset.generator) + '  \nSHA-256 ' + r.hash,
      fields,
      '形状データ ' + r.memoryMiB.geometry + ' MiB、画像 ' + r.memoryMiB.rgbaMipMaps + ' MiB、寸法不明の画像 ' + r.memoryMiB.unknownImages + ' 点。  \n' +
      '最小頂点 [' + r.min.join(', ') + ']、最大頂点 [' + r.max.join(', ') + ']。前方推定の基準 ' + esc(r.forward.nodes?.join(' → ')) + '。',
      r.clips.length ? clips : '動作クリップなし。',
      '<details><summary>当たり判定候補 ' + r.contacts.length + ' 件</summary>', bodies, '</details>',
      '<details><summary>ボーンとノードの親子関係</summary>', nodes, '</details>',
      ...(r.images.length ? ['<details><summary>テクスチャの内訳</summary>', images, '</details>'] : [])
    ].join('\n\n')
  })
  return ['# GLB 解析レポート', overview,
    '初期姿勢を glTF の単位で計測した。XYZ は右手座標系で上方向は +Y。接地候補は全頂点の下端、前方候補は胴から頭または顎への水平軸を使う。フィールドの床や非対称な姿勢は別途確認する。',
    '三角形と描画回数は既定シーンで全メッシュを一度ずつ描く場合の目安。インスタンスを含み、ゲーム側のバッチ化、カリング、影、透明物の追加パスは含まない。メモリは展開後の頂点・インデックスと全画像を RGBA8 化してミップマップ込みで計算する。重複した CPU バッファやドライバ、描画先、寸法不明の画像は除外した。',
    '当たり判定候補は支配ウェイトの骨または可動親ごとの初期姿勢の境界箱。ごく小さい格納中の節は省いた。頭部の最遠位置は各クリップの 25 点を標本とした概算。実戦の判定には移動、向き、攻撃区間も適用する。',
    ...details, ''].join('\n\n')
}

async function cli(args) {
  let out
  const md = args.indexOf('--md')
  if (md !== -1) {
    if (!args[md+1]?.endsWith('.md')) throw Error('--md needs an output file ending in .md')
    out = args.splice(md, 2)[1]
  }
  if (!args.length || args.includes('--help')) {
    console.log('npm run inspect:glb -- [--md report.md] public/models/monsters/*.glb')
    return
  }
  const reports = []
  for (const f of args) reports.push(await inspect(f))
  if (out) {
    await writeFile(out, markdown(reports))
    console.log('Saved ' + reports.length + ' model reports to ' + out)
  } else console.log(JSON.stringify(reports, null, 2))
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  cli(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1 })
}
