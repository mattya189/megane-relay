# GLB 解析レポート

| GLB | ファイル MiB | 外寸 XYZ (m) | 地面候補 Y | 前方候補 | 三角形 | 描画回数 | 概算 MiB |
|---|---|---|---|---|---|---|---|
| boarscissor.glb | 9.078 | 6.467 × 4.052 × 3.834 | 0 | +Z | 103698 | 5 | 23.634 |
| bridamander.glb | 7.977 | 6.355 × 3.752 × 13.291 | 0.01 | +Z | 39116 | 2 | 47.306 |
| measurpent.glb | 7.245 | 6.312 × 2.921 × 2.274 | -0.011 | +X | 101020 | 163 | 25.977 |

初期姿勢を glTF の単位で計測した。XYZ は右手座標系で上方向は +Y。接地候補は全頂点の下端、前方候補は胴から頭または顎への水平軸を使う。フィールドの床や非対称な姿勢は別途確認する。

三角形と描画回数は既定シーンで全メッシュを一度ずつ描く場合の目安。インスタンスを含み、ゲーム側のバッチ化、カリング、影、透明物の追加パスは含まない。メモリは展開後の頂点・インデックスと全画像を RGBA8 化してミップマップ込みで計算する。重複した CPU バッファやドライバ、描画先、寸法不明の画像は除外した。

当たり判定候補は支配ウェイトの骨または可動親ごとの初期姿勢の境界箱。ごく小さい格納中の節は省いた。頭部の最遠位置は各クリップの 25 点を標本とした概算。実戦の判定には移動、向き、攻撃区間も適用する。

## boarscissor.glb

書き出し元 BOARSCISSOR  
SHA-256 d0340ff02d907209598d95aa78cbd8f5ce57d70168162aaf92e6da9459c1d63e

| メッシュ | マテリアル | テクスチャ | 画像 | 頂点 | ノード | ボーン | クリップ |
|---|---|---|---|---|---|---|---|
| 1 | 5 | 12 | 12 | 93888 | 37 | 36 | 2 |

形状データ 7.634 MiB、画像 16 MiB、寸法不明の画像 0 点。  
最小頂点 [-3.91, 0, -1.469]、最大頂点 [2.557, 4.052, 2.364]。前方推定の基準 Pelvis → Head。

| クリップ | 秒 | トラック | 頭部の原点距離 XZ (m) | 最遠時刻 (秒) |
|---|---|---|---|---|
| ClawSnap | 1.5 | 1 | 1.111 | 0 |
| JawOpen | 1.5 | 1 | 1.111 | 0 |

<details><summary>当たり判定候補 35 件</summary>

| 部位 | 中心 XYZ (m) | 外寸 XYZ (m) | 下端 Y |
|---|---|---|---|
| Pelvis | 0.04, 1.313, -0.243 | 1.983, 1.655, 1.653 | 0.485 |
| Spine | -0.028, 1.938, -0.143 | 1.976, 1.478, 1.961 | 1.199 |
| Chest | 0.163, 2.454, -0.173 | 2.491, 2.392, 2.593 | 1.258 |
| RightThigh | -0.885, 1.124, 0.189 | 1.634, 1.704, 1.846 | 0.272 |
| RightShin | -1.125, 0.693, 0.026 | 0.842, 1.168, 1.327 | 0.109 |
| RightFoot | -1.18, 0.229, 0.048 | 0.858, 0.457, 1.112 | 0 |
| LeftThigh | 0.736, 1.199, -0.102 | 1.8, 1.661, 1.644 | 0.368 |
| LeftShin | 1.124, 0.65, -0.241 | 0.948, 1.082, 1.375 | 0.109 |
| LeftFoot | 1.092, 0.251, -0.26 | 0.853, 0.502, 1.112 | 0 |
| LeftShoulder | 1.007, 2.524, 0.156 | 0.853, 1.694, 1.588 | 1.677 |
| LeftUpperArm | 1.756, 2.415, 0.208 | 1.252, 1.894, 1.678 | 1.469 |
| LeftForearm | 1.991, 1.778, 0.71 | 1.133, 1.251, 1.33 | 1.152 |
| LeftHand | 1.923, 1.445, 0.994 | 0.881, 0.65, 0.794 | 1.12 |
| LeftDigit1 | 1.591, 1.547, 1.028 | 0.27, 0.278, 0.279 | 1.408 |
| LeftDigit1End | 1.472, 1.387, 1.108 | 0.214, 0.422, 0.285 | 1.176 |
| LeftDigit2 | 1.876, 1.409, 1.248 | 0.234, 0.268, 0.29 | 1.275 |
| LeftDigit2End | 1.752, 1.167, 1.332 | 0.42, 0.398, 0.25 | 0.968 |
| LeftDigit3 | 2.078, 1.38, 1.152 | 0.273, 0.319, 0.309 | 1.22 |
| LeftDigit3End | 1.956, 1.11, 1.242 | 0.478, 0.413, 0.247 | 0.904 |
| LeftDigit4 | 2.204, 1.434, 0.95 | 0.267, 0.33, 0.262 | 1.269 |
| LeftDigit4End | 2.181, 1.18, 1.016 | 0.429, 0.461, 0.284 | 0.949 |
| RightShoulder | -0.469, 2.903, 0.238 | 1.15, 1.389, 1.785 | 2.208 |
| RightUpperArm | -1.38, 2.925, 0.194 | 1.001, 1.253, 1.586 | 2.298 |
| RightForearm | -1.959, 2.677, 0.299 | 0.938, 1.013, 1.089 | 2.171 |
| RightWrist | -2.806, 1.826, 0.309 | 1.895, 2.367, 1.098 | 0.643 |
| Head | 0.384, 2.768, 1.283 | 1.816, 1.802, 2.164 | 1.867 |
| Jaw | 0.319, 2.198, 1.736 | 0.743, 0.797, 0.817 | 1.8 |
| Neck | 0.347, 2.914, 0.598 | 2.027, 1.435, 1.524 | 2.197 |
| Mane | 0.441, 3.308, 0.992 | 1.778, 1.488, 1.694 | 2.563 |
| Scute | -0.157, 2.885, -0.785 | 1.597, 1.827, 0.809 | 1.972 |
| HipPlate | -0.877, 1.744, -0.041 | 1.042, 1.158, 1.401 | 1.165 |
| Patella | -1.266, 0.974, 0.516 | 0.369, 0.447, 0.427 | 0.75 |
| Mantle | -0.954, 3.108, 0.24 | 2.18, 1.45, 1.935 | 2.383 |
| RightClawFixed | -2.811, 2.004, 0.333 | 2.198, 2.098, 1.511 | 0.955 |
| RightClawMovable | -2.74, 0.511, 0.298 | 1.784, 0.798, 1.03 | 0.112 |

</details>

<details><summary>ボーンとノードの親子関係</summary>

