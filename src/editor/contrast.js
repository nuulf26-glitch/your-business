export function actionForeground(value) {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) return '#ffffff';
  const rgb = [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const luminance = .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  return (luminance + .05) / .05 >= 1.05 / (luminance + .05) ? '#000000' : '#ffffff';
}

export function contrastRatio(a,b) {
  if(![a,b].every(v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)))return 0;
  const luminance=hex=>{
    const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
      .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*c[0]+.7152*c[1]+.0722*c[2];
  };
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
