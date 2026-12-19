// 描画・更新・イベント
var selectedRoute=0;
var selectedId="shinjuku";var lastDestName="";var commentIdx=0;var loopMode=false;var loopCount=0;
function el(id){return document.getElementById(id);}
function fmtTime(minFrom21){var total=(21*60+minFrom21)%(24*60);var h=Math.floor(total/60);var m=total%60;return h+":"+(m<10?"0":"")+m;}
function parseTime(str){var p=str.split(":");var total=parseInt(p[0],10)*60+parseInt(p[1],10);var diff=total-21*60;if(diff<0)diff+=24*60;return diff;}
function fmtDuration(min){min=Math.max(0,Math.round(min));var h=Math.floor(min/60);var m=min%60;if(h===0)return m+"分";return h+"時間"+m+"分";}
function fmtYen(n){return n.toLocaleString("ja-JP")+"円";}
function stationById(id){for(var i=0;i<STATIONS.length;i++){if(STATIONS[i].id===id)return STATIONS[i];}return STATIONS[0];}
function levelOf(sleep){return [0,0,1,1,2][sleep];}
var SLEEP_LABELS=["うとうと","うたた寝","寝過ごし","熟睡","爆睡"];
function poseOf(sleep){return sleep;}
var LABEL_POS={
omiya:{lx:82,ly:4,ex:78,ey:6},ueno:{lx:92,ly:16,ex:78,ey:20},chiba:{lx:92,ly:40,ex:94,ey:47},
tokyo:{lx:92,ly:70,ex:78,ey:63},shinagawa:{lx:80,ly:97,ex:70,ey:86},yokohama:{lx:22,ly:97,ex:26,ey:95},
shibuya:{lx:46,ly:97,ex:43,ey:87},shinjuku:{lx:8,ly:82,ex:24,ey:72},kichijoji:{lx:8,ly:64,ex:16,ey:60},
tachikawa:{lx:8,ly:32,ex:8,ey:40},ikebukuro:{lx:26,ly:8,ex:33,ey:18}};
var LABEL_OFF={omiya:{x:8,y:-7},ueno:{x:-14,y:16},ikebukuro:{x:16,y:-7},tachikawa:{x:8,y:-7},shinjuku:{x:16,y:-7},tokyo:{x:16,y:8},chiba:{x:-36,y:-7},shibuya:{x:16,y:-7},shinagawa:{x:16,y:-7},yokohama:{x:-36,y:-7}};
function buildMap(){var map=el("map");map.innerHTML="";
var svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
svg.setAttribute("viewBox","0 0 520 300");svg.setAttribute("preserveAspectRatio","none");
svg.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";map.appendChild(svg);
function line(x1,y1,x2,y2,color,w){var l=document.createElementNS("http://www.w3.org/2000/svg","line");
l.setAttribute("x1",x1*5.2);l.setAttribute("y1",y1*3);l.setAttribute("x2",x2*5.2);l.setAttribute("y2",y2*3);
l.setAttribute("stroke",color);l.setAttribute("stroke-width",w);svg.appendChild(l);}
var NET=[["ueno","tokyo"],["tokyo","shinagawa"],["ueno","ikebukuro"],["ikebukuro","shinjuku"],["shinjuku","shibuya"],["shibuya","shinagawa"]];
NET.forEach(function(p){var a=stationById(p[0]),b=stationById(p[1]);line(a.x,a.y,b.x,b.y,loopMode?"#D8E8D0":"#3f4346",loopMode?2.5:2);
if(!(p[0]==="tokyo"&&p[1]==="shinagawa")){var hit=document.createElementNS("http://www.w3.org/2000/svg","line");
hit.setAttribute("x1",a.x*5.2);hit.setAttribute("y1",a.y*3);hit.setAttribute("x2",b.x*5.2);hit.setAttribute("y2",b.y*3);
hit.setAttribute("stroke","rgba(0,0,0,0)");hit.setAttribute("stroke-width",18);
hit.style.cssText="pointer-events:stroke;cursor:pointer;";
hit.addEventListener("click",function(){loopMode=true;buildMap();update();});
svg.appendChild(hit);}});
STATIONS.forEach(function(st){
if(ROUTES[st.id])ROUTES[st.id].forEach(function(rt,ri){
var _px=rt.dx*5.2,_py=rt.dy*3,_l=Math.sqrt(_px*_px+_py*_py),tx=st.x+_px/_l*58/5.2,ty=st.y+_py/_l*58/3,sel=(!loopMode&&st.id===selectedId&&ri===selectedRoute);
line(st.x,st.y,tx,ty,sel?"#D8E8D0":"#55595c",sel?2.5:1.5);
var ang=Math.atan2((ty-st.y)*3,(tx-st.x)*5.2),px=tx*5.2,py=ty*3;
var ah=document.createElementNS("http://www.w3.org/2000/svg","polygon");
ah.setAttribute("points",px+","+py+" "+(px-18*Math.cos(ang-0.55))+","+(py-18*Math.sin(ang-0.55))+" "+(px-18*Math.cos(ang+0.55))+","+(py-18*Math.sin(ang+0.55)));
ah.setAttribute("fill",sel?"#D8E8D0":"#55595c");svg.appendChild(ah);
var hit=document.createElementNS("http://www.w3.org/2000/svg","line");
hit.setAttribute("x1",st.x*5.2);hit.setAttribute("y1",st.y*3);hit.setAttribute("x2",tx*5.2);hit.setAttribute("y2",ty*3);
hit.setAttribute("stroke","rgba(0,0,0,0)");hit.setAttribute("stroke-width",26);
hit.style.cssText="pointer-events:stroke;cursor:pointer;";
hit.addEventListener("click",function(){selectedId=st.id;selectedRoute=ri;loopMode=false;buildMap();update();});
svg.appendChild(hit);});
var lo=LABEL_OFF[st.id];
var lb=document.createElement("div");lb.className="map-label"+(st.id===selectedId?" sel":"");lb.textContent=st.name;
lb.style.left="calc("+st.x+"% + "+lo.x+"px)";lb.style.top="calc("+st.y+"% + "+lo.y+"px)";lb.style.transform="none";
map.appendChild(lb);
var b=document.createElement("button");b.type="button";b.className="dot"+(st.id===selectedId?" selected":"");
b.style.left=st.x+"%";b.style.top=st.y+"%";b.setAttribute("aria-label",st.name);
if(st.small){b.style.width="8px";b.style.height="8px";b.style.margin="-4px 0 0 -4px";b.style.opacity="0.6";b.style.cursor="default";}
else{b.addEventListener("click",function(){if(selectedId===st.id&&!loopMode&&ROUTES[st.id].length>1){selectedRoute=Math.floor(Math.random()*ROUTES[st.id].length);}else{selectedId=st.id;selectedRoute=0;}loopMode=false;buildMap();update();});}
map.appendChild(b);});}
var ILLUST=["images/illust-0.jpg", "images/illust-1.jpg", "images/illust-2.jpg", "images/illust-3.jpg", "images/illust-4.jpg"];
function drawIllust(sleep){var pose=POSES[poseOf(sleep)];el("ojisan-img").src=ILLUST[poseOf(sleep)];
var layer=el("z-layer");layer.innerHTML="";for(var i=0;i<pose.zCount;i++){var z=document.createElement("span");z.className="z-item";z.textContent="z";var col=i%5;var row=Math.floor(i/5);z.style.left=(52+col*9+row*3)+"%";z.style.top=(4+row*16+(col%2)*5)+"%";z.style.fontSize=Math.round(pose.zSize*(0.7+col*0.12))+"px";z.style.color=pose.zColor;layer.appendChild(z);}}
function update(){
var sleep=parseInt(el("sleep-slider").value,10);var timeMin=parseInt(el("time-slider").value,10);
el("sleep-val").textContent=SLEEP_LABELS[sleep];el("sleep-val").style.color=sleep===3?"#E8D44D":(sleep===4?"#E03A2F":"");el("time-val").textContent=fmtTime(timeMin);
var st=stationById(selectedId);el("result-from").textContent=st.name;
var level=levelOf(sleep);var dest;
if(loopMode){var desired=level+1;loopCount=Math.min(desired,Math.max(1,Math.floor((250-timeMin)/60)));var wake=timeMin+desired*60;var lc=wake<=210?"山手線を"+loopCount+"周して、元の駅です。まだ帰れます。":"山手線を"+loopCount+"周して、大崎で駅員に起こされました。";var ride=wake<=210?desired*60:Math.max(loopCount*60,Math.min(desired*60,250-timeMin));dest={name:wake>210?"大崎":st.name,dist:wake>210?5:0,ride:ride,first:"4:30",comment:lc};}else{dest=ROUTES[selectedId][selectedRoute].dests[level];}
el("result-station").textContent=dest.name;el("result-route").textContent="（"+(loopMode?"山手線":(dest.line||ROUTES[selectedId][selectedRoute].line))+"）";var lastRet=LAST_RETURN[dest.name]?parseTime(LAST_RETURN[dest.name]):null;var arriveCheck=timeMin+(dest.ride||Math.round(dest.dist/40*60));var canRet=loopMode?(dest.name!=="大崎"):(lastRet!==null?arriveCheck<=lastRet:(dest.name!=="成田空港"&&arriveCheck<=parseTime("23:45")));
if(dest.name!==lastDestName){lastDestName=dest.name;commentIdx=Math.floor(Math.random()*8);}
var despairList=(DESPAIR_BY_PLACE[dest.name]||[dest.comment]).concat(DESPAIR_EXTRA);el("result-comment").textContent=loopMode?dest.comment:(canRet?SAFE_EXTRA[commentIdx%4]:despairList[commentIdx%despairList.length]);
var ret=el("result-return");var deadline=DEADLINE[level];
if(loopMode){var wake2=timeMin+dest.ride;ret.textContent=wake2<=210?"まだ帰れます":(wake2<=270?"終電は、もうありません":"接続は、もうありません");ret.className=wake2<=210?"ok":"ng";}
else if(canRet){ret.textContent=LAST_RETURN[dest.name]?"折り返しの電車が、まだあります（終電 "+LAST_RETURN[dest.name]+"）":"折り返しの電車が、まだあります";ret.className="ok";}
else{ret.textContent="折り返しの終電は、もうありません";ret.className="ng";}
ret.id="result-return";
var arriveMin=timeMin+(dest.ride||Math.round(dest.dist/40*60));var firstMin=parseTime(dest.first);var waitMin=firstMin-arriveMin;if(waitMin<0)waitMin=0;
if(canRet){var rideMin=dest.ride||Math.round(dest.dist/40*60);el("result-first").textContent="到着 "+fmtTime(timeMin+rideMin)+" 目安";}
else{el("result-first").textContent="始発 "+dest.first+" まで あと "+fmtDuration(waitMin)+"（目安）";}
var dist=dest.dist;var taxiFare=dist===0?0:Math.ceil((500+400*dist)/100)*100;var taxiMin=Math.round(dist*2);
el("way-taxi-main").textContent=dist===0?"0円":"約"+fmtYen(taxiFare);
el("way-taxi-sub").textContent=dist===0?"距離0km。乗る必要はありません":"距離 約"+dist+"km／到着 "+fmtTime(arriveMin+taxiMin)+" 目安";
var walkMin=Math.round(dist/4.5*60);
el("way-walk-main").textContent=dist===0?"0分":"約"+fmtDuration(walkMin);
el("way-walk-sub").textContent=dist===0?"距離0km。歩く必要はありません":"距離 約"+dist+"km／到着 "+fmtTime(arriveMin+walkMin)+" 目安";
el("way-first-main").textContent=canRet?"待ちなし":"あと"+fmtDuration(waitMin);
el("way-first-sub").textContent=(loopMode&&canRet)?"ここが元の駅です":(canRet?"折り返しの電車があります":"始発 "+dest.first+" 目安");
var cafeHours=Math.max(1,Math.ceil(waitMin/60));var cafeFare=cafeHours<=3?1500:1500+(cafeHours-3)*300;
el("way-cafe-main").textContent=dist===0?"0円":"約"+fmtYen(cafeFare);
el("way-cafe-sub").textContent=dist===0?"滞在の必要はありません":"店があるとは限りません";
drawIllust(sleep);}
el("sleep-slider").addEventListener("input",update);
el("time-slider").addEventListener("input",update);
el("wake-btn").addEventListener("click",function(){var _sel=STATIONS.filter(function(s2){return ROUTES[s2.id];});selectedId=_sel[Math.floor(Math.random()*_sel.length)].id;selectedRoute=Math.floor(Math.random()*ROUTES[selectedId].length);selectedRoute=Math.floor(Math.random()*ROUTES[selectedId].length);el("sleep-slider").value=Math.floor(Math.random()*5);el("time-slider").value=Math.floor(Math.random()*13)*15;loopMode=false;lastDestName="";buildMap();update();});
buildMap();update();

el("share-btn").addEventListener("click",function(){
 var from=el("result-from").textContent,station=el("result-station").textContent;
 var comment=el("result-comment").textContent;
 var text=from+"から寝過ごして"+station+"で目覚めました。"+comment+" #寝過ごしシミュレータ";
 window.open("https://twitter.com/intent/tweet?text="+encodeURIComponent(text)+"&url="+encodeURIComponent("https://y-km.github.io/nesugoshi-simulator/"),"_blank");
});
