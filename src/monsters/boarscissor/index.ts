import {behavior} from './behavior'
import type {Monster} from '../../types'
import {move} from '../../modules/attacks/spec'

export default {
  behavior,
  resolve:{max:144,down:4,resist:6,parry:['rush','lift','tusk','snap','push','combo'],window:.39,stagger:1.18,tilt:.35,rest:.42},
  id:'boarscissor', name:'ボアシザード', english:'BOARSCISSOR', stars:1, field:'heian',
  hp:7600, speed:3.8, radius:1.25, model:'models/monsters/boarscissor.glb',thumb:'thumbs/boarscissor.webp',
  ability:'偏鋏防御',
  desc:'偏鋏獣。大鋏を盾にすると正面120°のダメージを40%軽減する。防御は最長2.5秒。横へ回り、攻撃の後に大技を叩き込もう。',
  attacks:[
    move('rush','猪牙突進',32,1.18,.78,1.47,'JawOpen','牙を地面すれすれまで下げる','直線上に突進する。真横にかわす。'),
    move('lift','牙突き上げ',28,.93,.23,1.12,'JawOpen','鼻先を引いて前傾する','頭の下から一気に突き上げる。'),
    move('tusk','牙振り',25,.81,.34,1.21,'JawOpen','片側に首を捻る','正面を横薙ぎにする。後ろへ抜ける。'),
    move('snap','大鋏挟撃',35,1.05,.26,1.24,'ClawSnap','右鋏を大きく開く','鋏の先端を閉じて挟み込む。'),
    move('slam','大鋏叩砕',40,1.44,.32,1.91,'ClawSnap','大鋏を高く掲げる','振り下ろした鋏の周りに衝撃が走る。'),
    move('push','大鋏押撃',30,.96,.46,1.18,'ClawSnap','閉じた鋏を横に引く','大鋏を盾のように押し出して吹き飛ばす。'),
    move('grab','大鋏捕獲',38,1.28,.38,1.88,'ClawSnap','腰を落とし鋏を開く','正面にいる相手を捕らえて投げ飛ばす。'),
    move('dig','掘り返し',24,1.06,.52,1.32,'ClawSnap','鋏を地面へ差し込む','前方へ順に土を跳ね上げる。'),
    move('charge','猪突大鋏',44,1.47,1.15,1.91,'ClawSnap','右鋏を構えて踏み込む','突進の終わりに正面へ大鋏を突き出す。'),
    move('combo','牙鋏連撃',25,1.07,1.21,1.64,'JawOpen','牙と大鋏を同時に構える','牙で25、続く鋏で30。初撃の後も前方は危険。'),
    move('shield','偏鋏防御',0,.62,2.5,.74,'ClawSnap','右鋏を胸の前に構える','正面のダメージを40%軽減する。背後は無防備。'),
  ]
} satisfies Monster
