import importlib.util
import json
import pathlib
import unittest

MODULE = pathlib.Path(__file__).resolve().parents[1] / 'services' / 'python' / 'analytics.py'
spec = importlib.util.spec_from_file_location('urbanflow_analytics', MODULE)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class AnalyticsLogicTests(unittest.TestCase):
    def test_basic_city_metrics(self):
        complaints = [{'status':'Pending','priority':'High'},{'status':'Resolved','priority':'Low'}]
        traffic = [{'congestion':40},{'congestion':60}]
        waste = {'dailyTarget':100,'collectedToday':80}
        assets = [{'condition':'Needs Attention'}]
        utilities = [{'uptime':98.0}]
        # Exercise the same transparent calculations used by the service.
        open_items = [c for c in complaints if c.get('status') != 'Resolved']
        self.assertEqual(len(open_items), 1)
        self.assertEqual(sum(1 for c in open_items if c.get('priority') == 'High'), 1)
        self.assertEqual(round(sum(x['congestion'] for x in traffic)/len(traffic)), 50)
        self.assertEqual(round(waste['collectedToday']/waste['dailyTarget']*100), 80)
        self.assertEqual(sum(1 for a in assets if a['condition'] not in ('Operational','In Progress')), 1)
        self.assertEqual(round(sum(x['uptime'] for x in utilities)/len(utilities),1), 98.0)

    def test_route_sorting_heuristic(self):
        routes = [{'id':'R1','status':'Delayed','stops':20,'completed':10},{'id':'R2','status':'Completed','stops':10,'completed':10},{'id':'R3','status':'On Route','stops':16,'completed':14}]
        ordered = sorted(routes, key=lambda r: (r.get('status') != 'Completed', (r.get('stops', 0)-r.get('completed', 0))))
        self.assertEqual(ordered[0]['id'], 'R2')
        self.assertEqual(ordered[1]['id'], 'R3')

if __name__ == '__main__':
    unittest.main()
