/* SVG time charts, using the existing analytics theme. */
function createGateTimeCharts() {
'use strict';
const C=window.GateAccuracyCharts,D=window.GateAccuracyMath;
const fmtTime=v=>v===null?'—':Math.floor(Math.round(v)/60)+'m '+String(Math.round(v)%60).padStart(2,'0')+'s';
function group(r,selected,body){
 const label=C.fmt(r.day,true)+': '+fmtTime(r.average)+' average, '+r.timed+' timed / '+r.total+' submissions, rolling '+fmtTime(r.rolling);
 return '<g class="ai-day '+(selected===r.day?'selected':'')+'" data-ti-day="'+r.day+'" tabindex="0" role="button" aria-pressed="'+(selected===r.day)+'" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title>'+body+'</g>';
}
function chart(rows,selected,trend){
 const w=Math.max(560,rows.length*25+60),left=54,right=16,top=14,bottom=188,step=(w-left-right)/rows.length;
 const peak=rows.reduce((m,r)=>Math.max(m,trend?(r.average??0):r.timed,trend?(r.rolling??0):0),1);
 const max=trend?Math.max(60,Math.ceil(peak/60)*60):Math.max(4,Math.ceil(peak/4)*4);
 const x=i=>left+step*(i+.5),y=v=>bottom-v/max*(bottom-top);
 const ticks=[0,1,2,3,4].map(i=>max*i/4);
 const grid=ticks.map(v=>'<line class="ai-grid" x1="'+left+'" x2="'+(w-right)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text class="ai-axis" x="'+(left-6)+'" y="'+(y(v)+4)+'" text-anchor="end">'+(trend?Math.floor(v/60)+':'+String(Math.round(v)%60).padStart(2,'0'):v)+'</text>').join('');
 function path(field){let out='',connected=false;rows.forEach((r,i)=>{if(r[field]===null){connected=false;return;}out+=(connected?' L':' M')+x(i)+' '+y(r[field]);connected=true;});return out;}
 const lines=trend?'<path class="ai-line daily" d="'+path('average')+'"/><path class="ai-line rolling" d="'+path('rolling')+'"/>':'';
 const stride=Math.max(1,Math.ceil(rows.length/10));
 const marks=rows.map((r,i)=>{
  let b='<rect class="ai-hit" x="'+(x(i)-step/2)+'" y="'+top+'" width="'+step+'" height="'+(bottom-top+4)+'"/>';
  if(trend){
   if(r.average!==null)b+='<circle class="ai-dot daily" cx="'+x(i)+'" cy="'+y(r.average)+'" r="3.5"/>';
   if(r.rolling!==null)b+='<circle class="ai-dot rolling" cx="'+x(i)+'" cy="'+y(r.rolling)+'" r="2"/>';
  }else if(r.timed){
   let n=0;const bw=Math.min(28,step*.65);
   for(const [k,cls] of [['fast','ti-fast'],['medium','ti-medium'],['slow','ti-slow']]){
    b+='<rect class="'+cls+'" x="'+(x(i)-bw/2)+'" y="'+y(n+r[k])+'" width="'+bw+'" height="'+(y(n)-y(n+r[k]))+'"/>';n+=r[k];
   }
  }else b+='<line class="ai-idle-mark" x1="'+(x(i)-4)+'" x2="'+(x(i)+4)+'" y1="'+bottom+'" y2="'+bottom+'"/>';
  if(i%stride===0)b+='<text class="ai-axis" x="'+x(i)+'" y="210" text-anchor="middle">'+esc(C.fmt(r.day))+'</text>';
  return group(r,selected,b);
 }).join('');
 return '<div class="ai-scroll" data-ti-scroll><svg class="ai-chart" viewBox="0 0 '+w+' 230" style="min-width:'+w+'px" role="group" aria-label="'+(trend?'Daily and rolling mean time, minutes and seconds':'Timed attempts by duration')+'">'+grid+lines+marks+'</svg></div>';
}
function heatmap(rows,selected){
 const offset=((rows[0].day+3)%7+7)%7,w=Math.max(170,50+Math.ceil((rows.length+offset)/7)*20);
 const labels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i)=>'<text class="ai-axis" x="0" y="'+(33+i*20)+'">'+d+'</text>').join('');
 let prev='',last=-10;
 const cells=rows.map((r,i)=>{
  const slot=offset+i,col=Math.floor(slot/7),x=44+col*20,y=21+slot%7*20,v=r.average;
  const cls=v===null?'ai-heat-idle':v<120?'ti-fast':v<180?'ti-medium':'ti-slow';
  let title='';const month=D.key(r.day).slice(0,7);
  if(month!==prev&&col-last>=2){title='<text class="ai-axis" x="'+x+'" y="12">'+esc(new Intl.DateTimeFormat('en-IN',{month:'short',timeZone:'UTC'}).format(r.day*86400000))+'</text>';prev=month;last=col;}
  return title+group(r,selected,'<rect class="ti-cell '+cls+'" x="'+x+'" y="'+y+'" width="16" height="16" rx="3"/>');
 }).join('');
 return '<div class="ai-scroll" data-ti-scroll><svg class="ai-heat" viewBox="0 0 '+w+' 165" style="width:'+w+'px;min-width:'+w+'px" role="group" aria-label="Average time calendar">'+labels+cells+'</svg></div>';
}
return {fmtTime,chart,heatmap};
}
window.GateTimeCharts=createGateTimeCharts();
