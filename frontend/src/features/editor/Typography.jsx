import React from 'react';
export const defaults = { font:'sans-serif', highlights:[], highlightColor:'#3ddc84', stroke:2, strokeColor:'#000000', shadow:2, opacity:100, background:'#000000', backgroundOpacity:0, align:'center', x:50, y:null, spacing:0, lineSpacing:0 };
export function TitleText({design, top=10, preview=false, dragProps}) {
 const s={...defaults,...design.typography};
 const words=design.title.split(/(\s+)/);
 let index=-1;
 const style={fontFamily:s.font,fontSize:preview?Math.min(32,design.fontSize/2):design.fontSize/1080*100+'cqw',fontWeight:700,color:design.textColor,WebkitTextStroke:s.stroke/1080*100+'cqw '+s.strokeColor,paintOrder:'stroke fill',textShadow:s.shadow?'1px 1px '+s.shadow+'px #000':'none',opacity:s.opacity/100,backgroundColor:s.background+Math.round(s.backgroundOpacity*2.55).toString(16).padStart(2,'0'),textAlign:s.align,letterSpacing:s.spacing/1080*100+'cqw',lineHeight:1.15+s.lineSpacing/100,whiteSpace:'pre-wrap',overflowWrap:'anywhere'};
 if(!preview) Object.assign(style,{position:'absolute',left:s.x+'%',top:(s.y??top)+'%',transform:'translateX(-50%)',width:'90%',pointerEvents:'none'});
 return <div {...dragProps} style={{...style, ...(dragProps ? {pointerEvents:"auto"} : {})}}>{words.map((word,i)=>{if(!word.trim())return word;index++;return <span key={i} style={{color:s.highlights.includes(index)?s.highlightColor:undefined}}>{word}</span>})}</div>;
}
export default function Typography({design,setDesign,mode}) {
 const currentStyle = d => ({...defaults,
  ...(mode === 'Ranking Videos' ? {x:d.ranking?.titleX ?? 50,y:d.ranking?.titleY ?? null} : {}),
  ...d.typography});
 const s=currentStyle(design);
 const update=(key,value)=>setDesign(p=>({...p,typography:{...currentStyle(p),[key]:value}}));
 const words=design.title.trim().split(/\s+/).filter(Boolean);
 const range=(label,key,min,max)=> <label className="studio-range-label">{label}<strong>{s[key]??10}</strong><input type="range" min={min} max={max} value={s[key]??10} onChange={e=>update(key,Number(e.target.value))}/></label>;
 const color=(label,key)=><label className="studio-inspector-color-field">{label}<input type="color" value={s[key]} onChange={e=>update(key,e.target.value)}/></label>;
 return <div className="studio-tool-stack">
 <label>Title text ({design.title.length}/100)<textarea className="studio-input" maxLength={100} value={design.title} onChange={e=>setDesign(p=>({...p,title:e.target.value,typography:{...currentStyle(p),highlights:[]}}))}/></label>
 <small>Tap a word to highlight it</small><div className="studio-tool-actions">{words.map((word,i)=><button type="button" key={i} className="studio-button" aria-pressed={s.highlights.includes(i)} style={s.highlights.includes(i)?{background:s.highlightColor,color:'#111'}:{}} onClick={()=>update('highlights',s.highlights.includes(i)?s.highlights.filter(n=>n!==i):[...s.highlights,i])}>{word}</button>)}</div>
 {color('Highlight color','highlightColor')}
 <label>Font<select className="studio-input" value={s.font} onChange={e=>update('font',e.target.value)}>{['sans-serif','serif','monospace'].map(f=><option key={f}>{f}</option>)}</select></label>
 <div style={{containerType:'inline-size',background:'#171717',padding:12,borderRadius:6}}><TitleText design={design} preview/></div>
 <label className="studio-range-label">Title size<strong>{design.fontSize}px</strong><input type="range" min={24} max={96} value={design.fontSize} onChange={e=>setDesign(p=>({...p,fontSize:Number(e.target.value)}))}/></label>
 {range('Stroke width','stroke',0,10)}{color('Stroke color','strokeColor')}
 <label>Text color<input type="color" value={design.textColor} onChange={e=>setDesign(p=>({...p,textColor:e.target.value}))}/></label>
 {range('Shadow','shadow',0,10)}{range('Opacity','opacity',0,100)}{color('Background','background')}{range('Background opacity','backgroundOpacity',0,100)}
 <label>Alignment<select className="studio-input" value={s.align} onChange={e=>update('align',e.target.value)}>{['left','center','right'].map(a=><option key={a}>{a}</option>)}</select></label>
 {range('Horizontal position','x',0,100)}{range('Vertical position','y',0,90)}{range('Letter spacing','spacing',0,12)}{range('Line spacing','lineSpacing',0,50)}
 <label>Preset<select className="studio-input" value="" onChange={e=>{const p=e.target.value;if(p)setDesign(d=>({...d,typography:{...defaults,x:currentStyle(d).x,y:currentStyle(d).y,...(p==='Bold'?{stroke:5,shadow:4}:p==='Clean'?{stroke:0,shadow:0}:{font:'serif'})}}))}}><option value="">Choose preset</option><option>Bold</option><option>Clean</option><option>Classic</option></select></label>
 </div>;
}