| 番号 | ノード | 親 | 種類 | 動作トラック |
|---|---|---|---|---|
| 0 | Root | — | 骨 |  |
| 1 | Pelvis | Root | 骨 |  |
| 2 | Spine | Pelvis | 骨 |  |
| 3 | Chest | Spine | 骨 |  |
| 4 | Neck | Chest | 骨 |  |
| 5 | Head | Neck | 骨 |  |
| 6 | Jaw | Head | 骨 | 有 |
| 7 | RightShoulder | Chest | 骨 |  |
| 8 | RightUpperArm | RightShoulder | 骨 |  |
| 9 | RightForearm | RightUpperArm | 骨 |  |
| 10 | RightWrist | RightForearm | 骨 |  |
| 11 | RightClawFixed | RightWrist | 骨 |  |
| 12 | RightClawMovable | RightClawFixed | 骨 | 有 |
| 13 | LeftShoulder | Chest | 骨 |  |
| 14 | LeftUpperArm | LeftShoulder | 骨 |  |
| 15 | LeftForearm | LeftUpperArm | 骨 |  |
| 16 | LeftHand | LeftForearm | 骨 |  |
| 17 | RightThigh | Pelvis | 骨 |  |
| 18 | RightShin | RightThigh | 骨 |  |
| 19 | RightFoot | RightShin | 骨 |  |
| 20 | LeftThigh | Pelvis | 骨 |  |
| 21 | LeftShin | LeftThigh | 骨 |  |
| 22 | LeftFoot | LeftShin | 骨 |  |
| 23 | Mantle | RightShoulder | 骨 |  |
| 24 | Scute | Chest | 骨 |  |
| 25 | HipPlate | Pelvis | 骨 |  |
| 26 | Patella | RightShin | 骨 |  |
| 27 | Mane | Neck | 骨 |  |
| 28 | LeftDigit1 | LeftHand | 骨 |  |
| 29 | LeftDigit1End | LeftDigit1 | 骨 |  |
| 30 | LeftDigit2 | LeftHand | 骨 |  |
| 31 | LeftDigit2End | LeftDigit2 | 骨 |  |
| 32 | LeftDigit3 | LeftHand | 骨 |  |
| 33 | LeftDigit3End | LeftDigit3 | 骨 |  |
| 34 | LeftDigit4 | LeftHand | 骨 |  |
| 35 | LeftDigit4End | LeftDigit4 | 骨 |  |
| 36 | Boarscissor | — | メッシュ |  |

</details>

<details><summary>テクスチャの内訳</summary>

| 画像 | 形式 | 幅 px | 高さ px |
|---|---|---|---|
| hide_C | image/jpeg | 512 | 512 |
| hide_R | image/jpeg | 512 | 512 |
| hide_N | image/jpeg | 512 | 512 |
| fur_C | image/jpeg | 512 | 512 |
| fur_R | image/jpeg | 512 | 512 |
| fur_N | image/jpeg | 512 | 512 |
| shell_C | image/jpeg | 512 | 512 |
| shell_R | image/jpeg | 512 | 512 |
| shell_N | image/jpeg | 512 | 512 |
| ivory_C | image/jpeg | 512 | 512 |
| ivory_R | image/jpeg | 512 | 512 |
| ivory_N | image/jpeg | 512 | 512 |

</details>

## bridamander.glb

書き出し元 Bridamander &#124; Nuptial Flame 1.0  
SHA-256 25826b82465054009858598d690b63db6e01d14fb5a4bc9f05bb6d5f84787683

| メッシュ | マテリアル | テクスチャ | 画像 | 頂点 | ノード | ボーン | クリップ |
|---|---|---|---|---|---|---|---|
| 2 | 4 | 11 | 11 | 25603 | 169 | 120 | 33 |

形状データ 1.973 MiB、画像 45.333 MiB、寸法不明の画像 0 点。  
最小頂点 [-3.173, 0.01, -8.563]、最大頂点 [3.182, 3.761, 4.728]。前方推定の基準 Body → Head。

| クリップ | 秒 | トラック | 頭部の原点距離 XZ (m) | 最遠時刻 (秒) |
|---|---|---|---|---|
| Idle | 4.8 | 72 | 2.775 | 3.6 |
| Breathe | 3.4 | 72 | 2.777 | 2.55 |
| Threat | 2.3 | 45 | 2.77 | 0 |
| Roar | 2.8 | 53 | 2.77 | 0 |
| Walk | 1.48 | 83 | 2.795 | 0.987 |
| Sprint | 0.76 | 83 | 2.795 | 0.507 |
| TurnL | 1.34 | 83 | 2.801 | 0.223 |
| TurnR | 1.34 | 83 | 2.8 | 0.893 |
| Backstep | 1.72 | 83 | 2.795 | 0.287 |
| Bite | 1.13 | 52 | 3.129 | 0.565 |
| ClawSlam | 1.62 | 67 | 2.793 | 0.945 |
| TailSweep | 1.91 | 57 | 2.77 | 0 |
| BodyCheck | 1.47 | 53 | 3.08 | 0.796 |
| AisleReady | 1.02 | 69 | 2.77 | 0 |
| AisleRush | 1.36 | 85 | 2.79 | 0.453 |
| BreathReady | 1.28 | 54 | 2.77 | 0 |
| KissOfFire | 2.06 | 54 | 2.77 | 2.06 |
| BouquetToss | 2.26 | 59 | 2.77 | 0 |
| TwinSpin | 2 | 38 | 2.77 | 0 |
| RingPulse | 1.94 | 44 | 2.77 | 0 |
| VeilSpread | 2.42 | 36 | 2.77 | 0 |
| VeilLift | 2.12 | 36 | 2.77 | 0 |
| Bells | 2.37 | 59 | 2.77 | 0 |
| FlowerShower | 2.78 | 36 | 2.77 | 0 |
| EternalVow | 2.48 | 44 | 2.77 | 0 |
| FinaleReady | 2.2 | 88 | 2.77 | 0 |
| Finale | 3.06 | 89 | 2.77 | 3.06 |
| BlackVows | 3.45 | 83 | 2.77 | 0 |
| Hit | 0.58 | 51 | 2.77 | 0 |
| Stagger | 1.49 | 51 | 2.77 | 0 |
| Down | 1.75 | 85 | 2.812 | 0.802 |
| Rise | 1.79 | 85 | 2.812 | 0 |
| Defeated | 3.59 | 86 | 2.812 | 2.393 |

<details><summary>当たり判定候補 116 件</summary>

