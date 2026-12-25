/* عدّاد sami-apps: زوار + تنزيلات — من عدّادنا المشترك (sami-counters). مفيش خدمة خارجية.
   الزيارة: نبضة واحدة في اليوم لكل زائر (بتحتاج vid). التنزيل: عند الضغط على لينك الـAPK. */
(function () {
  "use strict";
  var BASE = "https://sami-counters.samisaleh875.workers.dev/api/count";
  var V = BASE + "?site=sami-apps";
  var D = BASE + "?site=sami-apps-dl";
  var LS = "sami-apps.counters.v2";
  var APK = "";
  function day(){var d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();}
  function ar(n){return String(n).replace(/[0-9]/g,function(c){return "٠١٢٣٤٥٦٧٨٩"[+c];});}
  function el(id){return document.getElementById(id);}
  function hide(){var b=el("samiCounts");if(b)b.hidden=true;}
  function paint(v,d){
    var box=el("samiCounts"); if(!box) return;
    var parts=[];
    if(v!==null) parts.push("زوار الموقع: "+ar(v));
    if(d!==null) parts.push("تنزيلات التطبيق: "+ar(d));
    if(!parts.length){box.hidden=true;return;}
    box.textContent=parts.join(" · ");
    box.hidden=false;
  }
  function cached(){try{var o=JSON.parse(localStorage.getItem(LS)||"null");if(o&&o.day===day())return o;}catch(e){}return null;}
  function save(v,d){try{localStorage.setItem(LS,JSON.stringify({day:day(),v:v,d:d}));}catch(e){}}
  function vid(){var K="sami-apps.vid",v="";try{v=localStorage.getItem(K)||"";}catch(e){}
    if(!v){v="v"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);try{localStorage.setItem(K,v);}catch(e){}}
    return v;}
  function get(u){return fetch(u,{mode:"cors",cache:"no-store"}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});}
  function pickD(o){ if(!o) return null; var a=[o.installs,o.downloads,o.dlTotal].filter(function(x){return typeof x==="number";}); return a.length?Math.max.apply(null,a):null; }
  function num(o,keys){if(!o)return null;for(var i=0;i<keys.length;i++)if(typeof o[keys[i]]==="number")return o[keys[i]];return null;}
  function run(){
    var c=cached(); if(c){paint(c.v,c.d);return;}
    var out={v:null,d:null};
    get(V+"&hit=1&vid="+encodeURIComponent(vid())+"&_="+Date.now()).then(function(o){
      if(o && typeof o.views==="number") return o;
      /* احتياطي: قراءة منفصلة بكاش-باستر لو النبضة مارجعتش أرقام */
      return get(V+"&_="+Date.now());
    }).then(function(o){
      /* الزيارة بترجع القيمة قبل الزيادة، والتنزيلات بتتقرأ من نفس مفتاح الموقع */
      out.v=num(o,["real","views","total"]);
      out.d=pickD(o);
      if(out.v===null&&out.d===null){hide();return;}
      var v=out.v===null?0:out.v, d=out.d===null?0:out.d;
      paint(v,d); save(v,d);
    }).catch(function(){hide();});
  }
  function countApk(a){
    var u; try { u=new URL(a.getAttribute("href"),location.href); } catch(e){ return; }
    if(!APK||u.pathname!==APK) return;
    var K="sami-apps.dl.counted";
    try{ if(sessionStorage.getItem(K)==="1") return; sessionStorage.setItem(K,"1"); }catch(e){}
    var box=el("samiCounts");
    if(box){ var t=box.textContent||""; var m=t.match(/تنزيلات التطبيق: ([٠-٩]+)/); if(m){ var cur=Number(m[1].replace(/[٠-٩]/g,function(c){return "٠١٢٣٤٥٦٧٨٩".indexOf(c);}))||0; box.textContent=t.replace(m[0],"تنزيلات التطبيق: "+ar(cur+1)); } }
    var q=D+"&hit=1&vid="+encodeURIComponent(vid())+"&type=download&f=app.apk";
    try{ if(!navigator.sendBeacon||!navigator.sendBeacon(q)) fetch(q,{mode:"cors",cache:"no-store",keepalive:true}); }catch(e){}
  }
  document.addEventListener("click",function(ev){
    var a=ev.target&&ev.target.closest?ev.target.closest('a[href]'):null;
    if(a) countApk(a);
  },true);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
})();
