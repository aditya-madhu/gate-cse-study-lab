/* Local SVG charts for Accuracy Insights. No external chart service. */
function createGateAccuracyCharts() {
'use strict';
const M=window.GateAccuracyMath;
const fmt=(d,full=false)=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',...(full?{year:'numeric'}:{}),timeZone:'UTC'}).format(d*86400000);
const percent=v=>v===null?'—':v.toFixed(1)+'%';
const legend=items=>'<div class="ai-legend">'+items.map(([cls,label])=>'<span><i class="'+cls+'"></i>'+label+'</span>').join('')+'</div>';
const label=r=>fmt(r.day,true)+': '+r.total+' submissions, '+r.correct+' correct, '+r.incorrect+' incorrect, '+percent(r.accuracy)+' accuracy';
function group(r,selected,body){
 return '<g class="ai-day '+(selected===r.day?'selected':'')+'" data-ai-day="'+r.day+'" tabindex="0" role="button" aria-pressed="'+(selected===r.day)+'" aria-label="'+esc(label(r))+'"><title>'+esc(label(r))+'</title>'+body+'</g>';
}
function chart(rows,selected,trend){
 const w=Math.max(560,rows.length*25+60),h=230,left=46,right=16,top=14,bottom=188,step=(w-left-right)/rows.length;
 const max=trend?100:rows.reduce((m,r)=>Math.max(m,r.total),1);
 const x=i=>left+step*(i+.5),y=v=>bottom-v/max*(bottom-top);
 const ticks=trend?[0,25,50,75,100]:[...new Set([0,Math.round(max/4),Math.round(max/2),Math.round(3*max/4),max])];
 const grid=ticks.map(v=>'<line class="ai-grid" x1="'+left+'" x2="'+(w-right)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text class="ai-axis" x="'+(left-6)+'" y="'+(y(v)+4)+'" text-anchor="end">'+v+(trend?'%':'')+'</text>').join('');
 function path(field){let out='',connected=false;rows.forEach((r,i)=>{if(r[field]===null){connected=false;return;}out+=(connected?' L':' M')+x(i)+' '+y(r[field]);connected=true;});return out;}
 const lines=trend?'<path class="ai-line daily" d="'+path('accuracy')+'"/><path class="ai-line rolling" d="'+path('rolling')+'"/>':'';
 const stride=Math.max(1,Math.ceil(rows.length/10));
 const marks=rows.map((r,i)=>{
  let b='<rect class="ai-hit" x="'+(x(i)-step/2)+'" y="'+top+'" width="'+step+'" height="'+(bottom-top+4)+'"/>';
  if(trend){
   if(r.accuracy!==null)b+='<circle class="ai-dot daily" cx="'+x(i)+'" cy="'+y(r.accuracy)+'" r="3.5"/>';
   if(r.rolling!==null)b+='<circle class="ai-dot rolling" cx="'+x(i)+'" cy="'+y(r.rolling)+'" r="2"/>';
  }else if(r.total){
   const bw=Math.min(28,step*.65),bx=x(i)-bw/2;
   b+='<rect class="ai-correct" x="'+bx+'" y="'+y(r.correct)+'" width="'+bw+'" height="'+(bottom-y(r.correct))+'"/><rect class="ai-wrong" x="'+bx+'" y="'+y(r.total)+'" width="'+bw+'" height="'+(y(r.correct)-y(r.total))+'"/>';
  }else b+='<line class="ai-idle-mark" x1="'+(x(i)-4)+'" x2="'+(x(i)+4)+'" y1="'+bottom+'" y2="'+bottom+'"/>';
  if(i%stride===0||(i===rows.length-1&&i%stride>stride/2))b+='<text class="ai-axis" x="'+x(i)+'" y="210" text-anchor="middle">'+esc(fmt(r.day))+'</text>';
  return group(r,selected,b);
 }).join('');
 return '<div class="ai-scroll" data-ai-scroll="'+(trend?'trend':'volume')+'"><svg class="ai-chart" viewBox="0 0 '+w+' '+h+'" style="min-width:'+w+'px" role="group" aria-label="'+(trend?'Daily and rolling accuracy':'Correct and incorrect submissions')+'">'+grid+lines+marks+'</svg></div>';
}
function heatmap(rows,selected){
 const weekday=d=>((d+3)%7+7)%7,offset=weekday(rows[0].day),weeks=Math.ceil((rows.length+offset)/7),w=Math.max(170,50+weeks*20);
 const labels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i)=>'<text class="ai-axis" x="0" y="'+(33+i*20)+'">'+d+'</text>').join('');
 let prevMonth='',lastCol=-10;
 const cells=rows.map((r,i)=>{
  const slot=offset+i,col=Math.floor(slot/7),x=44+col*20,y=21+slot%7*20,v=r.accuracy;
  const cls=v===null?'idle':v<40?'poor':v<60?'low':v<75?'mid':v<90?'high':'excellent';
  const month=M.key(r.day).slice(0,7);let m='';
  if(month!==prevMonth&&col-lastCol>=2){m='<text class="ai-axis" x="'+x+'" y="12">'+esc(new Intl.DateTimeFormat('en-IN',{month:'short',timeZone:'UTC'}).format(r.day*86400000))+'</text>';prevMonth=month;lastCol=col;}
  return m+group(r,selected,'<rect class="ai-heat-'+cls+'" x="'+x+'" y="'+y+'" width="16" height="16" rx="3"/>');
 }).join('');
 return '<div class="ai-scroll" data-ai-scroll="heat"><svg viewBox="0 0 '+w+' 165" class="ai-heat" style="width:'+w+'px;min-width:'+w+'px" role="group" aria-label="Accuracy calendar">'+labels+cells+'</svg></div>'+legend([['ai-heat-idle','Inactive'],['ai-heat-poor','0–39%'],['ai-heat-low','40–59%'],['ai-heat-mid','60–74%'],['ai-heat-high','75–89%'],['ai-heat-excellent','90–100%']]);
}
return {fmt,percent,legend,chart,heatmap};
}
window.GateAccuracyCharts=createGateAccuracyCharts();
