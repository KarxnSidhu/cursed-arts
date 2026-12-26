// Require an unbroken, deliberate sign. An open palm always cancels.
export function sign(hand,paired=false){
 if(hand?.halo)return 4
 if(!hand||hand.other||!hand.index)return -1
 if(!hand.middle)return 0
 if(hand.gap>.44)return 1
 if(hand.gap<.355)return paired?2:3
 return -1
}
export function advance(held,technique){
 if(technique===4&&!held)return 16
 if(technique===0&&!held)return 1
 if(technique===1&&(held===1||!held))return held|2
 if(technique===2&&held===3)return 4
 if(technique===3&&!held)return 8
 return held
}
