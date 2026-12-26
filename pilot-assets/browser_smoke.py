"""Exercise the local file pilots, with outgoing network traffic blocked.
Usage: python browser_smoke.py [--browser /path/to/chrome] [--screenshots /path]
Requires Playwright for this development check only.
"""
import argparse
import re
import sys
import unittest
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--browser')
parser.add_argument('--screenshots', type=Path)
OPTIONS, OTHER = parser.parse_known_args()


class LocalPilots(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.driver = sync_playwright().start()
        cls.browser = cls.driver.chromium.launch(executable_path=OPTIONS.browser, headless=True)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.driver.stop()

    def setUp(self):
        self.ctx = self.browser.new_context(viewport={'width': 1200, 'height': 850})
        self.page = self.ctx.new_page()
        self.errors, self.outgoing = [], []
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.page.on('console', lambda m: self.errors.append(m.text) if m.type == 'error' else None)
        def block(route):
            self.outgoing.append(route.request.url)
            route.abort()
        self.ctx.route(re.compile(r'^https?://'), block)
        self.ctx.set_offline(True)
        self.page.set_default_timeout(2500)

    def tearDown(self):
        self.ctx.close()
        self.assertEqual(self.errors, [])
        self.assertEqual(self.outgoing, [])

    def open(self, path, lang=None):
        target = ROOT / path
        self.assertTrue(target.is_file(), f'Missing pilot page: {path}')
        self.page.goto(target.as_uri() + (f'?lang={lang}' if lang else ''))

    def shot(self, name):
        if OPTIONS.screenshots:
            OPTIONS.screenshots.mkdir(parents=True, exist_ok=True)
            self.page.screenshot(path=str(OPTIONS.screenshots / f'{name}.png'), full_page=True)

    def test_comparison_links_and_language(self):
        self.open('pilots.html')
        p = self.page
        self.assertEqual(p.locator('html').get_attribute('lang'), 'ko')
        self.assertEqual(p.locator('a[data-pilot]').count(), 3)
        self.shot('comparison-ko')
        for slug in ('roadworks-changes','kieztag-check','participation-window'):
            p.locator(f'a[data-pilot="{slug}"]').click()
            p.wait_for_url(f'**/projects/{slug}/index.html?lang=ko', wait_until='load')
            self.assertEqual(p.locator('html').get_attribute('lang'), 'ko')
            self.assertTrue(p.locator('#result').is_visible())
            p.locator('#back').click()
            p.wait_for_url('**/pilots.html?lang=ko', wait_until='load')
        p.locator('[data-lang=de]').click()
        p.locator('a[data-pilot="roadworks-changes"]').click()
        p.wait_for_url('**/projects/roadworks-changes/index.html?lang=de', wait_until='load')
        self.assertEqual(p.locator('html').get_attribute('lang'), 'de')

    def test_road_publication_replay(self):
        self.open('projects/roadworks-changes/index.html','ko')
        p = self.page
        self.assertEqual(p.locator('#result').get_attribute('data-state'),'release-estimate')
        self.assertEqual(p.locator('#estimate').get_attribute('datetime'),'2026-12-09')
        self.assertIn('1057/2026',p.locator('#feed').inner_text())
        self.assertEqual(p.locator('#timeline li').count(),3)
        self.shot('roadworks-ko')
        p.locator('button[data-cut="2026-11-06"]').click()
        self.assertEqual(p.locator('#estimate').get_attribute('datetime'),'2026-12-04')
        self.assertEqual(p.locator('#result').get_attribute('data-state'),'correction')
        self.assertEqual(p.locator('#timeline li').count(),2)
        self.assertFalse(p.locator('#feed').is_visible())
        p.locator('#cut').fill('2026-09-10')
        self.assertEqual(p.locator('#timeline li').count(),0)
        self.assertEqual(p.locator('#result').get_attribute('data-state'),'empty')
        p.locator('button[data-cut="2026-12-01"]').click()
        p.locator('#road').select_option('doerpfeld')
        self.assertEqual(p.locator('#estimate').get_attribute('datetime'),'2027-03')
        self.assertIn('1262/2026',p.locator('#feed').inner_text())
        self.assertIn('1739597.php',p.locator('#timeline a').first.get_attribute('href'))

    def test_waste_acceptance_and_rollover(self):
        self.open('projects/kieztag-check/index.html','ko')
        p = self.page
        self.assertEqual(p.locator('#result').get_attribute('data-state'),'yes')
        self.assertIn('Altenhofer',p.locator('#visit').inner_text())
        p.locator('#item').select_option('paint')
        self.assertEqual(p.locator('#result').get_attribute('data-state'),'no')
        self.assertFalse(p.locator('#visit').is_visible())
        self.assertIn('bsr.de/abfall-abc',p.locator('#next-action').get_attribute('href'))
        p.locator('#item').select_option('other')
        self.assertEqual(p.locator('#result').get_attribute('data-state'),'unknown')
        p.locator('#item').select_option('mattress')
        p.locator('#moment').fill('2026-12-02T18:00')
        self.assertIn('Ahrenshooper',p.locator('#visit').inner_text())
        p.locator('[data-lang=de]').click()
        self.assertIn('Ahrenshooper',p.locator('#visit').inner_text())
        p.locator('#moment').fill('2026-12-09T18:00')
        self.assertEqual(p.locator('#result').get_attribute('data-state'),'no-more')
        self.assertFalse(p.locator('#visit').is_visible())

    def test_collection_places_match_the_notice_without_guessing_an_address(self):
        self.open('projects/kieztag-check/index.html','de')
        p = self.page
        # Addresses independently transcribed from Lichtenberg notice 1740905.
        for day,place in [('2026-11-25T10:00','Vincent-van-Gogh-Straße 36–38'),('2026-12-01T10:00','gegenüber Hausnummer 17–19'),('2026-12-02T18:00','gegenüber Hausnummer 12–16')]:
            p.locator('#moment').fill(day)
            self.assertIn(place,p.locator('#place').inner_text())
        self.assertIn('Jahresangabe', p.locator('#address-note').inner_text())
        self.assertTrue(p.locator('#address-note').is_visible())
        p.locator('#moment').fill('2026-11-17T10:00')
        self.assertFalse(p.locator('#events').locator('..').is_visible())

    def test_historical_replay_does_not_anticipate_a_future_correction(self):
        self.open('projects/roadworks-changes/index.html','de')
        p=self.page
        p.locator('button[data-cut="2026-10-01"]').click()
        self.assertNotIn('später berichtigt',p.locator('#description').inner_text())
        self.assertEqual(p.locator('#timeline li').count(),1)

    def test_overview_date_is_not_the_latest_notice_or_a_new_event(self):
        self.open('projects/roadworks-changes/index.html','ko')
        p = self.page
        self.assertEqual(p.locator('#overview time').count(), 1)
        self.assertEqual(p.locator('#overview time').get_attribute('datetime'), '2026-12-04')
        self.assertIn('118918.php', p.locator('#overview a').get_attribute('href'))
        self.assertEqual(p.locator('#estimate').get_attribute('datetime'), '2026-12-09')
        self.assertEqual(p.locator('#timeline li').count(), 3)
        p.locator('#cut').fill('2026-11-26')
        self.assertFalse(p.locator('#overview').is_visible())
        p.locator('#cut').fill('2026-12-01')
        p.locator('#road').select_option('doerpfeld')
        self.assertFalse(p.locator('#overview').is_visible())

    def test_participation_is_not_a_submission_form(self):
        self.open('projects/participation-window/index.html','ko')
        p = self.page
        self.assertIn('Alt-Hohenschönhausen',p.locator('main').inner_text())
        self.assertNotIn('Prerower Platz',p.locator('main').inner_text())
        for date,state in [('2026-11-25','unpublished'),('2026-11-29','before'),('2026-11-30','within'),('2026-12-30','last-day'),('2026-12-31','after'),('','invalid')]:
            p.locator('#when').fill(date)
            self.assertEqual(p.locator('#result').get_attribute('data-state'),state)
        self.assertEqual(p.locator('a#official').get_attribute('href'),'https://be.beteiligung.diplanung.de/plan/11-191')
        self.assertEqual(p.locator('form,textarea,[type=email]').count(),0)

    def test_item_options_match_the_named_categories(self):
        self.open('projects/kieztag-check/index.html','de')
        p = self.page
        groups = {
            'yes': {'mattress':'Matratze', 'furniture':'Alte Möbel', 'wood':'Altholz (nicht kontaminiert)', 'appliance':'Elektrogerät', 'textile':'Textilien'},
            'no': {'paint':'Farbe oder Lack', 'battery':'Batterie', 'tire':'Reifen', 'rubble':'Bauschutt', 'contaminated-wood':'Kontaminiertes Holz'},
            'unknown': {'other':'Anderer / nicht genannter Gegenstand'},
        }
        self.assertEqual(p.locator('#item option').count(), sum(map(len, groups.values())))
        for state, items in groups.items():
            for value, label in items.items():
                with self.subTest(item=value):
                    p.locator('#item').select_option(value)
                    self.assertEqual(p.locator('#item option:checked').inner_text(), label)
                    self.assertEqual(p.locator('#result').get_attribute('data-state'), state)
                    self.assertEqual(p.locator('#visit').is_visible(), state == 'yes')

    def test_keyboard_and_phone_width(self):
        p = self.page
        p.set_viewport_size({'width':360,'height':750})
        for lang in ('de','ko'):
            for path in ('pilots.html','projects/roadworks-changes/index.html','projects/kieztag-check/index.html','projects/participation-window/index.html'):
                self.open(path,lang)
                self.assertEqual(p.locator('html').get_attribute('lang'),lang)
                self.assertTrue(p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(path,lang))
                p.keyboard.press('Tab')
                self.assertEqual(p.locator(':focus').get_attribute('href'),'#main')
        self.open('projects/kieztag-check/index.html','ko')
        self.shot('kieztag-phone-ko')


if __name__ == '__main__':
    unittest.main(argv=[sys.argv[0]] + OTHER)
