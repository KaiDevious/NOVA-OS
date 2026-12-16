/* NOVA Audio System — procedural ambient soundtrack + interaction coverage.
   No external tracks or downloads; audio begins only after a user gesture. */
(()=>{'use strict';
 const KEYS={music:'nova:music-enabled',musicVol:'nova:music-volume',sfx:'nova:sfx-enabled'};
 let musicOn=true,musicVol=.16,ctx=null,master=null,musicBus=null,musicNodes=[],musicTimer=0,step=0,unlocked=false;
 try{musicOn=localStorage.getItem(KEYS.music)!=='off';musicVol=Math.max(0,Math.min(1,Number(localStorage.getItem(KEYS.musicVol)??'.16')))}catch(_){}
 const chords=[[146.83,174.61,220,261.63],[130.81,164.81,196,246.94],[110,146.83,174.61,220],[123.47,155.56,196,233.08]];
 function audio(){if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ctx=new AC();master=ctx.createGain();master.gain.value=1;master.connect(ctx.destination);musicBus=ctx.createGain();musicBus.gain.value=0;musicBus.connect(master)}if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx}
 function persist(){try{localStorage.setItem(KEYS.music,musicOn?'on':'off');localStorage.setItem(KEYS.musicVol,String(musicVol))}catch(_){}}
 function fade(param,value,duration=.8){if(!ctx)return;param.cancelScheduledValues(ctx.currentTime);param.setTargetAtTime(value,ctx.currentTime,duration)}
 function note(freq,start,duration,gain,wave='sine',detune=0){const o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.value=freq;o.detune.value=detune;g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(gain,start+1.2);g.gain.setTargetAtTime(.0001,start+duration-1,.8);o.connect(g);g.connect(musicBus);o.start(start);o.stop(start+duration);musicNodes.push(o)}
 function playChord(){if(!ctx||!musicOn||document.hidden)return;const now=ctx.currentTime,chord=chords[step%chords.length];chord.forEach((f,i)=>{note(f,now,9,.055/(i===0?1:1.5),'sine');note(f*2,now+.18,8,.012,'triangle',i%2?4:-4)});note(chord[0]/2,now,8,.035,'sine');step++;musicTimer=setTimeout(playChord,7600)}
 function startMusic(){const a=audio();if(!a||!musicOn)return;unlocked=true;fade(musicBus.gain,musicVol,.9);if(!musicTimer)playChord()}
 function stopMusic(){if(ctx&&musicBus)fade(musicBus.gain,0,.35);clearTimeout(musicTimer);musicTimer=0}
 function setMusic(value){musicOn=!!value;persist();if(musicOn)startMusic();else stopMusic()}
 function setMusicVolume(value){musicVol=Math.max(0,Math.min(1,Number(value)));persist();if(ctx&&musicOn)fade(musicBus.gain,musicVol,.2)}
 function gesture(){if(unlocked)return;const a=audio();if(!a)return;unlocked=true;a.resume().then(()=>{if(musicOn)startMusic()}).catch(()=>{})}
 function extraSfx(kind){if(!ctx||localStorage.getItem(KEYS.sfx)==='off')return;const a=audio();if(!a||a.state!=='running')return;const now=a.currentTime;const patterns={toggle:[660,880],tab:[520,690],notify:[587,740,880],error:[330,246],success:[523,659,784],key:[480],select:[620,760]};const seq=patterns[kind]||patterns.key;seq.forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain();o.type=kind==='error'?'triangle':'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,now+i*.075);g.gain.exponentialRampToValueAtTime(.045,now+i*.075+.012);g.gain.exponentialRampToValueAtTime(.0001,now+i*.075+.11);o.connect(g);g.connect(master);o.start(now+i*.075);o.stop(now+i*.075+.13)})}
 function addControls(){const page=document.querySelector('[data-settings-page="system"]');if(!page||page.querySelector('#novaMusicToggle'))return;const anchor=page.querySelector('#novaSfxToggle')?.closest('.setting-row')||page.querySelector('h3');if(!anchor)return;
  const row=document.createElement('div');row.className='setting-row';row.innerHTML='<span><strong>NOVA background music</strong><small>Procedural ambient soundtrack that follows your session</small></span><input id="novaMusicToggle" type="checkbox" aria-label="Enable NOVA background music">';
  const vol=document.createElement('div');vol.className='setting-row';vol.innerHTML='<span><strong>Music volume</strong><small>Independent from interface sound effects</small></span><input id="novaMusicVolume" type="range" min="0" max="1" step=".01" style="width:125px;accent-color:#a879ff" aria-label="Music volume">';
  anchor.insertAdjacentElement('afterend',row);row.insertAdjacentElement('afterend',vol);
  const toggle=row.querySelector('input'),slider=vol.querySelector('input');toggle.checked=musicOn;slider.value=String(musicVol);
  toggle.addEventListener('change',()=>{gesture();setMusic(toggle.checked);extraSfx('toggle')});
  slider.addEventListener('input',()=>{setMusicVolume(slider.value);if(Number(slider.value)>0)gesture()});
 }
 const settingsObserver=new MutationObserver(addControls);settingsObserver.observe(document.documentElement,{childList:true,subtree:true});addControls();
 document.addEventListener('pointerdown',gesture,{capture:true,passive:true});document.addEventListener('keydown',gesture,{capture:true});
 document.addEventListener('click',e=>{const el=e.target.closest('button,a,[role="button"],[role="tab"],.desktop-app,.desktop-favorite,.dock-app,.tab,.bookmark,.shortcut,[data-app],[data-start-app]');if(!el)return;if(el.matches('input[type="checkbox"],[role="switch"]'))extraSfx('toggle');else if(el.matches('.tab,[role="tab"]'))extraSfx('tab');else if(el.matches('[data-app],[data-start-app],.desktop-app,.desktop-favorite,.dock-app,.shortcut'))extraSfx('select')},true);
 document.addEventListener('change',e=>{if(e.target.matches('select,input[type="checkbox"],input[type="radio"],[role="switch"]'))extraSfx('toggle')},true);
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input,select,[role="combobox"]'))extraSfx('key')},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(ctx&&musicBus)fade(musicBus.gain,0,.2);clearTimeout(musicTimer);musicTimer=0}else if(musicOn&&unlocked)startMusic()});
 window.addEventListener('nova-startup-finished',()=>{if(musicOn&&unlocked)startMusic()});
 window.addEventListener('nova-notification',()=>extraSfx('notify'));
 window.NOVAAudio={setMusic,setMusicVolume,get musicEnabled(){return musicOn},get musicVolume(){return musicVol},play:extraSfx};
})();