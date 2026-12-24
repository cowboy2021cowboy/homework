# Two devices share a family code. Profiles made on one device must survive the other device's sync (they used to be overwritten).
import json,sys
from playwright.sync_api import sync_playwright
ok=[0,0]
def chk(n,c): ok[1]+=1; ok[0]+=bool(c); print(('PASS ' if c else 'FAIL ')+n)
prof=lambda i,n:{'schema':2,'active':i,'profiles':{i:{'id':i,'nickname':n,'ageBand':'5-6','updated':1}},'progress':{},'attempts':[],'sessions':{},'daily':{},'deleted':{},'migrated':{'v1':True}}
store={'data':{'zhV2':json.dumps(prof('pother','Anna'))}}
def neon(route):
    q=json.loads(route.request.post_data)
    if 'pull' in q['query']: r={'data':store['data']}
    else: store['data']=json.loads(q['params'][1]); r=True
    route.fulfill(status=200,content_type='application/json',body=json.dumps({'rows':[{'r':r}]}))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_context().new_page(); pg.route('**/sql',neon)
    pg.add_init_script("if(!localStorage.getItem('zhV2')){localStorage.setItem('zhV2',%s);localStorage.setItem('zhSyncCode','ABCDEFGHJKMNPQRSTUVWXYZ2')}"%json.dumps(json.dumps(prof('pmine','Liam'))))
    pg.goto('http://localhost:8807/chinese.html'); pg.wait_for_timeout(1000); pg.evaluate('syncNow(true)'); pg.wait_for_timeout(1500)
    ids=lambda o:sorted(o['profiles'])
    chk('this device now lists both children',ids(json.loads(pg.evaluate("localStorage.getItem('zhV2')")))==['pmine','pother'])
    chk('the cloud copy keeps both children',ids(json.loads(store['data']['zhV2']))==['pmine','pother'])
    chk('the active child on this device does not change',pg.evaluate('V2.active')=='pmine')
    # merge the other device's record into Liam; the cloud and a stale device must both follow
    pg.evaluate("""(()=>{const F=ForestCore,st=F.load(localStorage),d='2026-12-21';F.record(F.profile(st,'pmine'),{id:'a',c:'水',skill:'recognition',result:'correct'},d);F.record(F.profile(st,'pother'),{id:'b',c:'山',skill:'recognition',result:'correct'},d);F.record(F.profile(st,'pnoname'),{id:'c',c:'火',skill:'recognition',result:'correct'},d);F.save(localStorage,st);v2Unlocked=Date.now()+1e6;v2Tab='prof';v2OpenParent()})()""")
    pg.on('dialog',lambda d:d.accept()); chk('merge card lists all three records',pg.locator('#v2Merge b').count()==4)
    pg.locator('#v2Merge').screenshot(path='/tmp/merge.png')
    pg.click('[data-from=pother][data-to=pmine]'); pg.wait_for_timeout(300); pg.click('[data-from=pnoname][data-to=pmine]'); pg.wait_for_timeout(300)
    F=lambda:json.loads(pg.evaluate("localStorage.getItem('zhForest')"))['byProfile']
    chk('one child, all characters',list(F())==['pmine'] and sorted(F()['pmine']['trees'])==sorted('水山火') and pg.evaluate('Object.keys(V2.profiles).join()')=='pmine')
    pg.evaluate('syncNow(true)'); pg.wait_for_timeout(1500); chk('cloud holds one child and the merge note',ids(json.loads(store['data']['zhV2']))==['pmine'] and json.loads(store['data']['zhV2'])['aliases']=={'pother':'pmine','pnoname':'pmine'})
    p2=b.new_context().new_page(); p2.route('**/sql',neon)
    p2.add_init_script("if(!localStorage.getItem('zhV2')){localStorage.setItem('zhV2',%s);localStorage.setItem('zhForest','{\"v\":1,\"byProfile\":{\"pother\":{\"trees\":{\"月\":{\"first\":\"2026-12-22\",\"skills\":{}}}}}}');localStorage.setItem('zhSyncCode','ABCDEFGHJKMNPQRSTUVWXYZ2')}"%json.dumps(json.dumps(prof('pother','Liam'))))
    p2.goto('http://localhost:8807/chinese.html'); p2.wait_for_timeout(1000); p2.evaluate('syncNow(true)'); p2.wait_for_timeout(1500)
    chk('the other device switches to the merged child by itself',p2.evaluate('V2.active')=='pmine' and p2.evaluate("Object.keys(ForestCore.load(localStorage).byProfile).join()")=='pmine' and p2.evaluate("Object.keys(ForestCore.load(localStorage).byProfile.pmine.trees).length")==4)
    chk('merging both ways round still ends in one child',pg.evaluate("V2Core.resolve({a:'b',b:'a'},'a')===V2Core.resolve({a:'b',b:'a'},'b')"))
    b.close()
print(ok[0],'/',ok[1]); sys.exit(0 if ok[0]==ok[1] else 1)
