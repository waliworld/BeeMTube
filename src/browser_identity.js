'use strict';
// The visible Browser uses the actual Chromium/Linux identity. Normal Chromium
// supplies its UA, platform, brands and Client Hints; the Browser only selects
// its language (languages/localeOverride, applied via setUserAgentOverride).
// create() additionally derives the Client-Hint brand list so diagnostics and
// tests can confirm it matches real Chromium. Keep Client Hints consistent with
// the legacy UA; do not claim another OS or browser brand. Chromium always adds
// a seeded GREASE brand (components/embedder_support/user_agent_utils.cc); a
// list with only "Chromium" differs from every real Chromium and is an easy
// automation signal for streaming and login checks.
const GREASE_CHARS=[' ','(',':','-','.','/',')',';','=','?','_'],GREASE_VERSIONS=['8','99','24'];
function grease(major){
    const seed=Number(major)>>>0;
    return {brand:'Not'+GREASE_CHARS[seed%GREASE_CHARS.length]+'A'+GREASE_CHARS[(seed+1)%GREASE_CHARS.length]+'Brand',version:GREASE_VERSIONS[seed%GREASE_VERSIONS.length]};
}
function brandList(major,chromium){
    const g=grease(major),full=chromium!==major;
    const list=[{brand:'Chromium',version:chromium},{brand:g.brand,version:full?g.version+'.0.0.0':g.version}];
    return (Number(major)>>>0)%2===0?[list[1],list[0]]:list;
}
function create(version,architecture){
    const original=version&&version.userAgent;
    if(typeof original!=='string'||!original||original.length>2048||/[\r\n\0]/.test(original))throw new Error('Browser identity unavailable');
    const userAgent=original.replace(/\bHeadlessChrome\//g,'Chrome/');
    const match=/^(?:HeadlessChrome|Chrome|Chromium)\/(\d+(?:\.\d+){1,3})$/.exec(version.product||'');
    architecture=architecture||process.arch;
    if(!match||original.indexOf('Linux')<0||!['x64','ia32'].includes(architecture))return {userAgent,metadata:null};
    const fullVersion=match[1],major=fullVersion.split('.')[0];
    return {userAgent,metadata:{
        brands:brandList(major,major),
        fullVersionList:brandList(major,fullVersion),fullVersion,
        platform:'Linux',platformVersion:'',architecture:'x86',model:'',
        mobile:false,bitness:architecture==='x64'?'64':'32',wow64:false
    }};
}
function languages(locale){
    if(typeof locale!=='string'||!(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(locale)))throw new Error('Invalid browser locale');
    const language=locale.split('-')[0];
    return language===locale?[locale]:[locale,language];
}
function localeOverride(locale){
    return {userAgent:'',acceptLanguage:languages(locale).map((language,index)=>language+(index?';q=0.9':'')).join(',')};
}
module.exports={create,grease,languages,localeOverride};
