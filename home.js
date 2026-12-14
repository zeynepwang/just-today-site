(function(){
  var reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Entrance: once each element has risen, drop the animation so hover transforms work
  document.querySelectorAll(".rise").forEach(function(el){
    el.addEventListener("animationend",function(){el.classList.remove("rise")},{once:true});
  });

  // Scroll reveal
  var rev=document.querySelectorAll(".reveal");
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}});
    },{rootMargin:"0px 0px -10% 0px"});
    rev.forEach(function(el){io.observe(el)});
  }else rev.forEach(function(el){el.classList.add("in")});

  // Orb: tap for another phrase
  var orb=document.querySelector(".orb");
  if(orb){
    var i=0;
    orb.addEventListener("click",function(){
      i++;
      orb.querySelectorAll(".orb-text").forEach(function(t){
        var lines=t.dataset.lines.split("|");
        t.classList.add("swap");
        setTimeout(function(){t.textContent=lines[i%lines.length];t.classList.remove("swap")},reduce?0:220);
      });
    });
  }

  // Showcase: steps switch the phone screen; plays on its own until someone picks a step
  var steps=document.querySelector(".steps");
  if(!steps)return;
  var btns=[].slice.call(steps.querySelectorAll("button"));
  var STEP=5000, cur=0, timer=null, visible=false, paused=false, stopped=reduce;
  steps.style.setProperty("--step",STEP+"ms");
  function show(n){
    cur=(n+btns.length)%btns.length;
    btns.forEach(function(b,k){b.setAttribute("aria-pressed",String(k===cur))});
    document.querySelectorAll(".screens").forEach(function(s){
      s.querySelectorAll("img").forEach(function(img,k){
        if(k===cur){img.loading="eager";img.classList.add("on")}else img.classList.remove("on");
      });
    });
    // on phones the steps are a sideways strip: keep the current one in view without moving the page
    if(follow!==false&&steps.scrollWidth>steps.clientWidth){
      var b=btns[cur].parentNode;
      ownScroll=Date.now()+700;
      steps.scrollTo({left:b.offsetLeft-(steps.clientWidth-b.offsetWidth)/2,behavior:reduce?"auto":"smooth"});
    }
  }
  var follow=true, ownScroll=0;
  // Wide screens: the showcase stays pinned while the page scrolls; every STEP_PX of scrolling moves on one step
  var wide=window.matchMedia("(min-width: 760px)"), scrolly=wide.matches;
  var track=document.querySelector(".track"), stage=document.querySelector(".show"), stepPx=0, stick=0;
  function layout(){
    if(!scrolly){track.style.height="";return}
    stepPx=Math.max(260,Math.round(innerHeight*.45));
    stick=Math.max(24,Math.round((innerHeight-stage.offsetHeight)/2));
    track.style.setProperty("--stick",stick+"px");
    track.style.height=(stage.offsetHeight+stepPx*(btns.length-1)+Math.round(stepPx*.6))+"px";
  }
  function onScroll(){
    if(!scrolly)return;
    var n=Math.floor((stick-track.getBoundingClientRect().top)/stepPx+.15);
    n=Math.max(0,Math.min(btns.length-1,n));
    if(n!==cur){follow=false;show(n);follow=true}
  }
  layout();
  addEventListener("resize",function(){layout();onScroll()});
  addEventListener("scroll",onScroll,{passive:true});
  wide.addEventListener("change",function(){scrolly=wide.matches;layout();tick()});
  function pick(n,scrollStrip){stopped=true;follow=scrollStrip;show(n);follow=true;tick()}

  // Swipe the phone screen left or right to go to the next or previous step
  var phone=document.querySelector(".phone"), sx=null, sy=0;
  phone.addEventListener("touchstart",function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
  phone.addEventListener("touchend",function(e){
    if(sx===null)return;
    var dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy;sx=null;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2){
      var n=Math.max(0,Math.min(btns.length-1,cur+(dx<0?1:-1)));
      if(n!==cur)pick(n,true);
    }
  });

  // Swiping the strip of steps picks the one that lands in the middle
  var settle=null;
  steps.addEventListener("scroll",function(){
    if(steps.scrollWidth<=steps.clientWidth||Date.now()<ownScroll)return;
    clearTimeout(settle);
    settle=setTimeout(function(){
      var mid=steps.scrollLeft+steps.clientWidth/2, best=0, d=1e9;
      btns.forEach(function(b,k){var li=b.parentNode, c=li.offsetLeft+li.offsetWidth/2;if(Math.abs(c-mid)<d){d=Math.abs(c-mid);best=k}});
      if(best!==cur)pick(best,false);
    },140);
  },{passive:true});
  function tick(){
    clearTimeout(timer);
    var run=!scrolly&&!stopped&&visible&&!paused;
    steps.classList.remove("auto");void steps.offsetWidth; // restart the progress line
    if(run)steps.classList.add("auto");
    if(run)timer=setTimeout(function(){show(cur+1);tick()},STEP);
  }
  btns.forEach(function(b,k){
    b.addEventListener("click",function(){
      if(scrolly){scrollTo({top:scrollY+track.getBoundingClientRect().top-stick+k*stepPx+2,behavior:reduce?"auto":"smooth"});return}
      pick(k,true);
    });
  });
  var show_=document.querySelector(".show");
  show_.addEventListener("pointerenter",function(){paused=true;tick()});
  show_.addEventListener("pointerleave",function(){paused=false;show(cur);tick()});
  if("IntersectionObserver" in window){
    new IntersectionObserver(function(es){visible=es[0].isIntersecting;tick()},{threshold:.4}).observe(show_);
  }
})();

