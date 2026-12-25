'use strict'
function target(displays) {
  if (displays.length < 2) return null
  const builtin=displays.find(d=>d.internal)
  if (!builtin) return null
  return displays.some(d=>!d.internal &&
    (d.bounds.x!==builtin.bounds.x || d.bounds.y!==builtin.bounds.y)) ? builtin : null
}
function initial({workArea:w}) {
  const width=Math.min(w.width,Math.max(800, Math.floor(w.width*.92)))
  const height=Math.min(w.height,Math.max(600,Math.floor(w.height*.90)))
  return {x:w.x+Math.floor((w.width-width)/2), y:w.y+Math.floor((w.height-height)/2),width,height}
}
function covers(a,b) {
  return ['x','y','width','height'].every(k=>Math.abs(a[k]-b[k])<=1)
}
module.exports={target,initial,covers}
