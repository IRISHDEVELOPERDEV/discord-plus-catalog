(()=>{ /* SilentTyping 1.0.0 - MIT. Original implementation for classic Revenge 1.12.x (vendetta API). */
const V=vendetta, {React:R,ReactNative:N}=V.metro.common;
const storage=V.plugin.storage;
const VERSION='1.0.0';
const unpatch=[];
let alive=false, blocked=0;
const log=(...a)=>{try{console.log('[SilentTyping]',...a);}catch{}};
const enabled=()=>alive&&storage.hideTyping!==false;
function find(...p){try{return V.metro.findByProps(...p);}catch{return null;}}
function patchSafely(name,fn){try{const u=fn();if(typeof u==='function'){unpatch.push(u);log('hooked',name);}else log('skipped',name);}catch(e){log('hook-failed',name,e?.message||e);}}
const isTypingUrl=u=>typeof u==='string'&&/\/channels\/\d+\/typing(?:\?|$)/.test(u);

function install(){
    // Layer 1: the typing action. startTyping() is what sends POST /channels/{id}/typing,
    // so dropping it here is what actually stops other people seeing "... is typing".
    const Typing=find('startTyping','stopTyping');
    if(Typing&&typeof Typing.startTyping==='function')
        patchSafely('startTyping',()=>V.patcher.instead('startTyping',Typing,(args,orig)=>{if(enabled()){blocked++;return;}return orig(...args);}));
    // Layer 2: local typing flux event. Returning nothing drops it before any store/listener sees it.
    const Flux=V.metro.common.FluxDispatcher;
    if(Flux&&typeof Flux.dispatch==='function')
        patchSafely('flux TYPING_START_LOCAL',()=>V.patcher.instead('dispatch',Flux,(args,orig)=>{
            const ev=args[0];
            if(enabled()&&ev&&ev.type==='TYPING_START_LOCAL'){blocked++;return;}
            return orig(...args);}));
    // Layer 3: belt and braces - drop any raw typing POST at the REST client.
    const REST=find('getAPIBaseURL','post')||find('getAPIBaseURL','get')||find('HTTP')?.HTTP;
    if(REST&&typeof REST.post==='function')
        patchSafely('REST typing POST',()=>V.patcher.instead('post',REST,(args,orig)=>{
            const req=args[0];const url=typeof req==='string'?req:req?.url;
            if(enabled()&&isTypingUrl(url)){blocked++;return Promise.resolve({ok:true,status:204,body:null,headers:{}});}
            return orig(...args);}));
}

function switchRow(value,onChange){
    const label='Hide typing indicator', sub='Other people will not see "…is typing" when you type.';
    try{const T=V.metro.findByProps('TableSwitchRow')?.TableSwitchRow;
        if(T)return R.createElement(T,{label,subLabel:sub,value:!!value,onValueChange:onChange});}catch{}
    try{const Row=V.ui?.components?.Forms?.FormSwitchRow;
        if(Row)return R.createElement(Row,{label,subLabel:sub,value:!!value,onValueChange:onChange});}catch{}
    return R.createElement(N.View,{style:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}},
        R.createElement(N.Text,{style:{color:'#dbdee1',fontSize:15}},label),
        R.createElement(N.Switch,{value:!!value,onValueChange:onChange,trackColor:{false:'#4e5058',true:'#5865f2'},thumbColor:'#ffffff'}));
}
function Settings(){
    const [on,setOn]=R.useState(()=>{try{return storage.hideTyping!==false;}catch{return true;}});
    const text=(s,size=15)=>R.createElement(N.Text,{style:{color:'#dbdee1',fontSize:size,marginBottom:10}},s);
    let group=null;try{group=V.metro.findByProps('TableRowGroup')?.TableRowGroup;}catch{}
    const row=switchRow(on,x=>{try{storage.hideTyping=x;}catch(e){log('storage-write-error',e?.message||e);}setOn(x);});
    return R.createElement(N.ScrollView,{style:{flex:1},contentContainerStyle:{padding:16}},
        text('Silent Typing '+VERSION,22),
        group?R.createElement(group,{title:'Privacy'},row):row,
        text(on?'Typing indicator is hidden.':'Typing indicator is visible (plugin paused).'),
        text('Blocked this session: '+blocked,12));
}
return {
    onLoad(){alive=true;try{storage.hideTyping??=true;}catch{}install();},
    onUnload(){alive=false;while(unpatch.length){try{unpatch.pop()();}catch{}}log('unloaded');},
    settings:Settings
};
})()
