(function(){
  var saved=null;try{saved=localStorage.getItem("jt-lang")}catch(e){}
  var q=new URLSearchParams(location.search).get("lang");
  var l=q==="en"||q==="zh"?q:saved||((navigator.language||"").toLowerCase().indexOf("zh")===0?"zh":"en");
  function set(x){
    document.documentElement.lang=x==="en"?"en":"zh-Hant";
    document.querySelectorAll(".lang button").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.set===x))});
    var t=document.querySelector("title");if(t&&t.dataset[x])t.textContent=t.dataset[x];
    try{localStorage.setItem("jt-lang",x)}catch(e){}
  }
  set(l);
  document.addEventListener("click",function(e){var b=e.target.closest(".lang button");if(b)set(b.dataset.set)});
})();