| 部位 | 中心 XYZ (m) | 外寸 XYZ (m) | 下端 Y |
|---|---|---|---|
| Pelvis | 0, 1.382, -2.481 | 2.329, 1.876, 2.279 | 0.444 |
| Spine | 0, 1.461, -0.55 | 2.616, 2.065, 2.384 | 0.428 |
| Chest | 0, 1.547, 1.954 | 2.616, 2.371, 3.518 | 0.362 |
| Neck | 0, 1.54, 2.188 | 2.696, 2.1, 1.339 | 0.49 |
| Head | 0, 2.283, 3.553 | 3.089, 1.713, 2.35 | 1.427 |
| Throat | 0.019, 1.92, 2.75 | 1.222, 0.88, 1.162 | 1.48 |
| Jaw | 0, 2.021, 3.705 | 1.894, 0.492, 1.89 | 1.775 |
| Crown_0 | -1.166, 2.83, 2.898 | 0.788, 0.562, 0.96 | 2.549 |
| Crown_1 | -0.783, 3.051, 3.101 | 0.63, 0.846, 0.839 | 2.628 |
| Crown_2 | -0.406, 3.049, 3.334 | 0.501, 0.767, 0.648 | 2.666 |
| Crown_3 | 0.001, 3.245, 3.497 | 0.656, 1.032, 0.72 | 2.729 |
| Crown_4 | 0.415, 3.048, 3.334 | 0.478, 0.769, 0.648 | 2.664 |
| Crown_5 | 0.793, 3.05, 3.101 | 0.61, 0.85, 0.839 | 2.625 |
| Crown_6 | 1.171, 2.826, 2.898 | 0.777, 0.57, 0.96 | 2.541 |
| Vow_L | 1.022, 1.346, 2.734 | 0.384, 0.375, 0.389 | 1.159 |
| Halo_L | 0.553, 1.16, 3.182 | 1.445, 1.548, 0.949 | 0.386 |
| Vow_R | -1.019, 1.344, 2.637 | 0.308, 0.369, 0.332 | 1.159 |
| Halo_R | -0.542, 1.16, 3.025 | 1.422, 1.548, 0.951 | 0.386 |
| Upper_FL | 1.179, 1.331, 1.446 | 1.461, 1.538, 1.558 | 0.562 |
| Lower_FL | 1.66, 0.619, 1.412 | 0.881, 1.148, 1.655 | 0.045 |
| Foot_FL | 1.702, 0.218, 2.28 | 0.931, 0.412, 0.981 | 0.012 |
| Digit_FL0 | 1.306, 0.173, 2.602 | 0.373, 0.325, 0.773 | 0.01 |
| Digit_FL1 | 1.609, 0.173, 2.66 | 0.251, 0.326, 0.895 | 0.01 |
| Digit_FL2 | 1.902, 0.173, 2.65 | 0.44, 0.326, 0.916 | 0.01 |
| Digit_FL3 | 2.228, 0.173, 2.591 | 0.735, 0.326, 0.795 | 0.01 |
| Upper_HL | 1.15, 1.288, -1.9 | 1.508, 1.473, 1.733 | 0.552 |
| Lower_HL | 1.66, 0.632, -1.761 | 0.881, 1.172, 1.687 | 0.046 |
| Foot_HL | 1.702, 0.218, -2.212 | 0.931, 0.412, 0.981 | 0.012 |
| Digit_HL0 | 1.306, 0.173, -1.89 | 0.373, 0.325, 0.773 | 0.01 |
| Digit_HL1 | 1.609, 0.173, -1.832 | 0.251, 0.326, 0.895 | 0.01 |
| Digit_HL2 | 1.902, 0.173, -1.842 | 0.44, 0.326, 0.916 | 0.01 |
| Digit_HL3 | 2.228, 0.173, -1.901 | 0.735, 0.326, 0.795 | 0.01 |
| Upper_FR | -1.181, 1.327, 1.448 | 1.465, 1.547, 1.553 | 0.553 |
| Lower_FR | -1.66, 0.62, 1.412 | 0.881, 1.15, 1.655 | 0.045 |
| Foot_FR | -1.702, 0.218, 2.28 | 0.931, 0.412, 0.981 | 0.012 |
| Digit_FR0 | -1.306, 0.173, 2.602 | 0.373, 0.325, 0.773 | 0.01 |
| Digit_FR1 | -1.609, 0.173, 2.66 | 0.251, 0.326, 0.895 | 0.01 |
| Digit_FR2 | -1.902, 0.173, 2.65 | 0.44, 0.326, 0.916 | 0.01 |
| Digit_FR3 | -2.228, 0.173, 2.591 | 0.735, 0.326, 0.795 | 0.01 |
| Upper_HR | -1.152, 1.294, -1.896 | 1.512, 1.462, 1.742 | 0.563 |
| Lower_HR | -1.66, 0.633, -1.761 | 0.881, 1.174, 1.687 | 0.046 |
| Foot_HR | -1.702, 0.218, -2.212 | 0.931, 0.412, 0.981 | 0.012 |
| Digit_HR0 | -1.306, 0.173, -1.89 | 0.373, 0.325, 0.773 | 0.01 |
| Digit_HR1 | -1.609, 0.173, -1.832 | 0.251, 0.326, 0.895 | 0.01 |
| Digit_HR2 | -1.902, 0.173, -1.842 | 0.44, 0.326, 0.916 | 0.01 |
| Digit_HR3 | -2.228, 0.173, -1.901 | 0.735, 0.326, 0.795 | 0.01 |
| Tail_12 | 1.591, 1.534, -7.366 | 0.863, 0.905, 0.468 | 1.082 |
| Tail_11 | 1.523, 1.302, -6.898 | 0.699, 0.734, 0.156 | 0.935 |
| Tail_10 | 1.372, 1.09, -6.689 | 0.731, 0.698, 0.741 | 0.741 |
| Tail_09 | 1.139, 1.097, -6.26 | 0.73, 1.065, 0.741 | 0.565 |
| Tail_08 | 0.932, 0.833, -5.83 | 0.841, 0.682, 0.744 | 0.492 |
| Tail_07 | 0.767, 0.848, -5.495 | 0.788, 0.73, 0.156 | 0.483 |
| Tail_06 | 0.627, 1.067, -5.4 | 0.964, 1.158, 0.746 | 0.488 |
| Tail_05 | 0.469, 0.957, -4.97 | 1.026, 0.894, 0.749 | 0.51 |
| Tail_04 | 0.338, 1.203, -4.54 | 1.098, 1.323, 0.751 | 0.541 |
| Tail_03 | 0.186, 1.074, -4.11 | 1.233, 1.017, 0.754 | 0.565 |
| Tail_02 | 0.066, 1.355, -3.68 | 1.398, 1.529, 0.756 | 0.591 |
| Tail_01 | 0.031, 1.178, -3.39 | 1.377, 1.213, 0.312 | 0.572 |
| Tail_00 | 0.022, 1.191, -3.249 | 1.607, 1.32, 0.759 | 0.531 |
| Sepal_0 | 1.479, 1.744, -7.802 | 1.152, 0.942, 1.314 | 1.273 |
| Sepal_1 | 1.355, 2.034, -7.604 | 0.659, 1.212, 1.148 | 1.427 |
| Sepal_2 | 1.548, 2.084, -7.158 | 0.855, 1.391, 1.256 | 1.388 |
| Sepal_3 | 1.913, 1.983, -6.884 | 1.049, 1.142, 0.968 | 1.412 |
| Sepal_4 | 2.116, 1.628, -7 | 1.22, 1.005, 0.924 | 1.125 |
| Sepal_5 | 2.133, 1.242, -7.351 | 1.316, 0.853, 1.222 | 0.815 |
| Sepal_6 | 2.042, 1.243, -7.764 | 1.11, 0.833, 1.182 | 0.827 |
| Sepal_7 | 1.65, 1.378, -7.858 | 1.034, 0.743, 1.411 | 1.007 |
| Bouquet | 1.748, 1.609, -7.239 | 1.891, 2.056, 2.132 | 0.581 |
| Silk_L03 | 2.027, 0.583, -0.544 | 0.922, 0.806, 1.07 | 0.18 |
| Silk_L13 | 2.628, 0.527, -1.675 | 1.002, 0.855, 1.663 | 0.099 |
| Silk_L23 | 2.755, 0.444, -2.771 | 0.854, 0.783, 1.555 | 0.052 |
| Silk_L33 | 2.627, 0.428, -4.1 | 0.943, 0.751, 1.766 | 0.052 |
| Silk_L43 | 2.402, 0.471, -5.334 | 0.943, 0.745, 1.637 | 0.099 |
| Silk_L53 | 1.996, 0.515, -6.147 | 0.861, 0.671, 1.054 | 0.18 |
| Silk_R03 | -2.025, 0.583, -0.544 | 0.919, 0.806, 1.07 | 0.18 |
| Silk_R13 | -2.623, 0.527, -1.675 | 0.993, 0.855, 1.663 | 0.099 |
| Silk_R23 | -2.751, 0.444, -2.771 | 0.844, 0.783, 1.555 | 0.052 |
| Silk_R33 | -2.623, 0.428, -4.1 | 0.935, 0.751, 1.766 | 0.052 |
| Silk_R43 | -2.398, 0.471, -5.334 | 0.934, 0.745, 1.637 | 0.099 |
| Silk_R53 | -1.996, 0.515, -6.147 | 0.861, 0.671, 1.054 | 0.18 |
| Silk_L00 | 0.344, 2.55, 1.506 | 0.348, 0.236, 0.872 | 2.432 |
| Silk_L10 | 0.372, 2.42, 0.662 | 0.404, 0.358, 1.373 | 2.241 |
| Silk_L20 | 0.377, 2.238, -0.404 | 0.415, 0.321, 1.429 | 2.078 |
| Silk_L30 | 0.374, 2.12, -1.515 | 0.407, 0.238, 1.395 | 2.001 |
| Silk_L40 | 0.373, 2.063, -2.597 | 0.405, 0.223, 1.423 | 1.951 |
| Silk_L50 | 0.347, 2.024, -3.43 | 0.354, 0.241, 0.952 | 1.903 |
| Silk_L01 | 0.945, 2.327, 0.862 | 0.847, 0.69, 1.28 | 1.982 |
| Silk_L11 | 1.091, 2.234, -0.023 | 0.958, 0.755, 1.841 | 1.857 |
| Silk_L21 | 1.124, 2.044, -1.126 | 0.959, 0.712, 1.937 | 1.688 |
| Silk_L31 | 1.087, 1.957, -2.311 | 0.978, 0.615, 1.901 | 1.649 |
| Silk_L41 | 0.996, 1.918, -3.413 | 0.854, 0.55, 2.005 | 1.643 |
| Silk_L51 | 0.896, 1.878, -4.306 | 0.744, 0.546, 1.372 | 1.605 |
| Silk_L02 | 1.521, 1.665, 0.08 | 0.908, 1.037, 1.123 | 1.147 |
| Silk_L12 | 1.926, 1.608, -0.879 | 0.969, 1.103, 1.724 | 1.056 |
| Silk_L22 | 2.001, 1.484, -1.988 | 0.914, 1.089, 1.772 | 0.94 |
| Silk_L32 | 1.899, 1.453, -3.249 | 1.004, 1.044, 1.828 | 0.931 |
| Silk_L42 | 1.704, 1.47, -4.367 | 0.842, 1.033, 1.92 | 0.953 |
| Silk_L52 | 1.473, 1.417, -5.31 | 0.81, 0.9, 1.185 | 0.967 |
| Silk_R00 | -0.344, 2.55, 1.506 | 0.348, 0.236, 0.872 | 2.432 |
| Silk_R10 | -0.372, 2.42, 0.662 | 0.404, 0.358, 1.373 | 2.241 |
| Silk_R20 | -0.377, 2.238, -0.404 | 0.415, 0.321, 1.429 | 2.078 |
| Silk_R30 | -0.374, 2.12, -1.515 | 0.407, 0.238, 1.395 | 2.001 |
| Silk_R40 | -0.373, 2.063, -2.597 | 0.405, 0.223, 1.423 | 1.951 |
| Silk_R50 | -0.347, 2.024, -3.43 | 0.354, 0.241, 0.952 | 1.903 |
| Silk_R01 | -0.945, 2.327, 0.862 | 0.847, 0.69, 1.28 | 1.982 |
| Silk_R11 | -1.091, 2.234, -0.023 | 0.958, 0.755, 1.841 | 1.857 |
| Silk_R21 | -1.124, 2.044, -1.126 | 0.959, 0.712, 1.937 | 1.688 |
| Silk_R31 | -1.087, 1.957, -2.311 | 0.978, 0.615, 1.901 | 1.649 |
| Silk_R41 | -0.996, 1.918, -3.413 | 0.854, 0.55, 2.005 | 1.643 |
| Silk_R51 | -0.896, 1.878, -4.306 | 0.744, 0.546, 1.372 | 1.605 |
| Silk_R02 | -1.521, 1.665, 0.08 | 0.908, 1.037, 1.123 | 1.147 |
| Silk_R12 | -1.926, 1.608, -0.879 | 0.969, 1.103, 1.724 | 1.056 |
| Silk_R22 | -2.001, 1.484, -1.988 | 0.914, 1.089, 1.772 | 0.94 |
| Silk_R32 | -1.899, 1.453, -3.249 | 1.004, 1.044, 1.828 | 0.931 |
| Silk_R42 | -1.704, 1.47, -4.367 | 0.842, 1.033, 1.92 | 0.953 |
| Silk_R52 | -1.473, 1.417, -5.31 | 0.81, 0.9, 1.185 | 0.967 |

