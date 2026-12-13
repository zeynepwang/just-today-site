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

  // Orb: tap for another phrase, drifts a little toward the pointer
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
    if(!reduce&&window.matchMedia("(hover: hover)").matches){
      var hero=document.querySelector(".hero");
      hero.addEventListener("pointermove",function(e){
        var r=orb.getBoundingClientRect();
        var dx=(e.clientX-(r.left+r.width/2))/r.width, dy=(e.clientY-(r.top+r.height/2))/r.height;
        dx=Math.max(-1,Math.min(1,dx));dy=Math.max(-1,Math.min(1,dy));
        orb.style.setProperty("--px",(dx*12).toFixed(1)+"px");
        orb.style.setProperty("--py",(dy*10).toFixed(1)+"px");
      });
      hero.addEventListener("pointerleave",function(){orb.style.setProperty("--px","0px");orb.style.setProperty("--py","0px")});
    }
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
    var run=!stopped&&visible&&!paused;
    steps.classList.remove("auto");void steps.offsetWidth; // restart the progress line
    if(run)steps.classList.add("auto");
    if(run)timer=setTimeout(function(){show(cur+1);tick()},STEP);
  }
  btns.forEach(function(b,k){
    b.addEventListener("click",function(){pick(k,true)});
  });
  var show_=document.querySelector(".show");
  show_.addEventListener("pointerenter",function(){paused=true;tick()});
  show_.addEventListener("pointerleave",function(){paused=false;show(cur);tick()});
  if("IntersectionObserver" in window){
    new IntersectionObserver(function(es){visible=es[0].isIntersecting;tick()},{threshold:.4}).observe(show_);
  }
})();
