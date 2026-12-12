"""Offline identity, surface and preservation regressions."""
import json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import constellations as cli
from crosswalk import reconcile
from projection import adapt,queue
from sources import github

def repo(i,name):
    return dict(id=i,full_name='calderwong/'+name,visibility='private',default_branch='main',
                description='Source',fork=False,archived=False,pushed_at='fixture')

class Inventory(unittest.TestCase):
    def test_join(self):
        new=repo(7,'hapa-new')
        old=repo(8,'another-name')
        old['manifest']={'id':'original'}
        data=dict(records={'stable:'+k:dict(id=k,name=k,path='/'+k+'/hapa-node.json',aliases=['alternate'],
                  sha='1',wiki=k) for k in ['original','nexus-only']},repos={'7':new,'8':old},
                  boards={'project-only':dict(name='Unresolved',kind='project',catalogs=['quest'])},
                  discovery=[],checkouts={},manifests=[dict(id='original',name='Renamed',aliases=['Old'],kind='node',
                  role='',path='/original/hapa-node.json',sha='1',board=None)])
        sky=dict(nodes=[dict(id='original-card',name='Original',githubId='8',center=4,group='discover')],
                 groups={'discover':dict(center=4)},centers=[dict(id=4,name='Execution')])
        rows,declared,stars=reconcile(data,sky['nodes'])
        self.assertEqual({r['uid'] for r in rows},{'github:7','stable:original','stable:nexus-only','board:project-only'})
        self.assertIs(stars['original-card'],declared['original'])
        self.assertIn('Old',declared['original']['aliases'])
        adapt(sky,rows,data)
        self.assertEqual(len(sky['nodes']),4)
        self.assertTrue(any(n.get('githubId')=='7' and n['visibility']=='private' for n in sky['nodes']))
        template='<article id="film-original-card" data-stage="ready"><em>Queued</em><a href="Hapa-Constellations/index.html#star/original-card">Open the card</a></article></section>\n<p id="empty"'
        page=queue(template,sky,rows,{'original-card':dict(column='in_progress')})
        self.assertIn('In progress',page)
        for n in sky['nodes']:
            self.assertIn('data-uid="'+n['stable']+'"',page)
            self.assertIn('id="film-'+n['id']+'"',page)

    def test_workstream_git_alias(self):
        co=dict(root='/game/outputs',common='/game/outputs/.git',repos=[])
        raw=dict(records={},repos={},boards={},discovery=[],manifests=[],checkouts={co['root']:co})
        rows,_,_=reconcile(raw,[],[dict(id='hapa-rooms',name='Rooms',summary='A room',artifact='room.html',sources=['/game/outputs/discovery.json'])])
        self.assertEqual(len(rows),1)
        self.assertEqual(co['workstream'],'hapa-rooms')
        self.assertIn(co['root'],rows[0]['evidence'])

    def test_pagination(self):
        first=[repo(i,'hapa-test-'+str(i)) for i in range(100)]
        last=repo(1477367327,'hapa-ecosystem-flowcraft')
        with patch('sources.gh',side_effect=[dict(login='calderwong',public_repos=0),first,[last]]):
            log={}
            self.assertEqual(len(github(log)),101)
            self.assertEqual([p['count'] for p in log['github']['pages']],[100,1])

    def test_outage(self):
        with tempfile.TemporaryDirectory() as root:
            root=Path(root)
            cfg=root/'inputs.json'
            cfg.write_text('{}')
            def project(*args):return {'queue.json':b'{}','crosswalk.json':b'original'},{},{}
            with patch.object(cli,'collect',return_value={}):
                self.assertEqual(cli.run(cfg,project),0)
            tip=(root/'current').resolve()
            with patch.object(cli,'collect',side_effect=ConnectionError('unavailable')):
                for _ in range(2):
                    self.assertEqual(cli.run(cfg,project),2)
                    self.assertEqual(json.loads((root/'status.json').read_bytes())['status'],'PARTIAL')
                    self.assertEqual((root/'current').resolve(),tip)
                    self.assertEqual((tip/'crosswalk.json').read_bytes(),b'original')

if __name__=='__main__':
    unittest.main()