</details>

<details><summary>ボーンとノードの親子関係</summary>

| 番号 | ノード | 親 | 種類 | 動作トラック |
|---|---|---|---|---|
| 0 | Root | — | 骨 |  |
| 1 | Body | Root | 骨 | 有 |
| 2 | Pelvis | Body | 骨 | 有 |
| 3 | Spine | Body | 骨 | 有 |
| 4 | Chest | Spine | 骨 | 有 |
| 5 | Neck | Chest | 骨 | 有 |
| 6 | Head | Neck | 骨 | 有 |
| 7 | Jaw | Head | 骨 | 有 |
| 8 | Throat | Neck | 骨 | 有 |
| 9 | FX_Breath | Head | ノード |  |
| 10 | FX_Throat | Throat | ノード |  |
| 11 | FX_Vows | Chest | ノード |  |
| 12 | FX_Finale | Chest | ノード |  |
| 13 | FX_ShoulderR | Chest | ノード |  |
| 14 | FX_ShoulderL | Chest | ノード |  |
| 15 | Crown_0 | Head | 骨 | 有 |
| 16 | FX_Bell_0 | Crown_0 | ノード |  |
| 17 | Crown_1 | Head | 骨 | 有 |
| 18 | FX_Bell_1 | Crown_1 | ノード |  |
| 19 | Crown_2 | Head | 骨 | 有 |
| 20 | FX_Bell_2 | Crown_2 | ノード |  |
| 21 | Crown_3 | Head | 骨 | 有 |
| 22 | FX_Bell_3 | Crown_3 | ノード |  |
| 23 | Crown_4 | Head | 骨 | 有 |
| 24 | FX_Bell_4 | Crown_4 | ノード |  |
| 25 | Crown_5 | Head | 骨 | 有 |
| 26 | FX_Bell_5 | Crown_5 | ノード |  |
| 27 | Crown_6 | Head | 骨 | 有 |
| 28 | FX_Bell_6 | Crown_6 | ノード |  |
| 29 | Vow_L | Chest | 骨 | 有 |
| 30 | Halo_L | Vow_L | 骨 | 有 |
| 31 | FX_RingL | Halo_L | ノード |  |
| 32 | Vow_R | Chest | 骨 | 有 |
| 33 | Halo_R | Vow_R | 骨 | 有 |
| 34 | FX_RingR | Halo_R | ノード |  |
| 35 | Upper_FL | Chest | 骨 | 有 |
| 36 | Lower_FL | Upper_FL | 骨 | 有 |
| 37 | Foot_FL | Lower_FL | 骨 | 有 |
| 38 | FX_Sole_FL | Foot_FL | ノード |  |
| 39 | Digit_FL0 | Foot_FL | 骨 | 有 |
| 40 | Digit_FL1 | Foot_FL | 骨 | 有 |
| 41 | Digit_FL2 | Foot_FL | 骨 | 有 |
| 42 | Digit_FL3 | Foot_FL | 骨 | 有 |
| 43 | Upper_HL | Pelvis | 骨 | 有 |
| 44 | Lower_HL | Upper_HL | 骨 | 有 |
| 45 | Foot_HL | Lower_HL | 骨 | 有 |
| 46 | FX_Sole_HL | Foot_HL | ノード |  |
| 47 | Digit_HL0 | Foot_HL | 骨 | 有 |
| 48 | Digit_HL1 | Foot_HL | 骨 | 有 |
| 49 | Digit_HL2 | Foot_HL | 骨 | 有 |
| 50 | Digit_HL3 | Foot_HL | 骨 | 有 |
| 51 | Upper_FR | Chest | 骨 | 有 |
| 52 | Lower_FR | Upper_FR | 骨 | 有 |
| 53 | Foot_FR | Lower_FR | 骨 | 有 |
| 54 | FX_Sole_FR | Foot_FR | ノード |  |
| 55 | Digit_FR0 | Foot_FR | 骨 | 有 |
| 56 | Digit_FR1 | Foot_FR | 骨 | 有 |
| 57 | Digit_FR2 | Foot_FR | 骨 | 有 |
| 58 | Digit_FR3 | Foot_FR | 骨 | 有 |
| 59 | Upper_HR | Pelvis | 骨 | 有 |
| 60 | Lower_HR | Upper_HR | 骨 | 有 |
| 61 | Foot_HR | Lower_HR | 骨 | 有 |
| 62 | FX_Sole_HR | Foot_HR | ノード |  |
| 63 | Digit_HR0 | Foot_HR | 骨 | 有 |
| 64 | Digit_HR1 | Foot_HR | 骨 | 有 |
| 65 | Digit_HR2 | Foot_HR | 骨 | 有 |
| 66 | Digit_HR3 | Foot_HR | 骨 | 有 |
| 67 | Tail_00 | Pelvis | 骨 | 有 |
| 68 | Tail_01 | Tail_00 | 骨 | 有 |
| 69 | Tail_02 | Tail_01 | 骨 | 有 |
| 70 | Tail_03 | Tail_02 | 骨 | 有 |
| 71 | Tail_04 | Tail_03 | 骨 | 有 |
| 72 | Tail_05 | Tail_04 | 骨 | 有 |
| 73 | Tail_06 | Tail_05 | 骨 | 有 |
| 74 | Tail_07 | Tail_06 | 骨 | 有 |
| 75 | Tail_08 | Tail_07 | 骨 | 有 |
| 76 | Tail_09 | Tail_08 | 骨 | 有 |
| 77 | Tail_10 | Tail_09 | 骨 | 有 |
| 78 | Tail_11 | Tail_10 | 骨 | 有 |
| 79 | Tail_12 | Tail_11 | 骨 | 有 |
| 80 | Bouquet | Tail_12 | 骨 | 有 |
| 81 | Sepal_0 | Bouquet | 骨 | 有 |
| 82 | Sepal_1 | Bouquet | 骨 | 有 |
| 83 | Sepal_2 | Bouquet | 骨 | 有 |
| 84 | Sepal_3 | Bouquet | 骨 | 有 |
| 85 | Sepal_4 | Bouquet | 骨 | 有 |
| 86 | Sepal_5 | Bouquet | 骨 | 有 |
| 87 | Sepal_6 | Bouquet | 骨 | 有 |
| 88 | Sepal_7 | Bouquet | 骨 | 有 |
| 89 | FX_Rose | Bouquet | ノード |  |
| 90 | FX_Bud0 | Bouquet | ノード |  |
| 91 | FX_Bud1 | Bouquet | ノード |  |
| 92 | FX_Bud2 | Bouquet | ノード |  |
| 93 | Train_L | Body | 骨 |  |
| 94 | Silk_L00 | Train_L | 骨 |  |
| 95 | Silk_L01 | Train_L | 骨 | 有 |
| 96 | Silk_L02 | Train_L | 骨 | 有 |
| 97 | Silk_L03 | Train_L | 骨 | 有 |
| 98 | Silk_L10 | Train_L | 骨 |  |
| 99 | Silk_L11 | Train_L | 骨 | 有 |
| 100 | Silk_L12 | Train_L | 骨 | 有 |
| 101 | Silk_L13 | Train_L | 骨 | 有 |
| 102 | Silk_L20 | Train_L | 骨 |  |
| 103 | Silk_L21 | Train_L | 骨 | 有 |
| 104 | Silk_L22 | Train_L | 骨 | 有 |
| 105 | Silk_L23 | Train_L | 骨 | 有 |
| 106 | Silk_L30 | Train_L | 骨 |  |
| 107 | Silk_L31 | Train_L | 骨 | 有 |
| 108 | Silk_L32 | Train_L | 骨 | 有 |
| 109 | Silk_L33 | Train_L | 骨 | 有 |
| 110 | Silk_L40 | Train_L | 骨 |  |
| 111 | Silk_L41 | Train_L | 骨 | 有 |
| 112 | Silk_L42 | Train_L | 骨 | 有 |
| 113 | Silk_L43 | Train_L | 骨 | 有 |
| 114 | Silk_L50 | Train_L | 骨 |  |
| 115 | Silk_L51 | Train_L | 骨 | 有 |
| 116 | Silk_L52 | Train_L | 骨 | 有 |
| 117 | Silk_L53 | Train_L | 骨 | 有 |
| 118 | FX_Jet_L0 | Silk_L03 | ノード |  |
| 119 | FX_Petal_L0 | Silk_L01 | ノード |  |
| 120 | FX_Jet_L1 | Silk_L13 | ノード |  |
| 121 | FX_Petal_L1 | Silk_L11 | ノード |  |
| 122 | FX_Jet_L2 | Silk_L23 | ノード |  |
| 123 | FX_Petal_L2 | Silk_L21 | ノード |  |
| 124 | FX_Jet_L3 | Silk_L33 | ノード |  |
| 125 | FX_Petal_L3 | Silk_L31 | ノード |  |
| 126 | FX_Jet_L4 | Silk_L43 | ノード |  |
| 127 | FX_Petal_L4 | Silk_L41 | ノード |  |
| 128 | FX_Jet_L5 | Silk_L53 | ノード |  |
| 129 | FX_Petal_L5 | Silk_L51 | ノード |  |
| 130 | Train_R | Body | 骨 |  |
| 131 | Silk_R00 | Train_R | 骨 |  |
| 132 | Silk_R01 | Train_R | 骨 | 有 |
| 133 | Silk_R02 | Train_R | 骨 | 有 |
| 134 | Silk_R03 | Train_R | 骨 | 有 |
| 135 | Silk_R10 | Train_R | 骨 |  |
| 136 | Silk_R11 | Train_R | 骨 | 有 |
| 137 | Silk_R12 | Train_R | 骨 | 有 |
| 138 | Silk_R13 | Train_R | 骨 | 有 |
| 139 | Silk_R20 | Train_R | 骨 |  |
| 140 | Silk_R21 | Train_R | 骨 | 有 |
| 141 | Silk_R22 | Train_R | 骨 | 有 |
| 142 | Silk_R23 | Train_R | 骨 | 有 |
| 143 | Silk_R30 | Train_R | 骨 |  |
| 144 | Silk_R31 | Train_R | 骨 | 有 |
| 145 | Silk_R32 | Train_R | 骨 | 有 |
| 146 | Silk_R33 | Train_R | 骨 | 有 |
| 147 | Silk_R40 | Train_R | 骨 |  |
| 148 | Silk_R41 | Train_R | 骨 | 有 |
| 149 | Silk_R42 | Train_R | 骨 | 有 |
| 150 | Silk_R43 | Train_R | 骨 | 有 |
| 151 | Silk_R50 | Train_R | 骨 |  |
| 152 | Silk_R51 | Train_R | 骨 | 有 |
| 153 | Silk_R52 | Train_R | 骨 | 有 |
| 154 | Silk_R53 | Train_R | 骨 | 有 |
| 155 | FX_Jet_R0 | Silk_R03 | ノード |  |
| 156 | FX_Petal_R0 | Silk_R01 | ノード |  |
| 157 | FX_Jet_R1 | Silk_R13 | ノード |  |
| 158 | FX_Petal_R1 | Silk_R11 | ノード |  |
| 159 | FX_Jet_R2 | Silk_R23 | ノード |  |
| 160 | FX_Petal_R2 | Silk_R21 | ノード |  |
| 161 | FX_Jet_R3 | Silk_R33 | ノード |  |
| 162 | FX_Petal_R3 | Silk_R31 | ノード |  |
| 163 | FX_Jet_R4 | Silk_R43 | ノード |  |
| 164 | FX_Petal_R4 | Silk_R41 | ノード |  |
| 165 | FX_Jet_R5 | Silk_R53 | ノード |  |
| 166 | FX_Petal_R5 | Silk_R51 | ノード |  |
| 167 | Bridamander | — | メッシュ |  |
| 168 | WeddingTrain | — | メッシュ |  |

