import asyncio, sys, json
from playwright.async_api import async_playwright
B="http://localhost:4180"
async def main():
    pairs=[a.split('=',1) for a in sys.argv[1:]]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        pg=await b.new_page(viewport={"width":1366,"height":1024})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
        await pg.goto(B+"/connexion")
        await pg.evaluate("sessionStorage.setItem('brainet_admin_token','demo');localStorage.setItem('brainet_admin_email','ada@brainet.com')")
        for name,route in pairs:
            await pg.goto(B+route); await pg.wait_for_timeout(900)
            await pg.mouse.move(5,5); await pg.wait_for_timeout(100)
            await pg.screenshot(path=f"mine-{name}.png")
        print(errs or "ok")
asyncio.run(main())
