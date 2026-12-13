"""Offline, invented identity fixtures for the visible node layer."""
import unittest
from map_view import layers, link_owner_actions

def fixture(*names):
    data=dict(rows=[],repos={},records={},boards={})
    policy={'reviews':{}}
    labels={}
    for n,(name,kind,repo) in enumerate(names):
        uid='item'+str(n)
        src='key'+str(n)
        row=dict(uid=uid,star=src,declared='example'+str(n),name=name,aliases=[],kind=kind,boards=[],repos=[repo] if repo else [])
        data['rows'].append(row)
        labels[src]=name
        if repo: data['repos'][repo]={}
        policy['reviews'][uid]=dict(aliases=[],star=src,declared=row['declared'],kind=kind,category='capability',
            family=src,reason='fixture input and result',source='example',subtype='tool'+str(n),manifestHashes=[],repos=row['repos'])
    return data,policy,labels

class TestMap(unittest.TestCase):
    def test_role_action_has_one_owner_and_keeps_prior_tour(self):
        by={'reader':dict(layer='capability',clips=['tour']),
            'review':dict(layer='role',clips=['verify'])}
        rows={'review':dict(proofOwner='reader',demoStatus='verified',
                             selected=dict(key='verify',digest='bytes')),
              'reader':dict(eligibility='excluded',demoStatus='illustration_only')}
        clips={'verify':dict(digest='bytes',appId='review')}
        link_owner_actions(by,rows,clips)
        self.assertEqual(by['reader']['primaryAction'],'verify')
        self.assertEqual(by['review']['actionOwner'],'reader')
        self.assertEqual(by['reader']['clips'],['tour'])
        self.assertEqual(clips['verify']['appId'],'review')
        with self.assertRaises(ValueError):
            link_owner_actions(by,rows,clips)
        del by['reader']['primaryAction']
        clips['verify']['digest']='different'
        with self.assertRaises(ValueError):
            link_owner_actions(by,rows,clips)
        clips['verify']['digest']='bytes'
        rows['reader']['eligibility']='eligible'
        with self.assertRaises(ValueError):
            link_owner_actions(by,rows,clips)

    def test_duplicate_name(self):
        with self.assertRaises(ValueError):
            layers(*fixture(('Tool','registered','1'),('Hapa Tool','registered','2')))
    def test_alternate_name(self):
        d,p,l=fixture(('Studio','registered','1'),('Editor','registered','2'))
        d['rows'][1]['aliases']=['Studio']
        with self.assertRaises(ValueError): layers(d,p,l)
    def test_alternate_checkout_same_repo(self):
        with self.assertRaises(ValueError):
            layers(*fixture(('X','registered','10'),('Y','registered','10')))
    def test_duplicate_manifest(self):
        d,p,l=fixture(('X','registered','10'),('Y','registered','11'))
        for repo in d['repos'].values(): repo['manifest']=dict(id='one-id')
        with self.assertRaises(ValueError): layers(d,p,l)
    def test_shared_workstream_and_deliberately_distinct_names(self):
        d,p,l=fixture(('Black Horizon','registered','10'),('Fleet Yard','workstream','11'),('Starways','workstream','12'))
        for r in d['rows']: r['boards']=['shared']
        d['boards']['shared']={'kind':'project'}
        self.assertEqual(3,len(layers(d,p,l)))
        for r in d['rows']: r['aliases']=['Fleet']
        with self.assertRaises(ValueError): layers(d,p,l)
        for key,r in p['reviews'].items():
            r['distinguish']={'fleet':dict(reason='separate ownership',uids=sorted(p['reviews']),source='fixture',subtype=r['subtype'])}
        self.assertEqual(3,len(layers(d,p,l)))
    def test_legacy_role_visible_unlisted(self):
        d,p,l=fixture(('Avatar Builder','registered','1'),('Hapa Cards','role',None))
        with self.assertRaises(ValueError): layers(d,p,l)
        p['reviews']['item1']['category']='role'
        status=layers(d,p,l)
        self.assertEqual([x['name'] for x in status.values() if x['category']=='capability'],['Avatar Builder'])
        self.assertEqual([x['name'] for x in status.values() if x['category']=='role'],['Hapa Cards'])
    def test_registry_is_not_evidence_of_app_type(self):
        for t in ['avatar','avatar-profile','character-sheet-record','persona','media-derivative','video','instance']:
            d,p,l=fixture(('Avatar Builder','registered','1'),('Cut','registered','2'))
            d['records']['item1']={'type':t}
            with self.assertRaises(ValueError): layers(d,p,l)
    def test_canonical_alias(self):
        d,p,l=fixture(('Original','registered','1'),('Alternate','repository','1'))
        p['reviews']['item1'].update(category='alias',parent='key0')
        self.assertEqual(layers(d,p,l)['key1']['parent'],'key0')
    def test_attachment_needs_owner(self):
        d,p,l=fixture(('Overwind','registered','1'),('Search','role',None))
        p['reviews']['item1'].update(category='child',parent='key0')
        self.assertEqual('child',layers(d,p,l)['key1']['category'])
        p['reviews']['item1'].update(parent='missing')
        with self.assertRaises(ValueError): layers(d,p,l)
    def test_avatar_board_rejected(self):
        d,p,l=fixture(('Avatar Builder','registered','1'),('Subject board','board',None))
        d['boards']['subject']=dict(kind='avatar')
        d['rows'][1]['boards']=['subject']
        with self.assertRaises(ValueError): layers(d,p,l)

if __name__=='__main__':
    unittest.main()