</details>

<details><summary>テクスチャの内訳</summary>

| 画像 | 形式 | 幅 px | 高さ px |
|---|---|---|---|
| Ivory | image/jpeg | 1024 | 1024 |
| ORM | image/jpeg | 1024 | 1024 |
| Relief | image/jpeg | 1024 | 1024 |
| Radiance | image/jpeg | 1024 | 1024 |
| Widow | image/jpeg | 1024 | 1024 |
| Embers | image/jpeg | 1024 | 1024 |
| Train | image/png | 1024 | 512 |
| TrainGlow | image/jpeg | 1024 | 512 |
| Lace | image/jpeg | 1024 | 512 |
| Ash | image/png | 1024 | 512 |
| AshGlow | image/jpeg | 1024 | 512 |

</details>

## measurpent.glb

書き出し元 THREE.GLTFExporter r187  
SHA-256 396a529d72a221c0cf42a8fb6bec02d01c7a940c5435002b04bed27e14df7410

| メッシュ | マテリアル | テクスチャ | 画像 | 頂点 | ノード | ボーン | クリップ |
|---|---|---|---|---|---|---|---|
| 163 | 18 | 4 | 4 | 71051 | 249 | 0 | 6 |

形状データ 4.644 MiB、画像 21.333 MiB、寸法不明の画像 0 点。  
最小頂点 [-2.504, -0.011, -1.111]、最大頂点 [3.808, 2.91, 1.163]。前方推定の基準 reel_root → head。

