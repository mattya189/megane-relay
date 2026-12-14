import {behavior} from './behavior'
import type {Monster} from '../../types'
import {move} from '../../modules/attacks/spec'

export default {
  behavior,
  resolve:{max:182,down:4,resist:7,parry:['fang','sweep','hammer','roll','triple'],window:.33,stagger:.95,tilt:.28,rest:.28},
  id:'measurpent',name:'メジャーペント',english:'MEASURPENT',stars:2,field:'night',
  hp:9800,speed:4.9,radius:1.24,model:'models/monsters/measurpent.glb',thumb:'thumbs/measurpent.webp',
  ability:'伸縮測定',
  desc:'測巻蛇。巻取器官から目盛りのある胴を約18mまで伸ばす。鉤爪が地面に食い込んだら遠くても危険。目盛りの赤い光は大技の合図。',
  attacks:[
    move('fang','瞬伸牙',36,.73,.5,1.04,'Strike','鉤爪で尾を固定し頭を引く','伸びる頭が一直線に襲いかかる。'),
    move('sweep','伸胴薙ぎ払い',42,1.15,.92,1.23,'Reach','巻取器官を回し片側へ伸びる','伸びた胴の通過に合わせて回避する。'),
    move('spiral','測巻包囲',46,1.04,1.82,1.53,'Spiral','頭を大きく横へ振る','巻きつく胴の内側か外側へ離脱する。'),
    move('rewind','高速巻き戻し',38,.98,.47,1.02,'Reach','前方に伸び切り動きを止める','頭が巻取器官に戻る瞬間が危険。'),
    move('hammer','伸長落槌',45,1.32,.31,1.52,'Reach','目盛りを光らせて首を持ち上げる','伸ばした胴体の下を叩きつける。'),
    move('roll','巻取転進',33,.84,.75,1.03,'Stow','頭を巻取器官に収納する','回転しながら方向転換し突進する。'),
    move('triple','三連測牙',25,.99,2.17,1.56,'Strike','頭を小刻みに引く','手前・中距離・遠方へ伸長距離を変え、3回噛みつく。'),
    move('limit','極限測巻・全長断界',58,1.8,1.57,2.25,'Reach','目盛りが真っ赤に発光する','HP半分以下で解禁。最大伸長から左右を薙ぐ。'),
  ]
} satisfies Monster
