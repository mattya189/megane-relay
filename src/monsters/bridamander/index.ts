import {behavior} from './behavior'
import type {Monster} from '../../types'
import {move} from '../../modules/attacks/spec'

export default {
  behavior,
  resolve:{max:220,down:4,resist:8,parry:['bite','stomp','tail','tackle','bells'],window:.29,stagger:.82,tilt:.48,rest:.2,inviolable:['black']},
  id:'bridamander',name:'ブライダマンダー',english:'BRIDAMANDER',stars:3,field:'temple',
  hp:13700,speed:4.35,radius:1.72,model:'models/monsters/bridamander.glb',thumb:'thumbs/bridamander.webp',
  ability:'永焔の婚約',
  desc:'婚焔竜。契約中の10秒間は交代しても距離4〜10mを保つこと。HP半分以下の黒婚状態では炎が長く残り、次の攻撃が重なる。',
  attacks:[
    move('bite','噛みつき',34,.67,.27,.82,'Bite','首を引き口を開く','頭を突き出し正面に噛みつく。'),
    move('stomp','前脚叩きつけ',39,.95,.28,.98,'ClawSlam','片方の前脚を高く上げる','持ち上げた前脚の下を踏み砕く。'),
    move('tail','尻尾薙ぎ払い',37,.91,.61,1.1,'TailSweep','尾の薔薇を片側へ寄せる','背面の薔薇の軌道に沿って攻撃する。'),
    move('tackle','突進',40,.9,.74,1.18,'BodyCheck','肩を傾けて溜める','肩から前に突進する。'),
    move('aisle','焔のバージンロード',44,1.18,.92,1.21,'AisleRush','地面に炎の道が浮かぶ','突進した場所に炎が残る。横へ離脱する。'),
    move('kiss','誓いの口づけ',48,1.34,1.11,1.31,'KissOfFire','喉に炎が集まる','前方へ高熱のブレスを吐く。懐が安全。'),
    move('bouquet','ブーケトス',36,1.21,.32,.96,'BouquetToss','尾の薔薇が光る','投げた薔薇が着弾点で爆発する。'),
    move('rings','結婚指輪',42,1.07,1.39,1.02,'RingPulse','胸の双婚環が回る','外へ広がる炎の輪をすり抜ける。'),
    move('veil','ヴェール解放',46,1.21,1.02,1.04,'VeilSpread','左右のヴェールが開く','両側方へ炎が噴き出す。正面か背面へ。'),
    move('petals','フラワーシャワー',28,1.43,.86,1.07,'FlowerShower','ヴェールから花びらが舞う','時間差で小さな炎が降る。隙間を探す。'),
    move('bells','祝福の鐘',38,1.24,.38,1.21,'Bells','金の婚冠角が輝く','冠から円形の衝撃波が広がる。'),
    move('vow','永焔の婚約',0,1.44,.37,.94,'EternalVow','双婚環が重なり輝く','10秒間、4〜10mを外れ続けると炎ダメージ。'),
    move('finale','死が二人を分かつまで',65,2.2,2.25,1.96,'Finale','ヴェールと双婚環が同時に輝く','内側と外側から迫る2本の輪を回避する。'),
    move('black','黒婚',0,1.23,.96,.68,'BlackVows','胸から深紅の炎が広がる','HP半分以下で形態が変化。炎が残り、攻撃が重なる。')
  ]
} satisfies Monster
