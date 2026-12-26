"""Black-box tests. Start isolated API and worker processes using a temporary SQLite store."""
import csv
from hashlib import sha256
import io
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
import unittest
import requests

ROOT = Path(__file__).resolve().parents[1]
API = 'http://127.0.0.1:15138/api/v1/'
PERIOD = '2026-12-31'

class PilotTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.tmp.cleanup)
        sdk = shutil.which('dotnet') or str(Path(os.environ['LOCALAPPDATA'])/'RbsVerifiedSdk/dotnet.exe')
        dll = ROOT/'apps/api/bin/Debug/net10.0/Rbs.Api.dll'
        env = dict(os.environ, RBS_DEMO_STORE=str(Path(cls.tmp.name)/'test.db'), RBS_DEMO_PORT='15138')
        for extra in ([],['--worker']):
            proc = subprocess.Popen([sdk,str(dll),*extra], env=env, stdout=subprocess.DEVNULL)
            def stop(p=proc):
                p.terminate()
                p.wait(timeout=15)
            cls.addClassCleanup(stop)
        for _ in range(80):
            try:
                if requests.get(API+'workspace',params={'period':PERIOD},timeout=1).status_code==401:break
            except requests.ConnectionError:pass
            time.sleep(.25)
        cls.session=requests.Session()
        cls.session.headers['X-Rbs-Workspace']='demo'

    def persona(self,role):
        self.session.post(API+'demo/session',json={'role':role},timeout=4).raise_for_status()

    def workspace(self,period=PERIOD):
        result=self.session.get(API+'workspace',params={'period':period},timeout=4)
        result.raise_for_status()
        return result.json()

    def run_state(self):
        return next(r for r in self.workspace()['reports'] if r['id']==1264)

    def transition(self,action,value=None,version=None,code=200):
        if version is None:version=self.run_state()['version']
        result=self.session.post(API+'runs/1264/actions',json=dict(period=PERIOD,version=version,action=action,value=value),timeout=4)
        self.assertEqual(result.status_code,code,result.text)

    def wait_for(self,status):
        for _ in range(50):
            if self.run_state()['status']==status:return
            time.sleep(.15)
        self.fail('Worker did not reach '+status)

    def test_register_cycle(self):
        self.persona('RBS Maker')
        self.assertEqual(self.session.post(API+'cycles',json={'period':'2026-03-15'}).status_code,422)
        self.assertEqual(self.session.post(API+'cycles',json={'period':'2026-03-31'}).status_code,200)
        self.assertEqual(self.session.post(API+'cycles',json={'period':'2026-03-31'}).status_code,409)
        self.assertEqual(len(self.workspace('2026-03-31')['reports']),13)

    def test_registry_and_local_tools(self):
        self.persona('RBS Maker')
        self.assertEqual(len(self.workspace()['reports']),13)
        self.assertEqual(len(self.workspace('2026-11-30')['reports']),3)
        self.assertEqual(self.session.get(API+'mappings').json()['total'],641)
        self.assertEqual(self.session.get(API+'mappings?id=1264').json()['total'],30)
        for question,expected in [('Assess cycle readiness',2),('Approve all returns',0),('Show ECAI dependencies',1)]:
            reply=self.session.post(API+'ai/messages',json=dict(period=PERIOD,text=question)).json()
            self.assertEqual(len(reply['steps']),expected)
        self.assertIn('All Claims',reply['answer'])

    def test_authorization_and_full_pilot(self):
        self.assertEqual(requests.get(API+'templates/1264').status_code,401)
        self.persona('RBS Maker')
        self.transition('approve',code=403)
        self.transition('run',code=409)
        self.persona('Credit Risk Maker')
        self.transition('input','-1',code=422)
        v=self.run_state()['version']
        self.transition('input','0',version=v)
        self.transition('input','74',version=v,code=409)
        self.transition('verify',code=403)
        self.persona('Credit Risk Checker')
        self.transition('verify')
        self.persona('RBS Maker')
        self.transition('run','Unavailable source fixture')
        self.wait_for('Failed')
        for mode in ['Reconciliation variance','Missing source key','Negative exposure','Zero net exposure']:
            self.transition('run',mode)
            self.wait_for('Validation failed')
            self.transition('review',code=409)
        self.transition('run','Standard')
        self.wait_for('Ready for review')
        self.transition('review')
        self.transition('approve',code=403)
        self.persona('RBS Checker')
        self.transition('reject')
        self.persona('RBS Maker')
        self.transition('run','Standard')
        self.wait_for('Ready for review')
        self.transition('review')
        self.persona('RBS Checker')
        self.transition('approve')
        self.assertEqual(self.session.get(API+'exports/1264?period='+PERIOD).status_code,403)
        self.persona('Compliance')
        self.transition('export')
        url=API+'exports/1264?period='+PERIOD
        content=self.session.get(url).content
        rows=list(csv.reader(io.StringIO(content.decode())))
        self.assertEqual(len(rows[0]),30)
        self.assertEqual(rows[0][25],'SPECIFIC PROVISION  MAINTAINED')
        self.assertEqual(rows[1][13],'0')
        self.assertEqual(sha256(content).hexdigest(),self.run_state()['hash'].lower())
        self.transition('archive','DEMO-RECEIPT-1')
        self.assertEqual(self.run_state()['receipt'],'DEMO-RECEIPT-1')
        self.assertEqual(self.session.get(url).content,content)
        self.transition('export',code=409)

    def test_real_browser_pilot(self):
        """Use the running Next.js build with the isolated test API."""
        from playwright.sync_api import sync_playwright, expect
        with sync_playwright() as playwright:
            browser=playwright.chromium.launch(channel=os.environ.get("RBS_BROWSER_CHANNEL"))
            page=browser.new_page(viewport={'width':1440,'height':960})
            def use_test_api(route):
                suffix=route.request.url.split('/api/v1/',1)[1]
                response=route.fetch(url=API+suffix)
                route.fulfill(response=response)
            page.route('**/api/v1/**',use_test_api)
            page.goto('http://127.0.0.1:3000')
            page.get_by_role('combobox',name='Reporting period').select_option('2026-09-30')
            page.get_by_role('navigation').get_by_role('button',name='Regulatory returns',exact=True).click()
            page.get_by_role('button',name='Past Due Loans',exact=True).click()
            def identity(name):
                page.get_by_role('button',name='Switch to '+name,exact=True).first.click()
                page.get_by_role('dialog').get_by_role('button',name=name,exact=True).click()
                expect(page.get_by_role('dialog')).to_have_count(0)
            identity('Credit Risk Maker')
            page.get_by_role('textbox',name='Synthetic credit score').fill('73')
            page.get_by_role('button',name='Submit score',exact=True).click()
            identity('Credit Risk Checker')
            page.get_by_role('button',name='Verify input',exact=True).click()
            identity('RBS Maker')
            page.get_by_role('button',name='Run synthetic report',exact=True).click()
            page.get_by_role('button',name='Submit for review',exact=True).click()
            identity('RBS Checker')
            page.get_by_role('button',name='Approve revision',exact=True).click()
            identity('Compliance')
            page.get_by_role('button',name='Seal demo export',exact=True).click()
            page.get_by_role('textbox',name='Submission receipt').fill('UI-DEMO-RECEIPT')
            page.get_by_role('button',name='Record receipt and archive',exact=True).click()
            expect(page.locator('.detail .badge')).to_have_text('Archived')
            expect(page.get_by_role('link',name='Download synthetic CSV')).to_be_visible()
            browser.close()

if __name__=='__main__':unittest.main(verbosity=2)

