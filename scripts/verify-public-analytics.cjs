// Run from the repository root with Node 22.13+.
const assert = require('node:assert/strict');
const { stripTypeScriptTypes } = require('node:module');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
let allowed = false, callback, dispose;
const listeners = new Map();
const window = {
  innerHeight: 500, scrollY: 0,
  addEventListener: (key, fn) => listeners.set(key, fn),
  removeEventListener: key => listeners.delete(key),
};
const target = {dataset: {sectionId:'hero'}};
const ctx = vm.createContext({
  window,
  localStorage: {getItem: () => JSON.stringify({analytics: allowed})},
  document: {documentElement: {scrollHeight: 4000}, querySelectorAll: () => [target]},
  useEffect: fn => { dispose = fn(); },
  IntersectionObserver: class {
    constructor(fn){ callback = fn; }
    disconnect(){} observe(){} unobserve(){}
  },
  requestAnimationFrame: fn => { fn(); return 0; },
  cancelAnimationFrame: () => {},
});
for (const path of ['lib/analytics/publicEvents.ts','hooks/useScrollTracking.ts']) {
  const source = readFileSync(path,'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
  vm.runInContext(stripTypeScriptTypes(source), ctx);
}
ctx.useScrollTracking();
assert.equal(callback, undefined);
assert.equal(window.dataLayer, undefined);
allowed = true;
listeners.get('orbita-consent-update')();
const view = intersectionRatio => callback([{target,isIntersecting:true,intersectionRatio}]);
view(0.1);
assert.equal(window.dataLayer, undefined);
view(0.5); view(1);
assert.equal(window.dataLayer.length,1);
assert.equal(Object.prototype.toString.call(window.dataLayer[0]),'[object Arguments]');
assert.equal(window.dataLayer[0][1],'section_view');
assert.equal(window.dataLayer[0][2].section_id,'hero');
for (const y of [0,500,500,1500,100,3100,3400]) {
  window.scrollY=y; listeners.get('scroll')();
}
assert.deepEqual(Array.from(window.dataLayer.slice(1),a=>a[2].percent_scrolled),[25,50,75,90]);
allowed = false;
listeners.get('storage')();
assert.equal(listeners.has('scroll'),false);
ctx.measure('configurator_submit_success',{step_number:4});
assert.equal(window.dataLayer.length,5);
dispose();
assert.equal(listeners.size,0);
const form=readFileSync('app/[locale]/configurador/client.tsx','utf8');
const effect=form.match(/const \[step, setStepRaw\] = useState\(1\);([\s\S]*?\}, \[step\]\);)/)[1];
ctx.step=1;
vm.runInContext(effect,ctx);
assert.equal(window.dataLayer.length,5);
allowed=true;
listeners.get('orbita-consent-update')();
listeners.get('orbita-consent-update')();
assert.equal(window.dataLayer.length,6);
assert.equal(window.dataLayer[5][1],'configurator_step');
dispose();
assert.match(form,/onSuccess: \(\) => \{\s*measure\('configurator_submit_success'/);
const contacts = readFileSync('app/lib/analytics.ts','utf8');
assert.doesNotMatch(contacts, /priceValue \|\| 500/);
const lead = contacts.slice(contacts.indexOf('export const trackLead'),contacts.indexOf('export const trackWhatsAppClick'));
ctx.getPackById = () => undefined;
ctx.trackEvent = event => {ctx.result=event};
vm.runInContext(stripTypeScriptTypes(lead.replace('export ','')),ctx);
vm.runInContext("trackLead({eventType:'company'})",ctx);
assert.equal('value' in ctx.result,false);
vm.runInContext("trackLead({eventType:'company', estimatedValue:320})",ctx);
assert.equal(ctx.result.value,320);
console.log('PASS: consent, section visibility, scroll thresholds, revocation, unmount and configurator');