// Who it's for: underline tabs; swipe the card on wide screens, scroll through on phones
(function(){
  var sec=document.querySelector(".who");
  if(!sec)return;
  var reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tabsEl=sec.querySelector(".who-tabs"), ink=sec.querySelector(".who-ink");
  var tabs=[].slice.call(tabsEl.querySelectorAll('[role="tab"]'));
  var rail=sec.querySelector(".who-rail"), cards=[].slice.call(rail.children);
  var track=sec.querySelector(".who-track"), stage=sec.querySelector(".who-stage");
  var wideQ=window.matchMedia("(min-width: 760px)"), wide=wideQ.matches;
  var cur=0, stepPx=300, stick=12;

  function offsetOf(n){return cards[n].offsetLeft}
  function place(dx){rail.style.transform="translateX("+(-offsetOf(cur)+(dx||0))+"px)"}
  function moveInk(){
    var t=tabs[cur];
    ink.style.width=t.offsetWidth+"px";
    ink.style.transform="translateX("+t.offsetLeft+"px)";
    if(!wide)tabsEl.scrollTo({left:t.offsetLeft-(tabsEl.clientWidth-t.offsetWidth)/2,behavior:reduce?"auto":"smooth"});
  }
  function go(n){
    cur=Math.max(0,Math.min(cards.length-1,n));
    tabs.forEach(function(t,k){var on=k===cur;t.setAttribute("aria-selected",String(on));t.tabIndex=on?0:-1});
    cards.forEach(function(c,k){if(k===cur)c.removeAttribute("aria-hidden");else c.setAttribute("aria-hidden","true")});
    place();moveInk();
  }

  // Phones: the stage sticks and each stretch of scrolling shows the next card
  function layout(){
    wide=wideQ.matches;
    if(wide){track.style.height="";}
    else{
      stepPx=Math.max(220,Math.round(innerHeight*.4));
      stick=Math.max(12,Math.round((innerHeight-stage.offsetHeight)/2));
      track.style.setProperty("--stick",stick+"px");
      track.style.height=(stage.offsetHeight+stepPx*(cards.length-1)+Math.round(stepPx*.5))+"px";
    }
    rail.style.transition="none";ink.style.transition="none";
    place();moveInk();
    rail.offsetWidth;rail.style.transition="";ink.style.transition="";
  }
  function onScroll(){
    if(wide)return;
    var n=Math.floor((stick-track.getBoundingClientRect().top)/stepPx+.15);
    n=Math.max(0,Math.min(cards.length-1,n));
    if(n!==cur)go(n);
  }
  function pick(n){
    if(wide){go(n);return}
    var y=track.getBoundingClientRect().top+window.pageYOffset-stick+n*stepPx+2;
    go(n);window.scrollTo({top:y,behavior:reduce?"auto":"smooth"});
  }

  tabs.forEach(function(t,k){
    t.addEventListener("click",function(){pick(k)});
    t.addEventListener("keydown",function(e){
      var n=null;
      if(e.key==="ArrowRight")n=(k+1)%tabs.length;
      else if(e.key==="ArrowLeft")n=(k-1+tabs.length)%tabs.length;
      else if(e.key==="Home")n=0; else if(e.key==="End")n=tabs.length-1;
      if(n!==null){e.preventDefault();pick(n);tabs[n].focus()}
    });
  });

  // Wide screens: two-finger swipe on a trackpad (or a sideways wheel) moves to the next card
  var acc=0, locked=false, quiet=null;
  rail.parentNode.addEventListener("wheel",function(e){
    if(!wide||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
    e.preventDefault();
    clearTimeout(quiet);quiet=setTimeout(function(){locked=false;acc=0},180);
    if(locked)return;
    acc+=e.deltaX;
    if(Math.abs(acc)>40){go(cur+(acc>0?1:-1));locked=true;acc=0}
  },{passive:false});

  // Touch screens wide enough for this layout: swipe with a finger
  var startX=null, dx=0;
  rail.addEventListener("pointerdown",function(e){if(wide&&e.pointerType==="touch"){startX=e.clientX;dx=0}});
  rail.addEventListener("pointermove",function(e){
    if(startX===null)return;
    dx=e.clientX-startX;
    var edge=(cur===0&&dx>0)||(cur===cards.length-1&&dx<0);
    rail.classList.add("drag");place(edge?dx*.3:dx);
  });
  function end(){
    if(startX===null)return;
    rail.classList.remove("drag");startX=null;
    if(dx<-50)go(cur+1);else if(dx>50)go(cur-1);else go(cur);
  }
  rail.addEventListener("pointerup",end);
  rail.addEventListener("pointercancel",end);

  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("scrollend",onScroll);
  window.addEventListener("resize",layout);
  document.querySelectorAll(".lang button").forEach(function(b){b.addEventListener("click",function(){setTimeout(layout,0)})});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(layout);
  layout();go(0);
})();
