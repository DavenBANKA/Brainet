import asyncio
from playwright.async_api import async_playwright
B="http://localhost:4180"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        pg=await b.new_page(viewport={"width":1366,"height":1024})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
        async def shot(n): await pg.mouse.move(3,3); await pg.wait_for_timeout(250); await pg.screenshot(path=f"mine-{n}.png")
        await pg.goto(B+"/"); await pg.wait_for_timeout(120); await pg.screenshot(path="mine-a001a.png"); await pg.wait_for_timeout(350); await pg.screenshot(path="mine-a001b.png")
        await pg.goto(B+"/connexion"); await pg.wait_for_timeout(500)
        await pg.fill("input[type=email]","admin@brainet.com"); await pg.click("input[type=password]"); await pg.keyboard.press("CapsLock"); await pg.keyboard.type("abcdefghijkl"); await pg.keyboard.press("CapsLock")
        await pg.click("text=Rester connecté sur cet appareil"); await pg.click("input[type=email]"); await shot("a002b")
        await pg.click("button:has-text('Se connecter')"); await pg.wait_for_timeout(700); await shot("a002d")
        await pg.goto(B+"/recuperation"); await pg.wait_for_timeout(400); await pg.fill("input[type=email]","admin@"); await pg.click("button:has-text('Envoyer le lien')"); await pg.wait_for_timeout(300); await shot("a005b")
        await pg.goto(B+"/mot-de-passe?jeton=x"); await pg.wait_for_timeout(600); pw=pg.locator("input[type=password]"); await pw.nth(0).fill("Abcdefghij12"); await pw.nth(1).fill("Abcdefghij13"); await pg.wait_for_timeout(300); await shot("a007d")
        for n,r in [('a008d','/session?etat=fermee'),('a009a','/acces-refuse'),('a010a','/compte-indisponible?etat=suspendu')]:
            await pg.goto(B+r); await pg.wait_for_timeout(500); await shot(n)
        await pg.evaluate("sessionStorage.setItem('brainet_admin_token','demo')")
        await pg.goto(B+"/premiere-connexion"); await pg.wait_for_timeout(500); await pg.click("button:has-text('Continuer')"); await pg.wait_for_timeout(300); await shot("a012b")
        print(errs or "ok")
asyncio.run(main())