| クリップ | 秒 | トラック | 頭部の原点距離 XZ (m) | 最遠時刻 (秒) |
|---|---|---|---|---|
| Idle | 3 | 90 | 2.745 | 0.875 |
| Strike | 2.4 | 199 | 14.44 | 1.1 |
| Stow | 1.25 | 115 | 2.74 | 0 |
| Reach | 1.45 | 185 | 14.44 | 1.45 |
| Spiral | 3 | 189 | 11.154 | 1.375 |
| Exhaust | 2 | 94 | 2.74 | 0 |

<details><summary>当たり判定候補 37 件</summary>

| 部位 | 中心 XYZ (m) | 外寸 XYZ (m) | 下端 Y |
|---|---|---|---|
| reel_outer | 0, 1.45, 0 | 2.92, 2.92, 1.212 | -0.01 |
| reel_inner | 0, 1.451, 0 | 2.335, 2.333, 1.504 | 0.284 |
| reel_axle | -0.008, 1.472, 0 | 1.1, 1.077, 1.868 | 0.933 |
| vent_L | -0.55, 2.37, 0.785 | 0.433, 0.276, 0.102 | 2.232 |
| reel_shell_L | 0, 1.45, 0.657 | 2.769, 2.767, 0.279 | 0.066 |
| vent_R | -0.55, 2.37, -0.785 | 0.433, 0.276, 0.102 | 2.232 |
| reel_shell_R | 0, 1.45, -0.657 | 2.769, 2.767, 0.279 | 0.066 |
| feed_Steel | 1.133, 0.66, -0.002 | 0.478, 1.202, 1.2 | 0.059 |
| anchor_claw_R | -2.114, 0.371, -0.298 | 0.776, 0.764, 0.472 | -0.011 |
| anchor_claw_L | -2.114, 0.371, 0.298 | 0.776, 0.764, 0.472 | -0.011 |
| tail_02 | -1.811, 0.482, 0 | 1.387, 0.986, 0.763 | -0.011 |
| tail_01 | -1.079, 0.941, 0 | 0.736, 0.688, 0.763 | 0.597 |
| reel_root_Flesh | -0.081, 1.45, 0 | 2.802, 2.64, 1.256 | 0.13 |
| body_46 | 0.951, 0.663, 0.004 | 0.22, 0.184, 0.108 | 0.571 |
| body_47 | 0.954, 0.669, 0.017 | 1.055, 0.877, 0.516 | 0.231 |
| body_48 | 0.975, 0.631, 0.196 | 1.063, 0.886, 0.543 | 0.189 |
| body_49 | 1.041, 0.586, 0.395 | 1.023, 0.894, 0.742 | 0.139 |
| body_50 | 1.168, 0.561, 0.56 | 0.869, 0.921, 0.986 | 0.1 |
| body_51 | 1.373, 0.548, 0.623 | 0.503, 0.915, 1.08 | 0.09 |
| body_52 | 1.582, 0.563, 0.574 | 0.78, 0.9, 1.027 | 0.113 |
| body_53 | 1.733, 0.619, 0.435 | 0.99, 0.882, 0.862 | 0.178 |
| body_54 | 1.806, 0.702, 0.243 | 1.055, 0.874, 0.691 | 0.265 |
| body_55 | 1.836, 0.804, 0.074 | 1.06, 0.868, 0.681 | 0.37 |
| body_56 | 1.852, 0.915, -0.112 | 1.049, 0.845, 0.715 | 0.493 |
| body_57 | 1.876, 1.045, -0.293 | 1.027, 0.817, 0.749 | 0.636 |
| body_58 | 1.926, 1.192, -0.453 | 0.952, 0.781, 0.808 | 0.801 |
| body_59 | 2.028, 1.354, -0.576 | 0.867, 0.748, 0.872 | 0.98 |
| body_60 | 2.137, 1.523, -0.632 | 0.793, 0.73, 0.958 | 1.158 |
| neck_01 | 2.262, 1.701, -0.664 | 0.69, 0.661, 0.853 | 1.371 |
| neck_02 | 2.405, 1.872, -0.647 | 0.71, 0.692, 0.866 | 1.525 |
| neck_03 | 2.54, 2.037, -0.569 | 0.812, 0.746, 0.848 | 1.664 |
| neck_04 | 2.632, 2.188, -0.434 | 0.896, 0.797, 0.786 | 1.79 |
| neck_05 | 2.7, 2.3, -0.253 | 0.927, 0.809, 0.633 | 1.896 |
| neck_06 | 2.734, 2.335, -0.049 | 0.881, 0.797, 0.489 | 1.937 |
| jaw_upper | 3.036, 2.283, 0.058 | 1.543, 1.191, 1.285 | 1.687 |
| jaw_lower | 3.053, 1.884, 0.041 | 1.141, 0.917, 0.842 | 1.426 |
| head | 2.687, 2.383, 0.022 | 0.775, 0.697, 0.819 | 2.034 |

</details>

<details><summary>ボーンとノードの親子関係</summary>

