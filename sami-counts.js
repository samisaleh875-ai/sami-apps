/* عدّادا sami-apps: زوار + تنزيلات — من عدّادنا المشترك (sami-counters). مفيش خدمة خارجية. */
(function () {
  "use strict";
  var BASE = "https://sami-counters.samisaleh875.workers.dev/api/count";
  var V = BASE + "?site=sami-apps";
  var D = BASE + "?site=sami-apps-dl";
  var LS = "sami-apps.counters.v1";
  function day(){var d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();}
  function ar(n){return String(n).replace(/[0-9]/g,function(c){return "٠١٢٣٤٥٦٧٨٩"[+c];});}
  function el(id){return document.getElementById(id);}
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
  function num(o,keys){if(!o)return null;for(var i=0;i<keys.length;i++)if(typeof o[keys[i]]==="number")return o[keys[i]];return null;}
  function run(){
    var c=cached(); if(c){paint(c.v,c.d);return;}
    var out={v:null,d:null};
    var pv=get(V+"&hit=1&vid="+encodeURIComponent(vid())).then(function(){return get(V);})
      .then(function(o){var n=num(o,["real","views","total"]);if(n!==null)out.v=n;});
    var pd=get(D).then(function(o){var n=num(o,["downloads","dlTotal","total"]);if(n!==null)out.d=n;});
    Promise.all([pv,pd]).then(function(){
      if(out.v===null&&out.d===null){var b=el("samiCounts");if(b)b.hidden=true;return;}
      paint(out.v,out.d);save(out.v,out.d);
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
})();
