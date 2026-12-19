// node six-audit.mjs
// Enumerate integer weight inputs. These counts do not measure probabilities.
// Each position has 301^3 inputs. Several can normalize to the same card.
import {roles,rivals} from './six.mjs'
const [[la,ld,ls],[ba,bd,bs]]=rivals
for(const [a,d,s] of roles){
  const score=Array(7).fill(0),pair=[0,0,0]
  for(let x=a-100;x<=a+200;x++){
    for(let y=d-100;y<=d+200;y++){
      for(let z=s-100;z<=s+200;z++){
        const sum=x+y+z
        const attack=Math.floor(x*1000/sum)
        const defense=Math.floor(y*1000/sum)
        const speed=1000-attack-defense
        const co=(attack>la)+(defense>ld)+(speed>ls)+(attack>ba)+(defense>bd)+(speed>bs)
        const first=speed>ls&&(attack>la||defense>ld)
        const second=speed>bs&&(attack>ba||defense>bd)
        score[co]++
        pair[first+second]++
      }
    }
  }
  // First columns: picks scoring 0 through 6. Right: speed duels won, 0 to 2.
  console.log(score.join(' '),'·',pair.join(' '))
}
