import asyncio, sys, json
from playwright.async_api import async_playwright
B="http://localhost:4180"
JS="""() => { const out=[]; const w=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
 while(w.nextNode()){ const t=w.currentNode; const s=t.textContent.trim(); if(!s) continue; const r=document.createRange(); r.selectNodeContents(t); const b=r.getBoundingClientRect(); if(!b.width) continue;
 const cs=getComputedStyle(t.parentElement); out.push(`T ${Math.round(b.x)},${Math.round(b.y)} w${Math.round(b.width)} h${Math.round(b.height)} fs${cs.fontSize} "${s.slice(0,30)}"`) }
 document.querySelectorAll('button,input,.field__box,.code,[class*=btn]').forEach(e=>{const b=e.getBoundingClientRect(); if(b.width>200) out.push(`B ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)} ${e.className.toString().slice(0,24)}`)}); return out }"""
async def _main():
    route=sys.argv[1]; state=json.loads(sys.argv[2]) if len(sys.argv)>2 else None; ls=json.loads(sys.argv[3]) if len(sys.argv)>3 else {}
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        pg=await b.new_page(viewport={"width":1366,"height":1024})
        await pg.goto(B+"/connexion")
        for k,v in ls.items(): await pg.evaluate(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});sessionStorage.setItem({json.dumps(k)},{json.dumps(v)})")
        await pg.goto(B+route)
        if state is not None:
            await pg.evaluate(f"history.replaceState({{usr:{json.dumps(state)},key:'x',idx:0}},'',{json.dumps(route)})"); await pg.reload()
        await pg.wait_for_timeout(700)
        print("\n".join(await pg.evaluate(JS)))
        if len(sys.argv)>4: await pg.screenshot(path=sys.argv[4])
if __name__=="__main__": asyncio.run(_main())
