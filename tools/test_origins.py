"""Checks for source preservation, exact links and two independent update paths."""
import copy
import hashlib
import os
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch
import sys
import atlas as a
import journeys
import origins as o


def relink(from_root,to_root):
    """Link the test baseline only. The editor replaces files atomically."""
    # The owner's staging step reuses the adjacent quest page unchanged.
    quests=from_root/a.PROOF
    os.link(quests if quests.exists() else a.ROOT/a.PROOF,to_root/a.PROOF)
    for p in [from_root/a.Demos,*(from_root/a.BASE).rglob('*')]:
        if p.is_file():
            target=to_root/p.relative_to(from_root)
            target.parent.mkdir(parents=True,exist_ok=True)
            os.link(p,target)


class Story(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root=Path(sys.argv[1]) if len(sys.argv)>1 and Path(sys.argv[1]).is_dir() else a.ROOT
        cls.base=a.read_edition(cls.root)
        cls.packet,cls.body=o.packet_at(cls.root/a.BASE/o.FILE)
        cls.sky=cls.base['data']
        cls.index=cls.sky['origins']

    def test_complete_record_and_idempotence(self):
        self.assertEqual(o.encode(self.packet),self.body)
        self.assertEqual(journeys.render(self.base['raw'],self.body),self.base['raw'])
        self.assertEqual(o.sha(self.body),self.index['digest'])
        self.assertEqual(self.index['source']['githubId'],1328170781)
        for f,m in self.packet['files'].items():
            if m['kind'] in ('structured data','source text'):
                self.assertIn(f,self.packet['records'])
            else:
                self.assertNotIn(f,self.packet['records'])
            self.assertIn(self.index['source']['revision'],m['url'])
        for key,html in self.packet['readings'].items():
            content=o.Reading()
            content.feed(self.packet['records'][key]);content.close();content.flush()
            self.assertEqual(html['text'],'\n\n'.join(content.lines))
            for name,record in content.data.items():
                self.assertEqual(record,self.packet['records'][key+'#'+name])
        self.assertEqual(len(self.sky['nodes']),len(set(r['id'] for r in self.sky['nodes'])))
        self.assertEqual([n['id'] for n in self.sky['nodes'] if n.get('githubId')==str(o.SOURCE_ID)],['living-resume'])

    def test_citations_and_coverage(self):
        for sid,refs in self.index['byStar'].items():
            item=o.star_evidence(self.sky,self.packet,sid)
            self.assertEqual(item['star']['id'],sid)
            for r in refs:
                doc,ptr=r['document'],r['pointer']
                v=o.select(self.packet,doc,ptr)
                if r['basis']=='same GitHub repository':
                    source=v.get('source') or 'https://github.com/calderwong/'+v['repo']
                    self.assertEqual(o.repo(source),o.repo(item['star']['repoLink']))
        for key,name in ((o.PORT,'projects'),(o.PAPER,'portfolio'),(o.LATEST,'entries'),(o.ARCH,'entries')):
            covered={v['pointer'] for group in [*self.index['byStar'].values(),self.index['unmatched']]
                     for v in group if v['document']==key}
            if key==o.PORT:
                for i,p in enumerate(self.packet['records'][key][name]):
                    if p['projectKey'] in self.index['directoryOnly']:
                        self.assertIsNone(p['repoId'])
                        self.assertNotIn('/projects/'+str(i),covered)
                        covered.add('/projects/'+str(i))
            self.assertEqual(covered,{'/'+name+'/'+str(i) for i in range(len(self.packet['records'][key][name]))})
        for i in self.index['chapters']:
            self.assertEqual(self.packet['records'][o.ARCH]['entries'][i['order']-1]['name'],i['name'])
        self.assertEqual(set(self.index['principles']),{r['id'] for r in journeys.primer()['chapters']})
        for row in self.packet['records']['claims.json']['claims']:
            self.assertNotIn('confirmBeforeQuoting',row)
            self.assertTrue(row['sources'] and all(s['scope'] and s['url'] for s in row['sources']))
        self.assertEqual(len(self.base['by']),sum(len(self.sky[k]) for k in a.DEPARTMENTS))
        self.assertNotIn('alias',set(row['layer'] for row in self.sky['nodes']))

    def test_topic_precision_and_search(self):
        args=SimpleNamespace(query=None,star=None,topic='Knowledge Graph Modeling',full=False,document=None)
        result=o.result(args,self.base,journeys.primer())
        self.assertEqual(len(result['media']),result['association']['mediaCount'])
        self.assertTrue(all(args.topic in {label.split(': ',1)[-1] for label in r['minedSkills']} for r in result['apps']))
        self.assertTrue(all(r['label'].split(': ',1)[-1]==args.topic for r in result['skills']))
        self.assertTrue(all(r.get('name') for r in result['builds']))
        data=o.search(self.base,journeys.primer(),self.packet,'second brain',0,500)
        self.assertTrue({'ecosystem.json','hapa-primer','atlas-data',o.ARCH}<={x['document'] for x in data['records']})
        sample=o.search(self.base,journeys.primer(),self.packet,'second brain',5,4)
        self.assertEqual(sample['records'],data['records'][5:9])
        with self.assertRaises(ValueError):
            o.search(self.base,journeys.primer(),self.packet,' ',0,1)
        with self.assertRaises(ValueError):
            o.select(self.packet,o.CODEX,'/skills/-1')

    def test_project_identity_and_access_are_independent(self):
        data=self.packet['records']
        portfolio=data[o.PORT]
        self.assertEqual(self.index['counts']['projects'],len(data[o.APPS]['entries']))
        self.assertEqual(portfolio['coverage']['mappedNodes'],len(self.sky['nodes']))
        ids={p['projectKey']:p for p in portfolio['projects']}
        self.assertEqual(len(ids),len(portfolio['projects']))
        links=o.directory_bindings(data)
        self.assertEqual(set(ids)-links.keys(),set(self.index['directoryOnly']))
        for key,label in [('public','Public source'),('private','Pending'),('local','Local work')]:
            group=[p for p in ids.values() if p['access']==key]
            self.assertEqual(len(group),portfolio['coverage']['byAccess'][key],label)
            for p in group:
                self.assertEqual(bool(p.get('source')),key=='public')
                self.assertEqual(bool(p.get('proof')),key=='public')
        for doc,prop in [(o.PORT,'projects'),(o.APPS,'entries')]:
            for i,p in enumerate(data[doc][prop]):
                key=p['projectKey']
                if key in self.index['directoryOnly']:
                    continue
                links_for_project=self.index['byStar'][links[key]]
                self.assertIn((doc,'/'+prop+'/'+str(i)),{(r['document'],r['pointer']) for r in links_for_project})
        for n in self.sky['nodes']:
            self.assertEqual(sum(r['document']==o.PORT for r in self.index['byStar'][n['id']]),1)
        self.assertEqual(links['mana-arts'],'ref-531e9f82c48e2fc1')
        self.assertEqual(links['foundation-deck'],'role-cards')
        self.assertNotIn('game-convergence',links)
        with patch.dict(ids['mana-arts'],projectKey='foundation-deck'),self.assertRaisesRegex(ValueError,'project join drift'):
            o.directory_bindings(data)
        with patch.dict(ids['mana-arts'],repoId=13),self.assertRaisesRegex(ValueError,'identity changed'):
            o.directory_bindings(data)

    def test_contribution_record(self):
        record=self.packet['records']['contributions.json']
        index=self.index['contributions']
        self.assertEqual(len(index['byStar']),record['ecosystem']['nodes'])
        self.assertEqual(index['editionSHA256'],self.packet['files']['contributions.json']['sha256'])
        for sid,m in index['byStar'].items():
            item=o.star_evidence(self.sky,self.packet,sid)
            self.assertEqual(item['activity'],m)
            self.assertEqual(item['star']['layer'],'capability')
        with patch.dict(self.packet['records'],{'index.html':'<p>unreviewed</p>'}),self.assertRaisesRegex(ValueError,'pin its digest'):
            o.check_profile(self.packet)
        with patch.dict(record['ecosystem']['nodeNames'],asked=-1),self.assertRaisesRegex(ValueError,'evidence totals'):
            o.measurements(self.sky,self.packet,{n['id']:n for n in self.sky['nodes']})
        port=self.packet['records'][o.PORT]['projects']
        with patch.dict(port[0],repoId=port[1]['repoId']),self.assertRaises(ValueError):
            o.binding(self.sky,self.packet)
        other=next(n for n in self.sky['nodes'] if n['id']=='living-resume')
        with patch.dict(other,githubId='123'),self.assertRaises(ValueError):
            o.binding(self.sky,self.packet)

    def test_decisions_reading_and_personal_counts(self):
        data=self.packet['records']
        values=data['profile.json']['practice']['examples']
        directions=data['contributions.json']['decisionTrail']
        self.assertEqual({(x['date'],x['repoId']) for x in values},
                         {(x['date'],x['repoId']) for x in directions})
        covered=set()
        for sid,refs in self.index['byStar'].items():
            for ref in refs:
                if ref['document']=='profile.json' and ref['pointer'].startswith('/practice/examples/'):
                    x=o.select(self.packet,'profile.json',ref['pointer'])
                    self.assertEqual(x['repoId'],int(self.index['contributions']['byStar'][sid]['repository']))
                    self.assertNotIn(ref['pointer'],covered)
                    covered.add(ref['pointer'])
        self.assertEqual(covered,{'/practice/examples/'+str(i) for i in range(len(values))})
        snap=data[o.PAPER]['profile']['snapshot']
        for key in ['minedSkills','aiTurns','nodes','publicReposMapped','wikiCards']:
            with patch.dict(snap,{key:snap[key]-1}),self.assertRaisesRegex(ValueError,'stale character sheet'):
                o.check_profile(self.packet)
        with patch.dict(values[0]['book'],id='reading:missing'),self.assertRaises(ValueError):
            o.binding(self.sky,self.packet)
        with patch.dict(values[0],pattern='missing subject'),self.assertRaises(ValueError):
            o.binding(self.sky,self.packet)

    def test_incomplete_changed_and_ambiguous(self):
        data=self.packet['records']
        with patch.dict(data[o.CAT],itemCount=0),self.assertRaisesRegex(ValueError,'inventory mismatch'):
            o.validate(self.packet)
        with patch.dict(data['profile.json']['identity'],name='Unrelated'),self.assertRaisesRegex(ValueError,'unexpected profile'):
            o.validate(self.packet)
        with patch.dict(self.index,digest='0'*64),self.assertRaisesRegex(ValueError,'digest'):
            o.check_pair(self.base['raw'],self.sky,self.body)
        with self.assertRaises(ValueError):
            o.parse('{"name":1,"name":2}')
        with self.assertRaises(ValueError):
            o.capture(self.root,'main')
        with self.assertRaisesRegex(ValueError,'unexpected résumé owner'):
            o.capture(a.ROOT,'0'*40)
        self.assertIsNone(o.repo('https://github.com.example.org/calderwong/hapa-living-resume'))
        self.assertIsNone(o.repo('https://github.com/calderwong/hapa-living-resume/issues'))
        bad=dict(data[o.PORT]['projects'][0],id='unbound-test',name='Living Résumé',
                 source='https://github.com/fiction/other')
        with patch.dict(data[o.PORT],projects=[*data[o.PORT]['projects'],bad]),self.assertRaisesRegex(ValueError,'join drift'):
            o.binding(self.sky,self.packet)
        paper=data[o.PAPER]
        with patch.dict(paper,portfolio=[*paper['portfolio'],dict(paper['portfolio'][0],id='unbound-test',
                       name='Living Résumé',source='https://github.com/fiction/other')]):
            new=o.binding(self.sky,self.packet)
            self.assertTrue(any(r['reason']=='no exact directory repository' and r['document']==o.PAPER
                                for r in new['unmatched']))
        new=copy.deepcopy(self.sky)
        star=next(n for n in new['nodes'] if n['id']=='catalog-node')
        new['nodes'].append(dict(star,id='duplicate-source'))
        self.assertIn('ambiguous',{r['reason'] for r in o.binding(new,self.packet)['unmatched']})

    def test_live_versions_are_separate_from_cached_and_deployed(self):
        anchor=self.index['source']['revision']
        args=SimpleNamespace(source='sample',github=False,pages=False)
        local=dict(head=anchor,main=anchor,cachedMain=anchor,clean=True)
        with patch.object(o,'owner_checkout',return_value='sample'), \
             patch.object(o,'local_versions',return_value=local), \
             patch.object(o,'published_main',return_value=anchor) as api, \
             patch.object(o,'capture',return_value=self.packet), \
             patch.object(o,'published_pages',return_value={'verified':False}) as pages:
            self.assertIsNone(o.compare(self.base,args)['sourceAgreement'])
            api.assert_not_called()
            args.pages=True
            api.return_value='c'*40
            self.assertFalse(o.compare(self.base,args)['sourceAgreement'])
            api.return_value=anchor
            local['clean']=False
            self.assertFalse(o.compare(self.base,args)['sourceAgreement'])
            pages.assert_not_called()
            local['clean']=True
            verified=o.compare(self.base,args)
            self.assertTrue(verified['sourceAgreement'])
            self.assertFalse(verified['pages']['verified'])
            api.side_effect=TimeoutError()
            self.assertIsNone(o.compare(self.base,args)['mapMatchesGitHub'])
            pages.assert_called_once()

    def test_public_comparison_checks_bytes_and_partial_evidence(self):
        fixture={'files':{'index.html':{'sha256':o.sha(b'first'),'bytes':5},
                          'next.json':{'sha256':o.sha(b'next'),'bytes':4},
                          'demo.mp4':{'bytes':350}}}
        with patch.object(o,'public_read',side_effect=[b'first',b'next']) as get:
            result=o.published_pages(fixture,10)
            self.assertTrue(result['verified'])
            self.assertEqual(get.call_count,2)
        with patch.object(o,'public_read',side_effect=[b'first',b'else']):
            result=o.published_pages(fixture,10)
            self.assertFalse(result['verified'])
            self.assertEqual(result['different'],['next.json'])
        with patch.object(o,'public_read',side_effect=[b'first',OSError()]):
            result=o.published_pages(fixture,10)
            self.assertIsNone(result['verified'])
            self.assertEqual(result['matched'],1)
        with patch.object(o,'public_read',return_value=o.encode({'id':1})):
            with self.assertRaisesRegex(ValueError,'unexpected public repository'):
                o.published_main(10)

    def test_pre_reader_restore_preserves_staging_and_foreign_files(self):
        """Use an isolated, already reviewed edit to test only the install switch."""
        import install_map as installer
        from contextlib import redirect_stdout
        from io import StringIO
        with tempfile.TemporaryDirectory() as temp,redirect_stdout(StringIO()):
            p=Path(temp)
            root,output=p/'editor',p/'active'
            saved,staged=root/'rollback',root/'staged'
            for folder in (output,saved,staged):
                (folder/a.BASE).mkdir(parents=True)
            screen=p/'screening'
            screen.mkdir()
            packet=a.BASE+'/'+o.FILE
            page=a.BASE+'/index.html'
            old={page:b'opening',installer.archive:b'old',installer.queue:b'same',
                 a.BASE+'/ecosystem.json':b'{}'}
            after={**old,packet:b'example',page:b'new edition',installer.archive:b'new'}
            for k,v in old.items():
                (saved/k).write_bytes(v)
                ((screen if k==installer.queue else output)/k).write_bytes(v)
            for k,v in after.items():
                (staged/k).write_bytes(v)
            prior={k:o.sha(v) for k,v in old.items()}
            assets={k:o.sha(v) for k,v in after.items()}
            installer.save(root/'inputs.json',dict(out=str(output),rollback=prior,
                rosterSha=prior[installer.queue],roster=str(saved/installer.queue)))
            installer.save(root/'replace.private.json',dict(assets=assets,prior=prior,
                changes={k:h for k,h in assets.items() if h!=prior.get(k)}))
            installer.cut(root,False)
            self.assertTrue((output/packet).samefile(staged/packet))
            installer.cut(root,True)
            self.assertFalse((output/packet).exists())
            self.assertEqual((output/page).read_bytes(),old[page])
            self.assertEqual((staged/packet).read_bytes(),after[packet])
            installer.cut(root,False)
            (p/'another').write_bytes(after[packet])
            (p/'another').replace(output/packet)
            with self.assertRaisesRegex(ValueError,'unowned reading edition'):
                installer.cut(root,True)
            self.assertEqual((output/page).read_bytes(),after[page])
            self.assertEqual((output/packet).read_bytes(),after[packet])

    def test_map_update_preserves_published_packet(self):
        state=copy.deepcopy(self.base)
        spec=a.parse((a.ROOT/'docs/examples/first-contribution.json').read_bytes())
        _,files=a.plan(state,spec,a.ROOT)
        page=files[a.BASE+'/index.html'].decode()
        sky=o.parse(files[a.BASE+'/ecosystem.json'])
        self.assertEqual(len(sky['nodes']),len(self.sky['nodes'])+1)
        self.assertEqual(sky['origins']['digest'],self.index['digest'])
        o.check_pair(a.delivery.expand(page,a.ROOT/a.BASE),sky,self.body)
        self.assertNotIn(a.BASE+'/'+o.FILE,files)

    def test_next_revision_and_reviewed_application(self):
        # An in-memory substitute for the Git capture only. The candidate, digest,
        # preview and apply steps are the actual contributor path on disposable files.
        source=self.packet
        new=copy.copy(source)
        new['source']=dict(source['source'],revision='a'*40,tree='b'*40)
        new['files']={k:{**v,'url':v['url'].replace(source['source']['revision'],'a'*40)}
                      for k,v in source['files'].items()}
        new['records']=dict(source['records'])
        doc=source['records'][o.PORT]
        # A new display name on an existing project keeps the same repository and chapter identities.
        rec=dict(doc['projects'][0],name='Future <test> </script>')
        new['records'][o.PORT]=dict(doc,projects=[rec,*doc['projects'][1:]])
        embedded='index.html#founder-record'
        with self.assertRaisesRegex(ValueError,'project join drift'):
            o.check_profile(new)
        # Model the matching founder data returned by the mocked capture.
        new['records'][embedded]=dict(new['records'][embedded],**{o.PORT:new['records'][o.PORT]})
        b=o.encode(new['records'][o.PORT])
        new['files'][o.PORT].update(sha256=o.sha(b),bytes=len(b),blob=hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest())
        args=SimpleNamespace(revision=new['source']['revision'],source=None,preview=False,reviewed=None)
        with tempfile.TemporaryDirectory() as temp,patch.object(o,'capture',return_value=new):
            place=Path(temp)
            relink(self.root,place)
            state=a.read_edition(place)
            plan=a.refresh(state,args)
            self.assertEqual(plan['changed'],[o.PORT])
            self.assertEqual(plan['counts']['projects'],self.index['counts']['projects'])
            self.assertEqual(len(plan['review']),len(self.index['unmatched']))
            args.preview=True
            plan=a.refresh(state,args)
            self.assertEqual(plan['status'],'preview')
            self.assertNotIn('Future <test> </script>',(place/plan['open']).read_text())
            args.preview=False
            args.reviewed='c'*64
            with self.assertRaisesRegex(ValueError,'digest'):
                a.refresh(state,args)
            args.reviewed=plan['candidate']
            applied=a.refresh(state,args)
            self.assertEqual(applied['status'],'applied to checkout')
            revised=a.read_edition(place)
            self.assertEqual(a.refresh(revised,args)['status'],'unchanged')
            self.assertEqual(revised['data']['clips'],self.sky['clips'])
            self.assertEqual(revised['data']['edges'],self.sky['edges'])
            self.assertEqual(revised['queue'],self.base['queue'])
            self.assertEqual(revised['by'].keys(),self.base['by'].keys())
        self.assertEqual(self.body,(self.root/a.BASE/o.FILE).read_bytes())


if __name__=='__main__':
    unittest.main(argv=sys.argv[:1])
