'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Identity=require('../src/browser_identity'),Pages=require('../src/browser_pages');
const ua='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/156.0.0.0 Safari/537.36';
test('Visible Browser preserves actual Linux and Chromium versions in legacy UA and Client Hints',()=>{
    const identity=Identity.create({userAgent:ua,product:'Chrome/156.0.8078.79'},'x64');
    assert.equal(identity.userAgent,ua.replace('HeadlessChrome/','Chrome/'));
    // 156 is even: GREASE first, as in real Chromium 156.
    assert.deepEqual(identity.metadata.brands,[{brand:'Not:A-Brand',version:'8'},{brand:'Chromium',version:'156'}]);
    assert.deepEqual(identity.metadata.fullVersionList,[{brand:'Not:A-Brand',version:'8.0.0.0'},{brand:'Chromium',version:'156.0.8078.79'}]);
    assert.equal(identity.metadata.platform,'Linux');assert.equal(identity.metadata.bitness,'64');
    assert.equal(identity.metadata.architecture,'x86');assert.equal(identity.metadata.mobile,false);
    assert(!JSON.stringify(identity).includes('Windows'));
    assert.throws(()=>Identity.create({userAgent:'bad\r\nheader'}),/identity/);
    assert.throws(()=>Identity.create({}),/identity/);
});
test('Locale selection changes language while clearing every CDP identity override',async()=>{
    const calls=[],browser={locale:'de-DE',userAgent:'must-not-be-applied',userAgentMetadata:{brands:[{brand:'must-not-be-applied'}]}};
    await Pages.applyLocale.call(browser,'tab-session',{send:async(method,params,session)=>{calls.push({method,params,session});}});
    assert.deepEqual(calls[0],{method:'Network.setUserAgentOverride',params:{userAgent:'',acceptLanguage:'de-DE,de;q=0.9'},session:'tab-session'});
    assert.deepEqual(calls[1],{method:'Emulation.setLocaleOverride',params:{locale:'de-DE'},session:'tab-session'});
    assert.deepEqual(Identity.languages('en-GB'),['en-GB','en']);
    assert.deepEqual(Identity.localeOverride('de'),{userAgent:'',acceptLanguage:'de'});
    assert.throws(()=>Identity.localeOverride('de-DE\r\nX-Test: unsafe'),/locale/);
});
test('GREASE brand matches what a real Chromium 153 reports natively',()=>{
    const identity=Identity.create({userAgent:ua.replace(/156/g,'153'),product:'Chrome/153.0.8010.12'},'x64');
    // Measured from Chrome for Testing 153.0.8010.12 navigator.userAgentData.
    assert.deepEqual(identity.metadata.brands.map(b=>b.brand),['Chromium','Not_A Brand']);
    assert.deepEqual(identity.metadata.fullVersionList,[{brand:'Chromium',version:'153.0.8010.12'},{brand:'Not_A Brand',version:'8.0.0.0'}]);
});
