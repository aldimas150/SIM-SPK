import { useLayoutEffect } from 'react';

export function useReferenceScale(enabled = true) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const root=document.documentElement;
    const syncReferenceScale=()=>{
      const width=window.innerWidth;
      const locked=width>=768;
      root.classList.toggle('sim-spk-reference-locked',locked);
      if(locked){
        const scale=width/1649;
        root.style.setProperty('--spk-reference-scale',String(scale));
        root.style.setProperty('--spk-reference-screen-height',`${Math.ceil(window.innerHeight/scale)}px`);
      }else{
        root.style.removeProperty('--spk-reference-scale');
        root.style.removeProperty('--spk-reference-screen-height');
      }
    };
    syncReferenceScale();
    window.addEventListener('resize',syncReferenceScale,{passive:true});
    window.addEventListener('orientationchange',syncReferenceScale);
    return()=>{
      window.removeEventListener('resize',syncReferenceScale);
      window.removeEventListener('orientationchange',syncReferenceScale);
      root.classList.remove('sim-spk-reference-locked');
      root.style.removeProperty('--spk-reference-scale');
      root.style.removeProperty('--spk-reference-screen-height');
    };
  }, [enabled]);
}