| 番号 | ノード | 親 | 種類 | 動作トラック |
|---|---|---|---|---|
| 0 | root | — | ノード |  |
| 1 | reel_root | root | ノード |  |
| 2 | reel_outer | reel_root | ノード | 有 |
| 3 | reel_outer_Scale | reel_outer | メッシュ |  |
| 4 | reel_outer_Steel | reel_outer | メッシュ |  |
| 5 | reel_inner | reel_root | ノード | 有 |
| 6 | reel_inner_Steel | reel_inner | メッシュ |  |
| 7 | reel_inner_Core | reel_inner | メッシュ |  |
| 8 | reel_inner_Scale | reel_inner | メッシュ |  |
| 9 | reel_axle | reel_root | ノード | 有 |
| 10 | reel_axle_Steel | reel_axle | メッシュ |  |
| 11 | reel_axle_Core | reel_axle | メッシュ |  |
| 12 | reel_shell_L | reel_root | ノード | 有 |
| 13 | vent_L | reel_shell_L | ノード | 有 |
| 14 | vent_L_Steel | vent_L | メッシュ |  |
| 15 | reel_shell_L_Scale | reel_shell_L | メッシュ |  |
| 16 | reel_shell_L_Steel | reel_shell_L | メッシュ |  |
| 17 | reel_shell_R | reel_root | ノード | 有 |
| 18 | vent_R | reel_shell_R | ノード | 有 |
| 19 | vent_R_Steel | vent_R | メッシュ |  |
| 20 | reel_shell_R_Scale | reel_shell_R | メッシュ |  |
| 21 | reel_shell_R_Steel | reel_shell_R | メッシュ |  |
| 22 | feed | reel_root | ノード |  |
| 23 | feed_Steel | feed | メッシュ |  |
| 24 | tail_01 | reel_root | ノード | 有 |
| 25 | tail_02 | tail_01 | ノード | 有 |
| 26 | tail_anchor | tail_02 | ノード |  |
| 27 | anchor_claw_R | tail_anchor | ノード | 有 |
| 28 | anchor_claw_R_Steel | anchor_claw_R | メッシュ |  |
| 29 | anchor_claw_L | tail_anchor | ノード | 有 |
| 30 | anchor_claw_L_Steel | anchor_claw_L | メッシュ |  |
| 31 | tail_anchor_Steel | tail_anchor | メッシュ |  |
| 32 | tail_anchor_Scale | tail_anchor | メッシュ |  |
| 33 | tail_02_Steel | tail_02 | メッシュ |  |
| 34 | tail_02_Scale | tail_02 | メッシュ |  |
| 35 | tail_01_Steel | tail_01 | メッシュ |  |
| 36 | tail_01_Scale | tail_01 | メッシュ |  |
| 37 | reel_root_Flesh | reel_root | メッシュ |  |
| 38 | body_01 | root | ノード | 有 |
| 39 | body_01_Scale | body_01 | メッシュ |  |
| 40 | body_01_Pulse00 | body_01 | メッシュ |  |
| 41 | body_02 | root | ノード | 有 |
| 42 | body_02_Scale | body_02 | メッシュ |  |
| 43 | body_02_Pulse00 | body_02 | メッシュ |  |
| 44 | body_03 | root | ノード | 有 |
| 45 | body_03_Scale | body_03 | メッシュ |  |
| 46 | body_03_Pulse00 | body_03 | メッシュ |  |
| 47 | body_04 | root | ノード | 有 |
| 48 | body_04_Scale | body_04 | メッシュ |  |
| 49 | body_04_Pulse00 | body_04 | メッシュ |  |
| 50 | body_05 | root | ノード | 有 |
| 51 | body_05_Scale | body_05 | メッシュ |  |
| 52 | body_05_Pulse00 | body_05 | メッシュ |  |
| 53 | body_06 | root | ノード | 有 |
| 54 | body_06_Scale | body_06 | メッシュ |  |
| 55 | body_06_Pulse01 | body_06 | メッシュ |  |
| 56 | body_07 | root | ノード | 有 |
| 57 | body_07_Scale | body_07 | メッシュ |  |
| 58 | body_07_Pulse01 | body_07 | メッシュ |  |
| 59 | body_08 | root | ノード | 有 |
| 60 | body_08_Scale | body_08 | メッシュ |  |
| 61 | body_08_Pulse01 | body_08 | メッシュ |  |
| 62 | body_09 | root | ノード | 有 |
| 63 | body_09_Scale | body_09 | メッシュ |  |
| 64 | body_09_Pulse01 | body_09 | メッシュ |  |
| 65 | body_10 | root | ノード | 有 |
| 66 | body_10_Scale | body_10 | メッシュ |  |
| 67 | body_10_Pulse01 | body_10 | メッシュ |  |
| 68 | body_11 | root | ノード | 有 |
| 69 | body_11_Scale | body_11 | メッシュ |  |
| 70 | body_11_Pulse02 | body_11 | メッシュ |  |
| 71 | body_12 | root | ノード | 有 |
| 72 | body_12_Scale | body_12 | メッシュ |  |
| 73 | body_12_Pulse02 | body_12 | メッシュ |  |
| 74 | body_13 | root | ノード | 有 |
| 75 | body_13_Scale | body_13 | メッシュ |  |
| 76 | body_13_Pulse02 | body_13 | メッシュ |  |
| 77 | body_14 | root | ノード | 有 |
| 78 | body_14_Scale | body_14 | メッシュ |  |
| 79 | body_14_Pulse02 | body_14 | メッシュ |  |
| 80 | body_15 | root | ノード | 有 |
| 81 | body_15_Scale | body_15 | メッシュ |  |
| 82 | body_15_Pulse02 | body_15 | メッシュ |  |
| 83 | body_16 | root | ノード | 有 |
| 84 | body_16_Scale | body_16 | メッシュ |  |
| 85 | body_16_Pulse03 | body_16 | メッシュ |  |
| 86 | body_17 | root | ノード | 有 |
| 87 | body_17_Scale | body_17 | メッシュ |  |
| 88 | body_17_Pulse03 | body_17 | メッシュ |  |
| 89 | body_18 | root | ノード | 有 |
| 90 | body_18_Scale | body_18 | メッシュ |  |
| 91 | body_18_Pulse03 | body_18 | メッシュ |  |
| 92 | body_19 | root | ノード | 有 |
| 93 | body_19_Scale | body_19 | メッシュ |  |
| 94 | body_19_Pulse03 | body_19 | メッシュ |  |
| 95 | body_20 | root | ノード | 有 |
| 96 | body_20_Scale | body_20 | メッシュ |  |
| 97 | body_20_Pulse03 | body_20 | メッシュ |  |
| 98 | body_21 | root | ノード | 有 |
| 99 | body_21_Scale | body_21 | メッシュ |  |
| 100 | body_21_Pulse04 | body_21 | メッシュ |  |
| 101 | body_22 | root | ノード | 有 |
| 102 | body_22_Scale | body_22 | メッシュ |  |
| 103 | body_22_Pulse04 | body_22 | メッシュ |  |
| 104 | body_23 | root | ノード | 有 |
| 105 | body_23_Scale | body_23 | メッシュ |  |
| 106 | body_23_Pulse04 | body_23 | メッシュ |  |
| 107 | body_24 | root | ノード | 有 |
| 108 | body_24_Scale | body_24 | メッシュ |  |
| 109 | body_24_Pulse04 | body_24 | メッシュ |  |
| 110 | body_25 | root | ノード | 有 |
| 111 | body_25_Scale | body_25 | メッシュ |  |
| 112 | body_25_Pulse04 | body_25 | メッシュ |  |
| 113 | body_26 | root | ノード | 有 |
| 114 | body_26_Scale | body_26 | メッシュ |  |
| 115 | body_26_Pulse05 | body_26 | メッシュ |  |
| 116 | body_27 | root | ノード | 有 |
| 117 | body_27_Scale | body_27 | メッシュ |  |
| 118 | body_27_Pulse05 | body_27 | メッシュ |  |
| 119 | body_28 | root | ノード | 有 |
| 120 | body_28_Scale | body_28 | メッシュ |  |
| 121 | body_28_Pulse05 | body_28 | メッシュ |  |
| 122 | body_29 | root | ノード | 有 |
| 123 | body_29_Scale | body_29 | メッシュ |  |
| 124 | body_29_Pulse05 | body_29 | メッシュ |  |
| 125 | body_30 | root | ノード | 有 |
| 126 | body_30_Scale | body_30 | メッシュ |  |
| 127 | body_30_Pulse05 | body_30 | メッシュ |  |
| 128 | body_31 | root | ノード | 有 |
| 129 | body_31_Scale | body_31 | メッシュ |  |
| 130 | body_31_Pulse06 | body_31 | メッシュ |  |
| 131 | body_32 | root | ノード | 有 |
| 132 | body_32_Scale | body_32 | メッシュ |  |
| 133 | body_32_Pulse06 | body_32 | メッシュ |  |
| 134 | body_33 | root | ノード | 有 |
| 135 | body_33_Scale | body_33 | メッシュ |  |
| 136 | body_33_Pulse06 | body_33 | メッシュ |  |
| 137 | body_34 | root | ノード | 有 |
| 138 | body_34_Scale | body_34 | メッシュ |  |
| 139 | body_34_Pulse06 | body_34 | メッシュ |  |
| 140 | body_35 | root | ノード | 有 |
| 141 | body_35_Scale | body_35 | メッシュ |  |
| 142 | body_35_Pulse06 | body_35 | メッシュ |  |
| 143 | body_36 | root | ノード | 有 |
| 144 | body_36_Scale | body_36 | メッシュ |  |
| 145 | body_36_Pulse07 | body_36 | メッシュ |  |
| 146 | body_37 | root | ノード | 有 |
| 147 | body_37_Scale | body_37 | メッシュ |  |
| 148 | body_37_Pulse07 | body_37 | メッシュ |  |
| 149 | body_38 | root | ノード | 有 |
| 150 | body_38_Scale | body_38 | メッシュ |  |
| 151 | body_38_Pulse07 | body_38 | メッシュ |  |
| 152 | body_39 | root | ノード | 有 |
| 153 | body_39_Scale | body_39 | メッシュ |  |
| 154 | body_39_Pulse07 | body_39 | メッシュ |  |
| 155 | body_40 | root | ノード | 有 |
| 156 | body_40_Scale | body_40 | メッシュ |  |
| 157 | body_40_Pulse07 | body_40 | メッシュ |  |
| 158 | body_41 | root | ノード | 有 |
| 159 | body_41_Scale | body_41 | メッシュ |  |
| 160 | body_41_Pulse08 | body_41 | メッシュ |  |
| 161 | body_42 | root | ノード | 有 |
| 162 | body_42_Scale | body_42 | メッシュ |  |
| 163 | body_42_Pulse08 | body_42 | メッシュ |  |
| 164 | body_43 | root | ノード | 有 |
| 165 | body_43_Scale | body_43 | メッシュ |  |
| 166 | body_43_Pulse08 | body_43 | メッシュ |  |
| 167 | body_44 | root | ノード | 有 |
| 168 | body_44_Scale | body_44 | メッシュ |  |
| 169 | body_44_Pulse08 | body_44 | メッシュ |  |
| 170 | body_45 | root | ノード | 有 |
| 171 | body_45_Scale | body_45 | メッシュ |  |
| 172 | body_45_Pulse08 | body_45 | メッシュ |  |
| 173 | body_46 | root | ノード | 有 |
| 174 | body_46_Scale | body_46 | メッシュ |  |
| 175 | body_46_Pulse09 | body_46 | メッシュ |  |
| 176 | body_47 | root | ノード | 有 |
| 177 | body_47_Scale | body_47 | メッシュ |  |
| 178 | body_47_Pulse09 | body_47 | メッシュ |  |
| 179 | body_48 | root | ノード | 有 |
| 180 | body_48_Scale | body_48 | メッシュ |  |
| 181 | body_48_Pulse09 | body_48 | メッシュ |  |
| 182 | body_49 | root | ノード | 有 |
| 183 | body_49_Scale | body_49 | メッシュ |  |
| 184 | body_49_Pulse09 | body_49 | メッシュ |  |
| 185 | body_50 | root | ノード | 有 |
| 186 | body_50_Scale | body_50 | メッシュ |  |
| 187 | body_50_Pulse09 | body_50 | メッシュ |  |
| 188 | body_51 | root | ノード | 有 |
| 189 | body_51_Scale | body_51 | メッシュ |  |
| 190 | body_51_Pulse10 | body_51 | メッシュ |  |
| 191 | body_52 | root | ノード | 有 |
| 192 | body_52_Scale | body_52 | メッシュ |  |
| 193 | body_52_Pulse10 | body_52 | メッシュ |  |
| 194 | body_53 | root | ノード | 有 |
| 195 | body_53_Scale | body_53 | メッシュ |  |
| 196 | body_53_Pulse10 | body_53 | メッシュ |  |
| 197 | body_54 | root | ノード | 有 |
| 198 | body_54_Scale | body_54 | メッシュ |  |
| 199 | body_54_Pulse10 | body_54 | メッシュ |  |
| 200 | body_55 | root | ノード | 有 |
| 201 | body_55_Scale | body_55 | メッシュ |  |
| 202 | body_55_Pulse10 | body_55 | メッシュ |  |
| 203 | body_56 | root | ノード | 有 |
| 204 | body_56_Scale | body_56 | メッシュ |  |
| 205 | body_56_Pulse11 | body_56 | メッシュ |  |
| 206 | body_57 | root | ノード | 有 |
| 207 | body_57_Scale | body_57 | メッシュ |  |
| 208 | body_57_Pulse11 | body_57 | メッシュ |  |
| 209 | body_58 | root | ノード | 有 |
| 210 | body_58_Scale | body_58 | メッシュ |  |
| 211 | body_58_Pulse11 | body_58 | メッシュ |  |
| 212 | body_59 | root | ノード | 有 |
| 213 | body_59_Scale | body_59 | メッシュ |  |
| 214 | body_59_Pulse11 | body_59 | メッシュ |  |
| 215 | body_60 | root | ノード | 有 |
| 216 | body_60_Scale | body_60 | メッシュ |  |
| 217 | body_60_Pulse11 | body_60 | メッシュ |  |
| 218 | neck_01 | root | ノード | 有 |
| 219 | neck_01_Scale | neck_01 | メッシュ |  |
| 220 | neck_02 | root | ノード | 有 |
| 221 | neck_02_Scale | neck_02 | メッシュ |  |
| 222 | neck_03 | root | ノード | 有 |
| 223 | neck_03_Scale | neck_03 | メッシュ |  |
| 224 | neck_04 | root | ノード | 有 |
| 225 | neck_04_Scale | neck_04 | メッシュ |  |
| 226 | neck_05 | root | ノード | 有 |
| 227 | neck_05_Scale | neck_05 | メッシュ |  |
| 228 | neck_06 | root | ノード | 有 |
| 229 | neck_06_Scale | neck_06 | メッシュ |  |
| 230 | head | root | ノード | 有 |
| 231 | jaw_upper | head | ノード | 有 |
| 232 | eye_R | jaw_upper | ノード |  |
| 233 | eye_R_Flesh | eye_R | メッシュ |  |
| 234 | eye_R_Iris | eye_R | メッシュ |  |
| 235 | eye_R_Scale | eye_R | メッシュ |  |
| 236 | eye_L | jaw_upper | ノード |  |
| 237 | eye_L_Flesh | eye_L | メッシュ |  |
| 238 | eye_L_Iris | eye_L | メッシュ |  |
| 239 | eye_L_Scale | eye_L | メッシュ |  |
| 240 | jaw_upper_Scale | jaw_upper | メッシュ |  |
| 241 | jaw_upper_Flesh | jaw_upper | メッシュ |  |
| 242 | jaw_upper_Steel | jaw_upper | メッシュ |  |
| 243 | jaw_upper_Sense | jaw_upper | メッシュ |  |
| 244 | jaw_lower | head | ノード | 有 |
| 245 | jaw_lower_Scale | jaw_lower | メッシュ |  |
| 246 | jaw_lower_Flesh | jaw_lower | メッシュ |  |
| 247 | jaw_lower_Steel | jaw_lower | メッシュ |  |
| 248 | head_Flesh | head | メッシュ |  |

</details>

<details><summary>テクスチャの内訳</summary>

| 画像 | 形式 | 幅 px | 高さ px |
|---|---|---|---|
| image-0 | image/jpeg | 1024 | 1024 |
| image-1 | image/jpeg | 1024 | 1024 |
| image-2 | image/jpeg | 1024 | 1024 |
| image-3 | image/jpeg | 1024 | 1024 |

</details>

